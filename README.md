# puzzle_box_261224 (잠긴 서재)

## JIRA
없음 (취미)

## 목적
폰과 PC 브라우저에서 도는 고화질 3D 퍼즐 방 탈출. 난이도마다 성격이 다른 큰 맵 다섯 개(각 30분 안팎을 목표), 이야기가 있는 최종 테마 하나(75분 목표), 짧은 방 네 개.

## 현재 상태
최종 테마 1개(자물쇠·장치 17개, 시간 옮기기 3번), 큰 맵 5개(퍼즐 58개), 짧은 방 4개(퍼즐 16개) (2026-12-24). 힌트, 이어서 하기, 가장 빠른 시간 기록.
- 배포: https://yongbard.github.io/locked-study/ (레포 yongbard/locked-study, main push → Actions 가 시험·빌드·배포)
- 최종 테마만 따로: https://yongbard.github.io/dawn-station/ (레포 yongbard/dawn-station 에는 배포 설정만 있고, 코드는 locked-study 의 main 을 받아 VITE_SOLO=1 로 빌드. locked-study 에 push 한 뒤 gh workflow run pages -R yongbard/dawn-station 을 돌려야 바뀐다)
- 남음: 실제 폰에서 프레임과 손가락 조작 확인, 사람이 풀 때 걸리는 시간 확인(30분과 75분은 어림)

최종 테마 「새벽역 유실물 보관소」 (문제는 늘 같다. 답은 src/night.ts)
- 줄거리: 문을 닫는 역의 마지막 밤 근무자가 주인 없는 물건 셋(노란 우산, 카세트테이프, 카메라)을 돌려준다. 대합실의 큰 시계를 맞추면 같은 대합실이 1989, 2001, 2011년으로 바뀌고, 한 해에서 한 일이 다른 해에 남는다. 주인이 누구인지는 끝에 밝혀진다.
- 진행: 뒤져서 서류를 모으고(서류 단추: 찾은 때별 그림 목록, 안 본 것은 새 표시, 다 쓴 것은 접어 둠), 읽고 추리해서 자물쇠를 연다. 75분이 지나도 끝나지 않는다. 힌트는 창에서 문제를 골라 한 단계씩 보고, 다음 힌트는 25초 뒤, 정답은 한 번 더 눌러야 나온다.
- 이동: 문을 눌러서는 가지 않고, 문 앞에 뜨는 노란 버튼을 눌러야 간다. 끌면 둘러보기만 된다. 휠이나 두 손가락으로 확대
- 손으로 하는 것: 셔터 손잡이 돌려 감기, 표 세 장을 숫자판에 겹치기, 테이프를 워크맨에 넣고 감개 돌리기, 명찰 뒤집기
- 참고한 것: 키이스케이프 「필름 바이 밥」의 75분, 드라마, 시간 순서를 쓰는 이야기, 영상 연출이라는 기획만. 문제와 이야기는 새로 만듦.

큰 맵 (문제는 새로 시작할 때마다 달라진다)
| 난이도 | 맵 | 퍼즐 | 성격 |
|---|---|---|---|
| 입문 | 인형사의 작업실 | 13 | 회전판 위 상자 세 개. 한 상자의 네 면을 풀면 장난감이 문의 무늬를 알려 준다 |
| 쉬움 | 유리 온실 | 12 | 가운데 서서 둘러본다. 풀면 화단이 피고, 네 화단의 팻말이 문의 답이다 |
| 보통 | 산꼭대기 천문대 | 11 | 불을 꺼야 보이는 무늬와 별자리. 렌즈 셋을 모아 망원경을 살린다 |
| 어려움 | 가라앉은 잠수정 | 11 | 비상등과 손전등. 전력부터 살리고 두 방을 오가며 신호 넷을 켠다 |
| 최고 어려움 | 가문의 저택 | 11 | 방 다섯 개. 한 방의 물건과 단서를 다른 방에서 쓴다 |

짧은 방
조작: 둘러보기에서 끌면 카메라만 돈다. 상자의 면을 누르면 다가가며 카메라가 고정되고, 끌면 장치만 움직인다. 물러나기 버튼(Esc)으로 돌아온다.

2 ~ 4번째 방은 네 면을 아무 순서로나 푼다. 힌트를 세 번 누르면 그때부터 다음 한 수를 알려 준다. 다시 놓기는 그 면만 처음으로 되돌린다.
- 2 달의 상자: 보석 불 켜기, 밀어 맞추는 그림, 거울로 빛 보내기, 방 안 물건 세기 (창유리 6, 초 4, 책 6)
- 3 별의 상자: 한붓그리기, 천칭 (6+11 = 3+5+9), 종소리 따라 치기, 레버 논리 (둘째와 여섯째만 위)
- 4 물의 상자: 물 나누기 (8·5·3), 물길 잇기, 구슬 굴리기, 원판 옮기기

첫째 방의 퍼즐 순서와 답
1. 오른쪽 면 고리: 바깥 → 가운데 → 안쪽 순서로 돌려 나무 그림을 맞춘다. 고리를 돌리면 바로 안쪽 고리도 같이 돈다.
2. 뒷면 시계: 서랍의 태엽 열쇠를 꽂고 벽시계와 같은 7시 20분으로 맞춘다.
3. 왼쪽 면 기호: 램프를 끄면 보이는 야광 기호 순서(달, 눈, 잎, 별)로 맞춘다.
4. 뚜껑 위 조각: 오른쪽 면과 뒷면 사이에서 살짝 내려다보면 열쇠 모양이 된다. 열쇠를 누르면 탈출.

