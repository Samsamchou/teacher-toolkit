// RDQ 2026-12-12: one student ID on several tablets, same progress everywhere.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readMember, joinStudentId } from '../student-session.mjs'
import { createRoutines } from '../routines.mjs'
import { createSafari } from '../safari.mjs'
import { studentIdentity } from '../portal-core.mjs'
import { stationFor } from '../routines-core.mjs'

class HttpsError extends Error { constructor(code, text) { super(text); this.code = code } }
function memoryDb() {
  const data = new Map(); let queue = Promise.resolve()
  const snap = path => ({exists: data.has(path), data: () => data.get(path)})
  const doc = path => ({path, get: async () => snap(path), set: async (x, o) => { data.set(path, o?.merge ? {...data.get(path), ...x} : x) }, delete: async () => { data.delete(path) }})
  const tx = {get: r => r.get(), set: (r, x, o) => r.set(x, o), delete: r => data.delete(r.path)}
  return {data, doc, batch() { const todo = []; return {set: (r, x) => todo.push([r.path, x]), commit: async () => todo.forEach(([p, x]) => data.set(p, x))} },
    runTransaction(fn) { const p = queue.then(() => fn(tx)); queue = p.catch(() => {}); return p }}
}
function setup() {
  const db = memoryDb(); let score = 90
  const common = {db, bucket: () => ({file: () => ({save: async () => {}})}), Timestamp: {fromDate: d => ({toMillis: () => +d})}, HttpsError,
    safeInput: fn => { try { return fn() } catch (e) { throw new HttpsError('invalid-argument', e.message) } },
    member: async req => { const {member} = await readMember(db, req.uid); if (!member) throw new HttpsError('failed-precondition', 'join first'); return member },
    assess: async () => ({transcript: stationFor('japan').spoken, said_time: '12:15', accuracy: score, fluency: score, completeness: score, total_score: score, feedback: ''})}
  return {db, routines: createRoutines(common), safari: createSafari(common), setScore: x => { score = x }}
}
const as = (uid, data = {}) => ({uid, data})
const pass = async (r, uid, id, data = {}) => { const s = stationFor(id, data.variant); return r.answer(as(uid, {...data, station: id, slots: s.drag.slots, code: s.code})) }

test('a second tablet joins the same ID without a release and sees the saved stamps', async () => {
  const {db, routines} = setup()
  await joinStudentId(db, 'tablet-a', '60199')
  assert.equal((await pass(routines, 'tablet-a', 'taiwan')).passed, true)
  await routines.gameDone(as('tablet-a', {station: 'taiwan', stars: 2, score: 600}))
  await joinStudentId(db, 'tablet-b', '60199')
  const b = await routines.state(as('tablet-b'))
  assert.equal(b.stations.taiwan.gameDone, true); assert.equal(b.stations.taiwan.stars, 2); assert.equal(b.studentId, '60199')
  assert.equal((await routines.state(as('tablet-a'))).stations.taiwan.gameDone, true, 'the first tablet still works')
})
test('two tablets finishing different stations at the same time keep both, and stars never go down', async () => {
  const {db, routines} = setup()
  for (const uid of ['a', 'b']) await joinStudentId(db, uid, '60199')
  const drag = ['taiwan', 'usa', 'uk', 'spain', 'egypt', 'kenya', 'india', 'singapore', 'australia'].filter(x => stationFor(x).mode === 'drag').slice(0, 2)
  await Promise.all([pass(routines, 'a', drag[0]), pass(routines, 'b', drag[1])])
  await Promise.all([routines.gameDone(as('a', {station: drag[0], stars: 3})), routines.gameDone(as('b', {station: drag[1], stars: 1}))])
  await routines.gameDone(as('b', {station: drag[0], stars: 1}))
  const {stations} = await routines.state(as('a'))
  assert.equal(stations[drag[0]].stars, 3); assert.equal(stations[drag[1]].gameDone, true)
})
test('a lower speaking score from the other tablet does not replace the better one', async () => {
  const {db, routines, setScore} = setup(), wav = Buffer.alloc(44 + 32000); wav.write('RIFF', 0); wav.writeUInt32LE(36 + 32000, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(16000, 24); wav.writeUInt32LE(32000, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(32000, 40)
  for (let i = 44; i < wav.length; i += 2) wav.writeInt16LE(Math.round(8000 * Math.sin(i / 9)), i)
  for (const uid of ['a', 'b']) await joinStudentId(db, uid, '60199')
  const speak = uid => routines.speak(as(uid, {station: 'japan', attemptId: 'attempt-1234567890', audio: wav.toString('base64')}))
  setScore(96); await speak('a'); setScore(87); await speak('b')
  assert.equal((await routines.state(as('b'))).stations.japan.score, 96)
})
test('I, he/she and Safari progress stay separate for one ID; switching pupils on one tablet changes the records', async () => {
  const {db, routines, safari} = setup()
  await joinStudentId(db, 'a', '60199'); await pass(routines, 'a', 'taiwan')
  assert.equal((await routines.state(as('a', {variant: 'hs'}))).stations.taiwan.answered, false)
  assert.equal((await safari.state(as('a'))).studentId, '60199')
  await joinStudentId(db, 'a', '60198')
  assert.equal((await routines.state(as('a'))).stations.taiwan.answered, false)
  await joinStudentId(db, 'a', '60199')
  assert.equal((await routines.state(as('a'))).stations.taiwan.answered, true)
})
test('invalid IDs are refused and legacy class-code seats keep their one-device lock', async () => {
  const {db} = setup()
  await assert.rejects(joinStudentId(db, 'a', '70101')); assert.equal((await readMember(db, 'a')).member, null)
  db.data.set('monster_members/old', {studentKey: 'k', classCode: 'M1', seat: 1}); db.data.set('monster_seats/k', {uid: 'other'})
  assert.equal((await readMember(db, 'old')).locked, true)
  // Members that signed in before this change keep working.
  db.data.set('monster_members/before', studentIdentity('60105')); assert.equal((await readMember(db, 'before')).member.studentId, '60105')
})
