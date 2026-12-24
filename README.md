# puzzle_box_261224 (잠긴 서재)

## JIRA
없음 (취미)

## 목적
폰과 PC 브라우저에서 도는 고화질 3D 퍼즐 방 탈출. 잠긴 서재 네 곳에서 퍼즐 상자를 풀어 문 열쇠를 얻는다.

## 현재 상태
방 4개, 퍼즐 16개 (2026-12-24). 방마다 탈출 장면, 힌트, 이어서 하기. 첫 화면에서 아무 방이나 고를 수 있다.
- 배포: https://yongbard.github.io/locked-study/ (레포 yongbard/locked-study, main push → Actions 가 시험·빌드·배포)
- 남음: 실제 폰에서 프레임과 손가락 조작 확인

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
Poly Haven (https://polyhaven.com, CC0): 나무·가죽·바닥 재질 5개, 램프·촛대·책 모델 3개, 조명 fireplace. 원본은 data/raw (git 에 안 넣음).

## 모델(출처)
상자, 방, 시계, 톱니는 코드로 만든 모형. 글꼴은 고운바탕(SIL OFL, @fontsource/gowun-batang).

## 폴더 구조
```
puzzle_box_261224/
├── README.md, HISTORY.md, package.json, vite.config.ts, tsconfig.json
├── .github/workflows/pages.yml   main push → 시험·빌드 → GitHub Pages
├── src/                          Vite 루트
│   ├── index.html, style.css     화면
│   ├── main.ts                   카메라, 입력, 움직임, 결말, 화질 자동 조절
│   ├── world.ts                  방·상자·소품 모형과 빛
│   ├── textures.ts               캔버스로 그리는 새김·기호·시계판
│   ├── core.ts, core.test.ts     첫째 방 퍼즐 규칙·힌트·저장과 시험
│   ├── rules.ts, rules.test.ts   2 ~ 4번째 방 퍼즐 12개 규칙·힌트·자동 풀이와 시험
│   ├── panels.ts                 2 ~ 4번째 방 퍼즐 12개 모형
│   ├── sound.ts                  합성 소리
│   ├── public/assets/            배포되는 에셋 (npm run assets 가 씀)
│   └── tools/                    fetch-assets·optimize-assets(에셋), shot(단계별 캡처), play·play2(첫째 방·나머지 방 끝까지 자동 플레이), shot2(나머지 방 캡처)
├── data/                         원본 에셋, 캡처 (git 에 안 넣음)
└── conversations/                대화 기록 (git 에 안 넣음)
```

## 실행
게임: npm run dev (http://localhost:5173), 시험: npm test, 형 검사: npm run typecheck, 빌드: npm run build
화면 확인(개발 서버를 켠 뒤): node src/tools/play.mjs 390 844, node src/tools/play2.mjs {방 2 ~ 4} 390 844, node src/tools/shot.mjs data/shots
방 고르기: 주소 뒤에 ?room=1 ~ 4. 화질 고정: 주소 뒤에 ?q=0 (높음), 1, 2 (낮음). 없으면 느릴 때 스스로 내려간다.

## 경로
로컬: C:\Users\USER\Desktop\yongbeom\puzzle_box_261224 (서버 없음)
