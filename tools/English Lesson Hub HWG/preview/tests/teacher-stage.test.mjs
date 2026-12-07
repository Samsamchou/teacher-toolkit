import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newBlock, createRoom, joinRoom, controlRoom, submitRoom, snapshot, questionDeadline } from '../src/live/domain.mjs';
import { responseSummary, latestByStudent, COUNTDOWN_CHOICES } from '../src/live/stage-summary.mjs';

// Teacher-led Wayground-style stage: countdown auto-lock and response summary.
function classroom(block) {
  const r = createRoom({ id: 'stage', title: 'Stage', rewardGame: 'slot', blocks: [newBlock('slide', 's1'), block] }, '123456', 'teacher', 1000);
  joinRoom(r, 'a', '50101', 1001); joinRoom(r, 'b', '50102', 1001); joinRoom(r, 'c', '50103', 1001);
  controlRoom(r, 'teacher', 'start', { revision: r.revision }, 1002);
  controlRoom(r, 'teacher', 'move', { revision: r.revision, index: 1 }, 1003);
  return r;
}
const choice = () => ({ ...newBlock('choice', 'q1'), seconds: 0 });
const send = (r, uid, answer, id, now) => submitRoom(r, uid, { answer, attemptId: id, blockId: 'q1', revision: r.revision }, now);

test('teacher-chosen countdown locks the question when time is up', () => {
  const r = classroom(choice());
  controlRoom(r, 'teacher', 'open', { revision: r.revision, seconds: 20 }, 10_000);
  assert.equal(questionDeadline(r, 10_000), 30_000);
  const live = snapshot(r, 'teacher', 15_000);
  assert.equal(live.phase, 'question'); assert.equal(live.deadline, 30_000); assert.equal(live.openSeconds, 20);
  send(r, 'a', [0], 'a1', 29_000);
  assert.throws(() => send(r, 'b', [1], 'b1', 30_001), /作答時間已結束/);
  assert.equal(snapshot(r, 'teacher', 30_001).phase, 'locked');
  assert.equal(snapshot(r, 'b', 30_001).phase, 'locked');
  // The next teacher action saves the lock; reveal still works.
  controlRoom(r, 'teacher', 'reveal', { revision: r.revision }, 31_000);
  assert.equal(r.phase, 'locked'); assert.equal(r.reveal, true);
});

test('pausing freezes the countdown; no timer means no deadline', () => {
  const r = classroom(choice());
  controlRoom(r, 'teacher', 'open', { revision: r.revision, seconds: 30 }, 10_000);
  controlRoom(r, 'teacher', 'pause', { revision: r.revision }, 20_000);
  assert.equal(snapshot(r, 'teacher', 60_000).deadline, 80_000);
  controlRoom(r, 'teacher', 'resume', { revision: r.revision }, 60_000);
  assert.equal(questionDeadline(r, 60_000), 80_000);
  send(r, 'a', [0], 'late-but-ok', 79_000);
  controlRoom(r, 'teacher', 'open', { revision: r.revision, seconds: 0 }, 90_000);
  assert.equal(snapshot(r, 'teacher', 999_999).deadline, null);
  assert.equal(snapshot(r, 'teacher', 999_999).phase, 'question');
  assert.throws(() => controlRoom(r, 'teacher', 'open', { revision: r.revision, seconds: -5 }, 91_000), /倒數秒數無效/);
  assert.throws(() => controlRoom(r, 'teacher', 'open', { revision: r.revision, seconds: 2.5 }, 91_000), /倒數秒數無效/);
});

test('without a teacher choice the block time limit still applies', () => {
  const r = classroom({ ...newBlock('open', 'q1'), seconds: 60 });
  controlRoom(r, 'teacher', 'open', { revision: r.revision }, 10_000);
  assert.equal(snapshot(r, 'teacher', 10_000).deadline, 70_000);
  controlRoom(r, 'teacher', 'move', { revision: r.revision, index: 0 }, 11_000);
  assert.equal(r.openSeconds, null);
});

test('response summary counts correct, incorrect, missing and options', () => {
  const r = classroom(choice());
  controlRoom(r, 'teacher', 'open', { revision: r.revision }, 10_000);
  send(r, 'a', [0], 'a1', 11_000);
  send(r, 'b', [1], 'b1', 11_000);
  const view = snapshot(r, 'teacher', 12_000);
  const active = view.responses.filter(x => x.blockId === 'q1' && x.openedAt === view.openedAt);
  const s = responseSummary(view.block, view.participants, active);
  assert.equal(s.correct, 1); assert.equal(s.incorrect, 1); assert.equal(s.missing, 1); assert.equal(s.rate, 50);
  assert.equal(s.options[0].count, 1); assert.equal(s.options[0].correct, true);
  assert.equal(s.options[1].count, 1); assert.equal(s.options[2].count, 0);
  assert.equal(latestByStudent(active).size, 2);
  assert.deepEqual(COUNTDOWN_CHOICES, [0, 20, 30, 60, 90]);
});

test('stage markup keeps join QR, fullscreen, bottom toolbar and big next button', () => {
  const app = readFileSync(new URL('../src/live/LiveApp.jsx', import.meta.url), 'utf8');
  const stage = readFileSync(new URL('../src/live/TeacherStage.jsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/live/stage.css', import.meta.url), 'utf8');
  assert.match(app, /<JoinChip code=\{code\} join=\{join\} \/>/);
  assert.match(app, /className="lh-stage-fullscreen"/);
  assert.match(app, /<footer className="lh-stage-bar">/);
  assert.match(app, /className="lh-stage-next lh-action-next"[\s\S]*?下一頁 ▸▸/);
  assert.match(app, /<TeacherMusic/);
  assert.match(stage, /ArrowRight/); assert.match(stage, /requestFullscreen/);
  assert.match(css, /\.lh-stage-next \{[^}]*background: #e3007d/);
  assert.match(css, /data-toolbar-hidden="true"\] \.lh-stage-bar \{ transform: translateY\(100%\)/);
});
