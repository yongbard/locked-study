import { expect, test } from 'vitest';
import { PIPES, ROOMS, nextMove, solve } from './rules';
const all = Object.values(ROOMS).flat();
test('방마다 퍼즐 넷, 모두 12개', () => expect(all.map(r => r.id)).toHaveLength(12));
test.each(all.map(r => [r.id, r] as const))('%s: 처음엔 안 풀려 있고, 힌트의 다음 수만 따라가면 풀린다', (_id, r) => {
  let p = r.start, n = 0; expect(r.ok(p)).toBe(false);
  if (r.next) for (; !r.ok(p); n++) { expect(n).toBeLessThan(60); const a = nextMove(r, p)!; expect(r.moves(p)).toContain(a); p = r.act(p, a); }
  else { const way = solve(r, p)!; expect(way).not.toBeNull(); for (const a of way) { expect(r.moves(p)).toContain(a); expect(r.name(a, p)).not.toMatch(/undefined|NaN/); p = r.act(p, a); n++; } }
  expect(r.ok(p)).toBe(true); expect(n).toBeGreaterThanOrEqual(4); expect(r.hints.length).toBe(2);
  console.log(r.id, n + '수');
});
test('레버와 거울과 천칭은 답이 하나뿐이다', () => {
  for (const [id, base, want] of [['levers', 2, 1], ['laser', 2, 1], ['scale', 3, 2]] as const) { // 천칭은 좌우를 바꾼 것까지 둘
    const r = all.find(x => x.id === id)!, n = r.start.length; let c = 0;
    for (let b = 0; b < base ** n; b++) if (r.ok(r.start.map((_, i) => Math.floor(b / base ** i) % base))) c++;
    expect(c, id).toBe(want);
  }
});
test('물길은 다 맞추면 이어진다', () => expect(all.find(r => r.id === 'pipes')!.ok(PIPES.map(() => 0))).toBe(true));
