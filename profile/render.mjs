import crypto from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const CARDS_DIR = path.join(__dirname, 'cards');
const README_PATH = path.join(ROOT, 'README.md');

const FONT_DIR = path.join(
  ROOT,
  'node_modules',
  '@fontsource',
  'jetbrains-mono',
  'files'
);

const FONTS = {
  latin400: await readFile(
    path.join(FONT_DIR, 'jetbrains-mono-latin-400-normal.woff2')
  ),
  latin700: await readFile(
    path.join(FONT_DIR, 'jetbrains-mono-latin-700-normal.woff2')
  ),
  viet400: await readFile(
    path.join(FONT_DIR, 'jetbrains-mono-vietnamese-400-normal.woff2')
  ),
  viet700: await readFile(
    path.join(FONT_DIR, 'jetbrains-mono-vietnamese-700-normal.woff2')
  ),
};

// 5x7 pixel font for header name (uppercase A-Z, 0-9, space, hyphen, dot)
const PIXEL_FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
};

function escXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function slugify(str) {
  return String(str)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function shortHash(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 7);
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wrapText(text, maxChars) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = '';
  for (const w of words) {
    const next = current ? `${current} ${w}` : w;
    if (next.length <= maxChars) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function uniqueChars(str) {
  return [...new Set([...str])].join('');
}

async function buildFontFaceCss(regularText, boldText = '') {
  const rules = [];
  const regUnique = uniqueChars(regularText || ' ');
  const boldUnique = uniqueChars(boldText || '');

  const addSubset = async (buf, chars, weight, range = '') => {
    if (!chars) return;
    const sub = await subsetFont(buf, chars, { targetFormat: 'woff2' });
    const b64 = Buffer.from(sub).toString('base64');
    const rangeRule = range ? ` unicode-range: ${range};` : '';
    rules.push(
      `@font-face { font-family: 'JetBrains Mono'; font-style: normal; font-weight: ${weight}; src: url(data:font/woff2;base64,${b64}) format('woff2');${rangeRule} }`
    );
  };

  const hasNonAscii = (s) => /[^\x20-\x7E]/.test(s);

  await addSubset(FONTS.latin400, regUnique, 400);
  if (hasNonAscii(regUnique)) {
    await addSubset(FONTS.viet400, regUnique, 400);
  }
  if (boldUnique) {
    await addSubset(FONTS.latin700, boldUnique, 700);
    if (hasNonAscii(boldUnique)) {
      await addSubset(FONTS.viet700, boldUnique, 700);
    }
  }

  return rules.join('\n');
}

function getSimpleIcon(slug) {
  if (!slug) return null;
  const key =
    'si' +
    slug
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .replace(/^[a-z]/, (c) => c.toUpperCase());
  return simpleIcons[key] ?? null;
}

function renderIconSvg(slug, color, size = 24) {
  const icon = getSimpleIcon(slug);
  if (icon) {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="${color}"><path d="${icon.path}"/></svg>`;
  }
  // Clean line icon fallbacks when simple-icons does not have a logo
  const lower = (slug || '').toLowerCase();
  if (lower === 'email' || lower === 'mail') {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7l8.5 6 8.5-6"/></svg>`;
  }
  if (lower === 'chatgpt' || lower === 'openai') {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="${color}"><path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z"/></svg>`;
  }
  if (lower === 'globe' || lower === 'web' || lower === 'portfolio') {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18"/></svg>`;
  }
  // Generic hardware/code square chip line icon
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/></svg>`;
}

function buildSampleData() {
  const rand = mulberry32(422009);
  const weeks = [];
  const endDate = new Date('2026-12-20T00:00:00Z');
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - 52 * 7 + 1);

  let totalContributions = 0;
  const cursor = new Date(startDate);

  for (let w = 0; w < 52; w++) {
    const contributionDays = [];
    for (let d = 0; d < 7; d++) {
      const dateStr = cursor.toISOString().slice(0, 10);
      let count = 0;
      // Deterministic longest streak window in weeks 30..33 (24 days)
      const dayIndex = w * 7 + d;
      if (dayIndex >= 210 && dayIndex <= 233) {
        count = 3 + Math.floor(rand() * 9);
      } else if (dayIndex >= 358) {
        // 6-day current streak at end
        count = 2 + Math.floor(rand() * 6);
      } else {
        const r = rand();
        if (r > 0.42) {
          count = Math.floor(Math.pow(rand(), 1.6) * 11) + 1;
        }
      }
      totalContributions += count;
      let contributionLevel = 'NONE';
      if (count >= 9) contributionLevel = 'FOURTH_QUARTILE';
      else if (count >= 6) contributionLevel = 'THIRD_QUARTILE';
      else if (count >= 3) contributionLevel = 'SECOND_QUARTILE';
      else if (count >= 1) contributionLevel = 'FIRST_QUARTILE';

      contributionDays.push({
        date: dateStr,
        contributionCount: count,
        contributionLevel,
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    weeks.push({ contributionDays });
  }

  return {
    isSample: true,
    stats: {
      commits: 418,
      prs: 24,
      issues: 19,
      stars: 37,
      repos: 16,
      followers: 28,
    },
    languages: [
      { name: 'C++', color: '#F34B7D', size: 42000 },
      { name: 'JavaScript', color: '#F1E05A', size: 31000 },
      { name: 'Python', color: '#3572A5', size: 14000 },
      { name: 'HTML', color: '#E34C26', size: 8000 },
      { name: 'CSS', color: '#563D7C', size: 5000 },
    ],
    calendar: {
      totalContributions,
      weeks,
    },
  };
}

async function loadGithubData() {
  if (existsSync(DATA_PATH)) {
    const parsed = JSON.parse(await readFile(DATA_PATH, 'utf8'));
    return { ...parsed, isSample: false };
  }
  return buildSampleData();
}

async function extractPortraitGrid(config) {
  const photoPath = path.resolve(ROOT, config.photo);
  const grid = 40;
  const img = sharp(photoPath);
  const meta = await img.metadata();
  const crop = config.photoCrop;

  let pipeline = img;
  if (
    crop &&
    crop.left + crop.width <= meta.width &&
    crop.top + crop.height <= meta.height
  ) {
    pipeline = pipeline.extract({
      left: crop.left,
      top: crop.top,
      width: crop.width,
      height: crop.height,
    });
  } else {
    const size = Math.min(meta.width, meta.height);
    pipeline = pipeline.extract({
      left: Math.floor((meta.width - size) / 2),
      top: Math.floor((meta.height - size) / 2),
      width: size,
      height: size,
    });
  }

  const { data } = await pipeline
    .resize(grid, grid, { fit: 'cover' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const lum = new Float32Array(grid * grid);
  const sat = new Float32Array(grid * grid);
  for (let i = 0; i < grid * grid; i++) {
    const r = data[i * 3];
    const g = data[i * 3 + 1];
    const b = data[i * 3 + 2];
    lum[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    sat[i] = mx === 0 ? 0 : (mx - mn) / mx;
  }

  // Flood-fill plain bright/low-contrast background from the outer left/right/top edges
  const isBg = new Uint8Array(grid * grid);
  const visited = new Uint8Array(grid * grid);
  const queue = [];

  // Sample corner pixels to detect solid or plain background color automatically
  const corners = [0, grid - 1, (grid - 1) * grid, grid * grid - 1];
  let bgR = 0, bgG = 0, bgB = 0;
  for (const ci of corners) {
    bgR += data[ci * 3];
    bgG += data[ci * 3 + 1];
    bgB += data[ci * 3 + 2];
  }
  bgR /= corners.length;
  bgG /= corners.length;
  bgB /= corners.length;

  const isPlainBgPixel = (idx) => {
    const dr = data[idx * 3] - bgR;
    const dg = data[idx * 3 + 1] - bgG;
    const db = data[idx * 3 + 2] - bgB;
    const colorDist = Math.hypot(dr, dg, db);
    return colorDist < 34 || (lum[idx] > 235 && sat[idx] < 0.08);
  };

  for (let i = 0; i < grid; i++) {
    const seeds = [
      [0, i],
      [grid - 1, i],
      [i, 0],
      [i, grid - 1],
    ];
    for (const [r, c] of seeds) {
      const idx = r * grid + c;
      if (!visited[idx] && isPlainBgPixel(idx, r, c)) {
        visited[idx] = 1;
        isBg[idx] = 1;
        queue.push([r, c]);
      }
    }
  }

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  while (queue.length) {
    const [r, c] = queue.shift();
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= grid || nc < 0 || nc >= grid) continue;
      const nIdx = nr * grid + nc;
      if (visited[nIdx]) continue;
      if (isPlainBgPixel(nIdx, nr, nc)) {
        visited[nIdx] = 1;
        isBg[nIdx] = 1;
        queue.push([nr, nc]);
      }
    }
  }

  // Percentile stretch foreground luminance into 7 shades (0..6)
  const fgValues = [];
  for (let i = 0; i < grid * grid; i++) {
    if (!isBg[i]) fgValues.push(lum[i]);
  }
  fgValues.sort((a, b) => a - b);
  const pLow = fgValues[Math.floor(fgValues.length * 0.04)] ?? 15;
  const pHigh = fgValues[Math.floor(fgValues.length * 0.96)] ?? 235;
  const span = Math.max(1, pHigh - pLow);

  const cells = [];
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const idx = r * grid + c;
      if (isBg[idx]) {
        cells.push({ r, c, bg: true, shade: -1 });
      } else {
        const norm = Math.max(0, Math.min(1, (lum[idx] - pLow) / span));
        // norm: 0 = darkest, 1 = brightest -> 7 shades (0..6)
        const shade = Math.min(6, Math.floor(norm * 7));
        cells.push({ r, c, bg: false, shade });
      }
    }
  }
  return { grid, cells };
}

function wrapSvg({ width, height, title, css, body, palette }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escXml(title)}">
  <title>${escXml(title)}</title>
  <style>
    * { box-sizing: border-box; }
    text { font-family: 'JetBrains Mono', monospace; }
    ${css}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
      }
    }
  </style>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="14" ry="14" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
  ${body}
</svg>
`;
}

function sampleBadge(x, y, palette) {
  return `<g transform="translate(${x}, ${y})">
    <rect x="0" y="0" width="96" height="22" rx="5" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
    <text x="48" y="15" text-anchor="middle" font-size="10.5" font-weight="700" fill="${palette.secondary}">Sample data</text>
  </g>`;
}

// 1. HEADER CARD (1280 x 420)
async function renderHeader(config, portrait, theme) {
  const palette = config.colors[theme];
  const width = 1280;
  const height = 420;

  const handleText = `@${config.username}`;
  const roleLines = wrapText(config.role, 54);
  const locationText = config.location;
  const legendLabels = 'Less More';

  const regularChars = `${handleText}${roleLines.join('')}${locationText}${legendLabels}`;
  const boldChars = `${handleText}${config.name}`;
  const fontCss = await buildFontFaceCss(regularChars, boldChars);

  // Left: 40x40 portrait grid
  const pX = 42;
  const pY = 30;
  const pSize = 7.5;
  const pPitch = 9;
  const portraitRects = [];
  for (const cell of portrait.cells) {
    const x = +(pX + cell.c * pPitch).toFixed(1);
    const y = +(pY + cell.r * pPitch).toFixed(1);
    let fill = palette.squares[0];
    if (!cell.bg) {
      // Flip shades between light and dark mode so it always reads as a face:
      // Light mode: darkest pixel (shade 0) -> darkest accent (index 6)
      // Dark mode: brightest pixel (shade 6) -> brightest accent (index 6)
      const idx = theme === 'light' ? 6 - cell.shade : cell.shade;
      fill = palette.portrait[idx];
    }
    const delay = +((cell.r + cell.c) * 0.016).toFixed(3);
    portraitRects.push(
      `<rect class="px" x="${x}" y="${y}" width="${pSize}" height="${pSize}" rx="1.8" fill="${fill}" style="animation-delay:${delay}s"/>`
    );
  }

  // Right: 5x7 pixel font name on a contribution square grid
  const nameUpper = config.name.trim().toUpperCase();
  const glyphs = [...nameUpper].map(
    (ch) => PIXEL_FONT_5X7[ch] ?? PIXEL_FONT_5X7[' ']
  );
  const letterCols = glyphs.length * 5 + Math.max(0, glyphs.length - 1) * 2;
  const gridCols = Math.max(29, letterCols + 6);
  const gridRows = 9;
  const startCol = Math.floor((gridCols - letterCols) / 2);
  const startRow = 1;

  const isLetterCell = new Set();
  glyphs.forEach((glyph, gIdx) => {
    const colBase = startCol + gIdx * 7;
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (glyph[r][c] === '1') {
          isLetterCell.add(`${startRow + r},${colBase + c}`);
        }
      }
    }
  });

  const gX = 452;
  const gY = 74;
  const availableW = 784;
  const gPitch = Math.floor(availableW / gridCols);
  const gSize = gPitch - 4;
  const rand = mulberry32(9042026);

  const nameGridRects = [];
  for (let r = 0; r < gridRows; r++) {
    for (let c = 0; c < gridCols; c++) {
      const x = gX + c * gPitch;
      const y = gY + r * gPitch;
      const key = `${r},${c}`;
      const randLevel = rand() > 0.55 ? (rand() > 0.7 ? 2 : 1) : 0;
      const bgInitColor = palette.squares[randLevel];
      const bgDimColor = palette.squares[0];
      const colDelay = +(c * 0.045).toFixed(3);

      if (isLetterCell.has(key)) {
        // Resting state is lit letter square; animation starts random, lights up L->R, sweeps light, holds, clears
        const litFill = palette.squares[4];
        const sweepFill = theme === 'light' ? '#4C8DF6' : '#A8CBFF';
        nameGridRects.push(
          `<rect class="n-bg" x="${x}" y="${y}" width="${gSize}" height="${gSize}" rx="4" fill="${bgInitColor}" style="animation-delay:${colDelay}s"/>` +
            `<rect class="n-lit" x="${x}" y="${y}" width="${gSize}" height="${gSize}" rx="4" fill="${litFill}" style="animation-delay:${colDelay}s"/>` +
            `<rect class="n-sweep" x="${x}" y="${y}" width="${gSize}" height="${gSize}" rx="4" fill="${sweepFill}" style="animation-delay:${+(colDelay + 1.6).toFixed(3)}s"/>`
        );
      } else {
        nameGridRects.push(
          `<rect class="g-rand" x="${x}" y="${y}" width="${gSize}" height="${gSize}" rx="4" fill="${bgInitColor}" style="animation-delay:${colDelay}s"/>` +
            `<rect class="g-rest" x="${x}" y="${y}" width="${gSize}" height="${gSize}" rx="4" fill="${bgDimColor}" style="animation-delay:${colDelay}s"/>`
        );
      }
    }
  }

  const gridBottomY = gY + gridRows * gPitch;
  const roleStartY = gridBottomY + 34;
  const roleSvg = roleLines
    .map(
      (line, idx) =>
        `<text class="meta-fade" x="${gX}" y="${roleStartY + idx * 24}" font-size="16" font-weight="400" fill="${palette.text}" style="animation-delay:${+(0.9 + idx * 0.12).toFixed(2)}s">${escXml(line)}</text>`
    )
    .join('\n');

  const locY = roleStartY + roleLines.length * 24 + 14;
  const legendX = 1072;
  const legendRects = palette.squares
    .map(
      (sq, i) =>
        `<rect x="${legendX + 42 + i * 15}" y="34" width="11" height="11" rx="2.5" fill="${sq}"/>`
    )
    .join('');

  const css = `
    ${fontCss}
    .px { transform-box: fill-box; transform-origin: center; animation: pxPop 12s ease-out infinite; }
    .g-rest { animation: gRest 12s ease-out infinite; }
    .g-rand { animation: gRand 12s ease-out infinite; }
    .n-bg { opacity: 0; animation: nBg 12s ease-out infinite; }
    .n-lit { transform-box: fill-box; transform-origin: center; animation: nLit 12s ease-out infinite; }
    .n-sweep { opacity: 0; animation: nSweep 12s ease-in-out infinite; }
    .meta-fade { animation: metaIn 12s ease-out infinite; }

    @keyframes pxPop {
      0%, 2% { opacity: 0; transform: scale(0.3); }
      7%, 87% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0; transform: scale(0.3); }
    }
    @keyframes gRand {
      0%, 10% { opacity: 1; }
      18%, 87% { opacity: 0; }
      94%, 100% { opacity: 0.7; }
    }
    @keyframes gRest {
      0%, 10% { opacity: 0.35; }
      18%, 87% { opacity: 1; }
      94%, 100% { opacity: 0.35; }
    }
    @keyframes nBg {
      0%, 10% { opacity: 1; }
      16%, 87% { opacity: 0; }
      94%, 100% { opacity: 0.8; }
    }
    @keyframes nLit {
      0%, 10% { opacity: 0; transform: scale(0.45); }
      17%, 87% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0; transform: scale(0.45); }
    }
    @keyframes nSweep {
      0%, 22% { opacity: 0; }
      28% { opacity: 0.55; }
      35%, 100% { opacity: 0; }
    }
    @keyframes metaIn {
      0%, 6% { opacity: 0; transform: translateY(6px); }
      14%, 87% { opacity: 1; transform: translateY(0); }
      94%, 100% { opacity: 0; transform: translateY(4px); }
    }
  `;

  const body = `
    <g id="portrait">${portraitRects.join('')}</g>
    <text x="${gX}" y="44" font-size="14" font-weight="700" fill="${palette.squares[3]}">${escXml(handleText)}</text>
    <text x="${legendX}" y="44" font-size="11.5" fill="${palette.secondary}">Less</text>
    ${legendRects}
    <text x="${legendX + 124}" y="44" font-size="11.5" fill="${palette.secondary}">More</text>
    <g id="name-grid">${nameGridRects.join('')}</g>
    ${roleSvg}
    <g class="meta-fade" transform="translate(${gX}, ${locY - 12})" style="animation-delay:1.15s">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="${palette.squares[3]}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10z"/>
        <circle cx="12" cy="11" r="2.2"/>
      </svg>
      <text x="24" y="13" font-size="14" fill="${palette.secondary}">${escXml(locationText)}</text>
    </g>
  `;

  return wrapSvg({
    width,
    height,
    title: `${config.name} (@${config.username}) — ${config.role}`,
    css,
    body,
    palette,
  });
}

