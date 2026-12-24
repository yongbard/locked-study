// 방과 상자 모형. 움직임은 main.ts 가 한다.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { CODE, TIME } from './core';
import { type Panel, makePanel } from './panels';
import { ROOMS, type Rule } from './rules';
import { canvasTex, dial, engraved, luminous, plaque, rng, scratches, sunburst, tree, wheelBand } from './textures';

export const W = 2.4, H = 1.7, D = 2, BASE = .14;            // 상자 크기, 발 높이
export const TOP = BASE + H, CY = BASE + H / 2;
export const RING_R = [.15, .28, .41, .54];
export const KEY_AT = new THREE.Vector3(0, TOP + .62, 0);
export const KEY_YAW = 2.4, KEY_PITCH = .3;                   // 조각이 열쇠로 보이는 방향
export const DOOR = { x: 1.2, z: -7.9, w: 3.2, h: 7.2, bottom: -4 };
export const KEYHOLE = new THREE.Vector3(DOOR.x + 1.25, -.2, DOOR.z + .2);
const RAD = Math.PI / 180;

export const dirOf = (yaw: number, pitch: number) =>
  new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));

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
const rbox = (w: number, h: number, d: number, r = .02) => worldUV(new RoundedBoxGeometry(w, h, d, 3, r), .6);

