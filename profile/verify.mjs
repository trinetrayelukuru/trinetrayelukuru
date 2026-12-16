import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const dir = path.resolve('profile/cards');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.svg'));

for (const f of files) {
  const p = path.join(dir, f);
  const raw = fs.readFileSync(p, 'utf8');
  if (/<script|:hover/i.test(raw)) {
    throw new Error(`Forbidden tag/pseudo-class in ${f}`);
  }
  const urls = raw.match(/https?:\/\/[^\s"')>]+/gi) || [];
  const badUrls = urls.filter((u) => u !== 'http://www.w3.org/2000/svg');
  if (badUrls.length > 0) {
    throw new Error(`External URL in ${f}: ${badUrls.join(', ')}`);
  }
  if (!raw.includes('data:font/woff2;base64,')) {
    throw new Error(`Missing embedded font in ${f}`);
  }
  const meta = await sharp(p).metadata();
  if (!meta.width || !meta.height) {
    throw new Error(`Invalid SVG dimensions in ${f}`);
  }
}

console.log(`Validated ${files.length} SVG files successfully.`);
