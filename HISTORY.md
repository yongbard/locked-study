# HISTORY

## 2026-12-24 09:16 첫 판

- 한 일: 퍼즐 4개짜리 3D 방 탈출 구현, 자동 플레이로 1280x720 과 390x844 에서 처음부터 탈출까지 확인. 배포는 아직.
- 사용한 데이터: Poly Haven CC0 재질 5개, 모델 3개, HDRI 1개 (data/raw → src/public/assets, 합계 5.2MB)
- 모델·설정: Three.js 0.188, Vite, TypeScript. 번짐 효과, 그림자 2048, 느리면 해상도와 번짐을 낮춤
- 결과 파일: src/, 캡처 data/shots

## 2026-12-24 09:29 배포

- 한 일: 공개 레포 yongbard/locked-study 만들고 push(95b3c57), Pages 를 Actions 배포로 켬. Actions 성공, 페이지와 에셋 200 확인.
- 설정: 대화 기록은 git 에서 뺌. 커밋 이메일은 이 레포에서만 GitHub noreply 주소.
- 결과: https://yongbard.github.io/locked-study/

## 2026-12-24 09:40 조작 나누기

- 한 일: 장치를 돌릴 때 카메라가 같이 도는 문제 고침. 둘러보기(카메라만)와 가까이 보기(장치만, 카메라 고정)로 나눔. 가까이 보기에서는 가장 가까운 부품이 잡힌다. 상자 테두리·뚜껑·틈을 눌러도 다가간다.
- 확인: 자동 플레이 1280x720, 390x844 통과. 둘러보기에서 고리가 안 도는지, 가까이 보기에서 시점이 안 움직이는지 검사 추가.
- 결과 파일: src/main.ts, src/tools/play.mjs
