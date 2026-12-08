import React, { useRef, useState } from 'react';
import { boxPixels } from './canvas-tools.mjs';

// One SVG per shape, drawn in the object's own canvas pixels so strokes never stretch.
export function ShapeGraphic({ element }) {
  const { width: W, height: H } = boxPixels(element), sw = element.strokeWidth, inset = sw / 2;
  const line = { stroke: element.stroke, strokeWidth: sw, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' };
  const solid = { ...line, fill: element.fill || 'none' };
  const pts = (element.points || []).map(([x, y]) => [x / 1000 * W, y / 1000 * H]);
  let body;
  switch (element.shape) {
    case 'square': body = <rect x={inset} y={inset} width={Math.max(0, W - sw)} height={Math.max(0, H - sw)} {...solid} />; break;
    case 'circle': case 'ring': body = <ellipse cx={W / 2} cy={H / 2} rx={Math.max(0, W / 2 - inset)} ry={Math.max(0, H / 2 - inset)} {...(element.shape === 'ring' ? line : solid)} />; break;
    case 'triangle': body = <polygon points={`${W / 2},${inset} ${W - inset},${H - inset} ${inset},${H - inset}`} {...solid} />; break;
    case 'cross': { const m = inset + sw * .2; body = <><line x1={m} y1={m} x2={W - m} y2={H - m} {...line} /><line x1={W - m} y1={m} x2={m} y2={H - m} {...line} /></>; break; }
    case 'check': body = <polyline points={`${W * .08},${H * .55} ${W * .38},${H * .86} ${W * .92},${H * .14}`} {...line} />; break;
    case 'draw': body = <polyline points={pts.map(p => p.join(',')).join(' ')} {...line} />; break;
    case 'line': body = <line x1={pts[0][0]} y1={pts[0][1]} x2={pts[1][0]} y2={pts[1][1]} {...line} />; break;
    case 'arrow': {
      const [[x1, y1], [x2, y2]] = pts, length = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / length, uy = (y2 - y1) / length;
      const head = Math.min(length, sw * 3 + 14), half = sw * 1.4 + 6, bx = x2 - ux * head, by = y2 - uy * head;
      body = <><line x1={x1} y1={y1} x2={bx + ux * 2} y2={by + uy * 2} {...line} strokeLinecap="butt" /><polygon points={`${x2},${y2} ${bx - uy * half},${by + ux * half} ${bx + uy * half},${by - ux * half}`} fill={element.stroke} stroke={element.stroke} strokeWidth={Math.min(sw, 4)} strokeLinejoin="round" /></>;
      break;
    }
    default: body = null;
  }
  return <svg className="sc-shape" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">{body}</svg>;
}

// Small icon for the shape menu.
export function ShapeIcon({ shape }) {
  const element = { shape, x: 0, y: 0, w: 48 / 12.8, h: 48 / 7.2, stroke: 'currentColor', strokeWidth: 4, points: shape === 'draw' ? [[60, 700], [250, 250], [450, 650], [650, 250], [900, 500]] : [[80, 900], [920, 100]] };
  return <span className="sc-shape-icon"><ShapeGraphic element={element} /></span>;
}

// Transparent layer over the canvas: each press-drag-release becomes one drawing.
export function DrawLayer({ canvasRef, scale, pen, onDone }) {
  const [points, setPoints] = useState([]), drawing = useRef(false);
  const at = event => { const r = canvasRef.current.getBoundingClientRect(); return [(event.clientX - r.left) / scale, (event.clientY - r.top) / scale]; };
  return <div className="sc-draw-layer" aria-label="手繪區：在畫布上拖曳畫線"
    onPointerDown={event => { if (event.button !== 0) return; event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); drawing.current = true; setPoints([at(event)]); }}
    onPointerMove={event => { if (drawing.current) { const p = at(event); setPoints(list => [...list, p]); } }}
    onPointerUp={() => { if (!drawing.current) return; drawing.current = false; if (points.length) onDone(points); setPoints([]); }}
    onPointerCancel={() => { drawing.current = false; setPoints([]); }}>
    {points.length > 0 && <svg viewBox="0 0 1280 720"><polyline points={points.map(p => p.join(',')).join(' ')} fill="none" stroke={pen.stroke} strokeWidth={pen.strokeWidth} strokeLinecap="round" strokeLinejoin="round" /></svg>}
  </div>;
}
