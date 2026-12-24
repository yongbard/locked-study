// 화면 캡처. 실행: node src/tools/shot.mjs {폴더} (개발 서버가 5173 에 떠 있어야 한다)
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const out = process.argv[2] ?? 'data/shots', only = process.argv[3]?.split(',');
fs.mkdirSync(out, { recursive: true });
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const p = await b.newPage();
p.on('console', m => { if (['error', 'warn'].includes(m.type())) console.log(m.type(), m.text().slice(0, 300)); });
p.on('pageerror', e => console.log('ERR', e.message));
const P = Math.PI;
// 이름, 가로, 세로, 단계, [yaw, pitch, dist], 어둠, 추가 상태
let first = true;
const shots = [
  ['front', 1280, 720, 0, [.35, .22, 5.2]], ['right', 1280, 720, 0, [P / 2, .1, 4]], ['drawer', 1280, 720, 1, [P / 2 - .3, .5, 3.8]],
  ['back', 1280, 720, 1, [P, .08, 4], 0, { hasWinder: true, wound: true, hour: 7, minute: 20 }], ['left', 1280, 720, 2, [-P / 2, .1, 4], 0, { wheels: [1, 3, 5, 2] }],
  ['dark', 1280, 720, 2, [.9, .5, 5], 1], ['open', 1280, 720, 3, [.4, .45, 6]], ['near', 1280, 720, 3, [2.25, .25, 6]], ['key', 1280, 720, 4, [2.4, .3, 5.5]],
  ['phone', 390, 844, 0, [.45, .28, 7.3]], ['lampview', 1280, 720, 0, [-.8, .4, 7]],
];
for (const [name, W, H, stage, v, dark, extra] of shots) {
  if (only && !only.includes(name)) continue;
  await p.setViewport({ width: W, height: H, deviceScaleFactor: W < 500 ? 2 : 1 });
  if (first) { // 페이지는 한 번만 열고 상태만 바꾼다
    first = false;
    await p.goto('http://localhost:5173/?room=1&q=0', { waitUntil: 'load' });
    await p.waitForSelector('#start:not([hidden])', { timeout: 40000 });
  }
  await p.evaluate((stage, v, dark, extra) => {
    const g = window.__game;
    g.begin({ stage, rings: stage ? [0, 0, 0] : [2, 8, 3], hasWinder: stage > 1, wound: stage > 1, hour: 0, minute: 0, wheels: [0, 0, 0, 0], hints: 0, hintLevel: 0, seconds: 0, ...extra });
    g.look(...v); g.setDark(!!dark);
  }, stage, v, dark, extra);
  await new Promise(r => setTimeout(r, 2300));
  await p.screenshot({ path: `${out}/${name}.png` });
}
// 한 장으로 모으기
const names = shots.map(s => s[0]).filter(n => n !== 'phone' && (!only || only.includes(n))), { default: sharp } = await import('sharp');
await sharp({ create: { width: 1800, height: Math.ceil(names.length / 2) * 506, channels: 3, background: '#000' } })
  .composite(await Promise.all(names.map(async (n, i) => ({ input: await sharp(`${out}/${n}.png`).resize(900).toBuffer(), left: (i % 2) * 900, top: (i >> 1) * 506 })))).jpeg().toFile(`${out}/sheet.jpg`);
await b.close();
