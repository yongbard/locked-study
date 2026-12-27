/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

// 「새벽역 유실물 보관소」만 따로 배포할 때(VITE_SOLO=1) 첫 화면의 이름과 설명을 바꾼다
const solo = { name: 'solo', transformIndexHtml: (h: string) => (process.env.VITE_SOLO ? h.replaceAll('잠긴 서재', '새벽역 유실물 보관소').replace(/(name="description" content=")[^"]*/, '$1곧 문을 닫는 역의 마지막 밤, 주인 잃은 물건 세 개를 돌려주는 75분짜리 3D 방 탈출') : h) };

export default defineConfig({
  plugins: [solo],
  root: 'src',
  base: './', // 레포 이름이 정해지기 전이라 상대 경로로 둔다
  server: { host: true, port: 5173 },
  build: { outDir: '../dist', emptyOutDir: true, chunkSizeWarningLimit: 6000 },
  test: {
    environment: 'node',
    include: ['**/*.test.ts'],
    maxWorkers: 10, // 로컬 PC 코어의 절반까지만 쓴다
  },
});
