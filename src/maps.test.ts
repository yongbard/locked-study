import { expect, test } from 'vitest';
import { MAPS, has, items, loadPlay, newPlay, rulesOf } from './maps';
import { nextMove } from './rules';
test.each(MAPS.map(m => [m.name, m] as const))('%s: 갈 수 있는 곳만 다니며 끝까지 풀린다', (_n, m) => {
  const s = newPlay(m, 4242), ids = m.stations.map(x => x.id), zones = new Set([0]), log: string[] = []; expect(new Set(ids).size).toBe(ids.length);
  for (const n of [...m.stations.flatMap(x => x.needs ?? []), ...m.gates.flatMap(g => g.needs)]) expect(ids).toContain(n);
  for (let k = 0; k < 60 && !s.solved.every(Boolean); k++) {
    for (const g of m.gates) if (zones.has(g.zone) && has(m, s, g.needs)) { zones.add(g.to); s.seen = [...zones]; }
    const i = m.stations.findIndex((x, j) => !s.solved[j] && x.id !== m.last && zones.has(x.zone) && has(m, s, x.needs)), j = i < 0 ? ids.indexOf(m.last) : i;
    expect(has(m, s, m.stations[j].needs)).toBe(true);
    // 자물쇠는 단서가 모두 보일 수 있을 때에만 풀 수 있다
    if (m.stations[j].kind === 'code' || m.stations[j].kind === 'scope') { const cs = m.clues.filter(c => c.of === ids[j]); expect(cs.map(c => c.i).sort()).toEqual([...Array(m.stations[j].len ?? 1).keys()]); for (const c of cs) { expect(zones.has(c.zone)).toBe(true); expect(c.show === 'dark' || has(m, s, c.show)).toBe(true); } }
    s.solved[j] = true; log.push(ids[j]); expect(items(m, s).length).toBeLessThan(5);
  }
  expect(s.solved.every(Boolean)).toBe(true); expect(log.at(-1)).toBe(m.last); expect(items(m, s)).toEqual([]);
});
test('저장: 같은 씨앗이면 같은 문제, 망가진 저장은 버린다', () => {
  for (const m of MAPS) { const s = newPlay(m, 77); expect(rulesOf(m, 77).map(r => r.start)).toEqual(s.p); const a = nextMove(rulesOf(m, 77)[0], s.p[0])!; s.p[0] = rulesOf(m, 77)[0].act(s.p[0], a); expect(loadPlay(JSON.stringify(s), m)).toEqual(s); s.p[1] = [999]; expect(loadPlay(JSON.stringify(s), m)).toBeNull(); expect(loadPlay('{"seed":1}', m)).toBeNull(); }
});
test('어느 씨앗이든 문제가 만들어지고 답이 처음부터 맞아 있지 않다', () => { for (const m of MAPS) for (let k = 0; k < 40; k++) for (const [i, r] of rulesOf(m, k * 104729 + 3).entries()) expect(r.ok(r.start), m.stations[i].id).toBe(false); }, 60000);
