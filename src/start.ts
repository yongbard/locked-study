// ?night 와 따로 배포한 주소(VITE_SOLO)는 최종 테마, ?room=1~4 는 짧은 방, 나머지는 큰 맵(?map=1~5)
const q = new URLSearchParams(location.search);
if (import.meta.env.VITE_SOLO || q.has('night')) void import('./nightplay'); else if (q.has('room')) void import('./main'); else void import('./big');