// 2. ABOUT CARD (git log --graph)
async function renderAbout(config, theme) {
  const palette = config.colors[theme];
  const width = 1280;
  const entries = config.about;
  const rowH = 54;
  const startY = 92;
  const height = startY + entries.length * rowH + 26;

  const cmdText = '$ git log --graph --oneline';
  const headText = '(HEAD -> main)';
  const hashes = entries.map((e) => shortHash(`${e.message}|${e.date}`));

  const regularChars = `${cmdText}${entries.map((e) => e.message + e.date).join('')}${hashes.join('')}`;
  const boldChars = `${cmdText}${headText}${hashes.join('')}`;
  const fontCss = await buildFontFaceCss(regularChars, boldChars);

  const railX = 58;
  const lineTop = startY;
  const lineBottom = startY + (entries.length - 1) * rowH;
  const lineLen = Math.max(1, lineBottom - lineTop);

  const rowsSvg = entries
    .map((entry, idx) => {
      const y = startY + idx * rowH;
      const delay = +(0.25 + idx * 0.35).toFixed(2);
      const isHead = idx === 0;
      const hash = hashes[idx];
      const msgX = isHead ? 330 : 182;
      const nodeFill = isHead ? palette.squares[4] : palette.squares[3];
      const headBadge = isHead
        ? `<rect x="182" y="${y - 14}" width="136" height="24" rx="5" fill="${palette.squares[1]}" stroke="${palette.squares[3]}" stroke-width="1"/>
           <text x="250" y="${y + 2}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${palette.squares[4]}">${escXml(headText)}</text>`
        : '';

      return `<g class="commit-row" style="animation-delay:${delay}s">
        <rect x="${railX - 7}" y="${y - 7}" width="14" height="14" rx="3.5" fill="${nodeFill}" stroke="${palette.card}" stroke-width="2.5"/>
        <text x="86" y="${y + 4}" font-size="14" font-weight="700" fill="${palette.squares[3]}">${hash}</text>
        ${headBadge}
        <text x="${msgX}" y="${y + 4}" font-size="14.5" fill="${palette.text}">${escXml(entry.message)}</text>
        <text x="${width - 44}" y="${y + 4}" text-anchor="end" font-size="13" fill="${palette.secondary}">${escXml(entry.date)}</text>
      </g>`;
    })
    .join('\n');

  const css = `
    ${fontCss}
    .branch-line {
      stroke-dasharray: ${lineLen};
      stroke-dashoffset: 0;
      animation: drawLine 12s ease-out infinite;
    }
    .commit-row {
      animation: rowIn 12s ease-out infinite;
    }
    @keyframes drawLine {
      0%, 2% { stroke-dashoffset: ${lineLen}; }
      18%, 87% { stroke-dashoffset: 0; }
      94%, 100% { stroke-dashoffset: ${lineLen}; }
    }
    @keyframes rowIn {
      0%, 3% { opacity: 0; transform: translateX(-10px); }
      10%, 87% { opacity: 1; transform: translateX(0); }
      94%, 100% { opacity: 0; transform: translateX(-6px); }
    }
  `;

  const dots = [0, 1, 2]
    .map(
      (i) =>
        `<rect x="${width - 84 + i * 16}" y="28" width="10" height="10" rx="2.5" fill="${palette.squares[i + 1]}"/>`
    )
    .join('');

  const body = `
    <text x="44" y="40" font-size="14" font-weight="700" fill="${palette.secondary}">${escXml(cmdText)}</text>
    ${dots}
    <line x1="44" y1="56" x2="${width - 44}" y2="56" stroke="${palette.border}" stroke-width="1"/>
    <line class="branch-line" x1="${railX}" y1="${lineTop}" x2="${railX}" y2="${lineBottom}" stroke="${palette.squares[2]}" stroke-width="3" stroke-linecap="round"/>
    ${rowsSvg}
  `;

  return wrapSvg({
    width,
    height,
    title: `About ${config.name} — git log`,
    css,
    body,
    palette,
  });
}

