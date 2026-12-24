// 2 ~ 4번째 방의 퍼즐 12개 규칙. 화면(three)은 모른다. 상태는 숫자 배열, 한 수는 숫자 하나.
export interface Rule {
  id: string; plate: string; intro: string; done: string; hints: string[];
  start: number[];
  moves(p: number[]): number[];            // 지금 둘 수 있는 수
  act(p: number[], a: number): number[];
  ok(p: number[]): boolean;
  name(a: number, p: number[]): string;    // 힌트에 쓰는 말
  next?(p: number[]): number | null;       // 경우가 너무 많아 다 찾아볼 수 없는 퍼즐만
}
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const set = (p: number[], i: number, v: number) => p.map((x, k) => (k === i ? v : x));
const ORD = ['첫', '둘', '셋', '넷', '다섯', '여섯'].map(t => t + '째');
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
const cross = (i: number) => [i, i % 3 ? i - 1 : -1, i % 3 < 2 ? i + 1 : -1, i - 3, i + 3].filter(k => k >= 0 && k < 9);
const toggle = (p: number[], a: number) => p.map((v, k) => (cross(a).includes(k) ? 1 - v : v));
const lights: Rule = {
  id: 'lights', plate: '아홉 달을 모두 깨워라', intro: '보석을 누르면 이웃한 보석도 함께 켜지고 꺼진다.', done: '아홉 보석이 모두 빛난다.',
  hints: ['보석 하나를 누르면 그 보석과 위아래, 양옆 보석이 바뀝니다.', '같은 보석을 두 번 누르면 원래대로 돌아옵니다. 그러니 한 보석은 많아야 한 번만 누르면 됩니다.'],
  start: [0, 5, 6, 7, 1].reduce(toggle, range(9).map(() => 1)), moves: () => range(9), act: toggle, ok: p => p.every(v => v === 1), name: a => `${cell(a, 3)} 보석을 누르세요.`,
};
const beside = (i: number) => [i % 3 ? i - 1 : -1, i % 3 < 2 ? i + 1 : -1, i - 3, i + 3].filter(k => k >= 0 && k < 9);
const swap = (p: number[], a: number) => { const b = p.indexOf(8), n = [...p]; n[b] = p[a]; n[a] = 8; return n; };
const slide: Rule = {
  id: 'slide', plate: '달빛 아래 배를 띄워라', intro: '빈칸 옆의 조각을 누르면 미끄러진다.', done: '배가 달빛 아래 떠올랐다.',
  hints: ['여덟 조각을 밀어 하나의 그림으로 만드세요. 빈칸은 오른쪽 아래에 옵니다.', '달이 있는 윗줄부터 맞추고, 그다음 왼쪽 줄을 맞추면 쉽습니다.'],
  start: [5, 4, 1, 2, 5, 8, 7, 4, 1, 0, 3, 4].reduce((p, a) => (beside(p.indexOf(8)).includes(a) ? swap(p, a) : p), range(9)),
  moves: p => beside(p.indexOf(8)), act: swap, ok: p => p.every((v, i) => v === i), name: a => `${cell(a, 3)} 조각을 미세요.`,
};
/** 5x5 판. 빛은 왼쪽에서 row 줄로 들어온다. 거울 상태 0 은 /, 1 은 \ */
export const LASER = { row: 4, mirrors: [2, 5, 7, 12, 14, 15, 17, 24], gems: [16, 1, 10] };
export function beam(p: number[]) {
  let x = -1, y = LASER.row, dx = 1, dy = 0; const path: [number, number][] = [[-1, y]], hit = new Set<number>();
  for (let k = 0; k < 60; k++) {
    x += dx; y += dy; path.push([x, y]); if (x < 0 || y < 0 || x >= 5 || y >= 5) break;
    const i = y * 5 + x, m = LASER.mirrors.indexOf(i); if (LASER.gems.includes(i)) hit.add(i);
    if (m >= 0) [dx, dy] = p[m] ? [dy, dx] : [-dy, -dx];
  }
  return { path, hit };
}
const laser: Rule = {
  id: 'laser', plate: '달빛은 거울을 따라 걷는다', intro: '거울을 누르면 기울기가 바뀐다.', done: '달빛이 모든 수정을 지나갔다.',
  hints: ['왼쪽에서 들어온 빛이 거울에 부딪히면 직각으로 꺾입니다.', '빛은 수정을 뚫고 지나갑니다. 한 줄기로 모든 수정을 지나야 합니다.'],
  start: [0, 1, 1, 0, 1, 0, 1, 0], moves: p => range(p.length), act: (p, a) => set(p, a, 1 - p[a]), ok: p => beam(p).hit.size === LASER.gems.length, name: a => `${cell(LASER.mirrors[a], 5)} 거울을 누르세요.`,
};
export const COUNT = [6, 4, 6]; // 이 방의 창유리, 초, 책
const digits: Rule = {
  id: 'digits', plate: '이 방에 있는 것을 세어라', intro: '창문, 초, 책이 새겨져 있다. 숫자를 누르거나 위아래로 밀어 보자.', done: '숫자가 맞아떨어졌다.',
  hints: ['물러나서 방을 둘러보세요. 창문의 유리, 책상 위의 초, 쌓인 책을 세면 됩니다.', '창문은 상자 왼쪽 벽에, 초와 책은 책상 위에 있습니다. 숫자는 창유리, 초, 책 순서입니다.'],
  start: [0, 0, 0], moves: () => range(6), act: (p, a) => set(p, a >> 1, (p[a >> 1] + (a & 1 ? 9 : 1)) % 10), ok: p => p.every((v, i) => v === COUNT[i]),
  name: a => `${['왼쪽', '가운데', '오른쪽'][a >> 1]} 숫자를 ${COUNT[a >> 1]}에 맞추세요.`,
};

