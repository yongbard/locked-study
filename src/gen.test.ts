import { expect, test } from 'vitest';
import { KINDS, generate, random } from './gen';
import { nextMove, solve } from './rules';
// 퍼즐 × 난이도 × 씨앗: 만들어지고, 처음엔 안 풀려 있고, 힌트의 다음 수만 따라가면 풀린다
test.each(KINDS.flatMap(k => [1, 2, 3, 4, 5].map(l => [k, l] as const)))('%s 난이도 %i', (k, l) => {
  let slow = 0, len = 0; const N = 12;
  for (let s = 1; s <= N; s++) {
    const t = performance.now(), r = generate(k, l, random(s * 977 + l)); slow = Math.max(slow, performance.now() - t);
    let p = r.start, n = 0; expect(r.ok(p)).toBe(false);
    const way = r.next ? null : solve(r, p); if (!r.next) expect(way).not.toBeNull();
    while (!r.ok(p)) { const a = way ? way[n] : nextMove(r, p)!; expect(r.moves(p)).toContain(a); expect(r.name(a, p)).not.toMatch(/undefined|NaN/); p = r.act(p, a); expect(++n).toBeLessThan(400); }
    len += n;
  }
  process.stdout.write(`GEN ${k} ${l} 평균 ${(len / N).toFixed(1)}수, 만들기 최대 ${slow.toFixed(0)}ms\n`); expect(slow).toBeLessThan(3000);
}, 60000);
