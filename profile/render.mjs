import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as simpleIcons from "simple-icons";
import subsetFont from "subset-font";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(__dirname, "config.json");
const DATA_PATH = path.join(__dirname, "data", "github.json");
const CARDS_DIR = path.join(__dirname, "cards");
const README_PATH = path.join(ROOT, "README.md");

const FONT_REGULAR_PATH = path.join(
  ROOT,
  "node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2"
);
const FONT_BOLD_PATH = path.join(
  ROOT,
  "node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2"
);

// ---------------------------------------------------------------------------
// 5x7 Pixel Font (uppercase A-Z, digits 0-9, space, hyphen, dot, underscore)
// ---------------------------------------------------------------------------
const PIXEL_FONT_5X7 = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01111", "10000", "10000", "10011", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10011", "10101", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "11110", "10001", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "_": ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

// Simple line icon fallbacks when simple-icons does not include a brand logo.
const FALLBACK_LINE_ICONS = {
  linkedin: {
    isStroke: true,
    body: `<rect x="3" y="3" width="18" height="18" rx="3"/><line x1="8" y1="10.5" x2="8" y2="16.5"/><circle cx="8" cy="7.5" r="0.9" fill="currentColor" stroke="none"/><path d="M12 16.5v-3.6a2.4 2.4 0 0 1 4.8 0v3.6"/><line x1="12" y1="10.5" x2="12" y2="16.5"/>`,
  },
  mail: {
    isStroke: true,
    body: `<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 6.5 12 13l8.5-6.5"/>`,
  },
  globe: {
    isStroke: true,
    body: `<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18"/>`,
  },
  code: {
    isStroke: true,
    body: `<path d="M8.5 8 4.5 12l4 4"/><path d="M15.5 8 19.5 12l-4 4"/><line x1="13.5" y1="6.5" x2="10.5" y2="17.5"/>`,
  },
};

// ---------------------------------------------------------------------------
// Utility helpers
// ---------------------------------------------------------------------------
function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function f(num) {
  return Number(num.toFixed(2));
}

function shortHash(text) {
  return crypto.createHash("sha1").update(String(text)).digest("hex").slice(0, 7);
}

// Deterministic seeded PRNG (Mulberry32) so sample graphs & background noise are stable
function makeRng(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wrapText(text, maxChars, maxLines = 2) {
  const words = String(text ?? "").trim().split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length <= maxChars) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  const usedWords = lines.join(" ").split(/\s+/).filter(Boolean).length;
  const remaining = words.slice(usedWords).join(" ");
  if (remaining) {
    lines.push(
      remaining.length > maxChars ? `${remaining.slice(0, maxChars - 1).trimEnd()}...` : remaining
    );
  }
  return lines.slice(0, maxLines);
}

function formatShortDate(isoDate) {
  if (!isoDate) return "—";
  const [y, m, d] = isoDate.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  if (!m || !d) return isoDate;
  return `${months[m - 1]} ${d}`;
}

function formatDateRange(start, end) {
  if (!start || !end) return "No active days";
  if (start === end) return formatShortDate(start);
  return `${formatShortDate(start)} - ${formatShortDate(end)}`;
}

function formatNumber(n) {
  if (n >= 10000) return `${(n / 1000).toFixed(1)}k`;
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

// ---------------------------------------------------------------------------
// Font subsetting (JetBrains Mono woff2 base64 embedded per card)
// ---------------------------------------------------------------------------
const fontCache = {
  regular: null,
  bold: null,
  subsetCache: new Map(),
};

async function loadFonts() {
  if (!fontCache.regular) {
    fontCache.regular = await fs.readFile(FONT_REGULAR_PATH);
    fontCache.bold = await fs.readFile(FONT_BOLD_PATH);
  }
}

async function buildFontFaceCss(regularChars, boldChars) {
  await loadFonts();
  const dedupe = (str) =>
    [...new Set([...String(str)].filter((ch) => ch.trim() !== "" || ch === " "))].sort().join("");

  const regText = dedupe(regularChars);
  const boldText = dedupe(boldChars);

  const cssParts = [];

  if (regText.length > 0) {
    const key = `400:${regText}`;
    if (!fontCache.subsetCache.has(key)) {
      const subset = await subsetFont(fontCache.regular, regText, { targetFormat: "woff2" });
      fontCache.subsetCache.set(key, Buffer.from(subset).toString("base64"));
    }
    cssParts.push(`@font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 400;
      src: url(data:font/woff2;base64,${fontCache.subsetCache.get(key)}) format('woff2');
    }`);
  }

  if (boldText.length > 0) {
    const key = `700:${boldText}`;
    if (!fontCache.subsetCache.has(key)) {
      const subset = await subsetFont(fontCache.bold, boldText, { targetFormat: "woff2" });
      fontCache.subsetCache.set(key, Buffer.from(subset).toString("base64"));
    }
    cssParts.push(`@font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 700;
      src: url(data:font/woff2;base64,${fontCache.subsetCache.get(key)}) format('woff2');
    }`);
  }

  return cssParts.join("\n    ");
}

// ---------------------------------------------------------------------------
// Simple Icons lookup with clean line-icon fallback
// ---------------------------------------------------------------------------
function renderIconSvg(iconSlug, x, y, size, color) {
  const normalized = String(iconSlug ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const exportKey = normalized ? `si${normalized.charAt(0).toUpperCase()}${normalized.slice(1)}` : "";
  const si = exportKey ? simpleIcons[exportKey] : null;

  if (si?.path) {
    return `<g transform="translate(${f(x)}, ${f(y)}) scale(${f(size / 24)})"><path d="${si.path}" fill="${color}"/></g>`;
  }

  const fb = FALLBACK_LINE_ICONS[normalized] ?? FALLBACK_LINE_ICONS.code;
  return `<g transform="translate(${f(x)}, ${f(y)}) scale(${f(size / 24)})" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" color="${color}">${fb.body}</g>`;
}

// ---------------------------------------------------------------------------
// Sample data fallback (used strictly when profile/data/github.json is absent)
// ---------------------------------------------------------------------------
function generateSampleData() {
  const rng = makeRng(20261224);
  const endDate = new Date("2026-12-24T00:00:00Z");
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - 364);

  // Align to Sunday
  const cursor = new Date(startDate);
  cursor.setUTCDate(cursor.getUTCDate() - cursor.getUTCDay());

  const weeks = [];
  const flatDays = [];
  let total = 0;

  while (cursor <= endDate) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      if (cursor > endDate) break;
      const iso = cursor.toISOString().slice(0, 10);
      const dayOfWeek = cursor.getUTCDay();
      const baseActivity = dayOfWeek === 0 || dayOfWeek === 6 ? 0.45 : 0.68;
      // Inject a clean featured streak window in Aug-Sep & a short recent streak
      const inLongest = iso >= "2026-08-09" && iso <= "2026-08-29";
      const inRecent = iso >= "2026-12-18" && iso <= "2026-12-24";

      let count = 0;
      if (inLongest) {
        count = 2 + Math.floor(rng() * 7);
      } else if (inRecent) {
        count = 1 + Math.floor(rng() * 5);
      } else if (rng() < baseActivity) {
        const r = rng();
        count = r < 0.45 ? 1 + Math.floor(rng() * 2) : r < 0.8 ? 3 + Math.floor(rng() * 3) : 6 + Math.floor(rng() * 6);
      }

      const level = count === 0 ? 0 : count <= 2 ? 1 : count <= 4 ? 2 : count <= 7 ? 3 : 4;
      const entry = { date: iso, count, level };
      week.push(entry);
      flatDays.push(entry);
      total += count;
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    if (week.length) weeks.push(week);
  }

  let longest = { length: 0, start: null, end: null };
  let runLen = 0;
  let runStart = null;
  for (const day of flatDays) {
    if (day.count > 0) {
      if (runLen === 0) runStart = day.date;
      runLen += 1;
      if (runLen > longest.length) longest = { length: runLen, start: runStart, end: day.date };
    } else {
      runLen = 0;
      runStart = null;
    }
  }

  let currentLen = 0;
  let currentStart = null;
  const currentEnd = flatDays[flatDays.length - 1]?.date ?? null;
  for (let i = flatDays.length - 1; i >= 0; i--) {
    if (flatDays[i].count > 0) {
      currentStart = flatDays[i].date;
      currentLen += 1;
    } else {
      break;
    }
  }

  return {
    isSample: true,
    stats: {
      commits: 184,
      pullRequests: 14,
      issues: 9,
      stars: 7,
      forks: 2,
      repos: 6,
      followers: 12,
    },
    contributions: {
      total,
      weeks,
      streaks: {
        current: { length: currentLen, start: currentStart, end: currentEnd },
        longest,
      },
    },
    languages: [
      { name: "JavaScript", bytes: 158681, percent: 62.4 },
      { name: "TypeScript", bytes: 43200, percent: 17.0 },
      { name: "CSS", bytes: 28500, percent: 11.2 },
      { name: "HTML", bytes: 13800, percent: 5.4 },
      { name: "Python", bytes: 10200, percent: 4.0 },
    ],
  };
}

