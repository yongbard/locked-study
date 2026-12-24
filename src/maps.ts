// 큰 맵 다섯 개의 내용: 장소, 퍼즐 자리, 잠긴 순서, 단서. 화면(three)은 모른다.
import { generate, random, shuffle } from './gen';
import { GLYPH_NAME, code, range, scope, type Rule } from './rules';

export type Mount = 'box' | 'wall' | 'stone' | 'iron' | 'wood';
export interface Station {
  id: string; kind: string; zone: number; name: string; at: [number, number, number]; yaw: number; tilt: number; mount: Mount;
  box?: number;       // 회전판 위 상자의 번호. 이때 yaw 는 상자의 면
  needs?: string[];   // 먼저 풀어야 하는 퍼즐
  lack?: string;      // 아직 잠겨 있을 때 하는 말
  gives?: string;     // 풀면 얻는 물건
  then?: string;      // 풀었을 때 덧붙이는 말
  text?: string[]; plate?: string; clue?: string; len?: number; // code 전용: 바퀴 위 글, 글귀, 힌트, 바퀴 수
}
/** 무늬 단서. of 의 i 번째 바퀴의 답을 보여 준다. show: 'dark' 는 불을 꺼야, 배열은 그 퍼즐들을 풀어야 보인다 */
export interface Clue { zone: number; at: [number, number, number]; yaw: number; of: string; i: number; dots: boolean; show: 'dark' | string[]; size?: number }
export interface Gate { zone: number; to: number; at: [number, number, number]; yaw: number; name: string; needs: string[]; lack: string }
export interface MapDef {
  level: number; name: string; grade: string; lead: string; hello: string; end: string; zones: string[]; stations: Station[]; clues: Clue[]; gates: Gate[]; last: string;
  exit: { at: [number, number, number]; yaw: number }; // 첫 구역에 있는 나가는 문
}
const RAD = Math.PI / 180;
/** 방 가운데를 바라보게 둘러 세운다. deg 0 은 앞(-z), 양수는 왼쪽으로 돈다 */
const around = (deg: number, r: number, mount: Mount, y = mount === 'wall' ? 1 : -.7) => ({ at: [-Math.sin(deg * RAD) * r, y, -Math.cos(deg * RAD) * r] as [number, number, number], yaw: deg * RAD, tilt: mount === 'wall' ? 0 : .5, mount });
const wall = (x: number, z: number, deg: number, y = 1) => ({ at: [x, y, z] as [number, number, number], yaw: deg * RAD, tilt: 0, mount: 'wall' as const });
const desk = (x: number, z: number, deg: number, mount: Mount = 'iron', y = -.7) => ({ at: [x, y, z] as [number, number, number], yaw: deg * RAD, tilt: .5, mount });

const BOX = ['코끼리 상자', '오리 상자', '목마 상자'], SIDE = ['앞', '오른쪽', '뒤', '왼쪽'];
const boxed = (box: number, kinds: string[]): Station[] => kinds.map((kind, f) => ({ id: `b${box}${f}`, kind, zone: 0, name: `${BOX[box]}의 ${SIDE[f]}면`, at: [(box - 1) * 4.4, 0, -3], yaw: f * Math.PI / 2, tilt: 0, mount: 'box', box }));
const faces = (b: number) => range(4).map(f => `b${b}${f}`);

