// 큰 맵을 실제 마우스 입력으로 끝까지 푼다. 실행: node src/tools/play3.mjs {맵 1~5} {가로} {세로} (개발 서버 5173)
import puppeteer from 'puppeteer-core';
import assert from 'node:assert';
const [map, W, H] = [Number(process.argv[2] ?? 1), Number(process.argv[3] ?? 1280), Number(process.argv[4] ?? 720)], key = `locked-study-map${map}`, out = `data/shots/p${map}_${W}`;
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); const wait = ms => new Promise(r => setTimeout(r, ms));
const died = setTimeout(() => { console.log(`맵 ${map}: 170초 안에 못 끝냄`); process.exit(1); }, 170000);
await p.setViewport({ width: W, height: H }); await p.goto(`http://localhost:5173/?q=2&map=${map}`); await p.waitForSelector('#start:not([hidden])', { timeout: 60000 }); await wait(300); await p.screenshot({ path: `${out}_0.png` }); await p.click('#start'); await wait(600);
const info = await p.evaluate(() => { const g = window.__game; return { st: g.m.stations, gates: g.m.gates, last: g.m.last, clues: g.m.clues }; });
const S = () => p.evaluate(() => { const g = window.__game; return { zone: g.s.zone, solved: g.s.solved, focus: g.focus }; }), text = () => p.$eval('#say', e => e.textContent);
/** 세계 좌표나 장치 위의 자리를 화면 좌표로 */
const px = (i, x, y, z) => p.evaluate((i, x, y, z) => { const g = window.__game, v = g.w.stations[i].g.localToWorld(new g.THREE.Vector3(x, y, z)).project(g.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, v.z]; }, i, x, y, z);
const click = async q => { assert(q[0] > 0 && q[0] < W && q[1] > 0 && q[1] < H, `화면 밖 ${q}`); assert.equal(await p.evaluate((x, y) => document.elementFromPoint(x, y)?.id, q[0], q[1]), 'view', `버튼에 가림 ${q}`); await p.mouse.click(q[0], q[1]); await wait(35); };
const grid = (n, s) => i => [(i % n - (n - 1) / 2) * s, ((n - 1) / 2 - Math.floor(i / n)) * s];
const swipe = async (i, x, y, d) => { const a = await px(i, x, y, .05), c = await px(i, x + [0, .3, 0, -.3][d], y + [.3, 0, -.3, 0][d], .05); await p.mouse.move(a[0], a[1]); await p.mouse.down(); await p.mouse.move(c[0], c[1], { steps: 3 }); await p.mouse.up(); await wait(35); };
const two = xs => async (i, a) => { await click(await px(i, xs[Math.floor(a / 3)], -.3, .15)); await click(await px(i, xs[a % 3], -.3, .15)); }, mid = (n, g, k) => (k - (n - 1) / 2) * g;
const wheel = (n, gap, y) => async (i, a) => (a & 1 ? swipe(i, mid(n, gap, a >> 1), y - .1, 0) : click(await px(i, mid(n, gap, a >> 1), y, .05)));
const act = async (i, r, a, q) => { const d = r.d, at = async (x, y, z = .05) => click(await px(i, x, y, z)); switch (r.id) {
  case 'lights': return at(...grid(d.n, 1.11 / d.n)(a)); case 'slide': return at(...grid(3, .375)(a)); case 'laser': return at(...grid(5, .222)(d.mirrors[a])); case 'pipes': return at(...grid(d.n, 1.112 / d.n)(a)); case 'sudoku': return at(...grid(d.n, 1.1 / d.n)(a));
  case 'stroke': return at(...d.stars[a]); case 'bells': return at(mid(d.bells, 1.275 / d.bells, a), .2); case 'levers': return at(mid(r.start.length, .21, a), -.34); case 'jugs': return two([-.42, .04, .42])(i, a); case 'hanoi': return two([-.43, 0, .43])(i, a); case 'ice': return swipe(i, 0, 0, a);
  case 'scale': { await wait(700); const s = await p.evaluate((i, a) => { const g = window.__game, o = g.w.stations[i].g.children.filter(c => c.children.length === 3 && c.children[0].geometry.parameters.height === .1)[a], v = o.localToWorld(new g.THREE.Vector3(0, .05, 0)).project(g.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, i, a); return click(s); }
  case 'code': return wheel(d.code.length, Math.min(.34, 1.2 / d.code.length), -.06)(i, a); case 'sums': return wheel(d.icons.length, .31, -.34)(i, a); case 'mind': return a === d.code.length ? at(.47, -.38) : at(mid(d.code.length, .225, a) - .17, -.38); case 'scope': return a === 4 ? at(.56, -.45) : swipe(i, 0, .04, (a + 2) % 4);
  case 'rings': { const n = d.links.length, k = a >> 1, R = .14 + (k + .5) * .42 / n, t0 = .6, t1 = t0 + (a & 1 ? -.42 : .42), A = await px(i, Math.sin(t0) * R, Math.cos(t0) * R, .05), B = await px(i, Math.sin(t1) * R, Math.cos(t1) * R, .05); await p.mouse.move(A[0], A[1]); await p.mouse.down(); await p.mouse.move(B[0], B[1], { steps: 5 }); await p.mouse.up(); await wait(35); return; }
} };
/** 그 물건이 화면 가운데쯤 오게 실제로 끌어서 돌린 다음 누른다 */
async function tapAt(v) {
  for (let k = 0; k < 14; k++) { const q = await p.evaluate(v => { const g = window.__game, c = new g.THREE.Vector3(...v).applyMatrix4(g.camera.matrixWorldInverse), a = Math.atan2(c.x, -c.z), n = new g.THREE.Vector3(...v).project(g.camera); return { a, x: (n.x + 1) / 2 * innerWidth, y: (1 - n.y) / 2 * innerHeight }; }, v); if (Math.abs(q.a) < .22 && q.x > 20 && q.x < W - 20 && q.y > H * .15 && q.y < H * .82) { await click([q.x, q.y]); return; }
    const u = Math.min(W, H * .9) / 1.5, dx = Math.max(-W * .8, Math.min(W * .8, -q.a * u)), dy = Math.abs(q.a) < .5 ? Math.max(-120, Math.min(120, (H * .5 - q.y) * .5)) : 0, x0 = dx > 0 ? W * .08 : W * .92; await p.mouse.move(x0, H * .4); await p.mouse.down(); await p.mouse.move(x0 + dx, H * .4 + dy, { steps: 4 }); await p.mouse.up(); await wait(650); }
  assert.fail('돌아봐도 못 찾음 ' + v);
}
const has = (s, ids = []) => ids.every(id => s.solved[info.st.findIndex(x => x.id === id)]), log = []; let first = true, darkOk = false;
for (let k = 0; k < 40; k++) {
  const s = await S(); if (s.solved.every(Boolean)) break;
  // 갈 수 있는 구역 가운데 풀 것이 있는 곳
  const reach = new Map([[s.zone, []]]); for (const [z, path] of reach) for (const g of info.gates) if (g.zone === z && has(s, g.needs) && !reach.has(g.to)) reach.set(g.to, [...path, g]);
  const free = info.st.map((x, i) => ({ x, i })).filter(({ x, i }) => !s.solved[i] && has(s, x.needs) && reach.has(x.zone) && (x.id !== info.last || s.solved.filter(v => !v).length === 1)); assert(free.length, '막힘'); const { x, i } = free.find(o => o.x.zone === s.zone) ?? free[0];
  for (const g of reach.get(x.zone)) { await p.waitForFunction(() => !window.__game.focus, { timeout: 5000 }); await tapAt([g.at[0], -.8, g.at[2]]); await wait(1100); assert.equal((await S()).zone, g.to, '방 옮기기'); }
  if (first && info.st.some(o => o.needs && o.zone === s.zone && !has(s, o.needs))) { const o = info.st.find(o => o.needs && o.zone === s.zone && !has(s, o.needs)); await tapAt(o.at); assert.equal(await text(), o.lack); assert.equal((await S()).focus, null, '잠긴 장치는 다가가지 않는다'); }
  if (!darkOk && info.clues.some(c => c.show === 'dark') && x.kind === 'code') { const l = await p.evaluate(() => { const g = window.__game, l = g.w.lamps.find(l => l.zone === g.s.zone); return l ? l.ember.getWorldPosition(new g.THREE.Vector3()).toArray() : null; }); if (l) { await tapAt(l); await wait(900); await p.screenshot({ path: `${out}_dark.png` }); assert(await p.$('#light:not([hidden])'), '불 켜기 버튼'); await p.click('#light'); await wait(500); assert(!(await p.$('#light:not([hidden])'))); darkOk = true; } }
  if (x.box !== undefined) { const f = (await S()).focus; if (!f || f.k !== 'box' || f.i !== x.box) { if (f) { await p.click('#back'); await wait(500); } await tapAt([x.at[0], 1, x.at[2]]); await wait(900); }
    for (let n = 0; n < 5; n++) { const yaw = await p.evaluate(b => window.__game.w.boxes[b].g.rotation.y, x.box), a = Math.atan2(Math.sin(-x.yaw - yaw), Math.cos(-x.yaw - yaw)); if (Math.abs(a) < .3) break; const dx = Math.max(-W * .8, Math.min(W * .8, a / 4 * Math.min(W, H * .9))); await p.mouse.move(W / 2 - dx / 2, H * .5); await p.mouse.down(); await p.mouse.move(W / 2 + dx / 2, H * .5, { steps: 4 }); await p.mouse.up(); await wait(600); } await click(await px(i, .3, -.75, .02)); }
  else { await p.waitForFunction(() => !window.__game.focus, { timeout: 5000 }).catch(async () => { await p.click('#back'); await wait(500); }); await tapAt(x.at); }
  await wait(1000); assert.deepEqual((await S()).focus, { k: 'station', i }, x.id + ' 다가가기');
  if (first) { for (let q = 1; q < 4; q++) { await p.click('#hint'); await wait(40); if (q === 3) assert.match(await text(), /^다음 수: /); } first = false; }
  if (x.kind === 'mind') { await act(i, { id: 'mind', d: { code: [0, 0, 0, 0].slice(0, await p.evaluate(i => window.__game.rules[i].d.code.length, i)) } }, await p.evaluate(i => window.__game.rules[i].d.code.length, i)); }
  const way = await p.evaluate(async i => { const { nextMove, solve } = await import('/rules.ts'), g = window.__game, r = g.rules[i]; let q = g.s.p[i]; const s = r.next ? null : solve(r, q), o = []; while (!r.ok(q)) { const a = s ? s[o.length] : nextMove(r, q); o.push(a); q = r.act(q, a); } return { o, id: r.id, d: r.d, start: r.start }; }, i);
  let n = 0; for (const a of way.o) { if (n === Math.ceil(way.o.length / 2)) await p.screenshot({ path: `${out}_${x.id}.png` }); const was = await p.evaluate(i => { const g = window.__game, r = g.rules[i]; return JSON.stringify(g.s.p[i]); }, i); await act(i, way, a); n++; const [now, want] = await p.evaluate((i, was, a) => { const g = window.__game; return [JSON.stringify(g.s.p[i]), JSON.stringify(g.rules[i].act(JSON.parse(was), a))]; }, i, was, a); assert.equal(now, want, `${x.id}(${x.kind}) ${n}번째 수 ${a}`); }
  assert((await S()).solved[i], x.id); log.push(`${x.id} ${n}수`);
  if (log.length === 2) { const sv = await p.evaluate(k => localStorage.getItem(k), key); assert(JSON.parse(sv).solved.filter(Boolean).length === 2, '저장'); }
  if (x.id !== info.last) await wait(2500);
}
await p.waitForSelector('#end:not([hidden])', { timeout: 12000 }); await wait(1500); await p.screenshot({ path: `${out}_end.png` }); assert.equal(await p.evaluate(k => localStorage.getItem(k), key), null); assert.deepEqual(errs, []);
console.log(`맵 ${map} ${W}x${H} 끝까지 통과: ${log.join(', ')}`); clearTimeout(died); await b.close(); process.exit(0);
