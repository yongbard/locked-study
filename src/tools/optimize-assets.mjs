// data/raw → src/public/assets (WebP 1024, meshopt GLB). 실행: npm run assets
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, simplify, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';
const RAW = 'data/raw', OUT = 'src/public/assets';
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
// 삼각형을 이만큼까지 줄인다
const MAX = { anthurium_botany_01: 14000, calathea_orbifolia_01: 14000, fern_02: 9000, potted_plant_02: 12000, marble_bust_01: 9000, horse_statue_01: 8000, Chandelier_01: 16000, caged_hanging_light: 5000, lifebuoy: 4000, carved_wooden_elephant: 7000, rubber_duck_toy: 5000, gothic_statue: 9000,
  metal_office_desk: 5000, desk_lamp_arm_01: 5000, alarm_clock_01: 5000, vintage_suitcase: 6000, Camera_01: 6000, portable_cassette_player: 5000, korean_public_payphone_01: 9000, korean_fire_extinguisher_01: 4000, CashRegister_01: 8000, painted_wooden_bench: 4000, Television_01: 5000, filmstrip_projector_8mm: 8000, cardboard_box_01: 1500, rubber_boots: 4000, fishermans_hat: 4000, vintage_radio_transceiver: 7000, Megaphone_01: 4000, Ukulele_01: 5000, round_spectacles: 3000, treasure_chest: 6000, baseball_01: 2000, metal_stool_01: 3000, plastic_thermos: 3000, vintage_telephone_wall_clock: 5000 };
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
fs.mkdirSync(OUT, { recursive: true });
const DROP = { brass_candleholders: ['brass_candleholder_03'], book_encyclopedia_set_01: Array.from({ length: 14 }, (_, i) => `book_encyclopedia_set_01_book${String(i + 7).padStart(2, '0')}`) };
await Promise.all([
  ...['rosewood_veneer1', 'wood_table_worn', 'dark_paneled_wood', 'herringbone_parquet', 'brown_leather', 'cobblestone_floor_04', 'blue_plaster_wall', 'marble_01', 'blue_metal_plate', 'green_metal_rust', 'terrazzo_tiles', 'old_linoleum_flooring_01', 'painted_metal_shutter', 'concrete_pavement'].flatMap(id =>
    ['Diffuse', 'nor_gl', 'arm'].map(m => sharp(`${RAW}/${id}/${m}.jpg`).webp({ quality: m === 'nor_gl' ? 88 : 80 }).toFile(`${OUT}/${id}_${m}.webp`))),
  ...['vintage_oil_lamp', 'brass_candleholders', 'book_encyclopedia_set_01', ...Object.keys(MAX)].map(async id => {
    const doc = await io.read(`${RAW}/${id}/${id}.gltf`);
    for (const n of doc.getRoot().listNodes()) if (DROP[id]?.includes(n.getName())) n.dispose();
    if (MAX[id]) { const n = doc.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((a, p) => a + (p.getIndices() ?? p.getAttribute('POSITION')).getCount() / 3, 0); console.log(id, Math.round(n), '삼각형'); await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, MAX[id] / n), error: .02 })); }
    await doc.transform(prune(), dedup(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: MAX[id] ? [512, 512] : [1024, 1024] }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
    await io.write(`${OUT}/${id}.glb`, doc);
  }),
]);
for (const h of ['fireplace', 'symmetrical_garden_02', 'boiler_room']) fs.copyFileSync(`${RAW}/hdri/${h}.hdr`, `${OUT}/${h}.hdr`);
const sizes = fs.readdirSync(OUT).map(f => [f, fs.statSync(`${OUT}/${f}`).size]);
for (const [f, s] of sizes) console.log(f, Math.round(s / 1024) + 'KB');
console.log('합계', (sizes.reduce((a, [, s]) => a + s, 0) / 1048576).toFixed(1) + 'MB');
