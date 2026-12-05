// Draw the Cutest Puppy — a program that draws ONE cute puppy image
// entirely with code and writes it to /output/entry.png.
//
// No dependencies: a tiny software rasterizer (2x supersampling for smooth
// edges) plus a minimal PNG encoder built on node:zlib. No network, no
// files read, no files written except the single output image.
//
// The puppy: a big-headed caramel pup with huge round eyes, long floppy
// ears, a cream muzzle, a pink tongue peeking out, blush cheeks and a
// little bow — drawn to make the viewer say "aww" at first glance.

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const OUT = process.env.OUTPUT_PATH ?? "/output/entry.png";
const W = 1024; // final image size (the gate allows at most 1024x1024)
const S = 2; // supersampling factor: draw at 2048, downsample to 1024
const DW = W * S;
const DH = W * S;

// ---------------------------------------------------------------------------
// Pixel buffer + drawing primitives (all coordinates in final 1024 space,
// scaled by S internally).
// ---------------------------------------------------------------------------

type RGB = [number, number, number];

const buf = new Uint8Array(DW * DH * 4);

function setPx(x: number, y: number, c: RGB, a: number): void {
  if (x < 0 || y < 0 || x >= DW || y >= DH || a <= 0) return;
  const i = (y * DW + x) * 4;
  const ia = 1 - a;
  buf[i] = Math.round(buf[i] * ia + c[0] * a);
  buf[i + 1] = Math.round(buf[i + 1] * ia + c[1] * a);
  buf[i + 2] = Math.round(buf[i + 2] * ia + c[2] * a);
  buf[i + 3] = 255;
}

// Fill an axis-aligned ellipse centred at (cx, cy) with radii (rx, ry).
function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB, a = 1): void {
  const x0 = Math.max(0, Math.floor((cx - rx) * S));
  const x1 = Math.min(DW - 1, Math.ceil((cx + rx) * S));
  const y0 = Math.max(0, Math.floor((cy - ry) * S));
  const y1 = Math.min(DH - 1, Math.ceil((cy + ry) * S));
  for (let y = y0; y <= y1; y++) {
    const ny = (y + 0.5) / S - cy;
    const t = 1 - (ny * ny) / (ry * ry);
    if (t < 0) continue;
    const dx = rx * Math.sqrt(t);
    const xa = Math.max(x0, Math.ceil((cx - dx) * S));
    const xb = Math.min(x1, Math.floor((cx + dx) * S));
    for (let x = xa; x <= xb; x++) setPx(x, y, c, a);
  }
}

function circle(cx: number, cy: number, r: number, c: RGB, a = 1): void {
  ellipse(cx, cy, r, r, c, a);
}

// Fill a polygon (array of [x, y] points in 1024 space) with a scanline fill.
function polygon(pts: Array<[number, number]>, c: RGB, a = 1): void {
  const scaled = pts.map(([x, y]) => [x * S, y * S] as [number, number]);
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [, y] of scaled) {
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const y0 = Math.max(0, Math.floor(minY));
  const y1 = Math.min(DH - 1, Math.ceil(maxY));
  for (let y = y0; y <= y1; y++) {
    const yc = y + 0.5;
    const xs: number[] = [];
    for (let i = 0; i < scaled.length; i++) {
      const [x1, y1p] = scaled[i];
      const [x2, y2p] = scaled[(i + 1) % scaled.length];
      if ((y1p <= yc && y2p > yc) || (y2p <= yc && y1p > yc)) {
        xs.push(x1 + ((yc - y1p) * (x2 - x1)) / (y2p - y1p));
      }
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const xa = Math.max(0, Math.ceil(xs[k]));
      const xb = Math.min(DW - 1, Math.floor(xs[k + 1]));
      for (let x = xa; x <= xb; x++) setPx(x, y, c, a);
    }
  }
}

// Points along a quadratic Bezier curve.
function quad(p0: [number, number], p1: [number, number], p2: [number, number], n = 24): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([
      u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
      u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
    ]);
  }
  return out;
}

// A thick line drawn as a chain of circles (round caps, round joins).
function thickLine(x1: number, y1: number, x2: number, y2: number, w: number, c: RGB, a = 1): void {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(1, Math.ceil(len / 2));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    circle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, w / 2, c, a);
  }
}

// A small heart centred at (cx, cy), scaled by s.
function heart(cx: number, cy: number, s: number, c: RGB, a = 1): void {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= 48; i++) {
    const t = (i / 48) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    pts.push([cx + (x * s) / 16, cy - (y * s) / 16]);
  }
  polygon(pts, c, a);
}

// A paw print: one big pad + three small toes.
function paw(cx: number, cy: number, s: number, c: RGB, a = 1): void {
  ellipse(cx, cy + 6 * s, 13 * s, 10 * s, c, a);
  circle(cx - 12 * s, cy - 4 * s, 5.5 * s, c, a);
  circle(cx, cy - 8 * s, 5.5 * s, c, a);
  circle(cx + 12 * s, cy - 4 * s, 5.5 * s, c, a);
}

