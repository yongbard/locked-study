// 난이도(1 입문 ~ 5 최고 어려움)에 맞는 문제를 만든다. 같은 씨앗이면 같은 문제가 나온다.
import { ORD, type Data, type Eq, type Rule, type Say, beam, bells, eqOk, hanoi, ice, jugs, laser, levers, lights, lightsWay, mind, pipes, range, rings, roll, scale, slide, solve, stroke, sudoku, sudokuFine, sums } from './rules';
export type Rnd = (n: number) => number;
export function random(seed: number): Rnd { // mulberry32
  let a = seed >>> 0; return n => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; };
}
export const shuffle = <T>(a: T[], r: Rnd) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = r(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const at = <T>(l: number, ...v: T[]) => v[l - 1];
const some = (n: number, k: number, r: Rnd) => shuffle(range(n), r).slice(0, k);

const make: Record<string, (l: number, r: Rnd) => Rule | null> = {
  lights(l, r) { const n = at(l, 3, 3, 4, 4, 5), k = at(l, 2, 4, 4, 6, 8), x = lights(n, some(n * n, k, r)); return (lightsWay(x.start, n)?.length ?? 0) >= at(l, 2, 3, 3, 5, 6) ? x : null; },
  slide(l, r) { const w: number[] = []; let b = 8, was = -1; for (let i = 0; i < at(l, 8, 14, 26, 50, 90); i++) { const c = [b % 3 ? b - 1 : -1, b % 3 < 2 ? b + 1 : -1, b - 3, b + 3].filter(k => k >= 0 && k < 9 && k !== was), n = c[r(c.length)]; was = b; b = n; w.push(n); } const x = slide(w); return x.start.filter((v, i) => v !== i).length >= at(l, 4, 5, 7, 8, 8) ? x : null; },
  laser(l, r) {
    const m = at(l, 4, 6, 8, 10, 12), cells = some(25, m, r), d: Data = { row: r(5), mirrors: cells.sort((a, b) => a - b), gems: [] }, p = range(m).map(() => r(2)), path = beam(d, p).path.filter(([x, y]) => x >= 0 && y >= 0 && x < 5 && y < 5).map(([x, y]) => y * 5 + x);
    if (new Set(path.filter(c => cells.includes(c))).size < at(l, 3, 4, 6, 7, 8)) return null; const free = [...new Set(path.filter(c => !cells.includes(c)))], g = at(l, 1, 2, 3, 3, 4); if (free.length < g + 1) return null;
    d.gems = [free[free.length - 1], ...shuffle(free.slice(1, -1), r)].slice(0, g); const start = range(m).map(() => r(2)), x = laser(d, start); return x.ok(start) || (solve(x, start)?.length ?? 0) < at(l, 2, 2, 3, 4, 4) ? null : x;
  },
  stroke(l, r) {
    const pts = range(9).map(i => [(i % 3 - 1) * .44 + (r(13) - 6) / 100, (1 - Math.floor(i / 3)) * .38 + (r(13) - 6) / 100] as [number, number]), lines: number[][] = []; let v = r(9); const seen = new Set([v]);
    for (let k = at(l, 5, 8, 11, 14, 17); k > 0; k--) { const c = range(9).filter(b => b !== v && Math.abs(b % 3 - v % 3) < 2 && Math.abs(Math.floor(b / 3) - Math.floor(v / 3)) < 2 && !lines.some(e => e.includes(v) && e.includes(b))); if (!c.length) return null; const b = c[r(c.length)]; lines.push([v, b]); seen.add(b); v = b; }
    if (seen.size < at(l, 4, 6, 7, 9, 9)) return null; const ids = shuffle([...seen], r); return stroke(ids.map(i => pts[i]), shuffle(lines, r).map(e => e.map(i => ids.indexOf(i))));
  },
  scale(l, r) { const n = at(l, 3, 4, 5, 6, 7), w = some(at(l, 6, 9, 13, 17, 24), n, r).map(v => v + 1), t = w.reduce((a, b) => a + b); if (t % 2) return null; let c = 0; for (let m = 0; m < 1 << n; m++) if (w.reduce((a, v, i) => a + (m >> i & 1 ? v : 0), 0) === t / 2) c++; return c === 2 ? scale(w) : null; },
  bells(l, r) { const n = at(l, 4, 4, 5, 5, 6), t: number[] = []; for (let i = 0; i < at(l, 4, 5, 7, 9, 11); i++) { let v = r(n); if (v === t[i - 1]) v = (v + 1) % n; t.push(v); } return bells(t, n); },
  levers(l, r) {
    const n = at(l, 3, 4, 5, 6, 6), lie = l === 5 ? 1 : 0, x = range(n).map(() => r(2)), says: Say[] = [], worlds = range(1 << n).map(m => range(n).map(i => m >> i & 1)), pool: Say[] = [];
    for (const i of range(n)) for (const j of range(n)) if (i < j) pool.push({ text: `${ORD[i]}와 ${ORD[j]}는 같은 곳을 본다`, ok: p => p[i] === p[j] }, { text: `${ORD[i]}와 ${ORD[j]}는 서로 다르다`, ok: p => p[i] !== p[j] }, { text: `${ORD[i]}나 ${ORD[j]}는 하늘을 본다`, ok: p => p[i] + p[j] > 0 }); else if (i > j && l > 2) pool.push({ text: `${ORD[i]}가 위라면 ${ORD[j]}는 아래다`, ok: p => !(p[i] && p[j]) });
    if (l < 3) for (const i of range(n)) pool.push({ text: `${ORD[i]}는 ${x[i] ? '하늘' : '땅'}을 본다`, ok: p => p[i] === x[i] }); const up = x.reduce((a, b) => a + b); pool.push({ text: `하늘을 보는 것은 모두 ${['없다', '하나다', '둘이다', '셋이다', '넷이다', '다섯이다', '여섯이다'][up]}`, ok: p => p.reduce((a, b) => a + b) === up });
    const fits = (s: Say[]) => worlds.filter(p => s.filter(q => !q.ok(p)).length === lie).length, mix = shuffle(pool, r);
    if (lie) { const lines = [...mix.filter(q => q.ok(x)).slice(0, 5 + r(2)), mix.find(q => !q.ok(x))!]; if (fits(lines) !== 1) return null; says.push(...shuffle(lines, r)); }
    else { for (const q of mix) if (q.ok(x) && fits([...says, q]) < fits(says)) says.push(q); for (let i = says.length - 1; i >= 0; i--) if (fits(says.filter((_, k) => k !== i)) === 1) says.splice(i, 1); if (says.length < at(l, 2, 3, 4, 5, 6) || says.length > 6) return null; }
    const off = some(n, Math.ceil((n + 1) / 2), r), start = x.map((v, i) => (off.includes(i) ? 1 - v : v)), y = levers(says, start, lie); return y.ok(start) ? null : y;
  },
  jugs: (l, r) => jugs(at(l, [[4, 3, 1]], [[6, 5, 1], [6, 4, 1]], [[8, 5, 3]], [[10, 7, 3]], [[12, 7, 5], [14, 9, 5]])[r(at(l, 1, 1, 1, 1, 2))]),
  pipes(l, r) {
    const n = at(l, 3, 4, 4, 5, 5), m = Array<number>(n * n).fill(0), seen = [0]; while (seen.length < n * n) { const i = seen[r(seen.length)], d = r(4), x = i % n + [0, 1, 0, -1][d], y = Math.floor(i / n) + [-1, 0, 1, 0][d], j = y * n + x; if (x < 0 || y < 0 || x >= n || y >= n || seen.includes(j)) continue; m[i] |= 1 << d; m[j] |= 1 << (d + 2) % 4; seen.push(j); }
    if (m.filter(v => [1, 2, 4, 8].includes(v)).length > n * n * .4 || m.includes(15)) return null; const x = pipes(n, m, m.map(() => r(4))); return x.ok(x.start) ? null : x;
  },
  ice(l, r) {
    const n = at(l, 5, 6, 6, 7, 8), want = at(l, 4, 6, 8, 10, 12);
    for (let k = 0; k < 400; k++) { const w = some(n * n, Math.round(n * n * at(l, .2, .22, .24, .24, .22)), r), from = r(n * n); if (w.includes(from)) continue; const d: Data = { n, walls: w, goal: -1 }, far = new Map([[from, 0]]); for (const [v, c] of far) for (const q of range(4)) { const u = roll(d, v, q); if (!far.has(u)) far.set(u, c + 1); } const [goal, c] = [...far].pop()!; if (c >= want) { d.goal = goal; return ice(d, from); } }
    return null;
  },
  hanoi: (l, r) => { const n = at(l, 3, 3, 4, 4, 5), x = hanoi(l % 2 ? range(n).map(() => 0) : [...range(n - 1).map(() => r(3)), r(2)]); return (solve(x, x.start)?.length ?? 0) >= at(l, 7, 5, 15, 11, 31) ? x : null; },
  rings(l, r) { const n = at(l, 2, 3, 3, 4, 4), links = range(n).map(i => [[i, 1], ...(i > 0 ? [[i - 1, 1]] : []), ...(l > 3 && i < n - 1 && i % 2 ? [[i + 1, -1]] : [])] as [number, number][]), x = rings(links, range(n).map(() => 0)); let p = x.start; for (const i of range(n)) for (let k = 2 + r(8); k > 0; k--) p = x.act(p, i * 2); return p.some(v => v === 0) ? null : rings(links, p); },
  sudoku(l, r) {
    const n = l > 4 ? 6 : 4, box: [number, number] = l > 4 ? [3, 2] : [2, 2], [w, h] = box, rows = shuffle(range(n / h), r).flatMap(b => shuffle(range(h), r).map(k => b * h + k)), cols = shuffle(range(n / w), r).flatMap(b => shuffle(range(w), r).map(k => b * w + k)), nums = shuffle(range(n), r);
    const ans = rows.flatMap(y => cols.map(x => nums[(w * (y % h) + Math.floor(y / h) + x) % n] + 1)), fixed = ans.map(() => true); if (!sudokuFine(ans, n, box)) return null;
    const count = (p: number[]): number => { let best = -1, opts: number[] = []; for (const i of range(n * n)) if (!p[i]) { const o = range(n).map(v => v + 1).filter(v => { const q = [...p]; q[i] = v; return sudokuFine(q, n, box); }); if (best < 0 || o.length < opts.length) { best = i; opts = o; } if (!o.length) return 0; } if (best < 0) return 1; let c = 0; for (const v of opts) { const q = [...p]; q[best] = v; c += count(q); if (c > 1) return 2; } return c; };
    let left = at(l, 5, 7, 9, 11, 20); for (const i of shuffle(range(n * n), r)) { if (!left) break; fixed[i] = false; if (count(ans.map((v, k) => (fixed[k] ? v : 0))) === 1) left--; else fixed[i] = true; } return left > 1 ? null : sudoku(n, box, ans, fixed, some(8, n, r));
  },
  mind(l, r) { const len = at(l, 3, 3, 3, 4, 4), k = at(l, 4, 5, 6, 6, 8), c = some(k, len, r); return c.filter((v, i) => v === i).length > 1 ? null : mind(c, some(8, k, r)); },
  sums(l, r) {
    const n = l > 3 ? 4 : 3, x = range(n).map(() => 1 + r(9)), eq = (i: number, op: 0 | 1 | 2, j: number): Eq => ({ i, op, j, v: op === 0 ? x[i] + x[j] : op === 1 ? x[i] - x[j] : x[i] * x[j] });
    const eqs = at(l, [eq(0, 0, 0), eq(0, 0, 1), eq(1, 0, 2)], [eq(0, 0, 1), eq(1, 0, 2), eq(0, 0, 2)], [eq(0, 2, 1), eq(1, 0, 2), eq(0, 1, 2)], [eq(0, 2, 1), eq(1, 0, 2), eq(2, 2, 3), eq(0, 1, 3)], [eq(0, 2, 1), eq(2, 2, 3), eq(0, 0, 2), eq(1, 1, 3)]);
    if (eqs.some(e => e.v < 0) || new Set(x).size < n) return null; let c = 0; for (let m = 0; m < 10 ** n; m++) if (eqs.every(e => eqOk(e, range(n).map(i => Math.floor(m / 10 ** i) % 10)))) c++; return c === 1 ? sums(shuffle(eqs, r), x, some(8, n, r)) : null;
  },
};
export const KINDS = Object.keys(make);
export function generate(id: string, level: number, r: Rnd): Rule { for (let k = 0; k < 5000; k++) { const x = make[id](level, r); if (x) return x; } throw new Error(`${id} ${level} 문제를 못 만들었다`); }
