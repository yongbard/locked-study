// 큰 맵을 둘러보며 찍어 한 장으로 모은다. 실행: node src/tools/shot3.mjs {맵} {가로} {세로} (개발 서버 5173)
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
const [map, W, H] = [process.argv[2] ?? '1', Number(process.argv[3] ?? 960), Number(process.argv[4] ?? 600)];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 500)));
await p.setViewport({ width: W, height: H }); await p.goto(`http://localhost:5173/?q=0&map=${map}`); await p.waitForSelector('#start:not([hidden])', { timeout: 60000 }); const wait = ms => new Promise(r => setTimeout(r, ms)); await wait(400);
const im = [await p.screenshot()], shot = async (ms = 1400) => { await wait(ms); im.push(await p.screenshot()); }; await p.click('#start');
const n = await p.evaluate(() => ({ z: window.__game.m.zones.length, st: window.__game.m.stations.map(s => s.zone) }));
const turn = async (yaw, pitch = -.1) => { await p.evaluate((a, b) => { const g = window.__game; g.head.yaw = a; g.head.pitch = b; }, yaw, pitch); await shot(900); };
if (process.argv[5] === 'near') { await p.evaluate(() => { const g = window.__game; g.s.solved = g.s.solved.map(() => true); }); for (let i = 0; i < n.st.length; i++) { await p.evaluate((i, z) => { const g = window.__game; if (g.s.zone !== z) { g.s.zone = z; g.w.enter(z); } g.setFocus({ k: 'station', i }); }, i, n.st[i]); await shot(1100); } }
else for (let z = 0; z < n.z; z++) { if (z) { await p.evaluate(z => { const g = window.__game; g.s.zone = z; g.w.enter(z); }, z); } for (const a of n.z > 2 ? [0, 1.57, 3.14, 4.71] : [0, 1.05, 2.1, 3.14, 4.19, 5.24]) await turn(a); if (z === 0) { await turn(0, .5); console.log('그리기', await p.evaluate(() => { const g = window.__game; g.renderer.info.autoReset = false; g.renderer.info.reset(); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r([g.renderer.info.render.calls, g.renderer.info.render.triangles])))); })); } }
const c = W > H ? 3 : 7; await sharp({ create: { width: W * c, height: H * Math.ceil(im.length / c), channels: 3, background: '#000' } }).composite(im.map((input, i) => ({ input, left: i % c * W, top: Math.floor(i / c) * H }))).jpeg({ quality: 86 }).toBuffer().then(q => sharp(q).resize({ width: Math.min(2400, W * c) }).toFile(`data/shots/map${map}_${W}${process.argv[5] ?? ''}.jpg`));
await b.close();
