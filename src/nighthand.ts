// 「새벽역」에서 손으로 만지는 화면 둘: 표를 숫자판 위에 겹치기, 카세트테이프를 넣고 감개 돌리기.
import { NOTES, TAPE } from './night';
import { PAPERS, ticket } from './papers';
import { sfx } from './sound';

const el = <K extends keyof HTMLElementTagNameMap>(k: K, text = '') => { const e = document.createElement(k); e.textContent = text; return e; };
const root = el('section'), title = el('h2'), stage = el('div'), note = el('p'), row = el('nav'), shut = el('button', '닫기');
root.id = 'hand'; root.hidden = true; stage.id = 'handstage'; note.setAttribute('role', 'status'); shut.id = 'handshut'; shut.className = 'main'; shut.onclick = () => { root.hidden = true; }; root.append(title, stage, note, row); document.body.append(root);
function openHand(name: string, text: string, ...buttons: HTMLElement[]) { title.textContent = name; root.setAttribute('aria-label', name); note.textContent = text; stage.replaceChildren(); row.replaceChildren(...buttons, shut); root.hidden = false; }
/** 누르고 끄는 동작 하나. 거의 안 움직였으면 tap */
function drags(e: HTMLElement, on: { down?(x: number, y: number): void; move(dx: number, dy: number, x: number, y: number): void; up?(tap: boolean): void }) {
  let id = -1, x = 0, y = 0, far = 0; const at = (v: PointerEvent) => { const r = stage.getBoundingClientRect(); return [v.clientX - r.x, v.clientY - r.y] as const; };
  e.addEventListener('pointerdown', v => { if (id !== -1) return; id = v.pointerId; e.setPointerCapture(id); far = 0; [x, y] = at(v); on.down?.(x, y); });
  e.addEventListener('pointermove', v => { if (v.pointerId !== id) return; const [a, b] = at(v); far += Math.abs(a - x) + Math.abs(b - y); on.move(a - x, b - y, a, b); x = a; y = b; });
  const end = (v: PointerEvent) => { if (v.pointerId !== id) return; id = -1; on.up?.(far < 8 && v.type === 'pointerup'); }; e.addEventListener('pointerup', end); e.addEventListener('pointercancel', end);
}

/** 가진 표를 숫자판 위에 끌어다 겹친다. have 는 가진 서류 */
export function overlap(have: string[]) {
  const mine = ['ticketA', 'ticketB', 'ticketC'].map((id, k) => ({ id, k })).filter(t => have.includes(t.id)), board = have.includes('fare');
  openHand('표 겹쳐 보기', board ? `표를 끌어서 숫자판 위에 놓으세요. 표를 누르면 거꾸로 돌아갑니다.${mine.length < 3 ? ` 표는 세 장이 필요합니다. 지금은 ${mine.length}장입니다.` : ''}` : '표를 끌어서 겹치세요. 표를 누르면 거꾸로 돌아갑니다. 창구 옆의 숫자판도 필요합니다.');
  const tall = stage.clientWidth < stage.clientHeight, [W, H] = tall ? [1000, 1960] : [2760, 1240], u = Math.min(stage.clientWidth / W, stage.clientHeight / H), X = (stage.clientWidth - W * u) / 2, Y = (stage.clientHeight - H * u) / 2, base = tall ? [50, 170] : [930, 190], home = [base[0], base[1] - 140];
  const sheet = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => { const c = el('canvas'), r = Math.min(2, devicePixelRatio); c.width = w * u * r; c.height = h * u * r; c.style.width = `${w * u}px`; c.style.height = `${h * u}px`; const g = c.getContext('2d')!; g.scale(u * r, u * r); draw(g); stage.append(c); return c; };
  if (board) sheet(PAPERS.fare.w, PAPERS.fare.h, PAPERS.fare.draw).style.transform = `translate(${X + base[0] * u}px, ${Y + base[1] * u}px)`;
  let top = 1; const cards = mine.map(({ k }) => {
    const c = sheet(900, 1160, g => ticket(g, k, false, true)), o = { x: tall ? 20 + k * 30 : [0, 1850, 1790][k], y: tall ? 800 - k * 20 : 40 + k * 15, r: k === 2 ? 180 : 0 }; c.className = 'card'; c.dataset.k = String(k);
    const put = () => { c.style.transform = `translate(${X + o.x * u}px, ${Y + o.y * u}px) rotate(${o.r % 360}deg)`; }; put();
    drags(c, { down: () => { c.style.zIndex = String(++top); }, move: (dx, dy) => { o.x = Math.min(W - 300, Math.max(-600, o.x + dx / u)); o.y = Math.min(H - 300, Math.max(-700, o.y + dy / u)); put(); }, up: tap => { if (tap) { o.r += 180; sfx.slide(); } else if (board && Math.hypot(o.x - home[0], o.y - home[1]) < 400) { // 표가 숫자판보다 길어서, 윗변끼리 맞추면 한 줄 어긋난 번호가 보인다. 숫자판 위에 놓으면 늘 제자리에 붙인다
      [o.x, o.y] = home; sfx.clunk(); } else sfx.tick(); put(); if (board && cards.length === 3 && cards.every(q => q.x === home[0] && q.y === home[1] && q.r % 360 === 0)) note.textContent = '세 장이 모두 뚫린 칸만 남았다. 왼쪽 위부터 읽어 보자.'; } }); return o;
  });
}

