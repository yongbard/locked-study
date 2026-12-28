// 최종 테마 「새벽역 유실물 보관소」의 진행: 둘러보기, 다가가기, 서류, 가방, 시간 옮기기, 장면 연출.
import * as THREE from 'three';
import '@fontsource/gowun-batang/400.css';
import '@fontsource/gowun-batang/700.css';
import '@fontsource/nanum-pen-script/400.css';
import './style.css';
import './night.css';
import { menu } from './menu';
import { CALLS, JUMP, LOST, NOTES, TAPE, THINGS, YEAR, ZONE, at, bag, has, here, lackOf, newPlay, nextJump, open, papers, shelf, solved, state, stickies, store, thing, type Play, type Thing } from './night';
import { buildNight, type Spot } from './nightstage';
import { PAPERS, fonts, render, scene as filmScene } from './papers';
import { ambience, muted, setMuted, sfx, startAudio } from './sound';
import { makeView } from './view';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, params = new URLSearchParams(location.search), RAD = Math.PI / 180, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.body.classList.add('night'); $('title').textContent = '새벽역 유실물 보관소'; $('lead').innerHTML = '곧 문을 닫는 역의 마지막 밤, 하룻밤 근무를 맡았다.<br>첫차가 오기 전에 주인 잃은 물건 세 개를 돌려주자.'; document.title = '새벽역 유실물 보관소'; $('loadmsg').textContent = '역에 불을 켜는 중';
$('hud').insertAdjacentHTML('afterbegin', '<div id="time" aria-label="첫차까지 남은 시간"></div><div id="bag" aria-label="가방"></div><div id="years" hidden><div id="chips"></div><div id="turn"><button data-t="-12">-1시간</button><button data-t="-1">-5분</button><button data-t="1">+5분</button><button data-t="12">+1시간</button></div></div>');
$('hud').querySelector('nav')!.insertAdjacentHTML('afterbegin', '<button id="files">단서</button>');
document.body.insertAdjacentHTML('beforeend', '<div id="bars"></div><div id="line" role="status"></div><div id="white"></div><section id="desk" hidden aria-label="단서"><div id="list"></div><div id="paper"><h2 id="ptitle"></h2><div id="page" tabindex="0"><canvas id="sheet"></canvas></div></div><nav><button id="tolist">목록</button><button id="prev">이전</button><button id="shut" class="main">닫기</button><button id="next">다음</button></nav></section><section id="card" hidden aria-label="명찰"><div><canvas id="front"></canvas><p>서한별<small>1982년 3월 27일<br>새벽역에서 자람</small></p></div></section>');
// 따로 배포한 주소에서는 다른 맵을 고르는 단추가 없다
if (import.meta.env.VITE_SOLO) { for (const id of ['finale', 'maps', 'short']) $(id).remove(); const t = store.best(); if (t) $('lead').insertAdjacentHTML('beforeend', `<br><small>가장 빠른 기록 ${Math.floor(t / 60)}분 ${t % 60}초</small>`); } else menu(params);

const { renderer, scene, camera, composer, resize, pace, quality } = makeView($<HTMLCanvasElement>('view'), params); camera.near = .05; resize(); addEventListener('resize', () => { resize(); stir = 1; });
await fonts();
const w = await buildNight(scene, renderer, f => { $('bar').style.width = `${f * 100}%`; }).catch(e => { $('loadmsg').textContent = '불러오지 못했어요. 새로고침해 주세요.'; throw e; });
renderer.shadowMap.autoUpdate = false;
const saved = store.get(); let s: Play = saved ?? newPlay();

