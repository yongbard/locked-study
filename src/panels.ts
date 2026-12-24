// 퍼즐 모형. 규칙은 rules.ts, 입력을 나눠 주는 일은 main.ts 가 한다.
import * as THREE from 'three';
import { beam, drawn, range, tilt, wet, type Data, type Rule } from './rules';
import { sfx } from './sound';
import { FONT, canvasTex, constellation, engraved, glyph, rng, tree, wheelBand } from './textures';

export interface Kit {
  add(p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x?: number, y?: number, z?: number, shadow?: boolean): THREE.Mesh;
  rbox(w: number, h: number, d: number, r?: number): THREE.BufferGeometry;
  brass: THREE.MeshStandardMaterial; oldBrass: THREE.MeshStandardMaterial; steel: THREE.MeshStandardMaterial; iron: THREE.MeshStandardMaterial; ebony: THREE.Material;
}
export interface Panel {
  /** 누른 자리 → 둘 수. 수가 아니면 null (고르기, 노래 듣기) */
  tap(p: number[], x: number, y: number): number | null;
  swipe?(p: number[], x: number, dir: number): number | null; // 0 위 1 오른쪽 2 아래 3 왼쪽
  over?(p: number[], x: number, y: number): number | null;    // 끄는 동안 지나간 자리
  tick(p: number[], dt: number, t: number, solved: boolean): void;
  quiet?: boolean;                                            // 스스로 소리를 낸다
}
type Make = (k: Kit, g: THREE.Group, d: Data, r: Rule) => Panel;
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const TAU = Math.PI * 2;
/** 좌표 목록에서 가장 가까운 것. lim 보다 멀면 -1 */
const nearest = (list: (readonly [number, number])[], x: number, y: number, lim: number) => { let b = -1, d = lim; list.forEach(([a, c], i) => { const q = Math.hypot(a - x, c - y); if (q < d) { d = q; b = i; } }); return b; };
const gridAt = (n: number, s: number) => Array.from({ length: n * n }, (_, i) => [(i % n - (n - 1) / 2) * s, ((n - 1) / 2 - Math.floor(i / n)) * s] as const);
const gem = (color: string, on = 0) => new THREE.MeshPhysicalMaterial({ color, roughness: .08, metalness: .1, clearcoat: 1, emissive: color, emissiveIntensity: on, flatShading: true });
const glowing = (color: string, on = 1.6) => new THREE.MeshStandardMaterial({ color: '#000', emissive: color, emissiveIntensity: on });
const flat = (g: THREE.BufferGeometry) => g.rotateX(Math.PI / 2); // 원통의 축을 면 밖으로
/** 누르면 고르고 다시 누르면 옮기는 퍼즐(물병, 기둥) */
function pickTwo(xs: number[], w: number) {
  const st = { sel: -1 };
  return { st, tap(p: number[], x: number, legal: (p: number[]) => number[], can: (p: number[], i: number) => boolean) {
    const i = xs.findIndex(v => Math.abs(v - x) < w); if (i < 0) { st.sel = -1; return null; }
    if (st.sel < 0) { if (can(p, i)) { st.sel = i; sfx.tick(); } return null; }
    const a = st.sel * 3 + i; const same = st.sel === i; st.sel = -1; return !same && legal(p).includes(a) ? a : null;
  } };
}
const board = (k: Kit, g: THREE.Group, w = 1.26, h = 1.16) => { k.add(g, k.rbox(w + .08, h + .08, .03, .012), k.brass, 0, 0, .005); k.add(g, k.rbox(w, h, .03, .012), k.iron, 0, 0, .012); };

