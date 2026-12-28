// 최종 테마 「새벽역 유실물 보관소」의 진행: 둘러보기, 다가가기, 서류, 가방, 시간 옮기기, 장면 연출.
import * as THREE from 'three';
import '@fontsource/gowun-batang/400.css';
import '@fontsource/gowun-batang/700.css';
import '@fontsource/nanum-pen-script/400.css';
import './style.css';
import './night.css';
import { menu } from './menu';
import { closeHand, handOpen, overlap, reels } from './nighthand';
import { CALLS, JUMP, LOST, NOTES, TAPE, THINGS, YEAR, ZONE, at, bag, has, here, lackOf, newPlay, nextJump, open, papers, shelf, solved, state, stickies, store, thing, type Play, type Thing } from './night';
import { buildNight, type Spot } from './nightstage';
import { PAPERS, fonts, render, scene as filmScene } from './papers';
import { ambience, muted, setMuted, sfx, startAudio } from './sound';
import { makeView } from './view';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, params = new URLSearchParams(location.search), RAD = Math.PI / 180, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.body.classList.add('night'); $('title').textContent = '새벽역 유실물 보관소'; $('lead').innerHTML = '곧 문을 닫는 역의 마지막 밤, 하룻밤 근무를 맡았다.<br>첫차가 오기 전에 주인 잃은 물건 세 개를 돌려주자.'; document.title = '새벽역 유실물 보관소'; $('loadmsg').textContent = '역에 불을 켜는 중';
$('hud').insertAdjacentHTML('afterbegin', '<button id="time" title="누르면 시간을 숨깁니다"></button><div id="bag" aria-label="가방"></div><button id="tool" hidden></button><div id="years" hidden><div id="chips"></div><div id="turn"><button data-t="-12">-1시간</button><button data-t="-1">-5분</button><button data-t="1">+5분</button><button data-t="12">+1시간</button></div></div>');
$('hud').querySelector('nav')!.insertAdjacentHTML('afterbegin', '<button id="files">단서</button>');
document.body.insertAdjacentHTML('beforeend', '<div id="bars"></div><div id="line" role="status"></div><div id="white"></div><div id="doors"></div><div id="tip" hidden></div><section id="desk" hidden aria-label="단서"><div id="list"></div><div id="paper"><h2 id="ptitle"></h2><div id="page"><canvas id="sheet"></canvas></div><div id="acts"><button id="minus" aria-label="작게">－</button><button id="plus" aria-label="크게">＋</button><button id="extra" hidden></button></div></div><nav><button id="tolist">목록</button><button id="prev">이전</button><button id="shut" class="main">닫기</button><button id="next">다음</button></nav></section><section id="tips" hidden aria-label="힌트"><div><header><h2>힌트</h2><button id="tipshut">닫기</button></header><div id="topics"></div><div id="tipbody"></div></div></section><section id="card" hidden aria-label="명찰"><div><canvas id="front"></canvas><p>서한별<small>1982년 3월 27일<br>새벽역에서 자람</small></p></div></section>');
// 따로 배포한 주소에서는 다른 맵을 고르는 단추가 없다
if (import.meta.env.VITE_SOLO) { for (const id of ['finale', 'maps', 'short']) $(id).remove(); const t = store.best(); if (t) $('lead').insertAdjacentHTML('beforeend', `<br><small>가장 빠른 기록 ${Math.floor(t / 60)}분 ${t % 60}초</small>`); } else menu(params);

const { renderer, scene, camera, composer, resize, pace, quality } = makeView($<HTMLCanvasElement>('view'), params); camera.near = .05; resize();
await fonts();
const w = await buildNight(scene, renderer, f => { $('bar').style.width = `${f * 100}%`; }).catch(e => { $('loadmsg').textContent = '불러오지 못했어요. 새로고침해 주세요.'; throw e; });
renderer.shadowMap.autoUpdate = false;
const saved = store.get(); let s: Play = saved ?? newPlay();

// ── 카메라 ─────────────────────────────────────────────
let focus: string | null = null, playing = false, scenePlaying = false, stir = 2, jumpAt = [4], over = false; // focus: 장치 id 또는 'jump'(대합실 시계)
let zoom = 1, spin = 0; // zoom: 휠이나 두 손가락, spin: 손을 놓은 뒤 미끄러지는 빠르기
const narrow = (f: number) => 2 * Math.atan(Math.tan(f * RAD / 2) / zoom) / RAD;
addEventListener('resize', () => { resize(); stir = 1; }); resize(); // 불러오는 동안 바뀐 화면 크기도 여기서 맞춘다
const head = { yaw: 0, pitch: -.08 }, wide = () => innerWidth / innerHeight >= .8, to = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 56 }, look = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
let shot: { p: THREE.Vector3; at: THREE.Vector3; fov: number; k: number } | null = null; // 장면이 잡는 카메라
const aimAt = (p: THREE.Vector3, a: THREE.Vector3) => { to.p.copy(p); to.q.setFromRotationMatrix(look.lookAt(p, a, UP)); };
function pose() {
  if (shot) { aimAt(shot.p, shot.at); to.fov = wide() ? shot.fov : Math.min(84, shot.fov * 1.45); return; }
  if (focus) { const c = clockMode(), q = w.poses.get(focus)!, o = c ? { ...q, h: q.h * 1.45 } : q, fov = wide() ? 34 : 50, t = Math.tan(fov * RAD / 2), d = Math.max((o.w / 2 + .05) / (t * (innerWidth - (wide() ? 350 : 0)) / innerHeight), (o.h / 2 + (wide() ? .07 : .12)) / t) + .06; v2.copy(o.at); if (c) v2.y -= q.h * .2; aimAt(v1.copy(v2).addScaledVector(o.n, d), v2); to.fov = fov; return; }
  const c = Math.cos(head.pitch); v1.set(-Math.sin(head.yaw) * c, Math.sin(head.pitch), -Math.cos(head.yaw) * c); const back = s.zone ? 1.1 : .7; v2.set(0, 1.58, s.zone === 2 ? 2.2 : s.zone ? .5 : .1).addScaledVector(v1, -back); v2.y = 1.58; aimAt(v2, v1.add(v2)); to.fov = narrow(wide() ? 58 : 76);
}
const cut = () => { pose(); camera.position.copy(to.p); camera.quaternion.copy(to.q); camera.fov = to.fov; stir = 2; };
let quiet = 0; // 자리를 옮긴 직후 잠깐은 눌러도 아무 일이 없게 한다
function setFocus(f: string | null) { focus = f; drag = null; spin = 0; zoom = 1; quiet = performance.now() + 450; $('tip').hidden = true; stir = 1.5; $('back').hidden = !f; document.body.classList.toggle('near', !!f); hud(); }