// ── 카메라 ─────────────────────────────────────────────
let focus: string | null = null, playing = false, scenePlaying = false, stir = 2, jumpAt = [4], over = false; // focus: 장치 id 또는 'jump'(대합실 시계)
const head = { yaw: 0, pitch: -.08 }, wide = () => innerWidth / innerHeight >= .8, to = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 56 }, look = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
let shot: { p: THREE.Vector3; at: THREE.Vector3; fov: number; k: number } | null = null; // 장면이 잡는 카메라
const aimAt = (p: THREE.Vector3, a: THREE.Vector3) => { to.p.copy(p); to.q.setFromRotationMatrix(look.lookAt(p, a, UP)); };
function pose() {
  if (shot) { aimAt(shot.p, shot.at); to.fov = wide() ? shot.fov : Math.min(84, shot.fov * 1.45); return; }
  if (focus) { const c = clockMode(), q = w.poses.get(focus)!, o = c ? { ...q, h: q.h * 1.45 } : q, fov = wide() ? 34 : 50, t = Math.tan(fov * RAD / 2), d = Math.max((o.w / 2 + .05) / (t * (innerWidth - (wide() ? 350 : 0)) / innerHeight), (o.h / 2 + (wide() ? .07 : .12)) / t) + .06; v2.copy(o.at); if (c) v2.y -= q.h * .2; aimAt(v1.copy(v2).addScaledVector(o.n, d), v2); to.fov = fov; return; }
  const c = Math.cos(head.pitch); v1.set(-Math.sin(head.yaw) * c, Math.sin(head.pitch), -Math.cos(head.yaw) * c); const back = s.zone ? 1.1 : .7; v2.set(0, 1.58, s.zone === 2 ? 2.2 : s.zone ? .5 : .1).addScaledVector(v1, -back); v2.y = 1.58; aimAt(v2, v1.add(v2)); to.fov = wide() ? 58 : 76;
}
const cut = () => { pose(); camera.position.copy(to.p); camera.quaternion.copy(to.q); camera.fov = to.fov; stir = 2; };
function setFocus(f: string | null) { focus = f; drag = null; stir = 1.5; $('back').hidden = !f; document.body.classList.toggle('near', !!f); hud(); }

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
  const items = bag(s), b = $('bag'); b.replaceChildren(...items.map(([n, use]) => { const q = document.createElement('button'); q.textContent = n; q.onclick = () => { const t = thing(use); if (acting) return; if (t.spot === 'bag' && !lackOf(s, t)) void perform(t); else say(`${n}. ${t.spot === 'bag' ? lackOf(s, t) : '쓸 곳을 찾아보자.'}`); }; return q; })); b.hidden = !!focus;
  const fresh = papers(s).filter(x => !s.read!.includes(x)).length; $('files').textContent = `단서 ${papers(s).length}${fresh ? ` · NEW ${fresh}` : ''}`; $('files').hidden = !papers(s).length; const d = focus && focus !== 'jump' ? thing(focus).device : null; $('redo').hidden = !d || d.k !== 'keys' || !state(s, thing(focus!)).length; $('redo').textContent = '지우기';
  $('years').hidden = !clockMode(); $('chips').replaceChildren(...(focus === 'jump' && s.seen.length > 1 ? s.seen.map(e => { const q = document.createElement('button'); q.textContent = YEAR[e]; if (e === s.era) q.setAttribute('aria-current', 'true'); q.onclick = () => { if (e !== s.era && !acting) void travel(e); }; return q; }) : []));
}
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
  page = id; if (!s.read!.includes(id)) { s.read!.push(id); save(); } const p = PAPERS[id], cv = $<HTMLCanvasElement>('sheet'), l = order(); $('desk').hidden = false; $('desk').classList.add('reading'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', `${p.t}. ${render(id, cv, 1)}`); cv.classList.remove('big'); cv.classList.toggle('flat', p.w > p.h * 1.1); $('page').scrollTo(0, 0);
  $('ptitle').textContent = `${p.t} (${l.indexOf(id) + 1}/${l.length})`; $('prev').hidden = $('next').hidden = l.length < 2; list(); $('list').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' }); hud(); sfx.slide();
}
const turnPage = (d: number) => { const l = order(); read(l[(l.indexOf(page) + d + l.length) % l.length]); };
$('shut').onclick = () => { $('desk').hidden = true; }; $('prev').onclick = () => turnPage(-1); $('next').onclick = () => turnPage(1); $('tolist').onclick = openList; $('sheet').onclick = () => $('sheet').classList.toggle('big');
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
const OUT: Record<string, string> = { fire: '소화기다. 제자리에 잘 있다.', tv: '오래된 텔레비전이다.', desk: '탁자다.', kiosk: '매점이다.', gate: '승강장으로 나가는 문이다.' };
function touch(kind: string) {
  if (kind.startsWith('lost')) { const l = LOST[Number(kind.slice(4))]; sfx.tick(); say(`${l[1]}. 꼬리표 번호 ${l[2]}.${l[4] ? ` ${l[4]}에서 주웠다.` : ' 오늘 들어온 것은 아니다.'}`); return; }
  if (kind === 'radio') { sfx.lamp(); const c = CALLS.filter(([id]) => !id || s.done.includes(id)).at(-1)!; void tell(...c[1]); return; }
  if (kind === 'clock') { sfx.tick(); setFocus('jump'); say('시곗바늘을 움직일 수 있다. 바늘을 드래그하거나 아래 버튼을 누르자.'); return; }
  if (kind === 'office') { if (s.era) { sfx.clunk(); say('이 시대의 보관소는 잠겨 있다. 현재로 돌아가야 들어갈 수 있다.'); } else void go(0, 0); return; }
  if (kind === 'shutter' && s.done.includes('shutter')) { void go(1, 0); return; }
  if (kind === 'gate' && !s.era && s.done.includes('name')) { void go(2, 0); return; }
  if (kind === 'father') { say(s.done.includes('sign') ? '첫차가 오는 쪽을 보고 계신다.' : '노란 우산을 든 노인이 등을 보이고 앉아 있다. 아직은 부르지 못하겠다.'); return; }
  const own = THINGS.find(x => x.id === kind && here(s, x)), t = at(s, kind) ?? own; if (t) visit(t); else if (OUT[kind]) say(OUT[kind]);
}
async function go(zone: number, yaw: number) { if (scenePlaying) return; scenePlaying = true; if (s.zone + zone === 1) sfx.steps(); else sfx.door(); $('fade').classList.add('on'); await wait(380); s.zone = zone; w.enter(zone, s.era, s.done); mood(); head.yaw = yaw; head.pitch = -.08; setFocus(null); cut(); save(); $('fade').classList.remove('on'); scenePlaying = false; say(zone === 1 ? `${ZONE[1]}, ${YEAR[s.era]}` : ZONE[zone], 2400); }
const mood = () => ambience(s.zone === 1 && s.era === 1 && !s.done.includes('return1') ? 'rain' : s.zone === 1 && s.era === 2 ? 'wind' : '');
/** 답을 넣은 뒤에 맞는지 본다 */
let checking = 0;
function put(id: string, p: number[]) {
  const t = thing(id), d = t.device!; s.p[id] = p; stir = Math.max(stir, .6); hud(); if (d.k !== 'keys') { clearTimeout(checking); checking = window.setTimeout(() => { if (focus === id && !drag && solved(d, state(s, t))) void perform(t); }, 420); save(); return; }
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
  shutter: () => play(async () => { film(V(0, 1.4, -.3), V(0, 1.25, 2.8), 52); sfx.shutter(); await wait(500); await tween(2.8, k => { w.shutter.scale.y = Math.max(.03, 1 - k); }); await tell('셔터가 올라가자 오래된 공기가 밀려온다.'); $('fade').classList.add('on'); await wait(400); s.zone = 1; w.enter(1, 0, s.done); head.yaw = 0; film(V(0, 1.7, 2.8), V(-.8, 1.8, -4), 60, 9); cut(); $('fade').classList.remove('on'); film(V(-.3, 1.7, 1.2), V(-.8, 2.3, -4), 58, .5); await tell('불 꺼진 대합실. 큰 시계는 0시 20분에 멈춰 있다.', '인터폰에서 윤 역장의 목소리가 들린다. 「그 시계, 바늘을 맞추면 꼭 그때로 돌아간 것 같다고들 해요.」', '물건은 잃어버린 그때, 그 자리에 돌려주어야 한다. 꼬리표를 다시 보자.'); save(); }),
  call: () => play(async () => { film(V(-3, 1.6, 2.9), V(-3.3, 1.45, 4.4), 46); sfx.key(); await wait(500); await tell('「별이니? 네 우산 가지러 집에 왔는데, 아무리 찾아도 없구나.」', '「기차놀이 순서 기억하지? 장난감 상자 열고 놀고 있어.」', '「비가 오면 언제든, 아빠가 우산 들고 마중 나갈게. 약속.」', '어디선가 들어 본 목소리다.'); }),
  rain: () => play(async () => { w.drops.visible = true; /* 우산을 돌려준 순간 꺼진 비를 장면이 끝날 때까지 다시 내린다 */ film(V(-.7, 1.6, -.6), V(-.9, 1.55, -5), 50, 1.1); await tell('긴 의자에 노란 우산을 내려놓았다.'); sfx.theme(); still(B, -1.6, { size: .62, pack: true, dir: 1 }); void walk(A, 5, -.35, 4.6, CAP); await tell('창밖에서 누군가 우산도 없이 비를 맞으며 뛰어온다.', '「많이 기다렸지. 우산이 여기 있었구나.」'); await wait(300); void walk(A, -.35, -5.6, 7, { ...CAP, umbrella: UMB }); void walk(B, -1.0, -6.1, 7, { size: .62, pack: true }); void tween(5, k => { (w.drops.material as THREE.LineBasicMaterial).opacity = .45 * (1 - k); }); ambience(''); await tell('노란 우산이 펴지고, 아이는 그 밑으로 쏙 들어간다. 두 그림자가 빗속을 걸어간다.'); w.drops.visible = false; await tell('비가 그쳤다. 우산이 있던 자리에 꼬리표만 남았다.'); A.o.visible = B.o.visible = false; w.enter(1, 1, s.done); (w.drops.material as THREE.LineBasicMaterial).opacity = .45; }),
  tape: () => play(async () => { await wait(200); TAPE.forEach((n, i) => setTimeout(() => sfx.bell([523, 587, 659, 784, 880][n]), i * 520)); await tell('종소리가 여섯 번. 그런데 어딘가 이상하다.', '「…라와녀다 잘, …아별…」', '테이프가 거꾸로 감겨 있다.'); }),
  announce: () => play(async () => { film(V(1.6, 1.7, 1.4), V(3.2, 1, 3.9), 50); [...TAPE].reverse().forEach((n, i) => setTimeout(() => sfx.bell([523, 587, 659, 784, 880][n]), i * 420)); await wait(2700); film(V(.4, 1.7, 1.2), V(-.9, 2.1, -4.6), 56, .6); await tell('「…안내 말씀 드립니다.」', '「첫차로 떠나는 우리 별이는, 잘 다녀와라.」', '「밥은 꼭 챙겨 먹고. 힘들면 언제든 내려와. 아빠는 여기 있으마.」', '「…이상, 새벽역이었습니다.」', '그날 별이는 이 말을 듣지 못하고 떠났다.'); }),
  snow: () => play(async () => { film(V(-.7, 1.6, -.4), V(-.9, 1.7, -6), 52, 1.1); await tell('긴 의자에 카세트테이프를 내려놓았다. 창밖의 시간이 이십 분 전으로 되돌아간다.'); sfx.train(); void tween(4.2, k => { w.train.position.x = 40 - 48 * (1 - (1 - k) ** 2); }); await wait(2200); sfx.theme(); await walk(B, 4.6, .5, 4.4, { bag: true, size: .95 }); await tell('어느새 다 자란 별이가 가방을 들고 기차 앞에 멈춘다. 역에 방송이 울린다.'); still(B, .5, { bag: true, size: .95, dir: -1 }); await wait(500); still(A, -4.4, { ...CAP, dir: 1 }); await tell('별이가 뒤를 돌아본다. 멀리, 모자를 쓴 아버지가 서 있다.', '이번에는 그 목소리를 들었다.'); void walk(B, .5, 1.4, 1.2, { bag: true, size: .95 }).then(() => { B.o.visible = false; }); await wait(1300); sfx.train(); await tween(4.5, k => { w.train.position.x = -8 - 50 * k * k; }); await tell('기차가 떠난 자리에 눈이 쌓인다. 아버지는 오래도록 손을 흔든다.', '빈 테이프 케이스 안쪽에 사진 한 장이 끼워져 있다. 2011년이라고 적혀 있다.'); A.o.visible = B.o.visible = false; w.train.position.x = 60; }),
  film: () => play(async () => {
    const c = w.film.cv.getContext('2d')!, r = () => Math.random(), T = ['비가 오는 날이면 아빠는 우산을 들고 마중을 나왔다.', '아이가 심은 씨앗에서 싹이 났다.', '아이가 떠나던 겨울, 어린 나무는 목도리를 둘렀다.', '나무가 창턱을 넘던 해, 답장 없는 엽서를 보냈다.', '나무가 지붕만 해지자, 사람 이름이 하나씩 달아났다.', '그래도 새벽이면 우산을 들고 나왔다. 누구를 기다리는지는 잊었어도.']; film(V(1.7, 1.75, 2.35), V(5.3, 1.98, 2.4), 44, 1.4); w.sun.intensity *= .15; const a = w.a.intensity, b = w.b.intensity; dimmed = .18; await wait(900); w.film.m.color.set('#ffffff').multiplyScalar(1.25); let now = -1; const roll = setInterval(() => { if (now < 0) return; c.save(); c.translate((r() - .5) * 3, (r() - .5) * 4); filmScene(c, 960, 640, now); c.restore(); c.fillStyle = `rgba(255,240,200,${.05 + r() * .06})`; c.fillRect(0, 0, 960, 640); c.strokeStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 2; i++) { const x = r() * 960; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 3, 640); c.stroke(); } w.film.t.needsUpdate = true; }, 90); sfx.theme(); for (let i = 0; i < 6; i++) { now = i; if (i === 3) sfx.theme(); sfx.slide(); await tell(T[i]); } now = -1; clearInterval(roll); c.fillStyle = '#15110d'; c.fillRect(0, 0, 960, 640); c.fillStyle = '#f3e6c4'; c.textAlign = 'center'; c.font = '400 74px "Nanum Pen Script", serif'; c.fillText('별아, 내가 다 잊으면', 480, 290); c.fillText('네가 나를 찾아 다오.', 480, 390); w.film.t.needsUpdate = true; await tell('필름의 마지막에 글씨가 남아 있다.', '「별아, 내가 다 잊으면 네가 나를 찾아 다오.」'); dimmed = 1; void a; void b; w.film.m.color.set('#b8b2a2'); w.enter(1, 3, s.done);
  }),
  autumn: () => play(async () => { film(V(-.7, 1.6, -.4), V(-.9, 1.6, -5), 52, 1.1); await tell('긴 의자에 카메라를 내려놓았다.'); sfx.theme(); await walk(A, 5, -.7, 6.5, { cane: true, cap: true, size: .96 }); await tell('지팡이를 짚은 사람이 나무 아래에 멈춘다.', '「나무가 많이 컸구나. 별이도… 이만큼 컸을까.」'); $('white').style.opacity = '1'; sfx.lamp(); await wait(120); await tween(.9, k => { $('white').style.opacity = String(1 - k); }); await tell('찰칵. 아무도 누르지 않은 사진기가 혼자 울렸다.', '물건 세 개를 모두 돌려주었다. 이제 현재로 돌아가 승강장 문을 열자.'); A.o.visible = false; }),
  name: () => play(async () => {
    film(V(3.9, 1.6, -2.6), V(4.5, 1.4, -4.5), 48); await tell('서한별. 이름을 맞추자 자물쇠가 풀렸다.', '그러고 보니 명찰을 아직 달지 않았다. 「주인의 이름을 알게 되면 뒷면을 볼 것.」'); const cv = $<HTMLCanvasElement>('front'); render('badge', cv, 1); $('card').hidden = false; await wait(1500); sfx.theme(); $('card').classList.add('flip'); await wait(1300); await tell('뒷면에 이름이 적혀 있다. 서한별.', '3월 27일, 내 생일. 진열장의 비밀번호. 아버지가 끝까지 잊지 않으려 했던 날.', '그 목소리도, 이 역도 낯설지 않았던 까닭을 이제 알겠다.', '유실물의 주인은 나였다.'); $('card').hidden = true; $('fade').classList.add('on'); sfx.door(); await wait(700); s.zone = 2; w.enter(2, 0, s.done); mood(); head.yaw = 0; film(V(.6, 1.6, 3.4), V(-1, 1.3, -4), 56, 9); cut(); $('fade').classList.remove('on'); film(V(-.6, 1.55, 2.2), V(-1.4, 1.1, -3), 50, .5); await tell('승강장에 새벽빛이 든다.', '긴 의자에 누군가 앉아 있다. 노란 우산을 들고.', '첫차를 부르자. 신호를 보내고, 멈춘 시계를 맞추면 된다.'); save();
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
view.addEventListener('pointerdown', e => { if (scenePlaying) { skip?.(); return; } if (!playing || over || acting) return; view.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pointers.size > 1) { drag = null; moved = 99; return; } moved = 0; aim(e); if (!focus) return; const a = onDevice(); if (a) drag = { x: a.x, y: a.y }; });
view.addEventListener('pointermove', e => {
  const q = pointers.get(e.pointerId); if (!q) return; const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (pointers.size > 1) return;
  if (!focus) { if (moved > 6) { const u = 1 / Math.min(innerWidth, innerHeight * .9); head.yaw += dx * 1.45 * u; head.pitch = THREE.MathUtils.clamp(head.pitch + dy * 1.1 * u, -.8, .6); } return; }
  if (!drag || !clockMode() || moved < 6) return; aim(e); const a = onDevice(), v = w.views.get(focus)!, n = a && v.drag!(clockState(), a.x, a.y); drag.hand = true; if (n) { sfx.tick(); setClock(n[0]); }
});
const clockState = () => (focus === 'jump' ? jumpAt : state(s, thing('pclock')));
const up = (e: PointerEvent) => {
  if (!pointers.delete(e.pointerId) || pointers.size) return; const d = drag; drag = null; if (e.type !== 'pointerup') return; aim(e);
  if (!focus) { if (moved < 9) { const l = ray.intersectObjects(w.targets[s.zone].filter(o => seen(o.parent)), false), size = (x: THREE.Intersection) => (x.object as THREE.Mesh).geometry.boundingSphere!.radius, h = l.filter(x => x.distance < l[0].distance + .8).sort((a, b) => size(a) - size(b))[0]; /* 겹쳐 있으면 작은 것 */ if (h) touch(h.object.userData.kind as string); } return; }
  if (!d) return; if (clockMode()) { const n = d.hand ? clockState() : w.views.get(focus)!.tap(clockState(), d.x, d.y); if (n) { sfx.tick(); setClock(n[0]); } return; }
  const t = thing(focus), p = state(s, t), v = w.views.get(focus)!; if (s.done.includes(t.id) || (t.device!.k === 'keys' && p.length >= t.device!.ans.length)) return; const a = onDevice(), dy = (a?.y ?? d.y) - d.y, n = moved > 14 && v.swipe ? (Math.abs(dy) > .012 ? v.swipe(p, d.x, dy) : null) : v.tap(p, d.x, d.y); if (!n) return;
  if (t.id === 'chime') sfx.bell([523, 587, 659, 784, 880][n.at(-1)!]); else if (t.device!.k === 'keys') sfx.key(); else sfx.tick(); navigator.vibrate?.(6); stir = Math.max(stir, .5); if (n !== p) put(t.id, n);
};
view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up); view.addEventListener('wheel', e => e.preventDefault(), { passive: false }); $('line').onclick = () => skip?.();
for (const b of $('turn').querySelectorAll('button')) b.onclick = () => { sfx.tick(); setClock((clockState()[0] + Number(b.dataset.t) + 144) % 144); };
addEventListener('keydown', e => { if (!playing) return; if (scenePlaying) { if (e.key === ' ' || e.key === 'Enter') skip?.(); return; } if (!$('desk').hidden) { if (e.key === 'Escape') $('shut').click(); if (e.key === 'ArrowLeft') turnPage(-1); if (e.key === 'ArrowRight') turnPage(1); return; } if (e.key === 'Escape' && focus) { setFocus(null); return; } if (focus) return; head.yaw += e.key === 'ArrowLeft' ? .25 : e.key === 'ArrowRight' ? -.25 : 0; head.pitch = THREE.MathUtils.clamp(head.pitch + (e.key === 'ArrowUp' ? .12 : e.key === 'ArrowDown' ? -.12 : 0), -.8, .6); });

