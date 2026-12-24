// 큰 맵 진행: 둘러보기, 장치에 다가가기, 구역 옮기기, 물건과 단서, 결말.
import * as THREE from 'three';
import '@fontsource/gowun-batang/400.css';
import '@fontsource/gowun-batang/700.css';
import './style.css';
import { MAPS, has, items, newPlay, rulesOf, saves, type Play } from './maps';
import { menu } from './menu';
import { nextMove } from './rules';
import { muted, setMuted, sfx, startAudio } from './sound';
import { BOX, S, buildStage } from './stage';
import { FONT } from './textures';
import { makeView } from './view';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const params = new URLSearchParams(location.search), RAD = Math.PI / 180, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const m = MAPS[Number(params.get('map')) - 1] ?? MAPS[0], saved = saves.get(m);
const fresh = () => newPlay(m, 1 + Math.floor(Math.random() * 1e9));
let s: Play = saved ?? fresh();
$('lead').innerHTML = m.lead; menu(params);

const { renderer, scene, camera, composer, resize, pace, quality } = makeView($<HTMLCanvasElement>('view'), params);
resize(); addEventListener('resize', () => { resize(); stir = 1; });
const rules = rulesOf(m, s.seed);
await document.fonts.load(`700 40px ${FONT}`, '0123456789+−×=확인잠김나가는 문현관' + m.zones.join('') + rules.map(r => r.plate + (r.d.text ?? []).join('')).join('')).catch(() => { /* 기본 글꼴로 새긴다 */ });
const w = await buildStage(scene, renderer, m, rules, f => { $('bar').style.width = `${f * 100}%`; }).catch(e => { $('loadmsg').textContent = '불러오지 못했어요. 새로고침해 주세요.'; throw e; });
renderer.shadowMap.autoUpdate = false;

// ── 보는 자리 ──────────────────────────────────────────
type Focus = { k: 'station' | 'box'; i: number } | null;
let focus: Focus = null, playing = false, ending = -1, dark = false, darkness = 0, calmer = 1, busy = false, stir = 2; // stir: 그림자를 다시 그릴 남은 시간
const head = { yaw: 0, pitch: -.1 }, boxYaw = [0, 0, 0], boxGoal = [0, 0, 0], boxPitch = { v: .22 };
const wide = () => innerWidth / innerHeight >= .8, near35 = () => (wide() ? 35 : 56);
const fit = (hw: number, hh: number, fov = near35()) => { const t = Math.tan(fov * RAD / 2); return Math.max(hw / (t * innerWidth / innerHeight), hh / t); };
const to = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 50 }, look = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
const aimAt = (p: THREE.Vector3, at: THREE.Vector3) => { to.p.copy(p); to.q.setFromRotationMatrix(look.lookAt(p, at, UP)); };
/** 지금 있어야 할 카메라 자리 */
function pose() {
  if (ending >= 0) { const d = w.exit; aimAt(v1.copy(d.at).addScaledVector(d.n, ending > 2.6 ? 1.6 : 5.6).setY(.4), v2.copy(d.at).setY(-.2)); to.fov = wide() ? 45 : 62; return; }
  if (focus?.k === 'station') {
    const st = m.stations[focus.i], f = st.box === undefined ? S : 1, dist = fit(.8 * f, .92 * f) + .22 * f;
    if (st.box !== undefined) { const b = w.boxes[st.box].g.position; v2.set(b.x, b.y + BOX.y + .02, b.z + (st.yaw % Math.PI ? BOX.w : BOX.d) / 2); v1.copy(v2).add(new THREE.Vector3(0, dist * .1, dist)); }
    else { v2.set(...st.at); const n = new THREE.Vector3(Math.sin(st.yaw) * Math.cos(st.tilt), Math.sin(st.tilt), Math.cos(st.yaw) * Math.cos(st.tilt)); v2.addScaledVector(new THREE.Vector3(0, Math.cos(st.tilt), 0), -.12 * f); v1.copy(v2).addScaledVector(n, dist); }
    aimAt(v1, v2); to.fov = near35(); return;
  }
  if (focus?.k === 'box') { const b = w.boxes[focus.i].g.position, d = fit(1.7, 1.9) + .6; v2.set(b.x, b.y + 1.35, b.z); aimAt(v1.set(b.x, v2.y + Math.sin(boxPitch.v) * d, b.z + Math.cos(boxPitch.v) * d), v2); to.fov = near35(); return; }
  const cp = Math.cos(head.pitch), f = v1.set(-Math.sin(head.yaw) * cp, Math.sin(head.pitch), -Math.cos(head.yaw) * cp), back = m.level === 1 ? 2.4 : m.level === 4 ? 1 : 1.9;
  v2.set(0, m.level === 4 ? .9 : 1.4, m.level === 1 ? 2.6 : 0); const p = v2.clone().addScaledVector(f, -back); p.y = v2.y - f.y * back * .5; aimAt(p, p.clone().add(f)); to.fov = wide() ? 56 : 74;
}
function setFocus(f: Focus) {
  focus = f; drag = null; stir = 1.5; $('back').hidden = !f; document.body.classList.toggle('near', f?.k === 'station');
  if (f?.k === 'station' && m.stations[f.i].box !== undefined) { const b = m.stations[f.i].box!, y = -m.stations[f.i].yaw; boxGoal[b] = boxYaw[b] + Math.atan2(Math.sin(y - boxYaw[b]), Math.cos(y - boxYaw[b])); boxPitch.v = .22; }
  hud();
}
const stepBack = () => { const b = focus?.k === 'station' ? m.stations[focus.i].box : undefined; setFocus(b === undefined ? null : { k: 'box', i: b }); };