export const MAPS: MapDef[] = [
  {
    level: 1, grade: '입문', name: '인형사의 작업실', lead: '작업대 위의 상자 셋, 장난감 셋.<br>상자를 다 풀면 장난감이 문의 무늬를 알려 준다.', hello: '문이 잠겼다. 작업대 위에 상자가 세 개 있다. 상자를 눌러 다가가고, 끌어서 돌려 보자.', end: '인형사가 남긴 장난감들이 손을 흔든다.',
    zones: ['작업실'], last: 'exit', exit: { at: [8.8, -.4, 2.6], yaw: -90 * RAD }, gates: [],
    stations: [...boxed(0, ['rings', 'lights', 'pipes', 'sudoku']), ...boxed(1, ['slide', 'bells', 'hanoi', 'scale']), ...boxed(2, ['stroke', 'laser', 'jugs', 'ice']),
      { id: 'exit', kind: 'code', zone: 0, name: '문 옆 자물쇠', ...wall(8.7, -1.2, -90), len: 3, text: ['코끼리', '오리', '목마'], plate: '장난감이 답을 알고 있다', clue: '상자 하나의 네 면을 다 풀면 그 위의 장난감이 무늬를 띄웁니다. 바퀴 위에 장난감 이름이 새겨져 있습니다.' }],
    clues: range(3).map(b => ({ zone: 0, at: [(b - 1) * 4.4, 3.95, -3], yaw: 0, of: 'exit', i: b, dots: false, show: faces(b), size: 1.5 })),
  },
  {
    level: 2, grade: '쉬움', name: '유리 온실', lead: '정원사는 온실의 문을 꽃으로 잠갔다.<br>장치를 살리면 시든 화단이 피어난다.', hello: '유리 온실에 갇혔다. 화단이 모두 시들어 있다. 끌어서 둘러보고, 장치를 눌러 다가가자.', end: '활짝 핀 화단 사이로 아침 바람이 들어온다.',
    zones: ['온실'], last: 'exit', exit: { at: [0, -.4, -8.4], yaw: 0 }, gates: [],
    stations: [
      { id: 'pipes', kind: 'pipes', zone: 0, name: '물길', ...around(30, 6.6, 'stone'), then: '화단에 물이 돈다.' },
      { id: 'jugs', kind: 'jugs', zone: 0, name: '물 나누는 병', ...around(60, 6.6, 'stone'), gives: '물뿌리개' },
      { id: 'sudoku', kind: 'sudoku', zone: 0, name: '타일 화단', ...around(90, 6.6, 'stone') },
      { id: 'bells', kind: 'bells', zone: 0, name: '유리 종', ...around(120, 6.6, 'stone') },
      { id: 'lights', kind: 'lights', zone: 0, name: '이슬 판', ...around(150, 6.6, 'stone'), needs: ['jugs'], lack: '바싹 말라 있다. 물뿌리개가 있으면 이슬을 맺게 할 수 있겠다.' },
      { id: 'scale', kind: 'scale', zone: 0, name: '씨앗 천칭', ...around(180, 6.6, 'stone'), gives: '전지가위' },
      { id: 'stroke', kind: 'stroke', zone: 0, name: '덩굴 시렁', ...around(210, 6.6, 'stone'), needs: ['scale'], lack: '덩굴이 뒤엉켜 있다. 자를 것이 필요하다.' },
      { id: 'sums', kind: 'sums', zone: 0, name: '씨앗 장부', ...around(240, 6.6, 'stone') },
      { id: 'levers', kind: 'levers', zone: 0, name: '창문 레버', ...around(270, 6.6, 'stone') },
      { id: 'mind', kind: 'mind', zone: 0, name: '정원사의 궤짝', ...around(300, 6.6, 'stone') },
      { id: 'ice', kind: 'ice', zone: 0, name: '구슬 미로', ...around(330, 6.6, 'stone') },
      { id: 'exit', kind: 'code', zone: 0, name: '온실 문', ...wall(-2.75, -8.2, 0, 1.6), len: 4, plate: '꽃이 핀 자리를 차례로', clue: '화단 뒤에 선 네 팻말의 무늬입니다. 화단이 피어야 보입니다. 무늬 아래 점의 개수가 순서입니다.' }],
    clues: [['bells', 120], ['stroke', 210], ['levers', 270], ['mind', 300]].map(([s, a], i) => ({ zone: 0, at: around(a as number, 8.1, 'wall', 2.3).at, yaw: (a as number) * RAD, of: 'exit', i: [2, 0, 3, 1][i], dots: true, show: [s as string], size: 1.5 })),
  },
  {
    level: 3, grade: '보통', name: '산꼭대기 천문대', lead: '천문학자는 별 하나를 찾다가 사라졌다.<br>렌즈 셋을 모아 망원경을 되살려라.', hello: '둥근 천문대에 갇혔다. 가운데 망원경에는 렌즈가 없다. 벽의 램프로 불을 끄고 켤 수 있다.', end: '산 아래로 새벽이 밝아 온다. 별 하나가 끝까지 남아 있다.',
    zones: ['천문대'], last: 'exit', exit: { at: around(342, 8.1, 'wall', -.4).at, yaw: 342 * RAD }, gates: [],
    stations: [
      { id: 'scope', kind: 'scope', zone: 0, name: '큰 망원경', ...around(0, 5.6, 'iron', -.5), needs: ['laser', 'cabinet', 'mind'], lack: '렌즈가 빠져 있다. 큰 렌즈, 가운데 렌즈, 작은 렌즈가 모두 필요하다.', then: '둥근 천장에 무늬들이 떠올랐다.' },
      { id: 'laser', kind: 'laser', zone: 0, name: '렌즈 가는 틀', ...around(36, 6.4, 'wood'), gives: '큰 렌즈' },
      { id: 'rings', kind: 'rings', zone: 0, name: '하늘 고리', ...around(68, 7.6, 'wall'), gives: '태엽' },
      { id: 'bells', kind: 'bells', zone: 0, name: '별의 노래', ...around(100, 6.4, 'wood'), needs: ['rings'], lack: '태엽이 빠진 오르골이다.' },
      { id: 'cabinet', kind: 'code', zone: 0, name: '별지기의 금고', ...around(132, 6.4, 'wood'), len: 4, plate: '빛이 사라져야 보이는 것이 있다', clue: '벽의 램프를 눌러 불을 끄고 둘러보세요. 야광 무늬 네 개가 벽에 있고, 아래 점의 개수가 순서입니다.', gives: '가운데 렌즈' },
      { id: 'slide', kind: 'slide', zone: 0, name: '달밤의 액자', ...around(164, 7.6, 'wall'), gives: '별자리 책갈피' },
      { id: 'mind', kind: 'mind', zone: 0, name: '잠긴 별자리 책', ...around(196, 6.4, 'wood'), needs: ['slide'], lack: '책갈피 모양의 홈이 비어 있다.', gives: '작은 렌즈' },
      { id: 'sums', kind: 'sums', zone: 0, name: '궤도 계산판', ...around(228, 7.6, 'wall') },
      { id: 'levers', kind: 'levers', zone: 0, name: '돔 여는 레버', ...around(260, 6.4, 'wood'), needs: ['sums'], lack: '궤도 계산이 끝나야 레버가 풀린다.' },
      { id: 'hanoi', kind: 'hanoi', zone: 0, name: '행성 기둥', ...around(292, 6.4, 'wood'), needs: ['bells', 'levers'], lack: '별의 노래와 돔 레버가 먼저다.', then: '문 자물쇠의 덮개가 열렸다.' },
      { id: 'exit', kind: 'code', zone: 0, name: '문의 자물쇠', ...around(318, 7.6, 'wall'), needs: ['hanoi'], lack: '덮개가 닫혀 있다. 행성 기둥과 이어진 관이 보인다.', len: 4, plate: '하늘이 가리키는 차례로', clue: '망원경으로 별자리를 찾으면 천장에 무늬 네 개가 떠오릅니다. 고개를 들어 보세요. 점의 개수가 순서입니다.' }],
    clues: [...[52, 116, 212, 276].map((a, i) => ({ zone: 0, at: around(a, 8, 'wall', 2.6).at, yaw: a * RAD, of: 'cabinet', i: [1, 3, 0, 2][i], dots: true, show: 'dark' as const, size: 1.5 })),
      ...[20, 110, 200, 290].map((a, i) => ({ zone: 0, at: around(a, 6.2, 'wall', 5.6).at, yaw: a * RAD, of: 'exit', i: [3, 0, 2, 1][i], dots: true, show: ['scope'], size: 2 })),
      { zone: 0, at: around(180, 7.9, 'wall', 3.6).at, yaw: Math.PI, of: 'scope', i: 0, dots: false, show: 'dark', size: 2.4 }],
  },
  {
    level: 4, grade: '어려움', name: '가라앉은 잠수정', lead: '붉은 비상등만 남은 잠수정.<br>전력을 되살리고 신호 넷을 모아 수면으로 올라가라.', hello: '잠수정이 바닥에 가라앉았다. 비상등과 손전등뿐이다. 전력부터 살려야 한다.', end: '선체가 떠오르고, 해치 너머로 파도 소리가 들린다.',
    zones: ['기관실', '조종실'], last: 'exit', exit: { at: [-7.6, -.4, 0], yaw: 90 * RAD },
    gates: [{ zone: 0, to: 1, at: [7.7, -.4, 0], yaw: -90 * RAD, name: '조종실', needs: ['pipes', 'levers'], lack: '격벽이 잠겨 있다. 냉각수와 배전반이 돌아와야 열린다.' }, { zone: 1, to: 0, at: [-7.7, -.4, 0], yaw: 90 * RAD, name: '기관실', needs: [], lack: '' }],
    stations: [
      { id: 'lights', kind: 'lights', zone: 0, name: '비상 전지', ...desk(0, -3.6, 0), then: '전력이 돌아왔다. 다른 장치에 불이 들어온다.' },
      { id: 'pipes', kind: 'pipes', zone: 0, name: '냉각수 배관', ...desk(-4.2, -3.6, 0), needs: ['lights'], lack: '전력이 없다. 비상 전지부터 살려야 한다.' },
      { id: 'levers', kind: 'levers', zone: 0, name: '배전반', ...desk(4.2, -3.6, 0), needs: ['lights'], lack: '전력이 없다. 비상 전지부터 살려야 한다.' },
      { id: 'jugs', kind: 'jugs', zone: 0, name: '연료 통', ...desk(4.2, 3.6, 180), needs: ['lights'], lack: '전력이 없다. 비상 전지부터 살려야 한다.', then: '엔진이 낮게 울린다. 신호 등 하나가 켜졌다.' },
      { id: 'ice', kind: 'ice', zone: 0, name: '어뢰관 구슬', ...desk(0, 3.6, 180), needs: ['mind'], lack: '무장 암호가 걸려 있다. 조종실의 통신 암호기에서 풀어야 한다.', then: '어뢰관이 비었다. 신호 등 하나가 켜졌다.' },
      { id: 'exit', kind: 'code', zone: 0, name: '탈출 해치', ...desk(-4.2, 3.6, 180), needs: ['lights'], lack: '전력이 없다. 비상 전지부터 살려야 한다.', len: 4, plate: '네 신호를 차례로 맞추어라', clue: '신호 등 네 개가 두 방의 벽에 나뉘어 있습니다. 연료 통, 어뢰관, 부력 탱크, 잠망경을 살리면 켜집니다. 점의 개수가 순서입니다.' },
      { id: 'bells', kind: 'bells', zone: 1, name: '음파 탐지기', ...desk(-3, -3.6, 0), gives: '수심 기록' },
      { id: 'sums', kind: 'sums', zone: 1, name: '수압 계산기', ...desk(2.4, -3.6, 0), needs: ['bells'], lack: '수심 기록이 있어야 계산할 수 있다.' },
      { id: 'scale', kind: 'scale', zone: 1, name: '부력 탱크', ...desk(2.4, 3.6, 180), needs: ['sums'], lack: '수압을 먼저 계산해야 탱크가 열린다.', then: '선체가 조금 떠올랐다. 신호 등 하나가 켜졌다.' },
      { id: 'mind', kind: 'mind', zone: 1, name: '통신 암호기', ...desk(-3, 3.6, 180), then: '무장 암호가 풀렸다. 기관실의 어뢰관을 움직일 수 있다.' },
      { id: 'laser', kind: 'laser', zone: 1, name: '잠망경', ...desk(6, 0, -90), needs: ['mind'], lack: '통신 암호기와 같은 잠금이 걸려 있다.', then: '수면의 빛이 보인다. 신호 등 하나가 켜졌다.' }],
    clues: [{ zone: 0, at: [2.1, 1.7, 4.55], yaw: Math.PI, of: 'exit', i: 2, dots: true, show: ['jugs'], size: 1.3 }, { zone: 0, at: [-2.1, 1.7, 4.55], yaw: Math.PI, of: 'exit', i: 0, dots: true, show: ['ice'], size: 1.3 }, { zone: 1, at: [-.3, 1.7, 4.55], yaw: Math.PI, of: 'exit', i: 3, dots: true, show: ['scale'], size: 1.3 }, { zone: 1, at: [-.3, 1.7, -4.55], yaw: 0, of: 'exit', i: 1, dots: true, show: ['laser'], size: 1.3 }],
  },
  {
    level: 5, grade: '최고 어려움', name: '가문의 저택', lead: '방 다섯 개가 서로의 답을 숨기고 있다.<br>한 방만 봐서는 아무것도 열리지 않는다.', hello: '저택의 현관에 갇혔다. 문이 네 개 더 있다. 물건과 단서는 다른 방에서 쓰이기도 한다.', end: '가문의 네 문장이 모두 빛나고, 저택이 손님을 놓아주었다.',
    zones: ['현관', '서재', '음악실', '유리방', '지하실'], last: 'exit', exit: { at: [0, -.4, -7.4], yaw: 0 },
    gates: [
      { zone: 0, to: 1, at: [-7.4, -.4, -3], yaw: 90 * RAD, name: '서재', needs: ['rings'], lack: '서재는 가문의 문장이 맞춰져야 열린다.' },
      { zone: 0, to: 2, at: [7.4, -.4, -3], yaw: -90 * RAD, name: '음악실', needs: ['sudoku'], lack: '음악실 문이다. 열쇠가 필요하다.' },
      { zone: 0, to: 3, at: [-7.4, -.4, 3.4], yaw: 90 * RAD, name: '유리방', needs: ['bells'], lack: '유리방 문이다. 열쇠가 필요하다.' },
      { zone: 0, to: 4, at: [7.4, -.4, 3.4], yaw: -90 * RAD, name: '지하실', needs: ['levers'], lack: '계단 아래가 캄캄하다. 등불 없이는 내려갈 수 없다.' },
      ...range(4).map(i => ({ zone: i + 1, to: 0, at: [0, -.4, 7.4] as [number, number, number], yaw: Math.PI, name: '현관', needs: [], lack: '' }))],
    stations: [
      { id: 'rings', kind: 'rings', zone: 0, name: '가문의 문장', ...wall(0, 7.2, 180), then: '서재 문이 열렸다.' },
      { id: 'slide', kind: 'slide', zone: 1, name: '바다 그림', ...wall(-7.2, 0, 90), gives: '악보' },
      { id: 'sudoku', kind: 'sudoku', zone: 1, name: '책장의 무늬판', ...wall(0, -7.2, 0), gives: '음악실 열쇠' },
      { id: 'mind', kind: 'mind', zone: 1, name: '잠긴 일기장', ...desk(5.4, -1, -90, 'wood'), needs: ['safe'], lack: '글씨가 너무 작다. 돋보기가 있어야 읽겠다.', then: '서재의 문장이 빛난다.' },
      { id: 'bells', kind: 'bells', zone: 2, name: '벽 위의 종', ...wall(0, -7.2, 0), needs: ['slide'], lack: '무슨 곡을 쳐야 할까. 악보가 필요하다.', gives: '유리방 열쇠' },
      { id: 'levers', kind: 'levers', zone: 2, name: '오르간 레버', ...desk(-5.4, -1, 90, 'wood'), gives: '등불', then: '음악실의 문장이 빛난다.' },
      { id: 'jugs', kind: 'jugs', zone: 3, name: '물병 받침', ...desk(-5.2, -2, 90, 'stone'), gives: '밸브 손잡이' },
      { id: 'scale', kind: 'scale', zone: 3, name: '정원사의 천칭', ...desk(5.2, -2, -90, 'stone'), then: '유리방의 문장이 빛난다.' },
      { id: 'safe', kind: 'code', zone: 4, name: '벽 금고', ...wall(-7.2, -1, 90), len: 4, text: ['현관', '서재', '음악실', '유리방'], plate: '불 꺼진 방들이 기억한다', clue: '현관, 서재, 음악실, 유리방에는 불을 꺼야 보이는 무늬가 하나씩 있습니다. 방마다 있는 램프를 눌러 불을 끄세요.', gives: '돋보기' },
      { id: 'pipes', kind: 'pipes', zone: 4, name: '보일러 배관', ...desk(3.4, -5.6, 0, 'iron'), needs: ['jugs'], lack: '밸브에 손잡이가 없다.', then: '지하실의 문장이 빛난다.' },
      { id: 'exit', kind: 'code', zone: 0, name: '정문 자물쇠', ...wall(3.4, -7.2, 0), len: 4, text: ['지하실', '유리방', '음악실', '서재'], plate: '네 방의 문장을 모아라', clue: '서재, 음악실, 유리방, 지하실에는 문장이 하나씩 있습니다. 그 방의 마지막 장치를 풀면 빛납니다. 바퀴 위에 방 이름이 새겨져 있습니다.' }],
    clues: [
      { zone: 0, at: [-3.6, 2.4, -7.3], yaw: 0, of: 'safe', i: 0, dots: false, show: 'dark', size: 1.6 }, { zone: 1, at: [7.3, 2.6, 3.2], yaw: -Math.PI / 2, of: 'safe', i: 1, dots: false, show: 'dark', size: 1.6 },
      { zone: 2, at: [7.3, 2.2, -2], yaw: -Math.PI / 2, of: 'safe', i: 2, dots: false, show: 'dark', size: 1.6 }, { zone: 3, at: [-4.4, 2.6, 7.2], yaw: Math.PI, of: 'safe', i: 3, dots: false, show: 'dark', size: 1.6 },
      { zone: 1, at: [3.6, 2.6, -7.3], yaw: 0, of: 'exit', i: 3, dots: false, show: ['mind'], size: 1.8 }, { zone: 2, at: [-4, 2.6, -7.3], yaw: 0, of: 'exit', i: 2, dots: false, show: ['levers'], size: 1.8 },
      { zone: 3, at: [0, 2.8, -7.3], yaw: 0, of: 'exit', i: 1, dots: false, show: ['scale'], size: 1.8 }, { zone: 4, at: [-2, 2.4, -7.3], yaw: 0, of: 'exit', i: 0, dots: false, show: ['pipes'], size: 1.8 }],
  },
];