// ── 버튼 ───────────────────────────────────────────────
$('back').onclick = () => setFocus(null); $('sound').onclick = () => { setMuted(!muted); $('sound').textContent = muted ? '소리 꺼짐' : '소리 켜짐'; }; $('redo').onclick = () => { if (focus && focus !== 'jump') { s.p[focus] = []; sfx.slide(); hud(); } };
const eul = (n: string) => n + ((n.charCodeAt(n.length - 1) - 0xac00) % 28 ? '을' : '를'), where = (t: Thing) => (t.spot === 'bag' ? '가방' : t.zone === 1 ? `${ZONE[1]}(${t.eras?.map(e => YEAR[e]).join(', ')})` : ZONE[t.zone]);
$('hint').onclick = () => {
  if (scenePlaying) return; const give = (key: string, name: string, l: string[], from: number) => { const n = Math.min(l.length, (s.lv[key] ?? 0) + 1); if ((s.lv[key] ?? 0) < l.length) { s.lv[key] = n; if (n > from) s.hints++; } say(`${name}. ${l[n - 1]}`, 11000); save(); }, j = nextJump(s);
  if (focus === 'jump') { if (j) give(`j${j.era}`, `힌트`, j.hints, 0); else say('가 본 해는 아래에서 바로 고를 수 있습니다.'); return; }
  if (focus) { const t = thing(focus), miss = !known(t); if (miss && !s.lv[t.id]) { say('이 자물쇠에 필요한 단서를 아직 다 찾지 못했습니다. 다른 곳을 더 둘러보세요.', 7000); s.lv[t.id] = 0; const first = open(s).find(x => x.papers?.length && !x.device); if (first) say(`이 자물쇠에 필요한 단서를 아직 다 찾지 못했습니다. ${where(first)}의 ${eul(first.name)} 살펴보세요.`, 9000); return; } give(t.id, '힌트', t.hints!, 0); return; }
  const l = open(s), fresh = l.filter(t => !t.device && !t.hints && !/^s\d$/.test(t.id)); if (fresh.length) { say(`아직 살펴보지 않은 것이 있습니다. ${fresh.slice(0, 3).map(t => `${where(t)}의 ${t.name}`).join(', ')}.`, 9000); return; }
  const t = l.find(t => t.hints && known(t)); if (t) give('@' + t.id, t.name, [`${where(t)}에 있습니다. 푸는 데 필요한 단서는 모두 찾았습니다.`, ...t.hints!], 1); else if (j) give(`j${j.era}`, '대합실의 큰 시계', j.hints, 0); else say(l.length ? `${where(l[0])}의 ${eul(l[0].name)} 살펴보세요.` : '대합실 셔터로 가 보세요.', 8000);
};
$('again').onclick = () => { params.delete('night'); location.search = params.toString(); };
async function begin() {
  startAudio(); $('intro').hidden = true; $('hud').hidden = false; playing = true; w.enter(s.zone, s.era, s.done); mood(); jumpAt = [s.era ? JUMP[s.era - 1].ans : 4]; setFocus(null); cut(); if (saved) { say(`저장된 곳에서 이어서 합니다. ${ZONE[s.zone]}.`); if (s.done.includes('pclock')) void cuts.end(); /* 다 풀고 결말 전에 닫은 저장 */ return; }
  $('fade').classList.add('on'); $('fade').style.transition = 'none'; await play(async () => { film(V(1.6, 1.7, 1.9), V(-.5, 1.1, -2.6), 56, 9); cut(); sfx.train(); await wait(1500); await tell('0시 10분. 막차가 떠났다.', '스무 해 넘게 떠나 있던 동네로 돌아왔다. 이 역은 내일 문을 닫는다.', '윤 역장이 마지막 밤의 근무를 부탁했다. 왜 하필 나였을까.'); $('fade').style.transition = ''; $('fade').classList.remove('on'); film(V(.3, 1.6, .7), V(-.1, .95, -2.4), 52, .45); await tell('새벽역 유실물 보관소. 어느새 밤이 깊었다.', '첫차까지 남은 시간은 75분. 책상 위의 지시서부터 읽자.'); }); save();
}