let sayTimer = 0;
function say(t: string, ms = 5200) { const e = $('say'); e.textContent = t; e.classList.add('on'); clearTimeout(sayTimer); sayTimer = window.setTimeout(() => e.classList.remove('on'), ms); }
const save = () => { if (playing && ending < 0) saves.set(m, s); };
const open = (i: number) => has(m, s, m.stations[i].needs);
/** 지금 다가가 있는, 아직 안 푼 장치. 없으면 -1 */
const now = () => (ending < 0 && focus?.k === 'station' && !s.solved[focus.i] && open(focus.i) ? focus.i : -1);
function hud() {
  const i = now(), bag = items(m, s); $('redo').hidden = i < 0 || s.p[i].join() === rules[i].start.join(); $('hint').textContent = i >= 0 && s.lv[i] ? `힌트 ${s.lv[i]}/3` : '힌트';
  $('item').hidden = !bag.length || focus?.k === 'station'; $('item').textContent = bag.join(', ');
}
function visit(i: number) {
  const st = m.stations[i]; if (!open(i)) { sfx.clunk(); say(st.lack ?? '아직 열리지 않는다.'); return; }
  setFocus({ k: 'station', i }); sfx.tick(); say(s.solved[i] ? `${st.name}. 이미 풀었다.` : rules[i].intro, 6500);
}
function play(i: number, a: number) {
  const r = rules[i], { panel } = w.stations[i], st = m.stations[i]; if (!r.moves(s.p[i]).includes(a)) return;
  s.p[i] = r.act(s.p[i], a); stir = Math.max(stir, .6); if (!panel.quiet) { sfx.tick(); navigator.vibrate?.(6); }
  if (r.ok(s.p[i])) {
    s.solved[i] = true; drag = null; sfx.solve(); hud(); save();
    if (st.id === m.last) { say('문이 열린다.'); setTimeout(finish, 1500); return; }
    const box = st.box !== undefined && m.stations.every((x, k) => x.box !== st.box || s.solved[k]);
    say([r.done, st.gives ? `「${st.gives}」을(를) 얻었다.`.replace('을(를)', (st.gives.charCodeAt(st.gives.length - 1) - 0xac00) % 28 ? '을' : '를') : '', box ? '장난감이 돌며 무늬를 띄운다.' : st.then ?? ''].filter(Boolean).join(' '), 7000);
    setTimeout(() => { if (focus?.k === 'station' && focus.i === i) { stepBack(); if (box) setTimeout(() => { if (focus?.k === 'box') setFocus(null); }, 1500); } }, 2300); return;
  }
  hud(); save();
}
function moveTo(zone: number, yaw: number) {
  if (busy) return; busy = true; sfx.door(); $('fade').classList.add('on');
  setTimeout(() => { s.zone = zone; if (!s.seen.includes(zone)) s.seen.push(zone); w.enter(zone); head.yaw = yaw; head.pitch = -.1; dark = false; darkness = 0; setFocus(null); pose(); camera.position.copy(to.p); camera.quaternion.copy(to.q); stir = 2; save(); say(m.zones[zone], 2600); $('fade').classList.remove('on'); busy = false; }, 330);
}

