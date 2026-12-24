import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import '@fontsource/gowun-batang/400.css';
import '@fontsource/gowun-batang/700.css';
import './style.css';
import { HINTS, advance, check, mod, newState, ringsMovedBy, store, turnRing, type State } from './core';
import { ROOMS, SAYINGS, nextMove } from './rules';
import { muted, setMuted, sfx, startAudio } from './sound';
import { FONT } from './textures';
import { CY, DOOR, KEYHOLE, KEY_AT, KEY_PITCH, KEY_YAW, RING_R, buildWorld, dirOf } from './world';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const params = new URLSearchParams(location.search);
const RAD = Math.PI / 180, TAU = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const ROOM = [1, 2, 3, 4].includes(Number(params.get('room'))) ? Number(params.get('room')) : 1;
const go = (n: number) => { params.set('room', String(n)); location.search = params.toString(); };
let s: State = newState(ROOM);
let playing = false, ending = -1;

// ── 렌더러 ─────────────────────────────────────────────
const renderer = new THREE.WebGLRenderer({ canvas: $<HTMLCanvasElement>('view'), antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#050403');
const camera = new THREE.PerspectiveCamera(35, 1, .1, 40);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .2, .55, 1); composer.addPass(bloom);
composer.addPass(new OutputPass());

// 화질: 0 전부 / 1 해상도 낮춤 / 2 더 낮추고 번짐도 끔. 느리면 스스로 내려간다
let quality = params.has('q') ? THREE.MathUtils.clamp(Number(params.get('q')) | 0, 0, 2) : 0;
const autoQuality = !params.has('q');
function resize() {
  const w = innerWidth, h = innerHeight, ratio = Math.min(devicePixelRatio, [2, 1.3, 1][quality]);
  bloom.enabled = quality < 2;
  renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
  composer.setPixelRatio(ratio); composer.setSize(w, h);
  camera.aspect = w / h; camera.fov = camera.aspect < .8 ? 56 : 35; camera.updateProjectionMatrix();
}
addEventListener('resize', () => { resize(); goal.dist = Math.min(goal.dist, farDist()); });

// ── 카메라 ─────────────────────────────────────────────
const halfH = () => Math.tan(camera.fov * RAD / 2);
const fit = (hw: number, hh: number) => Math.max(hw / (halfH() * camera.aspect), hh / halfH());
const farDist = () => Math.min(7.3, fit(1.62, 1.55) + 1);
const nearDist = () => Math.min(farDist(), ROOM > 1 ? fit(.98, 1) + 1.05 : fit(1.12, 1) + 1.1);
const homeTarget = () =>
  s.stage === 3 || s.stage === 4 ? KEY_AT :
  s.stage === 1 && !s.hasWinder ? new THREE.Vector3(.9, .5, 0) : // 열린 서랍
  new THREE.Vector3(0, CY, 0);
const cam = { target: new THREE.Vector3(0, CY, 0), yaw: -.9, pitch: .55, dist: 7 };
const goal = { target: new THREE.Vector3(0, CY, 0), yaw: .45, pitch: .3, dist: 6 };
// 가까이 보는 곳. 있으면 카메라를 고정하고 끌기는 장치만 움직인다. 없으면 끌기는 카메라만 돌린다
type Focus = 'front' | 'right' | 'back' | 'left' | 'wall';
let focus: Focus | null = null;
function look(yaw: number, pitch: number, dist = nearDist(), on: Focus | null = null) {
  focus = on; $('back').hidden = !on; document.body.classList.toggle('near', !!on); hud();
  goal.target.copy(homeTarget());
  goal.yaw = cam.yaw + Math.atan2(Math.sin(yaw - cam.yaw), Math.cos(yaw - cam.yaw)); // 가까운 쪽으로 돈다
  goal.pitch = pitch; goal.dist = dist;
}
const FACE_YAW: Record<string, number> = { front: 0, right: Math.PI / 2, back: Math.PI, left: -Math.PI / 2 };
const closeUp = (f: Exclude<Focus, 'wall'>, pitch = .1) => look(FACE_YAW[f], pitch, nearDist(), f);
const stepBack = () => look(focus === 'wall' ? 0 : cam.yaw, .28, farDist());

// ── 시작 준비 ──────────────────────────────────────────
resize();
const text = '흩어진 나무를 다시 세워라문은 상자가 열어 준다이 방의 시간이 멈춘 그 순간으로빛이 사라져야 보이는 것이 있다0123456789' + (ROOMS[ROOM] ?? []).map(r => r.plate).join('') + SAYINGS.join('');
await document.fonts.load(`700 40px ${FONT}`, text).catch(() => { /* 기본 글꼴로 새긴다 */ });
const w = await buildWorld(scene, renderer, ROOM, f => { $('bar').style.width = `${f * 100}%`; }).catch(e => { $('loadmsg').textContent = '불러오지 못했어요. 새로고침해 주세요.'; throw e; });

let dark = false, darkness = 0;
let drag: null | { kind: 'orbit' | 'none' | 'ring' | 'hand' | 'wheel' | 'panel'; index: number; from: number; delta: number; last: number; hand?: 'hour' | 'minute'; x?: number; y?: number; undo?: boolean } = null;
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const dampAngle = (a: number, b: number, k: number, dt: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * (1 - Math.exp(-k * dt));

let sayTimer = 0;
function say(t: string, ms = 4200) { const e = $('say'); e.textContent = t; e.classList.add('on'); clearTimeout(sayTimer); sayTimer = window.setTimeout(() => e.classList.remove('on'), ms); }
const save = () => { if (playing && s.stage < 5) store.set(ROOM, s); };
const FACES = ['front', 'right', 'back', 'left'] as const, FACE_NAME = ['앞', '오른쪽', '뒤', '왼쪽'];
/** 2번째 방부터: 지금 다가가 있는 면. 풀었거나 떨어져 있으면 -1 */
const faceNow = () => { const f = ROOM > 1 && s.stage === 0 && focus ? FACES.indexOf(focus as 'front') : -1; return f >= 0 && !s.solved[f] ? f : -1; };
function play(f: number, a: number) {
  const { rule, panel } = w.panels[f]; if (!rule.moves(s.p[f]).includes(a)) return;
  s.p[f] = rule.act(s.p[f], a); if (!panel.quiet) { sfx.tick(); navigator.vibrate?.(6); }
  if (rule.ok(s.p[f])) {
    s.solved[f] = true; drag = null; sfx.solve(); const left = s.solved.filter(v => !v).length; say(rule.done + (left ? ` 남은 면은 ${left}개.` : ''));
    if (!left) setTimeout(() => { s.stage = 4; dark = false; sfx.slide(); say('뚜껑이 열리고 열쇠가 떠오른다. 열쇠를 누르자.', 6000); look(.3, .42, farDist()); save(); }, 2200);
  }
  hud(); save();
}
function hud() {
  if (ROOM > 1) { const f = faceNow(); $('redo').hidden = f < 0 || s.p[f].join() === w.panels[f].rule.start.join(); $('hint').textContent = f >= 0 && s.lv[f] ? `힌트 ${s.lv[f]}/3` : '힌트'; return; } $('item').hidden = !(s.hasWinder && !s.wound); $('hint').textContent = s.hintLevel ? `힌트 ${s.hintLevel}/${HINTS[s.stage].length}` : '힌트'; }

function solved() {
  sfx.solve(); hud(); save();
  const st = s.stage;
  if (st === 1) { say('나무가 제 모습을 찾았다. 아래쪽 서랍이 열렸다.'); setTimeout(() => sfx.slide(), 500); closeUp('right', .62); }
  if (st === 2) { say('시계가 다시 간다. 상자 왼쪽에서 덮개가 열렸다.'); setTimeout(() => { sfx.slide(); if (s.stage === 2) closeUp('left'); }, 1100); }
  if (st === 3) { say('뚜껑이 열리고 황동 조각들이 떠오른다.', 6000); setTimeout(() => { sfx.slide(); dark = false; if (s.stage === 3) look(.3, .42, farDist()); }, 900); }
  if (st === 4) { say('조각이 하나의 열쇠가 되었다.', 6000); look(KEY_YAW, KEY_PITCH, goal.dist); }
}

// ── 입력 ───────────────────────────────────────────────
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const aim = (e: PointerEvent) => { ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ndc, camera); };
function pick(): { kind: string; index: number } | null {
  for (const h of ray.intersectObjects(w.targets, true)) {
    let o: THREE.Object3D | null = h.object;
    while (o && !o.userData.kind) o = o.parent;
    const kind = o?.userData.kind as string | undefined;
    if (kind === 'key' && s.stage !== 4) continue;          // 아직 열쇠가 아니다
    if (kind === 'winder' && (s.stage < 1 || s.hasWinder)) continue;
    return kind ? { kind, index: o!.userData.index } : null; // 벽 같은 것이 앞을 막는다
  }
  return null;
}
const plane = new THREE.Plane(), pt = new THREE.Vector3(), nrm = new THREE.Vector3();
/** 물체 평면 위에서 12시부터 시계 방향으로 잰 각도(라디안)와 반지름 */
function angleOn(o: THREE.Object3D) {
  o.getWorldDirection(nrm); plane.setFromNormalAndCoplanarPoint(nrm, o.getWorldPosition(pt));
  if (!ray.ray.intersectPlane(plane, pt)) return null;
  o.worldToLocal(pt); return { a: Math.atan2(pt.x, pt.y), r: Math.hypot(pt.x, pt.y), x: pt.x, y: pt.y };
}
const near = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const hourAngle = () => (s.hour * 30 + s.minute / 2) * RAD, minuteAngle = () => s.minute * 6 * RAD;

const pointers = new Map<number, { x: number; y: number }>();
let moved = 0, pinch = 0;
const view = $('view');
view.addEventListener('pointerdown', e => {
  if (!playing || ending >= 0) return;
  view.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size > 1) { release(false); moved = 99; const [a, b] = [...pointers.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); return; }
  moved = 0; aim(e);
  drag = { kind: focus ? 'none' : 'orbit', index: 0, from: 0, delta: 0, last: 0 };
  const pf = faceNow();
  if (pf >= 0) {
    const a = angleOn(w.panels[pf].g), { panel } = w.panels[pf]; if (!a) return;
    drag = { ...drag, kind: 'panel', index: pf, x: a.x, y: a.y };
    if (panel.over) { const n = panel.tap(s.p[pf], a.x, a.y); if (n !== null) { if (n === s.p[pf].at(-1)) drag.undo = true; else play(pf, n); } }
    return;
  }
  // 손가락이 조금 벗어나도 가장 가까운 부품을 잡는다
  if (focus === 'right' && s.stage === 0) {
    const a = angleOn(w.ringBase);
    if (a && a.r < .8) drag = { ...drag, kind: 'ring', index: a.r < RING_R[1] ? 0 : a.r < RING_R[2] ? 1 : 2, from: a.a };
  } else if (focus === 'back' && s.stage === 1 && s.wound) {
    const a = angleOn(w.clock.g);
    if (a && a.r < .8) {
      const dh = Math.abs(near(a.a, hourAngle())), dm = Math.abs(near(a.a, minuteAngle()));
      const hand = Math.abs(dh - dm) < .26 ? (a.r > .3 ? 'minute' : 'hour') : dh < dm ? 'hour' : 'minute';
      drag = { ...drag, kind: 'hand', from: a.a, hand };
    }
  } else if (focus === 'left' && s.stage === 2) {
    const a = angleOn(w.bay);
    if (a && Math.abs(a.y) < .5 && Math.abs(a.x) < .95) drag = { ...drag, kind: 'wheel', index: THREE.MathUtils.clamp(Math.round(a.x / .35 + 1.5), 0, 3) };
  }
});
view.addEventListener('pointermove', e => {
  const q = pointers.get(e.pointerId); if (!q) return;
  const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
  if (pointers.size > 1) {
    const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch > 0 && d > 0) zoom(pinch / d); pinch = d; return;
  }
  if (!drag || drag.kind === 'none') return;
  if (drag.kind === 'orbit') {
    if (moved < 6) return;
    const k = 4.2 / Math.min(innerWidth, innerHeight * .9);
    goal.yaw -= dx * k; goal.pitch = THREE.MathUtils.clamp(goal.pitch + dy * k * .8, .04, 1.35);
    return;
  }
  aim(e);
  if (drag.kind === 'panel') { const f = drag.index, q = w.panels[f], a = angleOn(q.g), n = a && q.panel.over ? q.panel.over(s.p[f], a.x, a.y) : null; if (n !== null) { drag.undo = false; play(f, n); } return; }
  if (drag.kind === 'wheel') drag.delta += dy * .011;
  else {
    const a = angleOn(drag.kind === 'ring' ? w.ringBase : w.clock.g); if (!a) return;
    drag.delta += near(a.a, drag.from); drag.from = a.a;
  }
  const n = Math.round(drag.delta / (drag.kind === 'wheel' ? 45 * RAD : 30 * RAD));
  if (n !== drag.last) { drag.last = n; sfx.tick(); navigator.vibrate?.(6); }
});
function release(apply: boolean) {
  const d = drag; drag = null;
  if (!d || !apply || d.kind === 'orbit' || d.kind === 'none') return;
  if (d.kind === 'panel') {
    const f = d.index, { panel } = w.panels[f], a = angleOn(w.panels[f].g);
    if (panel.over) { if (d.undo && moved < 8) { s.p[f] = s.p[f].slice(0, -1); sfx.tick(); hud(); save(); } return; }
    const dx = (a?.x ?? d.x!) - d.x!, dy = (a?.y ?? d.y!) - d.y!, far = Math.hypot(dx, dy) > .1;
    const n = far && panel.swipe ? panel.swipe(s.p[f], d.x!, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 0 : 2) : far ? null : panel.tap(s.p[f], d.x!, d.y!);
    if (n !== null) play(f, n); return;
  }
  if (d.kind === 'wheel') { const n = moved < 8 ? 1 : d.last; if (moved < 8) sfx.tick(); s.wheels[d.index] = mod(s.wheels[d.index] + n, 8); }
  if (d.kind === 'ring') turnRing(s, d.index, d.last);
  if (d.kind === 'hand') { if (d.hand === 'hour') s.hour = mod(s.hour + d.last, 12); else s.minute = mod(s.minute + d.last * 5, 60); }
  if (check(s)) solved(); else save();
}
const up = (e: PointerEvent) => {
  if (!pointers.delete(e.pointerId)) return;
  if (pointers.size) return;
  const idle = drag?.kind === 'orbit' || drag?.kind === 'none';
  aim(e); release(e.type === 'pointerup');
  if (idle && moved < 8 && e.type === 'pointerup') { aim(e); const p = pick(); if (p) tap(p.kind); }
};
view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
const zoom = (f: number) => { if (focus !== 'wall') goal.dist = THREE.MathUtils.clamp(goal.dist * f, 3.1, focus ? nearDist() : farDist()); };
view.addEventListener('wheel', e => { e.preventDefault(); if (playing && ending < 0) zoom(Math.exp(e.deltaY * .001)); }, { passive: false });
addEventListener('keydown', e => {
  if (!playing || ending >= 0 || (e.target as HTMLElement).tagName === 'BUTTON' && e.key === 'Enter') return;
  const k = e.key;
  if (focus) { if (k === 'Escape') stepBack(); return; }
  if (k === 'ArrowLeft') goal.yaw -= .2; else if (k === 'ArrowRight') goal.yaw += .2;
  else if (k === 'ArrowUp') goal.pitch = Math.min(1.35, goal.pitch + .1); else if (k === 'ArrowDown') goal.pitch = Math.max(.04, goal.pitch - .1);
});

