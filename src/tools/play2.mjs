// 2 ~ 4번째 방을 실제 마우스 입력으로 끝까지 푼다. 실행: node src/tools/play2.mjs {방} {가로} {세로} {주소} (기본은 개발 서버 5173)
import puppeteer from 'puppeteer-core';
import assert from 'node:assert';
import { ROOMS, nextMove, solve } from '../rules.ts';
const [room, W, H, base] = [Number(process.argv[2] ?? 2), Number(process.argv[3] ?? 1280), Number(process.argv[4] ?? 720), process.argv[5] ?? 'http://localhost:5173/'], out = 'data/shots', key = `locked-study-r${room}`;
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
const wait = ms => new Promise(r => setTimeout(r, ms));
await p.setViewport({ width: W, height: H }); await p.goto(`${base}?q=1&room=${room}`); await p.waitForSelector('#start:not([hidden])', { timeout: 60000 }); await p.click('#start'); await wait(700);
const st = () => p.evaluate(k => JSON.parse(localStorage.getItem(k)), key), grid = (n, s) => i => [(i % n - (n - 1) / 2) * s, ((n - 1) / 2 - Math.floor(i / n)) * s];
const at = (f, x, y, z = .05) => p.evaluate((f, x, y, z) => { const g = window.__game, v = g.w.panels[f].g.localToWorld(new g.THREE.Vector3(x, y, z)).project(g.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, f, x, y, z);
const click = async (f, x, y, z) => { const q = await at(f, x, y, z); assert(q[0] > 0 && q[0] < W && q[1] > 0 && q[1] < H, '화면 밖 ' + q); await p.mouse.click(...q); await wait(60); };
const swipe = async (f, x, y, d) => { const a = await at(f, x, y), c = await at(f, x + [0, .3, 0, -.3][d], y + [.3, 0, -.3, 0][d]); await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(...c, { steps: 4 }); await p.mouse.up(); await wait(60); };
const two = xs => async (f, a) => { await click(f, xs[Math.floor(a / 3)], -.3); await click(f, xs[a % 3], -.3); };
const D = id => ROOMS[room].find(r => r.id === id).d;
const DO = {
  lights: (f, a) => click(f, ...grid(3, .37)(a)), slide: (f, a) => click(f, ...grid(3, .375)(a)), laser: (f, a) => click(f, ...grid(5, .222)(D('laser').mirrors[a])), pipes: (f, a) => click(f, ...grid(4, .278)(a)),
  digits: (f, a) => (a & 1 ? swipe(f, [-.4, 0, .4][a >> 1], -.2, 0) : click(f, [-.4, 0, .4][a >> 1], -.12)), stroke: (f, a) => click(f, ...D('stroke').stars[a]), bells: (f, a) => click(f, (a - 2) * .255, .2),
  scale: async (f, a) => { await wait(900); const q = await p.evaluate((f, a) => { const g = window.__game, o = g.w.panels[f].g.children.filter(c => c.children.length === 3 && c.children[0].geometry.parameters.height === .1)[a], v = o.getWorldPosition(new g.THREE.Vector3()); v.y += .05; v.project(g.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, f, a); await p.mouse.click(...q); await wait(60); },
  levers: (f, a) => click(f, (a - 2.5) * .21, -.34), jugs: two([-.42, .04, .42]), hanoi: two([-.43, 0, .43]), ice: (f, a) => swipe(f, 0, 0, a),
};
const faces = ['front', 'right', 'back', 'left'];
for (let f = 0; f < 4; f++) {
  const r = ROOMS[room][f]; let q = r.start;
  await p.evaluate((n, y) => window.__game.look(y, .28), faces[f], [0, Math.PI / 2, Math.PI, -Math.PI / 2][f]); await wait(1200); await click(f, .3, -.765); await wait(1300); // 상자의 면을 직접 눌러 다가간다
  assert.equal(await p.evaluate(() => window.__game.focus), faces[f]); await p.screenshot({ path: `${out}/r${room}_${f}_${W}.png` });
  if (f === 0) for (let k = 1; k < 4; k++) { await p.click('#hint'); await wait(50); if (k === 3) assert.match(await p.$eval('#say', e => e.textContent), /^다음 수: /); }
  if (r.id === 'stroke') { await click(f, ...D('stroke').stars[0]); await click(f, ...D('stroke').stars[1]); await click(f, ...D('stroke').stars[1]); assert.deepEqual((await st()).p[f], [0], '마지막 별을 다시 누르면 물러난다'); await p.click('#redo'); }
  else if (r.id !== 'bells') { const a = r.moves(q)[0]; await DO[r.id](f, a); assert.deepEqual((await st()).p[f], r.act(q, a), r.id); await p.click('#redo'); assert.deepEqual((await st()).p[f], r.start, '다시 놓기'); }
  if (r.id === 'bells') { await click(f, 0, -.34); await wait(600); }
  const way = r.next ? null : solve(r, q); let n = 0;
  while (!r.ok(q)) { const a = way ? way[n] : nextMove(r, q); await DO[r.id](f, a); q = r.act(q, a); n++; const s = await st(); assert.deepEqual(s.p[f], q, `${r.id} ${n}번째 수`); if (way && n === Math.ceil(way.length / 2)) await p.screenshot({ path: `${out}/r${room}_${f}_${W}m.png` }); }
  assert((await st()).solved[f], r.id); await wait(500); await p.screenshot({ path: `${out}/r${room}_${f}_${W}s.png` }); console.log(room, r.id, n + '수');
}
await wait(6500); await p.screenshot({ path: `${out}/r${room}_key_${W}.png` });
{ const q = await p.evaluate(() => { const g = window.__game, v = g.w.key.getWorldPosition(new g.THREE.Vector3()).project(g.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }); await p.mouse.click(...q); }
await p.waitForSelector('#end:not([hidden])', { timeout: 15000 }); await wait(1800); await p.screenshot({ path: `${out}/r${room}_end_${W}.png` });
assert.deepEqual(errs, []); console.log(`${room}번째 방 ${W}x${H} 끝까지 통과:`, await p.$eval('#result', e => e.textContent));
if (room < 4) { await p.click('#again'); await p.waitForSelector('#start:not([hidden])', { timeout: 60000 }); await wait(300); assert(p.url().includes(`room=${room + 1}`)); assert.match(await p.$eval('#rooms', e => e.textContent), /탈출 성공/); }
await b.close(); process.exit(0);