// ── 입력 ───────────────────────────────────────────────
let drag: null | { i: number; x: number; y: number; undo?: boolean } = null, moved = 0;
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(), pt = new THREE.Vector3(), nrm = new THREE.Vector3(), view = $('view'), pointers = new Map<number, { x: number; y: number }>();
const aim = (e: PointerEvent) => { ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ndc, camera); };
const onPanel = (i: number) => { const g = w.stations[i].g; g.getWorldDirection(nrm); plane.setFromNormalAndCoplanarPoint(nrm, g.getWorldPosition(pt)); return ray.ray.intersectPlane(plane, pt) ? g.worldToLocal(pt) : null; };
const targets = w.zones.map(z => { const a: THREE.Object3D[] = []; z.traverse(o => { if (o instanceof THREE.Mesh && o.userData.kind) a.push(o); }); return a; });
view.addEventListener('pointerdown', e => {
  if (!playing || ending >= 0 || busy) return; view.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pointers.size > 1) { drag = null; moved = 99; return; }
  moved = 0; aim(e); const i = now(); if (i < 0) return; const a = onPanel(i); if (!a) return; drag = { i, x: a.x, y: a.y };
  const { panel } = w.stations[i]; if (panel.over) { const n = panel.tap(s.p[i], a.x, a.y); if (n !== null) { if (n === s.p[i].at(-1)) drag.undo = true; else play(i, n); } }
});
view.addEventListener('pointermove', e => {
  const q = pointers.get(e.pointerId); if (!q) return; const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (pointers.size > 1) return;
  const u = 1 / Math.min(innerWidth, innerHeight * .9);
  if (!focus) { if (moved > 6) { head.yaw += dx * 1.5 * u; head.pitch = THREE.MathUtils.clamp(head.pitch + dy * 1.2 * u, -.55, .95); } return; }
  if (focus.k === 'box') { if (moved > 6) { boxGoal[focus.i] += dx * 4 * u; boxPitch.v = THREE.MathUtils.clamp(boxPitch.v + dy * 2 * u, .04, .9); } return; }
  if (!drag) return; aim(e); const { panel } = w.stations[drag.i]; if (!panel.over) return; const a = onPanel(drag.i), n = a && panel.over(s.p[drag.i], a.x, a.y); if (n !== null) { drag.undo = false; play(drag.i, n); }
});
const up = (e: PointerEvent) => {
  if (!pointers.delete(e.pointerId) || pointers.size) return; const d = drag; drag = null; if (e.type !== 'pointerup') return; aim(e);
  if (d) {
    const { panel } = w.stations[d.i]; if (panel.over) { if (d.undo && moved < 8) { s.p[d.i] = s.p[d.i].slice(0, -1); sfx.tick(); hud(); save(); } return; }
    const a = onPanel(d.i), dx = (a?.x ?? d.x) - d.x, dy = (a?.y ?? d.y) - d.y, far = Math.hypot(dx, dy) > .1, n = far ? panel.swipe?.(s.p[d.i], d.x, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 0 : 2) ?? null : panel.tap(s.p[d.i], d.x, d.y); if (n !== null) play(d.i, n); return;
  }
  if (moved < 8 && focus?.k !== 'station') tap();
};
view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
view.addEventListener('wheel', e => e.preventDefault(), { passive: false });
addEventListener('keydown', e => {
  if (!playing || ending >= 0) return; const k = e.key; if (k === 'Escape' && focus) { stepBack(); return; } if (focus?.k === 'station') return;
  const x = k === 'ArrowLeft' ? 1 : k === 'ArrowRight' ? -1 : 0, y = k === 'ArrowUp' ? 1 : k === 'ArrowDown' ? -1 : 0; if (focus) { boxGoal[focus.i] += x * Math.PI / 4; return; } head.yaw += x * .25; head.pitch = THREE.MathUtils.clamp(head.pitch + y * .12, -.55, .95);
});
function tap() {
  const h = ray.intersectObjects(targets[s.zone], false)[0]; if (!h) return; const { kind, index } = h.object.userData as { kind: string; index: number };
  if (kind === 'station') visit(index);
  else if (kind === 'box') {
    if (focus?.k !== 'box' || focus.i !== index) { setFocus({ k: 'box', i: index }); sfx.tick(); const left = m.stations.filter((x, i) => x.box === index && !s.solved[i]).length; say(left ? `남은 면은 ${left}개. 끌어서 상자를 돌리고, 면을 눌러 다가가자.` : '네 면을 모두 풀었다.'); return; }
    const y = -boxYaw[index], list = m.stations.map((x, i) => ({ x, i })).filter(o => o.x.box === index), n = h.face!.normal, side = Math.abs(n.y) > .5 ? y : Math.atan2(n.x, n.z); visit(list.reduce((a, b) => (Math.cos(b.x.yaw - side) > Math.cos(a.x.yaw - side) ? b : a)).i);
  } else if (kind === 'gate') { const g = m.gates[index]; if (!has(m, s, g.needs)) { sfx.clunk(); say(g.lack); return; } const back = m.gates.find(o => o.zone === g.to && o.to === g.zone)!; moveTo(g.to, back.yaw + Math.PI); }
  else if (kind === 'exit') { sfx.clunk(); say('굳게 잠겨 있다. 옆의 자물쇠를 풀어야 한다.'); }
  else if (kind === 'lamp') { dark = !dark; sfx.lamp(); stir = 1; say(dark ? '불을 껐다. 다시 켜려면 아래 불 켜기를 누르자.' : '불을 다시 켰다.'); }
}

