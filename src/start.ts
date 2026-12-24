// ?room=1~4 는 짧은 방, 나머지는 큰 맵(?map=1~5)
if (new URLSearchParams(location.search).has('room')) void import('./main'); else void import('./big');
