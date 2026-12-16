import fs from 'node:fs';
import path from 'node:path';
import subsetFont from 'subset-font';

const FONT_DIR = path.resolve('node_modules/@fontsource/jetbrains-mono/files');
const regularBuf = fs.readFileSync(path.join(FONT_DIR, 'jetbrains-mono-latin-400-normal.woff2'));
const boldBuf = fs.readFileSync(path.join(FONT_DIR, 'jetbrains-mono-latin-700-normal.woff2'));

const cache = new Map();

/**
 * Extracts visible text from SVG markup and returns base64 @font-face CSS
 * for JetBrains Mono (400 & 700) subsetted to only the characters used.
 */
export async function buildEmbeddedFontCss(svgBody) {
  const plainText = svgBody
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

  const uniqueChars = [...new Set(plainText)].sort().join('') || ' ';
  if (cache.has(uniqueChars)) {
    return cache.get(uniqueChars);
  }

  const [subRegular, subBold] = await Promise.all([
    subsetFont(regularBuf, uniqueChars, { targetFormat: 'woff2' }),
    subsetFont(boldBuf, uniqueChars, { targetFormat: 'woff2' }),
  ]);

  const css = `
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 400;
      src: url(data:font/woff2;base64,${subRegular.toString('base64')}) format('woff2');
    }
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 700;
      src: url(data:font/woff2;base64,${subBold.toString('base64')}) format('woff2');
    }
  `;

  cache.set(uniqueChars, css);
  return css;
}