async function loadGithubData() {
  try {
    const raw = await fs.readFile(DATA_PATH, "utf8");
    const parsed = JSON.parse(raw);
    if (parsed?.stats && parsed?.contributions?.weeks?.length) {
      return { ...parsed, isSample: false };
    }
  } catch {
    // Missing or unreadable data file -> fall back cleanly to sample data.
  }
  return generateSampleData();
}

// ---------------------------------------------------------------------------
// Photo -> 40x40 square matrix (7 accent shades, empty squares for plain bg)
// ---------------------------------------------------------------------------
async function processPhotoGrid(photoConfig) {
  const photoPath = path.resolve(ROOT, photoConfig.path);
  const gridSize = photoConfig.gridSize ?? 40;
  const threshold = photoConfig.backgroundThreshold ?? 0.9;

  const meta = await sharp(photoPath).metadata();
  const srcW = meta.width ?? 400;
  const srcH = meta.height ?? 400;

  let pipeline = sharp(photoPath).removeAlpha();

  const crop = photoConfig.crop ?? {};
  if (!crop.autoFaceFocus && typeof crop.size === "number" && crop.size > 0 && crop.size <= 1) {
    const sq = Math.max(1, Math.round(Math.min(srcW, srcH) * crop.size));
    const left = Math.min(srcW - sq, Math.max(0, Math.round((crop.x ?? 0) * srcW)));
    const top = Math.min(srcH - sq, Math.max(0, Math.round((crop.y ?? 0) * srcH)));
    pipeline = pipeline.extract({ left, top, width: sq, height: sq });
  }

  const { data, info } = await pipeline
    .resize(gridSize, gridSize, {
      fit: "cover",
      position: "attention",
      kernel: "nearest",
    })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const ch = info.channels;
  const pixelAt = (r, c) => {
    const i = (r * gridSize + c) * ch;
    return [data[i], data[i + 1], data[i + 2]];
  };

  // Estimate plain background RGB from the 4 corners (average of 2x2 corner blocks)
  const cornerSamples = [];
  for (const r of [0, 1, gridSize - 2, gridSize - 1]) {
    for (const c of [0, 1, gridSize - 2, gridSize - 1]) {
      cornerSamples.push(pixelAt(r, c));
    }
  }
  const bg = [0, 1, 2].map(
    (idx) => cornerSamples.reduce((sum, px) => sum + px[idx], 0) / cornerSamples.length
  );

  // Determine foreground mask by color distance from corner background
  const distThreshold = 26 + (1 - Math.min(1, Math.max(0, threshold))) * 90;
  const fgLum = [];
  const rawCells = [];

  for (let r = 0; r < gridSize; r++) {
    const row = [];
    for (let c = 0; c < gridSize; c++) {
      const [R, G, B] = pixelAt(r, c);
      const dist = Math.hypot(R - bg[0], G - bg[1], B - bg[2]);
      const lum = (0.2126 * R + 0.7152 * G + 0.0722 * B) / 255;
      if (dist < distThreshold) {
        row.push({ isBg: true, lum });
      } else {
        row.push({ isBg: false, lum });
        fgLum.push(lum);
      }
    }
    rawCells.push(row);
  }

  // Fallback if entire photo matched background
  if (fgLum.length < 16) {
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        rawCells[r][c].isBg = false;
        fgLum.push(rawCells[r][c].lum);
      }
    }
  }

  const sortedLum = [...fgLum].sort((a, b) => a - b);
  const pLow = sortedLum[Math.floor(sortedLum.length * 0.05)] ?? 0;
  const pHigh = sortedLum[Math.floor(sortedLum.length * 0.95)] ?? 1;
  const lumSpan = pHigh - pLow;

  // Map each foreground cell to a shade index 0..6 (or -1 for empty background).
  // For low-contrast/flat-color graphics like a GitHub identicon, add a subtle
  // structural shading wave so all 7 accent shades give the grid rich depth.
  const grid = [];
  for (let r = 0; r < gridSize; r++) {
    const row = [];
    for (let c = 0; c < gridSize; c++) {
      const cell = rawCells[r][c];
      if (cell.isBg) {
        row.push(-1);
        continue;
      }
      if (lumSpan < 0.08) {
        // Graphic/identicon mode: subtle diagonal shading across foreground squares
        const grad = (r * 0.65 + c * 0.35) / gridSize;
        const idx = Math.min(6, Math.max(2, Math.floor(2 + grad * 4.5)));
        row.push(idx);
      } else {
        const norm = Math.min(1, Math.max(0, (cell.lum - pLow) / lumSpan));
        // 0 = darkest tone, 6 = brightest tone
        row.push(Math.min(6, Math.max(0, Math.floor(norm * 6.999))));
      }
    }
    grid.push(row);
  }

  return grid;
}

// ---------------------------------------------------------------------------
// Shared SVG shell & header helpers
// ---------------------------------------------------------------------------
function wrapSvg({ width, height, title, desc, fontCss, styles, body, palette }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <desc>${esc(desc)}</desc>
  <style><![CDATA[
    ${fontCss}
    svg {
      font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
      shape-rendering: geometricPrecision;
    }
    text {
      font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    ${styles}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
      }
    }
  ]]></style>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="16" fill="${palette.card}" stroke="${palette.border}" stroke-width="1"/>
  ${body}
