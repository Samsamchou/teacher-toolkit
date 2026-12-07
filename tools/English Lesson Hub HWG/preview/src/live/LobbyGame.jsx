import React, { useEffect, useRef, useState } from 'react';
import { AVATAR_BACKGROUNDS, AVATAR_BASE, accessoryBox, parseAvatar } from './avatar-data.mjs';
import { createFlight, stepFlight, flap } from './lobby-flight.mjs';

// Waiting-room mini game (Flappy-style): tap / space to fly the avatar through star gates.
// Runs only on this tablet: nothing is scored or uploaded. It unmounts when the lesson starts.
export function LobbyGame({ avatar, onClose }) {
  const canvasRef = useRef(null), boxRef = useRef(null);
  const [best, setBest] = useState(0);
  useEffect(() => {
    const canvas = canvasRef.current, box = boxRef.current, ctx = canvas.getContext('2d');
    const a = parseAvatar(avatar) || { c: 1, a: 0, b: 0 };
    const load = src => Object.assign(new Image(), { src });
    const body = load(`${AVATAR_BASE}c${a.c}.webp`);
    const fit = accessoryBox(a.c, a.a);
    const accessory = fit ? load(`${AVATAR_BASE}a${a.a}.webp`) : null;
    let w = 0, h = 0, game = null, raf = 0, last = 0, bestSoFar = 0;
    const stars = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + 0.4, s: Math.random() * 0.5 + 0.2 }));
    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      w = box.clientWidth; h = box.clientHeight;
      canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      game = createFlight(w, h, game?.best || bestSoFar);
    }
    function drawAvatar(x, y, r, tilt) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = AVATAR_BACKGROUNDS[a.b].color; ctx.fill();
      ctx.lineWidth = Math.max(2, r * 0.08); ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.save(); ctx.clip();
      const size = r * 2.1;
      if (body.complete && body.naturalWidth) ctx.drawImage(body, -size / 2, -size / 2 + r * 0.08, size, size);
      ctx.restore();
      if (accessory?.complete && accessory.naturalWidth) {
        const aw = size * fit.width / 100, ah = aw * accessory.naturalHeight / accessory.naturalWidth;
        ctx.drawImage(accessory, -aw / 2, -size / 2 + r * 0.08 + size * fit.y / 100 - fit.originY * ah, aw, ah);
      }
      ctx.restore();
    }
    function draw() {
      const g = game;
      const sky = ctx.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#120a3a'); sky.addColorStop(1, '#2b1d6b');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fff';
      for (const s of stars) { const x = ((s.x * w - g.distance * s.s) % w + w) % w; ctx.globalAlpha = 0.4 + s.s; ctx.fillRect(x, s.y * h, s.r, s.r); }
      ctx.globalAlpha = 1;
      for (const gate of g.gates) {
        const grad = ctx.createLinearGradient(gate.x, 0, gate.x + g.gateWidth, 0); grad.addColorStop(0, '#22d3ee'); grad.addColorStop(1, '#6366f1');
        ctx.fillStyle = grad;
        roundRect(gate.x, -20, g.gateWidth, gate.gapY - g.gap / 2 + 20);
        roundRect(gate.x, gate.gapY + g.gap / 2, g.gateWidth, h - gate.gapY - g.gap / 2 + 20);
        ctx.fillStyle = '#fde047'; ctx.font = `${Math.round(g.gateWidth * 0.5)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        if (!gate.passed) ctx.fillText('★', gate.x + g.gateWidth / 2, gate.gapY);
      }
      drawAvatar(g.x, g.y, g.radius, Math.max(-0.5, Math.min(0.7, g.vy / (h * 1.4))));
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.font = `bold ${Math.round(h * 0.07)}px "Comic Relief", "Comic Sans MS", sans-serif`;
      ctx.fillText(String(g.score), w / 2, h * 0.04);
      if (g.state !== 'playing') {
        ctx.fillStyle = 'rgba(10,6,40,.6)'; ctx.fillRect(0, h * 0.62, w, h * 0.24);
        ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle';
        ctx.font = `bold ${Math.round(h * 0.06)}px sans-serif`;
        ctx.fillText(g.state === 'ready' ? '點一下畫面開始飛！' : `撞到了！通過 ${g.score} 道門`, w / 2, h * 0.7);
        ctx.font = `${Math.round(h * 0.04)}px sans-serif`;
        ctx.fillText(g.state === 'ready' ? '一直點，讓頭像往上飛' : '點一下再玩一次', w / 2, h * 0.79);
      }
    }
    function roundRect(x, y, rw, rh) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, rw, rh, 10) : ctx.rect(x, y, rw, rh); ctx.fill(); }
    function frame(time) {
      const dt = Math.min(0.05, last ? (time - last) / 1000 : 0); last = time;
      stepFlight(game, dt);
      if (game.best > bestSoFar) { bestSoFar = game.best; setBest(bestSoFar); }
      draw();
      raf = requestAnimationFrame(frame);
    }
    function press(event) {
      if (event.type === 'keydown') { if (![' ', 'ArrowUp', 'Enter'].includes(event.key)) return; event.preventDefault(); }
      else event.preventDefault();
      if (game.state === 'crashed' && performance.now() - game.crashedAt < 500) return;
      if (game.state === 'crashed') game = createFlight(w, h, bestSoFar);
      flap(game);
    }
    function visibility() { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
    resize();
    const observer = new ResizeObserver(resize); observer.observe(box);
    canvas.addEventListener('pointerdown', press);
    window.addEventListener('keydown', press);
    document.addEventListener('visibilitychange', visibility);
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); observer.disconnect(); canvas.removeEventListener('pointerdown', press); window.removeEventListener('keydown', press); document.removeEventListener('visibilitychange', visibility); };
  }, [avatar]);
  return (
    <div className="lh-lobby-game-inner">
      <div className="lh-lobby-game-head">
        <strong>🚀 星星門飛行</strong>
        <span>最佳 {best}</span>
        <button type="button" onClick={onClose}>✕ 收起</button>
      </div>
      <div className="lh-lobby-game-box" ref={boxRef}><canvas ref={canvasRef} aria-label="等候小遊戲：點畫面讓頭像往上飛" /></div>
    </div>
  );
}
