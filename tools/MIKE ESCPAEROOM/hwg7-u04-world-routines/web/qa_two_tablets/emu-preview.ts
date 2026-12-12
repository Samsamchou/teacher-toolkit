// Test bench only (never deployed): the real callables and the real teacher portal on the Firestore emulator.
// Each browser context gets its own random uid cookie = one anonymous tablet. AI scoring is a stub (no cost).
import type { Plugin } from 'vite'
import { randomUUID } from 'node:crypto'
import { initializeApp } from 'firebase-admin/app'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'
import { readMember, joinStudentId } from './student-session.mjs'
import { createRoutines } from './routines.mjs'
import { createSafari } from './safari.mjs'
import { createPortal } from './portal.mjs'
import { pinHash } from './portal-core.mjs'
process.env.FUNCTIONS_EMULATOR = 'true'
if (process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080') throw new Error('emulator only')
initializeApp({ projectId: 'demo-ttf' })
const db = getFirestore(), files = new Map<string, Buffer>()
const bucket = () => ({ file: (n: string) => ({ name: n, save: async (b: Buffer) => { files.set(n, b) }, download: async () => [files.get(n)], delete: async () => { files.delete(n) }, exists: async () => [files.has(n)] }) })
class HttpsError extends Error { constructor(public code: string, m: string) { super(m) } }
const safeInput = (fn: () => unknown) => { try { return fn() } catch (e) { throw new HttpsError('invalid-argument', (e as Error).message) } }
const member = async (req: { uid: string }) => { const { member, locked } = await readMember(db, req.uid) as any; if (locked || !member) throw new HttpsError('failed-precondition', '請先加入班級。'); return member }
const assess = async (prompt: string, _a: unknown, _s: unknown, parse: (raw: string) => unknown) => { const t = /"([A-Z][^"]+\.)"/.exec(prompt)?.[1] ?? prompt.match(/[A-Z][a-z' ]+\./)?.[0] ?? ''
  return parse(JSON.stringify({ transcript: t, said_time: '', accuracy: 92, fluency: 92, completeness: 92, feedback: 'stub' })) }
const common = { db, bucket, Timestamp, HttpsError, member, safeInput, assess } as any
const r = createRoutines(common), s1 = createSafari({ ...common, version: 1 }), s2 = createSafari({ ...common, version: 2 })
const calls: Record<string, (req: any) => Promise<unknown>> = {
  joinStudent: async q => { const id = await joinStudentId(db, q.uid, q.data.studentId) as any; return { joined: true, classId: id.classId } },
  routinesState: r.state, routinesAnswer: r.answer, scoreRoutineSpeaking: r.speak, routinesGameDone: r.gameDone,
  safariState: s1.state, safariPuzzle: s1.puzzle, safariCount: s1.count, safariAnswer: s1.answer, scoreSafariSpeaking: s1.speak, safariStamp: s1.stamp,
  safari2State: s2.state, safari2Puzzle: s2.puzzle, safari2Count: s2.count, safari2Answer: s2.answer, scoreSafari2Speaking: s2.speak, safari2Stamp: s2.stamp,
  practiceStatus: async () => ({ remaining: 8 }),
}
const portal = createPortal({ db, bucket, Timestamp, auth: { verifyIdToken: async () => { throw new Error() } }, appCheck: { verifyToken: async () => ({}) }, pinSecret: () => pin, imageSecret: () => '', enabled: () => false, origin: () => 'http://127.0.0.1:3001',
  teacherExtra: async (a: string, b: unknown, f: unknown) => (await r.teacherAction(a, b as any, f as any)) ?? (await s1.teacherAction(a, b as any, f as any)) ?? s2.teacherAction(a, b as any, f as any) } as any)
const pin = pinHash('000000')
export function emuPreview(): Plugin {
  return { name: 'emu', configureServer(server) { server.middlewares.use(async (req, res, next) => {
    const url = new URL(req.url ?? '/', 'http://x'), cloud = url.pathname.startsWith('/__preview/cloud/'), api = url.pathname.startsWith('/api/monster/')
    if (!cloud && !api) return next()
    const chunks: Buffer[] = []; for await (const c of req) chunks.push(Buffer.from(c))
    const body = JSON.parse(Buffer.concat(chunks).toString() || '{}'), extra: string[] = []
    const send = (d: unknown, status = 200) => { res.statusCode = status; res.setHeader('Set-Cookie', extra); res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(d)) }
    if (cloud) {
      const uid = /emu_uid=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1] ?? randomUUID(); extra.push(`emu_uid=${uid}; Path=/; HttpOnly`)
      try { return send(await calls[url.pathname.split('/').at(-1)!]({ uid, data: body })) } catch (e) { return send({ error: (e as Error).message }, 400) }
    }
    let status = 200
    const out: any = { set: () => out, setHeader: () => out, type: () => out, status: (n: number) => { status = n; return out }, cookie: (k: string, v: string) => { extra.push(`${k}=${v}; Path=/; HttpOnly`); return out }, clearCookie: () => out, json: (d: unknown) => send(d, status), send: (d: unknown) => send(d, status), end: () => send({}, status) }
    const headers = { ...req.headers, 'x-firebase-appcheck': 'stub', origin: 'http://127.0.0.1:3001' } as any
    await portal({ is: () => true, path: url.pathname, method: req.method, query: {}, body, ip: '127.0.0.1', headers, get: (k: string) => headers[k.toLowerCase()] } as any, out)
  }) } }
}
