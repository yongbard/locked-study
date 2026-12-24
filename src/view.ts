// 렌더러, 카메라, 후처리, 화질 자동 조절. 짧은 방과 큰 맵이 같이 쓴다.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export function makeView(canvas: HTMLCanvasElement, params: URLSearchParams) {
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#050403');
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 40);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .2, .55, 1); composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // 화질: 0 전부 / 1 해상도 낮춤 / 2 더 낮추고 번짐도 끔. 느리면 스스로 내려간다
  let quality = params.has('q') ? THREE.MathUtils.clamp(Number(params.get('q')) | 0, 0, 2) : 0;
  const autoQuality = !params.has('q');
  function resize() {
    const w = innerWidth, h = innerHeight, ratio = Math.min(devicePixelRatio, [2, 1.3, 1][quality]);
    bloom.enabled = quality < 2;
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
    composer.setPixelRatio(ratio); composer.setSize(w, h);
    camera.aspect = w / h; camera.fov = camera.aspect < .8 ? 56 : 35; camera.updateProjectionMatrix();
  }
  // 두 프레임 사이가 계속 24ms 를 넘으면 화질을 한 단계 내린다
  let slow = 0, frames = 0;
  const pace = (raw: number) => {
    if (!autoQuality || document.hidden || raw >= 500 || quality >= 2) return;
    frames++; if (raw > 24) slow++;
    if (frames >= 90) { if (slow > 55) { quality++; resize(); } frames = slow = 0; }
  };
  return { renderer, scene, camera, composer, resize, pace, quality: () => quality };
}
