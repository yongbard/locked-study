// 최종 테마 「새벽역 유실물 보관소」의 내용: 물건 자리, 잠긴 순서, 답, 힌트, 대사. 화면(three)은 모른다.
// 문제는 모두 고정이다. 난수로 만들지 않는다.
export const YEAR = ['현재', '1989년', '2001년', '2011년'];
export const ZONE = ['유실물 보관소', '대합실', '승강장'];
const D = [...'0123456789'];

export type Device =
  | { k: 'wheels'; faces: string[][]; ans: number[] }        // 바퀴 자물쇠
  | { k: 'keys'; labels: string[]; ans: number[] }           // 차례로 누르는 단추
  | { k: 'clock'; ans: number }                              // 바늘 맞추기. 값은 5분 단위(0 ~ 143)
  | { k: 'order'; ans: number[] }                            // 필름 조각 자리 바꾸기
  | { k: 'crank'; ans: number };                             // 손잡이 돌려 감기. 값은 12분의 1바퀴
export interface Thing {
  id: string; spot: string; zone: number; eras?: number[]; name: string;
  needs?: string[]; lack?: string[];   // lack[i] 는 needs[i] 가 없을 때 하는 말
  device?: Device; intro?: string;     // 장치에 다가갔을 때
  say?: string; again?: string;        // 했을 때, 다시 눌렀을 때
  gives?: [string, string][];          // [물건 이름, 그것을 쓰는 일]
  papers?: string[];                   // 서류철에 들어오는 것
  clues?: string[];                    // 풀 때 필요한 서류. 시험이 본다
  hints?: string[]; cut?: string; quiet?: boolean; // quiet: 이야기 진행과 상관없는 구경거리
}
const digits = (s: string): Device => ({ k: 'wheels', faces: [...s].map(() => D), ans: [...s].map(Number) });
/** 바퀴마다 보기를 주고 답을 글로 적는다 */
const words = (faces: string[][], ans: string[]): Device => ({ k: 'wheels', faces, ans: ans.map((a, i) => faces[i].indexOf(a)) });
const same = (n: number, f: string[]) => Array.from({ length: n }, () => f);

// ── 문제의 재료. 시험이 답과 맞춰 본다 ─────────────────────────────
/** 선반의 물건: 모형, 이름, 꼬리표 번호, 맡은 시각(없으면 오늘 것이 아님), 주운 곳 */
export const LOST: [string, string, string, string, string][] = [
  ['alarm_clock_01', '자명종', '3172', '23:40', '승강장 의자'], ['fishermans_hat', '낚시 모자', '3168', '05:52', '승강장 끝'],
  ['Ukulele_01', '작은 기타', '3171', '21:15', '대합실 의자'], ['rubber_boots', '고무장화', '3170', '18:20', '개찰구 앞'],
  ['Megaphone_01', '확성기', '2987', '', ''], ['baseball_01', '야구공', '3052', '', ''], ['plastic_thermos', '보온병', '3169', '11:35', '매표소 창구'], ['round_spectacles', '둥근 안경', '3027', '', '']];
export const FIRST = '05:45';
/** 노선도. 급행이 서는 역은 true */
export const LINE_A: [string, boolean][] = [['새벽', true], ['배꽃', false], ['돌담', true], ['들녘', false], ['여울', true], ['마루', false], ['솔밭', true]];
export const LINE_B: [string, boolean][] = [['등대', true], ['안개', false], ['갈대', false], ['여울', true], ['고개', false], ['구름', true]];
export const STOPS = ['갈대', '고개', '구름', '돌담', '등대', '마루', '안개', '여울'];
/** 액자: 연도, 글, 기차가 간 쪽(0 위 1 오른쪽 2 아래 3 왼쪽). 걸린 순서대로 */
export const PHOTOS: [number, string, number][] = [[2001, '큰눈 온 날', 3], [1985, '새벽역 여는 날', 1], [2011, '역장 서만수 정년', 2], [1989, '장마', 0], [1994, '새 기차 들어온 날', 3]];
/** 날짜를 이으면 숫자 모양이 된다. 달력은 1일이 일요일 */
export const DAYS = [[1, 3, 17, 15, 1], [4, 6, 13, 11, 13, 20, 18], [8, 10, 17, 15, 22, 24], [11, 13, 27]];
export const PRICE = { 빵: 200, 우유: 150, 사탕: 50 }, SNACK: [string, number][][] = [[['빵', 1], ['우유', 1]], [['빵', 2], ['사탕', 1]], [['우유', 2], ['사탕', 3]]], TODAY: [string, number][] = [['빵', 2], ['우유', 1], ['사탕', 4]];
export const cost = (l: [string, number][], p: Record<string, number> = PRICE) => l.reduce((a, [k, n]) => a + p[k] * n, 0);
export const ANIMALS = ['곰', '말', '오리', '코끼리', '토끼'];
/** 보관함 열두 칸에 붙은 것 */
export const BOXES = ['눈사람', '고장', '눈사람', '하트', '하트', '고장', '', '하트', '고장', '눈사람', '', '고장'];
/** 표에 뚫린 구멍(5x5). 셋째 표는 거꾸로 놓여 있다 */
export const HOLES = [[1, 8, 15, 24, 3, 11, 17, 20], [1, 8, 15, 24, 3, 17, 6, 22], [1, 8, 15, 24, 6, 11, 12]];
export const FARE = '7213564098513786204359164'.split('').map(Number).map((v, i) => ({ 1: 2, 8: 9, 15: 6, 24: 4 } as Record<number, number>)[i] ?? v);
export const NOTES = ['도', '레', '미', '솔', '라'], TAPE = [2, 4, 1, 0, 3, 1]; // 테이프에서 들리는 차례(거꾸로)
/** 2011년의 이름 쪽지: 붙은 물건, 적힌 이름, 번호 */
export const STICKY: [string, string, number][] = [['소화기', '소화기', 1], ['공중전화', '마이크', 2], ['텔레비전', '중절모', 3], ['시계', '시계', 4], ['시간표', '나팔', 5], ['긴 의자', '긴 의자', 6], ['매표소', '매표소', 7], ['게시판', '가방', 8]];
/** 엽서: 소인 번호, 해, 글 */
export const CARDS: [number, number, string[]][] = [
  [6, 2007, ['올해부터 첫차가 십 분 늦어졌다.', '아침잠이 많은 너라면 좋아했을 텐데.']], [4, 2001, ['네가 떠나고 맞는 첫 겨울이다.', '서울은 여기보다 덜 춥다더냐.']],
  [3, 2010, ['내년이면 이 모자도 벗는다.', '요즘은 사람 이름이 자꾸 달아난다.']], [8, 2004, ['네가 떠난 지 세 해가 되었다.', '네가 심은 은행나무가 창문턱을 넘었다.']], [1, 2006, ['내년에 시간표가 또 바뀐다는구나.', '바뀌기 전에 한번 다녀가면 좋으련만.']]];