/** 씨앗이 같으면 같은 문제다 */
export function rulesOf(m: MapDef, seed: number): Rule[] {
  return m.stations.map((s, i) => {
    const r = random(seed + i * 7919);
    if (s.kind === 'scope') { const n = 5; let goal = r(n * n); if (goal === 12) goal = 3; return scope(n, goal, 1 + r(900)); }
    if (s.kind === 'code') { const a = shuffle(range(7).map(v => v + 1), r).slice(0, s.len); return code(a, { plate: s.plate!, intro: '무늬 바퀴를 누르거나 위아래로 밀어 맞춘다. 답은 이곳이 아닌 다른 데에 있다.', done: '자물쇠가 풀렸다.', hints: [s.clue!, `왼쪽 첫 바퀴는 「${GLYPH_NAME[a[0]]}」입니다.`] }, s.text); }
    return generate(s.kind, m.level, r);
  });
}

export interface Play { seed: number; zone: number; seen: number[]; solved: boolean[]; p: number[][]; lv: number[]; hints: number; seconds: number }
export const newPlay = (m: MapDef, seed: number): Play => ({ seed, zone: 0, seen: [0], solved: m.stations.map(() => false), p: rulesOf(m, seed).map(r => r.start), lv: m.stations.map(() => 0), hints: 0, seconds: 0 });
export const has = (m: MapDef, s: Play, ids: string[] = []) => ids.every(id => s.solved[m.stations.findIndex(x => x.id === id)]);
/** 가진 물건: 준 퍼즐은 풀었고, 그것을 쓰는 퍼즐이나 방은 아직인 것 */
export const items = (m: MapDef, s: Play) => m.stations.filter((x, i) => x.gives && s.solved[i] && (m.stations.some((y, k) => y.needs?.includes(x.id) && !s.solved[k]) || m.gates.some(g => g.needs.includes(x.id) && !s.seen.includes(g.to)))).map(x => x.gives!);

