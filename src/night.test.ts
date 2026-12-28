import { expect, test } from 'vitest';
import { ANIMALS, BOXES, CARDS, DAYS, FARE, HOLES, JUMP, LINE_A, LINE_B, LOST, PHOTOS, SNACK, STICKY, STOPS, TAPE, THINGS, TODAY, at, bag, cost, has, here, load, nextJump, newPlay, open, papers, shelf, solved, state, thing } from './night';
import { doorWave } from './sound';

const ans = (id: string) => { const d = thing(id).device!; return d.k === 'wheels' ? d.ans.map((a, i) => d.faces[i][a]).join('') : d.k === 'keys' ? d.ans.map(a => d.labels[a]).join('') : ''; };
const perms = <T,>(a: T[]): T[][] => (a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(r => [x, ...r])));

test('처음부터 끝까지 풀리고, 자물쇠마다 필요한 서류를 먼저 얻는다', () => {
  const s = newPlay(), log: string[] = []; expect(new Set(THINGS.map(t => t.id)).size).toBe(THINGS.length);
  for (const t of THINGS) { expect((t.needs ?? []).length, t.id).toBe((t.lack ?? []).length); for (const n of [...(t.needs ?? []), ...(t.gives ?? []).map(g => g[1])]) expect(thing(n), n).toBeTruthy(); if (t.device) { expect(t.hints?.length, t.id).toBe(3); expect(t.clues?.length, t.id).toBeGreaterThan(0); expect(solved(t.device, state(s, t)), t.id).toBe(false); if (t.device.k === 'wheels') { t.device.ans.forEach((a, i) => { expect(a, t.id).toBeGreaterThanOrEqual(0); expect(new Set((t.device as { faces: string[][] }).faces[i]).size).toBe((t.device as { faces: string[][] }).faces[i].length); }); } } }
  for (let k = 0; k < 200 && !has(s, ['pclock']); k++) {
    const known = [...papers(s), ...s.done], j = nextJump(s), ready = open(s).filter(t => (t.clues ?? []).every(c => known.includes(c)));
    if (ready.length) { const t = ready[0]; s.done.push(t.id); log.push(t.id); expect(bag(s).length).toBeLessThan(6); continue; }
    expect(j, '막힘: ' + open(s).map(t => t.id) + ' / ' + log).toBeTruthy(); for (const c of j!.clues) expect(known, c).toContain(c); s.seen.push(j!.era); log.push('→' + j!.era);
  }
  expect(has(s, ['pclock'])).toBe(true); expect(bag(s)).toEqual([]); expect(THINGS.filter(t => !t.quiet && !s.done.includes(t.id)).map(t => t.id)).toEqual([]);
  expect(log.indexOf('→1')).toBeLessThan(log.indexOf('→2')); expect(log.indexOf('→2')).toBeLessThan(log.indexOf('→3'));
});
test('눌렀을 때 할 일이 어느 해에나 있다', () => { const s = newPlay(); s.zone = 1; for (const era of [0, 1, 2, 3]) { s.era = era; for (const spot of ['bench', 'board', 'notice', 'phone', 'kiosk', 'till', 'plant', 'boxes', 'desk', 'gate']) if (!(era === 1 && spot === 'boxes')) expect(at(s, spot), `${era} ${spot}`).toBeTruthy(); expect(THINGS.filter(t => here(s, t)).every(t => t.papers || t.say || t.cut)).toBe(true); } });

