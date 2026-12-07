import React, { useEffect, useState } from 'react';
import {
  AVATAR_ACCESSORIES, AVATAR_BACKGROUNDS, accessoryBox, AVATAR_BASE, AVATAR_CHARACTERS,
  avatarCode, avatarName, groupMembersText, parseAvatar, randomAvatar, rememberAvatar,
} from './avatar-data.mjs';
import { LobbyGame } from './LobbyGame.jsx';
import './avatar.css';

// Layered avatar: background circle → character → accessory.
export function Avatar({ code, size = 96, title }) {
  const a = parseAvatar(code);
  if (!a) return <span className="lh-avatar lh-avatar-empty" style={{ '--avatar-size': `${size}px` }} aria-hidden="true">?</span>;
  const box = accessoryBox(a.c, a.a);
  return (
    <span className="lh-avatar" style={{ '--avatar-size': `${size}px`, '--avatar-bg': AVATAR_BACKGROUNDS[a.b].color }} title={title} role="img" aria-label={title || avatarName(code)}>
      <img src={`${AVATAR_BASE}c${a.c}.webp`} alt="" draggable="false" />
      {box && <img className="lh-avatar-acc" src={`${AVATAR_BASE}a${a.a}.webp`} alt="" draggable="false"
        style={{ top: `${box.y}%`, width: `${box.width}%`, transform: `translate(-50%, ${-box.originY * 100}%)` }} />}
    </span>
  );
}

const TABS = [['c', '角色', AVATAR_CHARACTERS], ['a', '配件', AVATAR_ACCESSORIES], ['b', '背景', AVATAR_BACKGROUNDS]];

// Kahoot-style picker: character / accessory / background tabs, dice, Done.
export function AvatarPicker({ value, onDone, onCancel, busy }) {
  const [draft, setDraft] = useState(parseAvatar(value) || parseAvatar(randomAvatar()));
  const [tab, setTab] = useState('c');
  const items = TABS.find(t => t[0] === tab)[2];
  const preview = avatarCode(draft);
  return (
    <section className="lh-avatar-picker" aria-label="換頭像">
      <div className="lh-avatar-picker-preview">
        <Avatar code={preview} size={96} />
        <div className="lh-avatar-picker-name">
          <strong>{avatarName(preview)}</strong>
          <button type="button" className="lh-avatar-dice" onClick={() => setDraft(parseAvatar(randomAvatar()))}>🎲 隨機</button>
        </div>
      </div>
      <nav className="lh-avatar-tabs" role="tablist">
        {TABS.map(([key, label]) => <button type="button" role="tab" key={key} aria-selected={tab === key} onClick={() => setTab(key)}>{label}</button>)}
      </nav>
      <div className="lh-avatar-grid" role="listbox" aria-label={TABS.find(t => t[0] === tab)[1]}>
        {items.map(item => {
          const next = { ...draft, [tab]: item.id };
          return (
            <button type="button" role="option" key={item.id} aria-selected={draft[tab] === item.id} onClick={() => setDraft(next)}>
              {tab === 'b' ? <span className="lh-avatar-swatch" style={{ background: item.color }} /> : <Avatar code={avatarCode(next)} size={56} />}
              <small>{item.name || item.label}</small>
            </button>
          );
        })}
      </div>
      <div className="lh-avatar-picker-actions">
        {onCancel && <button type="button" onClick={onCancel} disabled={busy}>取消</button>}
        <button type="button" className="lh-primary" disabled={busy} onClick={() => onDone(preview)}>完成 ✓</button>
      </div>
    </section>
  );
}

// Student waiting room: avatar card on the left; after 30 s a mini-game card appears beside it.
// Playing the game gives it 2/3 of the width. Leaving the lobby (teacher presses 開始上課) unmounts all of this.
export const GAME_DELAY_MS = 30_000;
export function StudentLobby({ me, onAvatar, gameDelay = GAME_DELAY_MS }) {
  const [editing, setEditing] = useState(!me?.avatar);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [gameReady, setGameReady] = useState(gameDelay <= 0), [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (gameReady) return;
    const timer = setTimeout(() => setGameReady(true), gameDelay);
    return () => clearTimeout(timer);
  }, [gameDelay, gameReady]);
  async function save(code) {
    setBusy(true); setError('');
    try { rememberAvatar(code); await onAvatar(code); setEditing(false); }
    catch (e) { setError(e.message || '頭像沒有存成功，請再按一次。'); }
    finally { setBusy(false); }
  }
  const group = me?.members?.length > 1;
  return (
    <div className="lh-lobby" data-playing={playing} data-game-ready={gameReady}>
      <section className="lh-lobby-me">
        {!editing && <p className="lh-eyebrow">你已加入課堂，等老師開始</p>}
        {editing ? <AvatarPicker value={me?.avatar} busy={busy} onDone={save} onCancel={me?.avatar ? () => setEditing(false) : undefined} /> : <>
          <Avatar code={me?.avatar} size={playing ? 120 : 200} />
          <h2>{avatarName(me?.avatar)}</h2>
          <p className="lh-lobby-group">{group ? `第 ${me.group} 組 · ` : ''}{groupMembersText(me)}</p>
          <button type="button" className="lh-lobby-edit" onClick={() => { setPlaying(false); setEditing(true); }}>✏️ 換頭像</button>
        </>}
        {error && <p role="alert" className="lh-error">{error}</p>}
      </section>
      {gameReady && (playing
        ? <section className="lh-lobby-game"><LobbyGame avatar={me?.avatar} onClose={() => setPlaying(false)} /></section>
        : <button type="button" className="lh-lobby-game-card" onClick={() => { setEditing(false); setPlaying(true); }}>
            <span aria-hidden="true">🚀</span><strong>等候小遊戲</strong><small>用你的頭像飛過星星門！</small>
          </button>)}
    </div>
  );
}