// 3. STACK CARD (8 square tiles per row, flipping in one by one)
async function renderStack(config, theme) {
  const palette = config.colors[theme];
  const width = 1280;
  const cols = 8;
  const padX = 44;
  const gap = 16;
  const tileSize = Math.floor((width - padX * 2 - gap * (cols - 1)) / cols); // 135px
  const items = config.stack;
  const rows = Math.max(1, Math.ceil(items.length / cols));
  const startY = 72;
  const height = startY + rows * tileSize + (rows - 1) * gap + 32;

  const heading = 'STACK';
  const sub = `${items.length} core tools`;
  const allNames = items.map((i) => i.name).join('');
  const fontCss = await buildFontFaceCss(`${sub}${allNames}`, `${heading}${allNames}`);

  const tilesSvg = items
    .map((item, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const x = padX + c * (tileSize + gap);
      const y = startY + r * (tileSize + gap);
      const delay = +(0.12 + idx * 0.14).toFixed(2);
      const iconSize = 42;
      const iconX = x + Math.floor((tileSize - iconSize) / 2);
      const iconY = y + 28;
      const iconColor = palette.squares[theme === 'light' ? 3 : 4];

      return `<g class="tile" style="animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="${tileSize}" height="${tileSize}" rx="12" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1.25"/>
        <rect x="${x + tileSize - 18}" y="${y + 10}" width="8" height="8" rx="2" fill="${palette.squares[2]}"/>
        <g transform="translate(${iconX}, ${iconY})">
          ${renderIconSvg(item.icon, iconColor, iconSize)}
        </g>
        <text x="${x + tileSize / 2}" y="${y + tileSize - 22}" text-anchor="middle" font-size="13" font-weight="700" fill="${palette.text}">${escXml(item.name)}</text>
      </g>`;
    })
    .join('\n');

  const css = `
    ${fontCss}
    .tile {
      transform-box: fill-box;
      transform-origin: center;
      animation: tileFlip 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes tileFlip {
      0%, 2% { opacity: 0; transform: scaleX(0.08) scaleY(0.92); }
      9%, 87% { opacity: 1; transform: scaleX(1) scaleY(1); }
      94%, 100% { opacity: 0; transform: scaleX(0.08) scaleY(0.92); }
    }
  `;

  const body = `
    <text x="${padX}" y="44" font-size="14" font-weight="700" fill="${palette.text}">${heading}</text>
    <text x="${width - padX}" y="44" text-anchor="end" font-size="12.5" fill="${palette.secondary}">${escXml(sub)}</text>
    ${tilesSvg}
  `;

  return wrapSvg({
    width,
    height,
    title: `${config.name} Tech Stack`,
    css,
    body,
    palette,
  });
}

