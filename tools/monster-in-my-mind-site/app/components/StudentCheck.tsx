// "Is this you?" after typing a student ID, plus the ID badge and "switch pupil" button (RDQ 2026-12-12).
// An ID is no longer tied to one tablet, so this screen is what catches a mistyped number before anyone plays on it.
// Shared by World Routines (I, he/she), Safari Count (1, 2) and Monster in My Mind.
import './student-check.css'

export function StudentCheck({ studentId, done, total, onYes, onNo }: { studentId: string; done?: number; total?: number; onYes: () => void; onNo: () => void }) {
  return <main className="stc-page">
    <section className="stc-card" aria-labelledby="stc-title">
      <h1 id="stc-title">Is this you? <small>這是你嗎？</small></h1>
      <p className="stc-class">{studentId.slice(0, 3)} 班</p>
      <p className="stc-id">{studentId}</p>
      {done !== undefined && <p className="stc-done">{done > 0 ? <>⭐ {done} / {total} stations done<br />已經完成 <b>{done}</b> 站，從上次的進度繼續！</>
        : <>No stations done yet<br />還沒有完成的站。之前玩過的話，請檢查學號有沒有打錯。</>}</p>}
      <div className="stc-actions">
        <button type="button" className="stc-yes" onClick={onYes}>Yes! 是我 →</button>
        <button type="button" className="stc-no" onClick={onNo}>No 不是我，重新輸入</button>
      </div>
    </section>
  </main>
}

export function StudentBadge({ studentId, onSwitch }: { studentId: string; onSwitch: () => void }) {
  return <span className="stc-badge"><b aria-label={`Student ID ${studentId} / 目前登入的學號`}>👤 {studentId}</b>
    <button type="button" onClick={onSwitch}>換人登入 Switch</button></span>
}

// Station start times and hint counts are kept on the tablet until the stamp. They belong to one pupil, so drop them when
// somebody else signs in here. The current ID is only kept for this browser tab.
export function startPupil(studentId: string) {
  try {
    if (sessionStorage.getItem('pupil-id') === studentId) return
    for (const key of Object.keys(localStorage)) if (/^(wr|wrhs|sc|sc2)-(start|hints)-/.test(key)) localStorage.removeItem(key)
    sessionStorage.setItem('pupil-id', studentId)
  } catch { /* private window: nothing was remembered */ }
}