</svg>
`;
}

function renderCardHeader({ x, y, width, title, rightText, palette, isSample = false }) {
  const sqY = y - 9;
  const accentSquares = `
    <rect x="${x}" y="${sqY}" width="8" height="8" rx="2" fill="${palette.squares[3]}"/>
    <rect x="${x + 11}" y="${sqY}" width="8" height="8" rx="2" fill="${palette.squares[2]}"/>
    <rect x="${x + 22}" y="${sqY}" width="8" height="8" rx="2" fill="${palette.squares[1]}"/>
  `;
  const titleEl = `<text x="${x + 40}" y="${y}" font-size="13" font-weight="700" fill="${palette.text}" letter-spacing="0.06em">${esc(title.toUpperCase())}</text>`;

  let rightEl = "";
  if (isSample) {
    const label = "Sample data";
    const pillW = label.length * 7.2 + 22;
    const pillX = x + width - pillW;
    rightEl = `
      <rect x="${f(pillX)}" y="${y - 16}" width="${f(pillW)}" height="22" rx="6" fill="${palette.badgeBg}" stroke="${palette.border}" stroke-width="1"/>
      <rect x="${f(pillX + 8)}" y="${y - 8}" width="6" height="6" rx="1.5" fill="${palette.squares[3]}"/>
      <text x="${f(pillX + 19)}" y="${y - 1}" font-size="10.5" font-weight="400" fill="${palette.secondary}">${label}</text>
    `;
  } else if (rightText) {
    rightEl = `<text x="${x + width}" y="${y}" font-size="12" font-weight="400" fill="${palette.secondary}" text-anchor="end">${esc(rightText)}</text>`;
  }

  return `${accentSquares}${titleEl}${rightEl}`;
}

// ---------------------------------------------------------------------------
// Card 1: Header (1280 x 420)
// ---------------------------------------------------------------------------
async function renderHeaderCard(config, palette, mode, photoGrid) {
  const width = 1280;
  const height = 420;
  const cycle = config.animation?.cycleSeconds ?? 12;

  const displayName = config.displayName || config.username;
  const role = config.role || "";
  const location = config.location || "";
  const eyebrow = `@${config.username}`;
  const tagline = "build · ship · iterate";

  // Build 40x40 portrait square mosaic
  const gridN = photoGrid.length;
  const pCell = 7.4;
  const pPitch = 8.6;
  const pStartX = 44;
  const pStartY = (height - (gridN * pPitch - (pPitch - pCell))) / 2;

  const portraitRects = [];
  for (let r = 0; r < gridN; r++) {
    for (let c = 0; c < gridN; c++) {
      const shadeIdx = photoGrid[r][c];
      const rx = f(pStartX + c * pPitch);
      const ry = f(pStartY + r * pPitch);
      if (shadeIdx < 0) {
        portraitRects.push(
          `<rect x="${rx}" y="${ry}" width="${pCell}" height="${pCell}" rx="1.8" fill="${palette.squares[0]}" opacity="0.55"/>`
        );
      } else {
        // Flip shades between light and dark mode so it always reads naturally as a face.
        // In light mode: darker luminance (0) gets deepest red (index 6).
        // In dark mode: brighter luminance (6) gets brightest coral-red (index 6).
        const mappedIdx = mode === "light" ? 6 - shadeIdx : shadeIdx;
        const fill = palette.portraitShades[mappedIdx];
        // Group ripple delays into 20 diagonal bands for crisp, tiny CSS
        const band = Math.min(19, Math.floor(((r + c) / (2 * (gridN - 1))) * 20));
        portraitRects.push(
          `<rect class="pb b${band}" x="${rx}" y="${ry}" width="${pCell}" height="${pCell}" rx="1.8" fill="${fill}"/>`
        );
      }
    }
  }

  // Right side: 5x7 pixel font name on contribution square grid
  const nameUpper = displayName.toUpperCase();
  const glyphs = [...nameUpper].map((ch) => PIXEL_FONT_5X7[ch] ?? PIXEL_FONT_5X7[" "]);
  const padCols = 1;
  const textCols = glyphs.length * 5 + Math.max(0, glyphs.length - 1);
  const totalCols = textCols + padCols * 2;
  const totalRows = 11; // 2 top + 7 glyph + 2 bottom

  const areaX = 434;
  const areaW = 800;
  const gPitch = Math.min(13.2, areaW / totalCols);
  const gCell = gPitch * 0.8;
  const gGridW = totalCols * gPitch - (gPitch - gCell);
  const gGridH = totalRows * gPitch - (gPitch - gCell);
  const gStartX = areaX + (areaW - gGridW) / 2;
  const gStartY = 98;

  // Build bitmap mask for the name
  const isNameCell = Array.from({ length: totalRows }, () => Array(totalCols).fill(false));
  glyphs.forEach((glyph, gIdx) => {
    const colOffset = padCols + gIdx * 6;
    for (let gr = 0; gr < 7; gr++) {
      for (let gc = 0; gc < 5; gc++) {
        if (glyph[gr][gc] === "1") {
          isNameCell[gr + 2][colOffset + gc] = true;
        }
      }
    }
  });

  const rng = makeRng(133742);
  const nameRects = [];
  const bgBands = 16;

  // Quantize columns into 24 wave bands for left-to-right light-up + sheen sweep
  const sheenBands = 24;
  for (let r = 0; r < totalRows; r++) {
    for (let c = 0; c < totalCols; c++) {
      const rx = f(gStartX + c * gPitch);
      const ry = f(gStartY + r * gPitch);
      const colBand = Math.min(sheenBands - 1, Math.floor((c / Math.max(1, totalCols - 1)) * sheenBands));
      const bgLevel = Math.floor(rng() * 100);
      const noiseLevel = bgLevel < 38 ? 0 : bgLevel < 68 ? 1 : bgLevel < 90 ? 2 : 3;

      if (isNameCell[r][c]) {
        const litFill = r < 4 ? palette.squares[4] : palette.squares[3];
        const baseFill = palette.squares[noiseLevel];
        // Dual layer: random contribution cell underneath + lit name cell with left-to-right reveal + soft sheen
        nameRects.push(
          `<rect x="${rx}" y="${ry}" width="${f(gCell)}" height="${f(gCell)}" rx="2.4" fill="${baseFill}"/>` +
            `<rect class="nl n${colBand}" x="${rx}" y="${ry}" width="${f(gCell)}" height="${f(gCell)}" rx="2.4" fill="${litFill}"/>` +
            `<rect class="ns s${colBand}" x="${rx}" y="${ry}" width="${f(gCell)}" height="${f(gCell)}" rx="2.4" fill="#FFFFFF"/>`
        );
      } else {
        const dimBand = Math.min(bgBands - 1, Math.floor(((c + r) / (totalCols + totalRows)) * bgBands));
        nameRects.push(
          `<rect x="${rx}" y="${ry}" width="${f(gCell)}" height="${f(gCell)}" rx="2.4" fill="${palette.squares[0]}" opacity="0.6"/>` +
            `<rect class="nb d${dimBand}" x="${rx}" y="${ry}" width="${f(gCell)}" height="${f(gCell)}" rx="2.4" fill="${palette.squares[noiseLevel]}"/>`
        );
      }
    }
  }

  // Generate CSS keyframes for portrait diagonal bands, background noise clearing,
  // left-to-right name reveal, and travelling soft sheen sweep!
  const portraitDelayRules = Array.from({ length: 20 }, (_, i) => {
    const start = f(1 + i * 0.75);
    const peak = f(start + 3.2);
    const clearStart = f(88 + i * 0.25);
    const clearEnd = f(clearStart + 4.5);
    return `
    @keyframes pb${i} {
      0%, ${start}% { opacity: 0.08; }
      ${peak}%, ${clearStart}% { opacity: 1; }
      ${clearEnd}%, 100% { opacity: 0.08; }
    }
    .b${i} { animation: pb${i} ${cycle}s ease-in-out infinite; }`;
  }).join("");

  const bgRules = Array.from({ length: bgBands }, (_, i) => {
    const fadeStart = f(6 + i * 0.45);
    const fadeEnd = f(fadeStart + 6.5);
    const restore = f(92 + i * 0.25);
    return `
    @keyframes nb${i} {
      0%, ${fadeStart}% { opacity: 0.85; }
      ${fadeEnd}%, ${restore}% { opacity: 0.14; }
      100% { opacity: 0.85; }
    }
    .d${i} { animation: nb${i} ${cycle}s ease-in-out infinite; }`;
  }).join("");

  const nameRules = Array.from({ length: sheenBands }, (_, i) => {
    const onStart = f(7 + i * 0.52);
    const onEnd = f(onStart + 2.8);
    const offStart = f(88 + i * 0.18);
    const offEnd = f(offStart + 4.2);

    const sweepStart = f(34 + i * 0.75);
    const sweepPeak = f(sweepStart + 2.8);
    const sweepEnd = f(sweepPeak + 4.2);

    const sweep2Start = f(62 + i * 0.75);
    const sweep2Peak = f(sweep2Start + 2.8);
    const sweep2End = f(sweep2Peak + 4.2);

    return `
    @keyframes nl${i} {
      0%, ${onStart}% { opacity: 0; }
      ${onEnd}%, ${offStart}% { opacity: 1; }
      ${offEnd}%, 100% { opacity: 0; }
    }
    .n${i} { opacity: 1; animation: nl${i} ${cycle}s ease-out infinite; }
    @keyframes ns${i} {
      0%, ${sweepStart}% { opacity: 0; }
      ${sweepPeak}% { opacity: ${mode === "light" ? "0.42" : "0.52"}; }
      ${sweepEnd}%, ${sweep2Start}% { opacity: 0; }
      ${sweep2Peak}% { opacity: ${mode === "light" ? "0.28" : "0.36"}; }
      ${sweep2End}%, 100% { opacity: 0; }
    }
    .s${i} { opacity: 0; animation: ns${i} ${cycle}s ease-in-out infinite; }`;
  }).join("");

  const styles = `
    .pb { opacity: 1; }
    .nb { opacity: 0.14; }
    .nl { opacity: 1; }
    .ns { opacity: 0; }
    .meta-line {
      opacity: 1;
      animation: metaReveal ${cycle}s ease-out infinite;
    }
    @keyframes metaReveal {
      0%, 10% { opacity: 0; }
      18%, 88% { opacity: 1; }
      94%, 100% { opacity: 0; }
    }
    @keyframes pulseSq {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.45; }
    }
    .pulse { animation: pulseSq 2.4s ease-in-out infinite; }
    ${portraitDelayRules}
    ${bgRules}
    ${nameRules}
  `;

  // Divider between portrait and text area
  const dividerX = 408;
  const infoY = gStartY + gGridH + 46;

  // 5-swatch palette bar on bottom right
  const swatchX = areaX + areaW - 5 * 14 - 4;
  const swatches = palette.squares
    .map((col, idx) => `<rect x="${swatchX + idx * 14}" y="${infoY + 26}" width="10" height="10" rx="2.5" fill="${col}"/>`)
    .join("");

  // Simple map-pin line icon
  const pinIcon = `<g transform="translate(${areaX}, ${infoY + 21})" fill="none" stroke="${palette.squares[3]}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17s-5.5-4.7-5.5-8.5a5.5 5.5 0 1 1 11 0C14.5 12.3 9 17 9 17z"/><circle cx="9" cy="8.5" r="1.8"/></g>`;

  const body = `
    <g aria-label="Portrait mosaic">
      ${portraitRects.join("\n      ")}
    </g>
    <line x1="${dividerX}" y1="42" x2="${dividerX}" y2="${height - 42}" stroke="${palette.border}" stroke-width="1"/>
    <g>
      <rect class="pulse" x="${areaX}" y="58" width="10" height="10" rx="2.5" fill="${palette.squares[3]}"/>
      <text x="${areaX + 19}" y="68" font-size="14" font-weight="700" fill="${palette.secondary}">${esc(eyebrow)}</text>
      <text x="${areaX + areaW}" y="68" font-size="12" font-weight="400" fill="${palette.secondary}" text-anchor="end">${esc(tagline)}</text>
    </g>
    <g aria-label="${esc(displayName)}">
      ${nameRects.join("\n      ")}
    </g>
    <g class="meta-line">
      <text x="${areaX}" y="${infoY}" font-size="22" font-weight="700" fill="${palette.text}">${esc(role)}</text>
      ${pinIcon}
      <text x="${areaX + 24}" y="${infoY + 35}" font-size="15" font-weight="400" fill="${palette.secondary}">${esc(location)}</text>
      ${swatches}
    </g>
  `;

  const regChars = `${eyebrow}${tagline}${location}`;
  const boldChars = `${eyebrow}${role}`;
  const fontCss = await buildFontFaceCss(regChars, boldChars);

  return wrapSvg({
    width,
    height,
    title: `${displayName} — ${role}`,
    desc: `${displayName}'s GitHub profile header card with portrait mosaic and pixel name animation.`,
    fontCss,
    styles,
    body,
    palette,
  });
}

