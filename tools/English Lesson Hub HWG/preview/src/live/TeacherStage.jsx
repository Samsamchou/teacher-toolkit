import React, { useEffect, useRef, useState } from 'react';
import { responseSummary } from './stage-summary.mjs';
import { correctText } from './ReviewReport.jsx';
import { inlineTypes, sentenceParts } from './parity.mjs';
import { vowelComboLabel, vowelCombos } from './domain.mjs';
export { COUNTDOWN_CHOICES, latestByStudent, responseSummary } from './stage-summary.mjs';

// Wayground-style teacher stage helpers: response summary, countdown,
// fullscreen and keyboard shortcuts. Grading authority stays on the server.

// Projector answer card after 公布答案 (spec RDQ-spec-classroom-layout-fixes-20261207 ②):
// big and on top of the question, with blanks filled in place where the question is a sentence.
export function StageSolution({ block }) {
  let body;
  if (block.modelVersion === 3 && inlineTypes.includes(block.type) && block.sentence) {
    const blanks = Object.fromEntries((block.blanks || []).map(b => [b.id, b]));
    body = <p className="lh-stage-solution-sentence">{sentenceParts(block.sentence).map((p, i) => p.blank
      ? <mark key={i}>{blanks[p.blank]?.answers?.join(' / ') || '?'}</mark> : <span key={i}>{p.text}</span>)}</p>;
  } else if (block.type === 'vowel') {
    // Letter groups in word order, written the way the iPad tags them (i_e, ar); single vowels stay single.
    body = <ul className="lh-stage-solution-chips">{(block.vowelWords || []).map((w, i) => {
      const groups = vowelCombos(w), grouped = new Set(groups.flat());
      const parts = [...groups.map(g => [g[0], vowelComboLabel(w.word, g)]), ...(w.targets || []).filter(t => !grouped.has(t)).map(t => [t, w.word[t].toLowerCase()])];
      return <li key={i}>{w.word} : {parts.sort((x, y) => x[0] - y[0]).map(p => p[1]).join(' + ')}</li>;
    })}</ul>;
  } else if (block.type === 'order' || block.type === 'sentence') {
    const steps = block.type === 'order' ? (block.correctOrder || block.items || []) : (block.correctSentences || block.sentences || []);
    body = <ol className="lh-stage-solution-steps">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol>;
  } else {
    body = <ul className="lh-stage-solution-chips">{String(correctText(block)).split('；').filter(Boolean).map((s, i) => <li key={i}>{s}</li>)}</ul>;
  }
  return <div className="lh-stage-solution" role="note" aria-label="正確答案"><strong>✓ 正確答案</strong>{body}</div>;
}

export function ResponsePanel({ block, participants, active, onShowAnswer, revealed }) {
  const s = responseSummary(block, participants, active);
  const ring = s.rate ?? 0;
  return <section className="lh-response" aria-label="作答回應">
    <div className="lh-response-ring-col">
      <div className="lh-response-ring" style={{ '--rate': `${ring * 3.6}deg` }} role="img" aria-label={`答對率 ${s.rate ?? '—'}%`}>
        <div><b>{s.rate === null ? '—' : `${s.rate} %`}</b><span>答對率</span></div>
      </div>
      <dl className="lh-response-counts">
        <div className="is-correct"><dt>✔ 正確</dt><dd>{s.correct}</dd></div>
        <div className="is-wrong"><dt>✖ 不正確</dt><dd>{s.incorrect}</dd></div>
        <div className="is-missing"><dt>… 尚未作答</dt><dd>{s.missing}</dd></div>
        {s.other > 0 && <div className="is-other"><dt>待評／不計分</dt><dd>{s.other}</dd></div>}
      </dl>
    </div>
    <div className="lh-response-main">
      <h2 className="lh-response-title">{block.title}</h2>
      <div className="lh-row lh-response-actions">
        <button type="button" className="lh-response-show" onClick={onShowAnswer}>{revealed ? '看正確答案' : '公布並看正確答案'}</button>
      </div>
      {s.options ? <ol className="lh-response-options">
        {s.options.map(o => <li key={o.i} className={revealed && o.correct ? 'is-correct' : ''}>
          <span className="lh-response-option-text">{String.fromCharCode(65 + o.i)}. {o.text}{revealed && o.correct && ' ✓'}</span>
          <span className="lh-response-option-count">{o.count} 已回答</span>
          <i style={{ width: `${(o.count / Math.max(1, s.graded + s.other)) * 100}%` }} aria-hidden="true" />
        </li>)}
      </ol> : <p className="lh-note">此題型依每位學生的對錯統計；按「看正確答案」在題目上顯示正解。</p>}
    </div>
  </section>;
}