// 4. STATS CARD (630 x 350, half width, log-scale stacked block towers)
async function renderStats(config, data, theme) {
  const palette = config.colors[theme];
  const width = 630;
  const height = 350;
  const stats = [
    { label: 'Commits', value: data.stats.commits },
    { label: 'PRs', value: data.stats.prs },
    { label: 'Issues', value: data.stats.issues },
    { label: 'Stars', value: data.stats.stars },
    { label: 'Repos', value: data.stats.repos },
  ];

  const heading = 'STATS';
  const sub = 'log-scale towers';
  const badgeStr = data.isSample ? 'Sample data' : '';
  const numStr = stats.map((s) => `${s.label}${s.value}`).join('');
  const fontCss = await buildFontFaceCss(
    `${sub}${numStr}`,
    `${heading}${numStr}${badgeStr}`
  );

  const maxBlocks = 10;
  const blockW = 68;
  const blockH = 14;
  const blockGap = 5;
  const colPitch = 108;
  const startX = 64;
  const baseY = 286;

  const towersSvg = stats
    .map((stat, colIdx) => {
      const x = startX + colIdx * colPitch;
      const blocks =
        stat.value <= 0
          ? 1
          : Math.min(
              maxBlocks,
              Math.max(1, Math.round(Math.log10(stat.value + 1) * 3.1))
            );
      const rects = [];
      for (let b = 0; b < blocks; b++) {
        const y = baseY - (b + 1) * (blockH + blockGap);
        const shadeIdx = Math.min(
          4,
          1 + Math.floor((b / Math.max(1, maxBlocks - 1)) * 3.5)
        );
        const delay = +(colIdx * 0.14 + b * 0.08).toFixed(2);
        rects.push(
          `<rect class="blk" x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="3.5" fill="${palette.squares[shadeIdx]}" style="animation-delay:${delay}s"/>`
        );
      }
      const topY = baseY - blocks * (blockH + blockGap) - 10;
      const numDelay = +(colIdx * 0.14 + blocks * 0.08 + 0.06).toFixed(2);
      return `
        ${rects.join('')}
        <text class="val" x="${x + blockW / 2}" y="${topY}" text-anchor="middle" font-size="16" font-weight="700" fill="${palette.text}" style="animation-delay:${numDelay}s">${stat.value}</text>
        <text x="${x + blockW / 2}" y="${baseY + 24}" text-anchor="middle" font-size="12.5" fill="${palette.secondary}">${stat.label}</text>
      `;
    })
    .join('\n');

  const css = `
    ${fontCss}
    .blk { animation: dropIn 12s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
    .val { animation: valIn 12s ease-out infinite; }
    @keyframes dropIn {
      0%, 2% { opacity: 0; transform: translateY(-22px); }
      9%, 87% { opacity: 1; transform: translateY(0); }
      94%, 100% { opacity: 0; transform: translateY(8px); }
    }
    @keyframes valIn {
      0%, 4% { opacity: 0; transform: translateY(-6px); }
      11%, 87% { opacity: 1; transform: translateY(0); }
      94%, 100% { opacity: 0; transform: translateY(0); }
    }
  `;

  const body = `
    <text x="36" y="42" font-size="14" font-weight="700" fill="${palette.text}">${heading}</text>
    <text x="98" y="42" font-size="12" fill="${palette.secondary}">${sub}</text>
    ${data.isSample ? sampleBadge(width - 130, 25, palette) : ''}
    <line x1="36" y1="${baseY + 2}" x2="${width - 36}" y2="${baseY + 2}" stroke="${palette.border}" stroke-width="1"/>
    ${towersSvg}
  `;

  return wrapSvg({
    width,
    height,
    title: `${config.name} GitHub Stats`,
    css,
    body,
    palette,
  });
}