// ── 매 프레임 ──────────────────────────────────────────
function update(dt: number, ms: number) {
  const t = ms / 1000; if (playing && !over) { s.seconds += dt; const left = Math.floor(75 * 60 - s.seconds); if (left !== sec) { sec = left; const a = Math.abs(left); $('time').textContent = left >= 0 ? `첫차까지 ${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}` : `첫차 지연 +${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`; if (left % 20 === 0) save(); } }
  for (const o of [...live]) { o.t += dt; const k = Math.min(1, o.t / o.d); o.f(k, dt); if (k >= 1) { live.splice(live.indexOf(o), 1); o.r(); } } if (live.length) stir = Math.max(stir, .2);
  if (!playing && !calm) head.yaw = .5 * Math.sin(t * .12); pose(); const c = 1 - Math.exp(-(shot ? shot.k : focus ? 5 : 8) * dt); camera.position.lerp(to.p, c); camera.quaternion.slerp(to.q, c); camera.fov += (to.fov - camera.fov) * c; camera.updateProjectionMatrix();
  for (const [id, v] of w.views) { if (id === 'jump') { if (s.zone === 1) v.tick(jumpAt, dt); continue; } const q = thing(id); if (here(s, q) || q.zone !== s.zone) v.tick(s.done.includes(id) ? q.device!.k === 'clock' ? [(q.device as { ans: number }).ans] : (q.device as { ans: number[] }).ans : state(s, q), dt); }
  const L = w.mood, fl = calm ? 1 : 1 + Math.sin(t * 13) * .03 + Math.sin(t * 31) * .02, near = focus ? .8 : 1; w.sun.intensity = L.sun[1] * dimmed * near; w.a.intensity = L.a[1] * fl * dimmed * near; w.b.intensity = L.b[1] * dimmed * near; w.hemi.intensity = L.hemi[2] * (.25 + .75 * dimmed) * (focus && L.torch ? 2.4 : 1); scene.environmentIntensity = L.env * dimmed; w.torch.intensity += ((focus ? 0 : L.torch) - w.torch.intensity) * (1 - Math.exp(-6 * dt)); if (L.torch) { w.torch.position.copy(camera.position); w.torch.position.y -= .15; camera.getWorldDirection(v1); w.torch.target.position.copy(camera.position).addScaledVector(v1, 4); }
  if (s.zone === 0) w.shutter.scale.y = s.done.includes('shutter') && !scenePlaying ? .03 : scenePlaying ? w.shutter.scale.y : 1; if (s.zone === 2 && s.done.includes('sign') && !live.length) for (const m of w.signLamp) m.emissiveIntensity = 3;
  if (s.zone === 1 && !calm) w.weather(dt, t); stir -= dt; renderer.shadowMap.needsUpdate = stir > 0;
}
let last = performance.now(); renderer.setAnimationLoop(ms => { const raw = ms - last; last = ms; update(THREE.MathUtils.clamp(raw / 1000, 0, .05), ms); composer.render(); pace(raw); });
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); addEventListener('pagehide', save);
w.enter(s.zone, s.era, s.done); cut(); $('loading').hidden = true; $('start').hidden = false; $('start').textContent = saved ? '이어서 하기' : '근무 시작'; $('start').onclick = () => void begin(); $('fresh').hidden = !saved; $('fresh').onclick = () => { store.clear(); location.reload(); };
if (import.meta.env.DEV) Object.assign(window, { __night: { THREE, w, camera, head, renderer, thing, at, open, known, has, state, nextJump, JUMP, NOTES, cuts, get s() { return s; }, set s(v: Play) { s = v; w.enter(s.zone, s.era, s.done); hud(); cut(); }, get focus() { return focus; }, setFocus, get busy() { return scenePlaying || acting; }, get skip() { return skip; }, get jump() { return jumpAt; }, set shot(v: typeof shot) { shot = v; }, travel, get quality() { return quality(); } } });
export type { Spot };