export const COLORS = ['빨강', '노랑', '초록', '파랑'];

const N = 0, E89 = 1, E01 = 2, E11 = 3;
export const THINGS: Thing[] = [
  // ── 1막. 보관소 ──
  { id: 'order', spot: 'order', zone: 0, name: '업무 지시서', papers: ['order'] },
  { id: 'ledger', spot: 'ledger', zone: 0, name: '접수 대장', papers: ['ledger'] },
  { id: 'map', spot: 'map', zone: 0, name: '노선도', papers: ['map'], needs: ['drawer'], lack: ['이 근처 역이 그려진 노선도다. 우선 지시서대로 책상 서랍부터 열자.'] },
  { id: 'photos', spot: 'photos', zone: 0, name: '벽의 액자', papers: ['photos'], needs: ['drawer'], lack: ['옛날 기차 사진이 다섯 장 걸려 있다. 우선 지시서대로 책상 서랍부터 열자.'] },
  { id: 'calendar', spot: 'calendar', zone: 0, name: '달력', papers: ['calendar'], needs: ['drawer'], lack: ['이달 달력이다. 우선 지시서대로 책상 서랍부터 열자.'] },
  { id: 'drawer', spot: 'drawer', zone: 0, name: '책상 서랍', device: digits('3172'), intro: '네 자리 번호 자물쇠다. 숫자를 위아래로 밀거나 화살표를 누르면 돌아간다.', say: '서랍이 열렸다. 반환 기록이 들어 있다.', papers: ['delivery'], clues: ['order', 'ledger'], cut: 'why',
    hints: ['업무 지시서에 따르면 답은 오늘 마지막으로 맡은 물건의 번호입니다. 접수 대장의 맨 아랫줄을 보세요.', '맨 아랫줄은 자명종입니다. 오른쪽 선반에서 자명종을 찾아 꼬리표를 보세요.', '자명종의 꼬리표 번호는 3172입니다.'] },
  { id: 'cabinet', spot: 'cabinet', zone: 0, name: '열쇠함', needs: ['drawer'], lack: ['역 이름으로 잠긴 열쇠함이다. 우선 책상 서랍부터 열자.'], device: words(same(3, STOPS), ['여울', '안개', '고개']), intro: '역 이름이 적힌 바퀴가 세 개 있다.', say: '열쇠함이 열렸다. 셔터 손잡이가 걸려 있다.', gives: [['셔터 손잡이', 'shutter']], papers: [], clues: ['delivery', 'map'],
    hints: ['서랍에 있던 반환 기록을 노선도 위에서 따라가 보세요. 내린 역 세 곳이 차례로 답입니다.', '급행은 검은 동그라미로 표시된 역에만 섭니다. 새벽역을 떠나 첫 번째로 서는 역은 돌담, 두 번째는 여울입니다.', '여울, 안개, 고개입니다.'] },
  { id: 'locker', spot: 'locker', zone: 0, name: '직원 사물함', needs: ['drawer'], lack: ['직원 사물함이 잠겨 있다. 우선 책상 서랍부터 열자.'], device: { k: 'keys', labels: ['▲', '▶', '▼', '◀'], ans: [1, 0, 3, 3, 2] }, intro: '화살표 버튼 네 개와 램프 다섯 개가 있다. 다섯 번 눌러야 하는 것 같다. 문에 「기차가 향한 방향, 오래된 순서대로」라고 적혀 있다.', say: '사물함이 열렸다. 이름이 비어 있는 명찰과 쪽지 한 장이 있다.', papers: ['badge', 'days'], clues: ['photos'],
    hints: ['벽의 액자 다섯 개를 보세요. 전조등이 비추는 쪽이 기차가 향한 방향입니다.', '걸린 순서가 아니라 연도 순서입니다. 1985, 1989, 1994, 2001, 2011.', '오른쪽, 위, 왼쪽, 왼쪽, 아래입니다.'] },
  { id: 'case', spot: 'case', zone: 0, name: '유리 진열장', needs: ['drawer'], lack: ['우산, 카세트테이프, 카메라가 들어 있다. 우선 책상 서랍부터 열자.'], device: digits('0327'), intro: '「주인을 찾지 못한 물건」. 네 자리 번호 자물쇠다.', say: '우산, 카세트테이프, 카메라. 돌려주지 못한 물건 세 개를 챙겼다.', gives: [['노란 우산', 'return1'], ['카세트테이프', 'listen'], ['카메라', 'return3']], papers: ['tag1', 'tag2', 'tag3'], clues: ['days', 'calendar'],
    hints: ['사물함의 쪽지에 날짜가 네 줄 있습니다. 벽의 달력이 필요합니다.', '쪽지 한 줄마다, 달력에서 그 날짜들을 순서대로 선으로 이어 보세요. 숫자가 나타납니다.', '0, 3, 2, 7이 나타납니다. 0327입니다.'] },
  { id: 'shutter', spot: 'shutter', zone: 0, name: '대합실 셔터', needs: ['cabinet'], lack: ['셔터를 들어 올려 보지만 조금 들리다 걸린다. 옆의 감개에 끼울 손잡이가 필요하다.'], device: { k: 'crank', ans: 36 }, intro: '손잡이를 끼웠다. 손잡이를 잡고 시계 방향으로 빙글빙글 돌리자.', clues: ['cabinet'], cut: 'shutter', say: '셔터가 끝까지 올라갔다.',
    hints: ['열쇠함에서 셔터 손잡이를 얻었습니다. 셔터 오른쪽 벽에 감개가 있습니다.', '손잡이를 누른 채 시계 방향으로 원을 그리며 돌리세요. 손잡이를 여러 번 눌러도 됩니다.', '세 바퀴를 돌리면 셔터가 다 올라갑니다.'] },

  // ── 대합실: 지금 ──
  { id: 'board0', spot: 'board', zone: 1, eras: [N], name: '낡은 시간표', papers: ['tt0'] },
  { id: 'notice', spot: 'notice', zone: 1, eras: [N], name: '게시판', papers: ['notice'] },
  { id: 'ticketA', spot: 'bench', zone: 1, eras: [N], name: '긴 의자', say: '의자 틈에 구멍 뚫린 표 한 장이 끼어 있다.', again: '먼지 쌓인 긴 의자다. 가운데만 이상하게 깨끗하다. 누가 자주 앉는 것 같다.', papers: ['ticketA'] },
  { id: 'phone0', spot: 'phone', zone: 1, eras: [N], name: '공중전화', quiet: true, say: '선이 끊긴 지 오래다.' },
  { id: 'kiosk0', spot: 'kiosk', zone: 1, eras: [N, E01, E11], name: '문 닫은 매점', quiet: true, say: '매점은 셔터가 내려져 있다.' },
  { id: 'window0', spot: 'till', zone: 1, eras: [N], name: '매표소', quiet: true, say: '창구 안은 비어 있다.' },
  { id: 'plant0', spot: 'plant', zone: 1, eras: [N], name: '창밖 화단', quiet: true, say: '창밖에 화단이 있다.' },
  { id: 'lockers0', spot: 'boxes', zone: 1, eras: [N, E11], name: '물품 보관함', quiet: true, say: '고장 난 보관함이다. 모두 비어 있다.' },
  { id: 'desk0', spot: 'desk', zone: 1, eras: [N], name: '빈 탁자', quiet: true, say: '방송 장비가 놓여 있던 자국만 네모나게 남아 있다.' },

  // ── 2막. 1989년 장마 ──
  { id: 'diary', spot: 'bench', zone: 1, eras: [E89], name: '의자 위의 그림일기', papers: ['diary'] },
  { id: 'board1', spot: 'board', zone: 1, eras: [E89], name: '시간표', papers: ['tt1'] },
  { id: 'ads', spot: 'notice', zone: 1, eras: [E89], name: '게시판', papers: ['ads'] },
  { id: 'window1', spot: 'till', zone: 1, eras: [E89], name: '매표소', quiet: true, say: '「잠시 집에 다녀옵니다. 역장」' },
  { id: 'register', spot: 'kiosk', zone: 1, eras: [E89], name: '매점 금전 등록기', device: digits('750'), intro: '「오늘 별이 간식: 빵 두 개, 우유 한 개, 사탕 네 개. 값을 맞추고 꺼내 가렴.」', say: '찰칵. 동전 두 개와 어린이 표가 나왔다.', gives: [['동전', 'phone']], papers: ['ticketB'], clues: ['diary'],
    hints: ['그림일기에 사흘 동안 산 것과 낸 돈이 적혀 있습니다. 하나에 얼마인지 알아낼 수 있습니다.', '빵 한 개와 우유 한 개가 350원, 빵 두 개와 사탕 한 개가 450원, 우유 두 개와 사탕 세 개가 450원입니다. 우유는 150원입니다.', '빵 200원, 우유 150원, 사탕 50원. 모두 더하면 750원입니다.'] },
  { id: 'phone', spot: 'phone', zone: 1, eras: [E89], name: '공중전화', needs: ['register'], lack: ['동전이 있어야 걸 수 있다.'], device: { k: 'keys', labels: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], ans: [4, 1, 3, 8] }, intro: '동전을 넣었다. 번호 네 자리를 누르자.', say: '신호음이 울리고, 젊은 남자가 전화를 받는다.', papers: ['call'], clues: ['diary'], cut: 'call',
    hints: ['별이는 집 전화번호를 외우는 법을 그림일기에 적어 두었습니다.', '시장에서 하는 말을 소리 나는 대로 숫자로 바꿔 보세요. 오, 이, 사, 구.', '5249입니다.'] },
  { id: 'toybox', spot: 'desk', zone: 1, eras: [E89], name: '장난감 상자', device: words(same(5, ANIMALS), ['코끼리', '곰', '말', '토끼', '오리']), intro: '동물 이름이 적힌 바퀴가 다섯 개 있다. 「기차놀이할 때 타던 순서대로」', say: '은행 씨앗 한 줌과 아빠의 쪽지가 들어 있다.', gives: [['은행 씨앗', 'plant']], papers: ['promise'], clues: ['call'],
    hints: ['전화 속 아빠가 동물들이 기차에 탄 순서를 말해 주었습니다. 단서 목록에서 다시 볼 수 있습니다.', '맨 앞은 코끼리, 맨 뒤는 오리입니다. 곰은 말 바로 앞에 붙어 있고, 토끼는 코끼리 바로 뒤가 아닙니다.', '코끼리, 곰, 말, 토끼, 오리입니다.'] },
  { id: 'plant', spot: 'plant', zone: 1, eras: [E89], name: '창밖 화단', needs: ['toybox'], lack: ['비에 젖은 빈 화단이다. 무언가 심을 수 있을 것 같다.'], say: '창을 열고 화단에 은행 씨앗을 묻었다. 자라려면 여러 해가 걸리겠지.', again: '씨앗을 심은 자리에 비가 내린다.',
    hints: ['은행 씨앗이 있습니다. 심을 곳을 찾아보세요. 일찍 심을수록 크게 자랍니다.', '1989년 대합실의 창밖에 빈 화단이 있습니다.', '1989년으로 가서 창밖 화단을 누르세요.'] },
  { id: 'return1', spot: 'bench', zone: 1, eras: [E89], name: '긴 의자', needs: ['case', 'phone', 'toybox'], lack: ['돌려줄 물건이 아직 없다. 보관소의 유리 진열장부터 열자.', '아이의 아빠는 왜 늦는 걸까. 전화로 물어볼 수 있을지 모른다.', '아이의 장난감 상자를 먼저 열어 보자.'], cut: 'rain', papers: ['back1'],
    hints: ['우산 꼬리표에 주운 곳이 적혀 있습니다. 주인은 거기에서 기다리고 있었습니다.', '1989년 대합실의 긴 의자입니다.', '1989년의 긴 의자를 누르면 우산을 내려놓습니다.'] },

  // ── 3막. 2001년 겨울 ──
  { id: 'memo2', spot: 'bench', zone: 1, eras: [E01], name: '의자 위의 쪽지', papers: ['memo2'] },
  { id: 'board2', spot: 'board', zone: 1, eras: [E01], name: '시간표', papers: ['tt2'] },
  { id: 'notice2', spot: 'notice', zone: 1, eras: [E01], name: '게시판', quiet: true, say: '「폭설로 첫차 이후 열차가 모두 지연됩니다」' },
  { id: 'phone2', spot: 'phone', zone: 1, eras: [E01], name: '공중전화', quiet: true, say: '전화가 끊겨 있다. 버튼 가운데 2, 4, 5, 9만 유난히 닳았다. 누군가 같은 번호를 오래 눌러 온 모양이다.' },
  { id: 'boxes', spot: 'boxes', zone: 1, eras: [E01], name: '물품 보관함', papers: ['boxes'] },
  { id: 'lockers', spot: 'lockers', zone: 1, eras: [E01], name: '보관함 번호판', papers: ['letter2', 'ticketC'], device: { k: 'keys', labels: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], ans: [9, 6, 1, 7] }, intro: '「칸 번호 두 자리와 맡긴 날짜 두 자리를 누르십시오.」 칸마다 스티커가 붙어 있다.', say: '보관함이 열렸다. 목도리, 워크맨, 편지, 그리고 표 한 장.', gives: [['목도리', 'wrap'], ['워크맨', 'listen']], clues: ['memo2', 'tag2', 'boxes'],
    hints: ['의자 위의 쪽지에 어느 칸인지 적혀 있습니다. 날짜는 테이프의 꼬리표에 있습니다.', '위 칸에 눈사람, 왼쪽에 고장, 오른쪽에 하트가 있는 칸은 하나뿐입니다. 2001년 2월의 마지막 날은 28일입니다.', '07번 칸, 28일. 0728입니다.'] },
  { id: 'listen', spot: 'bag', zone: 1, name: '워크맨', needs: ['case', 'lockers'], lack: ['', '테이프를 재생할 기계가 없다.'], say: '종소리에 이어 목소리가 들린다.', papers: ['tape'], cut: 'tape',
    hints: ['테이프와 워크맨이 있습니다.', '화면 왼쪽 위에 가진 물건이 있습니다. 워크맨을 눌러 보세요.', '왼쪽 위의 워크맨을 누르고, 테이프를 끌어다 넣은 뒤 감개를 빙글 돌리세요.'] },
  { id: 'till', spot: 'till', zone: 1, eras: [E01], name: '매표소 금고', device: digits('2964'), intro: '창구에 숫자판이 붙어 있다. 「표 세 장을 겹쳤을 때 모두 뚫린 칸, 왼쪽 위부터」', say: '금고가 열렸다. 방송 장비 열쇠가 들어 있다.', gives: [['방송 장비 열쇠', 'chime']], papers: [], clues: ['ticketA', 'ticketB', 'ticketC', 'fare'],
    hints: ['구멍 뚫린 표가 세 장 필요합니다. 현재의 긴 의자, 1989년의 매점, 2001년의 보관함에 있습니다.', '금고 앞에서 「표 겹쳐 보기」를 누르면 표를 숫자판 위에 끌어다 놓을 수 있습니다. 보관함에서 나온 표는 거꾸로 되어 있으니 눌러서 돌리세요.', '첫 줄 둘째, 둘째 줄 넷째, 넷째 줄 첫째, 다섯째 줄 다섯째. 2964입니다.'] },
  { id: 'fare', spot: 'fare', zone: 1, eras: [E01], name: '창구의 숫자판', papers: ['fare'] },
  { id: 'chime', spot: 'desk', zone: 1, eras: [E01], name: '방송 장비', needs: ['till'], lack: ['방송 장비가 잠겨 있다. 열쇠가 있어야 한다.'], device: { k: 'keys', labels: NOTES, ans: [...TAPE].reverse() }, intro: '종이 다섯 개 있다. 여섯 음으로 된 안내 방송 멜로디를 맞게 치면 방송이 켜진다.', say: '방송이 켜졌다. 그날 나가지 못한 목소리가 역에 울린다.', papers: ['announce'], clues: ['tape'], cut: 'announce',
    hints: ['테이프에서 들린 종소리가 그 멜로디입니다. 워크맨으로 들은 것은 단서 목록에서 다시 볼 수 있습니다.', '테이프는 거꾸로 감겨 있었습니다. 「테이프 돌려 보기」에서 감개를 반대로 돌리면 원래 멜로디가 들립니다.', '레, 솔, 도, 레, 라, 미입니다.'] },
  { id: 'wrap', spot: 'plant', zone: 1, eras: [E01], name: '창밖 어린 나무', needs: ['plant', 'lockers'], lack: ['눈 덮인 빈 화단이다. 아주 오래전에 무언가를 심었다면 지금쯤 자랐을 텐데.', '어린 은행나무가 눈 속에서 떨고 있다. 감싸 줄 것이 있으면 좋겠다.'], say: '어린 은행나무에 목도리를 둘러 주었다. 이제 겨울을 넘길 것이다.', again: '목도리를 두른 나무 위로 눈이 쌓인다.',
    hints: ['목도리가 있습니다. 2001년의 겨울에 추위를 타는 것이 하나 더 있습니다.', '1989년에 은행 씨앗을 심었다면, 2001년 창밖에 어린 나무가 있습니다.', '2001년으로 가서 창밖 화단을 누르세요.'] },
  { id: 'return2', spot: 'bench', zone: 1, eras: [E01], name: '긴 의자', needs: ['chime'], lack: ['주인은 무엇을 듣지 못하고 떠난 걸까. 방송 장비를 살펴보자.'], cut: 'snow', papers: ['back2', 'photo'],
    hints: ['그날의 목소리가 드디어 울렸습니다. 이제 테이프를 돌려줄 차례입니다.', '꼬리표에 적힌 자리는 승강장 쪽 긴 의자입니다.', '2001년의 긴 의자를 누르세요.'] },

  // ── 4막. 2011년 가을 ──
  { id: 'notebook', spot: 'bench', zone: 1, eras: [E11], name: '의자 위의 수첩', papers: ['notebook'] },
  ...STICKY.map(([on, t, n], i): Thing => ({ id: `s${n}`, spot: ['fire', 'phone', 'tv', 'clockpaper', 'board', 'benchpaper', 'till', 'notice'][i], zone: 1, eras: [E11], name: on, say: `${on}에 쪽지가 붙어 있다. 「${n}. ${t}」` })),
  { id: 'files', spot: 'desk', zone: 1, eras: [E11], name: '역장의 서류함', device: words([[...'가나다마바사아하'], [...'구두문중지추평호'], [...'가고나다마사오자'], [...'가간게는다서온와']], ['마', '중', '나', '가']), intro: '글자가 적힌 바퀴가 네 개 있다. 「잊으면 안 되는 말」', say: '되돌아온 엽서 다섯 장이 들어 있다. 받는 사람은 모두 같다.', papers: ['cards'], clues: ['notebook', 's2', 's3', 's5', 's8'],
    hints: ['역 안의 물건 여덟 개에 이름 쪽지가 붙어 있습니다. 수첩에 읽는 법이 있습니다.', '틀린 쪽지는 공중전화, 텔레비전, 시간표, 게시판에 붙은 것입니다. 적힌 이름의 첫 글자를 번호 순서로 이으세요.', '마이크, 중절모, 나팔, 가방. 「마중나가」입니다.'] },
  { id: 'suitcase', spot: 'lockersuit', zone: 1, eras: [E11], name: '여행 가방', device: digits('48163'), intro: '다섯 자리 번호 자물쇠다. 「엽서를 보낸 순서대로, 소인의 번호」', say: '필름 한 통과 쪽지가 있다.', gives: [['필름', 'projector']], papers: ['lastnote'], clues: ['cards', 'notice'],
    hints: ['되돌아온 엽서 다섯 장을 보낸 해 순서로 놓고, 소인의 번호를 읽으세요.', '별이가 떠난 해는 2001년, 첫차가 10분 늦어진 해는 게시판에 있는 2007년, 정년은 2011년입니다.', '2001년 4, 2004년 8, 2006년 1, 2007년 6, 2010년 3. 48163입니다.'] },
  { id: 'tree', spot: 'plant', zone: 1, eras: [E11], name: '창밖 은행나무', needs: ['plant', 'wrap', 'suitcase'], lack: ['화단이 비어 있다. 엽서에는 나무 이야기가 있었는데. 심은 사람이 없다면 나무도 없다.', '마른 그루터기뿐이다. 언젠가의 겨울을 넘기지 못했나 보다.', '노란 은행나무가 창을 가득 채운다. 가지에 무언가 매달려 있지만 무엇인지 모르겠다.'], say: '가지에 매달린 주머니를 풀었다. 영사기 전구가 들어 있다.', again: '은행잎이 창으로 날아든다.', gives: [['영사기 전구', 'projector']], clues: ['lastnote'],
    hints: ['여행 가방의 쪽지에 전구를 둔 곳이 적혀 있습니다. 나무가 있어야 합니다.', '나무가 없다면 1989년에 씨앗을 심고, 2001년에 목도리를 둘러 주어야 합니다.', '1989년 화단에 씨앗, 2001년 화단에 목도리, 그다음 2011년의 나무를 누르세요.'] },
  { id: 'projector', spot: 'projector', zone: 1, eras: [E11], name: '영사기', needs: ['suitcase', 'tree'], lack: ['영사기다. 필름이 없다.', '필름은 있는데 전구가 빠져 있다.'], device: { k: 'order', ans: [3, 0, 5, 1, 4, 2] }, intro: '필름이 끊어져 여섯 조각이 되었다. 조각 두 개를 차례로 누르면 자리가 바뀐다. 오래된 장면부터 순서대로 놓자.', say: '필름이 돌기 시작한다.', cut: 'film', clues: ['cards'],
    hints: ['조각마다 같은 나무가 있습니다. 나무는 거꾸로 자라지 않습니다.', '빈 화단, 새싹, 목도리 두른 어린 나무, 창턱을 넘은 나무, 지붕만 한 나무, 잎이 떨어지는 큰 나무 순서입니다.', '왼쪽부터 빈 화단과 우산, 새싹, 목도리, 창턱 높이, 지붕 높이, 지팡이와 낙엽입니다.'] },
  { id: 'return3', spot: 'bench', zone: 1, eras: [E11], name: '긴 의자', needs: ['projector'], lack: ['카메라의 주인이 무엇을 남기고 싶었는지 먼저 알아야겠다.'], cut: 'autumn', papers: ['back3'],
    hints: ['필름을 보았습니다. 이제 카메라를 돌려줄 차례입니다.', '2011년의 긴 의자입니다.', '2011년의 긴 의자를 누르세요.'] },

  // ── 5막. 첫차 ──
  { id: 'name', spot: 'gate', zone: 1, eras: [N], name: '승강장 문', needs: ['return3'], lack: ['승강장 문이다. 「물건 세 개를 모두 돌려준 근무자만 나갈 수 있음」이라고 적혀 있다.'], device: words([[...'강김박서윤이정한'], [...'가나민새은지하한'], [...'강별빛수아연우진']], ['서', '한', '별']), intro: '「세 물건의 주인은 한 사람이다. 이름을 맞추시오.」', say: '문이 열린다.', clues: ['photos', 'diary', 'letter2', 'lastnote', 'back3'], cut: 'name',
    hints: ['노란 우산은 별이의 것이고, 테이프와 카메라는 아버지가 별이에게 남긴 것입니다. 별이의 진짜 이름을 찾으세요.', '그림일기 표지에 이름이 있고 성만 번졌습니다. 성은 아버지와 같습니다. 별이의 아버지는 새벽역 역장이고, 역장의 이름은 보관소 액자에 있습니다.', '서한별입니다.'] },
  { id: 'gate1', spot: 'gate', zone: 1, eras: [E89, E01, E11], name: '승강장 문', quiet: true, say: '승강장 문은 잠겨 있다. 이 시대에서는 열 수 없는 것 같다.' },
  { id: 'rule', spot: 'rule', zone: 2, name: '신호 규정', papers: ['rule'] },
  { id: 'sign', spot: 'sign', zone: 2, name: '신호기', device: { k: 'keys', labels: COLORS, ans: [2, 3, 1] }, intro: '색깔 버튼이 네 개 있다. 세 번 누르면 첫차에 신호가 전달된다.', say: '멀리서 기적 소리가 대답한다.', clues: ['rule', 'back1', 'back2', 'back3'],
    hints: ['신호기 옆에 걸린 신호 규정과, 돌려준 물건 세 개의 꼬리표 뒷면을 보세요.', '비, 눈, 맑음이 각각 노랑, 파랑, 초록입니다. 첫차 신호는 최근 날씨부터 거꾸로 켭니다.', '초록, 파랑, 노랑입니다.'] },
  { id: 'pclock', spot: 'pclock', zone: 2, name: '승강장 시계', needs: ['sign'], lack: ['시계가 멈춰 있다. 신호부터 보내자.'], device: { k: 'clock', ans: 5 * 12 + 9 }, intro: '멈춘 시계를 첫차 시각에 맞추자. 바늘을 드래그하거나 아래 버튼을 누르면 움직인다.', say: '기차가 들어온다.', clues: ['notice', 'tt1'], cut: 'end',
    hints: ['현재 시간표에는 첫차 시각이 벗겨져 있습니다. 다른 해의 시간표와 게시판의 알림을 보세요.', '1989년에는 6시. 1995년에 25분 당겨지고, 2007년에 10분 늦춰졌습니다.', '5시 45분입니다.'] },
];
/** 대합실 시계를 이 시각에 맞추면 그 해로 간다 */
export const JUMP: { era: number; ans: number; needs: string[]; hints: string[]; clues: string[] }[] = [
  { era: 1, ans: 7 * 12 + 1, needs: ['shutter', 'case'], clues: ['tag1'], hints: ['노란 우산의 꼬리표를 보고 대합실의 큰 시계를 맞추세요.', '여섯 시에는 두 바늘이 위아래로 일직선입니다. 다시 서로 반대쪽을 가리키는 때는 일곱 시를 조금 넘긴 시각입니다.', '7시 5분입니다.'] },
  { era: 2, ans: 5 * 12 + 11, needs: ['return1'], clues: ['tag2', 'notice', 'tt1'], hints: ['테이프의 꼬리표를 보세요. 2001년의 첫차 시각을 알아야 합니다.', '1989년 시간표의 첫차는 6시입니다. 게시판에 1995년에 25분 당겨졌다고 적혀 있습니다. 거기에 20분을 더하세요.', '5시 35분에 20분을 더해 5시 55분입니다.'] },
  { era: 3, ans: 3 * 12 + 8, needs: ['return2'], clues: ['photo', 'tag3'], hints: ['카메라의 꼬리표와 새로 받은 사진을 보세요. 사진은 거울을 찍은 것입니다.', '거울 속에서는 왼쪽과 오른쪽이 바뀝니다. 사진 속 시계는 8시 20분처럼 보입니다.', '3시 40분입니다.'] },
];