// 5. LANGUAGES CARD (630 x 350, half width, 10x10 1% square grid + legend)
async function renderLanguages(config, data, theme) {
  const palette = config.colors[theme];
  const width = 630;
  const height = 350;

  const rawLangs = data.languages ?? [];
  const totalSize = rawLangs.reduce((s, l) => s + l.size, 0) || 1;
  const top = rawLangs.slice(0, 5).map((l) => ({
    name: l.name,
    color: l.color,
    rawPct: (l.size / totalSize) * 100,
  }));
  const restSize = rawLangs.slice(5).reduce((s, l) => s + l.size, 0);
  if (restSize > 0) {
    top.push({
      name: 'Other',
      color: palette.secondary,
      rawPct: (restSize / totalSize) * 100,
    });
  }

  // Largest-remainder rounding so squares always sum to exactly 100
  const floors = top.map((l) => ({
    ...l,
    pct: Math.floor(l.rawPct),
    rem: l.rawPct - Math.floor(l.rawPct),
  }));
  let sumPct = floors.reduce((s, l) => s + l.pct, 0);
  const byRem = [...floors].sort((a, b) => b.rem - a.rem);
  for (let i = 0; sumPct < 100 && i < byRem.length; i++) {
    byRem[i].pct += 1;
    sumPct += 1;
  }

  // Palette shades for the 10x10 grid so it stays harmonious with the blue square system
  const langShades =
    theme === 'light'
      ? ['#0B3C9A', '#1463E1', '#5187EC', '#80A8F0', '#BFCFF7', '#94A3B8']
      : ['#5A9BFF', '#1463E1', '#1D5BC0', '#12489A', '#0D2C5A', '#475569'];

  const segments = floors.map((l, idx) => ({
    ...l,
    fill: langShades[idx % langShades.length],
  }));

  const cellFills = [];
  for (const seg of segments) {
    for (let i = 0; i < seg.pct; i++) {
      cellFills.push(seg.fill);
    }
  }
  while (cellFills.length < 100) cellFills.push(palette.squares[0]);

  const heading = 'LANGUAGES';
  const sub = '1 square = 1%';
  const badgeStr = data.isSample ? 'Sample data' : '';
  const legendText = segments.map((s) => `${s.name}${s.pct}%`).join('');
  const fontCss = await buildFontFaceCss(
    `${sub}${legendText}`,
    `${heading}${legendText}${badgeStr}`
  );

  const gX = 40;
  const gY = 78;
  const sq = 20;
  const pitch = 24;
  const gridRects = [];
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gX + c * pitch;
    const y = gY + r * pitch;
    const delay = +(i * 0.018).toFixed(3);
    gridRects.push(
      `<rect class="lsq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="4" fill="${cellFills[i]}" style="animation-delay:${delay}s"/>`
    );
  }

  const legX = 312;
  const legStartY = 96;
  const legendSvg = segments
    .map((seg, idx) => {
      const y = legStartY + idx * 38;
      const delay = +(0.35 + idx * 0.16).toFixed(2);
      return `<g class="leg" style="animation-delay:${delay}s">
        <rect x="${legX}" y="${y - 12}" width="16" height="16" rx="4" fill="${seg.fill}"/>
        <text x="${legX + 26}" y="${y + 1}" font-size="14" font-weight="700" fill="${palette.text}">${escXml(seg.name)}</text>
        <text x="${width - 40}" y="${y + 1}" text-anchor="end" font-size="14" fill="${palette.secondary}">${seg.pct}%</text>
      </g>`;
    })
    .join('\n');

  const css = `
    ${fontCss}
    .lsq { transform-box: fill-box; transform-origin: center; animation: sqIn 12s ease-out infinite; }
    .leg { animation: legIn 12s ease-out infinite; }
    @keyframes sqIn {
      0%, 2% { opacity: 0; transform: scale(0.3); }
      7%, 87% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0; transform: scale(0.3); }
    }
    @keyframes legIn {
      0%, 3% { opacity: 0; transform: translateX(8px); }
      10%, 87% { opacity: 1; transform: translateX(0); }
      94%, 100% { opacity: 0; transform: translateX(4px); }
    }
  `;

  const body = `
    <text x="36" y="42" font-size="14" font-weight="700" fill="${palette.text}">${heading}</text>
    <text x="136" y="42" font-size="12" fill="${palette.secondary}">${sub}</text>
    ${data.isSample ? sampleBadge(width - 130, 25, palette) : ''}
    ${gridRects.join('')}
    ${legendSvg}
  `;

  return wrapSvg({
    width,
    height,
    title: `${config.name} Languages Breakdown`,
    css,
    body,
    palette,
  });
}