export function loadPlay(raw: string | null, m: MapDef): Play | null {
  try {
    const s = JSON.parse(raw ?? 'null') as Play; if (!s || !Number.isInteger(s.seed) || !m.zones[s.zone] || !Array.isArray(s.seen)) return null;
    const n = m.stations.length, ok = s.solved.length === n && s.lv.length === n && s.p.length === n && [s.hints, s.seconds].every(v => Number.isFinite(v) && v >= 0) && !s.solved.every(Boolean); if (!ok) return null;
    return rulesOf(m, s.seed).every((r, i) => s.p[i].every(v => Number.isInteger(v) && v >= 0 && v < 100) && (r.id === 'stroke' || (r.id === 'mind' ? s.p[i].length >= r.start.length && (s.p[i].length - r.start.length) % (r.start.length + 2) === 0 : s.p[i].length === r.start.length))) ? s : null;
  } catch { return null; }
}
const key = (level: number) => `locked-study-map${level}`, DONE = 'locked-study-maps';
export const saves = {
  get: (m: MapDef) => { try { return loadPlay(localStorage.getItem(key(m.level)), m); } catch { return null; } },
  set: (m: MapDef, s: Play) => { try { localStorage.setItem(key(m.level), JSON.stringify(s)); } catch { /* 저장만 안 됨 */ } },
  clear: (m: MapDef) => { try { localStorage.removeItem(key(m.level)); } catch { /* 저장만 안 됨 */ } },
  done: (): Record<string, number> => { try { const a = JSON.parse(localStorage.getItem(DONE) ?? '{}'); return a && typeof a === 'object' ? a : {}; } catch { return {}; } }, // 난이도 → 가장 빠른 시간(초)
  finish: (m: MapDef, sec: number) => { try { const d = saves.done(); d[m.level] = Math.min(d[m.level] ?? Infinity, Math.round(sec)); localStorage.setItem(DONE, JSON.stringify(d)); } catch { /* 저장만 안 됨 */ } },
};
