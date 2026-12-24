// data/raw → src/public/assets (WebP 1024, meshopt GLB). 실행: npm run assets
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, textureCompress } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';
const RAW = 'data/raw', OUT = 'src/public/assets';
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
fs.mkdirSync(OUT, { recursive: true });
const DROP = { brass_candleholders: ['brass_candleholder_03'], book_encyclopedia_set_01: Array.from({ length: 14 }, (_, i) => `book_encyclopedia_set_01_book${String(i + 7).padStart(2, '0')}`) };
await Promise.all([
  ...['rosewood_veneer1', 'wood_table_worn', 'dark_paneled_wood', 'herringbone_parquet', 'brown_leather'].flatMap(id =>
    ['Diffuse', 'nor_gl', 'arm'].map(m => sharp(`${RAW}/${id}/${m}.jpg`).webp({ quality: m === 'nor_gl' ? 88 : 80 }).toFile(`${OUT}/${id}_${m}.webp`))),
  ...['vintage_oil_lamp', 'brass_candleholders', 'book_encyclopedia_set_01'].map(async id => {
    const doc = await io.read(`${RAW}/${id}/${id}.gltf`);
    for (const n of doc.getRoot().listNodes()) if (DROP[id]?.includes(n.getName())) n.dispose();
    await doc.transform(prune(), dedup(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024] }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
    await io.write(`${OUT}/${id}.glb`, doc);
  }),
]);
fs.copyFileSync(`${RAW}/hdri/fireplace.hdr`, `${OUT}/fireplace.hdr`);
const sizes = fs.readdirSync(OUT).map(f => [f, fs.statSync(`${OUT}/${f}`).size]);
for (const [f, s] of sizes) console.log(f, Math.round(s / 1024) + 'KB');
console.log('합계', (sizes.reduce((a, [, s]) => a + s, 0) / 1048576).toFixed(1) + 'MB');