function computeStreaks(weeks) {
  const days = [];
  for (const w of weeks) {
    for (const d of w.contributionDays ?? []) {
      days.push(d);
    }
  }
  let longest = 0;
  let longestStart = null;
  let longestEnd = null;
  let cur = 0;
  let curStart = null;

  for (const d of days) {
    if (d.contributionCount > 0) {
      if (cur === 0) curStart = d.date;
      cur += 1;
      if (cur > longest) {
        longest = cur;
        longestStart = curStart;
        longestEnd = d.date;
      }
    } else {
      cur = 0;
      curStart = null;
    }
  }

  // Current streak from the end (allow today being 0 if yesterday > 0)
  let current = 0;
  let currentStart = null;
  let currentEnd = null;
  let idx = days.length - 1;
  if (idx >= 0 && days[idx].contributionCount === 0) idx -= 1;
  while (idx >= 0 && days[idx].contributionCount > 0) {
    if (current === 0) currentEnd = days[idx].date;
    currentStart = days[idx].date;
    current += 1;
    idx -= 1;
  }

  const firstDate = days[0]?.date ?? '';
  const lastDate = days[days.length - 1]?.date ?? '';

  return {
    days,
    firstDate,
    lastDate,
    longest,
    longestStart,
    longestEnd,
    current,
    currentStart,
    currentEnd,
  };
}

function fmtShortDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return `${months[Number(m) - 1] ?? m} ${Number(d)}, ${y}`;
}

function levelIndex(level) {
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

// 6. STREAK CARD (1280 x 260, full year graph + longest streak wave + metrics)
async function renderStreak(config, data, theme) {
  const palette = config.colors[theme];
  const width = 1280;
  const height = 260;

  const weeks = (data.calendar?.weeks ?? []).slice(-52);
  const info = computeStreaks(weeks);
  const total = data.calendar?.totalContributions ?? 0;

  const metrics = [
    {
      label: 'Total Contributions',
      value: `${total}`,
      range: `${fmtShortDate(info.firstDate)} – ${fmtShortDate(info.lastDate)}`,
    },
    {
      label: 'Current Streak',
      value: `${info.current} days`,
      range:
        info.current > 0
          ? `${fmtShortDate(info.currentStart)} – ${fmtShortDate(info.currentEnd)}`
          : 'No active streak',
    },
    {
      label: 'Longest Streak',
      value: `${info.longest} days`,
      range:
        info.longest > 0
          ? `${fmtShortDate(info.longestStart)} – ${fmtShortDate(info.longestEnd)}`
          : '—',
    },
  ];

  const heading = 'STREAK & CONTRIBUTIONS';
  const badgeStr = data.isSample ? 'Sample data' : '';
  const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const metricsStr = metrics.map((m) => m.label + m.value + m.range).join('');
  const fontCss = await buildFontFaceCss(
    `${metricsStr}${monthNames.join('')}`,
    `${heading}${metricsStr}${badgeStr}`
  );

  // Left: 52 x 7 contribution calendar
  const calX = 44;
  const calY = 92;
  const sq = 12;
  const pitch = 15.2;

  const monthLabels = [];
  let prevMonth = -1;
  const calRects = [];
  let streakStep = 0;

  weeks.forEach((week, wIdx) => {
    const firstDay = week.contributionDays?.[0];
    if (firstDay) {
      const m = Number(firstDay.date.slice(5, 7)) - 1;
      if (m !== prevMonth && wIdx < 50) {
        monthLabels.push(
          `<text x="${+(calX + wIdx * pitch).toFixed(1)}" y="${calY - 12}" font-size="11" fill="${palette.secondary}">${monthNames[m]}</text>`
        );
        prevMonth = m;
      }
    }
    (week.contributionDays ?? []).forEach((day, dIdx) => {
      const x = +(calX + wIdx * pitch).toFixed(1);
      const y = +(calY + dIdx * pitch).toFixed(1);
      const lvl = levelIndex(day.contributionLevel);
      const fill = palette.squares[lvl];
      const baseDelay = +(wIdx * 0.022 + dIdx * 0.015).toFixed(3);
      const inLongest =
        info.longestStart &&
        info.longestEnd &&
        day.date >= info.longestStart &&
        day.date <= info.longestEnd;

      calRects.push(
        `<rect class="csq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.8" fill="${fill}" style="animation-delay:${baseDelay}s"/>`
      );
      if (inLongest) {
        const sDelay = +(1.6 + streakStep * 0.075).toFixed(3);
        streakStep += 1;
        const hiFill = theme === 'light' ? '#0B3C9A' : '#5A9BFF';
        const hiStroke = theme === 'light' ? '#1463E1' : '#CBE0FF';
        calRects.push(
          `<rect class="ssq" x="${x - 0.5}" y="${y - 0.5}" width="${sq + 1}" height="${sq + 1}" rx="3" fill="${hiFill}" stroke="${hiStroke}" stroke-width="1.2" style="animation-delay:${sDelay}s"/>`
        );
      }
    });
  });

  // Right: 3 stacked metric tiles
  const mX = 872;
  const mW = 364;
  const mH = 52;
  const mGap = 11;
  const mStartY = 66;
  const metricsSvg = metrics
    .map((m, idx) => {
      const y = mStartY + idx * (mH + mGap);
      const delay = +(0.5 + idx * 0.22).toFixed(2);
      const isLongestCard = idx === 2;
      return `<g class="m-card" style="animation-delay:${delay}s">
        <rect x="${mX}" y="${y}" width="${mW}" height="${mH}" rx="10" fill="${palette.squares[0]}" stroke="${isLongestCard ? palette.squares[3] : palette.border}" stroke-width="${isLongestCard ? 1.5 : 1}"/>
        <text x="${mX + 16}" y="${y + 22}" font-size="11.5" fill="${palette.secondary}">${escXml(m.label)}</text>
        <text x="${mX + 16}" y="${y + 41}" font-size="11" fill="${palette.secondary}">${escXml(m.range)}</text>
        <text x="${mX + mW - 16}" y="${y + 32}" text-anchor="end" font-size="19" font-weight="700" fill="${isLongestCard ? palette.squares[theme === 'light' ? 4 : 4] : palette.text}">${escXml(m.value)}</text>
      </g>`;
    })
    .join('\n');

  const css = `
    ${fontCss}
    .csq { transform-box: fill-box; transform-origin: center; animation: cPop 13s ease-out infinite; }
    .ssq { transform-box: fill-box; transform-origin: center; animation: sLight 13s ease-out infinite; }
    .m-card { animation: mIn 13s ease-out infinite; }

    @keyframes cPop {
      0%, 2% { opacity: 0; transform: scale(0.35); }
      7%, 88% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0; transform: scale(0.35); }
    }
    @keyframes sLight {
      0%, 10% { opacity: 0; transform: scale(0.5); }
      15% { opacity: 1; transform: scale(1.18); }
      19%, 88% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0; transform: scale(0.5); }
    }
    @keyframes mIn {
      0%, 3% { opacity: 0; transform: translateX(10px); }
      10%, 88% { opacity: 1; transform: translateX(0); }
      94%, 100% { opacity: 0; transform: translateX(6px); }
    }
  `;

  const body = `
    <text x="44" y="42" font-size="14" font-weight="700" fill="${palette.text}">${escXml(heading)}</text>
    ${data.isSample ? sampleBadge(742, 25, palette) : ''}
    ${monthLabels.join('')}
    ${calRects.join('')}
    ${metricsSvg}
  `;

  return wrapSvg({
    width,
    height,
    title: `${config.name} Contribution Streak`,
    css,
    body,
    palette,
  });
}

// 7a. PROJECTS HEADING CARD (1280 x 82)
async function renderProjectsHeader(config, theme) {
  const palette = config.colors[theme];
  const width = 1280;
  const height = 82;
  const heading = 'PROJECTS';
  const sub = `browse all at ${config.projectsUrl.replace(/^https?:\/\//, '')} ->`;
  const fontCss = await buildFontFaceCss(sub, heading);

  const squares = palette.squares
    .map(
      (c, i) =>
        `<rect class="hsq" x="${44 + i * 16}" y="35" width="12" height="12" rx="3" fill="${c}" style="animation-delay:${+(i * 0.1).toFixed(2)}s"/>`
    )
    .join('');

  const css = `
    ${fontCss}
    .hsq { transform-box: fill-box; transform-origin: center; animation: hPop 11s ease-out infinite; }
    @keyframes hPop {
      0%, 2% { opacity: 0; transform: scale(0.35); }
      8%, 88% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0; transform: scale(0.35); }
    }
  `;

  const body = `
    ${squares}
    <text x="136" y="46" font-size="16" font-weight="700" fill="${palette.text}">${heading}</text>
    <text x="${width - 44}" y="46" text-anchor="end" font-size="13.5" fill="${palette.squares[3]}">${escXml(sub)}</text>
  `;

  return wrapSvg({
    width,
    height,
    title: `${config.name} Projects`,
    css,
    body,
    palette,
  });
}

// 7b. PROJECT CARD (630 x 210, half width)
async function renderProjectCard(config, project, index, theme) {
  const palette = config.colors[theme];
  const width = 630;
  const height = 210;

  const descLines = wrapText(project.description, 52).slice(0, 2);
  const tags = (project.tags ?? []).slice(0, 3);
  const regularChars = `${descLines.join('')}${project.language}${tags.join('')}`;
  const boldChars = `${project.name}${tags.join('')}`;
  const fontCss = await buildFontFaceCss(regularChars, boldChars);

  // Decorative 4x2 mini contribution square grid in top-right
  const rand = mulberry32(1000 + index * 97);
  const miniGrid = [];
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const lvl = 1 + Math.floor(rand() * 4);
      const delay = +((r + c) * 0.09 + index * 0.08).toFixed(2);
      miniGrid.push(
        `<rect class="msq" x="${width - 98 + c * 15}" y="${28 + r * 15}" width="11" height="11" rx="2.5" fill="${palette.squares[lvl]}" style="animation-delay:${delay}s"/>`
      );
    }
  }

  // Tags from right to left
  let tagCursorX = width - 34;
  const tagElems = [];
  for (let i = tags.length - 1; i >= 0; i--) {
    const tag = tags[i];
    const tagW = Math.max(54, tag.length * 8 + 20);
    tagCursorX -= tagW;
    const delay = +(0.35 + i * 0.12).toFixed(2);
    tagElems.push(
      `<g class="p-in" style="animation-delay:${delay}s">
        <rect x="${tagCursorX}" y="${height - 52}" width="${tagW}" height="24" rx="6" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
        <text x="${tagCursorX + tagW / 2}" y="${height - 36}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${palette.secondary}">${escXml(tag)}</text>
      </g>`
    );
    tagCursorX -= 8;
  }

  const descSvg = descLines
    .map(
      (line, idx) =>
        `<text class="p-in" x="34" y="${96 + idx * 23}" font-size="14" fill="${palette.secondary}" style="animation-delay:${+(0.2 + idx * 0.1).toFixed(2)}s">${escXml(line)}</text>`
    )
    .join('\n');

  const css = `
    ${fontCss}
    .msq { transform-box: fill-box; transform-origin: center; animation: mPop 12s ease-out infinite; }
    .p-in { animation: pIn 12s ease-out infinite; }
    @keyframes mPop {
      0%, 2% { opacity: 0; transform: scale(0.35); }
      8%, 87% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0; transform: scale(0.35); }
    }
    @keyframes pIn {
      0%, 3% { opacity: 0; transform: translateY(6px); }
      10%, 87% { opacity: 1; transform: translateY(0); }
      94%, 100% { opacity: 0; transform: translateY(4px); }
    }
  `;

  const body = `
    <rect x="34" y="34" width="16" height="16" rx="4" fill="${palette.squares[3]}"/>
    <text class="p-in" x="60" y="48" font-size="17" font-weight="700" fill="${palette.text}" style="animation-delay:0.1s">${escXml(project.name)}</text>
    ${miniGrid.join('')}
    ${descSvg}
    <line x1="34" y1="${height - 66}" x2="${width - 34}" y2="${height - 66}" stroke="${palette.border}" stroke-width="1"/>
    <g class="p-in" style="animation-delay:0.35s">
      <rect x="34" y="${height - 46}" width="12" height="12" rx="3" fill="${project.languageColor || palette.squares[3]}"/>
      <text x="54" y="${height - 36}" font-size="13" fill="${palette.text}">${escXml(project.language)}</text>
    </g>
    ${tagElems.join('')}
  `;

  return wrapSvg({
    width,
    height,
    title: `${project.name} — ${project.description}`,
    css,
    body,
    palette,
  });
}

