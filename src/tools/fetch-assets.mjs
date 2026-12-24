// Poly Haven(CC0) 에셋을 data/raw 에 받는다. 실행: node src/tools/fetch-assets.mjs
import { mkdir, writeFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
const H = { 'User-Agent': 'asset-fetch/1.0' };
const RAW = 'data/raw';
const TEXTURES = ['rosewood_veneer1', 'wood_table_worn', 'dark_paneled_wood', 'herringbone_parquet', 'brown_leather', 'cobblestone_floor_04', 'blue_plaster_wall', 'marble_01', 'blue_metal_plate', 'green_metal_rust', 'terrazzo_tiles', 'old_linoleum_flooring_01', 'painted_metal_shutter', 'concrete_pavement'];
const MODELS = ['vintage_oil_lamp', 'book_encyclopedia_set_01', 'brass_candleholders', 'anthurium_botany_01', 'calathea_orbifolia_01', 'fern_02', 'potted_plant_02', 'marble_bust_01', 'horse_statue_01', 'Chandelier_01', 'caged_hanging_light', 'lifebuoy', 'carved_wooden_elephant', 'rubber_duck_toy', 'gothic_statue',
  // 새벽역
  'metal_office_desk', 'desk_lamp_arm_01', 'alarm_clock_01', 'vintage_suitcase', 'Camera_01', 'portable_cassette_player', 'korean_public_payphone_01', 'korean_fire_extinguisher_01', 'CashRegister_01', 'painted_wooden_bench', 'Television_01', 'filmstrip_projector_8mm', 'cardboard_box_01', 'rubber_boots', 'fishermans_hat', 'vintage_radio_transceiver', 'Megaphone_01', 'Ukulele_01', 'round_spectacles', 'treasure_chest', 'baseball_01', 'metal_stool_01', 'plastic_thermos', 'vintage_telephone_wall_clock'];
const HDRIS = ['fireplace', 'symmetrical_garden_02', 'boiler_room'];
async function save(url, file) {
  if (await access(file).then(() => true, () => false)) return;
  const r = await fetch(url, { headers: H });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  const b = Buffer.from(await r.arrayBuffer());
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, b);
  console.log(file, Math.round(b.length / 1024) + 'KB');
}
const files = async id => (await fetch(`https://api.polyhaven.com/files/${id}`, { headers: H })).json();
for (const id of TEXTURES) {
  const f = await files(id);
  for (const m of ['Diffuse', 'nor_gl', 'arm']) await save(f[m]['1k'].jpg.url, join(RAW, id, m + '.jpg'));
}
for (const id of MODELS) {
  const g = (await files(id)).gltf['1k'].gltf;
  await save(g.url, join(RAW, id, id + '.gltf'));
  for (const [p, v] of Object.entries(g.include)) await save(v.url, join(RAW, id, p));
}
for (const id of HDRIS) {
  await save((await files(id)).hdri['1k'].hdr.url, join(RAW, 'hdri', id + '.hdr'));

}