const lights: Make = (k, g, d, r) => {
  board(k, g); const n = d.n!, f = 3 / n, at = gridAt(n, 1.11 / n), ms = at.map(([x, y]) => { k.add(g, new THREE.TorusGeometry(.145 * f, .022 * f, 14, 48), k.brass, x, y, .035); k.add(g, new THREE.CircleGeometry(.14 * f, 40), k.oldBrass, x, y, .03); const m = gem('#9fc4ff'); k.add(g, flat(new THREE.CylinderGeometry(.085 * f, .125 * f, .07, 8)), m, x, y, .06); return m; });
  return { tap: (_p, x, y) => { const i = nearest(at, x, y, .6 * 1.11 / n); return i < 0 ? null : i; }, tick(p, dt) { ms.forEach((m, i) => { m.emissiveIntensity = damp(m.emissiveIntensity, p[i] ? .75 : 0, 9, dt); m.color.set(p[i] ? '#9fc4ff' : '#1c2436'); }); } };
};
const slide: Make = (k, g, d, r) => {
  board(k, g); const at = gridAt(3, .375), S = 1.125;
  const pic = engraved(1024, 1024, (c, w) => {
    const u = w / 1024; c.lineWidth = 9 * u;
    c.beginPath(); c.arc(700 * u, 270 * u, 150 * u, 0, 7); c.stroke(); for (const [x, y, r] of [[650, 230, 26], [745, 300, 38], [720, 190, 18]]) { c.beginPath(); c.arc(x * u, y * u, r * u, 0, 7); c.stroke(); }
    const r = rng(9); for (let i = 0; i < 26; i++) { const x = r() * 1000 * u, y = r() * 420 * u; if (Math.hypot(x - 700 * u, y - 270 * u) < 190 * u) continue; c.beginPath(); c.arc(x, y, (4 + r() * 7) * u, 0, 7); c.fill(); }
    c.beginPath(); c.moveTo(180 * u, 690 * u); c.lineTo(700 * u, 690 * u); c.quadraticCurveTo(670 * u, 800 * u, 590 * u, 810 * u); c.lineTo(290 * u, 810 * u); c.quadraticCurveTo(210 * u, 790 * u, 180 * u, 690 * u); c.fill();
    c.lineWidth = 14 * u; c.beginPath(); c.moveTo(430 * u, 690 * u); c.lineTo(430 * u, 200 * u); c.stroke(); c.lineWidth = 9 * u;
    c.beginPath(); c.moveTo(450 * u, 230 * u); c.quadraticCurveTo(650 * u, 470 * u, 640 * u, 640 * u); c.lineTo(450 * u, 640 * u); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(410 * u, 270 * u); c.quadraticCurveTo(270 * u, 480 * u, 220 * u, 640 * u); c.lineTo(410 * u, 640 * u); c.closePath(); c.fill();
    for (let y = 0; y < 5; y++) { c.beginPath(); for (let x = 0; x <= 1024; x += 16) c.lineTo(x * u, (850 + y * 38 + Math.sin(x / 42 + y * 1.7) * 11) * u); c.stroke(); }
  }, k.brass);
  const tiles = at.slice(0, 8).map(([x, y], i) => { const t = new THREE.Group(); g.add(t); k.add(t, k.rbox(.362, .362, .05, .012), k.brass, 0, 0, .05); const f = new THREE.PlaneGeometry(.34, .34), uv = f.attributes.uv, q = f.attributes.position; for (let j = 0; j < 4; j++) uv.setXY(j, (x + q.getX(j)) / S + .5, (y + q.getY(j)) / S + .5); k.add(t, f, pic, 0, 0, .0762); t.position.set(x, y, 0); t.userData.i = i; return t; });
  let first = true;
  return { tap: (_p, x, y) => { const i = nearest(at, x, y, .26); return i < 0 ? null : i; }, tick(p, dt) { tiles.forEach((t, i) => { const [x, y] = at[p.indexOf(i)]; t.position.x = first ? x : damp(t.position.x, x, 18, dt); t.position.y = first ? y : damp(t.position.y, y, 18, dt); }); first = false; } };
};
const laser: Make = (k, g, d, r) => {
  board(k, g); const s = .222, at = gridAt(5, s), lineM = new THREE.MeshStandardMaterial({ color: '#5a4630', roughness: .7, metalness: .6 });
  for (let i = 0; i <= 5; i++) { k.add(g, new THREE.BoxGeometry(.004, s * 5, .004), lineM, (i - 2.5) * s, 0, .028); k.add(g, new THREE.BoxGeometry(s * 5, .004, .004), lineM, 0, (i - 2.5) * s, .028); }
  const mir = d.mirrors!.map(i => { const m = new THREE.Group(); m.position.set(at[i][0], at[i][1], 0); g.add(m); k.add(m, flat(new THREE.CylinderGeometry(.085, .092, .03, 32)), k.brass, 0, 0, .038); k.add(m, k.rbox(.19, .018, .085, .004), k.steel, 0, 0, .08); return m; });
  const gems = d.gems!.map(i => { const m = gem('#ffd98a'); k.add(g, new THREE.OctahedronGeometry(.062, 0), m, at[i][0], at[i][1], .085); k.add(g, new THREE.TorusGeometry(.078, .008, 8, 32), k.brass, at[i][0], at[i][1], .03); return m; });
  const Y = (2 - d.row!) * s; k.add(g, new THREE.CylinderGeometry(.045, .06, .1, 24).rotateZ(-Math.PI / 2), k.brass, -.63, Y, .08); const ray = glowing('#9fd0ff', 2.6), beams = new THREE.Group(); g.add(beams); let shown = '';
  return { tap: (_p, x, y) => { const i = nearest(d.mirrors!.map(m => at[m]), x, y, .14); return i < 0 ? null : i; }, tick(p, dt, t) {
    mir.forEach((m, i) => { m.rotation.z = damp(m.rotation.z, (p[i] ? -1 : 1) * Math.PI / 4, 16, dt); }); const b = beam(d, p); gems.forEach((m, i) => { m.emissiveIntensity = damp(m.emissiveIntensity, b.hit.has(d.gems![i]) ? 1.7 : .04, 8, dt); }); ray.emissiveIntensity = 2.4 + Math.sin(t * 9) * .25;
    if (shown === p.join()) return; shown = p.join(); for (const o of [...beams.children] as THREE.Mesh[]) { o.geometry.dispose(); beams.remove(o); }
    const c = (v: number) => THREE.MathUtils.clamp(v, -.6, 4.6);
    for (let i = 1; i < b.path.length; i++) { const [x0, y0] = b.path[i - 1].map(c), [x1, y1] = b.path[i].map(c); k.add(beams, new THREE.BoxGeometry(Math.abs(x1 - x0) * s + .013, Math.abs(y1 - y0) * s + .013, .013), ray, ((x0 + x1) / 2 - 2) * s, (2 - (y0 + y1) / 2) * s, .085, false); }
  } };
};
const digits: Make = (k, g, d, r) => {
  const X = [-.4, 0, .4], band = canvasTex(2560, 256, (c, w, h) => { c.fillStyle = '#e9dcbd'; c.fillRect(0, 0, w, h); c.fillStyle = c.strokeStyle = '#20140b'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 190px ${FONT}`; for (let i = 0; i <= 10; i++) { c.save(); c.translate(i * w / 10, h / 2); c.rotate(Math.PI / 2); c.fillText(String(i % 10), 0, 8); c.restore(); c.lineWidth = 5; c.beginPath(); c.moveTo((i + .5) * w / 10, 0); c.lineTo((i + .5) * w / 10, h); c.stroke(); } });
  const mat = new THREE.MeshStandardMaterial({ map: band, roughness: .5, metalness: .05 });
  const ws = X.map(x => { const w = new THREE.Group(); w.position.set(x, -.12, 0); g.add(w); k.add(w, new THREE.CylinderGeometry(.34, .34, .3, 64, 1, true).rotateZ(Math.PI / 2), mat); for (const s of [-1, 1]) k.add(w, new THREE.CylinderGeometry(.352, .352, .022, 64).rotateZ(Math.PI / 2), k.brass, s * .16); return w; });
  for (const s of [-1, 1]) k.add(g, new THREE.CylinderGeometry(.4, .4, .05, 64).rotateZ(Math.PI / 2), k.brass, s * .64, -.12); k.add(g, k.rbox(1.34, .3, .03, .012), k.brass, 0, .46, .012);
  k.add(g, new THREE.PlaneGeometry(1.28, .26), engraved(1280, 260, c => { c.lineWidth = 9; const X2 = [240, 640, 1040];
    c.strokeRect(X2[0] - 62, 30, 124, 200); c.beginPath(); c.moveTo(X2[0], 30); c.lineTo(X2[0], 230); for (const y of [97, 163]) { c.moveTo(X2[0] - 62, y); c.lineTo(X2[0] + 62, y); } c.stroke();
    c.strokeRect(X2[1] - 24, 110, 48, 110); c.beginPath(); c.moveTo(X2[1] - 60, 225); c.lineTo(X2[1] + 60, 225); c.stroke(); c.beginPath(); c.moveTo(X2[1], 28); c.quadraticCurveTo(X2[1] + 34, 74, X2[1], 98); c.quadraticCurveTo(X2[1] - 34, 74, X2[1], 28); c.fill();
    for (const [y, d] of [[50, 8], [110, -10], [170, 4]]) { c.strokeRect(X2[2] - 85 + d, y, 170, 50); c.beginPath(); c.moveTo(X2[2] - 55 + d, y); c.lineTo(X2[2] - 55 + d, y + 50); c.stroke(); } }, k.brass), 0, .46, .029);
  const which = (x: number) => { const i = X.findIndex(v => Math.abs(v - x) < .2); return i < 0 ? null : i; };
  return { tap: (_p, x, y) => { const i = which(x); return i === null || y > .3 ? null : i * 2; }, swipe: (_p, x, q) => { const i = which(x); return i === null || q % 2 ? null : i * 2 + (q ? 0 : 1); }, tick(p, dt) { ws.forEach((w, i) => { const a = p[i] * TAU / 10; w.rotation.x += Math.atan2(Math.sin(a - w.rotation.x), Math.cos(a - w.rotation.x)) * (1 - Math.exp(-14 * dt)); }); } };
};
const stroke: Make = (k, g, d, r) => {
  board(k, g, 1.36); const off = glowing('#6b5a3a', .25), on = glowing('#8fc6ff', 2);
  const bars = d.lines!.map(([a, b]) => { const [x0, y0] = d.stars![a], [x1, y1] = d.stars![b], m = k.add(g, new THREE.BoxGeometry(Math.hypot(x1 - x0, y1 - y0), .014, .012), off, (x0 + x1) / 2, (y0 + y1) / 2, .034, false); m.rotation.z = Math.atan2(y1 - y0, x1 - x0); return m; });
  const stars = d.stars!.map(([x, y]) => { k.add(g, flat(new THREE.CylinderGeometry(.07, .08, .03, 32)), k.brass, x, y, .04); const m = gem('#ffe9b0'), o = k.add(g, new THREE.IcosahedronGeometry(.048, 1), m, x, y, .07); return { m, o }; });
  const pickStar = (p: number[], x: number, y: number, lim: number) => { const i = nearest(d.stars!, x, y, lim); return i < 0 ? null : i; };
  return { tap: (p, x, y) => pickStar(p, x, y, .13), over: (p, x, y) => { const i = pickStar(p, x, y, .085); return i === null || i === p[p.length - 1] ? null : i; }, tick(p, dt, t) { const u = drawn(d, p); bars.forEach((b, i) => { b.material = u.has(i) ? on : off; b.scale.y = u.has(i) ? 1.7 : 1; }); stars.forEach(({ m, o }, i) => { const last = p[p.length - 1] === i; m.emissiveIntensity = damp(m.emissiveIntensity, last ? 2 + Math.sin(t * 6) * .6 : p.includes(i) ? 1 : .05, 9, dt); m.color.set(p.includes(i) ? '#ffe9b0' : '#5a4a2c'); o.scale.setScalar(last ? 1.35 : 1); }); } };
};
const scale: Make = (k, g, d, r) => {
  board(k, g, 1.36); const beamG = new THREE.Group(); beamG.position.set(0, .4, .12); g.add(beamG); k.add(beamG, k.rbox(1, .035, .035, .012), k.brass); k.add(beamG, new THREE.SphereGeometry(.04, 24, 16), k.brass);
  k.add(g, new THREE.CylinderGeometry(.02, .035, .62, 20), k.brass, 0, .1, .1); k.add(g, k.rbox(.4, .04, .16, .012), k.brass, 0, -.21, .1); k.add(g, k.rbox(1.2, .03, .2, .01), k.ebony, 0, -.5, .1);
  const pans = [-1, 1].map(s => { const o = new THREE.Group(); g.add(o); k.add(o, new THREE.CylinderGeometry(.25, .19, .03, 40), k.brass, 0, -.38, 0); for (const x of [-.22, .22]) { const c = k.add(o, new THREE.CylinderGeometry(.004, .004, .43, 6), k.oldBrass, x / 2, -.19, 0); c.rotation.z = Math.atan2(x, .38); } o.userData.s = s; return o; });
  // 크기는 무게와 상관없게 둔다
  const cols = ['#d8301e', '#2f6fe0', '#26a65b', '#e8b41e', '#8d4fd0', '#f4f4f4', '#f0761a'], size = [.062, .07, .058, .073, .064, .06, .068], n = d.weights!.length, gap = Math.min(.24, 1.2 / n), ws = d.weights!.map((_, i) => { const o = new THREE.Group(); g.add(o); k.add(o, new THREE.CylinderGeometry(size[i] * .8, size[i], .1, 28), k.steel, 0, .05, 0); k.add(o, new THREE.SphereGeometry(.022, 16, 12), k.brass, 0, .115, 0); k.add(o, new THREE.SphereGeometry(.026, 14, 10), gem(cols[i], .5), 0, .05, size[i] * .9); return o; });
  let ang = 0; const spot = ws.map(() => new THREE.Vector3()), to = new THREE.Vector3(); let first = true;
  return { tap: (_p, x, y) => { const i = nearest(spot.map(v => [v.x, v.y + .06] as const), x, y, .13); return i < 0 ? null : i; }, tick(p, dt) {
    ang = damp(ang, THREE.MathUtils.clamp(tilt(d, p) * -.022, -.26, .26), 3.5, dt); beamG.rotation.z = ang;
    for (const o of pans) o.position.set(o.userData.s * Math.cos(ang) * .47, .4 + o.userData.s * Math.sin(ang) * .47, .12);
    ws.forEach((o, i) => { if (!p[i]) to.set((i - (n - 1) / 2) * gap, -.485, .12); else { const mates = p.map((v, j) => (v === p[i] ? j : -1)).filter(j => j >= 0), m = mates.indexOf(i), row = Math.floor(m / 3), pan = pans[p[i] - 1].position; to.set(pan.x + (m % 3 - (Math.min(3, mates.length - row * 3) - 1) / 2) * .135, pan.y - .365 + row * .13, .12); } spot[i].copy(to); if (first) o.position.copy(to); else o.position.lerp(to, 1 - Math.exp(-11 * dt)); }); first = false;
  } };
};
const PITCH = [523, 587, 659, 784, 880, 1047];
const bells: Make = (k, g, d, r) => {
  board(k, g, 1.36); const n = d.bells!, tune = d.tune!, gap = 1.275 / n, at = range(n).map(i => [(i - (n - 1) / 2) * gap, .16] as const); k.add(g, k.rbox(1.28, .035, .06, .01), k.brass, 0, .4, .1);
  const bs = at.map(([x, y], i) => { const R = (.115 - i * .009) * Math.min(1, 5.4 / n), m = k.brass.clone(); m.emissive.set('#ffb64a'); m.emissiveIntensity = 0; const o = new THREE.Group(); o.position.set(x, .39, .12); g.add(o); k.add(o, new THREE.LatheGeometry([[.012, 0], [R * .5, -.02], [R * .68, -.09], [R * .78, -.2], [R, -.3], [R * .94, -.305], [R * .7, -.2]].map(q => new THREE.Vector2(q[0], q[1])), 40), m); k.add(o, new THREE.SphereGeometry(.024, 16, 12), k.steel, 0, -.31, 0); m.side = THREE.DoubleSide; return { o, m, hit: 0, x, y }; });
  const btn = glowing('#7fb2ff', .5); k.add(g, new THREE.TorusGeometry(.12, .02, 14, 48), k.brass, 0, -.34, .035); k.add(g, flat(new THREE.CylinderGeometry(.1, .11, .05, 40)), k.oldBrass, 0, -.34, .04); const tri = new THREE.Shape(); tri.moveTo(-.035, -.05); tri.lineTo(.055, 0); tri.lineTo(-.035, .05); k.add(g, new THREE.ShapeGeometry(tri), btn, 0, -.34, .067);
  const dots = tune.map((_, i) => { const m = glowing('#9fd0ff', 0); k.add(g, new THREE.SphereGeometry(.017, 14, 10), m, (i - (tune.length - 1) / 2) * Math.min(.085, 1.1 / tune.length), -.12, .035); return m; });
  let queue: number[] = [], wait = 0; const ring = (i: number) => { bs[i].hit = 1; sfx.bell(PITCH[i]); };
  return { quiet: true, tap: (_p, x, y) => { if (Math.hypot(x, y + .34) < .17) { queue = [...tune]; wait = .2; return null; } const i = at.findIndex(q => Math.abs(q[0] - x) < gap / 2); if (i < 0 || y < -.06 || y > .5) return null; queue = []; ring(i); return i; }, tick(p, dt, t, solved) {
    if (queue.length && (wait -= dt) <= 0) { ring(queue.shift()!); wait = .52; } btn.emissiveIntensity = queue.length ? 1.8 : .6;
    bs.forEach(b => { b.hit = Math.max(0, b.hit - dt * 1.7); b.m.emissiveIntensity = b.hit * 1.1 + (solved ? .12 : 0); b.o.rotation.z = Math.sin(t * 22) * b.hit * .16; }); dots.forEach((m, i) => { m.emissiveIntensity = damp(m.emissiveIntensity, i < p[0] ? 1.8 : .03, 10, dt); });
  } };
};
const levers: Make = (k, g, d, r) => {
  board(k, g, 1.36); k.add(g, new THREE.PlaneGeometry(1.32, .66), new THREE.MeshStandardMaterial({ roughness: .8, emissive: '#c9a870', emissiveIntensity: .12, map: canvasTex(2048, 1024, (c, w, h) => { c.fillStyle = '#e6d5ab'; c.fillRect(0, 0, w, h); c.strokeStyle = c.fillStyle = '#2a190c'; c.lineWidth = 8; c.strokeRect(24, 24, w - 48, h - 48); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 124px ${FONT}`; const n = Math.max(4, d.text!.length); d.text!.forEach((t, i) => c.fillText(t, w / 2, h * (i + .65 + (n - d.text!.length) / 2) / (n + .3))); }) }), 0, .23, .03);
  const X = r.start.map((_, i) => (i - (r.start.length - 1) / 2) * .21), ls = X.map(x => { k.add(g, k.rbox(.13, .36, .03, .012), k.brass, x, -.34, .03); k.add(g, k.rbox(.035, .27, .03, .008), k.iron, x, -.34, .034); const o = new THREE.Group(); o.position.set(x, -.34, .03); g.add(o); k.add(o, new THREE.CylinderGeometry(.013, .016, .16, 14).translate(0, .08, 0), k.steel); const m = gem('#ffd070', .1); k.add(o, new THREE.IcosahedronGeometry(.045, 2), m, 0, .17, 0); return { o, m }; });
  return { tap: (_p, x, y) => { const i = X.findIndex(v => Math.abs(v - x) < .106); return i < 0 || y > -.1 ? null : i; }, tick(p, dt) { ls.forEach(({ o, m }, i) => { o.rotation.x = damp(o.rotation.x, p[i] ? .62 : Math.PI - .62, 14, dt); m.emissiveIntensity = damp(m.emissiveIntensity, p[i] ? 1 : 0, 9, dt); m.color.set(p[i] ? '#ffd070' : '#4a3a20'); }); } };
};
const jugs: Make = (k, g, d, r) => {
  board(k, g, 1.36); const X = [-.42, .04, .42], R = [.17, .15, .13], CAP = d.cap!, U = Math.min(.1, .8 / CAP[0]), y0 = -.46, pour = pickTwo(X, .2); k.add(g, k.rbox(1.24, .04, .3, .012), k.brass, 0, y0 - .025, .14);
  const glass = new THREE.MeshPhysicalMaterial({ color: '#dff', roughness: .04, transparent: true, opacity: .09, depthWrite: false, clearcoat: 1, side: THREE.DoubleSide }), water = new THREE.MeshPhysicalMaterial({ color: '#04414c', roughness: .12, transparent: true, opacity: .9, clearcoat: .5, emissive: '#0a8ea0', emissiveIntensity: .42 }), gold = glowing('#ffc25a', .7);
  const js = X.map((x, i) => { const o = new THREE.Group(); o.position.set(x, y0, .16); g.add(o); const H = CAP[i] * U; const w = k.add(o, new THREE.CylinderGeometry(R[i] - .012, R[i] - .012, 1, 40).translate(0, .5, 0), water, 0, .004, 0, false); w.renderOrder = 1; k.add(o, new THREE.CylinderGeometry(R[i], R[i], H + .06, 40, 1, true), glass, 0, H / 2 + .03, 0, false).renderOrder = 2; k.add(o, new THREE.TorusGeometry(R[i], .012, 12, 44).rotateX(Math.PI / 2), k.brass, 0, H + .06, 0);
    for (let n = 1; n <= CAP[i]; n++) { const four = n === d.goal && i < 2, a = four ? 0 : 1; k.add(o, new THREE.TorusGeometry(R[i] + .002, four ? .007 : .003, 6, 36, four ? TAU : 1).rotateZ(a ? Math.PI / 2 - .5 : 0).rotateX(Math.PI / 2), four ? gold : k.oldBrass, 0, n * U, 0, false); } return { o, w }; });
  let first = true;
  return { tap: (p, x, y) => (Math.abs(y) > .62 ? null : pour.tap(p, x, r.moves, (q, i) => q[i] > 0)), tick(p, dt) { js.forEach(({ o, w }, i) => { const h = Math.max(.0001, p[i] * U); w.scale.y = first ? h : damp(w.scale.y, h, 6, dt); w.visible = w.scale.y > .003; o.position.y = damp(o.position.y, y0 + (pour.st.sel === i ? .06 : 0), 12, dt); }); first = false; } };
};
const pipes: Make = (k, g, d, r) => {
  board(k, g); const s = 1.112 / d.n!, f = s / .278, at = gridAt(d.n!, s), dry = new THREE.MeshStandardMaterial({ color: '#17120d', roughness: .6 });
  const ts = d.pipes!.map((m, i) => { const o = new THREE.Group(); o.position.set(at[i][0], at[i][1], 0); o.scale.set(f, f, 1); g.add(o); k.add(o, k.rbox(.262, .262, .04, .014), k.brass, 0, 0, .04); const mat = new THREE.MeshStandardMaterial({ color: '#06343c', roughness: .15, emissive: '#1fd0e0', emissiveIntensity: 0 }); for (const [M, w, z] of [[dry, .074, .0605], [mat, .05, .0625]] as const) { k.add(o, new THREE.CircleGeometry(w * .72, 28), M, 0, 0, z, false); for (let q = 0; q < 4; q++) if (m >> q & 1) { const b = k.add(o, new THREE.PlaneGeometry(w, .131).translate(0, .0655, 0), M, 0, 0, z, false); b.rotation.z = -q * Math.PI / 2; } } return { o, mat, first: true }; });
  k.add(g, new THREE.CylinderGeometry(.05, .05, .12, 24).rotateZ(Math.PI / 2), k.brass, -.62, at[0][1], .05);
  return { tap: (_p, x, y) => { const i = nearest(at, x, y, .68 * s); return i < 0 ? null : i; }, tick(p, dt, t) { const w = wet(d, p); ts.forEach((q, i) => { const a = -p[i] * Math.PI / 2; if (q.first) { q.o.rotation.z = a; q.first = false; } q.o.rotation.z += Math.atan2(Math.sin(a - q.o.rotation.z), Math.cos(a - q.o.rotation.z)) * (1 - Math.exp(-16 * dt)); q.mat.emissiveIntensity = damp(q.mat.emissiveIntensity, w.has(i) ? 1.05 + Math.sin(t * 3 - i * .5) * .15 : 0, 7, dt); }); } };
};
const ice: Make = (k, g, d, r) => {
  board(k, g); const n = d.n!, s = 1.116 / n, f = s / .186, at = gridAt(n, s); k.add(g, new THREE.PlaneGeometry(1.116, 1.116), new THREE.MeshPhysicalMaterial({ color: '#2f7086', roughness: .38, clearcoat: .35, clearcoatRoughness: .2, emissive: '#1b5870', emissiveIntensity: .5, map: canvasTex(768, 768, (c, w) => { c.fillStyle = '#cfe6ee'; c.fillRect(0, 0, w, w); c.strokeStyle = 'rgba(20,60,80,.35)'; c.lineWidth = 3; for (let i = 0; i <= n; i++) { const q = i * w / n; c.beginPath(); c.moveTo(q, 0); c.lineTo(q, w); c.moveTo(0, q); c.lineTo(w, q); c.stroke(); } }) }), 0, 0, .029);
  for (const i of d.walls!) k.add(g, k.rbox(s * .94, s * .94, .11, .02), k.oldBrass, at[i][0], at[i][1], .075);
  const goal = glowing('#ffc25a', 1.5); k.add(g, new THREE.TorusGeometry(.066 * f, .012 * f, 12, 40), goal, at[d.goal!][0], at[d.goal!][1], .035, false); const ball = k.add(g, new THREE.SphereGeometry(.068 * f, 32, 24), k.steel, 0, 0, .03 + .07 * f); let first = true;
  return { tap: (p, x, y) => { const dx = x - at[p[0]][0], dy = y - at[p[0]][1]; if (Math.hypot(dx, dy) < .08 || Math.max(Math.abs(x), Math.abs(y)) > .75) return null; return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 0 : 2; }, swipe: (_p, _x, q) => q, tick(p, dt, t) { const [x, y] = at[p[0]], v = 2.6 * dt, b = ball.position; if (first) { b.x = x; b.y = y; first = false; } b.x += THREE.MathUtils.clamp(x - b.x, -v, v); b.y += THREE.MathUtils.clamp(y - b.y, -v, v); goal.emissiveIntensity = 1.3 + Math.sin(t * 3) * .5; } };
};
const hanoi: Make = (k, g, d, r) => {
  board(k, g, 1.36); const X = [-.43, 0, .43], y0 = -.4, z = .23, peg = pickTwo(X, .215); k.add(g, k.rbox(1.3, .06, .42, .02), k.ebony, 0, y0 - .03, z - .03); for (const x of X) { k.add(g, new THREE.CylinderGeometry(.017, .017, .62, 20), k.brass, x, y0 + .31, z); k.add(g, new THREE.SphereGeometry(.028, 20, 14), k.brass, x, y0 + .63, z); }
  const rad = (i: number) => .098 + i * .096 / (r.start.length - 1), ds = ['#e7c26a', '#37a7a2', '#2c6d9c', '#7b3f6d', '#a8432f'].slice(0, r.start.length).map((c, i) => k.add(g, new THREE.CylinderGeometry(rad(i), rad(i), .085, 48), new THREE.MeshPhysicalMaterial({ color: c, metalness: .4, roughness: .3, clearcoat: 1, emissive: c, emissiveIntensity: .13 }), 0, 0, z)); ds.forEach((d, i) => k.add(d, new THREE.TorusGeometry(rad(i), .009, 8, 48).rotateX(Math.PI / 2), k.brass)); let first = true;
  return { tap: (p, x, y) => (Math.abs(y) > .62 ? null : peg.tap(p, x, r.moves, (q, i) => q.includes(i))), tick(p, dt) { ds.forEach((d, i) => { const up = peg.st.sel === p[i] && p.indexOf(p[i]) === i, n = p.filter((v, j) => v === p[i] && j > i).length, x = X[p[i]], far = Math.abs(d.position.x - x) > .02, y = up || far ? y0 + .72 : y0 + .045 + n * .09; if (first) d.position.set(x, y0 + .045 + n * .09, z); else { d.position.y = damp(d.position.y, y, 13, dt); if (!far || d.position.y > y0 + .62) d.position.x = damp(d.position.x, x, 13, dt); } }); first = false; } };
};

