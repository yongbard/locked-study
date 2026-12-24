// 2 ~ 4번째 방의 네 면을 찍어 한 장으로 모은다. 실행: node src/tools/shot2.mjs {방} {가로} {세로} (개발 서버 5173)
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
const [room, W, H] = [process.argv[2] ?? '2', Number(process.argv[3] ?? 960), Number(process.argv[4] ?? 640)];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 400)));
await p.setViewport({ width: W, height: H }); await p.goto(`http://localhost:5173/?q=0&room=${room}`); await p.waitForSelector('#start:not([hidden])', { timeout: 40000 }); const wait = ms => new Promise(r => setTimeout(r, ms));
const im = [await p.screenshot()]; await p.click('#start'); await wait(1500); im.push(await p.screenshot());
for (const f of ['front', 'right', 'back', 'left']) { await p.evaluate(f => window.__game.closeUp(f), f); await wait(1500); im.push(await p.screenshot()); }
const n = W > H ? 2 : 6; await sharp({ create: { width: W * n, height: H * Math.ceil(6 / n), channels: 3, background: '#000' } }).composite(im.map((input, i) => ({ input, left: i % n * W, top: Math.floor(i / n) * H }))).jpeg({ quality: 88 }).toFile(`data/shots/room${room}_${W}.jpg`);
await b.close();
