// 캔버스로 그리는 무늬: 새김, 글귀, 기호, 시계판
import * as THREE from 'three';
import { GLYPHS } from './core';

type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;
export const FONT = '"Gowun Batang", serif';

export function canvasTex(w: number, h: number, draw: Draw, srgb = true) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** 검은 선으로 그린 그림을 금속에 새긴 것처럼 보이게 한다 */
export function engraved(w: number, h: number, draw: Draw, base: THREE.MeshStandardMaterial, depth = 2) {
  const paint: Draw = (c, W, H) => { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.strokeStyle = c.fillStyle = '#1a0f06'; c.lineCap = c.lineJoin = 'round'; draw(c, W, H); };
  const m = base.clone();
  m.map = canvasTex(w, h, paint);
  m.bumpMap = canvasTex(w, h, paint, false);
  m.bumpScale = depth;
  return m;
}

export function rng(seed: number) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
}

/** 고리 퍼즐 그림: 달과 별 아래의 나무 */
export const tree: Draw = (c, w) => {
  const r = rng(7), u = w / 1024;
  const branch = (x: number, y: number, a: number, len: number, d: number) => {
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    c.lineWidth = Math.max(4, d * 5.2) * u;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + x2) / 2 + (r() - .5) * len * .3, (y + y2) / 2, x2, y2); c.stroke();
    if (d <= 1) { c.beginPath(); c.ellipse(x2, y2, 13 * u, 7 * u, a, 0, 7); c.fill(); return; }
    const n = d > 4 ? 3 : 2;
    for (let i = 0; i < n; i++) branch(x2, y2, a + (i - (n - 1) / 2) * .62 + (r() - .5) * .25, len * (.72 + r() * .12), d - 1);
  };
  branch(512 * u, 730 * u, -Math.PI / 2, 165 * u, 6);
  for (const a of [.35, .8, 1.25, 1.9, 2.35, 2.8]) branch(512 * u, 725 * u, a, 85 * u, 3); // 뿌리
  c.lineWidth = 9 * u;
  c.beginPath(); c.moveTo(60 * u, 742 * u); c.quadraticCurveTo(512 * u, 700 * u, 964 * u, 742 * u); c.stroke();
  c.beginPath(); c.arc(215 * u, 300 * u, 62 * u, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(243 * u, 285 * u, 52 * u, 0, 7); c.fill();
};

/** 상자 앞면 원판: 햇살 무늬 */
export const sunburst: Draw = (c, w) => {
  const m = w / 2, u = w / 1024;
  for (const [R, l] of [[495, 8], [470, 4], [330, 6], [312, 3], [120, 8]]) { c.lineWidth = l * u; c.beginPath(); c.arc(m, m, R * u, 0, 7); c.stroke(); }
  for (let i = 0; i < 48; i++) {
    const a = i * Math.PI / 24, r1 = (i % 2 ? 145 : 130) * u, r2 = (i % 2 ? 235 : 300) * u;
    c.lineWidth = (i % 2 ? 5 : 11) * u;
    c.beginPath(); c.moveTo(m + Math.cos(a) * r1, m + Math.sin(a) * r1); c.lineTo(m + Math.cos(a) * r2, m + Math.sin(a) * r2); c.stroke();
  }
  for (let i = 0; i < 36; i++) {
    const a = i * Math.PI / 18;
    c.lineWidth = 6 * u;
    c.beginPath(); c.arc(m + Math.cos(a) * 400 * u, m + Math.sin(a) * 400 * u, 40 * u, a - 1.6, a + 1.6); c.stroke();
  }
};

export const plaque = (text: string): Draw => (c, w, h) => {
  c.lineWidth = 7; c.strokeRect(18, 18, w - 36, h - 36);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  let size = h * .46;
  do { c.font = `700 ${size}px ${FONT}`; size -= 2; } while (c.measureText(text).width > w - 80);
  c.fillText(text, w / 2, h / 2 + 2);
};

export function glyph(c: CanvasRenderingContext2D, i: number, s: number) {
  c.save(); c.scale(s / 100, s / 100); c.lineWidth = 8; c.lineCap = c.lineJoin = 'round';
  const line = (...p: number[]) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]); c.stroke(); };
  switch (GLYPHS[i]) {
    case 'sun': c.beginPath(); c.arc(0, 0, 17, 0, 7); c.stroke();
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; line(Math.cos(a) * 29, Math.sin(a) * 29, Math.cos(a) * 41, Math.sin(a) * 41); } break;
    case 'moon': c.beginPath(); c.arc(0, 0, 36, .75, 5.53); c.arc(17, 0, 26, 5.2, 1.08, true); c.closePath(); c.fill(); break;
    case 'star': c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? 16 : 40; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); break;
    case 'eye': c.beginPath(); c.moveTo(-42, 0); c.quadraticCurveTo(0, -46, 42, 0); c.quadraticCurveTo(0, 46, -42, 0); c.stroke(); c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill(); break;
    case 'wave': for (const y of [-20, 0, 20]) { c.beginPath(); c.moveTo(-38, y); c.bezierCurveTo(-20, y - 20, -14, y + 20, 0, y); c.bezierCurveTo(14, y - 20, 20, y + 20, 38, y); c.stroke(); } break;
    case 'leaf': c.beginPath(); c.moveTo(0, -42); c.quadraticCurveTo(36, -4, 0, 28); c.quadraticCurveTo(-36, -4, 0, -42); c.stroke(); line(0, -16, 0, 42); break;
    case 'peak': line(-40, 30, -10, -30, 10, 8, 20, -8, 40, 30, -40, 30); break;
    case 'glass': line(-26, -36, 26, -36, -26, 36, 26, 36, -26, -36); break;
  }
  c.restore();
}