// ---------------------------------------------------------------------------
// Card 2: About (git log --graph panel, 1280 wide)
// ---------------------------------------------------------------------------
async function renderAboutCard(config, palette) {
  const width = 1280;
  const commits = config.about ?? [];
  const rowH = 54;
  const startY = 98;
  const height = startY + commits.length * rowH + 34;
  const cycle = 12.5;

  const lineX = 62;
  const topY = startY + 8;
  const botY = startY + (commits.length - 1) * rowH + 8;
  const lineLen = Math.max(1, botY - topY);

  const hashes = commits.map((c) => shortHash(c.message));
  const headLabel = "(HEAD -> main)";

  const rows = commits.map((c, idx) => {
    const cy = startY + idx * rowH;
    const isHead = idx === 0;
    const hash = hashes[idx];
    const nodeColor = isHead ? palette.squares[3] : palette.squares[Math.max(1, 3 - idx)];
    const msgX = isHead ? 286 : 166;
    const headPill = isHead
      ? `<rect x="164" y="${cy - 4}" width="110" height="22" rx="6" fill="${palette.badgeBg}" stroke="${palette.squares[2]}" stroke-width="1"/>
         <text x="219" y="${cy + 11}" font-size="11.5" font-weight="700" fill="${palette.squares[3]}" text-anchor="middle">${esc(headLabel)}</text>`
      : "";

    const halo = isHead
      ? `<rect class="head-halo" x="${lineX - 10}" y="${cy - 3}" width="20" height="20" rx="5" fill="none" stroke="${palette.squares[3]}" stroke-width="1.5"/>`
      : "";

    return `
      <g class="commit c${idx}">
        ${halo}
        <rect x="${lineX - 6}" y="${cy + 1}" width="12" height="12" rx="3" fill="${nodeColor}" stroke="${palette.card}" stroke-width="2"/>
        <text x="90" y="${cy + 12}" font-size="14" font-weight="700" fill="${palette.squares[isHead ? 3 : 2]}">${esc(hash)}</text>
        ${headPill}
        <text x="${msgX}" y="${cy + 12}" font-size="15.5" font-weight="${isHead ? "700" : "400"}" fill="${palette.text}">${esc(c.message)}</text>
        <text x="${width - 44}" y="${cy + 12}" font-size="13.5" font-weight="400" fill="${palette.secondary}" text-anchor="end">${esc(c.date)}</text>
      </g>
    `;
  });

  const commitRules = commits
    .map((_, idx) => {
      const start = f(3 + idx * 4.2);
      const peak = f(start + 3.5);
      const clear = f(88 + idx * 1.2);
      const end = f(Math.min(99, clear + 4));
      return `
      @keyframes cAnim${idx} {
        0%, ${start}% { opacity: 0; transform: translateX(-12px); }
        ${peak}%, ${clear}% { opacity: 1; transform: translateX(0); }
        ${end}%, 100% { opacity: 0; transform: translateX(-6px); }
      }
      .c${idx} { opacity: 1; animation: cAnim${idx} ${cycle}s ease-out infinite; }`;
    })
    .join("");

  const styles = `
    .branch-line {
      stroke-dasharray: ${lineLen};
      stroke-dashoffset: 0;
      animation: drawLine ${cycle}s ease-in-out infinite;
    }
    @keyframes drawLine {
      0%, 3% { stroke-dashoffset: ${lineLen}; opacity: 0.2; }
      20%, 88% { stroke-dashoffset: 0; opacity: 1; }
      95%, 100% { stroke-dashoffset: ${lineLen}; opacity: 0.2; }
    }
    @keyframes haloPulse {
      0%, 100% { opacity: 0.2; }
      50% { opacity: 0.85; }
    }
    .head-halo { opacity: 0.5; animation: haloPulse 2.2s ease-in-out infinite; }
    ${commitRules}
  `;

  const body = `
    ${renderCardHeader({
      x: 44,
      y: 44,
      width: width - 88,
      title: "git log --graph",
      rightText: `main · ${commits.length} entries`,
      palette,
    })}
    <line x1="44" y1="62" x2="${width - 44}" y2="62" stroke="${palette.border}" stroke-width="1"/>
    <line class="branch-line" x1="${lineX}" y1="${topY}" x2="${lineX}" y2="${botY}" stroke="${palette.squares[2]}" stroke-width="2.5" stroke-linecap="round"/>
    ${rows.join("\n    ")}
  `;

  const regChars =
    `main · ${commits.length} entries` +
    commits.map((c) => c.message + c.date).join("");
  const boldChars = `GIT LOG --GRAPH${headLabel}${hashes.join("")}${commits[0]?.message ?? ""}`;
  const fontCss = await buildFontFaceCss(regChars, boldChars);

  return wrapSvg({
    width,
    height,
    title: "About — git log",
    desc: "About timeline formatted as a git log --graph panel.",
    fontCss,
    styles,
    body,
    palette,
  });
}

// ---------------------------------------------------------------------------
// Card 3: Stack (8 square tiles per row, 1280 wide)
// ---------------------------------------------------------------------------
async function renderStackCard(config, palette) {
  const width = 1280;
  const items = (config.stack ?? []).slice(0, 16);
  const cols = 8;
  const rowsCount = Math.ceil(items.length / cols);
  const padX = 44;
  const gap = 16;
  const tileW = (width - padX * 2 - gap * (cols - 1)) / cols;
  const tileH = 122;
  const startY = 82;
  const height = startY + rowsCount * tileH + Math.max(0, rowsCount - 1) * gap + 40;
  const cycle = 11.5;

  const tiles = items.map((item, idx) => {
    const row = Math.floor(idx / cols);
    const col = idx % cols;
    const tx = padX + col * (tileW + gap);
    const ty = startY + row * (tileH + gap);
    const cx = tx + tileW / 2;
    const cy = ty + tileH / 2;
    const iconColor = idx % 3 === 0 ? palette.squares[3] : palette.text;

    return `
      <g transform="translate(${f(cx)}, ${f(cy)})">
        <g class="tile t${idx}">
          <rect x="${f(-tileW / 2)}" y="${f(-tileH / 2)}" width="${f(tileW)}" height="${tileH}" rx="12" fill="${palette.badgeBg}" stroke="${palette.border}" stroke-width="1"/>
          <rect x="${f(tileW / 2 - 14)}" y="${f(-tileH / 2 + 8)}" width="6" height="6" rx="1.5" fill="${palette.squares[1 + (idx % 3)]}"/>
          ${renderIconSvg(item.icon, -19, -34, 38, iconColor)}
          <text x="0" y="34" font-size="12.5" font-weight="700" fill="${palette.text}" text-anchor="middle">${esc(item.name)}</text>
        </g>
      </g>
    `;
  });

  const tileRules = items
    .map((_, idx) => {
      const start = f(1 + idx * 1.15);
      const mid = f(start + 2.2);
      const end = f(start + 4.4);
      const clearStart = f(87 + idx * 0.4);
      const clearEnd = f(Math.min(99.2, clearStart + 3.8));
      return `
      @keyframes flip${idx} {
        0%, ${start}% { transform: scaleX(0); opacity: 0; }
        ${mid}% { transform: scaleX(0.6); opacity: 0.7; }
        ${end}%, ${clearStart}% { transform: scaleX(1); opacity: 1; }
        ${clearEnd}%, 100% { transform: scaleX(0); opacity: 0; }
      }
      .t${idx} { transform: scaleX(1); opacity: 1; animation: flip${idx} ${cycle}s ease-in-out infinite; }`;
    })
    .join("");

  const styles = `${tileRules}`;

  const body = `
    ${renderCardHeader({
      x: padX,
      y: 44,
      width: width - padX * 2,
      title: "stack",
      rightText: `${items.length} tools`,
      palette,
    })}
    <line x1="${padX}" y1="62" x2="${width - padX}" y2="62" stroke="${palette.border}" stroke-width="1"/>
    ${tiles.join("\n    ")}
  `;

  const regChars = `${items.length} tools`;
  const boldChars = `STACK${items.map((i) => i.name).join("")}`;
  const fontCss = await buildFontFaceCss(regChars, boldChars);

  return wrapSvg({
    width,
    height,
    title: "Tech Stack",
    desc: `Grid of ${items.length} tools and technologies.`,
    fontCss,
    styles,
    body,
    palette,
  });
}