// ── 진행 ───────────────────────────────────────────────────────
export interface Play { zone: number; era: number; done: string[]; seen: number[]; p: Record<string, number[]>; lv: Record<string, number>; hints: number; seconds: number; read?: string[] } // read: 펴 본 서류
export const newPlay = (): Play => ({ zone: 0, era: 0, done: [], seen: [0], p: {}, lv: {}, hints: 0, seconds: 0, read: [] });
export const thing = (id: string) => THINGS.find(t => t.id === id)!;
export const has = (s: Play, ids: string[] = []) => ids.every(id => s.done.includes(id));
export const here = (s: Play, t: Thing) => t.zone === s.zone && (t.zone !== 1 || !t.eras || t.eras.includes(s.era));
/** 그 자리를 눌렀을 때 할 일: 아직 안 한 첫 번째, 다 했으면 마지막 */
export const at = (s: Play, spot: string) => { const l = THINGS.filter(t => t.spot === spot && here(s, t)); return l.find(t => !s.done.includes(t.id)) ?? l.at(-1); };
export const lackOf = (s: Play, t: Thing) => { const i = (t.needs ?? []).findIndex(n => !s.done.includes(n)); return i < 0 ? null : t.lack![i]; };
/** 가진 물건 [이름, 쓰는 일] */
export const bag = (s: Play) => THINGS.filter(t => s.done.includes(t.id)).flatMap(t => t.gives ?? []).filter(([, use]) => !s.done.includes(use));
const START: Record<string, (d: Device) => number[]> = { wheels: d => (d as { ans: number[] }).ans.map(() => 0), keys: () => [], clock: () => [4], crank: () => [0], order: d => (d as { ans: number[] }).ans.map((_, i) => i) };
export const state = (s: Play, t: Thing) => s.p[t.id] ?? START[t.device!.k](t.device!);
export const solved = (d: Device, p: number[]) => (d.k === 'clock' || d.k === 'crank' ? p[0] === d.ans : p.length === d.ans.length && p.every((v, i) => v === d.ans[i]));
/** 얻은 서류를 얻은 차례대로 */
export const papers = (s: Play) => [...new Set(s.done.flatMap(id => thing(id).papers ?? []))];
/** 서류를 찾은 때별로 묶는다. 그 서류로 푸는 것을 다 풀었으면 used 로 뺀다. 푸는 데 안 쓰는 서류는 미리 티 나지 않게 그 막이 끝난 뒤에 뺀다 */
export function shelf(s: Play) {
  const SHELF: [string, string][] = [['보관소에서 찾은 것', 'case'], ['현재 대합실에서 찾은 것', 'pclock'], ['1989년에서 찾은 것', 'return1'], ['2001년에서 찾은 것', 'return2'], ['2011년에서 찾은 것', 'return3'], ['승강장에서 찾은 것', 'pclock']];
  const now = SHELF.map(([title]) => ({ title, ids: [] as string[] })), used: string[] = [];
  for (const id of papers(s)) {
    const from = THINGS.find(t => t.papers?.includes(id))!, g = from.zone === 0 ? 0 : from.zone === 2 ? 5 : from.id === 'listen' ? 3 : 1 + from.eras![0], use = THINGS.filter(t => t.clues?.includes(id)), jump = JUMP.filter(j => j.clues.includes(id));
    if (use.length + jump.length ? use.every(t => s.done.includes(t.id)) && jump.every(j => s.seen.includes(j.era)) : s.done.includes(SHELF[g][1])) used.push(id); else now[g].ids.push(id);
  }
  return { now: now.filter(g => g.ids.length), used };
}
/** 2011년 물건에 붙어 있던 쪽지 가운데 본 것 */
export const stickies = (s: Play) => (s.done.includes('files') ? [] : STICKY.filter(([, , n]) => s.done.includes(`s${n}`)).map(([on, t, n]) => `${on}: 「${n}. ${t}」`));
/** 지금 할 수 있는 일(구경거리 빼고). 다른 해에 있는 것도 센다 */
export const open = (s: Play) => THINGS.filter(t => !t.quiet && !s.done.includes(t.id) && has(s, t.needs) && (t.zone === 0 || (t.zone === 1 ? has(s, ['shutter']) : has(s, ['name']))) && (!t.eras || t.eras.some(e => s.seen.includes(e))));
export const nextJump = (s: Play) => JUMP.find(j => !s.seen.includes(j.era) && has(s, j.needs));