// Remaining seconds from the server deadline, corrected for the local clock.
export function Countdown({ deadline, serverNow, phase }) {
  const received = useRef(Date.now());
  const [, tick] = useState(0);
  useEffect(() => { received.current = Date.now(); }, [deadline, serverNow]);
  useEffect(() => {
    if (!deadline || phase !== 'question') return;
    const timer = setInterval(() => tick(n => n + 1), 250);
    return () => clearInterval(timer);
  }, [deadline, phase]);
  if (!deadline) return null;
  const left = phase === 'question'
    ? Math.max(0, Math.ceil((deadline - serverNow - (Date.now() - received.current)) / 1000))
    : phase === 'paused' ? Math.max(0, Math.ceil((deadline - serverNow) / 1000)) : 0;
  const mm = String(Math.floor(left / 60)).padStart(2, '0'), ss = String(left % 60).padStart(2, '0');
  return <div className={`lh-countdown ${left <= 5 && phase === 'question' ? 'is-ending' : ''}`} role="timer" aria-label={`剩餘 ${left} 秒`}>
    <b>{mm}:{ss}</b>{phase !== 'question' && <small>{left ? '已暫停' : '時間到'}</small>}
  </div>;
}

export function useFullscreen(target, onError) {
  const [active, setActive] = useState(false);
  useEffect(() => {
    const update = () => setActive(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);
  function toggle() {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else {
      const el = target.current || document.documentElement;
      const request = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!request) { onError?.('此瀏覽器不支援全螢幕，請改用電腦版 Chrome（或按 F11）。'); return; }
      Promise.resolve(request.call(el)).catch(() => onError?.('瀏覽器不允許全螢幕，請再按一次或按 F11。'));
    }
  }
  return [active, toggle];
}

// → / Space next, ← previous, F fullscreen; ignored while typing or in dialogs.
export function useStageKeys(handlers) {
  const ref = useRef(handlers);
  ref.current = handlers;
  useEffect(() => {
    function onKey(event) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const el = event.target;
      if (el?.closest?.('input, textarea, select, [contenteditable="true"], dialog[open], .lh-annotation-active')) return;
      if (el?.tagName === 'BUTTON' && event.key === ' ') return;
      const h = ref.current;
      if (event.key === 'ArrowRight' || event.key === ' ' || event.key === 'PageDown') { event.preventDefault(); h.next?.(); }
      else if (event.key === 'ArrowLeft' || event.key === 'PageUp') { event.preventDefault(); h.previous?.(); }
      else if (event.key === 'f' || event.key === 'F') { event.preventDefault(); h.fullscreen?.(); }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
}

// In fullscreen the bottom toolbar hides after 3 s of no pointer activity near it.
export function useAutoHide(enabled) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (!enabled) { setHidden(false); return; }
    let timer;
    const show = event => {
      const near = !event || event.clientY > window.innerHeight - 140;
      if (near) { setHidden(false); clearTimeout(timer); timer = setTimeout(() => setHidden(true), 3000); }
    };
    show();
    document.addEventListener('pointermove', show);
    document.addEventListener('pointerdown', show);
    return () => { clearTimeout(timer); document.removeEventListener('pointermove', show); document.removeEventListener('pointerdown', show); };
  }, [enabled]);
  return hidden;
}