test('서랍: 접수 대장의 맨 아랫줄이 답이고, 시각과 꼬리표 번호의 순서가 같다', () => { const l = LOST.filter(l => l[3]).sort((a, b) => a[3].localeCompare(b[3])).map(l => l[2]); expect(l.at(-1)).toBe(ans('drawer')); expect(l).toEqual([...l].sort()); });
test('처음에는 지시서, 접수 대장, 서랍만 할 수 있고, 손잡이를 얻으면 셔터부터 열 수 있다', () => { const s = newPlay(); expect(open(s).map(t => t.id)).toEqual(['order', 'ledger', 'drawer']); s.done = ['drawer', 'cabinet']; expect(open(s).map(t => t.id)).toContain('shutter'); s.done.push('shutter'); s.seen.push(1); expect(open(s).map(t => t.id)).not.toContain('return1'); expect(nextJump({ ...s, seen: [0] })).toBeUndefined(); });
test('열쇠함: 노선도를 따라간 세 역', () => {
  const express = LINE_A.filter(x => x[1]).map(x => x[0]), a = express[express.indexOf('새벽') + 2], b = LINE_B.map(x => x[0]), i = b.indexOf(a); expect([a, b[i - 2], b[b.length - 2]].join('')).toBe(ans('cabinet')); expect(STOPS).toContain(a);
});
test('사물함: 연도 순서로 기차가 간 쪽', () => expect([...PHOTOS].sort((a, b) => a[0] - b[0]).map(p => '▲▶▼◀'[p[2]]).join('')).toBe(ans('locker')));
test('진열장: 달력에서 이은 모양이 숫자다', () => {
  // 3x3 격자에서 지나는 변의 모음을 일곱 조각 숫자와 견준다
  const seg = (path: number[]) => { const q = path.map(d => [(d - 1) % 7, Math.floor((d - 1) / 7)]), x0 = Math.min(...q.map(v => v[0])), y0 = Math.min(...q.map(v => v[1])), on = new Set<string>(); q.slice(1).forEach(([x, y], i) => { const [a, b] = q[i]; if (y === b) on.add(`h${y - y0}`); else for (let k = Math.min(y, b); k < Math.max(y, b); k++) on.add(`v${x - x0 ? 1 : 0}${k - y0}`); }); return [...on].sort().join(); };
  const digit: Record<string, string> = { '0': 'h0,h2,v00,v01,v10,v11', '3': 'h0,h1,h2,v10,v11', '2': 'h0,h1,h2,v01,v10', '7': 'h0,v10,v11' }; expect(DAYS.map(d => Object.keys(digit).find(k => digit[k] === seg(d))).join('')).toBe(ans('case'));
});
test('매점: 값은 하나로 정해진다', () => { const ok: number[] = []; for (let 빵 = 10; 빵 < 460; 빵 += 10) for (let 우유 = 10; 우유 < 360; 우유 += 10) for (let 사탕 = 10; 사탕 < 460; 사탕 += 10) if (SNACK.every(l => cost(l, { 빵, 우유, 사탕 }) === cost(l))) ok.push(cost(TODAY, { 빵, 우유, 사탕 })); expect(ok).toEqual([Number(ans('register'))]); });
test('장난감 상자: 순서는 하나뿐이다', () => { const ok = perms(ANIMALS).filter(p => p[0] === '코끼리' && p[4] === '오리' && p.indexOf('토끼') !== p.indexOf('코끼리') + 1 && p.indexOf('곰') === p.indexOf('말') - 1); expect(ok.map(p => p.join(''))).toEqual([ans('toybox')]); });
test('보관함: 맞는 칸은 하나뿐이다', () => { const ok = BOXES.map((_, i) => i).filter(i => i >= 4 && BOXES[i - 4] === '눈사람' && i % 4 > 0 && BOXES[i - 1] === '고장' && i % 4 < 3 && BOXES[i + 1] === '하트'); expect(ok.length).toBe(1); expect(String(ok[0] + 1).padStart(2, '0') + new Date(2001, 2, 0).getDate()).toBe(ans('lockers')); });
test('매표소: 석 장이 모두 뚫린 칸은 넷이고, 두 장으로는 모자라다', () => { const both = (...l: number[][]) => l[0].filter(h => l.every(x => x.includes(h))).sort((a, b) => a - b); expect(both(...HOLES).map(i => FARE[i]).join('')).toBe(ans('till')); for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) expect(both(HOLES[a], HOLES[b]).length).toBeGreaterThan(4); expect(FARE.length).toBe(25); });
test('방송: 테이프를 뒤집은 가락', () => expect((thing('chime').device as { ans: number[] }).ans).toEqual([...TAPE].reverse()));
test('서류함: 틀린 쪽지의 첫 글자', () => expect(STICKY.filter(([a, b]) => a !== b).sort((a, b) => a[2] - b[2]).map(x => x[1][0]).join('')).toBe(ans('files')));
test('여행 가방: 보낸 해 순서의 소인', () => { expect([...CARDS].sort((a, b) => a[1] - b[1]).map(c => c[0]).join('')).toBe(ans('suitcase')); });
test('시계: 꼬리표가 말하는 시각', () => {
  const line = (t: number) => { const m = (t % 12) * 30, h = t * 2.5; return Math.abs(((m - h) % 360 + 540) % 360 - 180); }; // 두 바늘 사이 각
  let best = 73; for (let t = 73; t < 84 + 6; t++) if (line(t) > line(best)) best = t; expect(best).toBe(JUMP[0].ans);
  expect(6 * 60 - 25 + 20).toBe(JUMP[1].ans * 5); expect(JUMP[2].ans * 5).toBe(720 - (8 * 60 + 20)); expect((thing('pclock').device as { ans: number }).ans * 5).toBe(6 * 60 - 25 + 10);
});
test('저장: 그대로 되살리고, 망가진 것은 버린다', () => { const s = newPlay(); s.done = ['order', 'ledger']; s.p.drawer = [1, 2, 3, 4]; s.p.locker = [1]; expect(load(JSON.stringify(s))).toEqual(s); expect(load(JSON.stringify({ ...s, p: { drawer: [1, 2, 3, 40] } }))).toBeNull(); expect(load(JSON.stringify({ ...s, done: ['없는 것'] }))).toBeNull(); expect(load('{"zone":0}')).toBeNull(); });

test('서류 목록: 빠지는 서류가 없고, 아직 쓸 서류는 다 쓴 칸에 없다', () => {
  const s = newPlay();
  for (let k = 0; k < 200; k++) {
    const l = shelf(s); expect([...l.now.flatMap(g => g.ids), ...l.used].sort()).toEqual([...papers(s)].sort());
    for (const t of THINGS) if (!s.done.includes(t.id)) for (const c of t.clues ?? []) expect(l.used, `${t.id} 에 쓸 ${c}`).not.toContain(c);
    const t = open(s).find(t => (t.clues ?? []).every(c => papers(s).includes(c) || s.done.includes(c))), j = nextJump(s); if (t) s.done.push(t.id); else if (j) s.seen.push(j.era); else break;
  }
  expect(s.done).toContain('pclock'); expect(shelf(s).now).toEqual([]);
  expect(load(JSON.stringify({ ...s, read: undefined }))!.read).toEqual(papers(s));
});
test('문소리가 찢어지지 않는다', () => { const d = doorWave(44100), m = d.reduce((a, v) => Math.max(a, Math.abs(v)), 0); expect(m).toBeGreaterThan(.3); expect(m).toBeLessThan(1); });