// ---------------------------------------------------------------------------
// Card 4: Stats (half width, 630 x 340, log-scale stacked block towers)
// ---------------------------------------------------------------------------
async function renderStatsCard(config, palette, data) {
  const width = 630;
  const height = 340;
  const cycle = 12;
  const stats = data.stats;

  const metrics = [
    { key: "commits", label: "Commits", value: stats.commits ?? 0 },
    { key: "prs", label: "PRs", value: stats.pullRequests ?? 0 },
    { key: "issues", label: "Issues", value: stats.issues ?? 0 },
    { key: "stars", label: "Stars", value: stats.stars ?? 0 },
    { key: "repos", label: "Repos", value: stats.repos ?? 0 },
  ];

  // Log scale so small numbers (1, 2, 5) remain clearly visible alongside hundreds
  const MAX_BLOCKS = 10;
  const maxLog = Math.log10(Math.max(50, ...metrics.map((m) => m.value)) + 1);
  const blockCounts = metrics.map((m) => {
    if (m.value <= 0) return 0;
    return Math.max(1, Math.min(MAX_BLOCKS, Math.round((Math.log10(m.value + 1) / maxLog) * MAX_BLOCKS)));
  });

  const padX = 40;
  const colW = (width - padX * 2) / metrics.length;
  const blockW = 54;
  const blockH = 14;
  const blockGap = 4;
  const baseLineY = 278;

  const towers = [];
  const blockAnimCss = [];

  metrics.forEach((m, colIdx) => {
    const cx = padX + colW * colIdx + colW / 2;
    const bx = cx - blockW / 2;
    const filled = blockCounts[colIdx];

    // Ghost outline slots for full height
    for (let slot = 0; slot < MAX_BLOCKS; slot++) {
      const sy = baseLineY - (slot + 1) * blockH - slot * blockGap;
      towers.push(
        `<rect x="${f(bx)}" y="${f(sy)}" width="${blockW}" height="${blockH}" rx="3.5" fill="${palette.squares[0]}" opacity="0.4"/>`
      );
    }

    // Filled blocks dropping in from above
    for (let b = 0; b < filled; b++) {
      const sy = baseLineY - (b + 1) * blockH - b * blockGap;
      const ratio = filled > 1 ? b / (filled - 1) : 1;
      const shadeIdx = Math.min(4, Math.max(1, Math.round(1 + ratio * 3)));
      const cls = `bk_${colIdx}_${b}`;
      const start = f(2 + colIdx * 2.2 + b * 0.9);
      const land = f(start + 3.8);
      const clear = f(88 + colIdx * 0.8 + b * 0.15);
      const end = f(Math.min(99.2, clear + 3.2));

      blockAnimCss.push(`
        @keyframes ${cls} {
          0%, ${start}% { opacity: 0; transform: translateY(-28px); }
          ${land}%, ${clear}% { opacity: 1; transform: translateY(0); }
          ${end}%, 100% { opacity: 0; transform: translateY(10px); }
        }
        .${cls} { opacity: 1; animation: ${cls} ${cycle}s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
      `);

      towers.push(
        `<rect class="${cls}" x="${f(bx)}" y="${f(sy)}" width="${blockW}" height="${blockH}" rx="3.5" fill="${palette.squares[shadeIdx]}"/>`
      );
    }

    // Numeric value sitting on top of the stack
    const numY = baseLineY - filled * (blockH + blockGap) - 10;
    const nCls = `nv_${colIdx}`;
    const nStart = f(5 + colIdx * 2.2 + filled * 0.9);
    const nLand = f(nStart + 3.2);
    const nClear = f(87 + colIdx * 0.8);
    const nEnd = f(Math.min(99.2, nClear + 3.5));

    blockAnimCss.push(`
      @keyframes ${nCls} {
        0%, ${nStart}% { opacity: 0; transform: translateY(-6px); }
        ${nLand}%, ${nClear}% { opacity: 1; transform: translateY(0); }
        ${nEnd}%, 100% { opacity: 0; }
      }
      .${nCls} { opacity: 1; animation: ${nCls} ${cycle}s ease-out infinite; }
    `);

    towers.push(
      `<g class="${nCls}">` +
        `<rect x="${f(cx - 26)}" y="${f(numY - 19)}" width="52" height="24" rx="5" fill="${palette.card}" opacity="0.92"/>` +
        `<text x="${f(cx)}" y="${f(numY)}" font-size="18" font-weight="700" fill="${palette.text}" text-anchor="middle">${esc(formatNumber(m.value))}</text>` +
        `</g>`
    );
    towers.push(
      `<text x="${f(cx)}" y="${baseLineY + 24}" font-size="12" font-weight="400" fill="${palette.secondary}" text-anchor="middle">${esc(m.label)}</text>`
    );
  });

  const footerNote = `log scale · ${formatNumber(stats.followers ?? 0)} followers`;
  const styles = blockAnimCss.join("");

  const body = `
    ${renderCardHeader({
      x: 34,
      y: 42,
      width: width - 68,
      title: "stats",
      rightText: data.isSample ? undefined : `${formatNumber(stats.followers ?? 0)} followers`,
      palette,
      isSample: data.isSample,
    })}
    <line x1="34" y1="58" x2="${width - 34}" y2="58" stroke="${palette.border}" stroke-width="1"/>
    ${towers.join("\n    ")}
    <line x1="34" y1="${baseLineY + 4}" x2="${width - 34}" y2="${baseLineY + 4}" stroke="${palette.border}" stroke-width="1"/>
    <text x="${width - 34}" y="${height - 14}" font-size="10.5" font-weight="400" fill="${palette.secondary}" text-anchor="end">${esc(footerNote)}</text>
  `;

  const regChars = `Sample data${metrics.map((m) => m.label).join("")}${footerNote}${formatNumber(stats.followers ?? 0)} followers`;
  const boldChars = `STATS${metrics.map((m) => formatNumber(m.value)).join("")}`;
  const fontCss = await buildFontFaceCss(regChars, boldChars);

  return wrapSvg({
    width,
    height,
    title: "GitHub Stats",
    desc: `Log-scale block towers for commits, PRs, issues, stars, and repos.`,
    fontCss,
    styles,
    body,
    palette,
  });
}

// ---------------------------------------------------------------------------
// Card 5: Languages (half width, 630 x 340, 10x10 waffle grid where 1 sq = 1%)
// ---------------------------------------------------------------------------
function allocateHundredSquares(languages, maxItems = 5) {
  if (!languages.length) {
    return [{ name: "Other", percent: 100, count: 100 }];
  }
  const top = languages.slice(0, maxItems).map((l) => ({ ...l }));
  const rest = languages.slice(maxItems);
  if (rest.length > 0) {
    const restPct = rest.reduce((s, l) => s + l.percent, 0);
    if (restPct >= 0.5) top.push({ name: "Other", percent: Number(restPct.toFixed(1)) });
  }

  const totalPct = top.reduce((s, l) => s + l.percent, 0) || 1;
  const exact = top.map((l) => (l.percent / totalPct) * 100);
  const floors = exact.map((v) => Math.floor(v));
  let remainder = 100 - floors.reduce((s, v) => s + v, 0);

  const order = exact
    .map((v, idx) => ({ idx, frac: v - floors[idx] }))
    .sort((a, b) => b.frac - a.frac);
  for (let i = 0; i < remainder; i++) {
    floors[order[i % order.length].idx] += 1;
  }

  return top
    .map((l, idx) => ({
      name: l.name,
      percent: Number(l.percent.toFixed(1)),
      count: floors[idx],
    }))
    .filter((l) => l.count > 0);
}

async function renderLanguagesCard(config, palette, data) {
  const width = 630;
  const height = 340;
  const cycle = 12.5;

  const langSeries = allocateHundredSquares(data.languages ?? [], 5);

  // Distinct cohesive reds/warm tones derived from theme mode
  const langPalette =
    palette.card === "#FBF3EC"
      ? ["#9A0B10", "#E1141A", "#F06E66", "#F6A8A0", "#C89B96", "#E2CFC9"]
      : ["#FF5A5E", "#E1141A", "#B5181F", "#871419", "#C29B96", "#5E3F41"];

  const items = langSeries.map((l, idx) => ({
    ...l,
    fill: langPalette[idx % langPalette.length],
  }));

  // Build 100 cells array
  const cells = [];
  for (const item of items) {
    for (let i = 0; i < item.count; i++) {
      cells.push(item.fill);
    }
  }
  while (cells.length < 100) cells.push(palette.squares[0]);

  const gCell = 19.5;
  const gPitch = 23.5;
  const gx = 36;
  const gy = 80;

  const squareEls = [];
  const animCss = [];

  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = f(gx + c * gPitch);
    const y = f(gy + r * gPitch);
    // Group into 25 smooth bands so animation CSS stays super compact
    const band = Math.floor(i / 4);
    squareEls.push(
      `<rect x="${x}" y="${y}" width="${gCell}" height="${gCell}" rx="4" fill="${palette.squares[0]}" opacity="0.45"/>` +
        `<rect class="lq l${band}" x="${x}" y="${y}" width="${gCell}" height="${gCell}" rx="4" fill="${cells[i]}"/>`
    );
  }

  for (let b = 0; b < 25; b++) {
    const start = f(2 + b * 0.95);
    const peak = f(start + 2.2);
    const clear = f(87 + b * 0.25);
    const end = f(Math.min(99.2, clear + 3.5));
    animCss.push(`
      @keyframes lq${b} {
        0%, ${start}% { opacity: 0; }
        ${peak}%, ${clear}% { opacity: 1; }
        ${end}%, 100% { opacity: 0; }
      }
      .l${b} { opacity: 1; animation: lq${b} ${cycle}s ease-out infinite; }
    `);
  }

  const legendX = 304;
  const legendStartY = 98;
  const legendRowH = 38;
  const legendRows = items.map((item, idx) => {
    const ly = legendStartY + idx * legendRowH;
    const pctText = `${item.percent.toFixed(1)}%`;
    return `
      <g class="lg lg${idx}">
        <rect x="${legendX}" y="${ly - 11}" width="14" height="14" rx="3.5" fill="${item.fill}"/>
        <text x="${legendX + 24}" y="${ly + 1}" font-size="14" font-weight="700" fill="${palette.text}">${esc(item.name)}</text>
        <text x="${width - 36}" y="${ly + 1}" font-size="13.5" font-weight="400" fill="${palette.secondary}" text-anchor="end">${esc(pctText)}</text>
        <line x1="${legendX}" y1="${ly + 13}" x2="${width - 36}" y2="${ly + 13}" stroke="${palette.border}" stroke-width="0.8"/>
      </g>
    `;
  });

  items.forEach((_, idx) => {
    const start = f(4 + idx * 3);
    const peak = f(start + 3.5);
    const clear = f(88 + idx * 0.8);
    const end = f(Math.min(99.2, clear + 3.5));
    animCss.push(`
      @keyframes lg${idx} {
        0%, ${start}% { opacity: 0; }
        ${peak}%, ${clear}% { opacity: 1; }
        ${end}%, 100% { opacity: 0; }
      }
      .lg${idx} { opacity: 1; animation: lg${idx} ${cycle}s ease-out infinite; }
    `);
  });

  const body = `
    ${renderCardHeader({
      x: 34,
      y: 42,
      width: width - 68,
      title: "languages",
      rightText: data.isSample ? undefined : "1 sq = 1%",
      palette,
      isSample: data.isSample,
    })}
    <line x1="34" y1="58" x2="${width - 34}" y2="58" stroke="${palette.border}" stroke-width="1"/>
    ${squareEls.join("\n    ")}
    ${legendRows.join("\n    ")}
    <text x="${width - 36}" y="${height - 14}" font-size="10.5" font-weight="400" fill="${palette.secondary}" text-anchor="end">10x10 grid · each square = 1%</text>
  `;

  const regChars = `Sample data1 sq = 1%10x10 grid · each square = 1%${items.map((i) => `${i.percent.toFixed(1)}%`).join("")}`;
  const boldChars = `LANGUAGES${items.map((i) => i.name).join("")}`;
  const fontCss = await buildFontFaceCss(regChars, boldChars);

  return wrapSvg({
    width,
    height,
    title: "Languages Breakdown",
    desc: "10x10 waffle grid showing language share where each square equals 1%.",
    fontCss,
    styles: animCss.join(""),
    body,
    palette,
  });
}