// ── 별의 상자 ───────────────────────────────────────────
export const STARS = [[0, .44], [-.3, .16], [.3, .16], [-.3, -.32], [.3, -.32], [-.56, -.08]]; // 자리
export const LINES = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [1, 4], [2, 3], [1, 5], [3, 5]];
export const lineOf = (a: number, b: number) => LINES.findIndex(l => l.includes(a) && l.includes(b));
export const drawn = (p: number[]) => new Set(p.slice(1).map((v, i) => lineOf(p[i], v)));
const stroke: Rule = {
  id: 'stroke', plate: '손을 떼지 말고 별을 이어라', intro: '별을 차례로 누르거나 끌어서 잇는다. 한 번 지난 선은 다시 못 지난다.', done: '별자리가 완성되었다.',
  hints: ['모든 선을 한 번씩만 지나야 합니다. 별은 여러 번 지나도 됩니다. 마지막 별을 다시 누르면 한 칸 물러납니다.', '선이 홀수 개 모인 별이 딱 두 개 있습니다. 그중 하나에서 시작해 다른 하나에서 끝납니다.'],
  start: [], moves: p => (p.length ? range(6).filter(b => { const l = lineOf(p[p.length - 1], b); return b !== p[p.length - 1] && l >= 0 && !drawn(p).has(l); }) : range(6)),
  act: (p, a) => [...p, a], ok: p => drawn(p).size === LINES.length, name: (a, p) => `${['맨 위', '왼쪽 위', '오른쪽 위', '왼쪽 아래', '오른쪽 아래', '맨 왼쪽'][a]} 별${p.length ? '로 이으세요.' : '에서 시작하세요.'}`,
};
export const WEIGHTS = [6, 3, 11, 5, 9];
export const tilt = (p: number[]) => p.reduce((t, v, i) => t + (v === 2 ? WEIGHTS[i] : v === 1 ? -WEIGHTS[i] : 0), 0); // 오른쪽이 무거우면 +
const COLORS = ['붉은', '푸른', '초록', '노란', '보라'];
const scale: Rule = {
  id: 'scale', plate: '다섯 별의 무게를 같게 하라', intro: '추를 누르면 왼쪽 접시, 오른쪽 접시, 받침 순서로 옮겨 간다.', done: '천칭이 수평을 이루었다.',
  hints: ['다섯 추를 모두 접시에 올리고 수평을 맞춰야 합니다. 크기만 봐서는 무게를 알 수 없습니다.', '추를 하나씩 맞대어 무거운 순서를 알아내세요. 가장 무거운 것은 초록 추입니다.'],
  start: [0, 0, 0, 0, 0], moves: () => range(5), act: (p, a) => set(p, a, (p[a] + 1) % 3), ok: p => p.every(v => v) && tilt(p) === 0, name: a => `${COLORS[a]} 추를 누르세요.`,
};
export const TUNE = [2, 0, 3, 1, 4, 3, 0];
const bells: Rule = {
  id: 'bells', plate: '별이 부른 노래를 돌려주어라', intro: '아래 단추를 누르면 노래가 나온다. 종을 눌러 똑같이 쳐 보자.', done: '종들이 함께 울린다.',
  hints: ['아래 단추로 노래를 몇 번이든 다시 들을 수 있습니다. 울리는 종은 빛나므로 소리를 꺼도 풀 수 있습니다.', '노래는 일곱 음입니다. 틀리면 처음부터 다시 쳐야 합니다.'],
  start: [0], moves: () => range(5), act: (p, a) => [TUNE[p[0]] === a ? p[0] + 1 : TUNE[0] === a ? 1 : 0], ok: p => p[0] >= TUNE.length, name: (a, p) => `지금까지 ${p[0]}음을 맞혔습니다. 다음은 왼쪽에서 ${ORD[a]} 종입니다.`,
};
export const SAYINGS = ['첫째와 넷째는 같은 곳을 본다', '둘째와 다섯째는 서로 다르다', '셋째는 다섯째를 따라 한다', '여섯째는 첫째와 다르다', '하늘을 보는 것은 둘뿐이다'];
const levers: Rule = {
  id: 'levers', plate: '여섯 별지기의 말은 모두 참이다', intro: '레버를 누르면 위아래로 바뀐다. 다섯 줄의 말이 모두 맞아야 한다.', done: '여섯 레버가 제자리를 찾았다.',
  hints: ['레버는 왼쪽부터 첫째에서 여섯째입니다. 하늘을 본다는 것은 위로 올라간 것입니다.', '첫째가 위라면 넷째도 위입니다. 그러면 둘째와 다섯째 가운데 하나가 또 위라서 셋이 됩니다. 그러니 첫째는 아래입니다.'],
  start: [1, 0, 1, 0, 0, 0], moves: () => range(6), act: (p, a) => set(p, a, 1 - p[a]),
  ok: p => p[0] === p[3] && p[1] !== p[4] && p[2] === p[4] && p[5] !== p[0] && p.reduce((a, b) => a + b) === 2, name: a => `${ORD[a]} 레버를 누르세요.`,
};