function tap(kind: string) {
  if (kind === 'winder') { s.hasWinder = true; sfx.pick(); say('태엽 열쇠를 집었다. 꽂을 곳이 있을 것이다.'); hud(); save(); return; }
  if (kind === 'clock') {
    if (s.stage === 1 && s.hasWinder && !s.wound) { s.wound = true; sfx.wind(); say('태엽이 감겼다. 이제 바늘을 끌어 돌릴 수 있다.'); closeUp('back'); hud(); save(); }
    else { if (s.stage <= 1 && !s.wound) say('바늘이 꿈쩍도 하지 않는다. 아래쪽에 작은 구멍이 있다.'); if (s.stage < 3) closeUp('back'); }
    return;
  }
  if (kind === 'lamp') {
    dark = !dark; sfx.lamp();
    say(!dark ? '불을 다시 켰다.' : ROOM === 1 && s.stage < 3 ? '램프를 끄자 촛불도 함께 꺼졌다. 어둠 속에서 무언가 빛난다.' : '방이 어두워졌다.'); return;
  }
  if (kind === 'wallclock') { focus = 'wall'; $('back').hidden = false; document.body.classList.add('near'); goal.target.set(-2.9, 2.5, -7.9); goal.yaw = cam.yaw = near(cam.yaw, 0); goal.yaw = 0; goal.pitch = 0; goal.dist = Math.max(4, Math.min(6, fit(1.4, 1.4))); say('벽시계는 멈춰 있다.'); return; }
  if (kind === 'key') { finish(); return; }
  if (kind === 'door') { say('잠겨 있다. 열쇠가 필요하다.'); return; }
  if (kind === 'candle') { say('촛불이 조용히 흔들린다.'); return; }
  if (kind === 'books') { say('오래된 백과사전이다. 상자 이야기는 없다.'); return; }
  if (s.stage >= 3) return; // 조각 퍼즐은 둘러보기로 푼다
  if (kind === 'bay' || kind === 'wheel') { if (s.stage < 2) say('덮개가 단단히 닫혀 있다.'); closeUp('left'); return; }
  // 테두리·뚜껑·틈을 눌러도 지금 마주 보는 면으로 다가간다
  const facing = () => Object.keys(FACE_YAW).reduce((a, b) => (Math.abs(near(cam.yaw, FACE_YAW[a])) <= Math.abs(near(cam.yaw, FACE_YAW[b])) ? a : b));
  if (kind === 'box' && focus) return;
  const f = kind === 'ring' ? 'right' : kind === 'box' ? facing() : kind;
  if (!(f in FACE_YAW) || f === focus) return;
  closeUp(f as 'front');
  if (ROOM > 1) { const i = FACES.indexOf(f as 'front'); if (!s.solved[i]) say(w.panels[i].rule.intro, 6500); return; }
  if (f === 'right' && s.stage === 0) say('고리를 끌어서 돌려 보자. 가까이 보는 동안 시점은 움직이지 않는다.');
}