// ---------------------------------------------------------------------------
// Card 6: Streak (full year contribution graph + longest streak spotlight, 1280 x 304)
// ---------------------------------------------------------------------------
async function renderStreakCard(config, palette, data) {
  const width = 1280;
  const height = 304;
  const cycle = 13.5;

  const weeks = data.contributions?.weeks ?? [];
  const total = data.contributions?.total ?? 0;
  const currentStreak = data.contributions?.streaks?.current ?? { length: 0, start: null, end: null };
  const longestStreak = data.contributions?.streaks?.longest ?? { length: 0, start: null, end: null };

  // Keep up to 53 most recent weeks
  const visibleWeeks = weeks.slice(-53);
  const gCell = 13;
  const gPitch = 16;
  const gx = 44;
  const gy = 108;

  // Month labels above week columns
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthLabels = [];
  let lastMonth = -1;
  let lastLabelCol = -4;
  visibleWeeks.forEach((week, wIdx) => {
    const firstDate = week[0]?.date;
    if (!firstDate) return;
    const m = Number(firstDate.split("-")[1]) - 1;
    if (m !== lastMonth && wIdx < visibleWeeks.length - 1 && wIdx - lastLabelCol >= 3) {
      monthLabels.push(
        `<text x="${f(gx + wIdx * gPitch)}" y="${gy - 10}" font-size="11" font-weight="400" fill="${palette.secondary}">${months[m]}</text>`
      );
      lastMonth = m;
      lastLabelCol = wIdx;
    } else if (m !== lastMonth) {
      lastMonth = m;
    }
  });

  // Order longest-streak dates chronologically so they light up one day at a time
  const longestDays = [];
  visibleWeeks.forEach((week, wIdx) => {
    week.forEach((day, dIdx) => {
      if (
        longestStreak.start &&
        longestStreak.end &&
        day.date >= longestStreak.start &&
        day.date <= longestStreak.end
      ) {
        longestDays.push({ date: day.date, wIdx, dIdx });
      }
    });
  });
  longestDays.sort((a, b) => a.date.localeCompare(b.date));
  const longestIndexMap = new Map(longestDays.map((d, i) => [d.date, i]));

  const calRects = [];
  const calAnimCss = [];
  const weekBands = Math.min(26, Math.ceil(visibleWeeks.length / 2));

  visibleWeeks.forEach((week, wIdx) => {
    const wBand = Math.min(weekBands - 1, Math.floor(wIdx / 2));
    week.forEach((day, dIdx) => {
      const rx = f(gx + wIdx * gPitch);
      const ry = f(gy + dIdx * gPitch);
      const level = Math.min(4, Math.max(0, day.level ?? 0));
      calRects.push(
        `<rect class="cw w${wBand}" x="${rx}" y="${ry}" width="${gCell}" height="${gCell}" rx="3" fill="${palette.squares[level]}"/>`
      );

      if (longestIndexMap.has(day.date)) {
        const sIdx = longestIndexMap.get(day.date);
        const totalLongest = Math.max(1, longestDays.length);
        const sStart = f(22 + (sIdx / totalLongest) * 18);
        const sPeak = f(sStart + 2.4);
        const sClear = f(89 + (sIdx / totalLongest) * 2.5);
        const sEnd = f(Math.min(99.2, sClear + 3));
        const cls = `sk${sIdx}`;
        calAnimCss.push(`
          @keyframes ${cls} {
            0%, ${sStart}% { opacity: 0; }
            ${sPeak}%, ${sClear}% { opacity: 1; }
            ${sEnd}%, 100% { opacity: 0; }
          }
          .${cls} { opacity: 1; animation: ${cls} ${cycle}s ease-out infinite; }
        `);
        calRects.push(
          `<rect class="${cls}" x="${f(rx - 0.5)}" y="${f(ry - 0.5)}" width="${gCell + 1}" height="${gCell + 1}" rx="3.2" fill="none" stroke="${palette.streakHighlight}" stroke-width="1.8"/>`
        );
      }
    });
  });

  for (let b = 0; b < weekBands; b++) {
    const start = f(1 + b * 0.68);
    const peak = f(start + 2.8);
    const clear = f(88 + b * 0.22);
    const end = f(Math.min(99.2, clear + 3.5));
    calAnimCss.push(`
      @keyframes cw${b} {
        0%, ${start}% { opacity: 0; }
        ${peak}%, ${clear}% { opacity: 1; }
        ${end}%, 100% { opacity: 0; }
      }
      .cw.w${b} { opacity: 1; animation: cw${b} ${cycle}s ease-out infinite; }
    `);
  }

  // Less -> More legend under calendar
  const legY = gy + 7 * gPitch + 22;
  const legendSwatches = palette.squares
    .map((c, idx) => `<rect x="${gx + 40 + idx * 17}" y="${legY - 10}" width="12" height="12" rx="2.5" fill="${c}"/>`)
    .join("");
  const streakLegend = `
    <rect x="${gx + 190}" y="${legY - 10}" width="12" height="12" rx="2.5" fill="${palette.squares[3]}" stroke="${palette.streakHighlight}" stroke-width="1.6"/>
    <text x="${gx + 210}" y="${legY}" font-size="11" font-weight="400" fill="${palette.secondary}">Longest streak highlight</text>
  `;

  // Right stats column
  const divX = gx + visibleWeeks.length * gPitch + 28;
  const statX = divX + 30;
  const statBlocks = [
    {
      label: "TOTAL CONTRIBUTIONS",
      value: formatNumber(total),
      sub: "last 365 days",
      y: 108,
    },
    {
      label: "CURRENT STREAK",
      value: `${currentStreak.length}d`,
      sub: formatDateRange(currentStreak.start, currentStreak.end),
      y: 180,
    },
    {
      label: "LONGEST STREAK",
      value: `${longestStreak.length}d`,
      sub: formatDateRange(longestStreak.start, longestStreak.end),
      y: 252,
      highlight: true,
    },
  ];

  const statsHtml = statBlocks
    .map((st, idx) => {
      const s = f(8 + idx * 4);
      const e = f(s + 4);
      calAnimCss.push(`
        @keyframes sb${idx} {
          0%, ${s}% { opacity: 0; transform: translateX(8px); }
          ${e}%, 89% { opacity: 1; transform: translateX(0); }
          96%, 100% { opacity: 0; }
        }
        .sb${idx} { opacity: 1; animation: sb${idx} ${cycle}s ease-out infinite; }
      `);
      return `
        <g class="sb${idx}">
          <text x="${statX}" y="${st.y}" font-size="10.5" font-weight="700" fill="${st.highlight ? palette.squares[3] : palette.secondary}" letter-spacing="0.06em">${st.label}</text>
          <text x="${statX}" y="${st.y + 28}" font-size="26" font-weight="700" fill="${palette.text}">${esc(st.value)}</text>
          <text x="${statX + 100}" y="${st.y + 26}" font-size="11.5" font-weight="400" fill="${palette.secondary}">${esc(st.sub)}</text>
          ${idx < 2 ? `<line x1="${statX}" y1="${st.y + 42}" x2="${width - 44}" y2="${st.y + 42}" stroke="${palette.border}" stroke-width="0.9"/>` : ""}
        </g>
      `;
    })
    .join("");

  const body = `
    ${renderCardHeader({
      x: 44,
      y: 44,
      width: width - 88,
      title: "contributions & streak",
      rightText: data.isSample ? undefined : `${formatNumber(total)} contributions`,
      palette,
      isSample: data.isSample,
    })}
    <line x1="44" y1="62" x2="${width - 44}" y2="62" stroke="${palette.border}" stroke-width="1"/>
    ${monthLabels.join("\n    ")}
    ${calRects.join("\n    ")}
    <text x="${gx}" y="${legY}" font-size="11" font-weight="400" fill="${palette.secondary}">Less</text>
    ${legendSwatches}
    <text x="${gx + 132}" y="${legY}" font-size="11" font-weight="400" fill="${palette.secondary}">More</text>
    ${streakLegend}
    <line x1="${divX}" y1="78" x2="${divX}" y2="${height - 26}" stroke="${palette.border}" stroke-width="1"/>
    ${statsHtml}
  `;

  const regChars =
    `Sample data${months.join("")}LessMoreLongest streak highlightlast 365 days` +
    statBlocks.map((s) => s.sub).join("") +
    `${formatNumber(total)} contributions`;
  const boldChars = `CONTRIBUTIONS & STREAK${statBlocks.map((s) => s.label + s.value).join("")}`;
  const fontCss = await buildFontFaceCss(regChars, boldChars);

  return wrapSvg({
    width,
    height,
    title: "Contributions and Streak",
    desc: "Full-year contribution calendar with longest streak highlight, total contributions, current streak, and longest streak.",
    fontCss,
    styles: calAnimCss.join(""),
    body,
    palette,
  });
}