// ── 결말 ───────────────────────────────────────────────
function finish() {
  saves.clear(m); saves.finish(m, s.seconds); setFocus(null); dark = false; ending = 0; document.body.classList.add('ending'); setTimeout(() => sfx.door(), 1300);
  setTimeout(() => {
    $('endtitle').textContent = '탈출했다'; const q = Math.floor(s.seconds); $('result').innerHTML = ''; $('result').append(m.end, document.createElement('br'), `${m.grade} · ${m.name} · ${Math.floor(q / 60)}분 ${q % 60}초 · 힌트 ${s.hints}번`);
    $('again').textContent = m.level < MAPS.length ? `${MAPS[m.level].grade} 난이도로` : '처음 난이도로'; $('end').hidden = false; $('again').focus();
  }, 4600);
}

// ── 매 프레임 ──────────────────────────────────────────
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt)), nrm2 = new THREE.Vector3(), pos2 = new THREE.Vector3();
function update(dt: number, ms: number) {
  const t = ms / 1000; if (playing && ending < 0) s.seconds += dt; else if (ending >= 0) ending += dt; if (!playing && !calm) head.yaw = (m.level === 1 ? .35 : .6) * Math.sin(t * .12);
  boxYaw.forEach((v, i) => { boxYaw[i] = damp(v, boxGoal[i], 8, dt); if (w.boxes[i]) w.boxes[i].g.rotation.y = boxYaw[i]; });
  pose(); const c = 1 - Math.exp(-(ending >= 0 ? 1.8 : focus ? 5 : 7) * dt); camera.position.lerp(to.p, c); camera.quaternion.slerp(to.q, c); camera.fov += (to.fov - camera.fov) * c; camera.updateProjectionMatrix();
  w.stations.forEach((x, i) => {
    const st = m.stations[i]; if (st.zone !== s.zone) return; const on = open(i);
    if (st.box !== undefined) { x.root.getWorldDirection(nrm2); x.root.visible = nrm2.dot(pos2.copy(camera.position).sub(x.root.getWorldPosition(v1))) > 0; if (!x.root.visible) return; }
    x.g.visible = on; if (x.shut) { x.shut.position.y = damp(x.shut.position.y, on ? 1.4 : 0, 3, dt); const f = 1 - x.shut.position.y / 1.4; x.shut.scale.y = Math.max(.001, f); x.shut.visible = f > .02; }
    if (on) x.panel.tick(s.p[i], dt, t, s.solved[i]); x.gem.emissive.set(s.solved[i] ? '#ffb02e' : '#ff3a14'); x.gem.emissiveIntensity = damp(x.gem.emissiveIntensity, s.solved[i] ? 1.4 : on ? .25 + Math.sin(t * 2.4 + i) * .15 : 0, 4, dt);
  });
  const done = (id: string) => (id.length === 2 ? m.stations.every((x, i) => !x.id.startsWith(id) || s.solved[i]) : has(m, s, [id]));
  for (const g of w.grow) { g.now = damp(g.now, done(g.of) ? 1 : g.now < .3 ? 0 : .32, 1.4, dt); g.g.scale.setScalar(Math.max(.001, g.now)); g.g.visible = g.now > .01; }
  if (!calm) for (const g of w.spin) if (!g.of || done(g.of)) g.g.rotation.y += g.v * dt;
  w.exit.open = damp(w.exit.open, ending > 1.2 ? 1 : 0, 1.6, dt); w.exit.leaf.rotation.y = -w.exit.open * 1.5; w.exit.light.color.setRGB(1.6 * w.exit.open, 1.3 * w.exit.open, .85 * w.exit.open);
  // 빛
  darkness = damp(darkness, dark ? 1 : 0, 5, dt); $('light').hidden = !dark; const L = w.lights[s.zone], lit = 1 - darkness, fl = calm ? 1 : 1 + Math.sin(t * 11) * .05 + Math.sin(t * 27) * .04, power = m.level === 4 && has(m, s, ['lights']) ? 1 + 4 * s.solved.filter(Boolean).length / s.solved.length : 1;
  scene.environmentIntensity = L.env * (.2 + .8 * lit) * (power > 1 ? 2 : 1); calmer = damp(calmer, focus?.k === 'station' ? (L.torch ? .45 : .65) : 1, 6, dt); w.spot.intensity = L.spot[1] * lit * power * calmer; w.a.intensity = L.a[1] * (.05 + .95 * lit) * fl * calmer * (m.level === 4 ? (power > 1 ? .35 : 1 + Math.sin(t * 2.2) * .35) : 1); w.b.intensity = L.b[1] * (.12 + .88 * lit) * calmer; w.hemi.intensity = L.hemi[2] * (.14 + .86 * lit) * (power > 1 ? 1.6 : 1) * (L.torch && focus?.k === 'station' ? 1.9 : 1);
  w.torch.intensity = damp(w.torch.intensity, focus?.k === 'station' ? 0 : L.torch ?? 0, 6, dt); if (L.torch) { w.torch.position.copy(camera.position); w.torch.position.y -= .3; camera.getWorldDirection(nrm2); w.torch.target.position.copy(camera.position).addScaledVector(nrm2, 5); }
  for (const f of w.flames) f.visible = lit > .3; for (const l of w.lamps) l.ember.visible = lit < .4;
  w.clues.forEach((q, i) => { const c = m.clues[i]; q.opacity = c.show === 'dark' ? Math.max(0, darkness - .3) / .7 : damp(q.opacity, has(m, s, c.show) ? 1 : 0, 2, dt); q.visible = q.opacity > .01; });
  stir -= dt; renderer.shadowMap.needsUpdate = stir > 0 || !!focus;
}
let last = performance.now();
renderer.setAnimationLoop(ms => { const raw = ms - last; last = ms; update(THREE.MathUtils.clamp(raw / 1000, 0, .05), ms); composer.render(); pace(raw); });
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); addEventListener('pagehide', save);