// ── 말과 화면 ──────────────────────────────────────────
let sayTimer = 0, sec = -1;
function say(t: string, ms = 0) { const e = $('say'); e.textContent = t; e.classList.add('on'); clearTimeout(sayTimer); sayTimer = window.setTimeout(() => e.classList.remove('on'), ms || 2600 + t.length * 85); }
const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
let skip: (() => void) | null = null;
/** 장면 속 한 줄. 누르면 넘어간다 */
async function tell(...lines: string[]) { for (const t of lines) { $('line').textContent = t; $('line').classList.add('on'); await new Promise<void>(r => { const id = setTimeout(go, 1900 + t.length * 95); function go() { clearTimeout(id); skip = null; r(); } setTimeout(() => { skip = go; }, 350); }); $('line').classList.remove('on'); await wait(260); } }
const live: { f: (k: number, dt: number) => void; t: number; d: number; r: () => void }[] = [];
const tween = (d: number, f: (k: number, dt: number) => void) => new Promise<void>(r => { live.push({ f, t: 0, d, r }); });
const save = () => { if (playing && !over) store.set(s); };
const known = (t: Thing, q = s) => (t.clues ?? []).every(c => papers(q).includes(c) || q.done.includes(c));
const clockMode = () => focus === 'jump' || focus === 'pclock';
function hud() {
  const items = bag(s), b = $('bag'); b.replaceChildren(...items.map(([n, use]) => { const q = document.createElement('button'); q.textContent = n; q.onclick = () => { const t = thing(use); if (acting) return; if (t.spot === 'bag' && !lackOf(s, t)) reels(false, () => void perform(t)); else say(`${n}. ${t.spot === 'bag' ? lackOf(s, t) : '쓸 곳을 찾아보자.'}`); }; return q; })); b.hidden = !!focus;
  const fresh = papers(s).filter(x => !s.read!.includes(x)).length; $('files').textContent = fresh ? `단서 · NEW ${fresh}` : '단서'; const tool = focus === 'till' ? TOOLS.fare : focus === 'chime' && s.done.includes('listen') ? TOOLS.tape : null; $('tool').hidden = !tool; if (tool) { $('tool').textContent = tool[0]; $('tool').onclick = tool[1]; }  $('files').hidden = !papers(s).length; const d = focus && focus !== 'jump' ? thing(focus).device : null; $('redo').hidden = !d || d.k !== 'keys' || !state(s, thing(focus!)).length; $('redo').textContent = '지우기';
  $('years').hidden = !clockMode(); $('chips').replaceChildren(...(focus === 'jump' && s.seen.length > 1 ? s.seen.map(e => { const q = document.createElement('button'); q.textContent = YEAR[e]; if (e === s.era) q.setAttribute('aria-current', 'true'); q.onclick = () => { if (e !== s.era && !acting) void travel(e); }; return q; }) : []));
}
/** 서류에 딸린 손으로 하는 일 */
const TOOLS: Record<string, [string, () => void]> = Object.fromEntries([...['ticketA', 'ticketB', 'ticketC', 'fare'].map(id => [id, ['표 겹쳐 보기', () => overlap(papers(s))]]), ['tape', ['테이프 돌려 보기', () => reels(true, () => {})]], ['badge', ['뒤집기', () => { back = !back; render(back ? 'badgeBack' : 'badge', $<HTMLCanvasElement>('sheet'), 1.5); sfx.slide(); }]]]);
// 서류 한 장을 화면에 맞춰 놓고, 확대하고 끌어서 본다
let back = false, fit = 1, big = 1, ox = 0, oy = 0;
function lay() { const p = PAPERS[page], b = $('page'), W = b.clientWidth, H = b.clientHeight; fit = Math.min(W / p.w, H / p.h, 1); const k = fit * big, mx = Math.max(0, (p.w * k - W) / 2), my = Math.max(0, (p.h * k - H) / 2); ox = THREE.MathUtils.clamp(ox, -mx, mx); oy = THREE.MathUtils.clamp(oy, -my, my); const c = $('sheet').style; c.width = `${p.w * k}px`; c.height = `${p.h * k}px`; c.transform = `translate(calc(-50% + ${ox}px), calc(-50% + ${oy}px))`; b.classList.toggle('big', big > 1.01); }
/** 화면의 (x, y) 를 붙잡고 k 배로 */
function scaleTo(k: number, x?: number, y?: number) { const r = $('page').getBoundingClientRect(), n = THREE.MathUtils.clamp(k, 1, 1.7 / fit), q = n / big, a = x === undefined ? 0 : x - r.x - r.width / 2, b = y === undefined ? 0 : y - r.y - r.height / 2; ox = a - (a - ox) * q; oy = b - (b - oy) * q; big = n; lay(); }
{ const P = $('page'), on = new Map<number, { x: number; y: number }>(); let far = 0, gap = 0; const spread = () => { const [a, b] = [...on.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  P.addEventListener('pointerdown', e => { P.setPointerCapture(e.pointerId); on.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (on.size === 1) far = 0; else { far = 99; gap = spread(); } });
  P.addEventListener('pointermove', e => { const q = on.get(e.pointerId); if (!q) return; const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY; far += Math.abs(dx) + Math.abs(dy); if (on.size === 2) { const [a, b] = [...on.values()], n = spread(); scaleTo(big * n / gap, (a.x + b.x) / 2, (a.y + b.y) / 2); gap = n; } else if (on.size === 1) { ox += dx; oy += dy; lay(); } });
  const end = (e: PointerEvent) => { if (on.delete(e.pointerId) && !on.size && far < 8 && e.type === 'pointerup') scaleTo(big > 1.01 ? 1 : Math.max(1.8, 1 / fit), e.clientX, e.clientY); }; P.addEventListener('pointerup', end); P.addEventListener('pointercancel', end);
  P.addEventListener('wheel', e => { e.preventDefault(); scaleTo(big * Math.exp(-e.deltaY * .0015), e.clientX, e.clientY); }, { passive: false }); $('plus').onclick = () => scaleTo(big * 1.4); $('minus').onclick = () => scaleTo(big / 1.4); addEventListener('resize', () => { if (!$('desk').hidden && page) lay(); }); }
// 서류 보기. 넓은 화면은 왼쪽에 목록, 오른쪽에 서류. 좁은 화면은 목록과 서류를 오간다
let page = ''; const thumbs = new Map<string, HTMLCanvasElement>();
const order = () => { const l = shelf(s); return [...l.now.flatMap(g => g.ids), ...l.used]; };
function list() {
  const old = $('list').querySelector('details')?.open ?? false, top = $('list').scrollTop, l = shelf(s), notes = stickies(s), make = <K extends keyof HTMLElementTagNameMap>(k: K, text = '') => { const e = document.createElement(k); e.textContent = text; return e; };
  const grid = (ids: string[]) => { const g = make('div'); g.className = 'grid'; g.append(...ids.map(id => { const b = make('button'); let c = thumbs.get(id); if (!c) { c = make('canvas'); render(id, c, 240 / PAPERS[id].w); thumbs.set(id, c); } b.append(c, make('span', PAPERS[id].t)); b.dataset.id = id; if (!s.read!.includes(id)) b.classList.add('new'); if (id === page) b.setAttribute('aria-current', 'true'); b.onclick = () => read(id); return b; })); return g; };
  const put: HTMLElement[] = l.now.flatMap(g => [make('h2', g.title), grid(g.ids)]);
  if (notes.length) { const u = make('ul'); u.append(...notes.map(n => make('li', n))); put.push(make('h2', '물건에 붙어 있던 쪽지'), u); }
  if (l.used.length) { const d = make('details'); d.open = old || l.used.includes(page); d.append(make('summary', `사용한 단서 ${l.used.length}`), grid(l.used)); put.push(d); }
  $('list').replaceChildren(...put); $('list').scrollTop = top;
}
function openList() { $('desk').hidden = false; $('desk').classList.remove('reading'); list(); $('list').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' }); }
function read(id: string) {
  page = id; if (!s.read!.includes(id)) { s.read!.push(id); save(); } const p = PAPERS[id], cv = $<HTMLCanvasElement>('sheet'), l = order(); $('desk').hidden = false; $('desk').classList.add('reading'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', `${p.t}. ${render(id, cv, 1.5)}`); back = false; big = 1; ox = oy = 0; const x = TOOLS[id]; $('extra').hidden = !x; if (x) { $('extra').textContent = x[0]; $('extra').onclick = x[1]; }
  $('ptitle').textContent = p.t; lay(); $('prev').hidden = $('next').hidden = l.length < 2; list(); $('list').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' }); hud(); sfx.slide();
}
const turnPage = (d: number) => { const l = order(); read(l[(l.indexOf(page) + d + l.length) % l.length]); };
$('shut').onclick = () => { $('desk').hidden = true; }; $('prev').onclick = () => turnPage(-1); $('next').onclick = () => turnPage(1); $('tolist').onclick = openList;
$('files').onclick = () => { if (acting) return; if (matchMedia('(min-width: 900px)').matches) { const l = order(); read(l.includes(page) ? page : l[0]); } else openList(); };

// ── 할 일 ──────────────────────────────────────────────
let acting = false; // 푼 뒤 서류가 열릴 때까지 다른 것을 누르지 못하게 한다
async function perform(t: Thing) { if (acting) return; acting = true; try { await run(t); } finally { acting = false; } }
async function run(t: Thing) {
  const first = !s.done.includes(t.id); if (first) { s.done.push(t.id); delete s.p[t.id]; } w.enter(s.zone, s.era, s.done); stir = 1; hud(); save();
  const got = (t.gives ?? []).map(g => g[0]), show = (t.papers ?? []).filter(p => PAPERS[p]);
  if (t.device && first) { sfx.solve(); if (t.id !== 'sign') { say([t.say, got.length ? `획득: ${got.join(', ')}.` : ''].filter(Boolean).join(' ')); } await wait(1500); setFocus(null); }
  else if (first && t.say) { sfx.pick(); say([t.say, got.length ? `획득: ${got.join(', ')}.` : ''].filter(Boolean).join(' ')); if (show.length) await wait(1300); }
  if (t.id === 'sign') { say(t.say!); for (const m of w.signLamp) { await tween(.5, k => { m.emissiveIntensity = 3 * k; }); sfx.key(); } sfx.train(); return; }
  if (t.cut && first) await cuts[t.cut](); if (over) return; if (show.length && !scenePlaying) read(show[0]); hud(); save();
}
function visit(t: Thing) {
  const lack = lackOf(s, t), done = s.done.includes(t.id); if (lack !== null && !done) { sfx.clunk(); say(lack); return; }
  if (done) { if (t.papers?.length) read(t.papers[0]); else say(t.again ?? t.say ?? t.name); return; }
  if (t.device) { sfx.tick(); setFocus(t.id); say(t.intro!); return; } void perform(t);
}
const OUT: Record<string, string> = { fire: '소화기다. 제자리에 잘 있다.', tv: '오래된 텔레비전이다. 켜지지 않는다.', desk: '탁자다.', kiosk: '매점이다.', gate: '승강장으로 나가는 문이다.', fire0: '소화기다. 점검표의 마지막 칸까지 도장이 찍혀 있다.', stool: '삐걱거리는 의자다. 방석 한가운데가 닳아 있다.', lamp: '책상 등이다. 갓이 따뜻하다.', wallclock: '벽시계가 째깍거린다. 이 역에서 아직 움직이는 몇 안 되는 시계다.', box: '빈 상자다. 역이 문을 닫으면 여기에 전부 담길 것이다.', books: '낡은 백과사전이다. 「새벽역 직원용」 도장이 찍혀 있다.', bench2: '긴 의자다. 앉으면 삐걱 소리가 난다.', poster0: '바다로 가는 기차 포스터다. 가장자리가 바랬다.', poster1: '가을 산 포스터다. 은행잎처럼 노랗게 바랬다.', track: '선로가 새벽빛에 반짝인다.', nameboard: '역 이름판이다. 「새벽」.', window: '대합실에 아직 불이 켜져 있다.' };
const NAMES: Record<string, string> = { fire: '소화기', fire0: '소화기', tv: '텔레비전', desk: '탁자', kiosk: '매점', gate: '승강장 문', office: '유실물 보관소 문', shutter: '대합실 셔터', clock: '대합실 시계', radio: '무전기', stool: '의자', lamp: '책상 등', wallclock: '벽시계', box: '상자', books: '백과사전', bench2: '긴 의자', poster0: '포스터', poster1: '포스터', track: '선로', nameboard: '역 이름판', window: '대합실 창문', father: '의자에 앉은 사람' };
const nameOf = (k: string) => (k.startsWith('lost') ? LOST[Number(k.slice(4))][1] : NAMES[k] ?? at(s, k)?.name ?? THINGS.find(x => x.id === k)?.name ?? '');
/** 다른 곳으로 가는 자리. 문을 눌러서는 가지 않고, 문 앞에 뜨는 버튼을 눌러야 간다 */
const DOORS: { id: string; zone: number; p: THREE.Vector3; t: string; on: () => boolean; f: () => void }[] = [
  { id: 'hall', zone: 0, p: new THREE.Vector3(0, 1.3, 2.7), t: '대합실로 나가기', on: () => s.done.includes('shutter'), f: () => void go(1, 0) },
  { id: 'office', zone: 1, p: new THREE.Vector3(-5.9, 1.3, 2.1), t: '유실물 보관소로 가기', on: () => !s.era, f: () => void go(0, 0) },
  { id: 'platform', zone: 1, p: new THREE.Vector3(4.7, 1.3, -4.5), t: '승강장으로 나가기', on: () => !s.era && s.done.includes('name'), f: () => void go(2, 0) },
];
const doorB = new Map(DOORS.map(d => { const b = document.createElement('button'); b.textContent = d.t; b.dataset.to = d.id; b.hidden = true; b.addEventListener('pointerdown', e => { e.preventDefault(); down(e, d); }); b.onclick = e => { if (!e.detail) d.f(); /* 자판으로 눌렀을 때 */ }; $('doors').append(b); return [d.id, b]; }));
function doors() { const free = playing && $('desk').hidden && !focus && !scenePlaying && !acting && !over; for (const d of DOORS) { const b = doorB.get(d.id)!, q = v1.copy(d.p).project(camera), show = free && d.zone === s.zone && d.on() && q.z < 1 && Math.abs(q.x) < 1.05 && Math.abs(q.y) < 1.3; b.hidden = !show; if (!show) continue; const m = b.offsetWidth / 2 + 10; b.style.transform = `translate(-50%, -50%) translate(${THREE.MathUtils.clamp((q.x + 1) / 2 * innerWidth, m, innerWidth - m)}px, ${THREE.MathUtils.clamp((1 - q.y) / 2 * innerHeight, 150, innerHeight - 110)}px)`; } }
const point = (id: string, t: string) => { say(t); const b = doorB.get(id)!; b.classList.remove('look'); void b.offsetWidth; b.classList.add('look'); };
const wiggle = (o?: THREE.Object3D) => { if (!o || calm) return; const z = o.rotation.z; void tween(.5, k => { o.rotation.z = z + Math.sin(k * 22) * .05 * (1 - k); }); };
let lifted = 0, jolt = 0; // 셔터가 올라간 정도, 걸려서 들썩이는 정도
function touch(kind: string, prop?: THREE.Object3D) {
  wiggle(prop);
  if (kind.startsWith('lost')) { const l = LOST[Number(kind.slice(4))]; sfx.tick(); say(`${l[1]}. 꼬리표 번호 ${l[2]}.${l[4] ? ` ${l[4]}에서 주웠다.` : ' 오늘 들어온 것은 아니다.'}`); return; }
  if (kind === 'radio') { sfx.lamp(); const c = CALLS.filter(([id]) => !id || s.done.includes(id)).at(-1)!; void tell(...c[1]); return; }
  if (kind === 'clock') { sfx.tick(); setFocus('jump'); say('시곗바늘을 움직일 수 있다. 바늘을 드래그하거나 아래 버튼을 누르자.'); return; }
  if (kind === 'office') { if (s.era) { sfx.clunk(); say('이 시대의 보관소는 잠겨 있다. 현재로 돌아가야 들어갈 수 있다.'); } else point('office', '유실물 보관소다. 「유실물 보관소로 가기」를 누르면 들어간다.'); return; }
  if (kind === 'shutter' && s.done.includes('shutter')) { point('hall', '셔터가 올라가 있다. 「대합실로 나가기」를 누르면 나간다.'); return; }
  if (kind === 'shutter' && !s.done.includes('cabinet')) { sfx.rattle(); void tween(.7, k => { jolt = Math.abs(Math.sin(k * 14)) * .035 * (1 - k); }); }
  if (kind === 'gate' && !s.era && s.done.includes('name')) { point('platform', '문이 열려 있다. 「승강장으로 나가기」를 누르면 나간다.'); return; }
  if (kind === 'father') { say(s.done.includes('sign') ? '첫차가 오는 쪽을 보고 계신다.' : '노란 우산을 든 노인이 등을 보이고 앉아 있다. 아직은 부르지 못하겠다.'); return; }
  const own = THINGS.find(x => x.id === kind && here(s, x)), t = at(s, kind) ?? own; if (t) visit(t); else if (OUT[kind]) { if (kind === 'lamp') sfx.lamp(); else if (kind === 'wallclock') { sfx.tick(); setTimeout(sfx.tick, 500); } else if (kind === 'box' || kind === 'books') sfx.slide(); else sfx.steps(); say(OUT[kind]); }
}
async function go(zone: number, yaw: number) { if (scenePlaying) return; scenePlaying = true; if (s.zone + zone === 1) sfx.steps(); else sfx.door(); $('fade').classList.add('on'); await wait(380); s.zone = zone; w.enter(zone, s.era, s.done); mood(); head.yaw = yaw; head.pitch = -.08; setFocus(null);  cut(); save(); $('fade').classList.remove('on'); scenePlaying = false; say(zone === 1 ? `${ZONE[1]}, ${YEAR[s.era]}` : ZONE[zone], 2400); }
const mood = () => ambience(s.zone === 1 && s.era === 1 && !s.done.includes('return1') ? 'rain' : s.zone === 1 && s.era === 2 ? 'wind' : '');
/** 답을 넣은 뒤에 맞는지 본다 */
let checking = 0;
function put(id: string, p: number[]) {
  const t = thing(id), d = t.device!; s.p[id] = p; stir = Math.max(stir, .6); hud(); if (d.k !== 'keys') { clearTimeout(checking); checking = window.setTimeout(() => { if (focus === id && (!drag || d.k === 'crank') && solved(d, state(s, t))) void perform(t); }, 420); save(); return; }
  if (p.length < d.ans.length) return; if (solved(d, p)) { void perform(t); return; } window.setTimeout(() => { if (s.p[id] === p) { s.p[id] = []; sfx.clunk(); say('아무 일도 일어나지 않는다. 켜졌던 램프가 모두 꺼졌다.'); hud(); } }, 420);
}
function setClock(v: number) {
  if (focus === 'pclock') { put('pclock', [v]); return; } jumpAt = [v]; clearTimeout(checking); checking = window.setTimeout(() => { if (focus !== 'jump' || drag) return; const j = JUMP.find(j => j.ans === jumpAt[0]); if (!j || j.era === s.era) return; if (!has(s, j.needs)) { sfx.clunk(); say('바늘이 떨리다가 멈춘다. 아직은 갈 수 없는 시간인 것 같다.'); return; } void travel(j.era); }, 600);
}

// ── 장면 ───────────────────────────────────────────────
async function play(f: () => Promise<void>) { if (scenePlaying) return; scenePlaying = true; setFocus(null); $('say').classList.remove('on'); document.body.classList.add('cine'); try { await f(); } finally { document.body.classList.remove('cine'); shot = null; scenePlaying = false; stir = 2; hud(); } }
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), film = (p: THREE.Vector3, a: THREE.Vector3, fov = 46, k = 1.6) => { shot = { p, at: a, fov, k }; stir = 3; };
const ARRIVE: Record<number, string[]> = { 1: ['1989년 7월, 저녁 7시 5분.', '빗소리가 난다. 꺼졌던 불이 모두 켜지고, 낡은 역이 새 역처럼 환해졌다.', '긴 의자에 아이의 그림일기가 놓여 있다. 아이는 어디 있을까.'], 2: ['2001년 2월 28일, 새벽 5시 55분.', '첫차가 떠난 지 이십 분. 창밖에 눈이 내린다.', '누군가 앉아 있던 자리에 쪽지 한 장이 남아 있다.'], 3: ['2011년 11월, 오후 3시 40분.', '가을볕이 길게 들어온다. 물건마다 노란 쪽지가 붙어 있다.', '누군가 이름을 잊지 않으려고 애쓴 흔적이다.'] };
const travel = (e: number) => play(async () => {
  const fresh = !s.seen.includes(e); film(V(-.9, 3.3, -2.2), V(-.9, 3.6, -4.4), 40, 3); sfx.wind(); const from = jumpAt[0]; await tween(fresh ? 2 : .9, k => { jumpAt = [Math.floor(from + k * k * 144 * (fresh ? 3 : 1)) % 144]; $('white').style.opacity = String(Math.max(0, k * 2 - 1)); });
  s.era = e; if (fresh) s.seen.push(e); jumpAt = [e ? JUMP[e - 1].ans : 4]; w.enter(1, e, s.done); mood(); head.yaw = 0; head.pitch = -.08; film(V(0, 1.7, 2.6), V(-.7, 1.6, -4), 58, 9); cut(); if (e) sfx.bell(523); await tween(1.1, k => { $('white').style.opacity = String(1 - k); }); save(); if (fresh) { film(V(-.4, 1.65, 1.4), V(-.8, 1.5, -4), 56, .5); await tell(...ARRIVE[e]); } else say(`${ZONE[1]}, ${YEAR[e]}`, 2200);
});
const [A, B] = w.cast, walk = (o: typeof A, x0: number, x1: number, d: number, look: Parameters<typeof A.draw>[0]) => { o.o.visible = true; return tween(d, (k, _dt) => { o.o.position.x = x0 + (x1 - x0) * k; o.draw({ ...look, dir: Math.sign(x1 - x0) || look?.dir || 1, step: k >= 1 ? .5 : Math.round(k * d * 9) / 9 * 6.5 }); }); };
const still = (o: typeof A, x: number, look: Parameters<typeof A.draw>[0]) => { o.o.visible = true; o.o.position.x = x; o.draw({ step: .5, ...look }); }, CAP = { cap: true }, UMB = '#efb92b';
const cuts: Record<string, () => Promise<void>> = {
  shutter: () => play(async () => { film(V(0, 1.4, -.3), V(0, 1.25, 2.8), 52); await tell('셔터가 올라가자 오래된 공기가 밀려온다.'); $('fade').classList.add('on'); await wait(400); s.zone = 1; w.enter(1, 0, s.done); head.yaw = 0; film(V(0, 1.7, 2.8), V(-.8, 1.8, -4), 60, 9); cut(); $('fade').classList.remove('on'); film(V(-.3, 1.7, 1.2), V(-.8, 2.3, -4), 58, .5); await tell('불 꺼진 대합실. 큰 시계는 0시 20분에 멈춰 있다.', '무전기에서 윤 역장의 목소리가 들린다. 「그 시계, 바늘을 맞추면 꼭 그때로 돌아간 것 같다고들 해요.」', s.done.includes('case') ? '물건은 잃어버린 그때, 그 자리에 돌려주어야 한다. 꼬리표를 다시 보자.' : '돌려줄 물건 세 개는 아직 보관소의 유리 진열장 속에 있다.'); save(); }),
  why: () => play(async () => { film(V(.3, 1.5, -1.1), V(.74, .95, -2.4), 44); sfx.lamp(); await tell('무전기가 지직거린다. 「서랍 여셨죠? 이제 열쇠함과 사물함도 보면 돼요.」', '「왜 하필 당신이냐고요? 이 동네를 떠난 지 스무 해가 넘었다면서요. 아침이 되면 말해 줄게요.」'); }),
  call: () => play(async () => { film(V(-3, 1.6, 2.9), V(-3.3, 1.45, 4.4), 46); sfx.key(); await wait(500); await tell('「별이니? 네 우산 가지러 집에 왔는데, 아무리 찾아도 없구나.」', '「기차놀이 순서 기억하지? 장난감 상자 열고 놀고 있어.」', '「비가 오면 언제든, 아빠가 우산 들고 마중 나갈게. 약속.」', '어디선가 들어 본 목소리다.'); }),
  rain: () => play(async () => { w.drops.visible = true; /* 우산을 돌려준 순간 꺼진 비를 장면이 끝날 때까지 다시 내린다 */ film(V(-.7, 1.6, -.6), V(-.9, 1.55, -5), 50, 1.1); await tell('긴 의자에 노란 우산을 내려놓았다.'); sfx.theme(); still(B, -1.6, { size: .62, pack: true, dir: 1 }); void walk(A, 5, -.35, 4.6, CAP); await tell('창밖에서 누군가 우산도 없이 비를 맞으며 뛰어온다.', '「많이 기다렸지. 우산이 여기 있었구나.」'); await wait(300); void walk(A, -.35, -5.6, 7, { ...CAP, umbrella: UMB }); void walk(B, -1.0, -6.1, 7, { size: .62, pack: true }); void tween(5, k => { (w.drops.material as THREE.LineBasicMaterial).opacity = .45 * (1 - k); }); ambience(''); await tell('노란 우산이 펴지고, 아이는 그 밑으로 쏙 들어간다. 두 그림자가 빗속을 걸어간다.'); w.drops.visible = false; await tell('비가 그쳤다. 우산이 있던 자리에 꼬리표만 남았다.'); A.o.visible = B.o.visible = false; w.enter(1, 1, s.done); (w.drops.material as THREE.LineBasicMaterial).opacity = .45; }),
  tape: () => play(async () => { await tell('종소리가 여섯 번. 그런데 어딘가 이상하다.', '「…라와녀다 잘, …아별…」', '테이프가 거꾸로 감겨 있다.'); }),
  announce: () => play(async () => { film(V(1.6, 1.7, 1.4), V(3.2, 1, 3.9), 50); [...TAPE].reverse().forEach((n, i) => setTimeout(() => sfx.bell([523, 587, 659, 784, 880][n]), i * 420)); await wait(2700); film(V(.4, 1.7, 1.2), V(-.9, 2.1, -4.6), 56, .6); await tell('「…안내 말씀 드립니다.」', '「첫차로 떠나는 우리 별이는, 잘 다녀와라.」', '「밥은 꼭 챙겨 먹고. 힘들면 언제든 내려와. 아빠는 여기 있으마.」', '「…이상, 새벽역이었습니다.」', '그날 별이는 이 말을 듣지 못하고 떠났다.'); }),
  snow: () => play(async () => { film(V(-.7, 1.6, -.4), V(-.9, 1.7, -6), 52, 1.1); await tell('긴 의자에 카세트테이프를 내려놓았다. 창밖의 시간이 이십 분 전으로 되돌아간다.'); sfx.train(); void tween(4.2, k => { w.train.position.x = 40 - 48 * (1 - (1 - k) ** 2); }); await wait(2200); sfx.theme(); await walk(B, 4.6, .5, 4.4, { bag: true, size: .95 }); await tell('어느새 다 자란 별이가 가방을 들고 기차 앞에 멈춘다. 역에 방송이 울린다.'); still(B, .5, { bag: true, size: .95, dir: -1 }); await wait(500); still(A, -4.4, { ...CAP, dir: 1 }); await tell('별이가 뒤를 돌아본다. 멀리, 모자를 쓴 아버지가 서 있다.', '이번에는 그 목소리를 들었다.'); void walk(B, .5, 1.4, 1.2, { bag: true, size: .95 }).then(() => { B.o.visible = false; }); await wait(1300); sfx.train(); await tween(4.5, k => { w.train.position.x = -8 - 50 * k * k; }); await tell('기차가 떠난 자리에 눈이 쌓인다. 아버지는 오래도록 손을 흔든다.', '빈 테이프 케이스 안쪽에 사진 한 장이 끼워져 있다. 2011년이라고 적혀 있다.'); A.o.visible = B.o.visible = false; w.train.position.x = 60; }),
  film: () => play(async () => {
    const c = w.film.cv.getContext('2d')!, r = () => Math.random(), T = ['비가 오는 날이면 아빠는 우산을 들고 마중을 나왔다.', '아이가 심은 씨앗에서 싹이 났다.', '아이가 떠나던 겨울, 어린 나무는 목도리를 둘렀다.', '나무가 창턱을 넘던 해, 답장 없는 엽서를 보냈다.', '나무가 지붕만 해지자, 사람 이름이 하나씩 달아났다.', '그래도 새벽이면 우산을 들고 나왔다. 누구를 기다리는지는 잊었어도.']; film(V(1.7, 1.75, 2.35), V(5.3, 1.98, 2.4), 44, 1.4); w.sun.intensity *= .15; const a = w.a.intensity, b = w.b.intensity; dimmed = .18; await wait(900); w.film.m.color.set('#ffffff').multiplyScalar(1.25); let now = -1; const roll = setInterval(() => { if (now < 0) return; c.save(); c.translate((r() - .5) * 3, (r() - .5) * 4); filmScene(c, 960, 640, now); c.restore(); c.fillStyle = `rgba(255,240,200,${.05 + r() * .06})`; c.fillRect(0, 0, 960, 640); c.strokeStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 2; i++) { const x = r() * 960; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 3, 640); c.stroke(); } w.film.t.needsUpdate = true; }, 90); sfx.theme(); for (let i = 0; i < 6; i++) { now = i; if (i === 3) sfx.theme(); sfx.slide(); await tell(T[i]); } now = -1; clearInterval(roll); c.fillStyle = '#15110d'; c.fillRect(0, 0, 960, 640); c.fillStyle = '#f3e6c4'; c.textAlign = 'center'; c.font = '400 74px "Nanum Pen Script", serif'; c.fillText('별아, 내가 다 잊으면', 480, 290); c.fillText('네가 나를 찾아 다오.', 480, 390); w.film.t.needsUpdate = true; await tell('필름의 마지막에 글씨가 남아 있다.', '「별아, 내가 다 잊으면 네가 나를 찾아 다오.」'); dimmed = 1; void a; void b; w.film.m.color.set('#b8b2a2'); w.enter(1, 3, s.done);
  }),
  autumn: () => play(async () => { film(V(-.7, 1.6, -.4), V(-.9, 1.6, -5), 52, 1.1); await tell('긴 의자에 카메라를 내려놓았다.'); sfx.theme(); await walk(A, 5, -.7, 6.5, { cane: true, cap: true, size: .96 }); await tell('지팡이를 짚은 사람이 나무 아래에 멈춘다.', '「나무가 많이 컸구나. 별이도… 이만큼 컸을까.」'); $('white').style.opacity = '1'; sfx.lamp(); await wait(120); await tween(.9, k => { $('white').style.opacity = String(1 - k); }); await tell('찰칵. 아무도 누르지 않은 사진기가 혼자 울렸다.', '물건 세 개를 모두 돌려주었다. 이제 현재로 돌아가 승강장 문을 열자.'); A.o.visible = false; }),
  name: () => play(async () => {
    film(V(3.9, 1.6, -2.6), V(4.5, 1.4, -4.5), 48); await tell('서한별. 이름을 맞추자 자물쇠가 풀렸다.', '명찰 뒷면의 스티커를 뗄 때가 되었다.'); const cv = $<HTMLCanvasElement>('front'), card = $('card'), press = (t: string) => new Promise<void>(r => { $('line').textContent = t; $('line').classList.add('on'); const f = () => { $('line').classList.remove('on'); card.onclick = $('line').onclick = null; skip = null; r(); }; card.onclick = $('line').onclick = f; setTimeout(() => { skip = f; }, 350); }); render('badgeBack', cv, 1); card.hidden = false; await press('명찰을 눌러 스티커를 뗀다.'); $('line').onclick = () => skip?.(); sfx.slide(); await wait(300); sfx.theme(); card.classList.add('flip'); await wait(1300); await tell('뒷면에 이름이 적혀 있다. 서한별.', '3월 27일, 내 생일. 진열장의 비밀번호. 아버지가 끝까지 잊지 않으려 했던 날.', '그 목소리도, 이 역도 낯설지 않았던 까닭을 이제 알겠다.', '유실물의 주인은 나였다.'); $('card').hidden = true; $('fade').classList.add('on'); sfx.door(); await wait(700); s.zone = 2; w.enter(2, 0, s.done); mood(); head.yaw = 0; film(V(.6, 1.6, 3.4), V(-1, 1.3, -4), 56, 9); cut(); $('fade').classList.remove('on'); film(V(-.6, 1.55, 2.2), V(-1.4, 1.1, -3), 50, .5); await tell('승강장에 새벽빛이 든다.', '긴 의자에 누군가 앉아 있다. 노란 우산을 들고.', '첫차를 부르자. 신호를 보내고, 멈춘 시계를 맞추면 된다.'); save();
  }),
  end: () => play(async () => {
    over = true; store.finish(s.seconds); store.clear(); film(V(1.6, 1.6, 2.4), V(-1, 1.4, -4), 54, .9); sfx.train(); await tween(5.2, k => { w.train2.position.x = 40 - 52 * (1 - (1 - k) ** 2); }); await tell('첫차가 들어온다. 노인이 천천히 일어난다.'); w.father.m.map = w.father.stand; w.father.m.needsUpdate = true; w.father.g.position.set(-.5, 1.28, -.55); w.father.g.scale.set(1.02, 1.55, 1); sfx.theme(); film(V(-.2, 1.5, 1.9), V(-.55, 1.35, -3), 46, .7); await tell('「…기차에서 내리는 사람이 없네. 오늘도 안 오려나.」', '「아버지.」', '노인이 돌아본다. 한참을 본다.', '「비가 안 와도… 마중은 나와야지. 늦었구나, 별아.」', '「네. 많이 늦었어요.」', '노란 우산이 두 사람 위로 펴진다. 비는 오지 않는다.'); sfx.theme(); await tween(2.6, k => { $('white').style.opacity = String(k); });
    const q = Math.floor(s.seconds); document.body.classList.add('ending'); $('endtitle').textContent = '첫차가 떠났다'; $('result').innerHTML = ''; $('result').append('유실물 세 개가 모두 주인에게 돌아갔습니다.', document.createElement('br'), `걸린 시간 ${Math.floor(q / 60)}분 ${q % 60}초 · 힌트 ${s.hints}번`); $('again').textContent = '처음 화면으로'; $('end').hidden = false; $('again').focus();
  }),
};
let dimmed = 1;

// ── 입력 ───────────────────────────────────────────────
let drag: null | { x: number; y: number; hand?: boolean } = null, moved = 0; const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), flat = new THREE.Plane(), pt = new THREE.Vector3(), view = $('view'), pointers = new Map<number, { x: number; y: number }>();
const aim = (e: PointerEvent) => { ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ndc, camera); }, seen = (o: THREE.Object3D | null): boolean => !o || (o.visible && seen(o.parent));
const onDevice = () => { const o = w.poses.get(focus!)!, g = w.views.get(focus!)!.g; flat.setFromNormalAndCoplanarPoint(o.n, v1.copy(o.at).addScaledVector(o.n, .04)); return ray.ray.intersectPlane(flat, pt) ? g.worldToLocal(pt) : null; };
/** 화면의 그 점에 있는, 눌러 볼 수 있는 것 */
const pick = () => { const l = ray.intersectObjects(w.targets[s.zone].filter(o => seen(o.parent)), false), size = (x: THREE.Intersection) => (x.object as THREE.Mesh).geometry.boundingSphere!.radius; return l.filter(x => x.distance < l[0].distance + .8).sort((a, b) => size(a) - size(b))[0]?.object; /* 겹쳐 있으면 작은 것 */ };
let door: (typeof DOORS)[number] | null = null, lastMove = 0, pinch = 0, from = { x: 0, y: 0 };
/** 누른 자리에서 이만큼(px) 안에서 뗀 것은 누른 것, 넘으면 끈 것 */
const slop = (e: PointerEvent) => (e.pointerType === 'mouse' ? 10 : 16);
const spread = () => { const [a, b] = [...pointers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }, zoomBy = (k: number) => { zoom = THREE.MathUtils.clamp(zoom * k, 1, 2.6); };
function down(e: PointerEvent, d: typeof door = null) {
  if (scenePlaying) { skip?.(); return; } if (!playing || over || acting) return; view.setPointerCapture(e.pointerId); if (e.isPrimary) pointers.clear(); /* 떼는 신호를 놓친 손가락이 남아 있으면 그 뒤로 아무것도 안 눌린다 */ pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); $('tip').hidden = true; spin = 0;
  if (pointers.size > 1) { drag = null; moved = 99; pinch = pointers.size === 2 ? spread() : 0; return; } door = d; from = { x: e.clientX, y: e.clientY }; moved = !d && performance.now() < quiet ? 99 : 0; aim(e); if (!focus) return; const a = onDevice(); if (a) { drag = { x: a.x, y: a.y }; w.views.get(focus)!.grab?.(a.x, a.y); }
}
// 폰이 메모리가 모자라 그래픽을 끊으면 검은 화면으로 두지 않고 다시 연다. 저장한 곳에서 이어진다
view.addEventListener('webglcontextlost', () => { const again = () => { if (!document.hidden && performance.now() > 10000) location.reload(); }; again(); document.addEventListener('visibilitychange', again); });
view.addEventListener('pointerdown', e => down(e));
view.addEventListener('pointermove', e => {
  const q = pointers.get(e.pointerId); if (!q) { hover(e); return; } const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY; moved = Math.max(moved, Math.hypot(e.clientX - from.x, e.clientY - from.y));
  if (pointers.size > 1) { if (!focus && pointers.size === 2) { const n = spread(); if (pinch) zoomBy(n / pinch); pinch = n; } return; }
  if (!focus) { if (moved > slop(e)) { const u = 1 / Math.min(innerWidth, innerHeight * .9) / zoom, now = performance.now(), dt = Math.max(8, now - lastMove) / 1000; lastMove = now; head.yaw += dx * 1.45 * u; spin = spin * .4 + THREE.MathUtils.clamp(dx * 1.45 * u / dt, -2.5, 2.5) * .6; head.pitch = THREE.MathUtils.clamp(head.pitch + dy * 1.1 * u, -.8, .6); } return; }
  if (!drag || moved < 6) return; const crank = focus !== 'jump' && thing(focus).device!.k === 'crank'; if (!crank && !clockMode()) return; aim(e); const a = onDevice(), v = w.views.get(focus)!, now = crank ? state(s, thing(focus)) : clockState(), n = a && !(crank && s.done.includes(focus)) && v.drag!(now, a.x, a.y); drag.hand = true; if (!n) return; if (crank) { sfx.crank(); put(focus, n); } else { sfx.tick(); setClock(n[0]); }
});
/** 마우스를 올리면 이름이 나온다 */
let hovered = 0;
function hover(e: PointerEvent) {
  if (e.pointerType !== 'mouse' || e.timeStamp - hovered < 60) return; hovered = e.timeStamp; const t = $('tip'); if (!playing || focus || scenePlaying || acting || over) { t.hidden = true; view.style.cursor = ''; return; }
  aim(e); const k = pick()?.userData.kind as string | undefined, n = k ? nameOf(k) : ''; view.style.cursor = n ? 'pointer' : 'grab'; t.hidden = !n; t.textContent = n; t.style.transform = `translate(${Math.min(e.clientX + 16, innerWidth - 150)}px, ${e.clientY + 18}px)`;
}
view.addEventListener('pointerleave', () => { $('tip').hidden = true; });
const clockState = () => (focus === 'jump' ? jumpAt : state(s, thing('pclock')));
const up = (e: PointerEvent) => {
  if (!pointers.delete(e.pointerId) || pointers.size) return; const d = drag, out = door; drag = door = null; if (performance.now() - lastMove > 90) spin = 0; if (e.type !== 'pointerup') return; aim(e);
  if (!focus) { if (moved <= slop(e) && !scenePlaying && !acting) { if (out) { out.f(); return; } const o = pick(); if (o) touch(o.userData.kind as string, o.userData.prop as THREE.Object3D | undefined); } return; }
  if (!d) return; if (clockMode()) { const n = d.hand ? clockState() : w.views.get(focus)!.tap(clockState(), d.x, d.y); if (n) { sfx.tick(); setClock(n[0]); } return; }
  const t = thing(focus), p = state(s, t), v = w.views.get(focus)!, crank = t.device!.k === 'crank'; if (moved >= 99 || (crank && d.hand) || s.done.includes(t.id) || (t.device!.k === 'keys' && p.length >= t.device!.ans.length)) return; const a = onDevice(), dy = (a?.y ?? d.y) - d.y, n = moved > 14 && v.swipe ? (Math.abs(dy) > .012 ? v.swipe(p, d.x, dy) : null) : v.tap(p, d.x, d.y); if (!n) return;
  if (t.id === 'chime') sfx.bell([523, 587, 659, 784, 880][n.at(-1)!]); else if (t.device!.k === 'keys') sfx.key(); else if (crank) sfx.crank(); else sfx.tick(); navigator.vibrate?.(6); stir = Math.max(stir, .5); if (n !== p) put(t.id, n);
};
view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up); view.addEventListener('wheel', e => { e.preventDefault(); if (playing && !focus && !scenePlaying) zoomBy(Math.exp(-e.deltaY * .001)); }, { passive: false }); $('line').onclick = () => skip?.();
for (const b of $('turn').querySelectorAll('button')) b.onclick = () => { sfx.tick(); setClock((clockState()[0] + Number(b.dataset.t) + 144) % 144); };
addEventListener('keydown', e => { if (!playing) return; if (scenePlaying) { if (e.key === ' ' || e.key === 'Enter') skip?.(); return; } if (handOpen()) { if (e.key === 'Escape') closeHand(); return; } if (!$('tips').hidden) { if (e.key === 'Escape') $('tips').hidden = true; return; } if (!$('desk').hidden) { if (e.key === 'Escape') $('shut').click(); if (e.key === 'ArrowLeft') turnPage(-1); if (e.key === 'ArrowRight') turnPage(1); return; } if (e.key === 'Escape' && focus) { setFocus(null); return; } if (focus) return; spin = 0; head.yaw += e.key === 'ArrowLeft' ? .25 : e.key === 'ArrowRight' ? -.25 : 0; head.pitch = THREE.MathUtils.clamp(head.pitch + (e.key === 'ArrowUp' ? .12 : e.key === 'ArrowDown' ? -.12 : 0), -.8, .6); });

