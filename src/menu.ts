// 첫 화면의 맵 고르기. 짧은 방과 큰 맵이 같이 쓴다.
import { store } from './core';
import { MAPS, saves } from './maps';
import { store as night } from './night';
export function menu(params: URLSearchParams) {
  const go = (k: 'map' | 'room' | 'night', n: number) => { for (const q of ['map', 'room', 'night']) params.delete(q); params.set(k, String(n)); location.search = params.toString(); };
  const nav = document.getElementById('maps')!, rooms = document.getElementById('rooms')!, best = saves.done(), done = store.done(), room = Number(params.get('room')), final = params.has('night'), map = room || final ? 0 : Number(params.get('map')) || 1;
  const button = (to: HTMLElement, title: string, note: string, now: boolean, f: () => void) => { const b = document.createElement('button'), m = document.createElement('small'); b.textContent = title; m.textContent = note; b.append(m); if (now) b.setAttribute('aria-current', 'true'); b.onclick = () => { if (!now) f(); }; to.append(b); };
  { const t = night.best(); button(document.getElementById('finale')!, '최종 테마 · 새벽역 유실물 보관소', t ? `클리어 ${Math.floor(t / 60)}분 ${t % 60}초` : night.get() ? '진행 중' : '75분 · 이야기가 있는 방 탈출', final, () => { if (import.meta.env.DEV) go('night', 1); else location.href = 'https://yongbard.github.io/dawn-station/'; }); }
  for (const m of MAPS) { const t = best[m.level]; button(nav, `${m.grade} · ${m.name}`, t ? `탈출 성공 ${Math.floor(t / 60)}분 ${t % 60}초` : saves.get(m) ? '진행 중' : '', map === m.level, () => go('map', m.level)); }
  ['나무의 상자', '달의 상자', '별의 상자', '물의 상자'].forEach((t, i) => button(rooms, t, done.includes(i + 1) ? '탈출 성공' : '', room === i + 1, () => go('room', i + 1)));
  if (room) (document.getElementById('short') as HTMLDetailsElement).open = true;
}
