// 재질, 불러오기, 모형 만드는 도구. 짧은 방(world.ts)과 큰 맵(stage.ts)이 같이 쓴다.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { engraved, plaque, scratches } from './textures';

/** 면 방향에 맞춰 실제 크기대로 UV 를 다시 깐다 */
function worldUV<T extends THREE.BufferGeometry>(g: T, scale: number): T {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i));
    const [u, v] = z >= x && z >= y ? [p.getX(i), p.getY(i)] : x >= y ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getZ(i)];
    uv[i * 2] = u * scale; uv[i * 2 + 1] = v * scale;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
export const rbox = (w: number, h: number, d: number, r = .02) => worldUV(new RoundedBoxGeometry(w, h, d, 3, r), .6);


export function makeKit(c1: string, c2: string, onProgress: (f: number) => void) {
  const manager = new THREE.LoadingManager();
  manager.onProgress = (_u, a, b) => onProgress(a / b);
  const base = import.meta.env.BASE_URL + 'assets/';
  const tl = new THREE.TextureLoader(manager);
  const gl = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);

  const pbr = (id: string, rep: number, o: THREE.MeshPhysicalMaterialParameters = {}) => {
    const t = (m: string, srgb = false) => {
      const x = tl.load(`${base}${id}_${m}.webp`);
      x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(rep, rep); x.anisotropy = 8;
      if (srgb) x.colorSpace = THREE.SRGBColorSpace;
      return x;
    };
    const arm = t('arm');
    const p = { map: t('Diffuse', true), normalMap: t('nor_gl'), roughnessMap: arm, ...o };
    return o.clearcoat ? new THREE.MeshPhysicalMaterial(p) : new THREE.MeshStandardMaterial(p);
  };

  const scr = scratches();
  const metal = (color: string, roughness: number) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness, roughnessMap: scr });
  const brass = metal(c1, .52), oldBrass = metal(c2, .8), steel = metal('#9aa0a6', .5), iron = metal('#3a3431', .85);
  const ebony = pbr('rosewood_veneer1', 1, { color: '#3b2620', clearcoat: .4, clearcoatRoughness: .3 });
  const add = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, shadow = true) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true;
    parent.add(o); return o;
  };
  const tag = <T extends THREE.Object3D>(o: T, kind: string, index = 0) => { o.userData.kind = kind; o.userData.index = index; return o; };
  const hit = (parent: THREE.Object3D, g: THREE.BufferGeometry, kind: string, x = 0, y = 0, z = 0, index = 0) => {
    const o = add(parent, g, new THREE.MeshBasicMaterial({ visible: false }), x, y, z, false);
    return tag(o, kind, index);
  };
  const plate = (parent: THREE.Object3D, text: string, y: number, w = 1.5) => {
    add(parent, rbox(w + .04, .21, .02, .009), brass, 0, y, .008);
    add(parent, new THREE.PlaneGeometry(w, .17), engraved(2048, Math.round(2048 * .17 / w), plaque(text), brass, .8), 0, y, .0195);
  };
  return { add, tag, hit, pbr, metal, plate, rbox, brass, oldBrass, steel, iron, ebony,
    hdr: (id: string) => new HDRLoader(manager).loadAsync(`${base}${id}.hdr`), glb: (id: string) => gl.loadAsync(`${base}${id}.glb`) };
}
export type Tools = ReturnType<typeof makeKit>;