/** 방마다 다른 색: 금속, 묵은 금속, 상자와 문의 칠, 벽 */
const LOOK: Record<number, [string, string, string, string]> = { 1: ['#c9954a', '#7d5a2c', '#a5705a', '#c9a184'], 2: ['#c3c8d2', '#6d7482', '#16264f', '#8a9cc4'], 3: ['#d58d66', '#7c4835', '#351545', '#b590c4'], 4: ['#cdb976', '#4d7d6b', '#0c4a4c', '#86b8ae'] };
export async function buildWorld(scene: THREE.Scene, renderer: THREE.WebGLRenderer, num: number, onProgress: (f: number) => void) {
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
  const hdrP = new HDRLoader(manager).loadAsync(base + 'fireplace.hdr');
  const glbP = ['vintage_oil_lamp', 'brass_candleholders', 'book_encyclopedia_set_01'].map(n => gl.loadAsync(`${base}${n}.glb`));

  const scr = scratches();
  const metal = (color: string, roughness: number) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness, roughnessMap: scr });
  const [C1, C2, C3, C4] = LOOK[num], brass = metal(C1, .52), oldBrass = metal(C2, .8), steel = metal('#9aa0a6', .5), iron = metal('#3a3431', .85);
  const wood = pbr('rosewood_veneer1', .8, { ...(num > 1 && { map: null }), color: C3, clearcoat: .55, clearcoatRoughness: .22, roughness: .8 });
  const ebony = pbr('rosewood_veneer1', 1, { color: '#3b2620', clearcoat: .4, clearcoatRoughness: .3 });

  const add = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, shadow = true) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true;
    parent.add(o); return o;
  };
  const tag = <T extends THREE.Object3D>(o: T, kind: string, index = 0) => { o.userData.kind = kind; o.userData.index = index; return o; };
  const hit = (parent: THREE.Object3D, g: THREE.BufferGeometry, kind: string, x = 0, y = 0, z = 0) => {
    const o = add(parent, g, new THREE.MeshBasicMaterial({ visible: false }), x, y, z, false);
    return tag(o, kind);
  };

  // ── 방 ─────────────────────────────────────────────
  const room = new THREE.Group(); scene.add(room);
  const panel = pbr('dark_paneled_wood', .16, { color: C4 });
  const wall = (w: number, h: number, x: number, y: number, z: number, ry: number) => {
    const g = new THREE.PlaneGeometry(w, h), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + x, p.getY(i) + y);
    const m = add(room, g, panel, x, y, z, false); m.rotation.y = ry;
  };
  const dl = DOOR.x - DOOR.w / 2, dr = DOOR.x + DOOR.w / 2, dt = DOOR.bottom + DOOR.h;
  wall(dl + 8, 11, (dl - 8) / 2, 1.5, -8, 0); wall(8 - dr, 11, (dr + 8) / 2, 1.5, -8, 0); wall(DOOR.w, 7 - dt, DOOR.x, (dt + 7) / 2, -8, 0);
  wall(16, 11, 0, 1.5, 8, Math.PI); wall(16, 11, -8, 1.5, 0, Math.PI / 2); wall(16, 11, 8, 1.5, 0, -Math.PI / 2);
  const floor = add(room, new THREE.PlaneGeometry(16, 16), pbr('herringbone_parquet', 5, { color: '#7a5a44' }), 0, -4, 0, false); floor.rotation.x = -Math.PI / 2;
  const ceil = add(room, new THREE.PlaneGeometry(16, 16), new THREE.MeshStandardMaterial({ color: '#1a1412' }), 0, 7, 0, false); ceil.rotation.x = Math.PI / 2;

  // 문
  const doorLight = add(room, new THREE.PlaneGeometry(DOOR.w, DOOR.h), new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0) }), DOOR.x, DOOR.bottom + DOOR.h / 2, -8.6, false);
  for (const s of [-1, 1]) add(room, rbox(.28, DOOR.h + .2, .4), ebony, DOOR.x + s * (DOOR.w / 2 + .1), DOOR.bottom + DOOR.h / 2, -7.95);
  add(room, rbox(DOOR.w + .7, .36, .5), ebony, DOOR.x, dt + .15, -7.95);
  const door = new THREE.Group(); door.position.set(dl, 0, DOOR.z); room.add(door);
  add(door, rbox(DOOR.w, DOOR.h, .16), wood, DOOR.w / 2, DOOR.bottom + DOOR.h / 2, 0);
  for (const [y, h] of [[-2.35, 2.3], [1.45, 2.7]]) for (const x of [.85, 2.35]) {
    add(door, rbox(1.1, h, .1, .04), ebony, x, y, .06); add(door, rbox(.86, h - .24, .1, .05), wood, x, y, .1);
  }
  add(door, rbox(.34, .95, .06), brass, KEYHOLE.x - dl, KEYHOLE.y + .15, .11);
  const knob = add(door, new THREE.SphereGeometry(.14, 24, 16), brass, KEYHOLE.x - dl, KEYHOLE.y + .42, .28); knob.scale.z = .8;
  add(door, new THREE.CylinderGeometry(.045, .045, .02, 20).rotateX(Math.PI / 2), iron, KEYHOLE.x - dl, KEYHOLE.y + .03, .145);
  add(door, rbox(.04, .13, .02, .005), iron, KEYHOLE.x - dl, KEYHOLE.y - .05, .142);
  hit(door, new THREE.BoxGeometry(DOOR.w, DOOR.h, .5), 'door', DOOR.w / 2, DOOR.bottom + DOOR.h / 2, 0);

  // 시계판과 바늘 (벽시계와 상자 시계가 같이 쓴다)
  const dialMat = new THREE.MeshStandardMaterial({ map: canvasTex(1024, 1024, dial), roughness: .55 });
  const glass = new THREE.MeshStandardMaterial({ color: '#fff', roughness: .04, metalness: 0, transparent: true, opacity: .07, depthWrite: false });
  const handGeo = (len: number, w: number) => {
    const s = new THREE.Shape(); s.moveTo(-w * .5, -len * .16); s.lineTo(w * .5, -len * .16); s.lineTo(w * .35, len * .5); s.lineTo(w, len * .62); s.lineTo(0, len); s.lineTo(-w, len * .62); s.lineTo(-w * .35, len * .5);
    return new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2 });
  };
  const blued = new THREE.MeshStandardMaterial({ color: '#1b1d2b', metalness: .9, roughness: .35 });
  const makeClock = (parent: THREE.Object3D, R: number) => {
    const g = new THREE.Group(); parent.add(g);
    add(g, new THREE.CircleGeometry(R, 64), dialMat, 0, 0, .02);
    add(g, new THREE.TorusGeometry(R + .02, R * .075, 16, 72), brass, 0, 0, .03);
    add(g, new THREE.TorusGeometry(R + R * .12, R * .035, 12, 72), oldBrass, 0, 0, .015);
    const hour = add(g, handGeo(R * .52, R * .055), blued, 0, 0, .035), minute = add(g, handGeo(R * .82, R * .04), blued, 0, 0, .055);
    add(g, new THREE.SphereGeometry(R * .055, 20, 12), brass, 0, 0, .075);
    const gls = add(g, new THREE.CircleGeometry(R, 48), glass, 0, 0, .1, false); gls.receiveShadow = false;
    return { g, hour, minute };
  };
  const wc = makeClock(room, 1.05); wc.g.position.set(-2.9, 2.5, -7.9); tag(wc.g, 'wallclock');
  wc.hour.rotation.z = -(TIME.hour * 30 + TIME.minute / 2) * RAD; wc.minute.rotation.z = -TIME.minute * 6 * RAD;

  // 창문 (밤하늘)
  const night = canvasTex(256, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b1a38'); g.addColorStop(1, '#3a5378'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const r = rng(11); c.fillStyle = '#dfe9ff'; for (let i = 0; i < 70; i++) { c.globalAlpha = .3 + r() * .6; c.fillRect(r() * w, r() * h * .8, 1.6, 1.6); }
    c.globalAlpha = 1; c.shadowColor = '#cfe0ff'; c.shadowBlur = 40; c.beginPath(); c.arc(165, 130, 27, 0, 7); c.fill();
  });
  const win = new THREE.Group(); win.position.set(-7.9, 1.6, .6); win.rotation.y = Math.PI / 2; room.add(win);
  add(win, new THREE.PlaneGeometry(2.8, 5), new THREE.MeshBasicMaterial({ map: night }), 0, 0, 0, false);
  for (const x of [-1.45, 0, 1.45]) add(win, rbox(x ? .22 : .1, 5.2, .22), ebony, x, 0, .05);
  for (const y of [-2.55, -.85, .85, 2.55]) add(win, rbox(3.1, Math.abs(y) > 1 ? .22 : .1, .22), ebony, 0, y, .05);

  // 책상
  add(room, rbox(9, .26, 7.6, .06), pbr('wood_table_worn', .45, { color: '#b98c6e' }), 0, -.13, 0);
  for (const x of [-4, 4]) for (const z of [-3.3, 3.3]) add(room, rbox(.4, 3.8, .4), ebony, x, -2.1, z);
  add(room, rbox(5, .03, 4.2, .014), pbr('brown_leather', .8, { color: '#6d8f78', normalScale: new THREE.Vector2(.45, .45), metalness: 0, envMapIntensity: .5 }), 0, .012, 0);
  add(room, rbox(5.14, .02, 4.34, .009), oldBrass, 0, .008, 0);

  // 물건이 놓인 자리의 그늘
  const shadeTex = canvasTex(128, 128, c => { const g = c.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, "rgba(0,0,0,.95)"); g.addColorStop(.55, "rgba(0,0,0,.6)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  for (const [x, z, sx, sz] of [[0, 0, 3.6, 3.1], [-2.35, -2.3, 1.1, 1.1], [3.1, 2, 1.6, 1.2]]) {
    const o = add(room, new THREE.PlaneGeometry(sx, sz).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadeTex, transparent: true, depthWrite: false }), x, .032, z, false); o.receiveShadow = false;
  }

  // ── 상자 ────────────────────────────────────────────
  const box = tag(new THREE.Group(), 'box'); scene.add(box);
  const t = .1;
  add(box, rbox(W - .06, H, t), wood, 0, CY, D / 2 - t / 2); add(box, rbox(W - .06, H, t), wood, 0, CY, -D / 2 + t / 2);
  add(box, rbox(t, H, D - .06), wood, W / 2 - t / 2, CY, 0); add(box, rbox(t, H, D - .06), wood, -W / 2 + t / 2, CY, 0);
  add(box, rbox(W - .1, .08, D - .1), wood, 0, BASE + .04, 0);
  const well = TOP - .38; // 톱니가 놓이는 바닥
  add(box, rbox(W - .16, .04, D - .16), oldBrass, 0, well, 0);
  // 모서리 테와 귀퉁이
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    add(box, rbox(.1, H, .1, .025), brass, sx * (W / 2 - .02), CY, sz * (D / 2 - .02));
    for (const y of [BASE + .08, TOP - .08]) add(box, rbox(.21, .21, .21, .045), brass, sx * (W / 2 - .055), y, sz * (D / 2 - .055));
    const foot = add(box, new THREE.LatheGeometry([[0, 0], [.1, 0], [.13, .03], [.12, .07], [.07, .1], [.09, .15], [0, .15]].map(p => new THREE.Vector2(...p as [number, number])), 28), brass, sx * (W / 2 - .14), 0.02, sz * (D / 2 - .14));
    foot.scale.y = .95;
  }
  for (const y of [BASE + .03, TOP - .03]) {
    for (const s of [-1, 1]) { add(box, rbox(W, .07, .07, .02), brass, 0, y, s * (D / 2 - .015)); add(box, rbox(.07, .07, D, .02), brass, s * (W / 2 - .015), y, 0); }
  }
  const rivets: THREE.Vector3[] = [];
  for (const s of [-1, 1]) for (const y of [BASE + .03, TOP - .03]) {
    for (let i = -3; i <= 3; i++) rivets.push(new THREE.Vector3(i * .29, y, s * (D / 2 + .02)));
    for (let i = -2; i <= 2; i++) rivets.push(new THREE.Vector3(s * (W / 2 + .02), y, i * .32));
  }
  const rv = new THREE.InstancedMesh(new THREE.SphereGeometry(.018, 12, 8), oldBrass, rivets.length);
  rivets.forEach((p, i) => rv.setMatrixAt(i, new THREE.Matrix4().setPosition(p))); box.add(rv);

  const face = (kind: string, ry: number, dist: number) => {
    const g = tag(new THREE.Group(), kind); g.rotation.y = ry; g.position.set(Math.sin(ry) * dist, CY, Math.cos(ry) * dist); box.add(g); return g;
  };
  const front = face('front', 0, D / 2), right = face('right', Math.PI / 2, W / 2), back = face('back', Math.PI, D / 2), left = face('left', -Math.PI / 2, W / 2);
  const plate = (parent: THREE.Object3D, text: string, y: number, w = 1.5) => {
    const sides = brass, facee = engraved(2048, Math.round(2048 * .17 / w), plaque(text), brass, .8);
    add(parent, rbox(w + .04, .21, .02, .009), sides, 0, y, .008);
    add(parent, new THREE.PlaneGeometry(w, .17), facee, 0, y, .0195);
  };

  // 2번째 방부터: 면마다 퍼즐 하나와 보석 한 쌍
  const panels: { g: THREE.Group; rule: Rule; panel: Panel }[] = [];
  const gemMat = () => new THREE.MeshPhysicalMaterial({ color: '#4a1210', roughness: .08, metalness: .1, clearcoat: 1, emissive: '#ff3a14', emissiveIntensity: 0, flatShading: true });
  let gems: THREE.MeshPhysicalMaterial[] = [];
  if (num > 1) [front, right, back, left].forEach((f, i) => {
    const rule = ROOMS[num][i], g = new THREE.Group(), m = gemMat(); g.position.y = .14; f.add(g); gems.push(m);
    panels.push({ g, rule, panel: makePanel(rule, { add, rbox, brass, oldBrass, steel, iron, ebony }, g) }); plate(f, rule.plate, -.625, 1.26);
    for (const s of [-1, 1]) { add(f, new THREE.TorusGeometry(.05, .013, 12, 32), brass, s * .755, -.625, .02); add(f, new THREE.IcosahedronGeometry(.047, 1), m, s * .755, -.625, .02); }
  });
  // 첫째 방의 네 면
  const one = num > 1 ? null : (() => {
  // 앞: 햇살 원판과 단계 보석
  add(front, new THREE.CylinderGeometry(.64, .67, .05, 72).rotateX(Math.PI / 2), brass, 0, .1, .015);
  add(front, new THREE.CircleGeometry(.62, 72), engraved(1024, 1024, sunburst, brass), 0, .1, .0415);
  add(front, new THREE.SphereGeometry(.17, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, .5), oldBrass, 0, .1, .04);
  add(front, new THREE.TorusGeometry(.17, .018, 12, 48), brass, 0, .1, .045);
  gems = [0, 1, 2, 3].map(i => {
    const a = (135 - i * 90) * RAD, x = Math.cos(a) * .484, y = .1 + Math.sin(a) * .484;
    add(front, new THREE.TorusGeometry(.066, .016, 12, 32), brass, x, y, .05);
    const m = gemMat();
    add(front, new THREE.IcosahedronGeometry(.062, 1), m, x, y, .05); return m;
  });
  plate(front, '문은 상자가 열어 준다', -.66, 1.3);

  // 오른쪽: 고리 그림
  const treeMat = engraved(1024, 1024, tree, brass);
  const ringUV = (g: THREE.BufferGeometry) => { const p = g.attributes.position, uv = g.attributes.uv, R = RING_R[3]; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * R) + .5, p.getY(i) / (2 * R) + .5); return g; };
  const ringBase = new THREE.Group(); ringBase.position.set(0, .2, 0); right.add(ringBase);
  add(ringBase, ringUV(new THREE.CircleGeometry(RING_R[0] - .006, 48)), treeMat, 0, 0, .06);
  add(ringBase, new THREE.CylinderGeometry(.57, .57, .02, 72).rotateX(Math.PI / 2), iron, 0, 0, .01);
  add(ringBase, new THREE.TorusGeometry(.575, .035, 16, 80), brass, 0, 0, .03);
  const rings = [0, 1, 2].map(i => {
    const s = new THREE.Shape(); s.absarc(0, 0, RING_R[i + 1] - .008, 0, Math.PI * 2);
    const h = new THREE.Path(); h.absarc(0, 0, RING_R[i] + .004, 0, Math.PI * 2, true); s.holes.push(h);
    const g = new THREE.Group(); ringBase.add(g); tag(g, 'ring', i);
    add(g, ringUV(new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .004, bevelThickness: .006, bevelSegments: 2, curveSegments: 72 })), treeMat, 0, 0, .022 - i * .004);
    return g;
  });
  plate(right, '흩어진 나무를 다시 세워라', -.47, 1.35);
  const drawer = new THREE.Group(); right.add(drawer);
  const dy = -.69;
  add(drawer, rbox(1.1, .19, .06, .015), ebony, 0, dy, 0); add(drawer, rbox(1.14, .02, .07, .008), brass, 0, dy + .1, 0); add(drawer, rbox(1.14, .02, .07, .008), brass, 0, dy - .1, 0);
  add(drawer, new THREE.SphereGeometry(.035, 20, 14), brass, 0, dy, .055);
  add(drawer, rbox(1.02, .02, .7, .005), ebony, 0, dy - .07, -.35);
  for (const s of [-1, 1]) add(drawer, rbox(.02, .15, .7, .005), ebony, s * .51, dy - .01, -.35);
  // 태엽 열쇠
  const winder = new THREE.Group();
  add(winder, new THREE.CylinderGeometry(.022, .022, .2, 16).rotateX(Math.PI / 2), steel, 0, 0, 0);
  for (const s of [-1, 1]) { const w = add(winder, new THREE.TorusGeometry(.055, .017, 10, 28), brass, s * .06, 0, .12); w.scale.x = 1.15; }
  hit(drawer, new THREE.BoxGeometry(1.2, .34, .62), 'winder', 0, dy + .06, -.22); // 열린 서랍 어디를 눌러도 집힌다
  const winderSpot = new THREE.Group(); winderSpot.position.set(0, dy - .01, -.28); winderSpot.rotation.set(-Math.PI / 2 + .25, 0, .5); winderSpot.scale.setScalar(1.3); drawer.add(winderSpot);
  winderSpot.add(winder);

  // 뒤: 시계
  const clk = makeClock(back, .54); clk.g.position.y = .16; tag(clk.g, 'clock');
  const hole = new THREE.Group(); hole.position.set(0, -.2, .03); clk.g.add(hole);
  add(hole, new THREE.TorusGeometry(.036, .011, 10, 28), brass); add(hole, new THREE.CircleGeometry(.034, 24), iron, 0, 0, .002);
  plate(back, '이 방의 시간이 멈춘 그 순간으로', -.62, 1.5);

  // 왼쪽: 기호 원통과 덮개
  const bay = tag(new THREE.Group(), 'bay'); bay.position.y = .12; left.add(bay);
  const band = canvasTex(2048, 256, (c, w, h) => { c.fillStyle = '#e9dcbd'; c.fillRect(0, 0, w, h); c.strokeStyle = c.fillStyle = '#20140b'; c.lineCap = 'round'; wheelBand(c, w, h); });
  const bandMat = new THREE.MeshStandardMaterial({ map: band, bumpMap: band, bumpScale: 1.5, roughness: .5, metalness: .05 });
  const wheels = CODE.map((_, i) => {
    const g = tag(new THREE.Group(), 'wheel', i); g.position.x = (i - 1.5) * .35; bay.add(g);
    add(g, new THREE.CylinderGeometry(.3, .3, .3, 64, 1, true).rotateZ(Math.PI / 2), bandMat);
    for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(.31, .31, .02, 64).rotateZ(Math.PI / 2), brass, s * .155);
    return g;
  });
  for (const s of [-1, 1]) add(bay, new THREE.CylinderGeometry(.37, .37, .05, 64).rotateZ(Math.PI / 2), brass, s * .74);
  for (const y of [-.4, .4]) add(bay, rbox(1.56, .07, .06, .015), brass, 0, y, .01);
  // 지금 읽는 줄 표시
  for (const s of [-1, 1]) { const c = add(bay, new THREE.ConeGeometry(.03, .06, 16), oldBrass, s * .74, 0, .385); c.rotation.z = s * Math.PI / 2; }
  const shell = new THREE.Group(); bay.add(shell);
  const shellMat = brass.clone(); shellMat.side = THREE.DoubleSide;
  add(shell, new THREE.CylinderGeometry(.335, .335, 1.42, 64, 1, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), shellMat);
  for (const x of [-.5, -.25, 0, .25, .5]) add(shell, new THREE.TorusGeometry(.337, .01, 8, 48, Math.PI).rotateZ(-Math.PI / 2).rotateY(-Math.PI / 2), oldBrass, x);
  plate(left, '빛이 사라져야 보이는 것이 있다', -.58, 1.5);
  return { rings, ringBase, drawer, winder, winderSpot, hole, clock: clk, bay, wheels, shell };
  })();

  // 뚜껑
  const lids = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(s * W / 2, TOP - .002, 0); box.add(g);
    add(g, rbox(W / 2 - .015, .08, D, .02), wood, -s * W / 4, .045, 0);
    for (const z of [-1, 1]) add(g, rbox(W / 2 - .012, .09, .09, .02), brass, -s * W / 4, .045, z * (D / 2 - .035));
    add(g, rbox(.09, .092, D, .02), brass, -s * (W / 2 - .05), .046, 0); add(g, rbox(.07, .09, D, .02), brass, -s * .035, .045, 0);
    add(g, new THREE.CylinderGeometry(.2, .2, .012, 6), oldBrass, -s * W / 4, .088, -.62); add(g, new THREE.CylinderGeometry(.2, .2, .012, 6), oldBrass, -s * W / 4, .088, .62);
    return g;
  });

  // 톱니
  const gear = (r: number, n: number, th: number) => {
    const s = new THREE.Shape(), q = Math.PI * 2 / n, o = r * .13;
    for (let i = 0; i < n; i++) for (const [f, R] of [[0, r - o], [.22, r - o], [.32, r + o * .5], [.62, r + o * .5], [.72, r - o]] as const) {
      const a = (i + f) * q; s[i + f ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R);
    }
    if (r > .18) for (let i = 0; i < 5; i++) { const h = new THREE.Path(), a = i * Math.PI * .4; h.absarc(Math.cos(a) * r * .5, Math.sin(a) * r * .5, r * .19, 0, 7, true); s.holes.push(h); }
    return new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelSize: .005, bevelThickness: .005, bevelSegments: 1, curveSegments: 20 }).rotateX(-Math.PI / 2);
  };
  const ruby = new THREE.MeshPhysicalMaterial({ color: '#b3122e', roughness: .05, clearcoat: 1, emissive: '#50040c' });
  const gears = ([[-.62, .3, .36, 24, 1, 0], [-.05, .42, .24, 16, 0, .05], [.55, .3, .38, 26, 1, 0], [.38, -.42, .3, 20, 0, .05], [-.3, -.4, .32, 22, 1, .02], [-.86, -.45, .2, 14, 0, .06], [.92, -.35, .16, 12, 1, .04]] as const).map(([x, z, r, n, m, y], i) => {
    const g = add(box, gear(r, n, .05), m ? brass : steel, x, well + .04 + y, z);
    add(g, new THREE.CylinderGeometry(.035, .035, .1, 20), oldBrass, 0, .05, 0); add(g, new THREE.SphereGeometry(.024, 16, 10), ruby, 0, .1, 0);
    g.userData.speed = (i % 2 ? -1 : 1) * .22 / r; return g;
  });
  const wellLight = new THREE.PointLight('#ffb35c', 0, 4, 2); wellLight.position.set(0, well + .75, 0); box.add(wellLight);

  // 야광 기호
  const glow = num > 1 ? [] : [
    { p: front, x: .92, y: -.36 }, { p: right, x: -.79, y: .5 }, { p: back, x: -.93, y: .5 },
  ].map(({ p, x, y }, i) => lum(p, i, x, y, .012));
  function lum(p: THREE.Object3D, i: number, x: number, y: number, z: number) {
    const m = new THREE.MeshBasicMaterial({ map: luminous(CODE[i], i + 1), color: new THREE.Color(.35, 1.5, 1.15), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const o = add(p, new THREE.PlaneGeometry(.3, .375), m, x, y, z, false); o.receiveShadow = false; return o;
  }
  if (num === 1) { const topGlow = lum(lids[1], 3, -W / 4, 0, .1); topGlow.position.set(-W / 4, .092, 0); topGlow.rotation.x = -Math.PI / 2; glow.push(topGlow); }

  // 열쇠 조각. 로컬 +z 가 정답 시선이고, off 만큼 시선 방향으로 흩어져 있다
  const key = tag(new THREE.Group(), 'key'); key.position.copy(KEY_AT); key.lookAt(KEY_AT.clone().add(dirOf(KEY_YAW, KEY_PITCH))); scene.add(key);
  const keyMat = brass.clone(); keyMat.color.set('#ffc766'); keyMat.roughness = .35; keyMat.emissive.set('#ff9a2e'); keyMat.emissiveIntensity = 0;
  const r2 = rng(42), parts: THREE.Mesh[] = [];
  const part = (g: THREE.BufferGeometry, x: number, y: number) => {
    // 조각의 원점을 열쇠 중심에 두어, 크기를 바꿔도 시선 위에 머문다
    const o = add(key, g.translate(x, y, 0), keyMat); o.userData.off = (r2() * .55 + .2) * (parts.length % 2 ? 1 : -1); parts.push(o);
  };
  for (let i = 0; i < 9; i++) part(new THREE.TorusGeometry(.2, .032, 12, 14, Math.PI * 2 / 9 * 1.01).rotateZ(i * Math.PI * 2 / 9), 0, .34);
  for (let i = 0; i < 4; i++) part(new THREE.CylinderGeometry(.034, .034, .172, 18), 0, .055 - i * .17);
  part(new THREE.TorusGeometry(.045, .022, 12, 28).rotateX(Math.PI / 2), 0, .1);
  part(rbox(.17, .055, .045, .01), .1, -.5); part(rbox(.12, .055, .045, .01), .075, -.36); part(rbox(.05, .19, .045, .01), .18, -.43);
  hit(key, new THREE.SphereGeometry(.62, 12, 8), 'key');

  // ── 소품 ────────────────────────────────────────────
  const [lampG, candleG, booksG] = (await Promise.all(glbP)).map(g => g.scene);
  for (const g of [lampG, candleG, booksG]) g.traverse(o => { if (o instanceof THREE.Mesh) { const tr = (o.material as THREE.Material).transparent; o.castShadow = !tr; o.receiveShadow = !tr; } });
  const lamp = tag(new THREE.Group(), 'lamp'); lamp.add(lampG); lampG.scale.setScalar(2.9); lamp.position.set(-2.35, 0, -2.3); scene.add(lamp);
  hit(lamp, new THREE.CylinderGeometry(.5, .5, 2.5, 10), 'lamp', 0, 1.2, 0);
  const candle = tag(new THREE.Group(), 'candle'); candle.add(candleG); candleG.scale.setScalar(2.9); candle.position.set(3.1, 0, 2); candle.rotation.y = .6; scene.add(candle);
  booksG.scale.setScalar(4.6); booksG.rotation.set(0, 0, Math.PI / 2);
  const books = tag(new THREE.Group(), 'books'); books.add(booksG); books.position.set(3.4, .06, -2.3); books.rotation.y = .5; scene.add(books);
  const flames: THREE.Object3D[] = [];
  for (const g of [lampG, candleG]) g.traverse(o => { if (o instanceof THREE.Mesh && /flame/i.test((o.material as THREE.Material).name)) {
    const m = o.material as THREE.MeshStandardMaterial; m.emissive.set('#ff9b3d'); m.emissiveMap = m.map; m.emissiveIntensity = 5; m.depthWrite = false; m.side = THREE.DoubleSide; flames.push(o);
  } });

  // ── 빛 ──────────────────────────────────────────────
  const hdr = await hdrP; hdr.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(hdr).texture; hdr.dispose(); pm.dispose();
  const spot = new THREE.SpotLight('#fff0dc', 420, 24, .6, .8, 2); spot.position.set(3.2, 6.6, 5.4); spot.target.position.set(0, .6, 0);
  spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.camera.near = 2; spot.shadow.camera.far = 16; spot.shadow.bias = -.0004; spot.shadow.normalBias = .02; spot.shadow.radius = 5;
  scene.add(spot, spot.target);
  const lampLight = new THREE.PointLight('#ff9d4a', 14, 16, 2); lampLight.position.set(-2.35, 2.2, -2.3); scene.add(lampLight);
  const candleLight = new THREE.PointLight('#ff8c3a', 7, 12, 2); candleLight.position.set(3, 2, 2.1); scene.add(candleLight);
  const moon = new THREE.DirectionalLight('#7fa3e6', .9); moon.position.set(-7, 4, 1.5); scene.add(moon);
  const doorGlow = new THREE.PointLight('#fff0d0', 0, 20, 1.6); doorGlow.position.set(DOOR.x, .5, -8.3); scene.add(doorGlow);

  // 먼지
  const dr2 = rng(5), pts = new Float32Array(180 * 3).map((_, i) => (i % 3 === 1 ? dr2() * 5 : (dr2() - .5) * 9));
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const dustMap = canvasTex(32, 32, (c) => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); });
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: dustMap, color: '#ffcf96', size: .028, transparent: true, opacity: .4, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(dust);

  // one 은 첫째 방에만 있다. main.ts 가 방 번호를 보고 쓴다
  return { ...one!, panels, box, lids, gears, wellLight, glow, gems, key, keyMat, parts, door, doorLight, doorGlow, lamp, flames, spot, lampLight, candleLight, moon, dust,
    faces: { front, right, back, left }, targets: [box, room, lamp, candle, books, key] as THREE.Object3D[] };
}