// ---------------------------------------------------------------------------
// Card 7a: Projects Heading Card (1280 x 80)
// ---------------------------------------------------------------------------
async function renderProjectsHeaderCard(config, palette) {
  const width = 1280;
  const height = 80;
  const cycle = 11;
  const count = (config.projects ?? []).length;

  const miniBar = Array.from({ length: 8 }, (_, idx) => {
    const shade = idx % 5;
    return `<rect class="mh m${idx}" x="${width - 44 - (8 - idx) * 14}" y="34" width="10" height="10" rx="2.5" fill="${palette.squares[shade]}"/>`;
  }).join("");

  const styles = Array.from({ length: 8 }, (_, idx) => {
    const s = f(2 + idx * 1.4);
    const e = f(s + 3);
    const c = f(88 + idx * 0.6);
    const end = f(Math.min(99, c + 4));
    return `
      @keyframes m${idx} {
        0%, ${s}% { opacity: 0.15; }
        ${e}%, ${c}% { opacity: 1; }
        ${end}%, 100% { opacity: 0.15; }
      }
      .m${idx} { opacity: 1; animation: m${idx} ${cycle}s ease-in-out infinite; }
    `;
  }).join("");

  const body = `
    <rect x="44" y="32" width="14" height="14" rx="3.5" fill="${palette.squares[3]}"/>
    <rect x="62" y="32" width="14" height="14" rx="3.5" fill="${palette.squares[2]}"/>
    <rect x="80" y="32" width="14" height="14" rx="3.5" fill="${palette.squares[1]}"/>
    <text x="108" y="45" font-size="16" font-weight="700" fill="${palette.text}" letter-spacing="0.06em">PROJECTS</text>
    <text x="218" y="44" font-size="13" font-weight="400" fill="${palette.secondary}">selected work · ${count} cards</text>
    ${miniBar}
  `;

  const fontCss = await buildFontFaceCss(`selected work · ${count} cards`, "PROJECTS");

  return wrapSvg({
    width,
    height,
    title: "Projects",
    desc: "Projects section heading card.",
    fontCss,
    styles,
    body,
    palette,
  });
}

// ---------------------------------------------------------------------------
// Card 7b: Individual Project Card (half width, 630 x 216)
// ---------------------------------------------------------------------------
async function renderProjectCard(project, index, config, palette) {
  const width = 630;
  const height = 216;
  const cycle = 11 + (index % 4) * 0.55;

  const langColor =
    config.languageColors?.[project.language] ??
    palette.squares[3];

  const descLines = wrapText(project.description, 52, 2);
  const tags = (project.tags ?? []).slice(0, 3);

  // Subtle left vertical square accent bar (6 squares popping in)
  const accentBar = Array.from({ length: 6 }, (_, i) => {
    const shade = i === 0 || i === 5 ? 1 : i === 2 || i === 3 ? 3 : 2;
    return `<rect class="pa a${i}" x="24" y="${46 + i * 22}" width="7" height="14" rx="2" fill="${palette.squares[shade]}"/>`;
  }).join("");

  // Tag pills aligned on bottom right
  let tagX = width - 34;
  const tagEls = [...tags].reverse().map((tag) => {
    const tw = tag.length * 7.2 + 20;
    tagX -= tw;
    const el = `
      <rect x="${f(tagX)}" y="${height - 50}" width="${f(tw)}" height="24" rx="6" fill="${palette.badgeBg}" stroke="${palette.border}" stroke-width="1"/>
      <text x="${f(tagX + tw / 2)}" y="${height - 34}" font-size="11" font-weight="400" fill="${palette.secondary}" text-anchor="middle">${esc(tag)}</text>
    `;
    tagX -= 8;
    return el;
  });

  // Clean repo icon + top-right arrow icon
  const repoIcon = `<g transform="translate(50, 34)" fill="none" stroke="${palette.squares[3]}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3.5h11a2 2 0 0 1 2 2v14l-3.2-2.2H5a2 2 0 0 1-2-2v-9.8a2 2 0 0 1 2-2z"/><line x1="7" y1="8.5" x2="14" y2="8.5"/><line x1="7" y1="12" x2="11.5" y2="12"/></g>`;
  const arrowIcon = `<g class="arrow" transform="translate(${width - 54}, 32)" fill="none" stroke="${palette.secondary}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M8.5 7H17v8.5"/></g>`;

  const styles = `
    .p-content { opacity: 1; animation: pShow ${cycle}s ease-out infinite; }
    @keyframes pShow {
      0%, ${f(2 + index * 1.5)}% { opacity: 0; transform: translateY(6px); }
      ${f(12 + index * 1.5)}%, 88% { opacity: 1; transform: translateY(0); }
      95%, 100% { opacity: 0; }
    }
    ${Array.from({ length: 6 }, (_, i) => {
      const s = f(2 + i * 2);
      const e = f(s + 3.5);
      const c = f(88 + i * 0.8);
      return `
        @keyframes pa${i} {
          0%, ${s}% { opacity: 0.12; transform: scaleY(0.4); }
          ${e}%, ${c}% { opacity: 1; transform: scaleY(1); }
          96%, 100% { opacity: 0.12; }
        }
        .a${i} { opacity: 1; transform-origin: 27px ${53 + i * 22}px; animation: pa${i} ${cycle}s ease-out infinite; }
      `;
    }).join("")}
  `;

  const body = `
    ${accentBar}
    <g class="p-content">
      ${repoIcon}
      <text x="82" y="52" font-size="20" font-weight="700" fill="${palette.text}">${esc(project.name)}</text>
      ${arrowIcon}
      <line x1="50" y1="68" x2="${width - 34}" y2="68" stroke="${palette.border}" stroke-width="1"/>
      ${descLines
        .map(
          (line, lIdx) =>
            `<text x="50" y="${102 + lIdx * 24}" font-size="14" font-weight="400" fill="${palette.secondary}">${esc(line)}</text>`
        )
        .join("\n      ")}
      <rect x="50" y="${height - 44}" width="11" height="11" rx="3" fill="${langColor}"/>
      <text x="68" y="${height - 34}" font-size="12.5" font-weight="700" fill="${palette.text}">${esc(project.language)}</text>
      ${tagEls.join("\n      ")}
    </g>
  `;

  const regChars = descLines.join("") + tags.join("");
  const boldChars = project.name + project.language;
  const fontCss = await buildFontFaceCss(regChars, boldChars);

  return wrapSvg({
    width,
    height,
    title: `${project.name} — ${project.language}`,
    desc: project.description,
    fontCss,
    styles,
    body,
    palette,
  });
}