const KEY = 'locked-study-night';
export function load(raw: string | null): Play | null {
  try {
    const s = JSON.parse(raw ?? 'null') as Play; if (!s || !ZONE[s.zone] || !YEAR[s.era] || !Array.isArray(s.done) || !Array.isArray(s.seen) || !s.done.every(id => thing(id)) || ![s.hints, s.seconds].every(v => Number.isFinite(v) && v >= 0) || typeof s.lv !== 'object' || !s.lv || (s.read && !Array.isArray(s.read))) return null;
    s.read ??= papers(s); // 이 칸이 생기기 전의 저장
    for (const [id, p] of Object.entries(s.p)) { const d = thing(id)?.device; if (!d || !Array.isArray(p) || !p.every(v => Number.isInteger(v) && v >= 0 && v < 144)) return null; if (d.k === 'wheels' && (p.length !== d.ans.length || p.some((v, i) => v >= d.faces[i].length))) return null; if (d.k === 'order' && [...p].sort().join() !== d.ans.map((_, i) => i).join()) return null; }
    return s;
  } catch { return null; }
}
export const store = {
  get: () => { try { return load(localStorage.getItem(KEY)); } catch { return null; } },
  set: (s: Play) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 저장만 안 됨 */ } },
  clear: () => { try { localStorage.removeItem(KEY); } catch { /* 저장만 안 됨 */ } },
  best: () => { try { return Number(localStorage.getItem(KEY + '-best')) || 0; } catch { return 0; } },
  finish: (sec: number) => { try { localStorage.setItem(KEY + '-best', String(Math.min(store.best() || Infinity, Math.round(sec)))); } catch { /* 저장만 안 됨 */ } },
};
/** 무전기 너머 윤 역장의 말. 진행에 따라 달라진다 */
export const CALLS: [string, string[]][] = [
  ['', ['「윤 역장입니다. 급히 와 줘서 고마워요. 오늘이 이 역의 마지막 밤입니다.」', '「책상 위의 지시서대로만 하면 돼요. 그건 내가 쓴 게 아니라, 예전 역장님이 남긴 겁니다.」']],
  ['drawer', ['「왜 하필 당신이냐고요? 이 동네를 떠난 지 스무 해가 넘었다면서요. 아침이 되면 말해 줄게요.」']],
  ['case', ['「그 세 가지요? 예전 역장님이 끝까지 못 버리게 하셨어요. 주인이 꼭 온다고.」']],
  ['shutter', ['「대합실 시계는 고장 난 지 오래예요. 그런데 이상하게, 바늘을 맞추면 꼭 그때로 돌아간 것 같다고들 해요.」']],
  ['return1', ['「비 오는 날이면 그분은 늘 노란 우산을 들고 나가셨대요. 누구를 마중하러 가는지는 나중에야 알았죠.」']],
  ['return2', ['「그분은 방송을 참 잘하셨는데, 정작 하고 싶은 말은 한 번도 못 하셨어요.」']],
  ['return3', ['「이제 승강장으로 가 보세요. 그리고 명찰, 아직 안 다셨죠? 주인 이름을 알게 되면 뒷면 스티커를 떼어 보세요.」']],
];