// ── 버튼 ───────────────────────────────────────────────
$('back').onclick = () => setFocus(null); $('sound').onclick = () => { setMuted(!muted); $('sound').textContent = muted ? '소리 꺼짐' : '소리 켜짐'; }; $('redo').onclick = () => { if (focus && focus !== 'jump') { s.p[focus] = []; sfx.slide(); hud(); } };
const eul = (n: string) => n + ((n.charCodeAt(n.length - 1) - 0xac00) % 28 ? '을' : '를'), where = (t: Thing) => (t.spot === 'bag' ? '가방' : t.zone === 1 ? `${ZONE[1]}(${t.eras?.map(e => YEAR[e]).join(', ')})` : ZONE[t.zone]);
interface Topic { key: string; name: string; at: string; hints: string[]; miss: string[] }
/** 지금 풀 수 있는 문제들. 다가가 있는 것, 단서를 다 찾은 것, 나머지 차례 */
function topics(): Topic[] {
  const l = open(s), j = nextJump(s), miss = (c: string[]) => [...new Set(c.filter(x => !papers(s).includes(x) && !s.done.includes(x)).map(x => { const t = THINGS.find(t => t.papers?.includes(x) || t.id === x)!; return l.includes(t) ? `${where(t)}의 ${t.name}` : ''; }))];
  const r = l.filter(t => t.hints).map((t): Topic => ({ key: t.id, name: t.name, at: where(t), hints: t.hints!, miss: miss(t.clues ?? []) })); if (j) r.push({ key: `j${j.era}`, name: '대합실의 큰 시계', at: ZONE[1], hints: j.hints, miss: miss(j.clues) });
  const rank = (t: Topic) => (t.key === focus || (focus === 'jump' && t.key[0] === 'j' && t.key.length === 2) ? 0 : t.miss.length ? 2 : 1); return r.sort((a, b) => rank(a) - rank(b));
}
let topic = '', sure = false; const ready = new Map<string, number>(); // ready: 다음 힌트가 열리는 때
function tips() {
  const l = topics(), t = l.find(q => q.key === topic) ?? l[0], body = $('tipbody'), p = (text: string, cls = '') => { const e = document.createElement('p'); e.textContent = text; e.className = cls; return e; };
  $('topics').replaceChildren(...(l.length > 1 ? l.map(q => { const b = document.createElement('button'); b.textContent = q.name; b.dataset.key = q.key; if (q === t) b.setAttribute('aria-current', 'true'); b.onclick = () => { topic = q.key; sure = false; tips(); }; return b; }) : []));
  if (!t) { const fresh = open(s).filter(q => !q.device); body.replaceChildren(p(fresh.length ? `${where(fresh[0])}의 ${eul(fresh[0].name)} 살펴보세요.` : '지금은 줄 힌트가 없습니다.')); return; }
  topic = t.key; const n = Math.min(t.hints.length, s.lv[t.key] ?? 0), last = n === t.hints.length - 1, left = Math.ceil(((ready.get(t.key) ?? 0) - performance.now()) / 1000), spots = t.miss.filter(Boolean);
  const out: HTMLElement[] = [p(`${t.name}. ${t.at}에 있습니다.`, 'at')]; if (t.miss.length) out.push(p(spots.length ? `아직 못 본 단서가 있습니다. ${spots.join(', ')}.` : '먼저 풀어야 할 다른 문제가 있습니다.', 'miss'));
  t.hints.slice(0, n).forEach((h, i) => out.push(p(`${i === t.hints.length - 1 ? '정답' : `힌트 ${i + 1}`}. ${h}`, 'got')));
  if (n < t.hints.length) { const b = document.createElement('button'); b.id = 'more'; b.className = last ? '' : 'main'; b.disabled = left > 0; b.textContent = left > 0 ? `${last ? '정답은' : '다음 힌트는'} ${left}초 뒤에 볼 수 있습니다` : last ? (sure ? '한 번 더 누르면 정답이 나옵니다' : '정답 보기') : n ? '다음 힌트 보기' : '힌트 보기'; b.onclick = () => { if (last && !sure) { sure = true; tips(); return; } sure = false; s.lv[t.key] = n + 1; s.hints++; ready.set(t.key, performance.now() + 25000); save(); tips(); }; out.push(b); }
  body.replaceChildren(...out);
}
$('hint').onclick = () => { if (scenePlaying || acting) return; topic = topics()[0]?.key ?? ''; sure = false; $('tips').hidden = false; tips(); $('tipshut').focus(); }; $('tipshut').onclick = () => { $('tips').hidden = true; }; $('tips').onclick = e => { if (e.target === $('tips')) $('tips').hidden = true; };
setInterval(() => { if (!$('tips').hidden && $<HTMLButtonElement>('more')?.disabled) tips(); }, 500);
const TIME = 'locked-study-night-time'; let clockOn = true; try { clockOn = localStorage.getItem(TIME) !== '0'; } catch { /* 늘 보임 */ }
$('time').onclick = () => { clockOn = !clockOn; sec = -1; try { localStorage.setItem(TIME, clockOn ? '1' : '0'); } catch { /* 이번만 */ } };
$('again').onclick = () => { params.delete('night'); location.search = params.toString(); };
async function begin() {
  startAudio(); $('intro').hidden = true; $('hud').hidden = false; playing = true; w.enter(s.zone, s.era, s.done); mood(); jumpAt = [s.era ? JUMP[s.era - 1].ans : 4]; setFocus(null); cut(); if (saved) { say(`저장된 곳에서 이어서 합니다. ${ZONE[s.zone]}.`); if (s.done.includes('pclock')) void cuts.end(); /* 다 풀고 결말 전에 닫은 저장 */ return; }
  $('fade').classList.add('on'); $('fade').style.transition = 'none'; await play(async () => { film(V(1.6, 1.7, 1.9), V(-.5, 1.1, -2.6), 56, 9); cut(); sfx.train(); await wait(1500); await tell('0시 10분. 막차가 떠났다. 이 역은 내일 문을 닫는다.'); $('fade').style.transition = ''; $('fade').classList.remove('on'); film(V(.3, 1.6, .7), V(-.1, .95, -2.4), 52, .45); await tell('무전기에서 윤 역장의 목소리가 들린다. 「마지막 밤을 맡아 줘서 고마워요. 책상 위 지시서부터 보세요.」'); }); save();
}

