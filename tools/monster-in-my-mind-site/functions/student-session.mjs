// Student ID sign-in shared by World Routines (I, he/she), Safari Count (1, 2) and Monster in My Mind.
// RDQ 2026-12-12: one student ID may be signed in on any number of tablets at once. Each browser session (anonymous uid)
// has its own monster_members document pointing at the student ID; progress is stored under the student ID, so every tablet
// sees the same stamps. Before this, monster_seats locked an ID to a single uid until the teacher released it.
import { studentIdentity } from './portal-core.mjs'

// Legacy class-code seats (joinClass, no studentId) keep their one-device lock; student IDs have none.
export async function readMember(db, uid) {
  const data = (await db.doc('monster_members/' + uid).get()).data()
  if (!data) return {member: null, locked: false}
  if (!data.studentId && (await db.doc('monster_seats/' + data.studentKey).get()).data()?.uid !== uid) return {member: null, locked: true}
  return {member: {...data, uid}, locked: false}
}

export async function joinStudentId(db, uid, value) {
  const id = studentIdentity(value)
  // monster_seats now only records the latest session. It is still written so that functions from before 2026-12-12
  // (during a deployment, or after a rollback) keep accepting the newest tablet.
  const batch = db.batch()
  batch.set(db.doc('monster_members/' + uid), id)
  batch.set(db.doc('monster_seats/' + id.studentKey), {...id, uid})
  await batch.commit()
  return id
}