// ---------------------------------------------------------------------------
// Palette
// ---------------------------------------------------------------------------

const CREAM_BG: RGB = [255, 246, 232];
const BG_EDGE: RGB = [255, 226, 196];
const FUR: RGB = [232, 169, 100]; // warm caramel
const FUR_DARK: RGB = [198, 127, 61];
const FUR_LIGHT: RGB = [247, 203, 143];
const MUZZLE: RGB = [255, 243, 220];
const EAR: RGB = [124, 74, 33]; // chocolate floppy ears
const EAR_INNER: RGB = [94, 52, 22];
const PATCH: RGB = [146, 90, 43]; // eye patch
const NOSE: RGB = [74, 44, 23];
const EYE: RGB = [43, 26, 16];
const TONGUE: RGB = [255, 143, 163];
const TONGUE_DARK: RGB = [238, 110, 135];
const BLUSH: RGB = [255, 179, 193];
const BOW: RGB = [235, 84, 120];
const WHITE: RGB = [255, 255, 255];
const SHADOW: RGB = [214, 164, 110];

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

function drawBackground(): void {
  // Soft radial wash: cream centre fading to warm peach at the edges.
  for (let y = 0; y < DH; y++) {
    const ny = (y + 0.5) / S - W / 2;
    for (let x = 0; x < DW; x++) {
      const nx = (x + 0.5) / S - W / 2;
      const d = Math.sqrt(nx * nx + ny * ny) / (W * 0.72);
      const t = Math.min(1, Math.max(0, d));
      const i = (y * DW + x) * 4;
      buf[i] = Math.round(CREAM_BG[0] + (BG_EDGE[0] - CREAM_BG[0]) * t);
      buf[i + 1] = Math.round(CREAM_BG[1] + (BG_EDGE[1] - CREAM_BG[1]) * t);
      buf[i + 2] = Math.round(CREAM_BG[2] + (BG_EDGE[2] - CREAM_BG[2]) * t);
      buf[i + 3] = 255;
    }
  }
  // Faint paw prints drifting in the background, like confetti.
  paw(150, 190, 1.1, [244, 205, 160], 0.55);
  paw(880, 150, 0.9, [244, 205, 160], 0.5);
  paw(905, 830, 1.0, [244, 205, 160], 0.45);
  paw(120, 850, 0.9, [244, 205, 160], 0.45);
  // Tiny floating hearts.
  heart(205, 330, 16, [255, 190, 200], 0.75);
  heart(835, 300, 13, [255, 190, 200], 0.7);
  heart(845, 640, 15, [255, 190, 200], 0.6);
  heart(175, 620, 12, [255, 190, 200], 0.6);
}