// ---------------------------------------------------------------------------
// Card 8: Link Button Card (300 x 88, rendered 4 across at 23% each)
// ---------------------------------------------------------------------------
async function renderLinkCard(link, index, palette) {
  const width = 300;
  const height = 88;
  const cycle = 10.5 + index * 0.45;

  const corners = [0, 1, 2, 3].map((s) => {
    const shade = s === 3 ? 3 : s === 2 ? 2 : 1;
    return `<rect class="lk l${s}" x="${width - 28 - (3 - s) * 10}" y="14" width="7" height="7" rx="2" fill="${palette.squares[shade]}"/>`;
  });

  const styles = `
    .lb { opacity: 1; animation: lbShow ${cycle}s ease-out infinite; }
    @keyframes lbShow {
      0%, ${f(2 + index * 1.6)}% { opacity: 0; transform: translateY(4px); }
      ${f(12 + index * 1.6)}%, 88% { opacity: 1; transform: translateY(0); }
      95%, 100% { opacity: 0; }
    }
    ${[0, 1, 2, 3]
      .map(
        (s) => `
      @keyframes lk${s} {
        0%, ${f(2 + s * 2.5)}% { opacity: 0.15; }
        ${f(8 + s * 2.5)}%, 88% { opacity: 1; }
        95%, 100% { opacity: 0.15; }
      }
      .l${s} { opacity: 1; animation: lk${s} ${cycle}s ease-in-out infinite; }`
      )
      .join("")}
  `;

  const body = `
    ${corners.join("\n    ")}
    <g class="lb">
      <rect x="20" y="20" width="48" height="48" rx="12" fill="${palette.badgeBg}" stroke="${palette.border}" stroke-width="1"/>
      ${renderIconSvg(link.icon, 32, 32, 24, palette.squares[3])}
      <text x="84" y="51" font-size="18" font-weight="700" fill="${palette.text}">${esc(link.label)}</text>
      <g transform="translate(${width - 38}, 42)" fill="none" stroke="${palette.secondary}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13 13 5"/><path d="M7 5h6v6"/></g>
    </g>
  `;

  const fontCss = await buildFontFaceCss("", link.label);

  return wrapSvg({
    width,
    height,
    title: link.label,
    desc: `Link button for ${link.label}.`,
    fontCss,
    styles,
    body,
    palette,
  });
}

// ---------------------------------------------------------------------------
// Card 9: Footer (1280 x 96) — "git push origin main" + bar + "Everything up-to-date"
// ---------------------------------------------------------------------------
async function renderFooterCard(config, palette) {
  const width = 1280;
  const height = 96;
  const cycle = 11;

  const cmd = "git push origin main";
  const doneMsg = "Everything up-to-date";
  const barCount = 24;
  const barStartX = 338;
  const barCell = 19;
  const barPitch = 25;

  const barEls = [];
  const animCss = [];

  for (let i = 0; i < barCount; i++) {
    const x = barStartX + i * barPitch;
    const shade = i < 6 ? 1 : i < 14 ? 2 : i < 20 ? 3 : 4;
    barEls.push(
      `<rect x="${x}" y="38" width="${barCell}" height="20" rx="4" fill="${palette.squares[0]}" opacity="0.5"/>` +
        `<rect class="fp p${i}" x="${x}" y="38" width="${barCell}" height="20" rx="4" fill="${palette.squares[shade]}"/>`
    );
    const s = f(6 + i * 1.15);
    const e = f(s + 2.4);
    const c = f(88 + i * 0.2);
    const end = f(Math.min(99.2, c + 3.2));
    animCss.push(`
      @keyframes fp${i} {
        0%, ${s}% { opacity: 0; }
        ${e}%, ${c}% { opacity: 1; }
        ${end}%, 100% { opacity: 0; }
      }
      .p${i} { opacity: 1; animation: fp${i} ${cycle}s ease-out infinite; }
    `);
  }

  animCss.push(`
    @keyframes donePop {
      0%, 34% { opacity: 0; transform: translateX(8px); }
      40%, 88% { opacity: 1; transform: translateX(0); }
      95%, 100% { opacity: 0; }
    }
    .done-msg { opacity: 1; animation: donePop ${cycle}s ease-out infinite; }
    @keyframes cursorBlink {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0; }
    }
    .cursor { animation: cursorBlink 1.1s steps(1, end) infinite; }
  `);

  const checkIcon = `<g transform="translate(966, 36)" fill="none" stroke="${palette.squares[3]}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.5 9 16.5 20 5.5"/></g>`;

  const body = `
    <rect x="44" y="38" width="12" height="20" rx="2.5" fill="${palette.squares[3]}" opacity="0.9"/>
    <text x="68" y="53" font-size="16" font-weight="700" fill="${palette.text}">${esc(cmd)}</text>
    <rect class="cursor" x="272" y="39" width="9" height="18" rx="1.5" fill="${palette.squares[3]}"/>
    ${barEls.join("\n    ")}
    <g class="done-msg">
      ${checkIcon}
      <text x="998" y="53" font-size="15.5" font-weight="700" fill="${palette.secondary}">${esc(doneMsg)}</text>
    </g>
  `;

  const fontCss = await buildFontFaceCss("", cmd + doneMsg);

  return wrapSvg({
    width,
    height,
    title: "git push origin main",
    desc: "Animated git push progress footer ending with Everything up-to-date.",
    fontCss,
    styles: animCss.join(""),
    body,
    palette,
  });
}

// ---------------------------------------------------------------------------
// README.md generator (<picture> prefers-color-scheme + required widths)
// ---------------------------------------------------------------------------
function pictureTag(name, alt, width) {
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./profile/cards/${name}-light.svg" />
  <img alt="${esc(alt)}" src="./profile/cards/${name}-light.svg" width="${width}" />
</picture>`;
}

function linkedPictureTag(url, name, alt, width) {
  return `<a href="${esc(url)}">${pictureTag(name, alt, width)}</a>`;
}

function buildReadme(config) {
  const projects = (config.projects ?? []).slice(0, 4);
  const links = (config.links ?? []).slice(0, 4);

  const projectRows = [];
  for (let i = 0; i < projects.length; i += 2) {
    const pair = projects.slice(i, i + 2).map((p, off) => {
      const idx = i + off + 1;
      return linkedPictureTag(p.url, `project-${idx}`, `${p.name}: ${p.description}`, "49%");
    });
    projectRows.push(`<p align="center">\n${pair.join("\n&nbsp;\n")}\n</p>`);
  }

  const linkRow = links
    .map((l, idx) => linkedPictureTag(l.url, `link-${idx + 1}`, l.label, "23%"))
    .join("\n&nbsp;\n");

  return `<p align="center">
${pictureTag("header", `${config.displayName} — ${config.role}, ${config.location}`, "100%")}
</p>

<p align="center">
${pictureTag("about", `${config.displayName}'s timeline formatted as git log --graph`, "100%")}
</p>

<p align="center">
${pictureTag("stack", `${config.displayName}'s tech stack`, "100%")}
</p>

<p align="center">
${pictureTag("stats", `${config.username} GitHub statistics`, "49%")}
&nbsp;
${pictureTag("languages", `${config.username} programming language breakdown`, "49%")}
</p>

<p align="center">
${pictureTag("streak", `${config.username} yearly contribution calendar and streak`, "100%")}
</p>

<p align="center">
${pictureTag("projects-header", "Projects section header", "100%")}
</p>

${projectRows.join("\n\n")}

<p align="center">
${linkRow}
</p>

<p align="center">
${pictureTag("footer", "git push origin main — Everything up-to-date", "100%")}
</p>
`;
}

// ---------------------------------------------------------------------------
// Main build entry point
// ---------------------------------------------------------------------------
async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, "utf8"));
  const data = await loadGithubData();
  const photoGrid = await processPhotoGrid(config.photo);

  await fs.mkdir(CARDS_DIR, { recursive: true });

  const written = [];
  for (const mode of ["light", "dark"]) {
    const palette = config.theme[mode];
    const cards = [
      ["header", await renderHeaderCard(config, palette, mode, photoGrid)],
      ["about", await renderAboutCard(config, palette)],
      ["stack", await renderStackCard(config, palette)],
      ["stats", await renderStatsCard(config, palette, data)],
      ["languages", await renderLanguagesCard(config, palette, data)],
      ["streak", await renderStreakCard(config, palette, data)],
      ["projects-header", await renderProjectsHeaderCard(config, palette)],
    ];

    const projects = (config.projects ?? []).slice(0, 4);
    for (let i = 0; i < projects.length; i++) {
      cards.push([`project-${i + 1}`, await renderProjectCard(projects[i], i, config, palette)]);
    }

    const links = (config.links ?? []).slice(0, 4);
    for (let i = 0; i < links.length; i++) {
      cards.push([`link-${i + 1}`, await renderLinkCard(links[i], i, palette)]);
    }

    cards.push(["footer", await renderFooterCard(config, palette)]);

    for (const [name, svg] of cards) {
      const fileName = `${name}-${mode}.svg`;
      const outPath = path.join(CARDS_DIR, fileName);
      await fs.writeFile(outPath, svg, "utf8");
      written.push({ fileName, bytes: Buffer.byteLength(svg, "utf8") });
    }
  }

  const readme = buildReadme(config);
  await fs.writeFile(README_PATH, readme, "utf8");

  const totalKb = (written.reduce((s, w) => s + w.bytes, 0) / 1024).toFixed(1);
  console.log(
    `Rendered ${written.length} SVG cards (${totalKb} KB total) using ${data.isSample ? "SAMPLE" : "LIVE"} data -> profile/cards/ & README.md`
  );
}

main().catch((err) => {
  console.error("Render failed:", err);
  process.exit(1);
});
