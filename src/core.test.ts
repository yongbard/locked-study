import { expect, test } from 'vitest';
import { CODE, HINTS, TIME, check, load, newState, turnRing } from './core';

test('바깥 고리부터 맞추면 풀리고, 처음부터 끝까지 순서대로 진행된다', () => {
  const s = newState();
  expect(check(s)).toBe(false);
  for (const i of [2, 1, 0]) { expect(s.rings[i]).not.toBe(0); turnRing(s, i, -s.rings[i]); } // 세 고리 모두 손이 가야 한다
  expect(s.rings).toEqual([0, 0, 0]);
  expect(check(s)).toBe(true);
  s.hour = TIME.hour; s.minute = TIME.minute;
  expect(check(s)).toBe(false); // 태엽을 안 꽂으면 안 풀린다
  s.wound = true;
  expect(check(s)).toBe(true);
  s.wheels = [...CODE];
  expect(check(s)).toBe(true);
  expect(s.stage).toBe(3);
  expect(check(s)).toBe(false);
});
test('저장값이 깨졌으면 버린다', () => {
  expect(load(null)).toBeNull();
  expect(load('{')).toBeNull();
  expect(load(JSON.stringify({ ...newState(), rings: [1, 2] }))).toBeNull();
  expect(load(JSON.stringify({ ...newState(), stage: 9 }))).toBeNull();
  expect(load(JSON.stringify(newState()))).toEqual(newState());
});
test('다른 방의 저장값', () => {
  const s = newState(3); expect(load(JSON.stringify(s), 3)).toEqual(s);
  s.p[0] = [1, 2, 0]; expect(load(JSON.stringify(s), 3)).toEqual(s);
  s.p[1] = [0]; expect(load(JSON.stringify(s), 3)).toBeNull();
  expect(load(JSON.stringify(newState(2)), 4)).toBeNull();
});
test('단계마다 힌트가 있다', () => expect(HINTS.slice(0, 5).every(h => h.length > 0)).toBe(true));