// ── 결말 ───────────────────────────────────────────────
const keyFrom = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
const keyIn = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), roll = new THREE.Quaternion(), zAxis = new THREE.Vector3(0, 0, 1);
const played = new Set<string>();
const once = (k: string, f: () => void) => { if (!played.has(k)) { played.add(k); f(); } };
function finish() {
  advance(s); store.clear(ROOM); store.finish(ROOM); ending = 0; played.clear(); dark = false; sfx.pick();
  keyFrom.p.copy(w.key.position); keyFrom.q.copy(w.key.quaternion);
  cam.yaw = near(cam.yaw, 0); goal.yaw = -.25; goal.pitch = .1; goal.dist = 3.4; goal.target.copy(KEYHOLE);
  document.body.classList.add('ending');
}
const ease = (t: number) => { t = THREE.MathUtils.clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function runEnding(dt: number) {
  ending += dt; const t = ending, sc = 1 - .45 * ease(t / 2);
  w.key.scale.setScalar(sc);
  const out = KEYHOLE.clone(); out.z += .75 - .42 * ease((t - 2.4) / .7);
  w.key.position.lerpVectors(keyFrom.p, out, ease(t / 2.3)); w.key.position.y += Math.sin(ease(t / 2.3) * Math.PI) * .5;
  w.key.quaternion.slerpQuaternions(keyFrom.q, roll.setFromAxisAngle(zAxis, -Math.PI / 2 * ease((t - 3.3) / .6)).multiply(keyIn), ease(t / 2.1));
  if (t > 3) once('in', () => sfx.tick());
  if (t > 3.8) once('turn', () => sfx.clunk());
  if (t > 4.4) {
    once('door', () => { sfx.door(); w.door.attach(w.key); goal.target.set(DOOR.x, .2, DOOR.z); goal.dist = 5.4; goal.yaw = 0; });
    const o = ease((t - 4.4) / 2.6);
    w.door.rotation.y = o * 1.45;
    (w.doorLight.material as THREE.MeshBasicMaterial).color.setRGB(1.5 * o, 1.15 * o, .7 * o); w.doorGlow.intensity = 26 * o;
  }
  if (t > 6.3) { goal.dist = 2.6; }
  if (t > 7) once('end', () => {
    sfx.solve();
    const m = Math.floor(s.seconds / 60), q = Math.floor(s.seconds % 60);
    $('result').textContent = `${m}분 ${q}초 · 힌트 ${s.hints}번` + (ROOM < 4 ? '. 문 너머는 또 다른 서재였다.' : '');
    if (ROOM < 4) { $('endtitle').textContent = '문이 열렸다'; $('again').textContent = '다음 방으로'; }
    $('end').hidden = false; $('again').focus();
  });
}

// ── 매 프레임 ──────────────────────────────────────────
let aligned = 0;
/** 첫째 방의 고리, 서랍, 시계, 기호 */
function updateOne(dt: number, now: number) {
  // 고리
  const moving = drag?.kind === 'ring' ? ringsMovedBy(drag.index) : [];
  w.rings.forEach((g, i) => { const live = moving.includes(i); g.rotation.z = dampAngle(g.rotation.z, -(s.rings[i] * 30 * RAD + (live ? drag!.delta : 0)), live ? 40 : 14, dt); });
  // 서랍과 태엽 열쇠
  w.drawer.position.z = damp(w.drawer.position.z, s.stage >= 1 ? .5 : 0, 3, dt);
  w.winder.visible = !s.hasWinder || s.wound;
  if (s.wound && w.winder.parent !== w.hole) { w.hole.add(w.winder); w.winder.position.set(0, 0, .16); w.winder.rotation.set(0, 0, 0); w.winder.scale.setScalar(.62); }
  if (s.wound) w.winder.rotation.z = damp(w.winder.rotation.z, -TAU, 2.2, dt);
  // 시계
  const hd = drag?.kind === 'hand' ? drag : null;
  const run = s.stage >= 2 ? now * .00002 : 0;
  w.clock.hour.rotation.z = dampAngle(w.clock.hour.rotation.z, -(hourAngle() + (hd?.hand === 'hour' ? hd.delta : 0) + run / 12), 16, dt);
  w.clock.minute.rotation.z = dampAngle(w.clock.minute.rotation.z, -(minuteAngle() + (hd?.hand === 'minute' ? hd.delta : 0) + run), 16, dt);
  // 덮개와 기호 원통. 아래로 끌면 다음 기호
  w.shell.rotation.x = damp(w.shell.rotation.x, s.stage >= 2 ? -Math.PI : 0, 2.4, dt);
  w.wheels.forEach((g, i) => { const live = drag?.kind === 'wheel' && drag.index === i; g.rotation.x = dampAngle(g.rotation.x, s.wheels[i] * 45 * RAD + (live ? drag!.delta : 0), live ? 40 : 14, dt); });
}
function update(dt: number, now: number) {
  if (playing && ending < 0) s.seconds += dt;
  if (!playing && !calm) goal.yaw += dt * .06;

  // 카메라
  const ck = ending >= 0 ? 1.7 : 6;
  cam.target.lerp(goal.target, 1 - Math.exp(-(ending >= 0 ? 1.7 : 4) * dt));
  cam.yaw = damp(cam.yaw, goal.yaw, ck, dt); cam.pitch = damp(cam.pitch, goal.pitch, ck, dt); cam.dist = damp(cam.dist, goal.dist, ck, dt);
  if (focus !== 'wall' && ending < 0) goal.target.copy(homeTarget());
  camera.position.copy(cam.target).addScaledVector(dirOf(cam.yaw, cam.pitch), cam.dist); camera.lookAt(cam.target);

  if (ROOM === 1) updateOne(dt, now); else w.panels.forEach(({ panel }, i) => panel.tick(s.p[i], dt, now / 1000, s.solved[i]));
  // 뚜껑과 톱니
  const open = s.stage >= 3;
  w.lids.forEach((g, i) => { g.rotation.z = damp(g.rotation.z, open ? (i ? -1 : 1) * 150 * RAD : 0, 1.8, dt); });
  for (const g of w.gears) g.rotation.y += g.userData.speed * dt * (open ? 2.2 : 0);
  w.wellLight.intensity = damp(w.wellLight.intensity, open ? 2.4 : 0, 1.5, dt);
  w.gems.forEach((m, i) => { m.emissiveIntensity = damp(m.emissiveIntensity, (ROOM > 1 ? s.solved[i] : s.stage > i) ? 1.1 : 0, 2, dt); });

  // 조각: 카메라에서 본 겉보기 크기가 같도록, 거리만큼 키우며 시선 위에서 민다
  w.key.visible = open;
  if (open && ending < 0) {
    const gap = Math.acos(Math.min(1, dirOf(cam.yaw, cam.pitch).dot(dirOf(KEY_YAW, KEY_PITCH))));
    aligned = s.stage === 3 && gap < .045 && !drag ? aligned + dt : 0;
    if (aligned > .25) { advance(s); aligned = 0; solved(); }
    const merged = s.stage >= 4;
    w.keyMat.emissiveIntensity = damp(w.keyMat.emissiveIntensity, merged ? .35 : .05 + .9 * Math.max(0, 1 - gap / .6) ** 2, 4, dt);
    w.parts.forEach(p => {
      p.userData.now = damp(p.userData.now ?? 0, merged ? 0 : p.userData.off, merged ? 2.5 : 1.6, dt);
      p.scale.setScalar(1 - p.userData.now / cam.dist); p.position.z = p.userData.now;
    });
    if (merged) { w.key.position.y = KEY_AT.y + (calm ? 0 : Math.sin(now * .0016) * .03); }
  } else if (ending >= 0) { for (const p of w.parts) { p.scale.setScalar(1); p.position.z = 0; } runEnding(dt); }

  // 빛
  darkness = damp(darkness, dark ? 1 : 0, 5, dt);
  const lit = 1 - darkness, fl = calm ? 1 : 1 + Math.sin(now * .011) * .05 + Math.sin(now * .027) * .04;
  scene.environmentIntensity = .035 + .385 * lit;
  w.spot.intensity = 420 * lit; w.lampLight.intensity = 6 * lit * fl; w.candleLight.intensity = 5 * lit * (2 - fl);
  w.moon.intensity = .9 - darkness * .45;
  for (const f of w.flames) f.visible = lit > .3;
  for (const g of w.glow) (g.material as THREE.MeshBasicMaterial).opacity = Math.max(0, darkness - .3) / .7;
  if (!calm) { w.dust.rotation.y = now * .00002; w.dust.position.y = Math.sin(now * .0002) * .2; }
}

// 두 프레임 사이가 계속 24ms 를 넘으면 화질을 한 단계 내린다
let slow = 0, frames = 0;
let last = performance.now();
renderer.setAnimationLoop(now => {
  const raw = now - last; last = now;
  update(THREE.MathUtils.clamp(raw / 1000, 0, .05), now); // 첫 프레임은 raw 가 음수일 수 있다
  composer.render();
  if (autoQuality && !document.hidden && raw < 500 && quality < 2) {
    frames++; if (raw > 24) slow++;
    if (frames >= 90) { if (slow > 55) { quality++; resize(); } frames = slow = 0; }
  }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
addEventListener('pagehide', save);

// ── 화면 버튼 ──────────────────────────────────────────
function begin(state: State) {
  s = state; if (ROOM > 1 && s.solved.every(Boolean)) s.stage = 4;
  playing = true; startAudio(); hud();
  $('intro').hidden = true; $('hud').hidden = false;
  look(s.stage >= 3 ? .3 : .45, s.stage >= 3 ? .42 : .28, farDist());
  say(s.stage ? '다시 상자 앞에 앉았다.' : '문이 잠겼다. 책상 위에는 상자 하나뿐이다. 끌어서 둘러보고, 눌러서 다가가자.', 6000);
}
$('back').onclick = stepBack;
$('hint').onclick = () => {
  if (ROOM > 1 && s.stage === 0) {
    const f = faceNow(); if (f < 0) { say(`남은 면은 ${FACE_NAME.filter((_, i) => !s.solved[i]).join(', ')}입니다. 면을 눌러 다가간 뒤 힌트를 누르세요.`, 6000); return; }
    const { rule } = w.panels[f]; s.hints++; s.lv[f] = Math.min(3, s.lv[f] + 1);
    const a = s.lv[f] > 2 ? nextMove(rule, s.p[f]) : null;
    say(s.lv[f] < 3 ? rule.hints[s.lv[f] - 1] : a === null ? '여기서는 풀 길이 없습니다. 다시 놓기를 누르고 처음부터 해 보세요.' : `다음 수: ${rule.name(a, s.p[f])}`, 9000); hud(); save(); return;
  }
  const list = HINTS[s.stage]; if (!list.length) return;
  if (s.hintLevel < list.length) { s.hintLevel++; s.hints++; save(); }
  say(list[s.hintLevel - 1], 9000); hud();
};
$('sound').onclick = () => { setMuted(!muted); $('sound').textContent = muted ? '소리 꺼짐' : '소리 켜짐'; };
$('again').onclick = () => go(ROOM < 4 ? ROOM + 1 : 1);
$('redo').onclick = () => { const f = faceNow(); if (f < 0) return; s.p[f] = w.panels[f].rule.start; sfx.slide(); hud(); save(); };
$('lead').innerHTML = ['문은 잠겼고, 책상 위에는 상자 하나.<br>열쇠는 그 안에 있다.', '문을 열자 또 같은 서재였다.<br>이번 상자는 달빛을 품고 있다.', '세 번째 서재. 상자 안에서<br>별들이 속삭인다.', '마지막 서재에는 물소리가 난다.<br>이 문만 열면 밖이다.'][ROOM - 1];
{ const done = store.done(); ['나무의 상자', '달의 상자', '별의 상자', '물의 상자'].forEach((t, i) => { const b = document.createElement('button'), m = document.createElement('small'); b.textContent = `${i + 1}. ${t}`; m.textContent = done.includes(i + 1) ? '탈출함' : ''; b.append(m); if (i + 1 === ROOM) b.setAttribute('aria-current', 'true'); b.onclick = () => { if (i + 1 !== ROOM) go(i + 1); }; $('rooms').append(b); }); }
const saved = store.get(ROOM);
$('loading').hidden = true; $('start').hidden = false; $('start').textContent = saved ? '이어서 하기' : '상자 열기';
$('start').onclick = () => begin(saved ?? newState(ROOM));
$('fresh').hidden = !saved; $('fresh').onclick = () => { store.clear(ROOM); begin(newState(ROOM)); };

if (import.meta.env.DEV) Object.assign(window, { __game: { draw: () => composer.render(), get s() { return s; }, cam, goal, w, camera, get focus() { return focus; }, THREE, begin, look, closeUp, setDark: (v: boolean) => { dark = v; }, get quality() { return quality; } } });