// 8. LINK BUTTON CARD (300 x 84)
async function renderLinkCard(link, index, theme, config) {
  const palette = config.colors[theme];
  const width = 300;
  const height = 84;
  const fontCss = await buildFontFaceCss(link.handle || '', link.name);

  const iconColor = palette.squares[theme === 'light' ? 4 : 4];
  const cornerSq = [0, 1, 2]
    .map(
      (i) =>
        `<rect class="lsq" x="${width - 26}" y="${16 + i * 18}" width="10" height="10" rx="2.5" fill="${palette.squares[i + 1]}" style="animation-delay:${+(index * 0.1 + i * 0.12).toFixed(2)}s"/>`
    )
    .join('');

  const css = `
    ${fontCss}
    .lsq { transform-box: fill-box; transform-origin: center; animation: lPop 11s ease-out infinite; }
    .l-in { animation: lIn 11s ease-out infinite; }
    @keyframes lPop {
      0%, 2% { opacity: 0; transform: scale(0.35); }
      8%, 88% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0; transform: scale(0.35); }
    }
    @keyframes lIn {
      0%, 3% { opacity: 0; transform: translateX(-6px); }
      10%, 88% { opacity: 1; transform: translateX(0); }
      94%, 100% { opacity: 0; transform: translateX(-4px); }
    }
  `;

  const body = `
    <rect x="16" y="16" width="52" height="52" rx="10" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
    <g transform="translate(29, 29)">
      ${renderIconSvg(link.icon, iconColor, 26)}
    </g>
    <text class="l-in" x="82" y="39" font-size="15" font-weight="700" fill="${palette.text}" style="animation-delay:${+(0.1 + index * 0.08).toFixed(2)}s">${escXml(link.name)}</text>
    <text class="l-in" x="82" y="59" font-size="12" fill="${palette.secondary}" style="animation-delay:${+(0.18 + index * 0.08).toFixed(2)}s">${escXml(link.handle || '')}</text>
    ${cornerSq}
  `;

  return wrapSvg({
    width,
    height,
    title: `${link.name} — ${link.handle || link.url}`,
    css,
    body,
    palette,
  });
}

