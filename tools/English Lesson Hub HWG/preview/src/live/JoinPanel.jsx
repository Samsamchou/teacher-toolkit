import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { joinAccess } from './join-access.mjs';

export function JoinPanel({ code, cloudMode, origin = location.origin }) {
  const { url, shared } = joinAccess(origin, code, cloudMode);
  const [qr, setQr] = useState(null);
  const [message, setMessage] = useState('');
  const dialog = useRef(null);
  useEffect(() => {
    let cancelled = false;
    setQr(null);
    setMessage('');
    if (shared) QRCode.toDataURL(url, { width: 1024, margin: 4, errorCorrectionLevel: 'M' })
      .then(data => { if (!cancelled) setQr({ url, data }); })
      .catch(() => { if (!cancelled) setMessage('QR 產生失敗，請使用下方網址。'); });
    return () => { cancelled = true; };
  }, [url, shared]);
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage('已複製學生加入網址。');
    } catch { setMessage('無法自動複製，請選取下方網址手動複製。'); }
  }
  const graphic = qr?.url === url ? <img className="lh-join-qr" src={qr.data} alt={`掃描加入課堂 ${code}`} /> : <p>正在產生 QR…</p>;
  return <section className="lh-join-panel" aria-label="學生加入課堂">
    <div>
      <h2>{shared ? '加入碼' : '本機測試碼'} <b>{code}</b></h2>
      {shared ? <>
        <p>學生可連不同 Wi-Fi；每台裝置都必須能連上本站與雲端服務。</p>
        <div className="lh-row">
          <button type="button" onClick={() => dialog.current.showModal()}>全螢幕加入畫面</button>
          <button type="button" onClick={copyLink}>複製學生網址</button>
          <a href={url} target="_blank" rel="noreferrer">開學生入口</a>
        </div>
        <p className="lh-join-url">{url}</p>
      </> : <>
        <p className="lh-note">此頁僅供本機／設定測試，不能讓學生平板掃碼加入，因此不顯示 QR。</p>
        <p className="lh-note">跨裝置 Teacher Led 須使用已啟用的雲端 HTTPS 課堂；本機課堂不會自動搬到雲端。</p>
        {url && <a href={url} target="_blank" rel="noreferrer">開同一台電腦的學生測試入口</a>}
      </>}
      <p role="status">{message}</p>
    </div>
    {shared && <>
      {graphic}
      <dialog ref={dialog} className="lh-join-dialog" aria-labelledby="lh-join-title">
        <button type="button" autoFocus onClick={() => dialog.current.close()}>關閉加入畫面</button>
        <h2 id="lh-join-title">掃描加入課堂</h2>
        <p className="lh-join-code">加入碼 {code}</p>
        {graphic}
        <p className="lh-join-url">{url}</p>
        <p>不同 Wi-Fi 也可加入；請確認平板能上網。</p>
      </dialog>
    </>}
  </section>;
}

// Shared QR state for the Wayground-style classroom stage.
export function useJoinQr(code, cloudMode, origin = location.origin) {
  const { url, shared } = joinAccess(origin, code, cloudMode);
  const [qr, setQr] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    setQr(null); setFailed(false);
    if (shared) QRCode.toDataURL(url, { width: 1024, margin: 4, errorCorrectionLevel: 'M' })
      .then(data => { if (!cancelled) setQr({ url, data }); })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [url, shared]);
  return { url, shared, qr: qr?.url === url ? qr.data : null, failed };
}

// Top-left chip: join code plus a QR button that opens a large QR dialog.
export function JoinChip({ code, join }) {
  const dialog = useRef(null);
  const [message, setMessage] = useState('');
  async function copyLink() {
    try { await navigator.clipboard.writeText(join.url); setMessage('已複製學生網址'); }
    catch { setMessage('無法自動複製，請手動選取網址'); }
  }
  return <div className="lh-join-chip">
    <span className="lh-join-chip-label">{join.shared ? '加入碼' : '本機測試碼'}</span>
    <b className="lh-join-chip-code">{code}</b>
    <button type="button" className="lh-join-chip-qr" aria-label="顯示加入 QR code" title="顯示加入 QR code" onClick={() => dialog.current.showModal()}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M3 3h8v8H3V3zm2 2v4h4V5H5zm8-2h8v8h-8V3zm2 2v4h4V5h-4zM3 13h8v8H3v-8zm2 2v4h4v-4H5zm8-2h2v2h-2v-2zm2 2h2v2h-2v-2zm2-2h2v2h-2v-2zm2 2h2v2h-2v-2zm-6 2h2v2h-2v-2zm4 0h2v2h-2v-2zm-2 2h2v2h-2v-2zm4 0h2v2h-2v-2z"/></svg>
    </button>
    <dialog ref={dialog} className="lh-join-dialog lh-join-chip-dialog" aria-labelledby="lh-join-chip-title" onClick={e => { if (e.target === dialog.current) dialog.current.close(); }}>
      <button type="button" className="lh-join-chip-close" autoFocus onClick={() => dialog.current.close()} aria-label="關閉">✕</button>
      <h2 id="lh-join-chip-title">掃描加入課堂</h2>
      <p className="lh-join-code">加入碼 {code}</p>
      {join.shared
        ? join.qr ? <img className="lh-join-qr" src={join.qr} alt={`掃描加入課堂 ${code}`} /> : <p>{join.failed ? 'QR 產生失敗，請使用下方網址。' : '正在產生 QR…'}</p>
        : <p className="lh-note">本機測試課堂不能讓平板掃碼加入，因此不顯示 QR。</p>}
      <p className="lh-join-url">{join.url}</p>
      <div className="lh-row lh-join-chip-links">
        {join.shared && <button type="button" onClick={copyLink}>複製學生網址</button>}
        {join.url && <a href={join.url} target="_blank" rel="noreferrer">{join.shared ? '開學生入口' : '開同一台電腦的學生測試入口'}</a>}
      </div>
      <p role="status">{message}</p>
    </dialog>
  </div>;
}
