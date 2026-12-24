// 퍼즐 규칙. 화면(three)은 모른다. 함수마다 문제 하나를 만든다(크기나 배치를 받는다). 난이도별 문제는 gen.ts 가 고른다. 상태는 숫자 배열, 한 수는 숫자 하나.
/** 퍼즐마다 쓰는 값만 채운다. 모형(panels.ts)이 보고 그린다 */
export interface Data { n?: number; row?: number; mirrors?: number[]; gems?: number[]; stars?: [number, number][]; lines?: number[][]; weights?: number[]; tune?: number[]; bells?: number; text?: string[]; cap?: number[]; goal?: number; pipes?: number[]; walls?: number[]; links?: [number, number][][]; code?: number[]; fixed?: boolean[]; box?: [number, number]; icons?: number[]; eqs?: Eq[] }
export interface Rule {
  d: Data;
  id: string; plate: string; intro: string; done: string; hints: string[];
  start: number[];
  moves(p: number[]): number[];            // 지금 둘 수 있는 수
  act(p: number[], a: number): number[];
  ok(p: number[]): boolean;
  name(a: number, p: number[]): string;    // 힌트에 쓰는 말
  next?(p: number[]): number | null;       // 경우가 너무 많아 다 찾아볼 수 없는 퍼즐만
}
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const set = (p: number[], i: number, v: number) => p.map((x, k) => (k === i ? v : x));
export const ORD = ['첫', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'].map(t => t + '째');
const cell = (i: number, n: number) => `위에서 ${ORD[Math.floor(i / n)]} 줄, 왼쪽에서 ${ORD[i % n]}`;

/** 지금 상태에서 가장 짧은 풀이. 풀 수 없으면 null */
export function solve(r: Rule, from: number[]): number[] | null {
  if (r.ok(from)) return [];
  const seen = new Map<string, [string, number]>(), k0 = from.join(); seen.set(k0, ['', -1]);
  for (let q = [from]; q.length;) {
    const nq: number[][] = [];
    for (const p of q) for (const a of r.moves(p)) {
      const n = r.act(p, a), k = n.join(); if (seen.has(k)) continue;
      seen.set(k, [p.join(), a]);
      if (r.ok(n)) { const out: number[] = []; for (let c = k; c !== k0;) { const [b, m] = seen.get(c)!; out.unshift(m); c = b; } return out; }
      nq.push(n);
    }
    q = nq;
  }
  return null;
}
export function nextMove(r: Rule, p: number[]): number | null { return r.next ? r.next(p) : solve(r, p)?.[0] ?? null; }

// ── 달의 상자 ───────────────────────────────────────────
const around4 = (i: number, n: number) => [i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1, i - n, i + n].filter(k => k >= 0 && k < n * n);
const toggle = (p: number[], a: number, n: number) => { const c = [a, ...around4(a, n)]; return p.map((v, k) => (c.includes(k) ? 1 - v : v)); };
/** 눌러야 할 보석이 가장 적은 풀이. 첫 줄을 정하면 나머지 줄은 저절로 정해진다 */
export function lightsWay(p: number[], n: number): number[] | null {
  let best: number[] | null = null;
  for (let m = 0; m < 1 << n; m++) { let q = p; const w: number[] = []; for (let i = 0; i < n * n; i++) if (i < n ? m >> i & 1 : !q[i - n]) { q = toggle(q, i, n); w.push(i); } if (q.every(v => v) && (!best || w.length < best.length)) best = w; }
  return best;
}
export const lights = (n: number, presses: number[]): Rule => ({
  id: 'lights', d: { n }, plate: n === 3 ? '아홉 달을 모두 깨워라' : '잠든 보석을 모두 깨워라', intro: '보석을 누르면 이웃한 보석도 함께 켜지고 꺼진다.', done: '보석이 모두 빛난다.',
  hints: ['보석 하나를 누르면 그 보석과 위아래, 양옆 보석이 바뀝니다.', '같은 보석을 두 번 누르면 원래대로 돌아옵니다. 윗줄을 정한 다음, 꺼진 보석의 바로 아래 보석을 눌러 한 줄씩 내려가 보세요.'],
  start: presses.reduce((p, a) => toggle(p, a, n), range(n * n).map(() => 1)), moves: () => range(n * n), act: (p, a) => toggle(p, a, n), ok: p => p.every(v => v === 1), name: a => `${cell(a, n)} 보석을 누르세요.`,
  next: p => lightsWay(p, n)?.[0] ?? null,
});
const swap = (p: number[], a: number) => { const b = p.indexOf(8), n = [...p]; n[b] = p[a]; n[a] = 8; return n; };
export const slide = (walk: number[]): Rule => ({
  id: 'slide', d: {}, plate: '달빛 아래 배를 띄워라', intro: '빈칸 옆의 조각을 누르면 미끄러진다.', done: '배가 달빛 아래 떠올랐다.',
  hints: ['여덟 조각을 밀어 하나의 그림으로 만드세요. 빈칸은 오른쪽 아래에 옵니다.', '달이 있는 윗줄부터 맞추고, 그다음 왼쪽 줄을 맞추면 쉽습니다.'],
  start: walk.reduce((p, a) => (around4(p.indexOf(8), 3).includes(a) ? swap(p, a) : p), range(9)),
  moves: p => around4(p.indexOf(8), 3), act: swap, ok: p => p.every((v, i) => v === i), name: a => `${cell(a, 3)} 조각을 미세요.`,
});
/** 5x5 판. 빛은 왼쪽에서 row 줄로 들어온다. 거울 상태 0 은 /, 1 은 \ */
export function beam(d: Data, p: number[]) {
  let x = -1, y = d.row!, dx = 1, dy = 0; const path: [number, number][] = [[-1, y]], hit = new Set<number>();
  for (let k = 0; k < 60; k++) {
    x += dx; y += dy; path.push([x, y]); if (x < 0 || y < 0 || x >= 5 || y >= 5) break;
    const i = y * 5 + x, m = d.mirrors!.indexOf(i); if (d.gems!.includes(i)) hit.add(i);
    if (m >= 0) [dx, dy] = p[m] ? [dy, dx] : [-dy, -dx];
  }
  return { path, hit };
}
export const laser = (d: Data, start: number[]): Rule => ({
  id: 'laser', d, plate: '달빛은 거울을 따라 걷는다', intro: '거울을 누르면 기울기가 바뀐다.', done: '달빛이 모든 수정을 지나갔다.',
  hints: ['왼쪽에서 들어온 빛이 거울에 부딪히면 직각으로 꺾입니다.', '빛은 수정을 뚫고 지나갑니다. 한 줄기로 모든 수정을 지나야 합니다.'],
  start, moves: p => range(p.length), act: (p, a) => set(p, a, 1 - p[a]), ok: p => beam(d, p).hit.size === d.gems!.length, name: a => `${cell(d.mirrors![a], 5)} 거울을 누르세요.`,
});
export const COUNT = [6, 4, 6]; // 이 방의 창유리, 초, 책
const digits: Rule = {
  id: 'digits', d: {}, plate: '이 방에 있는 것을 세어라', intro: '창문, 초, 책이 새겨져 있다. 숫자를 누르거나 위아래로 밀어 보자.', done: '숫자가 맞아떨어졌다.',
  hints: ['물러나서 방을 둘러보세요. 창문의 유리, 책상 위의 초, 쌓인 책을 세면 됩니다.', '창문은 상자 왼쪽 벽에, 초와 책은 책상 위에 있습니다. 숫자는 창유리, 초, 책 순서입니다.'],
  start: [0, 0, 0], moves: () => range(6), act: (p, a) => set(p, a >> 1, (p[a >> 1] + (a & 1 ? 9 : 1)) % 10), ok: p => p.every((v, i) => v === COUNT[i]),
  name: a => `${['왼쪽', '가운데', '오른쪽'][a >> 1]} 숫자를 ${COUNT[a >> 1]}에 맞추세요.`,
};

// ── 별의 상자 ───────────────────────────────────────────
export const lineOf = (d: Data, a: number, b: number) => d.lines!.findIndex(l => l.includes(a) && l.includes(b));
export const drawn = (d: Data, p: number[]) => new Set(p.slice(1).map((v, i) => lineOf(d, p[i], v)));
/** 남은 선을 지금 별에서 한 번에 다 지날 수 있나: 이어져 있고, 홀수 별이 없거나 둘(하나는 지금 별) */
function feasible(d: Data, p: number[]) {
  const used = drawn(d, p), left = d.lines!.filter((_, i) => !used.has(i)); if (!left.length) return true; const at = p[p.length - 1], seen = new Set([at]);
  for (const v of seen) for (const [a, b] of left) if (a === v) seen.add(b); else if (b === v) seen.add(a);
  if (left.some(([a]) => !seen.has(a))) return false; const odd = range(d.stars!.length).filter(v => left.filter(l => l.includes(v)).length % 2); return !odd.length || odd.length === 2 && odd.includes(at);
}
export const stroke = (stars: [number, number][], lines: number[][]): Rule => {
  const d: Data = { stars, lines }, moves = (p: number[]) => (p.length ? range(stars.length).filter(b => { const l = lineOf(d, p[p.length - 1], b); return b !== p[p.length - 1] && l >= 0 && !drawn(d, p).has(l); }) : range(stars.length));
  const place = (i: number) => { const [x, y] = stars[i]; return `${y > .15 ? '위쪽' : y < -.15 ? '아래쪽' : '가운데 높이의'} ${x < -.15 ? '왼쪽' : x > .15 ? '오른쪽' : '가운데'}`; };
  return { id: 'stroke', d, plate: '손을 떼지 말고 별을 이어라', intro: '별을 차례로 누르거나 끌어서 잇는다. 한 번 지난 선은 다시 못 지난다.', done: '별자리가 완성되었다.',
    hints: ['모든 선을 한 번씩만 지나야 합니다. 별은 여러 번 지나도 됩니다. 마지막 별을 다시 누르면 한 칸 물러납니다.', '선이 홀수 개 모인 별이 있다면 딱 두 개입니다. 그중 하나에서 시작해 다른 하나에서 끝납니다.'],
    start: [], moves, act: (p, a) => [...p, a], ok: p => drawn(d, p).size === lines.length, name: (a, p) => `${place(a)} 별${p.length ? '로 이으세요.' : '에서 시작하세요.'}`, next: p => moves(p).find(a => feasible(d, [...p, a])) ?? null };
};
export const tilt = (d: Data, p: number[]) => p.reduce((t, v, i) => t + (v === 2 ? d.weights![i] : v === 1 ? -d.weights![i] : 0), 0); // 오른쪽이 무거우면 +
export const COLORS = ['붉은', '푸른', '초록', '노란', '보라', '하얀', '주황'];
export const scale = (weights: number[]): Rule => ({
  id: 'scale', d: { weights }, plate: '모든 추를 올려 수평을 이루어라', intro: '추를 누르면 왼쪽 접시, 오른쪽 접시, 받침 순서로 옮겨 간다.', done: '천칭이 수평을 이루었다.',
  hints: ['추를 모두 접시에 올리고 수평을 맞춰야 합니다. 크기만 봐서는 무게를 알 수 없습니다.', `추를 하나씩 맞대어 무거운 순서를 알아내세요. 가장 무거운 것은 ${COLORS[weights.indexOf(Math.max(...weights))]} 추입니다.`],
  start: weights.map(() => 0), moves: p => range(p.length), act: (p, a) => set(p, a, (p[a] + 1) % 3), ok: p => p.every(v => v) && tilt({ weights }, p) === 0, name: a => `${COLORS[a]} 추를 누르세요.`,
});
export const bells = (tune: number[], n: number): Rule => ({
  id: 'bells', d: { tune, bells: n }, plate: '별이 부른 노래를 돌려주어라', intro: '아래 단추를 누르면 노래가 나온다. 종을 눌러 똑같이 쳐 보자.', done: '종들이 함께 울린다.',
  hints: ['아래 단추로 노래를 몇 번이든 다시 들을 수 있습니다. 울리는 종은 빛나므로 소리를 꺼도 풀 수 있습니다.', `노래는 ${tune.length}음입니다. 틀리면 처음부터 다시 쳐야 합니다. 앞에서부터 두세 음씩 끊어 외워 보세요.`],
  start: [0], moves: () => range(n), act: (p, a) => [tune[p[0]] === a ? p[0] + 1 : tune[0] === a ? 1 : 0], ok: p => p[0] >= tune.length, name: (a, p) => `지금까지 ${p[0]}음을 맞혔습니다. 다음은 왼쪽에서 ${ORD[a]} 종입니다.`,
});
/** 레버들이 하는 말. lie 는 거짓말의 개수 */
export interface Say { text: string; ok(p: number[]): boolean }
export const levers = (says: Say[], start: number[], lie = 0): Rule => ({
  id: 'levers', d: { text: says.map(x => x.text) }, plate: lie ? '한 줄은 거짓이다' : '새겨진 말은 모두 참이다', intro: lie ? '레버를 누르면 위아래로 바뀐다. 새겨진 말 가운데 한 줄만 거짓이다.' : '레버를 누르면 위아래로 바뀐다. 새겨진 말이 모두 맞아야 한다.', done: '레버가 모두 제자리를 찾았다.',
  hints: ['레버는 왼쪽부터 첫째, 둘째 순서입니다. 하늘을 본다는 것은 위로 올라간 것입니다.', lie ? '한 줄씩 거짓이라고 놓아 보세요. 나머지 말이 서로 부딪치지 않는 경우는 하나뿐입니다.' : '레버 하나를 위라고 놓고 말들을 따라가 보세요. 말이 서로 부딪치면 그 레버는 아래입니다.'],
  start, moves: () => range(start.length), act: (p, a) => set(p, a, 1 - p[a]), ok: p => says.filter(x => !x.ok(p)).length === lie, name: a => `${ORD[a]} 레버를 누르세요.`,
});

// ── 물의 상자 ───────────────────────────────────────────
const JUG = ['큰', '가운데', '작은'];
export const jugs = (cap: number[]): Rule => ({
  id: 'jugs', d: { cap, goal: cap[0] / 2 }, plate: '물을 똑같이 둘로 나누어라', intro: '따를 병을 누르고, 받을 병을 누른다. 받는 병이 차거나 따르는 병이 빌 때까지 옮겨진다.', done: '물이 똑같이 둘로 나뉘었다.',
  hints: [`병에는 ${cap.join(', ')}칸이 들어갑니다. 큰 병과 가운데 병에 ${cap[0] / 2}칸씩 담아야 합니다. 금빛 고리가 그 높이입니다.`, '큰 병에서 가운데 병으로, 가운데 병에서 작은 병으로, 작은 병에서 다시 큰 병으로 돌려 보세요.'],
  start: [cap[0], 0, 0], moves: p => range(9).filter(a => { const f = Math.floor(a / 3), t = a % 3; return f !== t && p[f] > 0 && p[t] < cap[t]; }),
  act: (p, a) => { const f = Math.floor(a / 3), t = a % 3, n = Math.min(p[f], cap[t] - p[t]), q = [...p]; q[f] -= n; q[t] += n; return q; }, ok: p => p[0] === cap[0] / 2 && p[1] === cap[0] / 2,
  name: a => `${JUG[Math.floor(a / 3)]} 병에서 ${JUG[a % 3]} 병으로 따르세요.`,
});
/** 물길 조각. 위·오른쪽·아래·왼쪽이 1·2·4·8 비트. 다 맞춘 모양이고, 상태는 시계 방향으로 돌린 횟수 */
export const turned = (m: number, k: number) => ((m << k) | (m >> (4 - k))) & 15;
export function wet(d: Data, p: number[]) {
  const n = d.n!, m = d.pipes!.map((v, i) => turned(v, p[i])), seen = new Set([0]);
  for (const i of seen) for (const [k, x, y] of [[0, 0, -1], [1, 1, 0], [2, 0, 1], [3, -1, 0]]) {
    const X = i % n + x, Y = Math.floor(i / n) + y, j = Y * n + X;
    if (X >= 0 && Y >= 0 && X < n && Y < n && m[i] >> k & 1 && m[j] >> (k + 2) % 4 & 1) seen.add(j);
  }
  return seen;
}
export const pipes = (n: number, shapes: number[], start: number[]): Rule => ({
  id: 'pipes', d: { n, pipes: shapes }, plate: '모든 물길에 물이 흐르게 하라', intro: '조각을 누르면 돌아간다. 물은 왼쪽 위에서 나온다.', done: '물길이 모두 이어졌다.',
  hints: ['물이 닿은 조각은 푸르게 빛납니다. 왼쪽 위에서 시작해 하나씩 이어 가세요.', '가장자리 밖으로 나가는 길은 없습니다. 네 귀퉁이와 가장자리부터 정하면 쉽습니다.'],
  start, moves: () => range(n * n), act: (p, a) => set(p, a, (p[a] + 1) % 4), ok: p => wet({ n, pipes: shapes }, p).size === n * n, name: a => `${cell(a, n)} 조각을 누르세요.`,
  next: p => range(n * n).find(k => turned(shapes[k], p[k]) !== shapes[k]) ?? null,
});
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export function roll(data: Data, at: number, d: number) {
  const n = data.n!; let x = at % n, y = Math.floor(at / n);
  for (;;) { const X = x + DIRS[d][0], Y = y + DIRS[d][1]; if (X < 0 || Y < 0 || X >= n || Y >= n || data.walls!.includes(Y * n + X)) return y * n + x; x = X; y = Y; }
}
export const ice = (d: Data, from: number): Rule => ({
  id: 'ice', d, plate: '얼음 위의 구슬은 멈추지 않는다', intro: '구슬을 보내고 싶은 쪽으로 밀어 보자. 막힐 때까지 굴러간다.', done: '구슬이 제자리에 멈췄다.',
  hints: ['구슬은 벽이나 돌에 부딪혀야 멈춥니다. 빛나는 고리 위에서 멈춰야 합니다. 지나가기만 해서는 안 됩니다.', '거꾸로 생각해 보세요. 고리에서 멈추려면 어느 쪽에서 굴러와야 할까요?'],
  start: [from], moves: p => range(4).filter(k => roll(d, p[0], k) !== p[0]), act: (p, k) => [roll(d, p[0], k)], ok: p => p[0] === d.goal, name: a => `구슬을 ${['위', '오른', '아래', '왼'][a]}쪽으로 미세요.`,
});
export const hanoi = (start: number[]): Rule => ({
  id: 'hanoi', d: {}, plate: '작은 것은 늘 큰 것 위에', intro: '옮길 기둥을 누르고, 놓을 기둥을 누른다. 큰 원판은 작은 원판 위에 못 놓는다.', done: '탑이 오른쪽 기둥에 다시 섰다.',
  hints: ['원판을 모두 오른쪽 기둥으로 옮기세요. 한 번에 맨 위 하나만 옮길 수 있습니다.', '가장 큰 원판을 옮기려면 나머지가 모두 다른 한 기둥에 모여 있어야 합니다. 큰 것부터 거꾸로 생각해 보세요.'],
  start, moves: p => range(9).filter(a => { const f = Math.floor(a / 3), t = a % 3, i = p.indexOf(f), j = p.indexOf(t); return f !== t && i >= 0 && (j < 0 || i < j); }),
  act: (p, a) => set(p, p.indexOf(Math.floor(a / 3)), a % 3), ok: p => p.every(v => v === 2), name: a => `${['왼쪽', '가운데', '오른쪽'][Math.floor(a / 3)]} 기둥의 맨 위 원판을 ${['왼쪽', '가운데', '오른쪽'][a % 3]} 기둥으로 옮기세요.`,
});

// ── 큰 맵에만 나오는 퍼즐 ───────────────────────────────
/** links[i]: 고리 i 를 한 칸 돌리면 [고리, 방향]들이 같이 돈다. 수는 i * 2 (시계 방향), i * 2 + 1 */
export const rings = (links: [number, number][][], start: number[]): Rule => ({
  id: 'rings', d: { links }, plate: '흩어진 나무를 다시 세워라', intro: '고리를 끌어서 돌린다. 함께 도는 고리가 있다.', done: '나무가 제 모습을 찾았다.',
  hints: ['고리를 돌려 나무 그림을 맞추세요. 고리 하나를 돌리면 다른 고리도 따라 돌 수 있습니다.', '어느 고리가 어느 고리를 데리고 도는지 하나씩 돌려 보며 알아낸 다음, 혼자 도는 고리를 마지막에 맞추세요.'],
  start, moves: () => range(links.length * 2), act: (p, a) => { const q = [...p]; for (const [k, d] of links[a >> 1]) q[k] = (q[k] + (a & 1 ? -d : d) + 12) % 12; return q; }, ok: p => p.every(v => v === 0),
  name: a => `안쪽에서 ${ORD[a >> 1]} 고리를 ${a & 1 ? '시계 반대' : '시계'} 방향으로 한 칸 돌리세요.`,
});
/** 문양 방진. 0 은 빈칸, 1 부터 문양. box 는 굵은 칸의 [가로, 세로] */
export const sudoku = (n: number, box: [number, number], answer: number[], fixed: boolean[], icons: number[]): Rule => ({
  id: 'sudoku', d: { n, box, fixed, icons }, plate: '한 줄에 같은 무늬는 없다', intro: '밝은 칸을 누르면 무늬가 바뀐다. 가로줄, 세로줄, 굵은 칸마다 모든 무늬가 한 번씩 나와야 한다.', done: '무늬가 모두 제자리에 앉았다.',
  hints: ['가로 한 줄, 세로 한 줄, 굵은 선으로 묶인 칸 안에 같은 무늬가 두 번 나오면 안 됩니다.', '빈칸이 가장 적은 줄부터 보세요. 거기에 없는 무늬가 답입니다.'],
  start: answer.map((v, i) => (fixed[i] ? v : 0)), moves: () => range(n * n).filter(i => !fixed[i]), act: (p, a) => set(p, a, (p[a] + 1) % (n + 1)), ok: p => p.every(v => v) && sudokuFine(p, n, box), name: a => `${cell(a, n)} 칸을 누르세요.`,
  next: p => range(n * n).find(i => p[i] !== answer[i]) ?? null,
});
export function sudokuFine(p: number[], n: number, [w, h]: [number, number]) {
  const seen = new Set<string>();
  return p.every((v, i) => { if (!v) return true; const x = i % n, y = Math.floor(i / n); return [`r${y}`, `c${x}`, `b${Math.floor(y / h)},${Math.floor(x / w)}`].every(k => { const q = k + '=' + v; if (seen.has(q)) return false; seen.add(q); return true; }); });
}
/** 암호 추리. 상태는 [지금 고른 무늬 L개, 시도마다 (무늬 L개, 자리까지 맞음, 무늬만 맞음)]. 수: 칸 번호는 다음 무늬, L 은 확인 */
export const judge = (code: number[], g: number[]) => { const hit = g.filter((v, i) => v === code[i]).length; return [hit, g.filter(v => code.includes(v)).length - hit]; };
export const mind = (code: number[], icons: number[]): Rule => { const L = code.length; return {
  id: 'mind', d: { code, icons }, plate: '자물쇠에게 물어보아라', intro: '아래 무늬를 눌러 고르고 확인을 누른다. 금빛 점은 자리까지 맞은 것, 흰 점은 무늬만 맞은 것이다.', done: '자물쇠가 답을 인정했다.',
  hints: [`서로 다른 무늬 ${L}개입니다. 확인을 누르면 금빛 점과 흰 점의 개수로 얼마나 맞았는지 알려 줍니다. 어느 칸인지는 알려 주지 않습니다.`, '한 번에 한두 칸만 바꿔서 확인해 보세요. 점의 개수가 달라지면 바꾼 칸에 답이 있습니다.'],
  start: range(L), moves: p => (new Set(p.slice(0, L)).size === L ? range(L + 1) : range(L)), act: (p, a) => { if (a < L) return set(p, a, (p[a] + 1) % icons.length); const g = p.slice(0, L); return [...p, ...g, ...judge(code, g)]; },
  ok: p => p.length > L && p[p.length - 2] === L, name: a => (a === L ? '확인을 누르세요.' : `${ORD[a]} 무늬를 다음 것으로 바꾸세요.`), next: p => { const i = code.findIndex((v, k) => p[k] !== v); return i < 0 ? L : i; },
}; };
export interface Eq { i: number; op: 0 | 1 | 2; j: number; v: number } // 0 더하기 1 빼기 2 곱하기
export const eqOk = (e: Eq, p: number[]) => (e.op === 0 ? p[e.i] + p[e.j] : e.op === 1 ? p[e.i] - p[e.j] : p[e.i] * p[e.j]) === e.v;
const wheelName = (a: number, want: string) => `왼쪽에서 ${ORD[a >> 1]} 바퀴를 ${want}에 맞추세요.`;
const shorter = (from: number, to: number, n: number) => ((to - from + n) % n <= n / 2 ? 0 : 1);
export const sums = (eqs: Eq[], answer: number[], icons: number[]): Rule => ({
  id: 'sums', d: { eqs, icons }, plate: '무늬마다 숨은 수가 있다', intro: '위의 식을 모두 맞게 하는 숫자를 찾는다. 숫자를 누르거나 위아래로 민다.', done: '셈이 모두 맞아떨어졌다.',
  hints: ['같은 무늬는 늘 같은 숫자(0 ~ 9)입니다. 숫자 바퀴 위의 무늬가 그 숫자의 이름입니다.', '들어갈 수 있는 숫자가 가장 적은 식부터 보세요. 곱셈이나 같은 무늬 두 개짜리 식이 좋습니다.'],
  start: answer.map(() => 0), moves: () => range(answer.length * 2), act: (p, a) => set(p, a >> 1, (p[a >> 1] + (a & 1 ? 9 : 1)) % 10), ok: p => eqs.every(e => eqOk(e, p)), name: a => wheelName(a, String(answer[a >> 1])),
  next: p => { const i = answer.findIndex((v, k) => v !== p[k]); return i < 0 ? null : i * 2 + shorter(p[i], answer[i], 10); },
});
export const GLYPH_NAME = ['해', '달', '별', '눈', '물결', '잎', '산', '모래시계'];
/** 무늬 바퀴 자물쇠. 답은 다른 곳에서 찾아 온다. text 가 있으면 바퀴 위에 새긴다 */
export const code = (answer: number[], o: Pick<Rule, 'plate' | 'intro' | 'done' | 'hints'>, text?: string[]): Rule => ({
  id: 'code', d: { code: answer, text }, ...o, start: answer.map(() => 0), moves: () => range(answer.length * 2), act: (p, a) => set(p, a >> 1, (p[a >> 1] + (a & 1 ? 7 : 1)) % 8), ok: p => p.every((v, i) => v === answer[i]),
  name: a => wheelName(a, `「${GLYPH_NAME[answer[a >> 1]]}」`), next: p => { const i = answer.findIndex((v, k) => v !== p[k]); return i < 0 ? null : i * 2 + shorter(p[i], answer[i], 8); },
});

/** 망원경. d.goal 자리의 별자리를 찾아 가운데 두고 단추(수 4)를 누른다. d.row 는 하늘의 씨앗 */
export const scope = (n: number, goal: number, sky: number): Rule => { const gx = goal % n, gy = Math.floor(goal / n); return {
  id: 'scope', d: { n, goal, row: sky }, plate: '어둠이 가리키는 별을 보아라', intro: '밀어서 하늘을 움직인다. 찾던 별자리를 가운데 두고 붉은 단추를 누른다.', done: '망원경이 그 별자리에 멈췄다.',
  hints: ['찾아야 할 별자리는 이 방 어딘가에 야광으로 그려져 있습니다. 불을 끄고 둘러보세요.', `찾는 별자리는 하늘의 ${gy < n / 2 ? '위쪽' : '아래쪽'} ${gx < n / 2 ? '왼편' : '오른편'}에 있습니다.`],
  start: [Math.floor(n / 2), Math.floor(n / 2), 0], moves: p => [...range(4).filter(k => p[0] + DIRS[k][0] >= 0 && p[0] + DIRS[k][0] < n && p[1] + DIRS[k][1] >= 0 && p[1] + DIRS[k][1] < n), 4],
  act: (p, a) => (a === 4 ? [p[0], p[1], p[0] === gx && p[1] === gy ? 1 : 0] : [p[0] + DIRS[a][0], p[1] + DIRS[a][1], 0]), ok: p => p[2] === 1, name: a => (a === 4 ? '붉은 단추를 누르세요.' : `하늘의 ${['위', '오른', '아래', '왼'][a]}쪽을 보도록 ${['아래', '왼', '위', '오른'][a]}쪽으로 미세요.`),
}; };

/** 짧은 방 번호 → 앞, 오른쪽, 뒤, 왼쪽 면의 퍼즐 */
export const ROOMS: Record<number, Rule[]> = {
  2: [lights(3, [0, 5, 6, 7, 1]), slide([5, 4, 1, 2, 5, 8, 7, 4, 1, 0, 3, 4]), laser({ row: 4, mirrors: [2, 5, 7, 12, 14, 15, 17, 24], gems: [16, 1, 10] }, [0, 1, 1, 0, 1, 0, 1, 0]), digits],
  3: [stroke([[0, .44], [-.3, .16], [.3, .16], [-.3, -.32], [.3, -.32], [-.56, -.08]], [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [1, 4], [2, 3], [1, 5], [3, 5]]), scale([6, 3, 11, 5, 9]), bells([2, 0, 3, 1, 4, 3, 0], 5),
    levers([{ text: '첫째와 넷째는 같은 곳을 본다', ok: p => p[0] === p[3] }, { text: '둘째와 다섯째는 서로 다르다', ok: p => p[1] !== p[4] }, { text: '셋째는 다섯째를 따라 한다', ok: p => p[2] === p[4] }, { text: '여섯째는 첫째와 다르다', ok: p => p[5] !== p[0] }, { text: '하늘을 보는 것은 둘뿐이다', ok: p => p.reduce((a, b) => a + b) === 2 }], [1, 0, 1, 0, 0, 0])],
  4: [jugs([8, 5, 3]), pipes(4, [6, 14, 10, 12, 5, 7, 8, 5, 5, 3, 8, 1, 3, 10, 10, 8], [3, 1, 0, 3, 0, 2, 1, 1, 0, 1, 2, 3, 2, 1, 0, 3]), ice({ n: 6, walls: [5, 23, 25, 20, 35, 15, 16, 14, 6], goal: 7 }, 29), hanoi([0, 0, 0, 0])],
};
