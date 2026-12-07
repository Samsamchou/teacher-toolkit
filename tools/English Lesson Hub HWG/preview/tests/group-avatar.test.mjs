import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newBlock, createRoom, joinRoom, controlRoom, submitRoom, snapshot, report, parseGroupIds } from '../src/live/domain.mjs';
import { reviewCsv } from '../src/live/review.mjs';
import { AVATAR_COMBINATIONS, parseAvatar, randomAvatar, avatarCode, groupMembersText } from '../src/live/avatar-data.mjs';
import { createFlight, stepFlight, flap } from '../src/live/lobby-flight.mjs';

// Segment 2: group login (IDs typed back to back), avatars; segment 3: waiting-room flight game.
const room = () => {
  const b = { ...newBlock('choice', 'q1'), seconds: 0 };
  return { r: createRoom({ id: 'grp', title: 'Group', rewardGame: 'slot', blocks: [b] }, '123456', 'teacher', 1000), b };
};

test('group IDs split into 5-digit members; bad or repeated IDs are refused', () => {
  assert.deepEqual(parseGroupIds('6012960130'), ['60129', '60130']);
  assert.deepEqual(parseGroupIds('60129 60130+60131'), ['60129', '60130', '60131']);
  assert.deepEqual(parseGroupIds('50101'), ['50101']);
  assert.throws(() => parseGroupIds('601296013'), /一人 5 碼/);
  assert.throws(() => parseGroupIds('6012960130601316013260133'), /一人 5 碼/); // 5 people
  assert.throws(() => parseGroupIds('6012960129'), /重複/);
});

test('one ID cannot be in two groups; rejoining keeps the group and saves the avatar', () => {
  const { r } = room();
  joinRoom(r, 'tab1', '6012960130', 1001, 'c2-a3-b1');
  joinRoom(r, 'tab2', '60131', 1001);
  assert.throws(() => joinRoom(r, 'tab3', '6013260130', 1002), /60130 已在課堂中/);
  assert.throws(() => joinRoom(r, 'tab1', '60129', 1002), /切換學號/);
  assert.throws(() => joinRoom(r, 'tab1', '6012960130', 1002, 'c9-a0-b0'), /頭像代碼無效/);
  joinRoom(r, 'tab1', '60129+60130', 1003, 'c6-a0-b2');
  const p = r.participants.tab1;
  assert.equal(p.studentId, '60129+60130'); assert.deepEqual(p.members, ['60129', '60130']);
  assert.equal(p.group, 1); assert.equal(p.avatar, 'c6-a0-b2');
  assert.equal(r.participants.tab2.group, 2);
  const me = snapshot(r, 'tab1', 1004).me;
  assert.deepEqual(me, { studentId: '60129+60130', members: ['60129', '60130'], group: 1, avatar: 'c6-a0-b2' });
  const teacher = snapshot(r, 'teacher', 1004).participants.find(x => x.uid === 'tab1');
  assert.equal(teacher.avatar, 'c6-a0-b2'); assert.deepEqual(teacher.members, ['60129', '60130']);
});

test('the whole group shares the score; the report has one row per student with the group', () => {
  const { r, b } = room();
  joinRoom(r, 'tab1', '6012960130', 1001); joinRoom(r, 'tab2', '60131', 1001);
  controlRoom(r, 'teacher', 'open', { revision: r.revision }, 1002);
  submitRoom(r, 'tab1', { answer: [0], attemptId: 'g1', blockId: 'q1', revision: r.revision }, 1003);
  const rows = report(r);
  assert.deepEqual(rows.map(x => x.studentId), ['60129', '60130', '60131']);
  assert.equal(rows[0].score, rows[1].score); assert.equal(rows[0].group, 1); assert.deepEqual(rows[1].groupMembers, ['60129', '60130']);
  assert.equal(rows[2].group, 2); assert.deepEqual(rows[2].groupMembers, ['60131']);
  // Old rooms (participants without members) still report one row.
  const { r: old } = room(); old.participants.x = { studentId: '50101', joinedAt: 1, lastSeen: 1 };
  assert.deepEqual(report(old).map(x => [x.studentId, x.group]), [['50101', null]]);
  assert.match(reviewCsv(rows, [b]).split('\r\n')[0], /逐選項評分明細","組別"$/);
});

test('avatars: at least 30 combinations, codes round-trip', () => {
  assert.equal(AVATAR_COMBINATIONS, 144);
  assert.ok(AVATAR_COMBINATIONS >= 30);
  for (let i = 0; i < 50; i++) { const code = randomAvatar(); assert.equal(avatarCode(parseAvatar(code)), code); }
  assert.equal(parseAvatar('c7-a0-b0'), null);
  assert.equal(groupMembersText({ studentId: '60129+60130' }), '60129、60130');
});

test('flight game: tap to start, pass gates, crash on the floor', () => {
  let n = 0; const g = createFlight(800, 600, 0, () => 0.5);
  stepFlight(g, 0.016, 0); assert.equal(g.state, 'ready');
  flap(g); assert.equal(g.state, 'playing'); assert.ok(g.vy < 0);
  // Keep flapping at the gap height until a few gates are passed.
  for (let t = 0; t < 900 && g.state === 'playing'; t++) { if (g.y > g.height * 0.5) flap(g); stepFlight(g, 1 / 60, t * 16); n++; }
  assert.equal(g.state, 'playing'); assert.ok(g.score >= 3, `score ${g.score}`);
  const fall = createFlight(800, 600); flap(fall);
  for (let t = 0; t < 300 && fall.state === 'playing'; t++) stepFlight(fall, 1 / 60, t * 16);
  assert.equal(fall.state, 'crashed');
});

test('student lobby shows the picker, a 30 s game card and the 2/3 game layout', () => {
  const app = readFileSync(new URL('../src/live/LiveApp.jsx', import.meta.url), 'utf8');
  const lobby = readFileSync(new URL('../src/live/Avatars.jsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/live/avatar.css', import.meta.url), 'utf8');
  assert.match(app, /<StudentLobby me=\{room\.me\}/);
  assert.match(app, /maxLength="20"/);
  assert.match(lobby, /GAME_DELAY_MS = 30_000/);
  assert.match(css, /\.lh-lobby\[data-playing="true"\] \{ grid-template-columns: minmax\(0, 1fr\) minmax\(0, 2fr\)/);
});

test('flight game: touching the ceiling does not end the game', () => {
  const g = createFlight(800, 600, 0, () => 0.5); flap(g);
  for (let t = 0; t < 40; t++) { flap(g); stepFlight(g, 1 / 60, t * 16); }
  assert.equal(g.state, 'playing'); assert.ok(g.y >= g.radius * 0.78 - 0.001);
});

test('every avatar character and accessory image is shipped', async () => {
  const { existsSync } = await import('node:fs');
  for (const f of ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'a1', 'a2', 'a3', 'a4', 'a5'])
    assert.ok(existsSync(new URL(`../public/live-avatars/v1/${f}.webp`, import.meta.url)), f);
});