// ── 화면 버튼 ──────────────────────────────────────────
$('back').onclick = stepBack; $('light').onclick = () => { dark = false; sfx.lamp(); say('불을 다시 켰다.'); };
$('hint').onclick = () => {
  const i = now();
  if (i < 0) {
    const free = m.stations.map((x, k) => ({ x, k })).filter(({ x, k }) => !s.solved[k] && open(k) && s.seen.includes(x.zone) && x.id !== m.last), way = m.gates.find(g => s.seen.includes(g.zone) && !s.seen.includes(g.to) && has(m, s, g.needs));
    const names = free.slice(0, 4).map(({ x }) => (m.zones.length > 1 ? `${m.zones[x.zone]}의 ${x.name}` : x.name)).join(', '), end = m.stations.find(x => x.id === m.last)!; say(way ? `이제 ${way.name}에 들어갈 수 있습니다.` : free.length ? `지금 풀 수 있는 것: ${names}.` : `남은 것은 ${end.name}입니다. ${end.clue}`, 9000); return;
  }
  const r = rules[i]; s.hints++; s.lv[i] = Math.min(3, s.lv[i] + 1); const a = s.lv[i] > 2 ? nextMove(r, s.p[i]) : null;
  say(s.lv[i] < 3 ? r.hints[s.lv[i] - 1] : a === null ? '여기서는 풀 길이 없습니다. 다시 놓기를 누르고 처음부터 해 보세요.' : `다음 수: ${r.name(a, s.p[i])}`, 10000); hud(); save();
};
$('sound').onclick = () => { setMuted(!muted); $('sound').textContent = muted ? '소리 꺼짐' : '소리 켜짐'; };
$('again').onclick = () => { params.set('map', String(m.level < MAPS.length ? m.level + 1 : 1)); location.search = params.toString(); };
$('redo').onclick = () => { const i = now(); if (i < 0) return; s.p[i] = rules[i].start; sfx.slide(); hud(); save(); };
function begin() { playing = true; startAudio(); $('intro').hidden = true; $('hud').hidden = false; head.yaw = 0; w.enter(s.zone); setFocus(null); say(saved ? '하던 곳으로 돌아왔다.' : m.hello, 8000); save(); }
w.enter(s.zone); pose(); camera.position.copy(to.p); camera.quaternion.copy(to.q); camera.fov = to.fov;
$('loading').hidden = true; $('start').hidden = false; $('start').textContent = saved ? '이어서 하기' : '시작하기'; $('start').onclick = begin;
// 새 문제는 새 씨앗이라 장면을 다시 만든다
$('fresh').hidden = !saved; $('fresh').onclick = () => { saves.clear(m); location.reload(); };

if (import.meta.env.DEV) Object.assign(window, { __game: { THREE, w, m, rules, camera, head, renderer, get s() { return s; }, get focus() { return focus; }, setFocus, moveTo, save, hud, setDark: (v: boolean) => { dark = v; }, get quality() { return quality(); } } });
