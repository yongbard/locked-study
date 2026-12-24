// Poly Haven(CC0) 에셋을 data/raw 에 받는다. 실행: node src/tools/fetch-assets.mjs
import { mkdir, writeFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
const H = { 'User-Agent': 'asset-fetch/1.0' };
const RAW = 'data/raw';
const TEXTURES = ['rosewood_veneer1', 'wood_table_worn', 'dark_paneled_wood', 'herringbone_parquet', 'brown_leather'];
const MODELS = ['vintage_oil_lamp', 'book_encyclopedia_set_01', 'brass_candleholders'];
const HDRIS = ['fireplace'];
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
