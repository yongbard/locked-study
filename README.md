# puzzle_box_261224 (잠긴 서재)

## JIRA
없음 (취미)

## 목적
폰과 PC 브라우저에서 도는 고화질 3D 퍼즐 방 탈출. 잠긴 서재에서 황동 상자를 풀어 문 열쇠를 얻는다.

## 현재 상태
첫 판 완성 (2026-12-24). 퍼즐 4개 + 탈출 장면, 힌트, 이어서 하기, 합성 소리.
- 배포: https://yongbard.github.io/locked-study/ (레포 yongbard/locked-study, main push → Actions 가 시험·빌드·배포)
- 남음: 실제 폰에서 프레임과 손가락 조작 확인

조작: 둘러보기에서 끌면 카메라만 돈다. 상자의 면을 누르면 다가가며 카메라가 고정되고, 끌면 장치만 움직인다. 물러나기 버튼(Esc)으로 돌아온다.

퍼즐 순서와 답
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
│   ├── core.ts, core.test.ts     퍼즐 규칙·힌트·저장과 시험
│   ├── sound.ts                  합성 소리
│   ├── public/assets/            배포되는 에셋 (npm run assets 가 씀)
│   └── tools/                    fetch-assets·optimize-assets(에셋), shot(단계별 캡처), play(끝까지 자동 플레이)
├── data/                         원본 에셋, 캡처 (git 에 안 넣음)
└── conversations/                대화 기록 (git 에 안 넣음)
```

## 실행
게임: npm run dev (http://localhost:5173), 시험: npm test, 형 검사: npm run typecheck, 빌드: npm run build
화면 확인(개발 서버를 켠 뒤): node src/tools/play.mjs 390 844, node src/tools/shot.mjs data/shots
화질 고정: 주소 뒤에 ?q=0 (높음), 1, 2 (낮음). 없으면 느릴 때 스스로 내려간다.

## 경로
로컬: C:\Users\USER\Desktop\yongbeom\puzzle_box_261224 (서버 없음)
