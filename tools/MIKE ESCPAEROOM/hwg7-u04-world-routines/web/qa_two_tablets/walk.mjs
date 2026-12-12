// Two tablets = two browser contexts with nothing shared. Real server code on the Firestore emulator.
import { chromium } from '@playwright/test'
import { mkdirSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const OUT = process.argv[2], BASE = 'http://127.0.0.1:3001', ID = '60199'
mkdirSync(OUT, { recursive: true })
const bank = v => JSON.parse(readFileSync(`functions/routines${v === 'hs' ? '-hs' : ''}-content.json`, 'utf8')).stations
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), errors = []
async function tablet(name, size = { width: 1180, height: 820 }) {
  const ctx = await browser.newContext({ viewport: size }), page = await ctx.newPage()
  page.on('console', m => { if (m.type() === 'error' && !/401|ERR_ABORTED/.test(m.text())) errors.push(name + ' ' + m.text()) }); page.on('pageerror', e => errors.push(name + ' pageerror ' + e.message))
  await page.addInitScript(() => { localStorage.setItem('wr-clips', 'opening,ending'); localStorage.setItem('wrhs-clips', 'opening,grammar,ending') })
  const btn = n => page.getByRole('button', { name: n })
  return { ctx, page, btn, shot: n => page.waitForTimeout(500).then(() => page.screenshot({ path: `${OUT}/${n}.png` })),
    call: (fn, data) => page.evaluate(async ([fn, data]) => { const r = await fetch('/__preview/cloud/' + fn, { method: 'POST', body: JSON.stringify(data) }); return { status: r.status, body: await r.json() } }, [fn, data]),
    async login(path, start, id = ID) { await page.goto(BASE + path); await page.getByLabel(/Student ID/).fill(id); await btn(start).click(); await page.getByText('這是你嗎？').waitFor() } }
}
const wav = (() => { const n = 32000, b = Buffer.alloc(44 + n); b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(16000, 24); b.writeUInt32LE(32000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n, 40); for (let i = 0; i < n / 2; i++) b.writeInt16LE(Math.round(8000 * Math.sin(i / 9)), 44 + i * 2); return b.toString('base64') })()
async function finish(t, v, st, stars = 2) {
  const x = { variant: v, station: st.id }
  const a = st.mode === 'drag' ? await t.call('routinesAnswer', { ...x, slots: st.drag.slots, code: st.code }) : await t.call('scoreRoutineSpeaking', { ...x, attemptId: crypto.randomUUID(), audio: wav })
  assert.equal(a.body.passed, true, st.id + JSON.stringify(a)); const g = await t.call('routinesGameDone', { ...x, stars, score: 600 }); assert.equal(g.status, 200, JSON.stringify(g))
}
const done = (t, n) => t.page.locator('.wr-pin.done').count().then(c => assert.equal(c, n, 'stamps on the map'))
for (const [v, path] of [['i', '/world-routines'], ['hs', '/world-routines-he-she']]) {
  const S = bank(v), A = await tablet('A'), B = await tablet('B')
  await A.login(path, /Start the trip/); await A.page.getByText('還沒有完成的站').waitFor(); if (v === 'i') await A.shot('1_A_check_new'); await A.btn(/Yes! 是我/).click()
  await A.page.locator('.wr-pin').first().waitFor()
  if (v === 'i') { // station 1 through the real screens
    await A.page.locator('.wr-pin').first().click(); await A.btn(/Listen to the question/).click({ force: true }); await A.btn(/Open the puzzle/).click({ timeout: 15000 }); await A.btn(/I got it/).click()
    for (const w of S[0].drag.slots) await A.page.locator('.wr-chips button.wr-word', { hasText: new RegExp(`^${w}$`) }).click()
    for (const k of S[0].code) await A.page.locator('.wr-keys button', { hasText: new RegExp(`^${k}$`) }).click()
    await A.btn(/Check 送出/).click(); await A.btn(/Listen 聽句子/).click(); await A.btn(/Watch the story/).click({ timeout: 30000 })
    await A.page.waitForFunction(() => document.querySelector('.wr-video video')?.duration > 0); await A.page.locator('.wr-video video').evaluate(x => { x.currentTime = x.duration - .3 })
    await A.btn(/Play the game/).click({ timeout: 15000 }); await A.page.locator('iframe[title="Game"]').waitFor()
    await A.page.evaluate(() => window.postMessage({ channel: 'world-routines', type: 'game-done', stars: 3, score: 1200 }, location.origin))
    await A.page.getByText('Stamp! 護照蓋章！').waitFor(); await A.btn(/Back to the map/).click(); await done(A, 1)
  } else await finish(A, v, S[0])
  await finish(A, v, S[1])
  // Tablet B: a brand new browser, same ID, no release by the teacher.
  await B.login(path, /Start the trip/); await B.page.getByText('已經完成').waitFor(); assert.match(await B.page.locator('.stc-done').innerText(), /2 \/ 10/); await B.shot(`2_B_check_${v}`)
  await B.btn(/Yes! 是我/).click(); await B.page.locator('.wr-pin').first().waitFor(); await done(B, 2)
  assert.match(await B.page.locator('.wr-hint-line').innerText(), new RegExp(`3 ${S[2].country}`)); assert.match(await B.page.locator('.stc-badge').innerText(), /60199/); await B.shot(`3_B_map_${v}`)
  // Both tablets finish a different station at the same moment; A was never thrown out.
  await Promise.all([finish(A, v, S[2], 3), finish(B, v, S[3], 1)]); await finish(B, v, S[2], 1)
  const st = (await A.call('routinesState', { variant: v })).body.stations; assert.deepEqual([S[2].id, S[3].id].map(k => [st[k].gameDone, st[k].stars]), [[true, 3], [true, 1]])
  console.log(v, 'OK: 2 stamps seen on B, next = station 3, concurrent stations 3+4 both kept, stars max')
  // Mistyped ID and switching pupils on one tablet.
  await B.page.evaluate(k => localStorage.setItem(k, '1'), `${v === 'hs' ? 'wrhs' : 'wr'}-hints-usa`)
  await B.btn(/換人登入/).click(); await B.page.getByLabel(/Student ID/).fill('60188'); await B.btn(/Start the trip/).click(); await B.page.getByText('還沒有完成的站').waitFor()
  await B.btn(/不是我/).click(); await B.page.getByLabel(/Student ID/).fill('60198'); await B.btn(/Start the trip/).click(); await B.btn(/Yes! 是我/).click(); await B.page.locator('.wr-pin').first().waitFor(); await done(B, 0)
  assert.equal(await B.page.evaluate(k => localStorage.getItem(k), `${v === 'hs' ? 'wrhs' : 'wr'}-hints-usa`), null); console.log(v, 'OK: switch pupil, wrong ID, old hint counts dropped')
  // Teacher page: sees the pupil, deletes, pupil starts again.
  const T = await tablet('T'); await T.page.goto(BASE + path + '/teacher'); await T.page.getByLabel(/六碼通行碼/).fill('000000'); await T.btn('登入').click(); await T.btn('601 班').click()
  const id = T.page.locator('th', { hasText: ID }); await id.waitFor(); assert.equal(await id.locator('xpath=../td[1]').innerText(), '4'); if (v === 'i') await T.shot('4_teacher')
  await id.click({ button: 'right' }); await T.page.getByLabel(/請輸入學號/).fill(ID); const dl = T.page.waitForEvent('download'); await T.btn('確定刪除').click(); await dl; await T.page.getByText(/已刪除 60199/).waitFor()
  await T.page.locator('.sd-log li', { hasText: ID }).waitFor(); assert.equal((await A.call('routinesState', { variant: v })).body.stations[S[0].id].gameDone, false); console.log(v, 'OK: teacher table, delete, delete log')
  for (const t of [A, B, T]) await t.ctx.close()
}
for (const [path, p2] of [['/safari-count', ''], ['/safari-count-2', '2']]) {
  const core = await import(new URL('file:///C:/Temp/ttf-site-build/functions/safari-core.mjs')), V = p2 ? core.V2 : core.V1, f = n => p2 ? n.replace('Safari', 'Safari2').replace(/^safari/, 'safari2') : n
  const A = await tablet('SA'), B = await tablet('SB', { width: 390, height: 844 }), st = V.READY[0]
  await A.login(path, /Start the safari/); await A.btn(/Yes! 是我/).click(); await A.page.locator('.wr-pin').first().waitFor()
  for (const it of st.items) {
    const x = { station: st.id, item: it.key }, ok = r => assert.ok(r.body.passed, JSON.stringify(r))
    ok(await A.call(f('safariPuzzle'), { ...x, guess: it.answer })); ok(await A.call(f('safariCount'), { ...x, count: it.count }))
    ok(it.mode === 'drag' ? await A.call(f('safariAnswer'), { ...x, slots: it.drag.flatMap(d => d.slots) }) : await A.call(f('scoreSafariSpeaking'), { ...x, attemptId: crypto.randomUUID(), audio: wav }))
  }
  assert.ok((await A.call(f('safariAnswer'), { station: st.id, item: 'like', slots: st.like.drag.slots })).body.passed); assert.equal((await A.call(f('safariStamp'), { station: st.id, stars: 2, gameScore: 5 })).status, 200)
  await B.login(path, /Start the safari/); assert.match(await B.page.locator('.stc-done').innerText(), /1 \/ 6/); if (!p2) await B.shot('5_safari_check_phone'); await B.btn(/Yes! 是我/).click(); await B.page.locator('.wr-pin').first().waitFor(); await done(B, 1); if (!p2) await B.shot('6_safari_map_phone')
  console.log(path, 'OK: stamp seen on B')
  const T = await tablet('ST'); await T.page.goto(BASE + path + '/teacher'); await T.page.getByLabel(/六碼/).fill('000000'); await T.btn('登入').click(); await T.btn('601 班').click(); await T.page.locator('th', { hasText: ID }).waitFor(); console.log(path, 'OK: teacher table')
  for (const t of [A, B, T]) await t.ctx.close()
}
{ const M = await tablet('M'), P = '/festivals/monster-in-my-mind'; await M.login(P, /START/); await M.shot('7_monster_check'); await M.btn(/Yes! 是我/).click(); await M.page.locator('.stc-badge').waitFor(); await M.shot('8_monster_step1')
  M.page.on('dialog', d => d.accept()); await M.btn(/換人登入/).click(); await M.page.getByLabel(/Student ID/).waitFor(); await M.page.goto(BASE + '/teacher'); console.log('monster OK'); await M.ctx.close() }
console.log('console errors', errors.length, [...new Set(errors)].slice(0, 8)); await browser.close(); process.exit(errors.length ? 1 : 0)
