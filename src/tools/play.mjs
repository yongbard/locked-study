// 실제 마우스 입력으로 처음부터 탈출까지 해 본다. 실행: node src/tools/play.mjs {가로} {세로} (개발 서버 5173)
import puppeteer from 'puppeteer-core';
import assert from 'node:assert';
const [W, H] = [Number(process.argv[2] ?? 1280), Number(process.argv[3] ?? 720)], out = 'data/shots';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const p = await b.newPage(), errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.setViewport({ width: W, height: H });
await p.goto('http://localhost:5173/?room=1&q=1'); await p.waitForSelector('#start:not([hidden])', { timeout: 40000 });
await p.screenshot({ path: `${out}/intro_${W}.png` });
const wait = ms => new Promise(r => setTimeout(r, ms));
const st = () => p.evaluate(() => JSON.parse(JSON.stringify(window.__game.s)));
// 물체의 로컬 좌표 → 화면 좌표
const at = (path, x = 0, y = 0, z = 0) => p.evaluate((path, x, y, z) => {
  const g = window.__game, o = path.split('.').reduce((a, k) => a[k], g.w), v = o.localToWorld(new g.THREE.Vector3(x, y, z)).project(g.camera);
  return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight];
}, path, x, y, z);
const click = async (...a) => { const [x, y] = await at(...a); assert(x > 0 && x < W && y > 0 && y < H, `${a[0]} 가 화면 밖 ${x},${y}`); await p.mouse.click(x, y); };
const look = async (...a) => { await p.evaluate(a => window.__game.look(...a), a); await wait(1300); };
/** 중심을 두고 시계 방향으로 deg 만큼 원을 그리며 끈다 */
const spin = async (path, r, from, deg, z = .04) => {
  const pos = d => at(path, Math.sin(d * Math.PI / 180) * r, Math.cos(d * Math.PI / 180) * r, z);
  const n = Math.max(3, Math.ceil(Math.abs(deg) / 12));
  const pts = []; for (let i = 0; i <= n; i++) pts.push(await pos(from + deg * i / n));
  await p.mouse.move(...pts[0]); await p.mouse.down(); for (const q of pts.slice(1)) await p.mouse.move(...q); await p.mouse.up(); await wait(350);
};
await p.click('#start'); await wait(900);
await p.screenshot({ path: `${out}/begin_${W}.png` });
const view = () => p.evaluate(() => { const g = window.__game.goal; return [g.yaw, g.pitch]; });
const back = async () => { await p.click('#back'); await wait(1200); };
await look(Math.PI / 2, .1, 7);
{ const before = await st(), v = await view(); await spin('ringBase', .475, 20, 90); assert.deepEqual((await st()).rings, before.rings, '둘러보기에서 고리가 돌았다'); assert.notDeepEqual(await view(), v, '둘러보기에서 시점이 안 돌았다'); }
await look(Math.PI / 2, .1, 7); await click('ringBase', .2, .2, .06); await wait(1300); assert.equal(await p.evaluate(() => window.__game.focus), 'right');
const fixed = await view();
{ await p.mouse.move(W * .5, H * .93); await p.mouse.down(); await p.mouse.move(W * .8, H * .8, { steps: 5 }); await p.mouse.up(); await spin('ringBase', .7, 0, 60); await spin('ringBase', .7, 0, -60); assert.deepEqual(await view(), fixed, '가까이 보기에서 시점이 움직였다'); }
await p.screenshot({ path: `${out}/rings_${W}.png` });
for (const [i, r] of [[2, .475], [1, .345], [0, .215]]) { const n = (await st()).rings[i]; await spin('ringBase', r, 20, n > 6 ? (12 - n) * 30 : -n * 30); }
assert.equal((await st()).stage, 1, '고리'); await wait(2300);  await p.screenshot({ path: `${out}/drawer_${W}.png` });
console.log('fps', await p.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(), f = () => { n++; performance.now() - t < 1500 ? requestAnimationFrame(f) : r(Math.round(n / 1.5)); }; f(); })));
await click('winder'); assert((await st()).hasWinder, '태엽 열쇠 집기');
await p.screenshot({ path: `${out}/taken_${W}.png` });
await back(); await look(0, .25, 7.3); await click('faces.front', -.5, .1, .05); await wait(1300);
await back(); await look(Math.PI, .08, 7); await click('clock.g', .2, .2, .05); assert((await st()).wound, '태엽 꽂기'); await wait(1300);
await spin('clock.g', .42, 0, 120); await spin('clock.g', .2, 10, 210);
assert.equal((await st()).stage, 2, '시계 ' + JSON.stringify(await st())); await wait(3000);
await p.screenshot({ path: `${out}/wheels_${W}.png` });
await back(); await look(W > H ? -.8 : -2.36, .35, 7.3); await click('lamp', 0, .7, 0); await wait(900); await p.screenshot({ path: `${out}/dark_${W}.png` });
await look(-Math.PI / 2, .1, 7); await click('bay', 0, 0, .3); await wait(1300); assert.equal(await p.evaluate(() => window.__game.focus), 'left', '틈을 눌러도 다가가야 한다');
for (const [i, n] of [[0, 1], [1, 3], [2, 5], [3, 2]]) for (let k = 0; k < n; k++) { await click(`wheels.${i}`, 0, 0, 0); await wait(260); }
assert.equal((await st()).stage, 3, '기호'); await wait(3800);
await p.screenshot({ path: `${out}/parts_${W}.png` });
// 조각: 빈 곳을 끌어서 자리를 찾는다
for (let i = 0; i < 40 && (await st()).stage === 3; i++) {
  const [dy, dp] = await p.evaluate(() => { const g = window.__game.goal; return [Math.atan2(Math.sin(g.yaw - 2.4), Math.cos(g.yaw - 2.4)), .3 - g.pitch]; });
  const k = 4.2 / Math.min(W, H * .9), mx = Math.max(-150, Math.min(150, dy / k)), my = Math.max(-100, Math.min(100, dp / k / .8));
  if (Math.hypot(mx, my) > 6) { await p.mouse.move(W / 2, H * .5); await p.mouse.down(); await p.mouse.move(W / 2 + mx, H * .5 + my, { steps: 4 }); await p.mouse.up(); }
  await wait(450);
}
assert.equal((await st()).stage, 4, '조각'); await wait(1800); await p.screenshot({ path: `${out}/key_${W}.png` });
await click('key', 0, 0, 0); await wait(2600); await p.screenshot({ path: `${out}/insert_${W}.png` });
await wait(2600); await p.screenshot({ path: `${out}/open_${W}.png` });
await p.waitForSelector('#end:not([hidden])', { timeout: 15000 }); await wait(1300); await p.screenshot({ path: `${out}/end_${W}.png` });
assert.equal((await st()).stage, 5); assert.deepEqual(errs, []);
console.log(`${W}x${H} 끝까지 통과`, await p.$eval('#result', e => e.textContent));
await b.close();
process.exit(0);