## 데이터
Poly Haven (https://polyhaven.com, CC0): 나무·가죽·바닥 재질 5개, 램프·촛대·책 모델 3개, 조명 fireplace. 큰 맵용으로 재질 5개(자갈·회벽·대리석·금속판 2), 모델 12개(화분·풀·흉상·석상·말·샹들리에 등), 조명 2개(symmetrical_garden_02, boiler_room)를 더 받음. 최종 테마용으로 재질 4개, 모델 24개를 더 받음. 원본은 data/raw (git 에 안 넣음).

## 모델(출처)
상자, 방, 시계, 톱니는 코드로 만든 모형. 글꼴은 고운바탕(SIL OFL, @fontsource/gowun-batang), 손글씨는 나눔손글씨 펜(SIL OFL, @fontsource/nanum-pen-script). 최종 테마의 서류와 그림자 사람은 캔버스에 그림.

## 폴더 구조
```
puzzle_box_261224/
├── README.md, HISTORY.md, package.json, vite.config.ts, tsconfig.json
├── .github/workflows/pages.yml   main push → 시험·빌드 → GitHub Pages
├── src/                          Vite 루트
│   ├── index.html, style.css     화면
│   ├── start.ts                  주소를 보고 최종 테마(nightplay.ts), 큰 맵(big.ts), 짧은 방(main.ts)을 연다
│   ├── nightplay.ts, night.css   최종 테마 진행: 둘러보기, 다가가기, 서류, 가방, 시간 옮기기, 장면
│   ├── nighthand.ts              최종 테마에서 손으로 만지는 화면: 표 겹치기, 워크맨
│   ├── nightstage.ts             최종 테마의 보관소·대합실(네 시대)·승강장 모형과 빛
│   ├── night.ts, night.test.ts   최종 테마의 내용(할 일, 답, 힌트, 저장)과 시험
│   ├── papers.ts                 최종 테마의 서류 그림
│   ├── big.ts                    큰 맵 진행: 둘러보기, 다가가기, 구역 옮기기, 물건, 결말
│   ├── stage.ts                  큰 맵 다섯 장소의 모형과 빛
│   ├── maps.ts, maps.test.ts     큰 맵의 내용(장치 자리, 잠긴 순서, 단서)과 저장, 끝까지 풀리는지 시험
│   ├── gen.ts, gen.test.ts       난이도와 씨앗으로 문제 만들기와 시험
│   ├── main.ts                   짧은 방 진행
│   ├── world.ts                  짧은 방의 방·상자·소품 모형과 빛
│   ├── view.ts, kit.ts, menu.ts  같이 쓰는 렌더러·화질 조절 / 재질·불러오기 / 맵 고르기
│   ├── textures.ts               캔버스로 그리는 새김·기호·시계판
│   ├── core.ts, core.test.ts     첫째 방 퍼즐 규칙·힌트·저장과 시험
│   ├── rules.ts, rules.test.ts   퍼즐 규칙·힌트·자동 풀이와 시험
│   ├── panels.ts                 퍼즐 모형 18종
│   ├── sound.ts                  합성 소리
│   ├── public/assets/            배포되는 에셋 (npm run assets 가 씀)
│   └── tools/                    fetch-assets·optimize-assets(에셋), shot(단계별 캡처), play·play2(첫째 방·나머지 방 끝까지 자동 플레이), shot2(나머지 방 캡처), play3·shot3(큰 맵 끝까지 자동 플레이·캡처), playnight·shotnight(최종 테마)
├── repos/dawn-station/           최종 테마를 따로 배포하는 레포 (git 에 안 넣음)
├── data/                         원본 에셋, 캡처 (git 에 안 넣음)
└── conversations/                대화 기록 (git 에 안 넣음)
```

## 실행
게임: npm run dev (http://localhost:5173), 시험: npm test, 형 검사: npm run typecheck, 빌드: npm run build
화면 확인(개발 서버를 켠 뒤): node src/tools/play.mjs 390 844, node src/tools/play2.mjs {방 2 ~ 4} 390 844, node src/tools/shot.mjs data/shots
큰 맵 확인: node src/tools/play3.mjs {맵 1 ~ 5} 390 844, node src/tools/shot3.mjs {맵} 960 600 (끝에 near 를 붙이면 장치마다 가까이)
최종 테마만 있는 판: VITE_SOLO=1 npm run dev
최종 테마 확인: node src/tools/playnight.mjs 390 844 (뒤에 막 0 ~ 4 를 붙이면 그 막부터), node src/tools/shotnight.mjs {look, near, paper} 960 600
맵 고르기: 주소 뒤에 ?night=1 (최종 테마), ?map=1 ~ 5 (큰 맵), ?room=1 ~ 4 (짧은 방). 화질 고정: 주소 뒤에 ?q=0 (높음), 1, 2 (낮음). 없으면 느릴 때 스스로 내려간다.

## 경로
로컬: C:\Users\USER\Desktop\yongbeom\puzzle_box_261224 (서버 없음)
