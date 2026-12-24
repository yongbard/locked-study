// 첫째 방 퍼즐 규칙과 저장. 화면(three)은 모른다.
import { ROOMS } from './rules';
export type Stage = 0 | 1 | 2 | 3 | 4 | 5; // 고리 / 시계 / 기호 / 조각 / 열쇠 집기 / 탈출
export interface State {
  stage: Stage;
  rings: number[];      // 안쪽부터 0~11 (30도 단위), 모두 0 이면 풀림
  hasWinder: boolean;   // 태엽 열쇠를 집었나
  wound: boolean;       // 시계에 꽂았나
  hour: number;         // 0~11
  minute: number;       // 0~55, 5분 단위
  wheels: number[];     // 기호 번호 0~7
  hints: number;
  hintLevel: number;    // 지금 단계에서 본 힌트 수
  seconds: number;
  // 2 ~ 4번째 방: 면마다(앞, 오른쪽, 뒤, 왼쪽). stage 는 0 에서 다 풀면 바로 4 가 된다
  solved: boolean[];
  p: number[][];
  lv: number[];         // 면마다 본 힌트 수
}
export const GLYPHS = ['sun', 'moon', 'star', 'eye', 'wave', 'leaf', 'peak', 'glass'] as const;
export const TIME = { hour: 7, minute: 20 };
export const CODE = [1, 3, 5, 2]; // 앞, 오른쪽, 뒤, 뚜껑에 야광으로 숨어 있다

export const newState = (room = 1): State => ({
  stage: 0, rings: [2, 8, 3], hasWinder: false, wound: false, hour: 0, minute: 0,
  wheels: [0, 0, 0, 0], hints: 0, hintLevel: 0, seconds: 0,
  solved: [false, false, false, false], p: (ROOMS[room] ?? []).map(r => r.start), lv: [0, 0, 0, 0],
});
export const mod = (n: number, m: number) => ((n % m) + m) % m;

/** 고리 i 를 돌리면 바로 안쪽 고리도 같이 돈다. 바깥부터 맞추면 풀린다. */
export const ringsMovedBy = (i: number) => (i > 0 ? [i, i - 1] : [i]);
export function turnRing(s: State, i: number, steps: number) {
  for (const k of ringsMovedBy(i)) s.rings[k] = mod(s.rings[k] + steps, 12);
}

/** 풀렸으면 다음 단계로 넘기고 true */
export function check(s: State): boolean {
  const ok =
    s.stage === 0 ? s.rings.every(r => r === 0) :
    s.stage === 1 ? s.wound && s.hour === TIME.hour && s.minute === TIME.minute :
    s.stage === 2 ? s.wheels.every((w, i) => w === CODE[i]) : false;
  if (ok) advance(s);
  return ok;
}
export function advance(s: State) {
  s.stage = Math.min(5, s.stage + 1) as Stage;
  s.hintLevel = 0;
}

export const HINTS: string[][] = [
  ['상자 오른쪽 면을 눌러 가까이 간 뒤 고리를 돌려 보세요. 새겨진 그림이 어긋나 있습니다.',
    '고리를 돌리면 바로 안쪽 고리도 같이 돕니다. 어느 고리부터 맞춰야 할까요?',
    '바깥 고리 → 가운데 고리 → 안쪽 고리 순서로 맞추면 나무가 완성됩니다.'],
  ['서랍에서 나온 태엽 열쇠를 집어 시계 아래쪽 구멍에 꽂으세요.',
    '글귀의 「이 방의 시간」은 벽에 걸린 시계입니다. 벽시계를 눌러 보세요.',
    '짧은바늘은 7과 8 사이, 긴바늘은 4. 7시 20분입니다.'],
  ['글귀대로 빛을 없애 보세요. 방의 불은 책상 위 램프입니다.',
    '램프를 끄고 상자를 한 바퀴 돌려 보면 빛나는 기호가 네 개 있습니다. 옆의 점 개수가 순서입니다.',
    '앞면 달, 오른쪽 면 눈, 뒷면 잎, 뚜껑 별. 왼쪽부터 달 · 눈 · 잎 · 별입니다.'],
  ['떠오른 조각은 움직이지 않습니다. 움직일 것은 보는 자리입니다.',
    '물러난 상태에서 끌어 둘러보세요. 조각이 밝아질수록 가까워진 것입니다. 상자의 오른쪽 면과 뒷면 사이로 가 보세요.',
    '오른쪽 면과 뒷면 사이 모서리 쪽에서, 살짝 내려다보는 높이로 맞추면 열쇠 모양이 됩니다.'],
  ['완성된 열쇠를 누르세요.'],
  [],
];

const key = (room: number) => (room === 1 ? 'locked-study-v1' : `locked-study-r${room}`), DONE = 'locked-study-done';
export function load(raw: string | null, room = 1): State | null {
  try {
    const s = JSON.parse(raw ?? 'null');
    const ints = (a: unknown, n: number, max: number) => Array.isArray(a) && a.length === n && a.every(v => Number.isInteger(v) && v >= 0 && v < max);
    const ok = s && Number.isInteger(s.stage) && s.stage >= 0 && s.stage < 5 && ints(s.rings, 3, 12) && ints(s.wheels, 4, 8) &&
      ints([s.hour, s.minute], 2, 60) && s.hour < 12 && [s.hints, s.hintLevel, s.seconds].every(v => Number.isFinite(v) && v >= 0);
    if (!ok) return null;
    const o: State = { ...newState(room), ...s }, rules = ROOMS[room] ?? [];
    const fine = o.p.length === rules.length && rules.every((r, i) => ints(o.p[i], r.id === 'stroke' ? o.p[i].length : r.start.length, 40)) && o.solved.length === 4 && ints(o.lv, 4, 99);
    return fine ? o : null;
  } catch { return null; }
}
// 저장소가 막힌 브라우저(사생활 보호 모드)에서도 게임은 돌아야 한다
export const store = {
  get: (room: number) => { try { return load(localStorage.getItem(key(room)), room); } catch { return null; } },
  set: (room: number, s: State) => { try { localStorage.setItem(key(room), JSON.stringify(s)); } catch { /* 저장만 안 됨 */ } },
  clear: (room: number) => { try { localStorage.removeItem(key(room)); } catch { /* 저장만 안 됨 */ } },
  done: (): number[] => { try { const a = JSON.parse(localStorage.getItem(DONE) ?? '[]'); return Array.isArray(a) ? a : []; } catch { return []; } },
  finish: (room: number) => { try { localStorage.setItem(DONE, JSON.stringify([...new Set([...store.done(), room])])); } catch { /* 저장만 안 됨 */ } },
};
