#!/usr/bin/env node
/**
 * render.mjs - Renders all animated SVG profile cards (light & dark)
 * into profile/cards/ and generates README.md.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { buildEmbeddedFontCss } from './lib/font.mjs';
import { renderIconSvg } from './lib/icons.mjs';
import { buildPixelNameGrid } from './lib/pixel-font.mjs';

const CONFIG_PATH = path.resolve('profile/config.json');
const DATA_PATH = path.resolve('profile/data/github.json');
const CARDS_DIR = path.resolve('profile/cards');
const README_PATH = path.resolve('README.md');

const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex(r, g, b) {
  const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function interpolateHex(hexA, hexB, t) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t);
}

function build7Shades(squares) {
  // squares has 5 stops [0..4]; interpolate 7 shades across stops [1..4]
  const stops = squares.slice(1);
  const shades = [];
  for (let i = 0; i < 7; i++) {
    const pos = (i / 6) * (stops.length - 1);
    const lo = Math.floor(pos);
    const hi = Math.min(stops.length - 1, lo + 1);
    shades.push(interpolateHex(stops[lo], stops[hi], pos - lo));
  }
  return shades;
}

function buildSampleData() {
  const weeks = [];
  const end = new Date('2026-12-16T00:00:00Z');
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 52 * 7 - start.getUTCDay());

  let total = 0;
  for (let w = 0; w < 53; w++) {
    const contributionDays = [];
    for (let d = 0; d < 7; d++) {
      const dt = new Date(start);
      dt.setUTCDate(start.getUTCDate() + w * 7 + d);
      if (dt > end) continue;
      const seed = (w * 7 + d) * 2654435761;
      const r = ((seed >>> 0) % 100) / 100;
      const isStreak = w >= 34 && w <= 37;
      const count = isStreak ? 3 + ((w + d) % 4) : r > 0.62 ? 1 + Math.floor((r - 0.62) * 14) : 0;
      total += count;
      const level =
        count === 0
          ? 'NONE'
          : count <= 1
            ? 'FIRST_QUARTILE'
            : count <= 3
              ? 'SECOND_QUARTILE'
              : count <= 5
                ? 'THIRD_QUARTILE'
                : 'FOURTH_QUARTILE';
      contributionDays.push({
        date: dt.toISOString().slice(0, 10),
        contributionCount: count,
        contributionLevel: level,
      });
    }
    weeks.push({ contributionDays });
  }

  return {
    isSample: true,
    stats: {
      commits: 184,
      prs: 18,
      issues: 11,
      stars: 14,
      repos: 9,
      followers: 6,
    },
    languages: [
      { name: 'Python', size: 46000 },
      { name: 'JavaScript', size: 24000 },
      { name: 'TypeScript', size: 15000 },
      { name: 'HTML', size: 9000 },
      { name: 'CSS', size: 6000 },
    ],
    repoDetails: {
      'Offline-AI-Assistant': { stars: 2, forks: 0 },
      'tutor-ai': { stars: 0, forks: 0 },
      'cloud-vault': { stars: 0, forks: 0 },
      'ranaha-gold': { stars: 0, forks: 0 },
      'secure-chat-': { stars: 0, forks: 0 },
      'book-exchange': { stars: 0, forks: 0 },
    },
    calendar: {
      totalContributions: total,
      weeks,
    },
  };
}

function loadGitHubData() {
  if (fs.existsSync(DATA_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
      if (parsed?.stats && parsed?.calendar?.weeks?.length) {
        return { ...parsed, isSample: false };
      }
    } catch {
      // Fall back to sample data
    }
  }
  return buildSampleData();
}

async function loadAvatarGrid() {
  const localPath = path.resolve(config.avatar || 'profile/avatar.png');
  let inputBuffer;
  if (fs.existsSync(localPath)) {
    inputBuffer = fs.readFileSync(localPath);
  } else if (config.avatarUrl) {
    const res = await fetch(config.avatarUrl);
    if (res.ok) {
      inputBuffer = Buffer.from(await res.arrayBuffer());
    }
  }

  if (!inputBuffer) {
    // Deterministic fallback silhouette if no avatar file is available
    const grid = [];
    for (let r = 0; r < 40; r++) {
      const row = [];
      for (let c = 0; c < 40; c++) {
        const dx = (c - 19.5) / 11;
        const dy = (r - 15) / 13;
        const head = dx * dx + dy * dy < 1;
        const shoulders = r > 28 && Math.abs(c - 19.5) < (r - 22) * 1.4;
        row.push(head || shoulders ? 4 : 0);
      }
      grid.push(row);
    }
    return grid;
  }

  const { data } = await sharp(inputBuffer)
    .resize(40, 40, { fit: 'cover', position: 'attention' })
    .greyscale()
    .normalise()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Detect border luminance to treat uniform background as empty squares (0)
  const corners = [
    data[0],
    data[39],
    data[39 * 40],
    data[39 * 40 + 39],
    data[19],
    data[20 * 40],
  ];
  const bgAvg = corners.reduce((a, b) => a + b, 0) / corners.length;

  const grid = [];
  for (let r = 0; r < 40; r++) {
    const row = [];
    for (let c = 0; c < 40; c++) {
      const lum = data[r * 40 + c];
      const isEdgeBorder = r < 2 || r > 37 || c < 2 || c > 37;
      if (Math.abs(lum - bgAvg) < (isEdgeBorder ? 32 : 20)) {
        row.push(0);
      } else {
        // 1..7 shade index (1 = brightest, 7 = darkest)
        const shade = Math.min(7, Math.max(1, 7 - Math.floor((lum / 256) * 7)));
        row.push(shade);
      }
    }
    grid.push(row);
  }
  return grid;
}

function computeStreaks(weeks) {
  const days = weeks.flatMap((w) => w.contributionDays || []).sort((a, b) => a.date.localeCompare(b.date));
  let longest = 0;
  let longestStart = '';
  let longestEnd = '';
  let cur = 0;
  let curStart = '';

  const longestDates = new Set();
  let bestRunDates = [];
  let currentRunDates = [];

  for (const day of days) {
    if (day.contributionCount > 0) {
      if (cur === 0) curStart = day.date;
      cur++;
      currentRunDates.push(day.date);
      if (cur > longest) {
        longest = cur;
        longestStart = curStart;
        longestEnd = day.date;
        bestRunDates = [...currentRunDates];
      }
    } else {
      cur = 0;
      curStart = '';
      currentRunDates = [];
    }
  }
  bestRunDates.forEach((d) => longestDates.add(d));

  // Current streak (allowing today to have 0 if yesterday had > 0)
  let currentStreak = 0;
  let currentStart = '';
  let currentEnd = '';
  for (let i = days.length - 1; i >= 0; i--) {
    const d = days[i];
    if (d.contributionCount > 0) {
      if (currentStreak === 0) currentEnd = d.date;
      currentStart = d.date;
      currentStreak++;
    } else if (i === days.length - 1) {
      continue;
    } else {
      break;
    }
  }

  return {
    days,
    longest,
    longestRange: longest > 0 ? `${longestStart} → ${longestEnd}` : 'No streak yet',
    longestDates,
    currentStreak,
    currentRange: currentStreak > 0 ? `${currentStart} → ${currentEnd}` : 'No active streak',
    totalRange: days.length > 0 ? `${days[0].date} → ${days[days.length - 1].date}` : '',
  };
}

function levelToIndex(level) {
  switch (level) {
    case 'FIRST_QUARTILE':
      return 1;
    case 'SECOND_QUARTILE':
      return 2;
    case 'THIRD_QUARTILE':
      return 3;
    case 'FOURTH_QUARTILE':
      return 4;
    default:
      return 0;
  }
}

function wrapText(text, maxChars) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length <= maxChars) {
      line = (line + ' ' + w).trim();
    } else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

async function wrapSvg(width, height, theme, extraCss, body) {
  const fontCss = await buildEmbeddedFontCss(body);
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" xmlns="http://www.w3.org/2000/svg">
  <style>
    ${fontCss}
    text { font-family: 'JetBrains Mono', monospace; }
    .card-bg { fill: ${theme.card}; stroke: ${theme.border}; stroke-width: 2; }
    .txt { fill: ${theme.text}; }
    .sec { fill: ${theme.secondary}; }
    .sq { transform-box: fill-box; transform-origin: center; }
    @keyframes sqLoop {
      0%, 68% { opacity: 1; transform: scale(1); }
      72%, 77% { opacity: 0.12; transform: scale(0.45); }
      84%, 100% { opacity: 1; transform: scale(1); }
    }
    ${extraCss}
    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; opacity: 1 !important; transform: none !important; stroke-dashoffset: 0 !important; }
    }
  </style>
  <rect class="card-bg" x="1" y="1" width="${width - 2}" height="${height - 2}" rx="16"/>
  ${body}
</svg>`;
}

function sampleBadge(theme, x, y) {
  return `
    <g transform="translate(${x}, ${y})">
      <rect x="0" y="0" width="96" height="22" rx="6" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
      <text x="48" y="15" text-anchor="middle" font-size="10" font-weight="700" class="sec">Sample data</text>
    </g>
  `;
}

async function renderHeader(theme, mode, avatarGrid) {
  const shades7 = build7Shades(theme.squares);
  // Flip shades in dark mode so highlights stay bright and shadows stay deep
  const facePalette = mode === 'dark' ? [...shades7].reverse() : shades7;

  let avatarSvg = '';
  for (let r = 0; r < 40; r++) {
    for (let c = 0; c < 40; c++) {
      const shadeIdx = avatarGrid[r][c];
      const fill = shadeIdx === 0 ? theme.squares[0] : facePalette[shadeIdx - 1];
      const delay = ((r + c) * 14) % 1100;
      const anim = shadeIdx > 0 ? `style="animation: sqLoop 12s ease-in-out ${delay}ms infinite"` : '';
      avatarSvg += `<rect class="sq" x="${44 + c * 8}" y="${50 + r * 8}" width="7" height="7" rx="2" fill="${fill}" ${anim}/>`;
    }
  }

  const { grid: nameGrid, rows, cols } = buildPixelNameGrid(config.shortName, 2, 2);
  const cell = 15;
  const startX = 406;
  const startY = 66;
  let nameSvg = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const isLit = nameGrid[r][c];
      const seed = (r * 31 + c * 17) % 5;
      const bgFill = seed === 0 ? theme.squares[1] : theme.squares[0];
      const delay = c * 22 + r * 12;
      if (isLit) {
        const sweepDelay = c * 35;
        nameSvg += `<rect class="sq" x="${startX + c * cell}" y="${startY + r * cell}" width="13" height="13" rx="3" fill="${theme.squares[4]}" style="animation: nameLit 12s ease-in-out ${delay}ms infinite, nameSweep 12s ease-in-out ${sweepDelay}ms infinite"/>`;
      } else {
        nameSvg += `<rect class="sq" x="${startX + c * cell}" y="${startY + r * cell}" width="13" height="13" rx="3" fill="${bgFill}" opacity="0.72" style="animation: sqLoop 12s ease-in-out ${delay}ms infinite"/>`;
      }
    }
  }

  const extraCss = `
    @keyframes nameLit {
      0%, 66% { opacity: 1; transform: scale(1); }
      71%, 76% { opacity: 0.18; transform: scale(0.5); }
      83%, 100% { opacity: 1; transform: scale(1); }
    }
    @keyframes nameSweep {
      0%, 18% { fill: ${theme.squares[4]}; }
      26% { fill: ${theme.squares[3]}; }
      34%, 100% { fill: ${theme.squares[4]}; }
    }
    @keyframes statusPulse {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.45; transform: scale(0.82); }
    }
  `;

  const statusLine = config.status
    ? `<rect class="sq" x="${startX}" y="366" width="10" height="10" rx="3" fill="${theme.squares[4]}" style="animation: statusPulse 2.4s ease-in-out infinite"/>
       <text x="${startX + 20}" y="376" font-size="13" font-weight="700" fill="${theme.squares[3]}">${esc(config.status)}</text>`
    : '';

  const body = `
    ${avatarSvg}
    ${nameSvg}
    <text x="${startX}" y="272" font-size="22" font-weight="700" class="txt">${esc(config.fullName)}</text>
    <text x="${startX}" y="306" font-size="16" font-weight="400" class="sec">${esc(config.role)}</text>
    <rect x="${startX}" y="330" width="12" height="12" rx="3" fill="${theme.squares[3]}"/>
    <text x="${startX + 22}" y="341" font-size="14" font-weight="400" class="sec">${esc(config.location)}  ·  @${esc(config.username)}</text>
    ${statusLine}
  `;

  return wrapSvg(1280, 420, theme, extraCss, body);
}

async function renderAbout(theme) {
  const entries = (config.about || []).slice(0, 4);
  const rowStart = 92;
  const rowStep = 44;
  const lineLen = (entries.length - 1) * rowStep;

  let rowsSvg = '';
  entries.forEach((item, i) => {
    const y = rowStart + i * rowStep;
    const hash = crypto
      .createHash('sha1')
      .update(`${item.message}:${item.date}`)
      .digest('hex')
      .slice(0, 7);
    const delay = i * 160;
    const isHead = i === 0;
    const nodeColor = isHead ? theme.squares[4] : theme.squares[2];
    const headBadge = isHead
      ? `<text x="172" y="${y + 5}" font-size="13" font-weight="700" fill="${theme.squares[3]}">(HEAD -&gt; main)</text>`
      : '';
    const msgX = isHead ? 314 : 172;

    rowsSvg += `
      <g style="animation: sqLoop 12s ease-in-out ${delay}ms infinite">
        <rect class="sq" x="50" y="${y - 7}" width="14" height="14" rx="4" fill="${nodeColor}"/>
        <text x="84" y="${y + 5}" font-size="14" font-weight="700" fill="${theme.squares[3]}">${hash}</text>
        ${headBadge}
        <text x="${msgX}" y="${y + 5}" font-size="14" font-weight="400" class="txt">${esc(item.message)}</text>
        <text x="1230" y="${y + 5}" text-anchor="end" font-size="13" font-weight="400" class="sec">${esc(item.date)}</text>
      </g>
    `;
  });

  const extraCss = `
    @keyframes branchDraw {
      0%, 68% { stroke-dashoffset: 0; }
      72%, 77% { stroke-dashoffset: ${lineLen}; }
      86%, 100% { stroke-dashoffset: 0; }
    }
  `;

  const body = `
    <rect x="44" y="34" width="12" height="12" rx="3" fill="${theme.squares[3]}"/>
    <text x="66" y="45" font-size="15" font-weight="700" class="txt">ABOUT  ·  git log --graph --oneline</text>
    <line x1="57" y1="${rowStart}" x2="57" y2="${rowStart + lineLen}" stroke="${theme.squares[2]}" stroke-width="3" stroke-dasharray="${lineLen}" style="animation: branchDraw 12s ease-in-out infinite"/>
    ${rowsSvg}
  `;

  return wrapSvg(1280, 270, theme, extraCss, body);
}

async function renderStack(theme) {
  const tools = (config.stack || []).slice(0, 16);
  const cols = 8;
  const tileW = 132;
  const tileH = 108;
  const gap = 18;
  const startX = 49;
  const startY = 82;

  let tilesSvg = '';
  tools.forEach((tool, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = startX + col * (tileW + gap);
    const y = startY + row * (tileH + gap);
    const delay = i * 65;
    const iconSvg = renderIconSvg(tool, theme.text, 34);

    tilesSvg += `
      <g transform="translate(${x}, ${y})">
        <g class="sq" style="animation: tileFlip 12s ease-in-out ${delay}ms infinite">
          <rect x="0" y="0" width="${tileW}" height="${tileH}" rx="12" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1.5"/>
          <rect x="10" y="10" width="8" height="8" rx="2" fill="${theme.squares[(i % 3) + 2]}"/>
          <g transform="translate(${(tileW - 34) / 2}, 22)">${iconSvg}</g>
          <text x="${tileW / 2}" y="86" text-anchor="middle" font-size="13" font-weight="700" class="txt">${esc(tool)}</text>
        </g>
      </g>
    `;
  });

  const extraCss = `
    @keyframes tileFlip {
      0%, 68% { opacity: 1; transform: scaleX(1) scaleY(1); }
      72%, 77% { opacity: 0.12; transform: scaleX(0.2) scaleY(0.85); }
      84%, 100% { opacity: 1; transform: scaleX(1) scaleY(1); }
    }
  `;

  const body = `
    <rect x="44" y="34" width="12" height="12" rx="3" fill="${theme.squares[3]}"/>
    <text x="66" y="45" font-size="15" font-weight="700" class="txt">TECH STACK</text>
    <text x="1236" y="45" text-anchor="end" font-size="13" class="sec">${tools.length} tools</text>
    ${tilesSvg}
  `;

  return wrapSvg(1280, 340, theme, extraCss, body);
}

async function renderStats(theme, data) {
  const s = data.stats;
  const metrics = [
    { label: 'Commits', value: s.commits },
    { label: 'PRs', value: s.prs },
    { label: 'Issues', value: s.issues },
    { label: 'Stars', value: s.stars },
    { label: 'Repos', value: s.repos },
  ];
  const maxVal = Math.max(10, ...metrics.map((m) => m.value));
  const maxBlocks = 10;
  const colW = 102;
  const startX = 60;
  const baseY = 294;
  const blockH = 16;
  const blockGap = 4;

  let towersSvg = '';
  metrics.forEach((m, idx) => {
    const cx = startX + idx * colW + 40;
    const blocks =
      m.value <= 0
        ? 1
        : Math.min(
            maxBlocks,
            Math.max(2, Math.round((Math.log10(m.value + 1) / Math.log10(maxVal + 1)) * maxBlocks)),
          );

    for (let b = 0; b < blocks; b++) {
      const by = baseY - (b + 1) * (blockH + blockGap);
      const shadeIdx = Math.min(4, 1 + Math.floor((b / maxBlocks) * 4));
      const delay = idx * 120 + b * 45;
      towersSvg += `<rect class="sq" x="${cx - 24}" y="${by}" width="48" height="${blockH}" rx="4" fill="${theme.squares[shadeIdx]}" style="animation: blockDrop 12s ease-in-out ${delay}ms infinite"/>`;
    }

    const numY = baseY - blocks * (blockH + blockGap) - 10;
    towersSvg += `
      <text x="${cx}" y="${numY}" text-anchor="middle" font-size="15" font-weight="700" class="txt" style="animation: sqLoop 12s ease-in-out ${idx * 120}ms infinite">${m.value}</text>
      <text x="${cx}" y="324" text-anchor="middle" font-size="13" class="sec">${m.label}</text>
    `;
  });

  const extraCss = `
    @keyframes blockDrop {
      0%, 68% { opacity: 1; transform: translateY(0) scale(1); }
      72%, 77% { opacity: 0; transform: translateY(-22px) scale(0.7); }
      84%, 100% { opacity: 1; transform: translateY(0) scale(1); }
    }
  `;

  const body = `
    <rect x="34" y="32" width="12" height="12" rx="3" fill="${theme.squares[3]}"/>
    <text x="56" y="43" font-size="15" font-weight="700" class="txt">GITHUB STATS</text>
    ${data.isSample ? sampleBadge(theme, 502, 26) : ''}
    ${towersSvg}
  `;

  return wrapSvg(630, 360, theme, extraCss, body);
}

async function renderLanguages(theme, data) {
  const langs = (data.languages || []).filter((l) => l.size > 0);
  const totalSize = langs.reduce((sum, l) => sum + l.size, 0) || 1;

  const top = langs.slice(0, 4).map((l) => ({
    name: l.name,
    pct: Math.max(1, Math.round((l.size / totalSize) * 100)),
  }));
  const usedPct = top.reduce((s, l) => s + l.pct, 0);
  if (langs.length > 4 && usedPct < 100) {
    top.push({ name: 'Other', pct: 100 - usedPct });
  }
  // Normalize to exactly 100 squares
  let diff = 100 - top.reduce((s, l) => s + l.pct, 0);
  if (top.length > 0) top[0].pct = Math.max(1, top[0].pct + diff);

  const palette = [
    theme.squares[4],
    theme.squares[3],
    theme.squares[2],
    theme.squares[1],
    theme.secondary,
  ];

  const cells = [];
  top.forEach((l, idx) => {
    for (let k = 0; k < l.pct && cells.length < 100; k++) {
      cells.push(palette[idx % palette.length]);
    }
  });
  while (cells.length < 100) cells.push(theme.squares[0]);

  let gridSvg = '';
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = 40 + c * 24;
    const y = 84 + r * 24;
    const delay = i * 11;
    gridSvg += `<rect class="sq" x="${x}" y="${y}" width="20" height="20" rx="4" fill="${cells[i]}" style="animation: sqLoop 12s ease-in-out ${delay}ms infinite"/>`;
  }

  let legendSvg = '';
  top.forEach((l, i) => {
    const ly = 108 + i * 42;
    const color = palette[i % palette.length];
    legendSvg += `
      <rect x="316" y="${ly - 13}" width="16" height="16" rx="4" fill="${color}"/>
      <text x="344" y="${ly}" font-size="14" font-weight="700" class="txt">${esc(l.name)}</text>
      <text x="588" y="${ly}" text-anchor="end" font-size="14" class="sec">${l.pct}%</text>
    `;
  });

  const body = `
    <rect x="34" y="32" width="12" height="12" rx="3" fill="${theme.squares[3]}"/>
    <text x="56" y="43" font-size="15" font-weight="700" class="txt">LANGUAGES</text>
    ${data.isSample ? sampleBadge(theme, 502, 26) : ''}
    ${gridSvg}
    ${legendSvg}
  `;

  return wrapSvg(630, 360, theme, '', body);
}

async function renderStreak(theme, data) {
  const weeks = data.calendar?.weeks || [];
  const streak = computeStreaks(weeks);
  const startX = 44;
  const startY = 92;
  const cell = 14;

  let graphSvg = '';
  let streakStep = 0;
  weeks.slice(-53).forEach((w, wi) => {
    (w.contributionDays || []).forEach((d, di) => {
      const idx = levelToIndex(d.contributionLevel);
      const isLongest = streak.longestDates.has(d.date);
      const x = startX + wi * cell;
      const y = startY + di * cell;
      if (isLongest) {
        const delay = 400 + streakStep * 35;
        streakStep++;
        graphSvg += `<rect class="sq" x="${x}" y="${y}" width="11" height="11" rx="2.5" fill="${theme.squares[4]}" style="animation: streakLit 12s ease-in-out ${delay}ms infinite"/>`;
      } else {
        const delay = wi * 12 + di * 15;
        graphSvg += `<rect class="sq" x="${x}" y="${y}" width="11" height="11" rx="2.5" fill="${theme.squares[idx]}" style="animation: sqLoop 12s ease-in-out ${delay}ms infinite"/>`;
      }
    });
  });

  const extraCss = `
    @keyframes streakLit {
      0%, 66% { opacity: 1; transform: scale(1); fill: ${theme.squares[4]}; }
      72%, 77% { opacity: 0.25; transform: scale(0.6); fill: ${theme.squares[1]}; }
      84%, 100% { opacity: 1; transform: scale(1); fill: ${theme.squares[4]}; }
    }
  `;

  const totalContribs = data.calendar?.totalContributions ?? 0;
  const body = `
    <rect x="44" y="34" width="12" height="12" rx="3" fill="${theme.squares[3]}"/>
    <text x="66" y="45" font-size="15" font-weight="700" class="txt">CONTRIBUTION STREAK</text>
    ${data.isSample ? sampleBadge(theme, 1140, 28) : ''}
    ${graphSvg}
    <text x="44" y="220" font-size="12" class="sec">${esc(streak.totalRange)}</text>
    <g transform="translate(826, 86)">
      <rect x="0" y="0" width="410" height="54" rx="10" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1.2"/>
      <text x="18" y="23" font-size="12" class="sec">Total Contributions</text>
      <text x="18" y="43" font-size="18" font-weight="700" class="txt">${totalContribs}</text>
      <text x="392" y="36" text-anchor="end" font-size="11" class="sec">${esc(streak.totalRange)}</text>

      <rect x="0" y="66" width="410" height="54" rx="10" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1.2"/>
      <text x="18" y="89" font-size="12" class="sec">Current Streak</text>
      <text x="18" y="109" font-size="18" font-weight="700" class="txt">${streak.currentStreak} days</text>
      <text x="392" y="102" text-anchor="end" font-size="11" class="sec">${esc(streak.currentRange)}</text>

      <rect x="0" y="132" width="410" height="54" rx="10" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1.2"/>
      <text x="18" y="155" font-size="12" class="sec">Longest Streak</text>
      <text x="18" y="175" font-size="18" font-weight="700" fill="${theme.squares[4]}">${streak.longest} days</text>
      <text x="392" y="168" text-anchor="end" font-size="11" class="sec">${esc(streak.longestRange)}</text>
    </g>
  `;

  return wrapSvg(1280, 300, theme, extraCss, body);
}

async function renderProjectsHeading(theme) {
  let squaresRow = '';
  for (let i = 0; i < 6; i++) {
    squaresRow += `<rect class="sq" x="${1120 + i * 18}" y="30" width="12" height="12" rx="3" fill="${theme.squares[Math.min(4, (i % 4) + 1)]}" style="animation: sqLoop 12s ease-in-out ${i * 70}ms infinite"/>`;
  }
  const body = `
    <rect x="44" y="30" width="12" height="12" rx="3" fill="${theme.squares[3]}"/>
    <text x="66" y="42" font-size="15" font-weight="700" class="txt">FEATURED PROJECTS</text>
    ${squaresRow}
  `;
  return wrapSvg(1280, 74, theme, '', body);
}

async function renderProjectCard(theme, project, index, repoDetails) {
  const descLines = wrapText(project.description, 52);
  const tags = (project.tags || []).slice(0, 3);
  const stats = repoDetails?.[project.name];
  const starBadge = stats
    ? `<text x="572" y="45" text-anchor="end" font-size="13" font-weight="700" class="sec">★ ${stats.stars}</text>`
    : '';
  let tagX = 34;
  let tagsSvg = '';
  tags.forEach((tag, ti) => {
    const w = Math.max(54, tag.length * 8 + 20);
    tagsSvg += `
      <g transform="translate(${tagX}, 148)">
        <g class="sq" style="animation: sqLoop 12s ease-in-out ${(index * 100) + ti * 60}ms infinite">
          <rect x="0" y="0" width="${w}" height="24" rx="6" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
          <text x="${w / 2}" y="16" text-anchor="middle" font-size="11" class="sec">#${esc(tag)}</text>
        </g>
      </g>
    `;
    tagX += w + 10;
  });

  const body = `
    <rect class="sq" x="34" y="34" width="12" height="12" rx="3" fill="${theme.squares[4]}" style="animation: sqLoop 12s ease-in-out ${index * 120}ms infinite"/>
    <text x="56" y="45" font-size="18" font-weight="700" class="txt">${esc(project.name)}</text>
    ${starBadge}
    <text x="596" y="45" text-anchor="end" font-size="16" font-weight="700" fill="${theme.squares[3]}">↗</text>
    <text x="34" y="84" font-size="14" class="sec">${esc(descLines[0] || '')}</text>
    ${descLines[1] ? `<text x="34" y="106" font-size="14" class="sec">${esc(descLines[1])}</text>` : ''}
    <rect x="486" y="154" width="10" height="10" rx="3" fill="${theme.squares[3]}"/>
    <text x="504" y="164" font-size="13" font-weight="700" class="txt">${esc(project.language)}</text>
    ${tagsSvg}
  `;

  return wrapSvg(630, 200, theme, '', body);
}

async function renderLinkCard(theme, link, index) {
  const iconSvg = renderIconSvg(link.icon || link.name, theme.text, 28);
  const body = `
    <g style="animation: sqLoop 12s ease-in-out ${index * 90}ms infinite">
      <rect x="20" y="30" width="44" height="44" rx="10" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
      <g transform="translate(28, 38)">${iconSvg}</g>
      <text x="80" y="46" font-size="15" font-weight="700" class="txt">${esc(link.name)}</text>
      <text x="80" y="68" font-size="12" class="sec">${esc(link.label)}</text>
      <rect x="268" y="46" width="10" height="10" rx="3" fill="${theme.squares[3]}"/>
    </g>
  `;
  return wrapSvg(300, 104, theme, '', body);
}

async function renderFooter(theme) {
  const count = 28;
  let barSvg = '';
  for (let i = 0; i < count; i++) {
    const shade = Math.min(4, 1 + Math.floor((i / count) * 4));
    const delay = i * 30;
    barSvg += `<rect class="sq" x="${370 + i * 18}" y="47" width="14" height="14" rx="3" fill="${theme.squares[shade]}" style="animation: sqLoop 12s ease-in-out ${delay}ms infinite"/>`;
  }

  const body = `
    <rect x="44" y="48" width="12" height="12" rx="3" fill="${theme.squares[3]}"/>
    <text x="68" y="59" font-size="15" font-weight="700" class="txt">$ git push origin main</text>
    ${barSvg}
    <text x="1236" y="59" text-anchor="end" font-size="15" font-weight="700" fill="${theme.squares[3]}" style="animation: sqLoop 12s ease-in-out 750ms infinite">Everything up-to-date</text>
  `;

  return wrapSvg(1280, 108, theme, '', body);
}

function buildReadme() {
  const picture = (name, alt, width) =>
    `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg"><img src="profile/cards/${name}-light.svg" alt="${esc(alt)}" width="${width}"></picture>`;

  const projects = config.projects || [];
  const projectRows = [];
  for (let i = 0; i < projects.length; i += 2) {
    const pair = projects.slice(i, i + 2);
    const items = pair
      .map(
        (p, offset) =>
          `  <a href="${esc(p.link)}">${picture(`project-${i + offset}`, `${p.name} project card`, '49%')}</a>`,
      )
      .join('\n');
    projectRows.push(`<p align="center">\n${items}\n</p>`);
  }

  const links = (config.links || []).slice(0, 4);
  const linksRow = links
    .map((l, i) => `  <a href="${esc(l.url)}">${picture(`link-${i}`, `${l.name} link`, '23%')}</a>`)
    .join('\n');

  return `<p align="center">
  ${picture('header', `${config.fullName} profile header`, '100%')}
</p>

<p align="center">
  ${picture('about', 'About me git log', '100%')}
</p>

<p align="center">
  ${picture('stack', 'Tech stack', '100%')}
</p>

<p align="center">
  ${picture('stats', 'GitHub statistics', '49%')}
  ${picture('languages', 'Top languages', '49%')}
</p>

<p align="center">
  ${picture('streak', 'Contribution streak', '100%')}
</p>

<p align="center">
  ${picture('projects-heading', 'Featured projects', '100%')}
</p>

${projectRows.join('\n\n')}

<p align="center">
${linksRow}
</p>

<p align="center">
  ${picture('footer', 'Git push footer', '100%')}
</p>

<p align="center">
  <img src="https://komarev.com/ghpvc/?username=${esc(config.username)}&color=e1141a&style=flat-square&label=PROFILE+VIEWS" alt="Profile views" />
</p>
`;
}

async function main() {
  fs.mkdirSync(CARDS_DIR, { recursive: true });
  for (const file of fs.readdirSync(CARDS_DIR)) {
    if (file.endsWith('.svg')) {
      fs.unlinkSync(path.join(CARDS_DIR, file));
    }
  }

  const data = loadGitHubData();
  const avatarGrid = await loadAvatarGrid();

  const tasks = [];
  for (const mode of ['light', 'dark']) {
    const theme = config.colors[mode];
    tasks.push([`header-${mode}.svg`, renderHeader(theme, mode, avatarGrid)]);
    tasks.push([`about-${mode}.svg`, renderAbout(theme)]);
    tasks.push([`stack-${mode}.svg`, renderStack(theme)]);
    tasks.push([`stats-${mode}.svg`, renderStats(theme, data)]);
    tasks.push([`languages-${mode}.svg`, renderLanguages(theme, data)]);
    tasks.push([`streak-${mode}.svg`, renderStreak(theme, data)]);
    tasks.push([`projects-heading-${mode}.svg`, renderProjectsHeading(theme)]);
    (config.projects || []).forEach((proj, idx) => {
      tasks.push([`project-${idx}-${mode}.svg`, renderProjectCard(theme, proj, idx, data.repoDetails)]);
    });
    (config.links || []).slice(0, 4).forEach((link, idx) => {
      tasks.push([`link-${idx}-${mode}.svg`, renderLinkCard(theme, link, idx)]);
    });
    tasks.push([`footer-${mode}.svg`, renderFooter(theme)]);
  }

  for (const [filename, promise] of tasks) {
    const svg = await promise;
    fs.writeFileSync(path.join(CARDS_DIR, filename), svg, 'utf8');
  }

  fs.writeFileSync(README_PATH, buildReadme(), 'utf8');
  console.log(`Rendered ${tasks.length} SVG cards into profile/cards/ and updated README.md (${data.isSample ? 'sample data' : 'live GitHub data'}).`);
}

main().catch((err) => {
  console.error('Render failed:', err);
  process.exit(1);
});