/** 번호마다 다른 별자리. (0, 0) 가운데에 크기 s 로 그린다 */
export function constellation(c: CanvasRenderingContext2D, id: number, s: number) {
  const r = rng(id * 7919 + 13); for (let i = 0; i < 5; i++) r(); const n = 5 + Math.floor(r() * 3), pts: number[][] = [];
  for (let k = 0; pts.length < n && k < 300; k++) { const q = [(r() - .5) * s * .86, (r() - .5) * s * .86]; if (pts.every(o => Math.hypot(o[0] - q[0], o[1] - q[1]) > s * .2)) pts.push(q); }
  c.save(); c.globalAlpha = .6; c.lineWidth = s * .012; c.beginPath(); pts.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); if (r() > .5) c.lineTo(pts[1][0], pts[1][1]); c.stroke(); c.globalAlpha = 1; pts.forEach((q, i) => { c.beginPath(); c.arc(q[0], q[1], s * (i % 3 ? .022 : .036), 0, 7); c.fill(); }); c.restore();
}

/** 기호 원통. 캔버스 X 가 원통 둘레, 기호의 위쪽이 +X 를 본다 */
export const wheelBand: Draw = (c, w, h) => {
  for (let i = 0; i <= 8; i++) {
    c.save(); c.translate(i * w / 8, h / 2); c.rotate(Math.PI / 2); glyph(c, i % 8, h * .72); c.restore();
    c.lineWidth = 6; c.beginPath(); c.moveTo((i + .5) * w / 8, 0); c.lineTo((i + .5) * w / 8, h); c.stroke();
  }
};

/** 야광 기호 + 순서 점 */
export const luminous = (i: number, order: number) => canvasTex(256, 320, (c, w) => {
  c.strokeStyle = c.fillStyle = '#fff'; c.shadowColor = '#fff'; c.shadowBlur = 10;
  c.save(); c.translate(w / 2, 125); glyph(c, i, 200); c.restore();
  for (let k = 0; k < order; k++) { c.beginPath(); c.arc(w / 2 + (k - (order - 1) / 2) * 40, 278, 12, 0, 7); c.fill(); }
});

export const dial: Draw = (c, w) => {
  const m = w / 2;
  const g = c.createRadialGradient(m, m, 0, m, m, m);
  g.addColorStop(0, '#f1e6cb'); g.addColorStop(.8, '#e2d2ab'); g.addColorStop(1, '#a98d5c');
  c.fillStyle = g; c.fillRect(0, 0, w, w);
  c.fillStyle = c.strokeStyle = '#1c130b';
  for (const [R, l] of [[.95, 5], [.87, 3], [.55, 2]]) { c.lineWidth = l * w / 1024; c.beginPath(); c.arc(m, m, R * m, 0, 7); c.stroke(); }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${w * .088}px Georgia, serif`;
  ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => {
    c.save(); c.translate(m, m); c.rotate(i * Math.PI / 6); c.fillText(t, 0, -m * .71); c.restore();
  });
  for (let i = 0; i < 60; i++) {
    c.save(); c.translate(m, m); c.rotate(i * Math.PI / 30); c.fillRect(-(i % 5 ? 2 : 5) * w / 1024, -m * .95, (i % 5 ? 4 : 10) * w / 1024, m * .08); c.restore();
  }
};

/** 닦은 금속의 잔흠집 (거칠기 지도) */
export function scratches() {
  const r = rng(3);
  const t = canvasTex(512, 512, (c, w) => {
    c.fillStyle = 'rgb(150,150,150)'; c.fillRect(0, 0, w, w);
    for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * w, q = 20 + r() * 80, g = c.createRadialGradient(x, y, 0, x, y, q), v = r() > .5 ? 255 : 60; g.addColorStop(0, `rgba(${v},${v},${v},.10)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); }
    for (let i = 0; i < 700; i++) { const x = r() * w, y = r() * w, a = r() * 7, l = 6 + r() * 46; c.strokeStyle = `rgba(255,255,255,${.06 + r() * .2})`; c.lineWidth = .6 + r(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  }, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