// ── 큰 맵에만 나오는 모형 ───────────────────────────────
const turnTo = (o: THREE.Object3D, a: number, dt: number) => { o.rotation.x += Math.atan2(Math.sin(a - o.rotation.x), Math.cos(a - o.rotation.x)) * (1 - Math.exp(-14 * dt)); };
const icon = (i: number, ink = '#20140b', paper = '#e9dcbd') => canvasTex(160, 160, (c, w) => { c.fillStyle = paper; c.fillRect(0, 0, w, w); c.fillStyle = c.strokeStyle = ink; c.translate(w / 2, w / 2); glyph(c, i, w * .74); });
/** 위아래로 도는 바퀴 한 줄. n 은 바퀴 둘레의 칸 수 */
function wheelRow(k: Kit, g: THREE.Group, X: number[], y: number, R: number, w: number, n: number, map: THREE.Texture) {
  const mat = new THREE.MeshStandardMaterial({ map, roughness: .5, metalness: .05 });
  const ws = X.map(x => { const o = new THREE.Group(); o.position.set(x, y, 0); g.add(o); k.add(o, new THREE.CylinderGeometry(R, R, w, 64, 1, true).rotateZ(Math.PI / 2), mat); for (const s of [-1, 1]) k.add(o, new THREE.CylinderGeometry(R + .011, R + .011, .018, 64).rotateZ(Math.PI / 2), k.brass, s * w / 2); return o; });
  const which = (x: number, yy: number) => { const i = nearest(X.map(v => [v, y] as const), x, y, w * .62); return i < 0 || Math.abs(yy - y) > R + .08 ? null : i; };
  return { tap: (_p: number[], x: number, yy: number) => { const i = which(x, yy); return i === null ? null : i * 2; }, swipe: (_p: number[], x: number, q: number) => { const i = which(x, y); return i === null || q % 2 ? null : i * 2 + (q ? 0 : 1); }, turn: (p: number[], dt: number) => ws.forEach((o, i) => turnTo(o, p[i] * TAU / n, dt)) };
}
const middle = (n: number, gap: number) => range(n).map(i => (i - (n - 1) / 2) * gap);
const digitBand = () => canvasTex(2560, 256, (c, w, h) => { c.fillStyle = '#e9dcbd'; c.fillRect(0, 0, w, h); c.fillStyle = c.strokeStyle = '#20140b'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 200px ${FONT}`; for (let i = 0; i <= 10; i++) { c.save(); c.translate(i * w / 10, h / 2); c.rotate(Math.PI / 2); c.fillText(String(i % 10), 0, 8); c.restore(); c.lineWidth = 5; c.beginPath(); c.moveTo((i + .5) * w / 10, 0); c.lineTo((i + .5) * w / 10, h); c.stroke(); } });
const code: Make = (k, g, d) => {
  board(k, g); const n = d.code!.length, gap = Math.min(.34, 1.2 / n), X = middle(n, gap);
  const w = wheelRow(k, g, X, -.06, .3, gap * .84, 8, canvasTex(2048, 256, (c, W, H) => { c.fillStyle = '#e9dcbd'; c.fillRect(0, 0, W, H); c.strokeStyle = c.fillStyle = '#20140b'; c.lineCap = 'round'; wheelBand(c, W, H); }));
  if (d.text) k.add(g, new THREE.PlaneGeometry(1.24, .15), engraved(1240, 150, (c, W, H) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${n > 3 ? 74 : 88}px ${FONT}`; d.text!.forEach((t, i) => c.fillText(t, W / 2 + X[i] * 1000, H / 2)); }, k.brass), 0, .44, .03);
  for (const y of [-.44, .33]) k.add(g, k.rbox(1.24, .035, .03, .01), k.brass, 0, y, .03);
  return { tap: w.tap, swipe: w.swipe, tick: (p, dt) => w.turn(p, dt) };
};
const sums: Make = (k, g, d) => {
  board(k, g, 1.36); const n = d.icons!.length, X = middle(n, .31), H = .56;
  k.add(g, new THREE.PlaneGeometry(1.32, H), new THREE.MeshStandardMaterial({ roughness: .8, emissive: '#c9a870', emissiveIntensity: .12, map: canvasTex(1584, 672, (c, w, h) => {
    c.fillStyle = '#e6d5ab'; c.fillRect(0, 0, w, h); c.strokeStyle = c.fillStyle = '#2a190c'; c.lineWidth = 7; c.strokeRect(16, 16, w - 32, h - 32); c.textAlign = 'center'; c.textBaseline = 'middle';
    d.eqs!.forEach((e, i) => { const x = w * (i % 2 ? .75 : .25), y = h * (Math.floor(i / 2) + .5 + (d.eqs!.length < 3 ? .5 : 0)) / 2, q = 118; const sign = (t: string, dx: number) => { c.font = `700 ${q * .85}px ${FONT}`; c.fillText(t, x + dx, y + 4); }; for (const [v, dx] of [[e.i, -285], [e.j, -65]]) { c.save(); c.translate(x + dx, y); glyph(c, d.icons![v], q); c.restore(); } sign(['+', '−', '×'][e.op], -175); sign('=', 50); sign(String(e.v), 190); });
  }) }), 0, .29, .03);
  const w = wheelRow(k, g, X, -.34, .235, .22, 10, digitBand()); X.forEach((x, i) => k.add(g, new THREE.PlaneGeometry(.1, .1), new THREE.MeshStandardMaterial({ map: icon(d.icons![i]), roughness: .7 }), x, -.045, .03));
  return { tap: w.tap, swipe: w.swipe, tick: (p, dt) => w.turn(p, dt) };
};
const rings: Make = (k, g, d) => {
  const n = d.links!.length, R = range(n + 1).map(i => .14 + i * .42 / n), mat = engraved(1024, 1024, tree, k.brass);
  const uv = (q: THREE.BufferGeometry) => { const a = q.attributes.position, u = q.attributes.uv; for (let i = 0; i < a.count; i++) u.setXY(i, a.getX(i) / 1.12 + .5, a.getY(i) / 1.12 + .5); return q; };
  k.add(g, flat(new THREE.CylinderGeometry(.6, .6, .02, 72)), k.iron, 0, 0, .01); k.add(g, new THREE.TorusGeometry(.6, .035, 16, 80), k.brass, 0, 0, .03); k.add(g, uv(new THREE.CircleGeometry(R[0] - .006, 48)), mat, 0, 0, .06);
  const rs = range(n).map(i => { const s = new THREE.Shape(); s.absarc(0, 0, R[i + 1] - .007, 0, TAU); const h = new THREE.Path(); h.absarc(0, 0, R[i] + .004, 0, TAU, true); s.holes.push(h); return k.add(g, uv(new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .004, bevelThickness: .006, bevelSegments: 2, curveSegments: 72 })), mat, 0, 0, .022 - i * .003); });
  let held = -1, from = 0; const angle = (x: number, y: number) => Math.atan2(x, y); let first = true;
  return { tap(_p, x, y) { const r = Math.hypot(x, y); held = r > .75 ? -1 : Math.max(0, Math.min(n - 1, R.slice(1).findIndex(v => r < v) < 0 ? n - 1 : R.slice(1).findIndex(v => r < v))); from = angle(x, y); return null; },
    over(_p, x, y) { if (held < 0) return null; const a = angle(x, y) - from, q = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(q) < .3) return null; from += Math.sign(q) * TAU / 12; return held * 2 + (q > 0 ? 0 : 1); },
    tick(p, dt) { rs.forEach((o, i) => { const a = -p[i] * TAU / 12; o.rotation.z = first ? a : o.rotation.z + Math.atan2(Math.sin(a - o.rotation.z), Math.cos(a - o.rotation.z)) * (1 - Math.exp(-16 * dt)); }); first = false; } };
};
const sudoku: Make = (k, g, d) => {
  board(k, g); const n = d.n!, s = 1.1 / n, at = gridAt(n, s), [bw, bh] = d.box!, given = d.icons!.map(i => icon(i, '#f3e2bd', '#5b4327')), mine = d.icons!.map(i => icon(i)), blank = canvasTex(8, 8, c => { c.fillStyle = '#e9dcbd'; c.fillRect(0, 0, 8, 8); });
  const ms = at.map(([x, y]) => { const m = new THREE.MeshStandardMaterial({ map: blank, roughness: .6, emissive: '#ff2a10', emissiveIntensity: 0 }); k.add(g, k.rbox(s * .93, s * .93, .03, .008), k.oldBrass, x, y, .03); k.add(g, new THREE.PlaneGeometry(s * .84, s * .84), m, x, y, .0462, false); return m; });
  for (let i = 0; i <= n / bw; i++) k.add(g, k.rbox(.016, 1.12, .03, .005), k.brass, (i * bw - n / 2) * s, 0, .046); for (let i = 0; i <= n / bh; i++) k.add(g, k.rbox(1.12, .016, .03, .005), k.brass, 0, (i * bh - n / 2) * s, .046);
  const clash = (p: number[], i: number) => p[i] > 0 && p.some((v, j) => j !== i && v === p[i] && (i % n === j % n || Math.floor(i / n) === Math.floor(j / n) || Math.floor(i % n / bw) === Math.floor(j % n / bw) && Math.floor(i / n / bh) === Math.floor(j / n / bh)));
  let was = '';
  return { tap: (_p, x, y) => { const i = nearest(at, x, y, s * .7); return i < 0 ? null : i; }, tick(p) { if (was === p.join()) return; was = p.join(); ms.forEach((m, i) => { m.map = p[i] ? (d.fixed![i] ? given : mine)[p[i] - 1] : blank; m.emissiveIntensity = clash(p, i) ? .28 : 0; }); } };
};
const mind: Make = (k, g, d) => {
  board(k, g, 1.36); const L = d.code!.length, X = middle(L, .225).map(x => x - .17), Y = -.38, ROWS = 5, pics = d.icons!.map(i => icon(i)), pic = (x: number, y: number, s: number) => { const m = new THREE.MeshStandardMaterial({ map: pics[0], roughness: .6 }); return { m, o: k.add(g, new THREE.PlaneGeometry(s, s), m, x, y, .046, false) }; };
  const now = X.map(x => { k.add(g, k.rbox(.21, .21, .03, .01), k.brass, x, Y, .03); return pic(x, Y, .18); }); k.add(g, k.rbox(1.28, .018, .03, .006), k.brass, 0, -.225, .03);
  const past = range(ROWS).map(r => ({ icons: range(L).map(i => pic(-.52 + i * .15, .47 - r * .143, .118)), dots: range(L).map(i => k.add(g, new THREE.SphereGeometry(.026, 18, 12), glowing('#ffc25a', 1.2), .2 + i * .1, .47 - r * .143, .045, false)) })), white = glowing('#cfe0ff', .8), gold = glowing('#ffb02e', 1.5), none = new THREE.MeshStandardMaterial({ color: '#120d09', roughness: .7 });
  const ask = new THREE.MeshStandardMaterial({ roughness: .5, emissive: '#e0a950', emissiveIntensity: .25, map: canvasTex(320, 200, (c, w, h) => { c.fillStyle = '#d9a24c'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c1007'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 104px ${FONT}`; c.fillText('확인', w / 2, h / 2 + 4); }) }); k.add(g, k.rbox(.32, .21, .04, .012), k.brass, .47, Y, .035); k.add(g, new THREE.PlaneGeometry(.28, .175), ask, .47, Y, .057, false);
  let was = '';
  return { tap: (_p, x, y) => { if (Math.abs(y - Y) > .15) return null; if (Math.abs(x - .47) < .17) return L; const i = nearest(X.map(v => [v, Y] as const), x, y, .2); return i < 0 ? null : i; }, tick(p) {
    if (was === p.join()) return; was = p.join(); now.forEach(({ m }, i) => { m.map = pics[p[i]]; }); const n = (p.length - L) / (L + 2), skip = Math.max(0, n - ROWS); ask.emissiveIntensity = new Set(p.slice(0, L)).size === L ? .3 : 0;
    past.forEach(({ icons, dots }, r) => { const q = r + skip, on = q < n, o = L + q * (L + 2); icons.forEach(({ m, o: mesh }, i) => { mesh.visible = on; if (on) m.map = pics[p[o + i]]; }); dots.forEach((m, i) => { m.material = !on ? none : i < p[o + L] ? gold : i < p[o + L] + p[o + L + 1] ? white : none; }); });
  } };
};
const scope: Make = (k, g, d) => {
  const n = d.n!, R = .52, sky = canvasTex(1280, 1280, (c, w) => { c.fillStyle = '#050b1c'; c.fillRect(0, 0, w, w); const r = rng(d.row! + 5); for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(190,210,255,${r() * .4})`; c.fillRect(r() * w, r() * w, 2, 2); } c.strokeStyle = c.fillStyle = '#fff'; for (let i = 0; i < n * n; i++) { c.save(); c.translate((i % n + .5) * w / n, (Math.floor(i / n) + .5) * w / n); constellation(c, d.row! * 100 + i, w / n * .74); c.restore(); } });
  const zoomed = 1.25 / n; sky.repeat.set(zoomed, zoomed); sky.wrapS = sky.wrapT = THREE.RepeatWrapping;
  k.add(g, flat(new THREE.CylinderGeometry(.62, .66, .06, 64)), k.brass, 0, .04, .0); k.add(g, new THREE.CircleGeometry(R, 64), new THREE.MeshBasicMaterial({ map: sky, color: '#cfdcff' }), 0, .04, .04, false); k.add(g, new THREE.TorusGeometry(R + .02, .035, 16, 72), k.oldBrass, 0, .04, .05);
  const line = glowing('#ffb02e', .9); for (const a of range(4)) { const o = k.add(g, new THREE.PlaneGeometry(.006, .12), line, Math.sin(a * Math.PI / 2) * .42, .04 + Math.cos(a * Math.PI / 2) * .42, .045, false); o.rotation.z = -a * Math.PI / 2; }
  const btn = glowing('#ff6a3a', .7); k.add(g, new THREE.TorusGeometry(.085, .016, 12, 40), k.brass, .56, -.45, .04); k.add(g, flat(new THREE.CylinderGeometry(.07, .078, .05, 32)), btn, .56, -.45, .045); const at = (v: number) => (v + .5) / n - zoomed / 2; let first = true;
  return { tap: (_p, x, y) => (Math.hypot(x - .56, y + .45) < .13 ? 4 : null), swipe: (_p, _x, q) => (q + 2) % 4, tick(p, dt) { const x = at(p[0]), y = 1 - at(p[1]) - zoomed; sky.offset.set(first ? x : damp(sky.offset.x, x, 7, dt), first ? y : damp(sky.offset.y, y, 7, dt)); first = false; } };
};
const VIEWS: Record<string, Make> = { lights, slide, laser, digits, stroke, scale, bells, levers, jugs, pipes, ice, hanoi, code, sums, rings, sudoku, mind, scope };
export const makePanel = (r: Rule, k: Kit, g: THREE.Group): Panel => VIEWS[r.id](k, g, r.d, r);