// ── 매 프레임 ──────────────────────────────────────────
function update(dt: number, ms: number) {
  const t = ms / 1000; if (playing && !over) { s.seconds += dt; const left = Math.floor(75 * 60 - s.seconds); if (left !== sec) { sec = left; const a = Math.abs(left); $('time').textContent = !clockOn ? '시간 보기' : left >= 0 ? `첫차까지 ${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}` : `첫차 지연 +${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`; if (s.done.includes('case')) $('time').textContent += ` · 돌려준 물건 ${['return1', 'return2', 'return3'].filter(x => s.done.includes(x)).length}/3`; if (left % 20 === 0) save(); } }
  for (const o of [...live]) { o.t += dt; const k = Math.min(1, o.t / o.d); o.f(k, dt); if (k >= 1) { live.splice(live.indexOf(o), 1); o.r(); } } if (live.length) stir = Math.max(stir, .2);
  if (spin && !pointers.size && !calm) { head.yaw += spin * dt; spin *= Math.exp(-6 * dt); if (Math.abs(spin) < .01) spin = 0; }
  if (!playing && !calm) head.yaw = .5 * Math.sin(t * .12); pose(); const c = 1 - Math.exp(-(shot ? shot.k : focus ? 5 : 8) * dt); camera.position.lerp(to.p, c); camera.quaternion.slerp(to.q, c); camera.fov += (to.fov - camera.fov) * c; camera.updateProjectionMatrix();
  for (const [id, v] of w.views) { if (id === 'jump') { if (s.zone === 1) v.tick(jumpAt, dt); continue; } const q = thing(id); if (here(s, q) || q.zone !== s.zone) v.tick(s.done.includes(id) ? q.device!.k === 'clock' || q.device!.k === 'crank' ? [(q.device as { ans: number }).ans] : (q.device as { ans: number[] }).ans : state(s, q), dt); }
  const L = w.mood, fl = calm ? 1 : 1 + Math.sin(t * 13) * .03 + Math.sin(t * 31) * .02, near = focus ? .8 : 1; w.sun.intensity = L.sun[1] * dimmed * near; w.a.intensity = L.a[1] * fl * dimmed * near; w.b.intensity = L.b[1] * dimmed * near; w.hemi.intensity = L.hemi[2] * (.25 + .75 * dimmed) * (focus && L.torch ? 2.4 : 1); scene.environmentIntensity = L.env * dimmed; w.torch.intensity += ((focus ? 0 : L.torch) - w.torch.intensity) * (1 - Math.exp(-6 * dt)); if (L.torch) { w.torch.position.copy(camera.position); w.torch.position.y -= .15; camera.getWorldDirection(v1); w.torch.target.position.copy(camera.position).addScaledVector(v1, 4); }
  if (s.zone === 0) { lifted += ((s.done.includes('shutter') ? 1 : state(s, thing('shutter'))[0] / 36) - lifted) * (1 - Math.exp(-9 * dt)); w.lift(lifted + jolt); } if (s.zone === 2 && s.done.includes('sign') && !live.length) for (const m of w.signLamp) m.emissiveIntensity = 3;
  if (s.zone === 1 && !calm) w.weather(dt, t); stir -= dt; renderer.shadowMap.needsUpdate = stir > 0;
}
let last = performance.now(); renderer.setAnimationLoop(ms => { const raw = ms - last; last = ms; update(THREE.MathUtils.clamp(raw / 1000, 0, .05), ms); doors(); composer.render(); pace(raw); });
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); addEventListener('pagehide', save);
w.enter(s.zone, s.era, s.done); cut(); $('loading').hidden = true; $('start').hidden = false; $('start').textContent = saved ? '이어서 하기' : '근무 시작'; $('start').onclick = () => void begin(); $('fresh').hidden = !saved; $('fresh').onclick = () => { store.clear(); location.reload(); };
if (import.meta.env.DEV) Object.assign(window, { __night: { THREE, w, camera, head, renderer, thing, at, open, known, has, state, nextJump, JUMP, NOTES, cuts, get s() { return s; }, set s(v: Play) { s = v; w.enter(s.zone, s.era, s.done); hud(); cut(); }, get focus() { return focus; }, setFocus, get busy() { return scenePlaying || acting; }, get skip() { return skip; }, get jump() { return jumpAt; }, set shot(v: typeof shot) { shot = v; }, travel, get quality() { return quality(); } } });
export type { Spot };