// ── 물의 상자 ───────────────────────────────────────────
export const CAP = [8, 5, 3];
const JUG = ['큰', '가운데', '작은'];
const jugs: Rule = {
  id: 'jugs', plate: '물을 똑같이 둘로 나누어라', intro: '따를 병을 누르고, 받을 병을 누른다. 받는 병이 차거나 따르는 병이 빌 때까지 옮겨진다.', done: '물이 넷씩 똑같이 나뉘었다.',
  hints: ['병에는 여덟, 다섯, 셋이 들어갑니다. 큰 병과 가운데 병에 넷씩 담아야 합니다. 금빛 고리가 넷의 높이입니다.', '큰 병에서 가운데 병으로, 가운데 병에서 작은 병으로, 작은 병에서 다시 큰 병으로 돌려 보세요.'],
  start: [8, 0, 0], moves: p => range(9).filter(a => { const f = Math.floor(a / 3), t = a % 3; return f !== t && p[f] > 0 && p[t] < CAP[t]; }),
  act: (p, a) => { const f = Math.floor(a / 3), t = a % 3, n = Math.min(p[f], CAP[t] - p[t]), q = [...p]; q[f] -= n; q[t] += n; return q; }, ok: p => p[0] === 4 && p[1] === 4,
  name: a => `${JUG[Math.floor(a / 3)]} 병에서 ${JUG[a % 3]} 병으로 따르세요.`,
};
/** 물길 조각. 위·오른쪽·아래·왼쪽이 1·2·4·8 비트. 다 맞춘 모양이고, 상태는 시계 방향으로 돌린 횟수 */
export const PIPES = [6, 14, 10, 12, 5, 7, 8, 5, 5, 3, 8, 1, 3, 10, 10, 8];
export const turned = (m: number, k: number) => ((m << k) | (m >> (4 - k))) & 15;
export function wet(p: number[]) {
  const m = PIPES.map((v, i) => turned(v, p[i])), seen = new Set([0]);
  for (const i of seen) for (const [d, x, y] of [[0, 0, -1], [1, 1, 0], [2, 0, 1], [3, -1, 0]]) {
    const X = i % 4 + x, Y = (i >> 2) + y, j = Y * 4 + X;
    if (X >= 0 && Y >= 0 && X < 4 && Y < 4 && m[i] >> d & 1 && m[j] >> (d + 2) % 4 & 1) seen.add(j);
  }
  return seen;
}
const pipes: Rule = {
  id: 'pipes', plate: '모든 물길에 물이 흐르게 하라', intro: '조각을 누르면 돌아간다. 물은 왼쪽 위에서 나온다.', done: '열여섯 물길이 모두 이어졌다.',
  hints: ['물이 닿은 조각은 푸르게 빛납니다. 왼쪽 위에서 시작해 하나씩 이어 가세요.', '가장자리 밖으로 나가는 길은 없습니다. 네 귀퉁이와 가장자리부터 정하면 쉽습니다.'],
  start: [3, 1, 0, 3, 0, 2, 1, 1, 0, 1, 2, 3, 2, 1, 0, 3], moves: () => range(16), act: (p, a) => set(p, a, (p[a] + 1) % 4), ok: p => wet(p).size === 16, name: a => `${cell(a, 4)} 조각을 누르세요.`,
  next: p => { const i = range(16).find(k => turned(PIPES[k], p[k]) !== PIPES[k]); return i ?? null; },
};
export const ICE = { walls: [5, 23, 25, 20, 35, 15, 16, 14, 6], goal: 7 };
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export function roll(at: number, d: number) {
  let x = at % 6, y = Math.floor(at / 6);
  for (;;) { const X = x + DIRS[d][0], Y = y + DIRS[d][1]; if (X < 0 || Y < 0 || X > 5 || Y > 5 || ICE.walls.includes(Y * 6 + X)) return y * 6 + x; x = X; y = Y; }
}
const ice: Rule = {
  id: 'ice', plate: '얼음 위의 구슬은 멈추지 않는다', intro: '구슬을 보내고 싶은 쪽으로 밀어 보자. 막힐 때까지 굴러간다.', done: '구슬이 제자리에 멈췄다.',
  hints: ['구슬은 벽이나 돌에 부딪혀야 멈춥니다. 빛나는 고리 위에서 멈춰야 합니다. 지나가기만 해서는 안 됩니다.', '거꾸로 생각해 보세요. 고리에서 멈추려면 어느 쪽에서 굴러와야 할까요?'],
  start: [29], moves: p => range(4).filter(d => roll(p[0], d) !== p[0]), act: (p, d) => [roll(p[0], d)], ok: p => p[0] === ICE.goal, name: a => `구슬을 ${['위', '오른', '아래', '왼'][a]}쪽으로 미세요.`,
};
const hanoi: Rule = {
  id: 'hanoi', plate: '작은 것은 늘 큰 것 위에', intro: '옮길 기둥을 누르고, 놓을 기둥을 누른다. 큰 원판은 작은 원판 위에 못 놓는다.', done: '탑이 오른쪽 기둥에 다시 섰다.',
  hints: ['네 원판을 모두 오른쪽 기둥으로 옮기세요. 한 번에 맨 위 하나만 옮길 수 있습니다.', '가장 큰 원판을 옮기려면 나머지 셋이 먼저 가운데 기둥에 가 있어야 합니다. 첫 수는 가운데 기둥입니다.'],
  start: [0, 0, 0, 0], moves: p => range(9).filter(a => { const f = Math.floor(a / 3), t = a % 3, i = p.indexOf(f), j = p.indexOf(t); return f !== t && i >= 0 && (j < 0 || i < j); }),
  act: (p, a) => set(p, p.indexOf(Math.floor(a / 3)), a % 3), ok: p => p.every(v => v === 2), name: a => `${['왼쪽', '가운데', '오른쪽'][Math.floor(a / 3)]} 기둥의 맨 위 원판을 ${['왼쪽', '가운데', '오른쪽'][a % 3]} 기둥으로 옮기세요.`,
};
/** 방 번호 → 앞, 오른쪽, 뒤, 왼쪽 면의 퍼즐 */
export const ROOMS: Record<number, Rule[]> = { 2: [lights, slide, laser, digits], 3: [stroke, scale, bells, levers], 4: [jugs, pipes, ice, hanoi] };
