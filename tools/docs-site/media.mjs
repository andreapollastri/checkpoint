// The pictures of the site, from the screenshots of shots.mjs (tools/docs-site/.shots/*.png, not committed):
//
//   docs/img/shots/<name>.webp        full size (2880 wide), what the clips zoom into and the lightbox opens
//   docs/img/shots/<name>-1080.webp   1080 wide, what a page shows on a phone or in a narrow column
//
// and the icons of the site from docs/favicon.svg. Run it when a screenshot changed, then php build.php:
//
//   cd tools/docs-site && npm install && node media.mjs
//
// The README shows the WebP pictures of docs/img/shots/ too.

import { readdir, mkdir, stat, readFile, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const src = join(root, 'tools/docs-site/.shots');
const out = join(root, 'docs/img/shots');
await mkdir(out, { recursive: true });

const only = process.argv.slice(2).filter(a => !a.startsWith('--'));
const force = process.argv.includes('--force');
const newer = async (a, b) => { try { return (await stat(a)).mtimeMs > (await stat(b)).mtimeMs; } catch { return true; } };

let n = 0;
for (const file of (await readdir(src)).filter(f => f.endsWith('.png')).sort()) {
    const name = file.slice(0, -4);
    if (only.length && !only.includes(name)) continue;
    const png = join(src, file);
    const full = join(out, `${name}.webp`);
    if (!force && !(await newer(png, full))) continue;
    const img = sharp(png);
    const { width } = await img.metadata();
    await img.clone().webp({ quality: 82, effort: 5 }).toFile(full);
    if (width > 1080) await img.clone().resize({ width: 1080 }).webp({ quality: 80, effort: 5 }).toFile(join(out, `${name}-1080.webp`));
    n++;
    process.stdout.write(`${name} `);
}
console.log(`\n${n} screenshots → docs/img/shots/`);

// The icons: the favicon drawn at every size a browser or a phone asks for.
const svg = await readFile(join(root, 'docs/favicon.svg'));
for (const [file, size, pad] of [['apple-touch-icon.png', 180, 0], ['icon-192.png', 192, 0], ['icon-512.png', 512, 0], ['icon-maskable.png', 512, 0.16]]) {
    const inner = Math.round(size * (1 - pad * 2));
    let icon = sharp(svg, { density: 600 }).resize(inner, inner);
    if (pad) icon = sharp({ create: { width: size, height: size, channels: 4, background: '#14181f' } }).composite([{ input: await icon.png().toBuffer(), gravity: 'center' }]);
    await writeFile(join(root, 'docs', file), await icon.png().toBuffer());
}
// favicon.ico: a 32×32 PNG in an ICO container, what old browsers and some crawlers ask for.
const png32 = await sharp(svg, { density: 300 }).resize(32, 32).png().toBuffer();
const head = Buffer.alloc(22);
head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4);
head.writeUInt8(32, 6); head.writeUInt8(32, 7); head.writeUInt8(0, 8); head.writeUInt8(0, 9);
head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); head.writeUInt32LE(png32.length, 14); head.writeUInt32LE(22, 18);
await writeFile(join(root, 'docs/favicon.ico'), Buffer.concat([head, png32]));
console.log('icons → docs/');