function drawPuppy(): void {
  // Soft ground shadow.
  ellipse(512, 968, 340, 40, SHADOW, 0.35);

  // ---- Body: wide sitting haunches, cropped by the bottom edge, tucked
  // up under the head so the pup reads as one body, not two balls. ----
  ellipse(512, 955, 310, 175, FUR);
  ellipse(512, 990, 185, 125, MUZZLE); // cream chest patch

  // ---- Floppy ears (drawn first so they sit behind the head, but wide
  // enough to droop visibly outside the head's silhouette). ----
  // Left ear: a long drooping shape from the top of the head down the cheek.
  polygon(
    [
      ...quad([352, 268], [200, 300], [148, 480]),
      ...quad([148, 480], [128, 620], [212, 700]),
      ...quad([212, 700], [300, 700], [330, 560]),
      ...quad([330, 560], [352, 420], [352, 268]),
    ],
    EAR,
  );
  // Right ear, mirrored.
  polygon(
    [
      ...quad([672, 268], [824, 300], [876, 480]),
      ...quad([876, 480], [896, 620], [812, 700]),
      ...quad([812, 700], [724, 700], [694, 560]),
      ...quad([694, 560], [672, 420], [672, 268]),
    ],
    EAR,
  );
  // Inner-ear shading.
  polygon(
    [
      ...quad([322, 320], [236, 360], [206, 500]),
      ...quad([206, 500], [196, 600], [252, 648]),
      ...quad([252, 648], [296, 560], [306, 400]),
    ],
    EAR_INNER,
    0.55,
  );
  polygon(
    [
      ...quad([702, 320], [788, 360], [818, 500]),
      ...quad([818, 500], [828, 600], [772, 648]),
      ...quad([772, 648], [728, 560], [718, 400]),
    ],
    EAR_INNER,
    0.55,
  );

  // ---- Head: one big round puppy face. ----
  circle(512, 500, 300, FUR);
  // Lighter forehead glow.
  ellipse(512, 380, 210, 120, FUR_LIGHT, 0.5);
  // Forehead tuft: three little spikes of fur.
  polygon([[470, 225], [452, 168], [492, 205]], FUR);
  polygon([[512, 218], [512, 155], [540, 210]], FUR);
  polygon([[552, 228], [578, 172], [588, 232]], FUR);

  // ---- Eye patch over the left eye (a caramel-brown patch = character). ----
  ellipse(392, 462, 108, 96, PATCH, 0.85);

  // ---- The eyes: huge, round, glossy — the whole "aww" lives here. ----
  for (const ex of [392, 632]) {
    circle(ex, 468, 62, EYE);
    circle(ex, 468, 62, [0, 0, 0], 0); // outline guard (no-op, keeps layers clear)
    circle(ex, 452, 34, [70, 44, 28]); // warm iris glow
    circle(ex - 20, 444, 18, WHITE); // big sparkle
    circle(ex + 16, 486, 8, WHITE, 0.9); // small sparkle
  }
  // Happy raised eyebrows.
  thickLine(340, 380, 420, 366, 9, FUR_DARK, 0.9);
  thickLine(604, 366, 684, 380, 9, FUR_DARK, 0.9);

  // ---- Blush cheeks. ----
  ellipse(300, 600, 52, 30, BLUSH, 0.75);
  ellipse(724, 600, 52, 30, BLUSH, 0.75);

  // ---- Muzzle, nose, mouth, tongue. ----
  ellipse(512, 640, 168, 108, MUZZLE); // cream muzzle
  // Nose: a soft rounded triangle.
  polygon(
    [
      ...quad([468, 588], [512, 572], [556, 588]),
      ...quad([556, 588], [548, 626], [512, 640]),
      ...quad([512, 640], [476, 626], [468, 588]),
    ],
    NOSE,
  );
  circle(492, 592, 9, WHITE, 0.85); // nose shine
  // Mouth: a little "w" smile under the nose.
  thickLine(512, 640, 512, 668, 7, NOSE, 0.9);
  thickLine(512, 668, 462, 690, 7, NOSE, 0.9);
  thickLine(462, 690, 440, 672, 7, NOSE, 0.9);
  thickLine(512, 668, 562, 690, 7, NOSE, 0.9);
  thickLine(562, 690, 584, 672, 7, NOSE, 0.9);
  // Tongue peeking out, lolling to one side.
  polygon(
    [
      ...quad([478, 690], [470, 760], [492, 792]),
      ...quad([492, 792], [540, 800], [556, 772]),
      ...quad([556, 772], [552, 706], [540, 688]),
      ...quad([540, 688], [508, 676], [478, 690]),
    ],
    TONGUE,
  );
  thickLine(514, 700, 516, 782, 5, TONGUE_DARK, 0.8);

  // ---- Little bow on the right ear. ----
  polygon([[700, 330], [664, 300], [664, 360]], BOW);
  polygon([[700, 330], [736, 300], [736, 360]], BOW);
  circle(700, 330, 16, [210, 60, 96]);
  circle(700, 330, 16, WHITE, 0.0);

  // ---- Front paws resting at the bottom. ----
  ellipse(392, 890, 92, 58, FUR);
  ellipse(632, 890, 92, 58, FUR);
  ellipse(392, 890, 92, 58, MUZZLE, 0.35);
  ellipse(632, 890, 92, 58, MUZZLE, 0.35);
  // Toe lines.
  thickLine(372, 862, 372, 906, 5, FUR_DARK, 0.7);
  thickLine(412, 862, 412, 906, 5, FUR_DARK, 0.7);
  thickLine(612, 862, 612, 906, 5, FUR_DARK, 0.7);
  thickLine(652, 862, 652, 906, 5, FUR_DARK, 0.7);

  // A couple more hearts floating near the pup.
  heart(268, 268, 18, [255, 150, 175], 0.9);
  heart(772, 250, 15, [255, 150, 175], 0.85);
}

// ---------------------------------------------------------------------------
// PNG encoding (minimal, dependency-free).
// ---------------------------------------------------------------------------

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}

function crc32(data: Buffer): number {
  let c = 0xffffffff;
  for (const b of data) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

function encodePng(rgba: Uint8Array, w: number, h: number): Buffer {
  // Downsample the 2x buffer to the final size with a 2x2 box filter.
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    const rowStart = y * (1 + w * 3);
    raw[rowStart] = 0; // filter: none
    for (let x = 0; x < w; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let sy = 0; sy < S; sy++) {
        for (let sx = 0; sx < S; sx++) {
          const i = ((y * S + sy) * DW + x * S + sx) * 4;
          r += rgba[i];
          g += rgba[i + 1];
          b += rgba[i + 2];
        }
      }
      const o = rowStart + 1 + x * 3;
      raw[o] = Math.round(r / (S * S));
      raw[o + 1] = Math.round(g / (S * S));
      raw[o + 2] = Math.round(b / (S * S));
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
  return png;
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

drawBackground();
drawPuppy();
const png = encodePng(buf, W, W);
mkdirSync("/output", { recursive: true });
writeFileSync(OUT, png);
console.log(`wrote ${OUT} (${png.length} bytes, ${W}x${W})`);