/** 워크맨. heard 가 false 면 테이프부터 넣고, 끝까지 감으면 done 을 부른다 */
export function reels(heard: boolean, done: () => void) {
  let pos = heard ? TAPE.length : 0, inside = heard, over = heard, ang = 0, acc = 0, last = 0, dir = 0, x = 210, y = 640, said: string[] = [];
  const turn = (d: number) => { if (!inside || (over && !heard)) return; /* 다 듣고 닫히기를 기다리는 동안 */ if (d !== dir) { dir = d; said = []; } if (d > 0 ? pos >= TAPE.length : pos <= 0) { sfx.tick(); note.textContent = '더 감기지 않는다. 반대쪽으로 돌려 보자.'; return; }
    const n = d > 0 ? TAPE[pos++] : TAPE[--pos]; sfx.bell([523, 587, 659, 784, 880][n]); said.push(NOTES[n]); note.textContent = `${d > 0 ? '앞으로 감기' : '거꾸로 감기'}: ${said.join(', ')}`; draw(); if (pos === TAPE.length && !over) { over = true; setTimeout(() => { if (!root.hidden) { root.hidden = true; done(); } else over = false; }, 1100); } };
  const step = (t: string, d: number) => { const b = el('button', t); b.dataset.d = String(d); b.onclick = () => { ang += d * Math.PI / 3; if (!inside) insert(); else turn(d); draw(); }; return b; };
  openHand('워크맨', heard ? '감개를 손으로 돌리면 그 방향으로 소리가 난다.' : '카세트테이프를 끌어다 워크맨에 넣으세요.', step('거꾸로 감기', -1), step('앞으로 감기', 1));
  const cv = el('canvas'), u = Math.min(stage.clientWidth / 900, stage.clientHeight / 1000), r = Math.min(2, devicePixelRatio); cv.width = 900 * u * r; cv.height = 1000 * u * r; cv.style.cssText = `width:${900 * u}px;height:${1000 * u}px;left:${(stage.clientWidth - 900 * u) / 2}px`; stage.append(cv); const c = cv.getContext('2d')!; c.scale(u * r, u * r); if (heard) y = 170;
  function insert() { inside = true; x = 210; y = 170; sfx.clunk(); note.textContent = '들어갔다. 감개를 잡고 시계 방향으로 빙글 돌려 보자.'; }
  function draw() {
    const box = (a: number, b: number, w: number, h: number, q: number, f: string) => { c.fillStyle = f; c.beginPath(); c.roundRect(a, b, w, h, q); c.fill(); }; c.clearRect(0, 0, 900, 1000); box(90, 60, 720, 520, 40, '#2f4a66'); box(104, 74, 692, 492, 32, '#3d5f82'); box(180, 140, 540, 360, 18, '#10161c'); c.fillStyle = '#d6dee4'; c.font = '700 34px "Gowun Batang", serif'; c.textAlign = 'center'; c.fillText('WALKMAN', 450, 122); for (let i = 0; i < 4; i++) box(250 + i * 104, 516, 88, 34, 8, '#c9d2d8');
    c.save(); c.translate(x, y); box(0, 0, 480, 300, 16, '#26242b'); box(24, 22, 432, 190, 10, '#efe4c4'); c.fillStyle = '#2a2118'; c.font = '400 42px "Nanum Pen Script", cursive'; c.fillText('2001. 2. 별이에게', 240, 66); box(90, 90, 300, 104, 50, '#17151a');
    [140, 340].forEach((q, i) => { const full = i ? pos : TAPE.length - pos; c.fillStyle = '#4a3322'; c.beginPath(); c.arc(q, 142, 30 + full * 3, 0, 7); c.fill(); c.save(); c.translate(q, 142); c.rotate(ang); c.fillStyle = '#f4efe2'; c.beginPath(); c.arc(0, 0, 27, 0, 7); c.fill(); c.fillStyle = '#17151a'; for (let k = 0; k < 6; k++) { c.rotate(Math.PI / 3); c.fillRect(-4, 12, 8, 13); } c.restore(); }); c.restore();
  }
  let near = 0; const wrap = (a: number) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)), angle = (a: number, b: number) => { const px = (a - cv.offsetLeft) / u - x, py = b / u - y; return Math.atan2(py - 142, px - near); };
  drags(cv, { down: (a, b) => { near = (a - cv.offsetLeft) / u - x < 240 ? 140 : 340; last = angle(a, b); acc = 0; }, move: (dx, dy, a, b) => { if (!inside) { x += dx / u; y += dy / u; draw(); return; } const q = angle(a, b), d = wrap(q - last); last = q; ang += d; acc += d; if (Math.abs(acc) >= Math.PI / 3) { const s = Math.sign(acc); acc -= s * Math.PI / 3; turn(s); } draw(); }, up: tap => { if (inside) return; if (tap || Math.hypot(x - 210, y - 170) < 170) insert(); else { x = 210; y = 640; } draw(); } });
  draw();
}
export const handOpen = () => !root.hidden, closeHand = () => { root.hidden = true; };