// 9. FOOTER CARD (1280 x 108)
async function renderFooter(config, theme) {
  const palette = config.colors[theme];
  const width = 1280;
  const height = 108;
  const cmd = '$ git push origin main';
  const done = 'Everything up-to-date';
  const fontCss = await buildFontFaceCss(done, `${cmd}${done}`);

  const barCount = 34;
  const barStartX = 336;
  const sq = 14;
  const pitch = 18;
  const barRects = [];
  for (let i = 0; i < barCount; i++) {
    const x = barStartX + i * pitch;
    const shade = 1 + Math.min(3, Math.floor((i / barCount) * 4));
    const delay = +(0.25 + i * 0.055).toFixed(3);
    barRects.push(
      `<rect x="${x}" y="47" width="${sq}" height="${sq}" rx="3" fill="${palette.squares[0]}"/>` +
        `<rect class="fsq" x="${x}" y="47" width="${sq}" height="${sq}" rx="3" fill="${palette.squares[shade]}" style="animation-delay:${delay}s"/>`
    );
  }

  const css = `
    ${fontCss}
    .fsq { transform-box: fill-box; transform-origin: center; animation: fPop 11s ease-out infinite; }
    .done { animation: doneIn 11s ease-out infinite; }
    @keyframes fPop {
      0%, 2% { opacity: 0; transform: scale(0.3); }
      7%, 88% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0; transform: scale(0.3); }
    }
    @keyframes doneIn {
      0%, 16% { opacity: 0; transform: translateX(8px); }
      22%, 88% { opacity: 1; transform: translateX(0); }
      94%, 100% { opacity: 0; transform: translateX(4px); }
    }
  `;

  const body = `
    <text x="44" y="59" font-size="14.5" font-weight="700" fill="${palette.text}">${escXml(cmd)}</text>
    ${barRects.join('')}
    <text class="done" x="${width - 44}" y="59" text-anchor="end" font-size="14.5" font-weight="700" fill="${palette.squares[theme === 'light' ? 3 : 4]}">${escXml(done)}</text>
  `;

  return wrapSvg({
    width,
    height,
    title: 'git push origin main — Everything up-to-date',
    css,
    body,
    palette,
  });
}

function pictureTag(name, alt, widthAttr) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg"><img alt="${escXml(alt)}" src="profile/cards/${name}-light.svg" width="${widthAttr}"></picture>`;
}

function buildReadme(config) {
  const projectPairs = [];
  for (let i = 0; i < config.projects.length; i += 2) {
    const pair = config.projects.slice(i, i + 2);
    const line = pair
      .map((p) => {
        const slug = `project-${slugify(p.name)}`;
        return `<a href="${escXml(p.url)}">${pictureTag(slug, `${p.name}: ${p.description}`, '49%')}</a>`;
      })
      .join(' ');
    projectPairs.push(`<p align="center">\n  ${line}\n</p>`);
  }

  const linkItems = config.links
    .map((l) => {
      const slug = `link-${slugify(l.name)}`;
      return `<a href="${escXml(l.url)}">${pictureTag(slug, `${l.name} (${l.handle || l.url})`, '23%')}</a>`;
    })
    .join('\n  ');

  return `<p align="center">
  ${pictureTag('header', `${config.name} (@${config.username}) — ${config.role}`, '100%')}
</p>

<p align="center">
  ${pictureTag('about', `About ${config.name} as a git log graph`, '100%')}
</p>

<p align="center">
  ${pictureTag('stack', `${config.name}'s technology stack`, '100%')}
</p>

<p align="center">
  ${pictureTag('stats', `${config.name}'s GitHub statistics`, '49%')} ${pictureTag('languages', `${config.name}'s programming languages breakdown`, '49%')}
</p>

<p align="center">
  ${pictureTag('streak', `${config.name}'s contribution graph and streak`, '100%')}
</p>

<p align="center">
  <a href="${escXml(config.projectsUrl)}">${pictureTag('projects-header', `Projects — browse all at ${config.projectsUrl}`, '100%')}</a>
</p>

${projectPairs.join('\n\n')}

<p align="center">
  ${linkItems}
</p>

<p align="center">
  ${pictureTag('footer', 'git push origin main — Everything up-to-date', '100%')}
</p>
`;
}

async function main() {
  const config = JSON.parse(await readFile(CONFIG_PATH, 'utf8'));
  const data = await loadGithubData();
  const portrait = await extractPortraitGrid(config);

  await mkdir(CARDS_DIR, { recursive: true });

  const written = [];
  const saveCard = async (name, theme, svg) => {
    const file = path.join(CARDS_DIR, `${name}-${theme}.svg`);
    await writeFile(file, svg, 'utf8');
    written.push(file);
  };

  for (const theme of ['light', 'dark']) {
    await saveCard('header', theme, await renderHeader(config, portrait, theme));
    await saveCard('about', theme, await renderAbout(config, theme));
    await saveCard('stack', theme, await renderStack(config, theme));
    await saveCard('stats', theme, await renderStats(config, data, theme));
    await saveCard(
      'languages',
      theme,
      await renderLanguages(config, data, theme)
    );
    await saveCard('streak', theme, await renderStreak(config, data, theme));
    await saveCard(
      'projects-header',
      theme,
      await renderProjectsHeader(config, theme)
    );
    for (let i = 0; i < config.projects.length; i++) {
      const p = config.projects[i];
      await saveCard(
        `project-${slugify(p.name)}`,
        theme,
        await renderProjectCard(config, p, i, theme)
      );
    }
    for (let i = 0; i < config.links.length; i++) {
      const l = config.links[i];
      await saveCard(
        `link-${slugify(l.name)}`,
        theme,
        await renderLinkCard(l, i, theme, config)
      );
    }
    await saveCard('footer', theme, await renderFooter(config, theme));
  }

  const readme = buildReadme(config);
  await writeFile(README_PATH, readme, 'utf8');

  console.log(
    `Rendered ${written.length} SVG cards (${data.isSample ? 'sample data' : 'live GitHub data'}) and updated README.md.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
