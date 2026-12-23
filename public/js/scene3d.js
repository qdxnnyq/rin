/* =========================================================
   Rin's Cat House — 3D dollhouse diorama
   Top-down cutaway room with modeled cat, Rin and furniture.
   ========================================================= */

import * as THREE from '../vendor/three.module.min.js';
import { DANAI_DEFAULT_LOOK, danaiLookValue, CAT_FUR, CAT_EYES, CAT_NOSE, CAT_DEFAULT_LOOK, catLookValue } from './data.js';
import { BAND_SONG, analyzeBand, bandAt } from './bandbeat.js';

const HALF = 4.8;          // half room size (ok)
const WALL_H = 4.2;
const BOUND = 4.15;        // cat wander range

/* ---------------- textures ---------------- */

const texCache = new Map();
function canvasTex(key, w, h, draw) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.userData.shared = true;
  texCache.set(key, t);
  return t;
}

function woodTexture(base, dark) {
  return canvasTex(`wood-${base}-${dark}`, 512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const planks = 8; const pw = w / planks;
    for (let i = 0; i < planks; i++) {
      // each board gets its own soft tone shift
      g.fillStyle = i % 2 ? 'rgba(96,42,74,.05)' : 'rgba(255,255,255,.06)';
      g.fillRect(i * pw, 0, pw, h);
      // long wavy grain lines, darker grain over lighter highlights
      for (let k = 0; k < 11; k++) {
        g.strokeStyle = k % 4 === 0 ? 'rgba(255,255,255,.30)' : dark;
        g.globalAlpha = 0.3 + ((i * 7 + k * 3) % 5) * 0.08;
        g.lineWidth = 0.8 + ((i + k) % 3) * 0.7;
        const x = i * pw + 6 + ((k * 13 + i * 5) % Math.max(8, pw - 12));
        g.beginPath(); g.moveTo(x, 0);
        g.bezierCurveTo(x + 7, h * 0.3, x - 7, h * 0.62, x + 2, h);
        g.stroke();
      }
      g.globalAlpha = 1;
      // a knot in every third board: concentric rings
      if (i % 3 === 1) {
        const kx = i * pw + pw * 0.5, ky = 70 + ((i * 137) % 320);
        for (let r = 10; r > 0; r -= 3) {
          g.strokeStyle = dark; g.globalAlpha = 0.5; g.lineWidth = 1.6;
          g.beginPath(); g.ellipse(kx, ky, r * 0.68, r, 0, 0, Math.PI * 2); g.stroke();
        }
        g.globalAlpha = 1;
      }
      // groove between boards + a highlight lip + staggered butt joint
      g.strokeStyle = dark; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(i * pw, 0); g.lineTo(i * pw, h); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.24)'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(i * pw + 3, 0); g.lineTo(i * pw + 3, h); g.stroke();
      const seam = ((i * 191) % 400) + 46;
      g.strokeStyle = dark; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(i * pw, seam); g.lineTo((i + 1) * pw, seam); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(i * pw, seam + 2.4); g.lineTo((i + 1) * pw, seam + 2.4); g.stroke();
    }
  });
}

function tileTexture(base, accent) {
  return canvasTex(`tile-${base}-${accent}`, 512, 512, (g, w, h) => {
    g.fillStyle = accent; g.fillRect(0, 0, w, h);
    const n = 4; const s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      g.fillStyle = (x + y) % 2 ? base : accent;
      g.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
      g.fillStyle = 'rgba(255,255,255,.06)';
      g.fillRect(x * s + 2, y * s + 2, s - 4, 6);
    }
  });
}

function wallpaperTexture(key, bg, line, style) {
  return canvasTex(key, 256, 256, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (style === 'stripe') {
      g.fillStyle = line;
      for (let x = 0; x < w; x += 34) g.fillRect(x, 0, 4, h);
    } else if (style === 'dot') {
      g.fillStyle = line;
      for (let y = 12; y < h; y += 42) for (let x = 12; x < w; x += 42) {
        g.beginPath(); g.arc(x + (y % 84 ? 21 : 0), y, 3.2, 0, Math.PI * 2); g.fill();
      }
    } else if (style === 'tile') {
      g.strokeStyle = line; g.lineWidth = 2;
      for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) {
        g.strokeRect(x + 1, y + 1, 62, 62);
        g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(x + 3, y + 3, 58, 8);
      }
    }
  });
}

/* Whitewashed candy pink stucco with an optional soft wallpaper motif printed into it:
   'hearts' | 'stripe' | 'stars' | 'scallop' | 'trellis' | 'dots' (all low contrast and tileable). */
function plasterTexture(key, base, tone, blotch = 'rgba(120,110,96,.07)', pattern = null, motif = 'rgba(255,143,189,.16)') {
  return canvasTex(key, 256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    if (pattern) {
      g.fillStyle = motif; g.strokeStyle = motif; g.lineWidth = 2; g.lineCap = 'round'; g.lineJoin = 'round';
      if (pattern === 'stripe') {
        for (let x = 0; x < w; x += 32) { g.fillRect(x, 0, 15, h); g.fillRect(x + 20, 0, 3, h); }
      } else if (pattern === 'hearts') {
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
          const x = c * 32 + (r % 2 ? 16 : 0) + 8, y = r * 32 + 13, s = 4.4;
          g.beginPath(); g.moveTo(x, y + s);
          g.bezierCurveTo(x - s * 1.6, y - s * 0.1, x - s * 0.9, y - s * 1.3, x, y - s * 0.35);
          g.bezierCurveTo(x + s * 0.9, y - s * 1.3, x + s * 1.6, y - s * 0.1, x, y + s);
          g.closePath(); g.fill();
        }
      } else if (pattern === 'stars') {
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
          const x = c * 32 + (r % 2 ? 16 : 0) + 8, y = r * 32 + 14, s = 5.5;
          g.beginPath();
          for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * 0.42 : s; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
          g.closePath(); g.fill();
        }
      } else if (pattern === 'scallop') {
        g.lineWidth = 2.4;
        for (let row = -1; row < 9; row++) for (let c = -1; c < 9; c++) {
          const cx = c * 32 + (row % 2 ? 16 : 0), cy = row * 32;
          g.beginPath(); g.arc(cx, cy, 16, 0, Math.PI); g.stroke();
          g.beginPath(); g.arc(cx, cy + 7, 2.4, 0, Math.PI * 2); g.fill();
        }
      } else if (pattern === 'trellis') {
        g.lineWidth = 2;
        for (let k = -h; k < w + h; k += 32) {
          g.beginPath(); g.moveTo(k, 0); g.lineTo(k + h, h); g.stroke();
          g.beginPath(); g.moveTo(k, h); g.lineTo(k + h, 0); g.stroke();
        }
        for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) {
          g.beginPath(); g.arc(x, y, 3, 0, Math.PI * 2); g.fill();
        }
      } else if (pattern === 'dots') {
        for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) {
          g.beginPath(); g.arc(x + (y / 32 % 2 ? 16 : 0) + 8, y + 8, 3.4, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.arc(x + (y / 32 % 2 ? 16 : 0) + 24, y + 24, 1.6, 0, Math.PI * 2); g.fill();
        }
      }
    }
    g.fillStyle = tone; g.fillRect(0, 0, w, 18);
    g.fillStyle = blotch;
    for (let i = 0; i < 46; i++) {
      const x = (i * 97 + 31) % w, y = (i * 53 + 17) % h, r = 12 + (i * 29) % 34;
      g.globalAlpha = 0.3 + ((i * 7) % 5) / 10;
      g.beginPath(); g.ellipse(x, y, r, r * 0.45, (i * 0.9) % 3.1, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
  });
}

/* Checkerboard floor / wall tiles: grout, bevel sheen, a soft diagonal glint and hand-glazed speckles. */
function checkerTilesTexture(key, a, b, grout, n = 8) {
  return canvasTex(key, 512, 512, (g, w, h) => {
    g.fillStyle = grout; g.fillRect(0, 0, w, h);
    const s = w / n, gap = 2.5;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const odd = (x + y) % 2, px = x * s + gap, py = y * s + gap, ps = s - gap * 2;
      g.fillStyle = odd ? a : b;
      g.fillRect(px, py, ps, ps);
      // bevel: lit top/left lip, shaded bottom/right lip
      g.fillStyle = 'rgba(255,255,255,.11)'; g.fillRect(px, py, ps, 4); g.fillRect(px, py, 4, ps);
      g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(px, py + ps - 4, ps, 4); g.fillRect(px + ps - 4, py, 4, ps);
      // diagonal glaze glint
      g.save(); g.beginPath(); g.rect(px, py, ps, ps); g.clip();
      g.strokeStyle = odd ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.22)'; g.lineWidth = Math.max(2, ps * 0.075);
      g.beginPath(); g.moveTo(px - ps * 0.2, py + ps * 0.92); g.lineTo(px + ps * 0.55, py - ps * 0.2); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = Math.max(1, ps * 0.03);
      g.beginPath(); g.moveTo(px + ps * 0.05, py + ps * 1.05); g.lineTo(px + ps * 0.95, py - ps * 0.05); g.stroke();
      // speckles
      for (let k = 0; k < 4; k++) {
        g.fillStyle = k % 2 ? 'rgba(255,255,255,.18)' : 'rgba(120,60,90,.07)';
        const sx = px + ((x * 37 + y * 53 + k * 71) % Math.max(4, Math.floor(ps - 8))) + 4;
        const sy = py + ((x * 59 + y * 29 + k * 43) % Math.max(4, Math.floor(ps - 8))) + 4;
        g.beginPath(); g.arc(sx, sy, 1.2 + (k % 2), 0, Math.PI * 2); g.fill();
      }
      g.restore();
    }
  });
}

/* One cell of the cute border band: a little heart with two bow loops, drawn into a 6u x 5u box. */
function greekKeyCell(g, ox, oy, u) {
  const pt = (x, y) => [ox + x * u, oy + y * u];
  const [hx, hy] = pt(3, 2.7);
  const fill = g.fillStyle, line = g.strokeStyle, lw = g.lineWidth;
  // bow loops behind the heart
  g.strokeStyle = line; g.lineWidth = Math.max(1, lw * 0.9); g.lineJoin = 'round';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(hx, hy - 0.55 * u);
    g.lineTo(...pt(3 + s * 2.55, 1.0));
    g.lineTo(...pt(3 + s * 1.0, 3.1));
    g.closePath();
    g.stroke();
  }
  // heart
  g.fillStyle = line;
  g.beginPath();
  g.moveTo(hx, hy + 1.95 * u);
  g.bezierCurveTo(hx - 2.5 * u, hy + 0.2 * u, hx - 1.6 * u, hy - 2.1 * u, hx, hy - 0.65 * u);
  g.bezierCurveTo(hx + 1.6 * u, hy - 2.1 * u, hx + 2.5 * u, hy + 0.2 * u, hx, hy + 1.95 * u);
  g.closePath();
  g.fill();
  // little knot
  g.fillStyle = fill;
  g.beginPath(); g.arc(hx, hy - 0.5 * u, 0.42 * u, 0, Math.PI * 2); g.fill();
  g.fillStyle = line; g.lineWidth = lw;
}

/* Tileable cute band (bows + hearts + dots): cols motifs per canvas, repeats horizontally. */
function meanderTexture(key, bg, line, th = 44, cols = 4) {
  const tw = Math.round(th * 1.2);
  const t = canvasTex(key, tw * cols, th, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = line; g.fillStyle = line; g.lineWidth = th * 0.09; g.lineJoin = 'round'; g.lineCap = 'round';
    for (let i = 0; i < cols; i++) greekKeyCell(g, i * tw, 0, th / 5);
  });
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(1, 1);
  return t;
}

/* Round woven rug: concentric bands, a bracelet of little hearts and radiating stitches. */
function rugTexture(key, c1, c2, c3, keyColor = null) {
  return canvasTex(key, 512, 512, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    g.fillStyle = c1; g.beginPath(); g.arc(cx, cy, w / 2, 0, Math.PI * 2); g.fill();
    g.strokeStyle = c2; g.lineWidth = 18; g.beginPath(); g.arc(cx, cy, w / 2 - 20, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = c3; g.lineWidth = 7; g.beginPath(); g.arc(cx, cy, w / 2 - 46, 0, Math.PI * 2); g.stroke();
    if (keyColor) {
      // cute ring: a bracelet of little hearts with dots between them running around the rug
      g.fillStyle = keyColor; g.strokeStyle = keyColor; g.lineJoin = 'round'; g.lineCap = 'round';
      const steps = 22, rMid = w * 0.34;
      const da = (Math.PI * 2) / steps;
      for (let i = 0; i < steps; i++) {
        const a = i * da, s = (i % 2 ? 8.5 : 12) * (w / 512);
        g.save();
        g.translate(cx + Math.cos(a) * rMid, cy + Math.sin(a) * rMid);
        g.rotate(a + Math.PI / 2);
        g.beginPath();
        g.moveTo(0, s * 0.95);
        g.bezierCurveTo(-s * 1.5, -s * 0.05, -s * 0.8, -s * 1.25, 0, -s * 0.35);
        g.bezierCurveTo(s * 0.8, -s * 1.25, s * 1.5, -s * 0.05, 0, s * 0.95);
        g.closePath(); g.fill();
        g.restore();
        // little dot between the hearts
        const ad = a + da / 2;
        g.beginPath(); g.arc(cx + Math.cos(ad) * rMid, cy + Math.sin(ad) * rMid, 2.6 * (w / 512) + 1.2, 0, Math.PI * 2); g.fill();
      }
      // cream dividing lines either side of the heart ring
      g.strokeStyle = c1; g.lineWidth = 5;
      g.beginPath(); g.arc(cx, cy, w * 0.392, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(cx, cy, w * 0.288, 0, Math.PI * 2); g.stroke();
    }
    g.strokeStyle = c3;
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * (w * 0.14), cy + Math.sin(a) * (w * 0.14));
      g.lineTo(cx + Math.cos(a) * (w * 0.24), cy + Math.sin(a) * (w * 0.24)); g.stroke();
    }
    // braided weave: fine concentric stitches + spiralling hook marks over the whole face
    g.save(); g.beginPath(); g.arc(cx, cy, w * 0.5, 0, Math.PI * 2); g.clip();
    for (let r = 26; r < w * 0.5; r += 9) {
      g.strokeStyle = (r / 9 | 0) % 2 ? 'rgba(255,255,255,.13)' : 'rgba(96,36,70,.09)';
      g.lineWidth = 2.2; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    }
    for (let i = 0; i < 150; i++) {
      const a = i * 2.399, rr = w * 0.08 + ((i * 37) % Math.round(w * 0.4));
      g.strokeStyle = i % 2 ? 'rgba(255,255,255,.1)' : 'rgba(80,30,60,.08)';
      g.lineWidth = 1.6;
      g.beginPath(); g.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 5, a, a + 2.1); g.stroke();
    }
    g.restore();
    // scalloped braided edge around the rim
    g.fillStyle = c2;
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * Math.PI * 2;
      g.beginPath(); g.arc(cx + Math.cos(a) * w * 0.487, cy + Math.sin(a) * w * 0.487, 6.5, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = c2; g.beginPath(); g.arc(cx, cy, w * 0.075, 0, Math.PI * 2); g.fill();
    g.strokeStyle = c1; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, w * 0.045, 0, Math.PI * 2); g.stroke();
  });
}

/* Mochi's coat: soft grey ticked coat (the old warm kitty coat lives on for kitty fur looks).
   Mapped onto a sphere whose poles sit at the chest (v=1) and rump (v=0), so
   u = around the barrel (0.25 belly, 0.75 spine) and v = nose-to-tail. */
/* Fur coat texture for the body; colours come from CAT_FUR[furId].coat so each fur look in the
   wardrobe gets its own ticking and stripes (grey gets a softer, subtler stripe pattern). */
function ashCoatTexture(furId = 'cinnamon', coat = (CAT_FUR[furId] || CAT_FUR.cinnamon || CAT_FUR.grey).coat) {
  const soft = furId === 'grey';
  const tickA = soft ? 0.45 : 1, stripeA = soft ? 0.5 : 1, lineK = soft ? 0.6 : 1, ticks = soft ? 1500 : 2400;
  return canvasTex(`ash-coat-${furId}`, 512, 256, (g, w, h) => {
    g.fillStyle = coat.base; g.fillRect(0, 0, w, h);
    // soft shading around the barrel: spine darker, belly lighter
    const across = g.createLinearGradient(0, 0, w, 0);
    across.addColorStop(0.0, coat.flank);   // left flank
    across.addColorStop(0.25, coat.belly);  // belly
    across.addColorStop(0.5, coat.flank);   // right flank
    across.addColorStop(0.75, coat.spine);  // spine
    across.addColorStop(1.0, coat.flank);
    g.fillStyle = across; g.fillRect(0, 0, w, h);
    // agouti ticking (hundreds of short dark/light flecks)
    for (let i = 0; i < ticks; i++) {
      const x = (i * 173.3 + 13) % w, y = (i * 97.7 + 5) % h;
      const belly = Math.abs(x / w - 0.25) < 0.09;
      const dark = !belly && i % 3 !== 0;
      const a = (dark ? 0.24 + ((i * 13) % 5) * 0.07 : 0.18 + ((i * 7) % 4) * 0.06) * tickA;
      g.strokeStyle = dark ? `rgba(${coat.tickDark},${a})` : `rgba(${coat.tickLight},${a})`;
      g.lineWidth = (1.6 + (i % 3) * 0.5) * lineK;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + ((i % 3) - 1) * 1.6, y + 6 + (i % 4) * 2); g.stroke();
    }
    // dorsal stripe + flank stripes running nose-to-tail (constant u)
    g.lineCap = 'round';
    for (const [u, lw, a] of [[0.75, 13, 0.85], [0.69, 8, 0.62], [0.81, 8, 0.62], [0.635, 6, 0.42], [0.865, 6, 0.42], [0.58, 4, 0.26], [0.92, 4, 0.26]]) {
      g.strokeStyle = `rgba(${coat.stripe},${a * stripeA})`; g.lineWidth = lw * lineK;
      g.beginPath(); g.moveTo(u * w, 0); g.lineTo(u * w, h); g.stroke();
    }
    // mackerel cross-bars across the back only (fade out before the belly)
    for (let k = 0; k < 9; k++) {
      const y = 20 + k * 27;
      const ca = 0.5 * stripeA;
      const grd = g.createLinearGradient(w * 0.57, 0, w * 0.93, 0);
      grd.addColorStop(0, `rgba(${coat.stripe},0)`); grd.addColorStop(0.3, `rgba(${coat.stripe},${ca})`);
      grd.addColorStop(0.7, `rgba(${coat.stripe},${ca})`); grd.addColorStop(1, `rgba(${coat.stripe},0)`);
      g.strokeStyle = grd; g.lineWidth = 6 * lineK;
      g.beginPath(); g.moveTo(w * 0.57, y + 7); g.quadraticCurveTo(w * 0.75, y - 9, w * 0.93, y + 7); g.stroke();
    }
  });
}

function wallArtTexture(kind) {
  return canvasTex(`wall-art2-${kind}`, 256, 256, (g, w, h) => {
    // tiny heart helper for the art prints
    const heart = (hx, hy, s, col) => {
      g.fillStyle = col; g.beginPath();
      g.moveTo(hx, hy + s * 0.9);
      g.bezierCurveTo(hx - s * 1.45, hy - s * 0.05, hx - s * 0.8, hy - s * 1.2, hx, hy - s * 0.32);
      g.bezierCurveTo(hx + s * 0.8, hy - s * 1.2, hx + s * 1.45, hy - s * 0.05, hx, hy + s * 0.9);
      g.closePath(); g.fill();
    };
    const bow = (bx, by, s, col) => {
      g.fillStyle = col; g.strokeStyle = col; g.lineWidth = s * 0.28; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(bx, by - s * 0.3); g.lineTo(bx - s * 1.25, by - s * 0.8); g.lineTo(bx - s * 0.75, by + s * 0.75); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(bx, by - s * 0.3); g.lineTo(bx + s * 1.25, by - s * 0.8); g.lineTo(bx + s * 0.75, by + s * 0.75); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.arc(bx, by - s * 0.2, s * 0.36, 0, Math.PI * 2); g.fill();
    };
    if (kind === 'lucky-bow') {
      // pastel bow-and-heart medallion (the old charm wall eye, now a cute ringed charm)
      g.fillStyle = '#fff5fa'; g.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2;
      const rings = [[100, '#ffb8d6'], [82, '#fff5fa'], [66, '#ff8fbd'], [48, '#fff5fa'], [30, '#ff5fa2']];
      rings.forEach(([r, c]) => { g.fillStyle = c; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); });
      heart(cx, cy + 6, 17, '#fff5fa');
      bow(cx + 62, cy - 64, 15, '#ff3d6e');
      g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(cx - 44, cy - 48, 8, 0, Math.PI * 2); g.fill();
    } else if (kind === 'boat') {
      // pattern print: rows of hearts and bows on candy pink (was the little boat print)
      g.fillStyle = '#ffd6e7'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffb8d6'; g.fillRect(0, 0, w, h * 0.12); g.fillRect(0, h * 0.88, w, h * 0.12);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const x = w * (0.16 + c * 0.23) + (r % 2 ? w * 0.115 : 0), y = h * (0.24 + r * 0.175);
          if ((r + c) % 2) heart(x, y, 15, '#ff6fa5'); else bow(x, y, 15, '#ff3d6e');
        }
      }
    } else if (kind === 'meander') {
      // scallop + heart band print (replaces the old key band)
      g.fillStyle = '#fff5fa'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ff8fbd'; g.fillRect(0, h * 0.3, w, h * 0.4);
      g.strokeStyle = '#fff5fa'; g.fillStyle = '#fff5fa'; g.lineWidth = 9; g.lineJoin = 'round'; g.lineCap = 'round';
      const cols = 4, tw = w / cols, th = h * 0.4, u = th / 5;
      for (let i = 0; i < cols; i++) greekKeyCell(g, i * tw, h * 0.3, u);
      // scalloped edges above and below the band
      g.fillStyle = '#ffb8d6';
      for (let i = 0; i < 8; i++) {
        g.beginPath(); g.arc(w * (i * 0.125 + 0.0625), h * 0.3, 9, 0, Math.PI); g.fill();
        g.beginPath(); g.arc(w * (i * 0.125 + 0.0625), h * 0.7, 9, Math.PI, Math.PI * 2); g.fill();
      }
    } else if (kind === 'moon') {
      // pastel moon over fluffy pink clouds and twinkly stars
      g.fillStyle = '#cdb4f6'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffe9a8';
      for (let i = 0; i < 20; i++) { g.globalAlpha = 0.5 + ((i * 37) % 50) / 100; g.beginPath(); g.arc((i * 97) % w, (i * 53) % (h * 0.62), 1.5 + (i % 3), 0, Math.PI * 2); g.fill(); }
      g.globalAlpha = 1;
      g.fillStyle = '#fff0b8'; g.beginPath(); g.arc(w * 0.56, h * 0.4, 50, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#cdb4f6'; g.beginPath(); g.arc(w * 0.68, h * 0.32, 43, 0, Math.PI * 2); g.fill();
      // fluffy clouds along the bottom
      for (const [x, y, r, c] of [[0.18, 0.82, 46, '#ffd6e7'], [0.4, 0.86, 54, '#fff5fa'], [0.63, 0.83, 48, '#ffc4da'], [0.84, 0.87, 44, '#fff5fa']]) {
        g.fillStyle = c; g.beginPath(); g.arc(w * x, h * y, r, 0, Math.PI * 2); g.fill(); g.fillRect(w * x - r, h * y, r * 2, h - h * y);
      }
      g.fillStyle = '#fff5fa'; g.fillRect(0, h * 0.9, w, h * 0.1);
      g.fillStyle = '#ff8fbd'; for (let i = 0; i < 6; i++) heart(w * (0.1 + i * 0.16), h * 0.955, 7, '#ff8fbd');
    } else if (kind === 'leaf') {
      // blossom branch print (was the olive sprig)
      g.fillStyle = '#fff0f7'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#c98aa8'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.moveTo(w * 0.5, h * 0.88); g.quadraticCurveTo(w * 0.44, h * 0.5, w * 0.54, h * 0.16); g.stroke();
      g.fillStyle = '#b8efd3';
      for (let i = 0; i < 3; i++) {
        const y = h * (0.36 + i * 0.15);
        for (const s of [-1, 1]) {
          g.save(); g.translate(w * 0.5 + s * 24, y + 8); g.rotate(s * -0.55);
          g.beginPath(); g.ellipse(0, 0, 36, 13, 0, 0, Math.PI * 2); g.fill(); g.restore();
        }
      }
      for (const [x, y, r, c] of [[0.36, 0.26, 20, '#ff8fbd'], [0.64, 0.32, 22, '#ffb8d6'], [0.42, 0.52, 24, '#ff6fa5'], [0.62, 0.6, 19, '#ffc4da'], [0.54, 0.15, 17, '#ff9ecb']]) {
        g.fillStyle = c; g.beginPath(); g.arc(w * x, h * y, r, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fff0b8'; g.beginPath(); g.arc(w * x, h * y, r * 0.3, 0, Math.PI * 2); g.fill();
      }
    } else if (kind === 'paw') {
      // pink print with a white kitty face (was the paw print)
      g.fillStyle = '#ff9ecb'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffffff';
      g.beginPath(); g.ellipse(w * 0.5, h * 0.58, w * 0.3, h * 0.25, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(w * 0.24, h * 0.46); g.lineTo(w * 0.27, h * 0.15); g.lineTo(w * 0.46, h * 0.34); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(w * 0.76, h * 0.46); g.lineTo(w * 0.73, h * 0.15); g.lineTo(w * 0.54, h * 0.34); g.closePath(); g.fill();
      g.fillStyle = '#2a2226';
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(w * (0.5 + s * 0.11), h * 0.56, 9, 12, 0, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#ffcf4a'; g.beginPath(); g.ellipse(w * 0.5, h * 0.64, 10, 7, 0, 0, Math.PI * 2); g.fill();
      bow(w * 0.72, h * 0.3, 18, '#ff3d6e');
    } else {
      // white kitty portrait with a big bow (replaces the kitty portrait)
      g.fillStyle = '#ffe3ef'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffc4da'; g.beginPath(); g.arc(w * 0.5, h * 0.6, w * 0.37, 0, Math.PI * 2); g.fill();
      // ears
      g.fillStyle = '#ffffff';
      g.beginPath(); g.moveTo(w * 0.17, h * 0.46); g.lineTo(w * 0.22, h * 0.1); g.lineTo(w * 0.47, h * 0.32); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(w * 0.83, h * 0.46); g.lineTo(w * 0.78, h * 0.1); g.lineTo(w * 0.53, h * 0.32); g.closePath(); g.fill();
      // head
      g.fillStyle = '#ffffff';
      g.beginPath(); g.ellipse(w * 0.5, h * 0.58, w * 0.34, h * 0.28, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(214,140,170,.5)'; g.lineWidth = 3; g.stroke();
      // eyes, nose, whiskers (no mouth)
      g.fillStyle = '#241a20';
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(w * (0.5 + s * 0.13), h * 0.58, 10, 14, 0, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#ffcf4a'; g.beginPath(); g.ellipse(w * 0.5, h * 0.67, 12, 8, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#3a2a30'; g.lineWidth = 3; g.lineCap = 'round';
      for (const s of [-1, 1]) {
        for (const dy of [-8, 0, 8]) { g.beginPath(); g.moveTo(w * (0.5 + s * 0.24), h * (0.66 + dy * 0.006)); g.lineTo(w * (0.5 + s * 0.43), h * (0.64 + dy * 0.01)); g.stroke(); }
      }
      // big bow on her left ear (viewer's right)
      bow(w * 0.71, h * 0.24, 26, '#ff3d6e');
      g.fillStyle = '#ff6f96'; g.beginPath(); g.arc(w * 0.71, h * 0.24 - 4, 6, 0, Math.PI * 2); g.fill();
    }
  });
}

function skyTexture(phase) {
  return canvasTex(`sky-${phase}`, 256, 256, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    if (phase === 'night') { grad.addColorStop(0, '#3a2a5e'); grad.addColorStop(0.6, '#6a4a8e'); grad.addColorStop(1, '#c98ab8'); }
    else if (phase === 'dusk') { grad.addColorStop(0, '#b48ad0'); grad.addColorStop(0.5, '#ff9ec0'); grad.addColorStop(1, '#ffe0a8'); }
    else if (phase === 'dawn') { grad.addColorStop(0, '#bcd9f5'); grad.addColorStop(0.6, '#ffc9d8'); grad.addColorStop(1, '#fff0cf'); }
    else { grad.addColorStop(0, '#ffd0e4'); grad.addColorStop(0.62, '#ffe4ef'); grad.addColorStop(1, '#fff6d6'); }
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    // stars
    if (phase === 'night') {
      g.fillStyle = '#fff6d8';
      for (let i = 0; i < 40; i++) { g.globalAlpha = 0.4 + Math.random() * 0.6; g.beginPath(); g.arc(Math.random() * w, Math.random() * h * 0.7, 1 + Math.random() * 1.4, 0, Math.PI * 2); g.fill(); }
      g.globalAlpha = 1;
      g.fillStyle = '#fff2c0'; g.beginPath(); g.arc(w * 0.7, h * 0.24, 20, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#5a3f86'; g.beginPath(); g.arc(w * 0.76, h * 0.19, 18, 0, Math.PI * 2); g.fill();
    } else {
      const sx = phase === 'dusk' ? w * 0.7 : w * 0.25;
      const sy = phase === 'dusk' ? h * 0.42 : h * 0.26;
      const glow = g.createRadialGradient(sx, sy, 4, sx, sy, 52);
      glow.addColorStop(0, phase === 'dusk' ? 'rgba(255,230,190,.95)' : 'rgba(255,250,220,.95)');
      glow.addColorStop(1, 'rgba(255,235,205,0)');
      g.fillStyle = glow; g.fillRect(0, 0, w, h);
      g.fillStyle = phase === 'dusk' ? '#ffe2a8' : '#fff6cf';
      g.beginPath(); g.arc(sx, sy, 17, 0, Math.PI * 2); g.fill();
      // soft pastel hills
      g.fillStyle = phase === 'dusk' ? '#b88ac4' : '#ffb8d6';
      g.beginPath(); g.ellipse(w * 0.32, h + 10, w * 0.45, h * 0.22, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = phase === 'dusk' ? '#9c74b0' : '#f79ac2';
      g.beginPath(); g.ellipse(w * 0.85, h + 6, w * 0.4, h * 0.19, 0, 0, Math.PI * 2); g.fill();
    }
    // window muntins are separate meshes
  });
}

/* ---------------- material + mesh helpers ---------------- */

const std = (color, opts = {}) => new THREE.MeshStandardMaterial({
  color, roughness: opts.roughness ?? 0.88, metalness: opts.metalness ?? 0,
  emissive: opts.emissive ?? 0x000000, emissiveIntensity: opts.ei ?? 1, map: opts.map ?? null,
  transparent: opts.transparent ?? false, opacity: opts.opacity ?? 1,
});

function box(w, h, d, material, x = 0, y = 0, z = 0, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); m.rotation.y = ry;
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function cyl(rt, rb, h, material, x, y, z, seg = 18) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function ball(r, material, x, y, z, seg = 20) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, seg), material);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function cone(r, h, material, x, y, z, seg = 16) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), material);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function blobShadow(radius = 1.4) {
  const tex = canvasTex('blob', 128, 128, (g, w, h) => {
    const grad = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    grad.addColorStop(0, 'rgba(30,16,18,.55)');
    grad.addColorStop(0.6, 'rgba(30,16,18,.22)');
    grad.addColorStop(1, 'rgba(30,16,18,0)');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.012;
  return m;
}

/* Flat transparent wall decal (sticker, print or painted motif) on a wall plane. */
function decal(tex, w, h, x, y, z, ry = 0, opacity = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({
    map: tex, transparent: true, opacity, depthWrite: false, toneMapped: false,
  }));
  m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = 1;
  return m;
}

/* Cute hand-drawn decal textures: kitty face, paw print, heart, cloud, star and a little rainbow. */
function stickerTex(key, kind, bg = '#ffd1e3', fg = '#ffffff', accent = '#ff5fa2') {
  return canvasTex(`sticker-${key}`, 128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    if (kind === 'paw') {
      g.fillStyle = bg; g.beginPath(); g.arc(cx, cy, 56, 0, Math.PI * 2); g.fill();
      g.fillStyle = fg;
      g.beginPath(); g.ellipse(cx, cy + 16, 25, 21, 0, 0, Math.PI * 2); g.fill();
      for (const [dx, dy] of [[-30, -8], [-11, -24], [11, -24], [30, -8]]) { g.beginPath(); g.ellipse(cx + dx, cy + dy, 10, 12, dx * 0.02, 0, Math.PI * 2); g.fill(); }
      return;
    }
    if (kind === 'heart') {
      g.fillStyle = bg; g.beginPath(); g.arc(cx, cy, 56, 0, Math.PI * 2); g.fill();
      g.fillStyle = accent;
      g.beginPath(); g.moveTo(cx, cy + 34);
      g.bezierCurveTo(cx - 52, cy + 2, cx - 34, cy - 38, cx, cy - 14);
      g.bezierCurveTo(cx + 34, cy - 38, cx + 52, cy + 2, cx, cy + 34); g.fill();
      g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(cx - 16, cy - 8, 7, 4, -0.6, 0, Math.PI * 2); g.fill();
      return;
    }
    if (kind === 'cloud') {
      g.fillStyle = fg; g.strokeStyle = bg; g.lineWidth = 6;
      for (const [dx, dy, r] of [[-26, 8, 22], [0, -4, 28], [26, 8, 22], [0, 16, 24]]) { g.beginPath(); g.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); g.fill(); g.stroke(); }
      g.fillStyle = accent; g.beginPath(); g.arc(cx - 10, cy + 6, 3.2, 0, Math.PI * 2); g.arc(cx + 10, cy + 6, 3.2, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(cx, cy + 11, 4, 2.8, 0, 0, Math.PI * 2); g.fill();
      return;
    }
    if (kind === 'star') {
      g.fillStyle = accent; g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineJoin = 'round';
      g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const r = i % 2 ? 22 : 52; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
      g.closePath(); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(cx - 10, cy - 10, 5, 0, Math.PI * 2); g.fill();
      return;
    }
    if (kind === 'rainbow') {
      for (const [r, col] of [[54, '#ff8fbd'], [44, '#ffd1a8'], [34, '#fff0a8'], [24, '#b8efd9'], [14, '#b8c9ff']]) {
        g.strokeStyle = col; g.lineWidth = 9; g.beginPath(); g.arc(cx, cy + 26, r, Math.PI, Math.PI * 2); g.stroke();
      }
      g.fillStyle = '#fff'; for (const dx of [-50, 50]) { g.beginPath(); g.arc(cx + dx, cy + 28, 14, 0, Math.PI * 2); g.arc(cx + dx * 0.8, cy + 22, 11, 0, Math.PI * 2); g.fill(); }
      return;
    }
    if (kind === 'melody') {
      // My Melody: a pink rabbit-ear hood — her right ear (viewer's left) stands up with a little bow at
      // its base, her left ear flops down to the side — white face, oval black eyes, yellow nose, smile
      g.fillStyle = bg; g.beginPath(); g.arc(cx, cy, 56, 0, Math.PI * 2); g.fill();
      g.fillStyle = fg; g.strokeStyle = '#8a4a68'; g.lineWidth = 4; g.lineJoin = 'round';
      // upright ear (viewer's left)
      g.beginPath(); g.ellipse(cx - 28, cy - 34, 12, 24, -0.28, 0, Math.PI * 2); g.fill(); g.stroke();
      // floppy ear hanging down on the right
      g.beginPath(); g.ellipse(cx + 42, cy - 2, 11, 26, 0.75, 0, Math.PI * 2); g.fill(); g.stroke();
      // round hood + face opening
      g.beginPath(); g.ellipse(cx, cy + 6, 36, 33, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(cx, cy + 12, 25, 23, 0, 0, Math.PI * 2); g.fill();
      // eyes, nose, small smile
      g.fillStyle = '#2a1f25';
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 11, cy + 8, 4, 6, 0, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#ffcf3a'; g.beginPath(); g.ellipse(cx, cy + 17, 5, 3.8, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#6a4258'; g.lineWidth = 2.2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx - 6, cy + 24); g.quadraticCurveTo(cx, cy + 29, cx + 6, cy + 24); g.stroke();
      // little bow at the base of the upright ear
      g.fillStyle = accent; g.strokeStyle = '#fff'; g.lineWidth = 2.4;
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx - 22 + s * 8, cy - 22, 8.5, 6.5, s * 0.45, 0, Math.PI * 2); g.fill(); g.stroke(); }
      g.beginPath(); g.arc(cx - 22, cy - 22, 4.2, 0, Math.PI * 2); g.fill(); g.stroke();
      return;
    }
    if (kind === 'kuromi') {
      // Kuromi: black jester hood with two long points (a little ball at each tip), a pink skull on the
      // forehead, white face, oval black eyes, pink nose and a cheeky grin
      g.fillStyle = bg; g.beginPath(); g.arc(cx, cy, 56, 0, Math.PI * 2); g.fill();
      g.fillStyle = fg; g.strokeStyle = '#1c141c'; g.lineWidth = 4; g.lineJoin = 'round';
      // two jester points
      for (const s of [-1, 1]) {
        g.beginPath(); g.moveTo(cx + s * 18, cy - 20); g.quadraticCurveTo(cx + s * 42, cy - 40, cx + s * 44, cy - 46);
        g.quadraticCurveTo(cx + s * 52, cy - 30, cx + s * 40, cy - 8); g.closePath(); g.fill(); g.stroke();
        g.beginPath(); g.arc(cx + s * 45, cy - 47, 6, 0, Math.PI * 2); g.fillStyle = accent; g.fill(); g.strokeStyle = '#1c141c'; g.stroke(); g.fillStyle = fg;
      }
      // hood + white face
      g.beginPath(); g.ellipse(cx, cy + 4, 36, 34, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(cx, cy + 12, 25, 23, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#1c141c'; g.lineWidth = 3; g.stroke();
      // pink skull on the forehead
      g.fillStyle = accent; g.beginPath(); g.arc(cx, cy - 12, 10, 0, Math.PI * 2); g.fill();
      g.fillRect(cx - 5.5, cy - 6, 11, 6);
      g.fillStyle = '#1c141c'; g.beginPath(); g.arc(cx - 4, cy - 12, 2.4, 0, Math.PI * 2); g.arc(cx + 4, cy - 12, 2.4, 0, Math.PI * 2); g.fill();
      // eyes, pink nose, cheeky open grin
      g.fillStyle = '#1c141c';
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 11, cy + 10, 4, 6, 0, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = accent; g.beginPath(); g.ellipse(cx, cy + 18, 4.6, 3.4, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#3a1030'; g.beginPath(); g.moveTo(cx - 12, cy + 25); g.quadraticCurveTo(cx, cy + 36, cx + 12, cy + 25); g.quadraticCurveTo(cx, cy + 29, cx - 12, cy + 25); g.fill();
      return;
    }
    // Hello Kitty face (white round kitty with a pink bow)
    g.fillStyle = bg; g.beginPath(); g.arc(cx, cy, 56, 0, Math.PI * 2); g.fill();
    g.fillStyle = fg; g.strokeStyle = '#6a4258'; g.lineWidth = 4; g.lineJoin = 'round';
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(cx + s * 36, cy - 14); g.lineTo(cx + s * 30, cy - 44); g.lineTo(cx + s * 10, cy - 30); g.closePath(); g.fill(); g.stroke();
    }
    g.beginPath(); g.ellipse(cx - 2, cy + 4, 40, 34, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#2a1f25';
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 15 - 2, cy + 2, 5, 7, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#ffcf3a'; g.beginPath(); g.ellipse(cx - 2, cy + 11, 6, 4.4, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#6a4258'; g.lineWidth = 2.4;
    for (const s of [-1, 1]) for (const dy of [-3, 4]) { g.beginPath(); g.moveTo(cx - 2 + s * 22, cy + 10 + dy); g.lineTo(cx - 2 + s * 42, cy + 6 + dy * 1.8); g.stroke(); }
    // pink bow on her left ear (viewer's right)
    g.fillStyle = accent; g.strokeStyle = '#fff'; g.lineWidth = 3;
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + 30 + s * 12, cy - 34, 13, 10, s * 0.45, 0, Math.PI * 2); g.fill(); g.stroke(); }
    g.beginPath(); g.arc(cx + 30, cy - 34, 6, 0, Math.PI * 2); g.fillStyle = '#ffd1e3'; g.fill(); g.stroke();
  });
}

/* A sagging garland of little pastel pennants (in the XY plane, centred on x = 0). */
function buildBunting(width = 3.2, count = 9, colors = [0xff8fbd, 0xfff5fa, 0xcdb4f6, 0xfff0a8, 0xb8efd9], sag = 0.26) {
  const g = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    pts.push([-width / 2 + width * t, -sag * (1 - (2 * t - 1) ** 2)]);
  }
  const stringMat = std(0xff7fb4, { roughness: 0.8, emissive: 0xff4f93, ei: 0.25 });
  for (let i = 0; i < count; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const seg = box(len, 0.018, 0.018, stringMat, (x0 + x1) / 2, (y0 + y1) / 2, 0);
    seg.rotation.z = Math.atan2(y1 - y0, x1 - x0);
    seg.castShadow = false;
    g.add(seg);
    // pennant hanging from the middle of this string segment
    const flag = new THREE.Mesh(new THREE.ConeGeometry(0.092, 0.2, 3), std(colors[i % colors.length], { roughness: 0.92 }));
    flag.position.set((x0 + x1) / 2, (y0 + y1) / 2 - 0.105, 0.01);
    flag.rotation.z = Math.PI; flag.scale.z = 0.22;
    flag.castShadow = false;
    g.add(flag);
    // tiny white pom-pom on every other flag tip
    if (i % 2 === 0) g.add(ball(0.022, std(0xffffff, { roughness: 0.9 }), flag.position.x, flag.position.y - 0.2, 0.02, 8));
  }
  return g;
}

/* Small leafy houseplant in a glazed pot. */
function buildMiniPlant(scale = 1, potColor = 0xff8fbd, leafColor = 0x7fcfa6) {
  const g = new THREE.Group();
  const potHex = '#' + (potColor & 0xffffff).toString(16).padStart(6, '0');
  // glazed pot with a soft brushed swirl + cream rim band and a small foot ring
  const pot = std(0xffffff, { roughness: 0.42, map: woodGrainTex(`mini-pot-${potHex}`, potHex, 'rgba(255,255,255,.26)', 1, 1) });
  g.add(cyl(0.13, 0.1, 0.18, pot, 0, 0.09, 0, 16));
  g.add(cyl(0.137, 0.132, 0.03, std(0xffffff, { roughness: 0.5 }), 0, 0.055, 0, 16));
  g.add(cyl(0.145, 0.14, 0.035, std(0xffffff, { roughness: 0.5 }), 0, 0.18, 0, 16));
  g.add(cyl(0.115, 0.115, 0.02, std(0x6a4a58, { roughness: 1 }), 0, 0.195, 0, 12));
  const leaf = std(leafColor, { roughness: 0.9 });
  const leaf2 = std(0xa8e6c4, { roughness: 0.9 });
  const leaf3 = std(leafColor, { roughness: 0.88 }); leaf3.color.multiplyScalar(0.84);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9, r = 0.07 + (i % 3) * 0.035;
    const lf = ball(0.075, i % 2 ? leaf : leaf2, Math.cos(a) * r, 0.28 + (i % 3) * 0.055, Math.sin(a) * r, 10);
    lf.scale.set(1, 1.25, 0.72); lf.rotation.y = -a; lf.rotation.z = 0.35;
    g.add(lf);
  }
  // inner ring of upright young leaves in a deeper tone
  for (let i = 0; i < 5; i++) {
    const a = i * 1.256 + 0.5, r = 0.045;
    const lf = ball(0.052, leaf3, Math.cos(a) * r, 0.4 + (i % 2) * 0.05, Math.sin(a) * r, 8);
    lf.scale.set(1, 1.35, 0.7); lf.rotation.y = -a; lf.rotation.z = 0.3;
    g.add(_small(lf));
  }
  g.add(ball(0.07, leaf, 0, 0.42, 0, 10));
  // tiny pink buds peeking out between the leaves
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.8;
    g.add(_small(ball(0.03, i % 2 ? std(PALETTE.hotPink, { roughness: 0.6 }) : std(0xffffff, { roughness: 0.6 }), Math.cos(a) * 0.105, 0.36 + (i % 2) * 0.06, Math.sin(a) * 0.105, 7)));
  }
  g.scale.setScalar(scale);
  return g;
}

/* ---------------- shared furniture builders ---------------- */

const PALETTE = {
  // Girly-pop pastel palette: candy pink, blush white, lilac, butter, mint (legacy key names kept for compatibility)
  aegean: 0xff8fbd, aegeanDeep: 0xf25fa0, aegeanLight: 0xffb8d6, aegeanPale: 0xffdcec,
  whitewash: 0xfff8fb, plaster: 0xfff0f6, plasterShade: 0xf3d9e4,
  terracotta: 0xff7fae, terracottaDeep: 0xe85b93, terracottaLight: 0xffa9c9,
  wood: 0xf4bfd4, woodDeep: 0xd98fae, woodLight: 0xffdcea, oliveWood: 0xe2a5bd, driftwood: 0xf1cfda,
  cream: 0xfff4f8, creamDeep: 0xf4d3e0,
  coral: 0xff6fa5, coralDeep: 0xe84f8c, blush: 0xffc4da,
  plum: 0x8a4b78, plumLight: 0xb06b9b,
  gold: 0xffd166, sage: 0xa8ead0, sageDeep: 0x6fc7aa,
  charcoal: 0x5a4756, white: 0xfffbfd,
  brass: 0xffcf7a, leaf: 0x8fd9b0, leafLight: 0xb8efd3, olive: 0x8fd9b0, oliveDark: 0x5cae8a,
  blossom: 0xff6fa5, blossomDeep: 0xe84f8c, lemon: 0xffe680, wine: 0xb0366b, ink: 0x6a3a58,
  // extra girly-pop accents
  hotPink: 0xff5fa2, deepPink: 0xe84f8c, kittyWhite: 0xffffff, kittyRed: 0xff3d6e,
  lilac: 0xcdb4f6, sky: 0xa9dcff, mint: 0xb8efd9, butter: 0xfff0a8,
  // legacy aliases: anything still asking for "teal" gets candy pink
  teal: 0xff8fbd, tealDeep: 0xf25fa0, tealLight: 0xffb8d6,
};

/* Rin's pink gaming corner in the bedroom: the desk sits against the left wall, the chair out in the room
   facing it (the whole group is built on the right and turned round to face the other way). */
const GAMING = {
  topY: 0.76,               // desktop height
  seat: [-3.05, -0.9],      // where Rin sits (chair seat spot)
  face: [-4.25, -0.9],      // she faces the monitor
  lift: 0.48,               // chair seat height
  cat: [-4.15, 0.77, -0.34],// Mochi's spot on the desktop beside the monitor
};

/* Pink-painted bench-sofa with plump white cushions and heart / bow cushions. */
function buildSofa() {
  const g = new THREE.Group();
  // painted frame in grained pink wood, plump linen cushions, patterned throw pillows and a fringed striped throw
  const paint = std(0xffffff, { roughness: 0.8, map: woodGrainTex('sofa-paint', '#ff9dc6', 'rgba(214,104,154,.34)', 2, 1) });
  const paintDeep = std(0xffffff, { roughness: 0.8, map: woodGrainTex('sofa-paint-deep', '#f26aa6', 'rgba(178,62,120,.4)', 2, 1) });
  const linen = std(0xffffff, { roughness: 0.97, map: clothTex('sofa-linen', '#fff8fb', 'rgba(224,186,204,.55)', 'linen', 4, 4) });
  const linenShade = std(0xffffff, { roughness: 0.97, map: clothTex('sofa-linen-b', '#fbe9f1', 'rgba(220,176,198,.55)', 'linen', 4, 4) });
  const brass = std(PALETTE.brass, { metalness: 0.45, roughness: 0.4 });
  // painted wood frame + back rail
  g.add(box(3.0, 0.16, 1.15, paintDeep, 0, 0.36, 0));
  g.add(box(3.0, 0.86, 0.14, paint, 0, 0.82, -0.5));
  g.add(box(3.1, 0.1, 0.2, paintDeep, 0, 1.28, -0.5));
  g.add(box(0.16, 0.72, 1.15, paint, -1.46, 0.62, 0));
  g.add(box(0.16, 0.72, 1.15, paint, 1.46, 0.62, 0));
  g.add(box(3.06, 0.08, 0.2, paintDeep, 0, 0.36, 0.5));
  // front apron bead + row of little brass studs along the seat rail
  g.add(box(2.68, 0.05, 0.05, paint, 0, 0.5, 0.545));
  for (let i = 0; i < 13; i++) g.add(_small(ball(0.022, brass, -1.2 + i * 0.2, 0.41, 0.585, 8)));
  // seat + back cushions in white linen
  g.add(box(1.36, 0.22, 0.96, linen, -0.69, 0.56, 0.03));
  g.add(box(1.36, 0.22, 0.96, linenShade, 0.69, 0.56, 0.03));
  g.add(box(1.3, 0.56, 0.2, linen, -0.69, 0.94, -0.33));
  g.add(box(1.3, 0.56, 0.2, linenShade, 0.69, 0.94, -0.33));
  // rolled bolster tucked between the left arm and the seat (the right side carries the folded throw)
  {
    const bol = cyl(0.1, 0.1, 0.9, linen, -1.32, 0.72, 0.03, 12);
    bol.rotation.x = Math.PI / 2; g.add(bol);
    for (const ez of [-0.42, 0.48]) g.add(_small(cyl(0.05, 0.05, 0.025, brass, -1.32, 0.72, ez, 10).rotateX(Math.PI / 2)));
  }
  // face cushions: candy pink candy-stripe, hot pink ticking and a lilac quilted one, with a heart and a bow
  const c1 = box(0.56, 0.54, 0.18, std(0xffffff, { roughness: 0.96, map: clothTex('sofa-c1', '#ffb8d6', 'rgba(255,250,252,.8)', 'stripes', 1.5, 1.5) }), -0.94, 1.0, -0.12, 0.24);
  c1.rotation.z = 0.12;
  const c2 = box(0.52, 0.5, 0.17, std(0xffffff, { roughness: 0.96, map: clothTex('sofa-c2', '#ff5fa2', 'rgba(255,214,232,.6)', 'ticking', 1.4, 1.4) }), 0.96, 0.98, -0.14, -0.22);
  c2.rotation.z = -0.1;
  const c3 = box(0.44, 0.42, 0.16, std(0xffffff, { roughness: 0.96, map: clothTex('sofa-c3', '#cdb4f6', 'rgba(255,255,255,.65)', 'quilt', 1.6, 1.6) }), 0.32, 0.9, -0.1, 0.1);
  c3.rotation.z = 0.05;
  g.add(c1, c2, c3);
  // heart cushion tucked on the left seat + bow pinned to the back rail
  const hc = buildHeart(0.2, std(0xffffff, { roughness: 0.95, map: clothTex('sofa-heart', '#ff3d6e', 'rgba(255,255,255,.3)', 'linen', 2, 2) }));
  hc.position.set(-0.42, 0.86, -0.02); hc.rotation.set(-0.2, 0.2, 0.1);
  g.add(hc);
  const bow = buildBow(0.2, std(PALETTE.hotPink, { roughness: 0.9 }));
  bow.position.set(0.0, 1.28, -0.4); bow.rotation.set(0.2, 0, 0);
  g.add(bow);
  // striped throw folded on the right seat, with a cream fringe hanging over the front edge
  const throwMat = std(0xffffff, { roughness: 0.96, map: clothTex('sofa-throw', '#ff8fbd', 'rgba(255,248,251,.85)', 'stripes', 1, 2) });
  for (let i = 0; i < 4; i++) g.add(box(0.5, 0.035, 0.9, throwMat, 1.12, 0.7 + i * 0.034, 0.06, 0.05));
  const fringeMat = std(0xfff4f8, { roughness: 0.95 });
  for (let i = 0; i < 7; i++) g.add(_small(box(0.042, 0.17, 0.028, fringeMat, 0.885 + i * 0.075, 0.72, 0.538, 0.05)));
  for (const x of [-1.32, 1.32]) for (const z of [-0.44, 0.44]) {
    g.add(cyl(0.055, 0.045, 0.3, paintDeep, x, 0.15, z, 10));
    g.add(_small(cyl(0.062, 0.062, 0.035, brass, x, 0.045, z, 10)));
  }
  return g;
}

/* Potted pink blossom tree: curly trunk, cloud of candy-pink blooms, little blossoms, pink pot. */
function buildPlant(scale = 1) {
  const g = new THREE.Group();
  // woven wicker planter basket with a pink rim, rope tie and a cream painted band
  const potMat = std(0xffffff, { roughness: 0.9, map: weaveTexture('blossom-pot', '#f4a4c2', '#ffc6dc', '#d67fa4', 4, 1) });
  g.add(cyl(0.3, 0.21, 0.46, potMat, 0, 0.23, 0, 18));
  g.add(cyl(0.32, 0.31, 0.09, std(0xffffff, { roughness: 0.85, map: weaveTexture('blossom-pot-rim', '#ff7fae', '#ffa9c9', '#e0568e', 4, 1) }), 0, 0.48, 0, 18));
  g.add(cyl(0.34, 0.32, 0.04, std(PALETTE.whitewash), 0, 0.3, 0, 18));
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.026, 6, 22), std(0xfff4e6, { roughness: 0.95 })).translateY(0.16).rotateX(Math.PI / 2));
  g.add(cyl(0.26, 0.26, 0.03, std(0x7a4f5e, { roughness: 1 }), 0, 0.5, 0, 14));
  const barkA = std(PALETTE.oliveWood, { roughness: 0.95 });
  const barkB = std(0xb98aa0, { roughness: 0.95 });
  // twisting trunk
  const t1 = cyl(0.085, 0.12, 0.7, barkA, 0, 0.82, 0, 10); t1.rotation.z = 0.16; g.add(t1);
  const t2 = cyl(0.07, 0.085, 0.6, barkB, -0.13, 1.32, 0.02, 10); t2.rotation.z = -0.3; g.add(t2);
  const t3 = cyl(0.05, 0.07, 0.5, barkA, 0.14, 1.36, -0.03, 10); t3.rotation.z = 0.5; g.add(t3);
  // candy-pink foliage cloud
  const tones = [std(PALETTE.aegeanPale, { roughness: 0.92 }), std(PALETTE.aegeanLight, { roughness: 0.92 }), std(PALETTE.aegean, { roughness: 0.92 })];
  const puffs = [
    [0, 1.95, 0, 0.52], [-0.42, 1.78, 0.1, 0.36], [0.42, 1.82, -0.06, 0.38],
    [-0.18, 2.22, -0.16, 0.34], [0.24, 2.2, 0.14, 0.33], [0.02, 1.74, 0.36, 0.3], [-0.05, 1.72, -0.36, 0.3],
  ];
  puffs.forEach(([x, y, z, r], i) => {
    const p = ball(r, tones[i % 3], x, y, z, 14);
    p.scale.set(1.12, 0.74, 1.04);
    p.rotation.y = i * 0.7;
    g.add(p);
  });
  // deeper rose under-layer of puffs for volume, then a ring of lighter tips
  const rose = std(PALETTE.blossomDeep, { roughness: 0.92 });
  for (const [x, y, z, r] of [[-0.3, 1.98, 0.24, 0.24], [0.3, 2.02, 0.2, 0.23], [0.0, 1.86, 0.4, 0.22], [-0.34, 1.84, -0.2, 0.22], [0.34, 1.78, -0.22, 0.21], [0.02, 2.32, 0.08, 0.24]]) {
    const p = ball(r, rose, x, y, z, 12); p.scale.set(1.14, 0.78, 1.04); p.rotation.y = x * 3; g.add(p);
  }
  // little blossoms dotted over the crown (fuller five-petal clusters)
  const blossomMat = std(PALETTE.hotPink, { roughness: 0.6 });
  const blossomHi = std(PALETTE.white, { roughness: 0.6 });
  const blossomPale = std(PALETTE.aegeanPale, { roughness: 0.6 });
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4, r = 0.42 + (i % 3) * 0.08;
    const bx = Math.cos(a) * r, by = 1.9 - (i % 4) * 0.13, bz = Math.sin(a) * r;
    g.add(ball(0.06, i % 3 === 0 ? blossomHi : i % 3 === 1 ? blossomMat : blossomPale, bx, by, bz, 8));
    if (i % 2 === 0) for (let k = 0; k < 4; k++) {
      const pa = a + k * 1.5708;
      g.add(_small(ball(0.034, i % 3 === 0 ? blossomMat : blossomPale, bx + Math.cos(pa) * 0.055, by + 0.03, bz + Math.sin(pa) * 0.055, 6)));
    }
  }
  // a few fallen petals resting on the basket rim and soil
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3 + 0.4;
    const petal = ball(0.045, i % 2 ? blossomMat : blossomHi, Math.cos(a) * 0.27, 0.53, Math.sin(a) * 0.27, 7);
    petal.scale.set(1.1, 0.32, 0.8); petal.rotation.y = a; g.add(_small(petal));
  }
  g.scale.setScalar(scale);
  g.userData.top = new THREE.Vector3(0, 2.0 * scale, 0);
  return g;
}

function buildLamp(on = true) {
  const g = new THREE.Group();
  const brass = std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 });
  // turned stem with brass collars and a tiny heart charm swinging from the neck
  g.add(cyl(0.045, 0.05, 1.5, std(PALETTE.aegeanDeep, { roughness: 0.6 }), 0, 0.78, 0, 8));
  g.add(cyl(0.26, 0.3, 0.06, std(PALETTE.terracotta), 0, 0.03, 0, 16));   // bottom of the foot rests at y 0
  g.add(cyl(0.12, 0.2, 0.1, std(PALETTE.terracottaDeep), 0, 0.1, 0, 14));
  g.add(cyl(0.2, 0.2, 0.035, std(PALETTE.aegeanLight, { roughness: 0.5 }), 0, 0.17, 0, 16));
  for (const y of [0.3, 0.8, 1.36]) g.add(cyl(0.062, 0.062, 0.045, brass, 0, y, 0, 12));
  g.add(rod([0.05, 1.3, 0.0], [0.19, 1.2, 0.02], 0.008, brass, 5));
  const charm = buildHeart(0.06, std(PALETTE.hotPink, { roughness: 0.7 }));
  charm.position.set(0.19, 1.15, 0.02); g.add(charm);
  // fabric shade in warm linen with a stitched pink hem band and pleated top
  const shadeMat = std(0xffffff, { roughness: 0.92, emissive: 0xffbc6a, ei: on ? 0.85 : 0.1, side: THREE.DoubleSide, map: clothTex('lamp-shade', '#fff3e2', 'rgba(236,190,146,.5)', 'linen', 7, 2) });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 0.44, 24, 1, true), shadeMat);
  shade.position.y = 1.62;
  shade.castShadow = false;
  g.add(shade);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.022, 6, 26), std(PALETTE.aegean, { roughness: 0.7 }));
  rim.rotation.x = Math.PI / 2; rim.position.y = 1.4;
  g.add(rim);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.424, 0.011, 6, 26), std(PALETTE.hotPink, { roughness: 0.7 }));
  trim.rotation.x = Math.PI / 2; trim.position.y = 1.445; g.add(_small(trim));
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.224, 0.018, 6, 22), std(PALETTE.aegean, { roughness: 0.7 }));
  topRing.rotation.x = Math.PI / 2; topRing.position.y = 1.84; g.add(_small(topRing));
  // scalloped lace dags hanging from the bottom hem
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const dag = ball(0.042, std(PALETTE.whitewash, { roughness: 0.9 }), Math.sin(a) * 0.412, 1.395, Math.cos(a) * 0.412, 7);
    dag.scale.set(1, 1.35, 0.45); dag.rotation.y = a; g.add(_small(dag));
  }
  const bulb = ball(0.11, std(0xfff4d6, { emissive: 0xffd08a, ei: 1 }), 0, 1.55, 0);
  g.add(bulb);
  const light = new THREE.PointLight(0xffc98a, on ? 9 : 0, 7, 2);
  light.position.set(0, 1.5, 0);
  g.add(light);
  g.userData.light = light;
  g.userData.shade = shade;
  g.userData.bulb = bulb;
  return g;
}

/* Cute pink floor vase with two little handles and heart dots. */
function buildAmphora(scale = 1) {
  const g = new THREE.Group();
  const clay = std(PALETTE.terracotta, { roughness: 0.88 });
  const clayDark = std(PALETTE.terracottaDeep, { roughness: 0.88 });
  const profile = [[0.16, 0], [0.2, 0.03], [0.3, 0.18], [0.36, 0.42], [0.34, 0.66], [0.24, 0.86], [0.15, 0.98], [0.15, 1.08], [0.21, 1.14], [0.21, 1.18], [0.14, 1.18], [0.12, 1.06]];
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 22), clay);
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.352, 0.03, 8, 26), std(PALETTE.whitewash));
  band.rotation.x = Math.PI / 2; band.position.y = 0.66; g.add(band);
  const band2 = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.022, 8, 22), std(PALETTE.whitewash));
  band2.rotation.x = Math.PI / 2; band2.position.y = 1.1; g.add(band2);
  // little heart dots around the belly
  for (let i = 0; i < 5; i++) {
    const a = -0.9 + i * 0.45;
    const hb = ball(0.045, std(PALETTE.kittyRed, { roughness: 0.6 }), Math.sin(a) * 0.36, 0.78, Math.cos(a) * 0.36, 8);
    hb.scale.set(1, 1, 0.45);
    g.add(hb);
  }
  for (const s of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 16, Math.PI * 1.1), clayDark);
    h.position.set(s * 0.2, 0.95, 0);
    h.rotation.z = -Math.PI * 0.55;            // arc spans from lower outer side, over the top, back to the neck
    if (s < 0) h.scale.x = -1;
    h.castShadow = true;
    g.add(h);
  }
  g.scale.setScalar(scale);
  return g;
}

/* Cute wall charm: concentric pink discs with a heart button and a bow on top, facing +z. */
function buildEvilEye(r = 0.15) {
  const g = new THREE.Group();
  const disc = (rad, color, z) => {
    const m = cyl(rad, rad, 0.018, std(color, { roughness: 0.45 }), 0, 0, z, 24);
    m.rotation.x = Math.PI / 2; m.castShadow = false;
    return m;
  };
  g.add(disc(r, PALETTE.hotPink, 0));
  g.add(disc(r * 0.74, PALETTE.whitewash, 0.012));
  g.add(disc(r * 0.58, 0xffb8d6, 0.024));
  g.add(disc(r * 0.4, PALETTE.kittyRed, 0.036));
  g.add(disc(r * 0.2, PALETTE.whitewash, 0.048));
  g.add(disc(r * 0.1, 0xff9ecb, 0.06));
  // little bow sitting on the top edge of the charm
  const bow = buildBow(r * 0.7, std(PALETTE.kittyRed, { roughness: 0.6 }));
  bow.position.set(0, r * 0.92, 0.05);
  g.add(bow);
  return g;
}

/* Blossom vine in a pink pot: lilac and blush leaves + candy-pink papery blooms. */
function buildBlossom(scale = 1) {
  const g = new THREE.Group();
  const pot = std(PALETTE.aegean, { roughness: 0.5 });
  g.add(cyl(0.3, 0.22, 0.5, pot, 0, 0.25, 0, 16));
  g.add(cyl(0.34, 0.32, 0.08, std(PALETTE.aegeanDeep, { roughness: 0.5 }), 0, 0.52, 0, 16));
  const leafA = std(PALETTE.lilac, { roughness: 0.92 });
  const leafB = std(PALETTE.aegeanPale, { roughness: 0.92 });
  const bloomA = std(PALETTE.hotPink, { roughness: 0.9 });
  const bloomB = std(PALETTE.kittyRed, { roughness: 0.9 });
  const stem = std(0xb98aa0, { roughness: 0.95 });
  const sprays = [[-0.25, 1.05, 0.05, 0.34], [0.2, 1.15, -0.05, 0.36], [0, 1.45, 0, 0.38], [-0.32, 1.42, -0.05, 0.28], [0.3, 1.4, 0.06, 0.28], [0.05, 1.72, 0.02, 0.26]];
  sprays.forEach(([x, y, z, r], i) => {
    g.add(ball(r * 0.95, i % 2 ? leafA : leafB, x, y, z, 12));
    const b = ball(r * 0.62, i % 2 ? bloomA : bloomB, x + (i % 2 ? 0.12 : -0.1), y + 0.1, z + 0.16, 10);
    b.scale.set(1.15, 0.8, 0.8);
    g.add(b);
    const b2 = ball(r * 0.36, bloomA, x - 0.16, y - 0.08, z + 0.22, 8);
    g.add(b2);
  });
  const s1 = cyl(0.03, 0.045, 1.0, stem, 0, 1.0, 0, 8); s1.rotation.z = 0.1; g.add(s1);
  g.scale.setScalar(scale);
  return g;
}

/* Pink bowl of strawberries and a little cupcake (kitchen counter). */
function buildLemonBowl() {
  const g = new THREE.Group();
  g.add(cyl(0.3, 0.2, 0.14, std(PALETTE.hotPink, { roughness: 0.45 }), 0, 0.07, 0, 20));
  g.add(cyl(0.26, 0.2, 0.02, std(PALETTE.whitewash), 0, 0.13, 0, 20));
  g.add(cyl(0.305, 0.305, 0.03, std(PALETTE.whitewash, { roughness: 0.6 }), 0, 0.125, 0, 20));
  // strawberries: rosy berries with minty leafy tops
  const berryMat = std(PALETTE.kittyRed, { roughness: 0.55 });
  const leafMat = std(PALETTE.mint, { roughness: 0.8 });
  for (const [x, y, z, ry] of [[-0.11, 0.22, 0.04, 0.4], [0.11, 0.22, -0.03, -0.5], [0.02, 0.24, -0.12, 1.2]]) {
    const b = ball(0.085, berryMat, x, y, z, 12);
    b.scale.set(0.95, 1.15, 0.95);
    b.rotation.y = ry;
    g.add(b);
    const lf = cone(0.06, 0.035, leafMat, x, y + 0.1, z, 6);
    lf.rotation.y = ry;
    g.add(lf);
  }
  // a tiny cupcake poking out of the bowl
  g.add(cyl(0.075, 0.06, 0.07, std(PALETTE.butter, { roughness: 0.8 }), 0.02, 0.18, 0.08, 10));
  const frost = ball(0.085, std(PALETTE.aegeanPale, { roughness: 0.7 }), 0.02, 0.25, 0.08, 10);
  frost.scale.set(1, 0.8, 1);
  g.add(frost);
  g.add(ball(0.03, berryMat, 0.02, 0.32, 0.08, 8));
  return g;
}

/* Framed picture hung flat on the back wall. */
/* Big bow: two plump loops, two little tails and a centre knot, built from soft shapes. */
function buildBow(r = 0.16, mat = null) {
  const m = mat || std(PALETTE.kittyRed, { roughness: 0.8 });
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const loop = ball(r, m, s * r * 0.85, 0, 0, 12);
    loop.scale.set(1.05, 0.72, 0.42);
    loop.rotation.z = s * 0.32;
    g.add(loop);
    const tail = ball(r * 0.42, m, s * r * 0.5, -r * 0.62, 0.01, 8);
    tail.scale.set(0.7, 1.15, 0.4);
    tail.rotation.z = s * 0.3;
    g.add(tail);
  }
  g.add(ball(r * 0.36, m, 0, 0, 0.05, 10));
  return g;
}

/* Chunky heart cushion / charm, facing +z. */
function buildHeart(size = 0.2, mat = null) {
  const m = mat || std(PALETTE.kittyRed, { roughness: 0.9 });
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const lobe = ball(size * 0.52, m, s * size * 0.34, size * 0.2, 0, 12);
    lobe.scale.set(1, 1, 0.62);
    g.add(lobe);
  }
  const tip = cone(size * 0.72, size * 0.9, m, 0, -size * 0.32, 0, 12);
  tip.rotation.x = Math.PI;
  tip.scale.set(1, 1, 0.62);
  g.add(tip);
  return g;
}

/* Round white kitty plush: head + body, pointed ears, black oval eyes, yellow oval nose,
   three whiskers a side (no mouth), a big bow on one ear and little arms and feet. */
function buildKittyPlush(scale = 1, bowColor = 0xff3d6e) {
  const g = new THREE.Group();
  const white = std(PALETTE.kittyWhite, { roughness: 0.92 });
  const eyeMat = std(0x1e161a, { roughness: 0.35 });
  const noseMat = std(0xffcf3a, { roughness: 0.5 });
  const bowMat = std(bowColor, { roughness: 0.8 });
  const whiskMat = std(0x3a2a30, { roughness: 0.6 });
  // body
  const body = ball(0.22, white, 0, 0.24, 0, 16);
  body.scale.set(1, 1.08, 0.92);
  g.add(body);
  // little arms
  for (const s of [-1, 1]) {
    const arm = ball(0.08, white, s * 0.22, 0.28, 0.05, 10);
    arm.scale.set(1.15, 0.8, 0.8);
    arm.rotation.z = s * -0.5;
    g.add(arm);
  }
  // little feet
  for (const s of [-1, 1]) {
    const foot = ball(0.085, white, s * 0.11, 0.045, 0.08, 10);
    foot.scale.set(1.05, 0.7, 1.25);
    g.add(foot);
  }
  // head
  const head = new THREE.Group();
  head.position.set(0, 0.6, 0);
  g.add(head);
  const skull = ball(0.26, white, 0, 0, 0, 18);
  skull.scale.set(1.32, 0.95, 0.92);
  head.add(skull);
  // pointed ears
  for (const s of [-1, 1]) {
    const ear = cone(0.105, 0.2, white, s * 0.24, 0.25, -0.02, 10);
    ear.rotation.z = s * -0.35;
    ear.scale.set(1, 1, 0.62);
    head.add(ear);
  }
  // oval black eyes, yellow oval nose — no mouth
  for (const s of [-1, 1]) {
    const eye = ball(0.036, eyeMat, s * 0.135, 0.02, 0.222, 10);
    eye.scale.set(0.85, 1.1, 0.5);
    head.add(eye);
  }
  const nose = ball(0.038, noseMat, 0, -0.06, 0.24, 10);
  nose.scale.set(1.25, 0.85, 0.55);
  head.add(nose);
  // three whiskers each side
  for (const s of [-1, 1]) {
    for (let k = -1; k <= 1; k++) {
      const w = box(0.13, 0.013, 0.013, whiskMat, s * 0.32, -0.045 + k * 0.05, 0.205);
      w.rotation.z = s * (-0.12 + k * 0.16);
      w.rotation.y = s * -0.25;
      head.add(w);
    }
  }
  // big bow on one ear
  const bow = buildBow(0.125, bowMat);
  bow.position.set(0.3, 0.31, 0.04);
  bow.rotation.z = -0.3;
  head.add(bow);
  g.scale.setScalar(scale);
  return g;
}

/* Tiny glossy PVC-style character figurines on a round display base — built at about 0.34 m tall so
   they read clearly as table/shelf decorations in the dollhouse rooms. */

/* Kuromi-inspired gothic-cute figurine: white body, black jester hood with two long pointed tips
   (pink pom-poms), a pink skull on the forehead, cheeky grin, pink collar cape and a little devil tail. */
function buildKuromiFigurine(scale = 1) {
  const g = new THREE.Group();
  const black = std(0x2a2230, { roughness: 0.42 });
  const white = std(0xfbf8fb, { roughness: 0.5 });
  const pink = std(0xff5fa2, { roughness: 0.5 });
  const pinkDeep = std(0xd6337a, { roughness: 0.5 });
  const lilac = std(0x9d6c9d, { roughness: 0.5 });
  const dark = std(0x1c141c, { roughness: 0.4 });
  // round display base
  g.add(cyl(0.17, 0.19, 0.035, std(0x3a2c48, { roughness: 0.45 }), 0, 0.018, 0, 22));
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.012, 6, 24), pink).translateY(0.038).rotateX(Math.PI / 2));
  // body + feet + arms
  const body = ball(0.105, white, 0, 0.15, 0, 16); body.scale.set(1, 1.08, 0.92); g.add(body);
  for (const s of [-1, 1]) {
    const foot = ball(0.048, white, s * 0.055, 0.065, 0.03, 10); foot.scale.set(1, 0.72, 1.3); g.add(foot);
    const arm = ball(0.042, white, s * 0.115, 0.165, 0.02, 10); arm.scale.set(1.15, 0.8, 0.8); arm.rotation.z = s * -0.55; g.add(arm);
  }
  // jester collar cape in pink with a scalloped edge
  const cape = cyl(0.06, 0.135, 0.075, pink, 0, 0.205, 0, 16); g.add(cape);
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.016, 6, 18), pinkDeep).translateY(0.168).rotateX(Math.PI / 2));
  g.add(ball(0.022, lilac, 0, 0.24, 0.07, 8));
  // devil tail curling out behind with a little arrow tip
  const tail1 = cyl(0.012, 0.014, 0.16, dark, 0.09, 0.12, -0.12, 8); tail1.rotation.z = -0.9; tail1.rotation.x = 0.5; g.add(tail1);
  const tailTip = cone(0.036, 0.06, dark, 0.18, 0.15, -0.16, 8); tailTip.rotation.z = 0.9; tailTip.rotation.x = 0.4; g.add(tailTip);
  // hood: black cap with two long jester points and pink pom-poms at the tips
  const hood = ball(0.152, black, 0, 0.335, -0.01, 20); hood.scale.set(1.06, 0.95, 1.0); g.add(hood);
  for (const s of [-1, 1]) {
    const pt = cone(0.05, 0.19, black, s * 0.125, 0.44, -0.01, 10);
    pt.rotation.z = s * -0.72; pt.scale.set(1, 1, 0.78); g.add(pt);
    g.add(ball(0.028, pink, s * 0.192, 0.492, -0.01, 10));
  }
  // white face
  const face = ball(0.118, white, 0, 0.312, 0.062, 18); face.scale.set(1.02, 0.9, 0.62); g.add(face);
  // pink skull badge on the forehead
  g.add(ball(0.032, pink, 0, 0.408, 0.126, 12));
  g.add(box(0.03, 0.02, 0.012, pink, 0, 0.382, 0.132));
  for (const s of [-1, 1]) g.add(ball(0.008, dark, s * 0.012, 0.41, 0.154, 6));
  // eyes, nose, cheeky grin with a tiny fang
  for (const s of [-1, 1]) { const eye = ball(0.018, dark, s * 0.045, 0.325, 0.126, 8); eye.scale.set(0.8, 1.15, 0.5); g.add(eye); }
  g.add(ball(0.013, pink, 0, 0.3, 0.133, 8));
  const grin = ball(0.035, dark, 0, 0.272, 0.122, 10); grin.scale.set(1.1, 0.5, 0.3); g.add(grin);
  const fang = cone(0.009, 0.018, white, 0.022, 0.272, 0.138, 6); fang.rotation.x = Math.PI; g.add(fang);
  g.scale.setScalar(scale);
  return g;
}

/* My Melody-inspired figurine: pink rabbit-ear hood — her right ear (viewer's left) stands up with a
   little bow at its base, the other flops down — white face with a yellow nose and a gentle smile,
   pink dress with a white collar. */
function buildMelodyFigurine(scale = 1) {
  const g = new THREE.Group();
  const hoodPink = std(0xff9ccb, { roughness: 0.5 });
  const pinkDeep = std(0xf26aa8, { roughness: 0.5 });
  const white = std(0xfbf8fb, { roughness: 0.5 });
  const dress = std(0xffb3d6, { roughness: 0.55 });
  const yellow = std(0xffcf3a, { roughness: 0.45 });
  const dark = std(0x231a20, { roughness: 0.4 });
  const red = std(0xff3d7a, { roughness: 0.5 });
  // round display base
  g.add(cyl(0.17, 0.19, 0.035, std(0xffe3ef, { roughness: 0.45 }), 0, 0.018, 0, 22));
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.012, 6, 24), pinkDeep).translateY(0.038).rotateX(Math.PI / 2));
  // little dress flaring to a white hem, white feet, white arms, round white tail
  g.add(cyl(0.07, 0.13, 0.115, dress, 0, 0.155, 0, 16));
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 6, 18), white).translateY(0.098).rotateX(Math.PI / 2));
  for (const s of [-1, 1]) {
    const foot = ball(0.046, white, s * 0.052, 0.064, 0.03, 10); foot.scale.set(1, 0.72, 1.3); g.add(foot);
    const arm = ball(0.04, white, s * 0.105, 0.18, 0.02, 10); arm.scale.set(1.15, 0.8, 0.8); arm.rotation.z = s * -0.55; g.add(arm);
  }
  g.add(ball(0.055, white, 0, 0.12, -0.1, 12));
  g.add(ball(0.02, yellow, 0, 0.215, 0.075, 8));               // tiny button brooch
  // hood (covers the whole head) with a white face opening
  const hood = ball(0.155, hoodPink, 0, 0.325, -0.005, 20); hood.scale.set(1.04, 1.0, 1.0); g.add(hood);
  const face = ball(0.118, white, 0, 0.312, 0.064, 18); face.scale.set(1.02, 0.95, 0.62); g.add(face);
  // upright ear (viewer's left, +x on the model's right side in local space is mirrored by rotation below)
  const earUp = ball(0.052, hoodPink, -0.075, 0.5, -0.01, 12); earUp.scale.set(0.78, 2.1, 0.72); earUp.rotation.z = 0.2; g.add(earUp);
  // little bow at the base of the upright ear
  const bow = new THREE.Group();
  for (const s of [-1, 1]) { const l = ball(0.032, red, s * 0.03, 0, 0, 8); l.scale.set(1.15, 0.72, 0.45); l.rotation.z = s * 0.35; bow.add(l); }
  bow.add(ball(0.018, red, 0, 0, 0.014, 8));
  bow.position.set(-0.078, 0.445, 0.055); g.add(bow);
  // floppy ear hanging down on the other side
  const earDown = ball(0.05, hoodPink, 0.155, 0.34, -0.01, 12); earDown.scale.set(0.75, 1.9, 0.72); earDown.rotation.z = -0.78; g.add(earDown);
  g.add(ball(0.048, hoodPink, 0.235, 0.25, -0.01, 10));
  // eyes, yellow nose, gentle smile
  for (const s of [-1, 1]) { const eye = ball(0.018, dark, s * 0.045, 0.325, 0.126, 8); eye.scale.set(0.8, 1.15, 0.5); g.add(eye); }
  const nose = ball(0.016, yellow, 0, 0.298, 0.134, 8); nose.scale.set(1.1, 0.85, 0.6); g.add(nose);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 5, 10, Math.PI), dark);
  smile.position.set(0, 0.284, 0.134); smile.rotation.z = Math.PI; g.add(smile);
  g.scale.setScalar(scale);
  return g;
}

function artFrame(parent, x, y, w, h, kind, frameColor = 0xffd1e3) {
  const fg = new THREE.Group();
  fg.add(box(w + 0.14, h + 0.14, 0.06, std(frameColor, { roughness: 0.8 }), 0, 0, 0));
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std(0xffffff, { map: wallArtTexture(kind), roughness: 0.88 }));
  pic.position.z = 0.04;
  fg.add(pic);
  fg.position.set(x, y, -HALF + 0.24);
  parent.add(fg);
  return fg;
}

/* Soft fabric textures for Mochi's dress-up outfits (gingham cloth, cable knit, polka dots). */
function fabricTexture(key, base, paint, rx = 4, ry = 4) {
  const tex = canvasTex(`fabric-${key}`, 128, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    paint(g, w, h);
  }).clone();
  tex.needsUpdate = true;
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  return tex;
}
function ginghamFabric(key, colA, colB) {
  return fabricTexture(`gingham-${key}`, '#fffafc', (g, w, h) => {
    const s = w / 4;
    g.fillStyle = colA; for (let i = 0; i < 4; i += 2) g.fillRect(i * s, 0, s, h);
    g.globalAlpha = 0.6; g.fillStyle = colB; for (let j = 0; j < 4; j += 2) g.fillRect(0, j * s, w, s);
    g.globalAlpha = 1;
  }, 3, 2);
}
function knitFabric(key, base, yarn) {
  return fabricTexture(`knit-${key}`, base, (g, w, h) => {
    g.strokeStyle = yarn; g.lineWidth = 3.2; g.lineCap = 'round';
    for (let x = -8; x < w + 16; x += 16) for (let y = -4; y < h + 10; y += 14) {
      g.beginPath(); g.moveTo(x, y + 2); g.quadraticCurveTo(x + 10, y + 12, x + 16, y + 2); g.stroke();
    }
    g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1.6;
    for (let x = -1; x < w + 16; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  }, 6, 2);
}
function polkaFabric(key, base, dot, n = 5) {
  return fabricTexture(`polka-${key}`, base, (g, w, h) => {
    const s = w / n;
    g.fillStyle = dot;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      g.beginPath(); g.arc(x * s + (y % 2 ? s : s * 0.5), y * s + s * 0.5, s * 0.2, 0, Math.PI * 2); g.fill();
    }
  }, 4, 2);
}

/* ---------------- furnishing texture library (room polish) ----------------
   Every helper draws into a small canvas (128-256px), caches the pixels in canvasTex, and hands back a
   repeat-wrapped clone marked userData.own so disposeGroup frees the GPU copy together with the room. */
function tiledTex(key, w, h, draw, rx = 1, ry = 1, rot = 0) {
  const t = canvasTex(key, w, h, draw).clone();
  t.needsUpdate = true;
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  if (rot) { t.center.set(0.5, 0.5); t.rotation = rot; }
  t.userData.own = true;
  return t;
}

/* Soft cloth: 'linen' crosshatch, 'boucle' nubs, 'stripes', 'ticking' fine stripes, 'quilt' diamonds
   with hearts, 'waffle' towel grid, 'terry' loops. `accent` is any CSS colour (rgba works best). */
function clothTex(key, base, accent, kind = 'linen', rx = 3, ry = 3) {
  return tiledTex(`cloth-${key}`, 128, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    if (kind === 'linen') {
      g.strokeStyle = accent; g.lineWidth = 1.4;
      for (let i = 0; i < w; i += 5) {
        g.globalAlpha = 0.55 + (i % 3) * 0.18;
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 1.5, h); g.stroke();
        g.beginPath(); g.moveTo(0, i); g.lineTo(w, i + 1.5); g.stroke();
      }
      g.globalAlpha = 0.5; g.fillStyle = '#ffffff';
      for (let i = 0; i < 26; i++) g.fillRect((i * 47) % w, (i * 29) % h, 7, 1.4);
      g.globalAlpha = 1;
    } else if (kind === 'boucle') {
      g.strokeStyle = accent; g.lineWidth = 2.4; g.lineCap = 'round';
      for (let y = 0; y < h; y += 12) for (let x = 0; x < w; x += 12) {
        const ox = (y / 12 % 2) * 6;
        g.beginPath(); g.arc(x + ox + 6, y + 6, 4.2, 0.4, 2.6); g.stroke();
        g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.arc(x + ox + 4, y + 4, 1.6, 0, Math.PI * 2); g.fill();
      }
    } else if (kind === 'stripes') {
      g.fillStyle = accent;
      for (let x = 0; x < w; x += 32) { g.fillRect(x, 0, 14, h); g.fillRect(x + 20, 0, 3, h); }
      g.fillStyle = 'rgba(255,255,255,.16)'; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 1.4, h);
    } else if (kind === 'ticking') {
      g.fillStyle = accent;
      g.fillRect(0, 10, w, 3); g.fillRect(0, 18, w, 9); g.fillRect(0, 31, w, 3);
      g.fillRect(0, 74, w, 3); g.fillRect(0, 82, w, 9); g.fillRect(0, 95, w, 3);
      g.fillStyle = 'rgba(255,255,255,.14)'; for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 1.2);
    } else if (kind === 'quilt') {
      g.strokeStyle = accent; g.lineWidth = 2;
      for (let k = -h; k < w + h; k += 32) {
        g.beginPath(); g.moveTo(k, 0); g.lineTo(k + h, h); g.stroke();
        g.beginPath(); g.moveTo(k, h); g.lineTo(k + h, 0); g.stroke();
      }
      g.fillStyle = accent;
      for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) {
        const cx = x + ((y / 32) % 2 ? 16 : 0) + 8, cy = y + 16, s = 4.6;
        g.beginPath(); g.moveTo(cx, cy + s);
        g.bezierCurveTo(cx - s * 1.6, cy - s * 0.1, cx - s * 0.9, cy - s * 1.3, cx, cy - s * 0.35);
        g.bezierCurveTo(cx + s * 0.9, cy - s * 1.3, cx + s * 1.6, cy - s * 0.1, cx, cy + s);
        g.closePath(); g.fill();
      }
    } else if (kind === 'waffle') {
      g.strokeStyle = accent; g.lineWidth = 2.2;
      for (let i = 0; i <= w; i += 10) { g.strokeRect(i, 0, 1, h); g.strokeRect(0, i, w, 1); }
      g.fillStyle = 'rgba(255,255,255,.2)';
      for (let y = 5; y < h; y += 10) for (let x = 5; x < w; x += 10) g.fillRect(x - 1.5, y - 1.5, 3, 3);
    } else if (kind === 'terry') {
      g.fillStyle = accent;
      for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) {
        g.beginPath(); g.arc(x + ((y / 8) % 2) * 4 + 2, y + 2, 2.2, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = 'rgba(255,255,255,.28)';
      for (let y = 4; y < h; y += 8) for (let x = 4; x < w; x += 8) g.fillRect(x, y, 2, 1.4);
    }
  }, rx, ry);
}

/* Painted / stained wood grain for furniture (128px, soft wavy grain + occasional knot). */
function woodGrainTex(key, base, shade, rx = 1, ry = 1) {
  return tiledTex(`grain-${key}`, 128, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 20; i++) {
      g.strokeStyle = i % 5 === 0 ? 'rgba(255,255,255,.22)' : shade;
      g.lineWidth = 0.8 + (i % 3) * 0.6;
      const y = (i * 13 + 4) % h;
      g.beginPath(); g.moveTo(0, y);
      g.bezierCurveTo(w * 0.3, y + Math.sin(i * 1.7) * 5, w * 0.65, y - Math.cos(i * 2.3) * 5, w, y + Math.sin(i * 3.1) * 3);
      g.stroke();
    }
    for (let k = 0; k < 2; k++) {
      const kx = 28 + k * 62, ky = 40 + k * 46;
      for (let r = 7; r > 0; r -= 2.4) {
        g.strokeStyle = shade; g.lineWidth = 1.3;
        g.beginPath(); g.ellipse(kx, ky, r * 0.62, r, 0.3, 0, Math.PI * 2); g.stroke();
      }
    }
  }, rx, ry);
}

/* Veined marble slab (vanity tops, basins, trims). */
function marbleTex(key, base, vein, blush, rx = 1, ry = 1) {
  return tiledTex(`marble-${key}`, 192, 192, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) {
      const y0 = (i * 37 + 14) % h;
      g.strokeStyle = i % 3 === 2 ? blush : vein; g.lineWidth = i % 3 === 0 ? 2.4 : 1.2;
      g.globalAlpha = 0.55;
      g.beginPath(); g.moveTo(-4, y0);
      g.bezierCurveTo(w * 0.25, y0 + 26 * Math.sin(i * 2.1), w * 0.6, y0 - 30 * Math.cos(i * 1.7), w + 4, y0 + 14 * Math.sin(i));
      g.stroke();
    }
    g.globalAlpha = 0.35;
    for (let i = 0; i < 5; i++) {
      g.strokeStyle = blush; g.lineWidth = 0.8;
      const x = (i * 43 + 20) % w;
      g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 16, h * 0.3, x - 14, h * 0.6, x + 8, h); g.stroke();
    }
    g.globalAlpha = 1;
  }, rx, ry);
}

/* Wicker / rattan basket weave (baskets, planters, mats). */
function weaveTexture(key, base, hi, lo, rx = 1, ry = 1) {
  return tiledTex(`weave-${key}`, 128, 128, (g, w, h) => {
    g.fillStyle = lo; g.fillRect(0, 0, w, h);
    const cw = 16, ch = 12;
    for (let r = 0; r < h / ch; r++) for (let c = -1; c < w / cw + 1; c++) {
      const x = c * cw + (r % 2 ? cw / 2 : 0), y = r * ch;
      g.fillStyle = r % 2 ? base : hi;
      g.beginPath(); g.ellipse(x + cw / 2, y + ch / 2, cw * 0.44, ch * 0.4, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(90,50,60,.30)'; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(x + 1, y + ch / 2); g.lineTo(x + cw - 1, y + ch / 2); g.stroke();
    }
  }, rx, ry);
}

/* Painted beadboard wainscot: vertical tongue-and-groove boards with soft shadows. */
function beadboardTexture(key, base, groove, hi, rx = 1, ry = 1) {
  return tiledTex(`bead-${key}`, 128, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 16) {
      g.fillStyle = hi; g.fillRect(i + 2, 0, 3, h);
      g.fillStyle = groove; g.fillRect(i, 0, 2, h);
      g.fillStyle = 'rgba(0,0,0,.045)'; g.fillRect(i + 15, 0, 1.5, h);
    }
  }, rx, ry);
}

/* Framed sign / plaque lettering drawn on a canvas (shared, no repeat). */
function signTexture(key, text, { bg = '#fff5fa', fg = '#c8447a', accent = '#ff8fbd', border = '#ffc4da' } = {}) {
  return canvasTex(`sign-${key}`, 256, 128, (g, w, h) => {
    g.fillStyle = border; g.fillRect(0, 0, w, h);
    g.fillStyle = bg; g.fillRect(7, 7, w - 14, h - 14);
    // plank lines
    g.fillStyle = 'rgba(120,70,90,.10)'; g.fillRect(7, h * 0.34, w - 14, 2); g.fillRect(7, h * 0.68, w - 14, 2);
    // dotted stitch border
    g.fillStyle = accent;
    for (let x = 16; x < w - 12; x += 12) { g.beginPath(); g.arc(x, 15, 2.2, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(x, h - 15, 2.2, 0, Math.PI * 2); g.fill(); }
    for (let y = 27; y < h - 20; y += 12) { g.beginPath(); g.arc(15, y, 2.2, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(w - 15, y, 2.2, 0, Math.PI * 2); g.fill(); }
    // text (longer phrases step down in size so they stay inside the dotted border)
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    const fs = text.length > 14 ? 28 : text.length > 11 ? 36 : 48;
    g.font = `700 ${fs}px Georgia, "Times New Roman", serif`;
    g.fillText(text, w / 2, h / 2 + 3);
    // tiny hearts either side of the lettering (short signs only, so they never crowd long wording)
    if (fs === 48) {
      g.fillStyle = accent;
      const heart = (hx, hy, s) => {
        g.beginPath(); g.moveTo(hx, hy + s);
        g.bezierCurveTo(hx - s * 1.6, hy - s * 0.1, hx - s * 0.9, hy - s * 1.3, hx, hy - s * 0.35);
        g.bezierCurveTo(hx + s * 0.9, hy - s * 1.3, hx + s * 1.6, hy - s * 0.1, hx, hy + s);
        g.closePath(); g.fill();
      };
      heart(30, h * 0.5, 6); heart(w - 30, h * 0.5, 6);
    }
  });
}

/* Decorative ceramic plate face: rings, petal scallops, radial dots and a heart centrepiece. */
function plateTexture(key, c1, c2, c3, style = 'hearts') {
  return canvasTex(`plate-${key}`, 128, 128, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    g.fillStyle = c1; g.beginPath(); g.arc(cx, cy, 64, 0, Math.PI * 2); g.fill();
    g.strokeStyle = c2; g.lineWidth = 7; g.beginPath(); g.arc(cx, cy, 56, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = c1; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 48, 0, Math.PI * 2); g.stroke();
    g.fillStyle = c2;
    if (style === 'hearts') {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2, x = cx + Math.cos(a) * 38, y = cy + Math.sin(a) * 38;
        g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2);
        const s = 6; g.beginPath(); g.moveTo(0, s);
        g.bezierCurveTo(-s * 1.6, -s * 0.1, -s * 0.9, -s * 1.3, 0, -s * 0.35);
        g.bezierCurveTo(s * 0.9, -s * 1.3, s * 1.6, -s * 0.1, 0, s); g.closePath(); g.fill();
        g.restore();
      }
    } else if (style === 'petals') {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        g.beginPath(); g.ellipse(cx + Math.cos(a) * 37, cy + Math.sin(a) * 37, 8, 4, a, 0, Math.PI * 2); g.fill();
      }
    } else {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        g.beginPath(); g.arc(cx + Math.cos(a) * 39, cy + Math.sin(a) * 39, 3.6, 0, Math.PI * 2); g.fill();
      }
    }
    g.fillStyle = c3; g.beginPath(); g.arc(cx, cy, 22, 0, Math.PI * 2); g.fill();
    g.fillStyle = c1;
    const s = 11;
    g.beginPath(); g.moveTo(cx, cy + s);
    g.bezierCurveTo(cx - s * 1.5, cy - s * 0.05, cx - s * 0.85, cy - s * 1.25, cx, cy - s * 0.3);
    g.bezierCurveTo(cx + s * 0.85, cy - s * 1.25, cx + s * 1.5, cy - s * 0.05, cx, cy + s);
    g.closePath(); g.fill();
  });
}

/* Small illustrated postcard / pinned note. */
function postcardTexture(key, kind = 'heart', bg = '#fff5fa', ink = '#ff5fa2') {
  return canvasTex(`postcard-${key}`, 96, 72, (g, w, h) => {
    g.fillStyle = '#fffdf8'; g.fillRect(0, 0, w, h);
    g.fillStyle = bg; g.fillRect(5, 5, w - 10, h - 10);
    g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 3; g.lineJoin = 'round'; g.lineCap = 'round';
    const cx = w / 2, cy = h / 2;
    if (kind === 'heart') {
      const s = 13; g.beginPath(); g.moveTo(cx, cy + s);
      g.bezierCurveTo(cx - s * 1.5, cy - s * 0.05, cx - s * 0.85, cy - s * 1.3, cx, cy - s * 0.3);
      g.bezierCurveTo(cx + s * 0.85, cy - s * 1.3, cx + s * 1.5, cy - s * 0.05, cx, cy + s);
      g.closePath(); g.fill();
    } else if (kind === 'kitty') {
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(cx, cy + 2, 19, 15, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 16, cy - 6); g.lineTo(cx + s * 15, cy - 22); g.lineTo(cx + s * 4, cy - 13); g.closePath(); g.fillStyle = '#ffffff'; g.fill(); g.stroke(); }
      g.fillStyle = '#3a2438'; g.beginPath(); g.arc(cx - 7, cy, 2.2, 0, Math.PI * 2); g.arc(cx + 7, cy, 2.2, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffcf3a'; g.beginPath(); g.ellipse(cx, cy + 5, 3, 2, 0, 0, Math.PI * 2); g.fill();
    } else if (kind === 'flower') {
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.ellipse(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10, 7, 5, a, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#ffe680'; g.beginPath(); g.arc(cx, cy, 6, 0, Math.PI * 2); g.fill(); g.stroke();
      g.strokeStyle = '#7fbf9a'; g.beginPath(); g.moveTo(cx, cy + 18); g.lineTo(cx, h - 8); g.stroke();
    } else if (kind === 'cupcake') {
      g.fillStyle = '#f2c58f'; g.beginPath(); g.moveTo(cx - 12, cy + 2); g.lineTo(cx + 12, cy + 2); g.lineTo(cx + 8, cy + 20); g.lineTo(cx - 8, cy + 20); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#ffb8d6'; g.beginPath(); g.arc(cx - 7, cy, 8, 0, Math.PI * 2); g.arc(cx + 7, cy, 8, 0, Math.PI * 2); g.arc(cx, cy - 7, 9, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ff5fa2'; g.beginPath(); g.arc(cx, cy - 16, 3.4, 0, Math.PI * 2); g.fill();
    } else {
      g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 7 : 17; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
      g.closePath(); g.fill();
    }
  });
}

/* Note paper for the pinboard: ruled lines + optional little doodle. */
function noteTexture(key, bg = '#fff7c8', ink = '#b06b8f', kind = 'lines') {
  return canvasTex(`note-${key}`, 64, 64, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(140,90,110,.28)'; g.lineWidth = 1;
    for (let y = 36; y < h - 6; y += 8) { g.beginPath(); g.moveTo(8, y); g.lineTo(w - 8, y); g.stroke(); }
    g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = 2;
    if (kind === 'heart') {
      const cx = w / 2, cy = 22, s = 9; g.beginPath(); g.moveTo(cx, cy + s);
      g.bezierCurveTo(cx - s * 1.6, cy - s * 0.1, cx - s * 0.9, cy - s * 1.3, cx, cy - s * 0.35);
      g.bezierCurveTo(cx + s * 0.9, cy - s * 1.3, cx + s * 1.6, cy - s * 0.1, cx, cy + s); g.closePath(); g.fill();
    } else if (kind === 'star') {
      g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 5 : 12; g.lineTo(w / 2 + Math.cos(a) * rr, 22 + Math.sin(a) * rr); }
      g.closePath(); g.fill();
    } else {
      g.fillRect(10, 12, w - 20, 3); g.fillRect(10, 20, w - 34, 3); g.fillRect(10, 28, w - 26, 3);
    }
  });
}

/* Round clock face with 12 tick dots and little heart hour markers at 12/3/6/9. */
function clockFaceTexture(key, bg = '#fffaf4', ink = '#8a4b78', accent = '#ff5fa2') {
  return canvasTex(`clockface-${key}`, 128, 128, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    g.fillStyle = bg; g.beginPath(); g.arc(cx, cy, 62, 0, Math.PI * 2); g.fill();
    g.strokeStyle = accent; g.lineWidth = 2;
    g.beginPath(); g.arc(cx, cy, 57, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, big = i % 3 === 0;
      g.fillStyle = big ? accent : ink;
      g.beginPath(); g.arc(cx + Math.sin(a) * 46, cy - Math.cos(a) * 46, big ? 4.2 : 2.2, 0, Math.PI * 2); g.fill();
    }
  });
}

/* Cat tree shaped like a tiny kitty house: white walls, pink roof and pink door. */
function buildCatTree() {
  const g = new THREE.Group();
  const white = std(PALETTE.whitewash, { roughness: 0.92 });
  const blue = std(PALETTE.aegean, { roughness: 0.8 });
  const blueDeep = std(PALETTE.aegeanDeep, { roughness: 0.8 });
  const sisal = std(0xf6dfe8, { roughness: 0.98 });
  g.add(cyl(0.3, 0.34, 0.14, blueDeep, 0, 0.07, 0, 16));
  g.add(cyl(0.09, 0.09, 2.2, sisal, 0, 1.1, 0, 12));
  g.add(box(0.92, 0.1, 0.82, blue, 0.18, 0.66, 0.06));
  g.add(box(0.84, 0.09, 0.74, blue, -0.14, 1.42, -0.1));
  // little house cubby
  const house = new THREE.Group();
  house.add(box(0.78, 0.62, 0.72, white, 0, 0, 0));
  const roof = cone(0.62, 0.3, blue, 0, 0.46, 0, 4);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1, 1, 0.92);
  house.add(roof);
  house.add(box(0.3, 0.4, 0.05, blueDeep, 0, -0.08, 0.37));          // arched pink door
  const arch = cyl(0.15, 0.15, 0.05, blueDeep, 0, 0.12, 0.37, 16);
  arch.rotation.x = Math.PI / 2;
  house.add(arch);
  house.add(ball(0.03, std(PALETTE.brass, { metalness: 0.4, roughness: 0.4 }), 0.1, -0.08, 0.41, 8));
  house.position.set(0.1, 1.78, 0.02);                 // seated on the second platform (not floating above it)
  house.rotation.y = 0.25;
  g.add(house);
  // hanging pom-pom toy (blue + white) on a cord from the roof of the little house
  const pom = ball(0.11, std(PALETTE.blossom), 0.62, 1.16, 0.2);
  g.add(pom);
  g.add(cyl(0.012, 0.012, 1.34, std(PALETTE.driftwood), 0.62, 1.92, 0.2, 6));
  g.add(ball(0.03, std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 }), 0.62, 2.59, 0.2, 8));
  // a second sisal-wrapped ramp, tilted from the platform down to the floor
  const ramp = box(0.16, 0.05, 0.66, blueDeep, 0.55, 0.72, 0.14, 0.2);
  ramp.rotation.x = -0.9;
  g.add(ramp);
  g.userData.pom = pom;
  return g;
}

/* Retro turntable on a little mid-century console: wooden legs, white cabinet with a pink speaker door,
   a metal platter with a grooved record (userData.disc spins), a brass tonearm and a few record sleeves. */
function buildVinyl() {
  const g = new THREE.Group();
  const wood = std(PALETTE.oliveWood, { roughness: 0.72 });
  const woodLight = std(0xf0b8d0, { roughness: 0.75 });
  const white = std(PALETTE.whitewash, { roughness: 0.55 });
  const blue = std(PALETTE.aegean, { roughness: 0.5 });
  const blueDeep = std(PALETTE.aegeanDeep, { roughness: 0.52 });
  const brass = std(PALETTE.brass, { metalness: 0.55, roughness: 0.3 });
  const chrome = std(0xd7dde2, { metalness: 0.65, roughness: 0.22 });
  const dark = std(0x2b2327, { roughness: 0.5 });
  const cream = std(0xfff2f8, { roughness: 0.8 });

  // four tapered legs with brass feet + a low shelf between them
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    g.add(cyl(0.034, 0.05, 0.3, wood, sx * 0.5, 0.17, sz * 0.24, 10));
    g.add(cyl(0.03, 0.036, 0.04, brass, sx * 0.5, 0.02, sz * 0.24, 10));
  }
  g.add(box(1.1, 0.045, 0.54, wood, 0, 0.33, 0));
  // a couple of record sleeves stacked on the shelf
  g.add(box(0.36, 0.04, 0.36, std(PALETTE.terracotta, { roughness: 0.8 }), -0.28, 0.37, 0.02, 0.12));
  g.add(box(0.34, 0.03, 0.34, cream, -0.26, 0.405, 0.0, -0.1));
  g.add(cyl(0.15, 0.15, 0.026, dark, -0.26, 0.433, 0.0, 20));
  g.add(cyl(0.06, 0.06, 0.03, std(PALETTE.lemon), -0.26, 0.436, 0.0, 14));
  g.add(box(0.32, 0.05, 0.3, blueDeep, 0.22, 0.38, 0.0));
  // the cabinet
  g.add(box(1.2, 0.42, 0.62, white, 0, 0.56, 0));
  g.add(box(1.22, 0.035, 0.64, blueDeep, 0, 0.385, 0));                       // pink base trim
  // pink speaker door on the left with cream grille slats and a brass knob
  g.add(box(0.62, 0.35, 0.03, blue, -0.26, 0.565, 0.315));
  g.add(box(0.66, 0.025, 0.035, brass, -0.26, 0.75, 0.32));
  g.add(box(0.66, 0.025, 0.035, brass, -0.26, 0.385, 0.32));
  for (let i = 0; i < 5; i++) g.add(box(0.46, 0.02, 0.02, cream, -0.29, 0.46 + i * 0.05, 0.335));
  g.add(ball(0.035, brass, 0.005, 0.565, 0.345, 10));
  // right drawer panel + knob, and a small stack of cassettes / a brass plate
  g.add(box(0.46, 0.3, 0.03, std(0xe9dfcb, { roughness: 0.7 }), 0.32, 0.56, 0.315));
  g.add(ball(0.032, brass, 0.32, 0.56, 0.345, 10));
  g.add(box(0.2, 0.07, 0.012, brass, 0.32, 0.67, 0.334));
  // wooden top with a cream inlay
  g.add(box(1.3, 0.055, 0.7, wood, 0, 0.8, 0));
  g.add(box(1.2, 0.016, 0.6, cream, 0, 0.832, 0));
  // platter + the spinning record
  g.add(cyl(0.305, 0.305, 0.028, chrome, -0.2, 0.855, -0.02, 34));
  const disc = new THREE.Group();
  disc.add(cyl(0.275, 0.275, 0.02, std(0x1c171a, { roughness: 0.32, metalness: 0.15 }), 0, 0, 0, 36));
  for (const r of [0.245, 0.215, 0.185]) disc.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 6, 34), std(0x3b3238, { roughness: 0.3, metalness: 0.2 })).translateY(0.012).rotateX(Math.PI / 2));
  disc.add(cyl(0.098, 0.098, 0.024, std(PALETTE.terracotta, { roughness: 0.6 }), 0, 0.002, 0, 22));
  disc.add(cyl(0.07, 0.07, 0.027, std(PALETTE.lemon, { roughness: 0.6 }), 0, 0.003, 0, 20));
  disc.add(new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.008, 6, 22), cream).translateY(0.016).rotateX(Math.PI / 2));
  disc.add(cyl(0.014, 0.014, 0.075, brass, 0, 0.03, 0, 8));                    // spindle
  disc.position.set(-0.2, 0.884, -0.02);
  g.add(disc);
  // brass tonearm: pivot, counterweight, arm tube, headshell and stylus
  g.add(cyl(0.062, 0.072, 0.065, brass, 0.36, 0.875, -0.22, 14));
  g.add(cyl(0.03, 0.03, 0.09, brass, 0.36, 0.94, -0.22, 10));
  const armAngle = -0.95;
  const arm = new THREE.Group();
  arm.add(box(0.028, 0.028, 0.44, chrome, 0, 0, 0.2));
  arm.add(cyl(0.042, 0.042, 0.085, dark, 0, 0, -0.045, 12).rotateX(Math.PI / 2));   // counterweight
  arm.add(box(0.075, 0.03, 0.1, brass, 0, -0.012, 0.41));                            // headshell
  arm.add(box(0.03, 0.022, 0.05, dark, 0, -0.032, 0.43));                            // cartridge
  arm.add(ball(0.013, chrome, 0, -0.048, 0.445, 6));                                 // stylus
  arm.position.set(0.36, 0.95, -0.22);
  arm.rotation.y = armAngle; arm.rotation.x = -0.03;
  g.add(arm);
  g.add(cyl(0.016, 0.02, 0.09, brass, 0.3, 0.88, 0.17, 8));                          // arm rest
  // speed knob, volume knob and a little brass plaque on the top
  for (const [kx, kz, kc] of [[0.46, 0.23, dark], [0.3, 0.26, brass]]) {
    g.add(cyl(0.042, 0.048, 0.04, kc, kx, 0.86, kz, 14));
    g.add(box(0.012, 0.012, 0.06, cream, kx, 0.884, kz));
  }
  g.add(box(0.16, 0.012, 0.05, brass, 0.38, 0.846, 0.14));
  // record sleeves leaning on the back-left corner (inside the cat's keep-clear radius)
  const sleeveA = new THREE.Group();
  sleeveA.add(box(0.4, 0.4, 0.024, blue, 0, 0, 0));
  sleeveA.add(cyl(0.11, 0.11, 0.027, cream, 0, 0, 0, 20));
  sleeveA.add(cyl(0.04, 0.04, 0.03, std(PALETTE.terracotta), 0, 0, 0, 14));
  sleeveA.position.set(-0.68, 0.2, -0.2); sleeveA.rotation.set(0.06, 0.5, 0.2);
  g.add(sleeveA);
  const sleeveB = new THREE.Group();
  sleeveB.add(box(0.38, 0.38, 0.024, std(PALETTE.terracottaLight, { roughness: 0.8 }), 0, 0, 0));
  sleeveB.add(box(0.38, 0.09, 0.028, cream, 0, 0.09, 0));
  sleeveB.position.set(-0.62, 0.19, -0.14); sleeveB.rotation.set(0.14, 0.9, 0.12);
  g.add(sleeveB);
  g.userData.disc = disc;
  return g;
}

function buildFiddle() {
  const g = new THREE.Group();
  // pink glazed pot
  g.add(cyl(0.28, 0.2, 0.42, std(PALETTE.aegean, { roughness: 0.45 }), 0, 0.21, 0, 16));
  g.add(cyl(0.31, 0.3, 0.07, std(PALETTE.aegeanDeep, { roughness: 0.45 }), 0, 0.44, 0, 16));
  g.add(cyl(0.26, 0.26, 0.02, std(0x7a4f5e, { roughness: 1 }), 0, 0.45, 0, 14));
  g.add(cyl(0.045, 0.055, 1.5, std(0xc99ab0), 0, 1.16, 0, 8));
  const leafMat = std(PALETTE.oliveDark, { roughness: 0.88 });
  const leafLight = std(PALETTE.leaf, { roughness: 0.88 });
  const leafGeo = new THREE.SphereGeometry(0.32, 12, 10);
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Mesh(leafGeo, i % 2 ? leafMat : leafLight);
    const a = (i / 7) * Math.PI * 2 + 0.4;
    leaf.position.set(Math.cos(a) * 0.3, 1.38 + (i % 3) * 0.28, Math.sin(a) * 0.3);
    leaf.scale.set(1.15, 0.4, 0.85);
    leaf.rotation.set(0.2, a, 0.7);
    leaf.castShadow = true;
    g.add(leaf);
  }
  return g;
}

function buildWindowPerch() {
  const g = new THREE.Group();
  g.add(box(1.56, 0.1, 0.64, std(PALETTE.aegeanDeep, { roughness: 0.8 }), 0, 0, 0));
  g.add(box(1.42, 0.16, 0.5, std(PALETTE.whitewash, { roughness: 0.96 }), 0, 0.12, 0.02));
  g.add(box(1.42, 0.03, 0.1, std(PALETTE.aegean, { roughness: 0.95 }), 0, 0.205, 0.02));
  g.add(box(1.42, 0.42, 0.07, std(PALETTE.whitewash, { roughness: 0.96 }), 0, 0.3, -0.24));
  g.add(box(1.42, 0.05, 0.09, std(PALETTE.aegean, { roughness: 0.95 }), 0, 0.47, -0.24));
  return g;
}

/* Cat daybed: white base, pink-and-white striped mattress, heart charm. */
function buildCloudBed() {
  const g = new THREE.Group();
  const white = std(0xffffff, { roughness: 0.98, map: clothTex('cldbed-white', '#fffafc', 'rgba(224,196,210,.5)', 'linen', 3, 3) });
  const band = std(0xffffff, { roughness: 0.96, map: clothTex('cldbed-band', '#ffb0d0', 'rgba(255,255,255,.45)', 'linen', 1, 2) });
  const piping = std(PALETTE.hotPink, { roughness: 0.85 });
  // grained berry-pink base with cream corner blocks
  g.add(box(2.44, 0.22, 1.74, std(0xffffff, { roughness: 0.84, map: woodGrainTex('cldbed-base', '#f26aa6', 'rgba(178,62,120,.4)', 2, 1) }), 0, 0.11, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.14, 0.24, 0.14, std(PALETTE.whitewash, { roughness: 0.8 }), sx * 1.16, 0.12, sz * 0.81));
  // striped mattress: alternating pink and white cloth bands with a piped seam round the edge
  for (let i = 0; i < 6; i++) {
    g.add(box(0.4, 0.14, 1.62, i % 2 ? white : band, -1.0 + i * 0.4, 0.29, 0));
  }
  for (const sz of [-1, 1]) g.add(rod([-1.2, 0.29, sz * 0.812], [1.2, 0.29, sz * 0.812], 0.016, piping, 6));
  for (const sx of [-1, 1]) g.add(rod([sx * 1.202, 0.29, -0.81], [sx * 1.202, 0.29, 0.81], 0.016, piping, 6));
  // ticking-striped bolster pillow with piped ends and a small heart tag
  const bolster = cyl(0.17, 0.17, 1.5, std(0xffffff, { roughness: 0.97, map: clothTex('cldbed-bolster', '#fffafc', 'rgba(255,95,162,.42)', 'ticking', 3, 1) }), -1.02, 0.44, 0, 16);
  bolster.rotation.x = Math.PI / 2;
  g.add(bolster);
  for (const ez of [-0.75, 0.75]) {
    const cap = cyl(0.085, 0.085, 0.035, std(PALETTE.aegeanLight, { roughness: 0.9 }), -1.02, 0.44, ez, 12);
    cap.rotation.x = Math.PI / 2; g.add(_small(cap));
  }
  const tag = buildHeart(0.07, std(PALETTE.hotPink, { roughness: 0.8 }));
  tag.position.set(-1.02, 0.56, 0.34); g.add(tag);
  // hanging heart charm
  g.add(cyl(0.01, 0.01, 0.5, std(PALETTE.driftwood), 0.86, 0.85, 0.52, 6));
  const eye = buildEvilEye(0.13);
  eye.position.set(0.86, 0.52, 0.52);
  g.add(eye);
  return g;
}

function buildFairyLights() {
  const g = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    pts.push(new THREE.Vector3(-3.6 + t * 7.0, 3.02 - Math.sin(t * Math.PI) * 0.3, -4.42));
  }
  const wire = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xd98fae }));
  g.add(wire);
  const bulbs = [];
  const bulbMat = std(0xfff1c8, { emissive: 0xffc46a, ei: 2.2 });
  const beadA = std(PALETTE.aegean, { roughness: 0.4 });
  const beadB = std(PALETTE.whitewash, { roughness: 0.4 });
  pts.forEach((p, i) => {
    if (i % 2) {
      // alternating pink beads
      g.add(ball(0.05, beadA, p.x, p.y - 0.07, p.z + 0.02, 8));
      g.add(ball(0.028, beadB, p.x, p.y - 0.07, p.z + 0.06, 8));
      return;
    }
    const b = ball(0.065, bulbMat, p.x, p.y - 0.07, p.z + 0.02, 8);
    b.castShadow = false;
    g.add(b);
    bulbs.push(b);
  });
  g.userData.bulbs = bulbs;
  return g;
}

/* ---------------- wall decor builders (shared hoarding pass) ----------------
   Every builder returns a Group whose back sits on the wall plane z = 0 and whose face looks towards +z.
   Back-wall mounting: position.z = -HALF + 0.19. Left-wall mounting: rotation.y = Math.PI/2,
   position.x = -HALF + 0.19 (local +x then runs towards the back of the room). */

/* Thin rod between two points: cords, strings, pegs, stems. */
function rod(a, b, r, mat, seg = 6) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const len = va.distanceTo(vb);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), mat);
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  m.castShadow = false;
  return m;
}
const _small = (m) => { m.castShadow = false; return m; };

/* Trailing plant in a macrame hanger. Origin = the hook on the wall; pot sits ~0.5 below, vines trail ~1.3. */
function buildTrailingPlant(scale = 1, potColor = 0xff8fbd, leafColor = 0x7fcfa6, seed = 0) {
  const g = new THREE.Group();
  const brass = std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 });
  const cord = std(0xfff3e6, { roughness: 0.95 });
  const potMat = std(potColor, { roughness: 0.42 });
  const potDeep = std(potColor, { roughness: 0.5 }); potDeep.color.multiplyScalar(0.86);
  const soil = std(0x6a4a58, { roughness: 1 });
  const leafA = std(leafColor, { roughness: 0.88 });
  const leafB = std(0xa8e6c4, { roughness: 0.9 });
  const leafC = std(leafColor, { roughness: 0.85 }); leafC.color.multiplyScalar(0.82);
  const potZ = 0.17;
  g.add(_small(ball(0.032, brass, 0, 0.0, 0.03, 8)));
  // four macrame cords from the hook down to the pot rim
  for (const [sx, dz] of [[-1, -0.1], [1, -0.1], [-1, 0.11], [1, 0.11]]) {
    g.add(rod([0, -0.02, 0.04], [sx * 0.165, -0.36, potZ + dz], 0.011, cord, 5));
  }
  // little knot bead where the cords meet
  g.add(_small(ball(0.035, std(0xfff5fa, { roughness: 0.9 }), 0, -0.12, potZ + 0.02, 8)));
  // glazed pot + rolled rim + soil + saucer lip
  const pot = cyl(0.175, 0.125, 0.27, potMat, 0, -0.5, potZ, 18); g.add(pot);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.028, 8, 22), potDeep); rim.rotation.x = Math.PI / 2; rim.position.set(0, -0.37, potZ); g.add(rim);
  g.add(_small(cyl(0.15, 0.15, 0.02, soil, 0, -0.365, potZ, 14)));
  for (const a of [-0.9, 0, 0.9]) g.add(_small(ball(0.024, std(0xfff5fa, { roughness: 0.7 }), Math.sin(a) * 0.152, -0.52 + Math.abs(a) * 0.02, potZ + Math.cos(a) * 0.15, 8)));
  for (const s of [-1, 1]) g.add(rod([s * 0.066, -0.34, potZ + 0.1], [s * 0.152, -0.36, potZ + 0.02], 0.008, cord, 5));
  // leafy crown spilling over the rim (three tones, layered)
  const puffs = [[-0.14, -0.3, 0.12, 0.11], [-0.02, -0.24, 0.1, 0.13], [0.13, -0.29, 0.13, 0.11], [0.04, -0.31, 0.26, 0.1], [-0.09, -0.33, 0.25, 0.085], [0.16, -0.34, 0.22, 0.08]];
  puffs.forEach(([x, y, z, r], i) => {
    const p = ball(r, i % 3 === 0 ? leafA : i % 3 === 1 ? leafB : leafC, x, y, z, 10);
    p.scale.set(1.1, 0.82, 0.9); p.rotation.y = i * 0.8; g.add(p);
  });
  // trailing vines: each is two thin curved rods + alternating leaves + a little heart bud at the tip
  const vines = [
    { x: -0.19, dx: -0.08, len: 0.98, ph: 0.3 }, { x: -0.1, dx: -0.03, len: 1.24, ph: 1.4 },
    { x: 0.03, dx: 0.04, len: 1.34, ph: 2.5 }, { x: 0.14, dx: 0.07, len: 1.1, ph: 0.9 }, { x: 0.2, dx: 0.06, len: 0.84, ph: 3.3 },
  ];
  const budA = std(0xff7fb4, { roughness: 0.7 }), budB = std(0xffffff, { roughness: 0.7 });
  vines.forEach((v, vi) => {
    const z0 = potZ + 0.09 + (vi % 2) * 0.04;
    const mid = [v.x + v.dx * 0.5 + Math.sin(v.ph) * 0.03, -0.36 - v.len * 0.5, z0 + 0.05];
    const tip = [v.x + v.dx + Math.sin(v.ph + 1.2) * 0.05, -0.36 - v.len, z0 + 0.03 + Math.cos(v.ph) * 0.03];
    g.add(rod([v.x, -0.34, z0], mid, 0.011, leafC, 5));
    g.add(rod(mid, tip, 0.009, leafC, 5));
    const n = Math.round(v.len / 0.125);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.6) / n;
      const lx = (v.x + v.dx * t + Math.sin(v.ph + t * 2.2) * 0.05) + (i % 2 ? 0.062 : -0.062);
      const ly = -0.38 - t * v.len;
      const lf = ball(0.058 - (i / n) * 0.012, i % 3 === 0 ? leafB : i % 3 === 1 ? leafA : leafC, lx, ly, z0 + 0.035 + (i % 2) * 0.02, 8);
      lf.scale.set(1.05, 0.82, 0.5); lf.rotation.z = (i % 2 ? -0.7 : 0.7) + seed; g.add(_small(lf));
    }
    const bud = ball(0.04, vi % 2 ? budA : budB, tip[0], tip[1] - 0.03, tip[2] + 0.02, 8);
    bud.scale.set(1, 1.15, 0.7); g.add(_small(bud));
  });
  g.scale.setScalar(scale);
  return g;
}

/* Knotted macrame wall hanging on a wooden dowel. Origin = dowel centre; hangs down `len`. */
function buildMacrameHanging(width = 0.56, len = 0.9) {
  const g = new THREE.Group();
  const dowel = std(0xd9a08a, { roughness: 0.85 });
  const cord = std(0xfff3e8, { roughness: 0.96 });
  const cordShade = std(0xf1d8d0, { roughness: 0.96 });
  const bead = std(0xffb8d6, { roughness: 0.55 });
  const brass = std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 });
  g.add(_small(ball(0.03, brass, 0, 0.27, 0.03, 8)));
  for (const s of [-1, 1]) g.add(rod([0, 0.25, 0.04], [s * (width / 2 - 0.03), 0.02, 0.03], 0.01, cord, 5));
  const bar = cyl(0.035, 0.035, width + 0.1, dowel, 0, 0, 0.045, 10); bar.rotation.z = Math.PI / 2; g.add(bar);
  for (const s of [-1, 1]) g.add(_small(ball(0.045, dowel, s * (width / 2 + 0.05), 0, 0.045, 8)));
  // woven backing cloth
  const weave = woodGrainTex('macrame', '#fff3e8', 'rgba(196,150,140,.35)', 1, 3);
  const panelW = width * 0.86, panelH = len * 0.72;
  g.add(_small(box(panelW, panelH, 0.022, std(0xffffff, { map: weave, roughness: 0.96 }), 0, -0.05 - panelH / 2, 0.03)));
  // hanging cords down both sides
  for (const s of [-1, 1]) g.add(rod([s * (width / 2 - 0.02), -0.02, 0.05], [s * (width / 2 - 0.06), -len * 0.82, 0.07], 0.011, cordShade, 5));
  // diamond of knots: rows narrow then widen
  const knots = [];
  for (let row = 0; row < 7; row++) {
    const cols = [5, 4, 5, 4, 3, 2, 1][row];
    for (let c = 0; c < cols; c++) {
      const x = (c - (cols - 1) / 2) * (panelW * 0.8 / Math.max(1, cols - 0.2));
      knots.push([x, -0.1 - row * (panelH * 0.8 / 7), 0.07]);
    }
  }
  knots.forEach(([x, y, z], i) => {
    const k = ball(0.036, i % 4 === 0 ? bead : i % 2 ? cord : cordShade, x, y, z, 8);
    k.scale.set(1.1, 0.82, 0.55);
    g.add(_small(k));
  });
  // center heart charm on a short cord
  const heart = buildHeart(0.075, std(PALETTE.hotPink, { roughness: 0.8 }));
  heart.position.set(0, -0.05 - panelH - 0.02, 0.06);
  g.add(heart);
  g.add(rod([0, -0.05 - panelH * 0.86, 0.06], [0, -0.05 - panelH, 0.06], 0.009, cord, 5));
  // fringe tassels
  for (let i = 0; i < 9; i++) {
    const fx = -panelW / 2 + 0.03 + i * (panelW - 0.06) / 8, fl = 0.2 + (i % 3) * 0.035;
    g.add(rod([fx, -0.05 - panelH, 0.045], [fx + (i - 4) * 0.012, -0.05 - panelH - fl, 0.06], 0.013, i % 2 ? cord : cordShade, 5));
    g.add(_small(ball(0.03, bead, fx, -0.05 - panelH - 0.02, 0.055, 8)));
  }
  return g;
}

/* Paper lantern string on a little wooden peg rail. Origin = rail centre; lanterns hang `drop` below. */
function buildLanternString(count = 3, spread = 0.22, drops = [0.42, 0.3, 0.5], colors = [0xffb0cf, 0xfff0a8, 0xd4bcf7]) {
  const g = new THREE.Group();
  const wood = std(0xffffff, { map: woodGrainTex('lantern-rail', '#ffd0e2', 'rgba(200,120,156,.35)', 2, 1), roughness: 0.85 });
  const brass = std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 });
  const w = (count - 1) * spread + 0.3;
  g.add(box(w, 0.065, 0.05, wood, 0, 0, 0.025));
  g.add(box(w + 0.02, 0.022, 0.06, std(PALETTE.aegeanDeep, { roughness: 0.7 }), 0, 0.035, 0.03));
  const tasselCols = [0xff5fa2, 0xffd166, 0xcdb4f6, 0xb8efd9];
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * spread, drop = drops[i % drops.length], col = colors[i % colors.length];
    g.add(_small(ball(0.03, brass, x, -0.04, 0.07, 8)));
    g.add(rod([x, -0.05, 0.07], [x, -drop + 0.17, 0.2], 0.008, std(0xf6dcc8, { roughness: 0.9 }), 5));
    const paper = std(col, { roughness: 0.85, emissive: col, ei: 0.32 });
    const body = ball(0.15, paper, x, -drop, 0.2, 16); body.castShadow = false; g.add(body);
    const ribMat = std(0xe9a9b8, { roughness: 0.7 });
    for (const [ry, rr] of [[0.075, 0.14], [-0.075, 0.14]]) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.008, 5, 18), ribMat);
      rib.rotation.x = Math.PI / 2; rib.position.set(x, -drop + ry, 0.2); g.add(_small(rib));
    }
    g.add(_small(cyl(0.058, 0.066, 0.04, std(0xfff5fa, { roughness: 0.6 }), x, -drop + 0.155, 0.2, 12)));
    g.add(_small(cyl(0.062, 0.052, 0.035, std(PALETTE.aegeanDeep, { roughness: 0.6 }), x, -drop - 0.155, 0.2, 12)));
    g.add(rod([x, -drop - 0.17, 0.2], [x, -drop - 0.28, 0.2], 0.012, std(tasselCols[i % 4], { roughness: 0.9 }), 5));
    const tas = cone(0.035, 0.1, std(tasselCols[i % 4], { roughness: 0.9 }), x, -drop - 0.32, 0.2, 8);
    tas.castShadow = false; g.add(tas);
  }
  return g;
}

/* Kitty wall clock: round face with ears, bow, hands at ten past ten and a heart pendulum. Origin = hub. */
function buildWallClock(r = 0.27, faceKey = 'kitty', rimColor = 0xff8fbd) {
  const g = new THREE.Group();
  const rimMat = std(rimColor, { roughness: 0.55 });
  const rimDeep = std(rimColor, { roughness: 0.6 }); rimDeep.color.multiplyScalar(0.84);
  const white = std(0xfffaf4, { roughness: 0.6 });
  const ink = std(0x6a3a58, { roughness: 0.5 });
  const brass = std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 });
  const back = cyl(r, r, 0.07, rimDeep, 0, 0, 0.035, 28); back.rotation.x = Math.PI / 2; g.add(back);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 8, 30), rimMat); rim.position.z = 0.07; g.add(rim);
  const face = cyl(r * 0.86, r * 0.86, 0.02, std(0xffffff, { map: clockFaceTexture(faceKey), roughness: 0.75 }), 0, 0, 0.078, 28);
  face.rotation.x = Math.PI / 2; face.castShadow = false; g.add(face);
  // ears
  for (const s of [-1, 1]) {
    const ear = cone(r * 0.36, r * 0.55, rimMat, s * r * 0.56, r * 1.0, 0.06, 10);
    ear.rotation.z = -s * 0.32; ear.scale.z = 0.55; g.add(ear);
    const inner = cone(r * 0.2, r * 0.34, std(0xffd1e3, { roughness: 0.8 }), s * r * 0.55, r * 0.99, 0.105, 8);
    inner.rotation.z = -s * 0.32; inner.scale.z = 0.45; inner.castShadow = false; g.add(inner);
  }
  // bow at the top between the ears
  const bow = buildBow(r * 0.42, std(PALETTE.kittyRed, { roughness: 0.75 }));
  bow.position.set(0, r * 1.1, 0.1); g.add(bow);
  // hands
  const hour = box(r * 0.13, r * 0.5, 0.022, ink, 0, r * 0.14, 0.1); hour.geometry.translate(0, r * 0.1, 0); hour.rotation.z = 0.95; g.add(hour);
  const minute = box(r * 0.095, r * 0.74, 0.022, ink, 0, r * 0.2, 0.105); minute.geometry.translate(0, r * 0.17, 0); minute.rotation.z = -1.0; g.add(minute);
  g.add(_small(ball(r * 0.14, std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 }), 0, 0, 0.12, 10)));
  // pendulum + heart bob
  g.add(rod([0, -r * 0.98, 0.05], [0, -r - 0.24, 0.07], 0.012, brass, 5));
  const bob = buildHeart(0.075, std(PALETTE.kittyRed, { roughness: 0.8 }));
  bob.position.set(0, -r - 0.28, 0.08); g.add(bob);
  return g;
}

/* Vintage camera-shaped wall clock (bedroom): body disc, brass-ringed lens barrel as the clock face,
   viewfinder hump, flash window, shutter heart button and a dangling heart charm. Origin = body centre. */
function buildCameraClock(r = 0.2, key = 'lens') {
  const g = new THREE.Group();
  const body = std(0xd98fae, { roughness: 0.6 });
  const deep = std(0x8a4b78, { roughness: 0.55 });
  const dark = std(0x4a2a44, { roughness: 0.45 });
  const cream = std(0xfff3e6, { roughness: 0.6 });
  const brass = std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 });
  const back = cyl(r, r, 0.085, body, 0, 0, 0.0425, 28); back.rotation.x = Math.PI / 2; g.add(back);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 8, 30), deep); bezel.position.z = 0.082; g.add(bezel);
  // leatherette mid band around the body
  const band = new THREE.Mesh(new THREE.TorusGeometry(r + 0.004, 0.022, 6, 30), dark); band.position.z = 0.035; g.add(_small(band));
  // viewfinder hump + shutter heart button on top, flash window upper-left
  g.add(box(r * 0.52, r * 0.22, 0.075, deep, r * 0.1, r * 0.98, 0.045));
  const btn = buildHeart(r * 0.26, std(PALETTE.kittyRed, { roughness: 0.7 }));
  btn.position.set(-r * 0.56, r * 0.95, 0.06); btn.scale.z = 0.6; g.add(btn);
  g.add(box(r * 0.3, r * 0.24, 0.03, cream, -r * 0.46, r * 0.44, 0.088));
  // lens barrel
  const barrel = cyl(r * 0.62, r * 0.56, 0.13, dark, 0, 0, 0.15, 24); barrel.rotation.x = Math.PI / 2; g.add(barrel);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.62, 0.022, 6, 26), brass); ring.position.z = 0.21; g.add(_small(ring));
  const face = cyl(r * 0.44, r * 0.44, 0.02, std(0xffffff, { map: clockFaceTexture(key, '#fffaf4', '#8a4b78', '#ff5fa2'), roughness: 0.7 }), 0, 0, 0.218, 24);
  face.rotation.x = Math.PI / 2; face.castShadow = false; g.add(face);
  // hands (ten past ten) + brass pin
  const hour = box(r * 0.11, r * 0.48, 0.02, dark, 0, r * 0.1, 0.232); hour.geometry.translate(0, r * 0.12, 0); hour.rotation.z = 0.95; g.add(_small(hour));
  const minute = box(r * 0.08, r * 0.72, 0.02, dark, 0, r * 0.1, 0.236); minute.geometry.translate(0, r * 0.2, 0); minute.rotation.z = -1.0; g.add(_small(minute));
  g.add(_small(ball(r * 0.12, brass, 0, 0, 0.245, 8)));
  // wind-on knob at the right, strap lugs at the top corners, bow on the hump
  g.add(_small(cyl(r * 0.2, r * 0.2, 0.07, brass, r * 0.86, r * 0.42, 0.06, 10).rotateX(Math.PI / 2)));
  for (const s of [-1, 1]) {
    const lug = new THREE.Mesh(new THREE.TorusGeometry(r * 0.16, 0.02, 6, 12, Math.PI), brass);
    lug.position.set(s * r * 0.78, r * 0.86, 0.05); lug.rotation.z = -s * 0.5; g.add(_small(lug));
  }
  const bow = buildBow(r * 0.46, std(PALETTE.hotPink, { roughness: 0.8 }));
  bow.position.set(r * 0.1, r * 1.28, 0.07); g.add(bow);
  // dangling heart charm
  g.add(rod([0, -r * 0.98, 0.05], [0, -r - 0.16, 0.07], 0.011, brass, 5));
  const bob = buildHeart(0.055, std(PALETTE.kittyRed, { roughness: 0.8 }));
  bob.position.set(0, -r - 0.2, 0.08); g.add(bob);
  return g;
}

/* "Home sweet home" style plaque with a little gabled roof, hanging ribbon and bow. Origin = plaque centre. */
function buildSignPlaque(text, key, { w = 0.5, h = 0.28, bg = '#fff5fa', fg = '#c8447a', accent = '#ff8fbd', border = '#ff8fbd', roof = true } = {}) {
  const g = new THREE.Group();
  const frame = std(0xffffff, { map: woodGrainTex(`sign-${key}`, border, 'rgba(170,90,120,.35)', 2, 1), roughness: 0.82 });
  const deep = std(PALETTE.aegeanDeep, { roughness: 0.75 });
  g.add(box(w, h, 0.055, frame, 0, 0, 0.0275));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.05, h - 0.05), std(0xffffff, { map: signTexture(key, text, { bg, fg, accent, border }), roughness: 0.86 }));
  face.position.z = 0.057; face.castShadow = false; g.add(face);
  if (roof) {
    for (const s of [-1, 1]) {
      const slab = box(w * 0.6, 0.055, 0.085, deep, s * w * 0.255, h / 2 + 0.05, 0.035);
      slab.rotation.z = -s * 0.62; g.add(slab);
    }
    g.add(_small(ball(0.045, std(PALETTE.kittyRed, { roughness: 0.7 }), 0, h / 2 + 0.135, 0.05, 10)));
  }
  // hanging ribbon + nail (nail sits 0.24 above the top edge)
  const cord = std(0xff7fb4, { roughness: 0.85 });
  g.add(rod([-w * 0.34, h / 2 + 0.03, 0.04], [0, h / 2 + 0.25, 0.04], 0.012, cord, 5));
  g.add(rod([w * 0.34, h / 2 + 0.03, 0.04], [0, h / 2 + 0.25, 0.04], 0.012, cord, 5));
  g.add(_small(ball(0.032, std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 }), 0, h / 2 + 0.26, 0.045, 8)));
  const bow = buildBow(0.085, std(PALETTE.hotPink, { roughness: 0.8 }));
  bow.position.set(0, h / 2 + 0.25, 0.06); g.add(bow);
  // pearl studs along the bottom edge
  for (let i = -2; i <= 2; i++) g.add(_small(ball(0.017, std(0xfff5fa, { roughness: 0.5 }), i * w * 0.19, -h / 2 + 0.035, 0.06, 6)));
  g.userData.hang = h / 2 + 0.26;
  return g;
}

/* Floating wall shelf with real grain, brackets and themed clutter. Origin = plank centre (top surface y = +0.028). */
function buildDecorShelf(width = 1.05, kind = 'books', key = 'a') {
  const g = new THREE.Group();
  const wood = std(0xffffff, { map: woodGrainTex(`shelf-${key}`, '#ffc0d9', 'rgba(196,110,146,.4)', 2, 1), roughness: 0.82 });
  const woodDeep = std(0xe98fb4, { roughness: 0.8 });
  const white = std(0xfffafd, { roughness: 0.7 });
  const brass = std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 });
  const topY = 0.028;
  g.add(box(width, 0.055, 0.3, wood, 0, 0, 0.15));
  g.add(box(width + 0.02, 0.028, 0.03, woodDeep, 0, -0.012, 0.3));
  for (const s of [-1, 1]) {
    const bx = s * (width / 2 - 0.13);
    g.add(box(0.05, 0.2, 0.05, white, bx, -0.125, 0.03));
    g.add(box(0.05, 0.05, 0.24, white, bx, -0.21, 0.14));
    g.add(rod([bx, -0.2, 0.24], [bx, -0.04, 0.05], 0.02, brass, 6));
  }
  const jar = (x, z, r, h, fill, lid) => {
    g.add(_small(cyl(r, r, h, std(0xfff2f8, { transparent: true, opacity: 0.5, roughness: 0.15 }), x, topY + h / 2, z, 12)));
    g.add(_small(cyl(r * 0.82, r * 0.82, h * 0.62, std(fill, { roughness: 0.85 }), x, topY + h * 0.36, z, 12)));
    g.add(_small(cyl(r * 1.06, r * 1.06, 0.045, std(lid, { roughness: 0.5 }), x, topY + h + 0.02, z, 12)));
    g.add(_small(cyl(r * 1.02, r * 1.02, 0.02, std(0xfffafd, { roughness: 0.7 }), x, topY + h * 0.62, z, 12)));
  };
  const book = (x, z, h, c, ry = 0, lean = 0) => {
    const b = box(0.05, h, 0.19, std(c, { roughness: 0.88 }), x, topY + h / 2, z, ry);
    b.rotation.z = lean; g.add(b);
    const spine = box(0.036, 0.035, 0.2, white, x + lean * -h * 0.5, topY + h * 0.72, z, ry); spine.rotation.z = lean; g.add(_small(spine));
    const spine2 = box(0.036, 0.018, 0.2, std(0xfff0a8, { roughness: 0.8 }), x + lean * -h * 0.5, topY + h * 0.3, z, ry); spine2.rotation.z = lean; g.add(_small(spine2));
  };
  if (kind === 'books') {
    const cols = [0xff8fbd, 0xcdb4f6, 0xfff0a8, 0xb8efd9, 0xfff5fa, 0xffa8c8];
    [0.3, 0.26, 0.33, 0.28, 0.31, 0.25].forEach((h, i) => book(-width / 2 + 0.1 + i * 0.064, 0.15, h, cols[i]));
    book(-width / 2 + 0.1 + 6 * 0.064 + 0.03, 0.15, 0.27, 0xcdb4f6, 0, -0.3);
    jar(width * 0.2, 0.13, 0.065, 0.2, 0xfff0b8, PALETTE.hotPink);
    const pl = buildMiniPlant(0.56, 0xffffff, 0x7fcfa6); pl.position.set(width * 0.2, topY, 0.15); g.add(pl);
    g.add(box(width * 0.2, 0.04, 0.15, std(0xcdb4f6, { roughness: 0.9 }), width / 2 - 0.12, topY + 0.02, 0.15, 0.2));
    g.add(box(width * 0.17, 0.035, 0.13, std(0xfff0a8, { roughness: 0.9 }), width / 2 - 0.13, topY + 0.058, 0.14, 0.05));
    jar(width / 2 - 0.12, 0.15, 0.045, 0.09, 0xffd1e3, PALETTE.aegean);
  } else if (kind === 'kitchen') {
    // pastel spice / biscuit jars with labels, a bowl stack and a tiny herb pot
    jar(-width * 0.34, 0.14, 0.075, 0.24, 0xffe3b0, PALETTE.hotPink);
    jar(-width * 0.16, 0.14, 0.07, 0.2, 0xc98a4e, PALETTE.butter);
    jar(width * 0.01, 0.14, 0.065, 0.26, 0xfff5fa, PALETTE.lilac);
    // bowl stack
    for (let i = 0; i < 3; i++) g.add(cyl(0.115 - i * 0.006, 0.075, 0.055, std([PALETTE.aegean, PALETTE.whitewash, PALETTE.aegean][i], { roughness: 0.38 }), width * 0.2, topY + 0.03 + i * 0.04, 0.15, 16));
    const pl = buildMiniPlant(0.52, 0xfff5fa, 0x7fcfa6); pl.position.set(width * 0.37, topY, 0.14); g.add(pl);
    // tiny potted succulent: three layered rosettes
    g.add(cyl(0.06, 0.048, 0.08, std(PALETTE.terracotta, { roughness: 0.8 }), width * 0.37, topY + 0.04, 0.14, 10));
    for (let i = 0; i < 5; i++) {
      const a = i * 1.256, lf = ball(0.036, std(i % 2 ? 0x8fd9b0 : 0xb8efd3, { roughness: 0.88 }), width * 0.37 + Math.cos(a) * 0.032, topY + 0.1, 0.14 + Math.sin(a) * 0.026, 8);
      lf.scale.set(1, 1.1, 0.6); lf.rotation.y = -a; g.add(_small(lf));
    }
    g.add(_small(ball(0.03, std(0x8fd9b0, { roughness: 0.88 }), width * 0.37, topY + 0.125, 0.14, 8)));
  } else if (kind === 'bath') {
    const bottle = (x, r, h, c, cap) => {
      g.add(_small(cyl(r, r * 1.08, h, std(c, { roughness: 0.3, transparent: true, opacity: 0.86 }), x, topY + h / 2, 0.14, 12)));
      g.add(_small(cyl(r * 0.45, r * 0.55, 0.05, std(cap, { roughness: 0.7 }), x, topY + h + 0.025, 0.14, 8)));
      g.add(_small(cyl(r * 0.94, r * 0.94, 0.055, std(0xfffafd, { roughness: 0.85 }), x, topY + h * 0.5, 0.14, 12)));
    };
    bottle(-width * 0.36, 0.055, 0.22, 0xff8fbd, 0xffd166);
    bottle(-width * 0.23, 0.05, 0.17, 0xb8efd9, 0xffffff);
    bottle(-width * 0.11, 0.06, 0.25, 0xcdb4f6, 0xffd166);
    // rolled towel lying on the shelf with a ribbon
    const roll = cyl(0.065, 0.065, 0.28, std(0xffffff, { map: clothTex('shelf-towel', '#fffafd', 'rgba(255,143,189,.4)', 'terry', 2, 1), roughness: 0.95 }), width * 0.16, topY + 0.066, 0.14, 14);
    roll.rotation.z = Math.PI / 2; g.add(roll);
    g.add(_small(cyl(0.017, 0.017, 0.29, std(PALETTE.aegean, { roughness: 0.8 }), width * 0.2, topY + 0.066, 0.14, 8).rotateZ(Math.PI / 2)));
    // candle jar + mini plant
    g.add(_small(cyl(0.06, 0.065, 0.11, std(0xffe9f2, { roughness: 0.25, transparent: true, opacity: 0.85 }), width * 0.36, topY + 0.055, 0.15, 12)));
    g.add(_small(ball(0.025, std(0xffc46a, { emissive: 0xffb347, ei: 2, roughness: 0.4 }), width * 0.36, topY + 0.13, 0.15, 8)));
  } else {
    // trinkets: leaning postcards, a trailing pot, a glowing jar and a heart figurine
    jar(-width * 0.34, 0.14, 0.075, 0.2, 0xfff2c8, PALETTE.hotPink);
    const pl = buildMiniPlant(0.6, 0xff8fbd, 0x7fcfa6); pl.position.set(-width * 0.14, topY, 0.14); g.add(pl);
    for (let i = 0; i < 4; i++) {
      const lf = ball(0.045, std(i % 2 ? 0x8fd9b0 : 0xa8e6c4, { roughness: 0.9 }), -width * 0.14 + 0.09 + (i % 2) * 0.035, topY + 0.06 - i * 0.085, 0.31 + Math.sin(i * 0.7) * 0.04, 8);
      lf.scale.set(0.85, 1, 0.45); g.add(_small(lf));
    }
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.13), std(0xffffff, { map: postcardTexture(`shelf-${key}-a`, 'kitty', '#ffe3ef', '#ff7fb4'), roughness: 0.9 }));
    card.position.set(width * 0.12, topY + 0.1, 0.14); card.rotation.x = -0.22; card.rotation.z = 0.08; g.add(_small(card));
    const card2 = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.13), std(0xffffff, { map: postcardTexture(`shelf-${key}-b`, 'flower', '#e6f7ec', '#6fc7aa'), roughness: 0.9 }));
    card2.position.set(width * 0.3, topY + 0.1, 0.145); card2.rotation.x = -0.22; card2.rotation.z = -0.1; g.add(_small(card2));
    const hf = buildHeart(0.075, std(PALETTE.kittyRed, { roughness: 0.85 }));
    hf.position.set(width * 0.42, topY + 0.085, 0.14); hf.rotation.x = -0.24; g.add(hf);
  }
  return g;
}

/* Peg rail with hanging things: 'apron' (apron, oven mitt, dried herbs) or 'hat' (straw hat, tote, umbrella). */
function buildPegRail(kind = 'apron', width = 0.86, key = 'a') {
  const g = new THREE.Group();
  const wood = std(0xffffff, { map: woodGrainTex(`pegrail-${key}`, '#ffd0e2', 'rgba(196,110,146,.38)', 2, 1), roughness: 0.82 });
  const deep = std(PALETTE.aegeanDeep, { roughness: 0.72 });
  const brass = std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 });
  g.add(box(width, 0.11, 0.045, wood, 0, 0, 0.0225));
  for (const s of [-1, 1]) g.add(_small(ball(0.03, brass, s * (width / 2 - 0.04), 0, 0.05, 8)));
  const pegs = [-0.38, -0.13, 0.13, 0.38].map((k) => k * width);
  pegs.forEach((px) => {
    g.add(rod([px, 0, 0.04], [px, 0.035, 0.15], 0.02, brass, 6));
    g.add(_small(ball(0.036, brass, px, 0.04, 0.155, 8)));
  });
  if (kind === 'apron') {
    // apron folded over the two middle pegs: bib, strap loop, skirt with pocket, waist ties
    const fabric = std(0xffffff, { map: clothTex('apron', '#ff9ec6', 'rgba(255,255,255,.35)', 'stripes', 2, 2), roughness: 0.95 });
    const cream = std(0xffffff, { map: clothTex('apron-trim', '#fff6fa', 'rgba(255,143,189,.3)', 'linen', 2, 2), roughness: 0.96 });
    g.add(_small(new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.014, 6, 14, Math.PI), std(PALETTE.aegean, { roughness: 0.85 })).translateX(-0.065).translateY(-0.08).translateZ(0.08)));
    g.add(box(0.2, 0.2, 0.035, fabric, 0.02, -0.19, 0.09));
    g.add(box(0.44, 0.42, 0.04, fabric, 0.02, -0.5, 0.105));
    g.add(box(0.46, 0.05, 0.045, cream, 0.02, -0.71, 0.107));
    g.add(box(0.2, 0.15, 0.02, cream, 0.02, -0.52, 0.13));
    g.add(box(0.2, 0.03, 0.025, fabric, 0.02, -0.46, 0.133));
    const hc = buildHeart(0.04, std(PALETTE.hotPink, { roughness: 0.85 })); hc.position.set(0.02, -0.52, 0.145); g.add(hc);
    for (const s of [-1, 1]) { const tie = box(0.2, 0.055, 0.035, fabric, 0.02 + s * 0.28, -0.32, 0.085); tie.rotation.z = s * 0.5; g.add(_small(tie)); }
    const bow = buildBow(0.085, cream); bow.position.set(0.28, -0.36, 0.1); bow.scale.z = 0.6; g.add(bow);
    // oven mitt on the left peg
    const mitt = std(0xffffff, { map: clothTex('mitt', '#ffb0cf', 'rgba(255,255,255,.3)', 'quilt', 2, 2), roughness: 0.95 });
    const palm = ball(0.085, mitt, pegs[0], -0.24, 0.1, 12); palm.scale.set(0.95, 1.25, 0.42); g.add(palm);
    const thumb = ball(0.04, mitt, pegs[0] - 0.075, -0.21, 0.1, 8); thumb.scale.set(1.1, 0.8, 0.5); thumb.rotation.z = -0.5; g.add(_small(thumb));
    g.add(box(0.13, 0.045, 0.05, cream, pegs[0], -0.1, 0.1));
    // dried lavender bundle on the right peg
    for (let i = 0; i < 5; i++) {
      const dx = (i - 2) * 0.032;
      g.add(rod([pegs[3] + dx * 0.3, -0.04, 0.11], [pegs[3] + dx, -0.42, 0.12 + (i % 2) * 0.02], 0.008, std(0x8fb08a, { roughness: 0.9 }), 5));
      const bud = ball(0.034, std(i % 2 ? 0xb58fe0 : 0x9a78cf, { roughness: 0.9 }), pegs[3] + dx, -0.45, 0.125 + (i % 2) * 0.02, 8);
      bud.scale.set(0.8, 1.6, 0.8); g.add(_small(bud));
    }
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.016, 6, 14), std(0xffd166, { roughness: 0.7 })).translateX(pegs[3]).translateY(-0.17).translateZ(0.12).rotateX(Math.PI / 2));
  } else {
    // straw hat hanging by its brim on the left peg (seen face-on as concentric discs)
    const straw = std(0xffffff, { map: weaveTexture('hat-straw', '#f3d79c', '#f9e6bb', '#d9b874', 2, 2), roughness: 0.95 });
    const brim = cyl(0.21, 0.21, 0.03, straw, pegs[0] + 0.02, -0.2, 0.12, 22); brim.rotation.x = Math.PI / 2; g.add(brim);
    const crown = cyl(0.115, 0.132, 0.11, straw, pegs[0] + 0.02, -0.2, 0.185, 18); crown.rotation.x = Math.PI / 2; g.add(crown);
    const band = cyl(0.136, 0.136, 0.04, std(PALETTE.aegean, { roughness: 0.85 }), pegs[0] + 0.02, -0.2, 0.15, 18); band.rotation.x = Math.PI / 2; g.add(band);
    const hbow = buildBow(0.085, std(PALETTE.hotPink, { roughness: 0.85 })); hbow.position.set(pegs[0] + 0.12, -0.14, 0.18); hbow.rotation.z = 0.4; hbow.scale.z = 0.6; g.add(hbow);
    // canvas tote bag on the middle/right pegs
    const tote = std(0xffffff, { map: clothTex('tote', '#fff3e8', 'rgba(214,170,150,.35)', 'linen', 2, 2), roughness: 0.96 });
    const bag = box(0.36, 0.34, 0.06, tote, pegs[1] + 0.1, -0.36, 0.1); g.add(bag);
    g.add(box(0.37, 0.05, 0.065, std(PALETTE.aegean, { roughness: 0.9 }), pegs[1] + 0.1, -0.2, 0.102));
    for (const s of [-1, 1]) g.add(_small(new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.016, 6, 14, Math.PI), std(0xd9a08a, { roughness: 0.9 })).translateX(pegs[1] + 0.1 + s * 0.09).translateY(-0.2).translateZ(0.1)));
    const ph = buildHeart(0.06, std(PALETTE.hotPink, { roughness: 0.85 })); ph.position.set(pegs[1] + 0.1, -0.37, 0.135); g.add(ph);
    // folded umbrella hanging from the far-right peg
    const ux = pegs[3];
    g.add(_small(new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.016, 6, 12, Math.PI), std(0xd9a08a, { roughness: 0.65 })).translateX(ux - 0.0).translateY(-0.07).translateZ(0.09)));
    g.add(rod([ux, -0.07, 0.09], [ux, -0.6, 0.1], 0.013, std(0xd9a08a, { roughness: 0.7 }), 6));
    const canopy = cone(0.07, 0.46, std(0xff8fbd, { roughness: 0.9 }), ux, -0.36, 0.1, 10); canopy.castShadow = false; g.add(canopy);
    g.add(_small(cyl(0.028, 0.028, 0.16, std(0xff8fbd, { roughness: 0.9 }), ux, -0.08, 0.1, 8)));
    g.add(_small(cyl(0.036, 0.036, 0.03, std(PALETTE.butter, { roughness: 0.8 }), ux, -0.52, 0.1, 8)));
  }
  return g;
}

/* Cork pinboard with pinned notes, postcards, heart cutout and a bow. Origin = board centre. */
function buildPinboard(w = 0.74, h = 0.52, key = 'a') {
  const g = new THREE.Group();
  const corkTex = canvasTex(`cork-${key}`, 128, 96, (g2, cw, ch) => {
    g2.fillStyle = '#e8b98f'; g2.fillRect(0, 0, cw, ch);
    for (let i = 0; i < 170; i++) {
      g2.fillStyle = i % 3 === 0 ? 'rgba(150,96,58,.35)' : i % 3 === 1 ? 'rgba(255,230,196,.35)' : 'rgba(190,130,84,.4)';
      const x = (i * 53) % cw, y = (i * 37) % ch, r = 1 + (i % 3) * 0.8;
      g2.beginPath(); g2.ellipse(x, y, r * 1.6, r, i, 0, Math.PI * 2); g2.fill();
    }
  });
  const frame = std(0xffffff, { map: woodGrainTex(`pin-${key}`, '#ffc4da', 'rgba(190,100,140,.4)', 2, 1), roughness: 0.82 });
  g.add(box(w, h, 0.04, frame, 0, 0, 0.02));
  const cork = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.08, h - 0.08), std(0xffffff, { map: corkTex, roughness: 0.95 }));
  cork.position.z = 0.043; cork.castShadow = false; g.add(cork);
  const pinCols = [0xff5fa2, 0xffd166, 0x6fc7aa, 0xcdb4f6];
  const papers = [
    { kind: 'note', x: -w * 0.27, y: h * 0.14, w: 0.17, h: 0.17, rz: 0.09, tex: noteTexture(`${key}-n1`, '#fff7c8', '#c06b8f', 'lines') },
    { kind: 'post', x: w * 0.2, y: h * 0.14, w: 0.24, h: 0.18, rz: -0.07, tex: postcardTexture(`${key}-p1`, 'kitty', '#ffe3ef', '#ff7fb4') },
    { kind: 'note', x: w * 0.06, y: -h * 0.19, w: 0.19, h: 0.17, rz: -0.05, tex: noteTexture(`${key}-n2`, '#ffe0ec', '#c06b8f', 'heart') },
    { kind: 'post', x: -w * 0.25, y: -h * 0.2, w: 0.22, h: 0.165, rz: 0.08, tex: postcardTexture(`${key}-p2`, 'cupcake', '#fff0d0', '#e0904a') },
  ];
  papers.forEach((p, i) => {
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), std(0xffffff, { map: p.tex, roughness: 0.9 }));
    paper.position.set(p.x, p.y, 0.05 + i * 0.002); paper.rotation.z = p.rz; paper.castShadow = false; g.add(paper);
    g.add(_small(ball(0.02, std(pinCols[i % 4], { roughness: 0.45 }), p.x, p.y + p.h * 0.38, 0.062 + i * 0.002, 8)));
  });
  const hc = buildHeart(0.055, std(PALETTE.kittyRed, { roughness: 0.85 })); hc.position.set(-0.01, h * 0.02, 0.068); hc.rotation.z = 0.2; g.add(hc);
  const bow = buildBow(0.1, std(PALETTE.hotPink, { roughness: 0.8 })); bow.position.set(0, h / 2 + 0.025, 0.05); bow.scale.z = 0.7; g.add(bow);
  g.add(rod([0, h / 2 + 0.03, 0.05], [0, h / 2 + 0.16, 0.04], 0.01, std(PALETTE.hotPink, { roughness: 0.85 }), 5));
  g.add(_small(ball(0.025, std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 }), 0, h / 2 + 0.165, 0.045, 8)));
  return g;
}

/* Three decorative ceramic plates in a cluster with little plate hangers. Origin = big plate centre. */
function buildPlateTrio(key = 'a', style = 'hearts') {
  const g = new THREE.Group();
  const brass = std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 });
  const defs = [
    { x: 0, y: 0.02, r: 0.17, rim: 0xe9789f, c1: '#fff7fb', c2: '#ff6fa5', c3: '#ffd166' },
    { x: -0.275, y: -0.085, r: 0.125, rim: 0x6fc7aa, c1: '#f4fffa', c2: '#6fc7aa', c3: '#ffd166' },
    { x: 0.265, y: -0.095, r: 0.115, rim: 0xcdb4f6, c1: '#fbf5ff', c2: '#a585e0', c3: '#ff8fbd' },
    { x: 0.07, y: 0.215, r: 0.085, rim: 0xffd166, c1: '#fffaf0', c2: '#f0a83a', c3: '#ff8fbd' },
  ];
  defs.forEach((d, i) => {
    const back = cyl(d.r, d.r, 0.035, std(d.rim, { roughness: 0.42 }), d.x, d.y, 0.0175, 26); back.rotation.x = Math.PI / 2; g.add(back);
    const face = cyl(d.r * 0.9, d.r * 0.86, 0.02, std(0xffffff, { map: plateTexture(`${key}-${i}`, d.c1, d.c2, d.c3, i === 1 ? 'petals' : i === 2 ? 'dots' : style), roughness: 0.3 }), d.x, d.y, 0.042, 26);
    face.rotation.x = Math.PI / 2; face.castShadow = false; g.add(face);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(d.r * 0.95, d.r * 0.07, 6, 26), std(d.rim, { roughness: 0.4 }));
    rim.position.set(d.x, d.y, 0.035); g.add(_small(rim));
    // plate hanger loop peeking over the top
    g.add(_small(new THREE.Mesh(new THREE.TorusGeometry(d.r * 0.22, 0.01, 5, 12, Math.PI), brass).translateX(d.x).translateY(d.y + d.r * 1.02).translateZ(0.02)));
  });
  return g;
}

/* A sagging garland of 3D hearts, beads and bows. Origin = centre of the garland line. */
function buildHeartGarland(width = 1.2, count = 6, colors = [0xff6fa5, 0xffffff, 0xcdb4f6, 0xffd166, 0xffb0cf], sag = 0.2) {
  const g = new THREE.Group();
  const cord = std(0xff7fb4, { roughness: 0.85 });
  g.add(_small(ball(0.03, std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 }), -width / 2, 0, 0.03, 8)));
  g.add(_small(ball(0.03, std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 }), width / 2, 0, 0.03, 8)));
  let prev = null;
  for (let i = 0; i <= 12; i++) {
    const t = i / 12, x = -width / 2 + width * t, y = -sag * (1 - (2 * t - 1) ** 2);
    if (prev) g.add(rod([prev[0], prev[1], 0.04], [x, y, 0.04], 0.01, cord, 5));
    prev = [x, y];
  }
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count, x = -width / 2 + width * t, y = -sag * (1 - (2 * t - 1) ** 2);
    const hc = buildHeart(0.095, std(colors[i % colors.length], { roughness: 0.86 }));
    hc.position.set(x, y - 0.12, 0.055); hc.scale.set(1, 1, 0.55); g.add(hc);
    g.add(_small(ball(0.022, std(colors[(i + 2) % colors.length], { roughness: 0.6 }), x, y - 0.025, 0.055, 6)));
    // tiny leaves / beads between hearts
    const tx = -width / 2 + width * (i / count), ty = -sag * (1 - (2 * (i / count) - 1) ** 2);
    if (i > 0) g.add(_small(ball(0.028, std(i % 2 ? 0xfff5fa : 0xffd166, { roughness: 0.5 }), tx, ty - 0.025, 0.05, 6)));
  }
  return g;
}

/* Origami paper-crane mobile: a little branch on the wall with four cranes on threads. Origin = branch centre. */
function buildCraneMobile(key = 'a') {
  const g = new THREE.Group();
  const wood = std(0xffffff, { map: woodGrainTex(`crane-${key}`, '#f6d6b8', 'rgba(170,120,96,.4)', 2, 1), roughness: 0.88 });
  const brass = std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 });
  const thread = std(0xfff3e8, { roughness: 0.95 });
  const branch = cyl(0.03, 0.04, 0.74, wood, 0, 0, 0.07, 8); branch.rotation.z = Math.PI / 2; g.add(branch);
  g.add(_small(ball(0.04, wood, -0.39, 0.01, 0.07, 8)));
  for (const [dx, dy] of [[-0.3, 0.2], [0.3, 0.2]]) g.add(rod([0, 0.24, 0.03], [dx, 0.02, 0.05], 0.01, thread, 5));
  g.add(_small(ball(0.035, brass, 0, 0.25, 0.04, 8)));
  const crane = (color) => {
    const c = new THREE.Group();
    const mat = std(color, { roughness: 0.8 });
    const body = ball(0.075, mat, 0, 0, 0, 10); body.scale.set(0.8, 0.55, 1.25); c.add(body);
    for (const s of [-1, 1]) {
      const wing = cone(0.085, 0.24, mat, s * 0.14, 0.07, 0, 4);
      wing.rotation.z = -s * 1.0; wing.scale.z = 0.32; c.add(wing);
    }
    const neck = cone(0.032, 0.2, mat, 0, 0.07, 0.13, 4); neck.rotation.x = 0.9; neck.scale.z = 0.5; c.add(neck);
    const tail = cone(0.035, 0.18, mat, 0, 0.06, -0.13, 4); tail.rotation.x = -0.95; tail.scale.z = 0.5; c.add(tail);
    return c;
  };
  const specs = [[-0.27, 0.44, 0.36, 0], [-0.08, 0.3, 0.52, 0], [0.12, 0.38, 0.32, 0], [0.29, 0.48, 0.46, 0]];
  const cols = [0xffb0cf, 0xfff0a8, 0xcdb4f6, 0xb8efd9];
  specs.forEach(([x, len, ry], i) => {
    g.add(rod([x, -0.02, 0.07], [x, -len - 0.36, 0.1], 0.007, thread, 4));
    const c = crane(cols[i % 4]);
    c.position.set(x, -len - 0.38, 0.1); c.rotation.y = ry + (i % 2 ? 0.5 : -0.4);
    g.add(c);
    g.add(_small(ball(0.022, std(cols[i % 4], { roughness: 0.8 }), x, -len - 0.25, 0.1, 6)));
  });
  return g;
}

/* Towel rail + bottle shelf for the bathroom. Origin = rail centre; rail at y 0, shelf sits 0.34 above. */
function buildTowelRail(width = 0.9) {
  const g = new THREE.Group();
  const brass = std(PALETTE.brass, { metalness: 0.55, roughness: 0.3 });
  const wood = std(0xffffff, { map: woodGrainTex('bathrail', '#ffe6f0', 'rgba(214,150,170,.35)', 2, 1), roughness: 0.84 });
  // shelf plank + brackets
  const sy = 0.36;
  g.add(box(width + 0.08, 0.05, 0.26, wood, 0, sy, 0.13));
  g.add(box(width + 0.1, 0.024, 0.028, std(PALETTE.aegean, { roughness: 0.8 }), 0, sy - 0.012, 0.26));
  for (const s of [-1, 1]) {
    g.add(box(0.04, 0.15, 0.04, std(0xfffafd, { roughness: 0.7 }), s * (width / 2 - 0.1), sy - 0.09, 0.025));
    g.add(rod([s * (width / 2 - 0.1), sy - 0.15, 0.03], [s * (width / 2 - 0.1), sy - 0.03, 0.2], 0.016, brass, 6));
  }
  // rail with two wall posts and ball ends
  g.add(cyl(0.028, 0.028, width, brass, 0, 0, 0.13, 10).rotateZ(Math.PI / 2));
  for (const s of [-1, 1]) {
    g.add(rod([s * (width / 2 - 0.06), 0, 0.13], [s * (width / 2 - 0.06), 0, 0.02], 0.03, brass, 8));
    g.add(_small(ball(0.05, brass, s * (width / 2 + 0.005), 0, 0.13, 10)));
    g.add(_small(cyl(0.06, 0.06, 0.025, brass, s * (width / 2 - 0.06), 0, 0.02, 12).rotateX(Math.PI / 2)));
  }
  // two fluffy towels draped over the rail (waffle weave + terry texture, striped borders)
  const towel = (x, c, len, w, texKey, tint) => {
    const mat = std(0xffffff, { map: clothTex(texKey, c, tint, 'terry', 2, 3), roughness: 0.97 });
    g.add(box(w, len, 0.075, mat, x, -len / 2 + 0.02, 0.135));
    g.add(cyl(0.065, 0.065, w, mat, x, 0.025, 0.135, 12).rotateZ(Math.PI / 2));
    g.add(box(w + 0.008, 0.05, 0.08, std(0xfffafd, { roughness: 0.95 }), x, -len + 0.1, 0.138));
    g.add(box(w + 0.008, 0.03, 0.082, std(PALETTE.aegean, { roughness: 0.9 }), x, -len + 0.18, 0.138));
    g.add(box(w + 0.008, 0.03, 0.082, std(PALETTE.aegean, { roughness: 0.9 }), x, -len + 0.22, 0.138));
  };
  towel(-width * 0.2, '#ffb8d6', 0.72, 0.36, 'rail-a', 'rgba(255,255,255,.4)');
  towel(width * 0.24, '#fffafd', 0.58, 0.3, 'rail-b', 'rgba(255,143,189,.35)');
  // little bottles + rolled washcloth + mini fern on the shelf
  const bottle = (x, r, h, c, cap) => {
    g.add(_small(cyl(r, r * 1.08, h, std(c, { roughness: 0.28, transparent: true, opacity: 0.88 }), x, sy + 0.025 + h / 2, 0.13, 10)));
    g.add(_small(cyl(r * 0.48, r * 0.56, 0.05, std(cap, { roughness: 0.65 }), x, sy + 0.025 + h + 0.025, 0.13, 8)));
    g.add(_small(cyl(r * 0.95, r * 0.95, 0.05, std(0xfffafd, { roughness: 0.85 }), x, sy + 0.025 + h * 0.52, 0.13, 10)));
  };
  bottle(-width * 0.36, 0.055, 0.21, 0xff8fbd, 0xffd166);
  bottle(-width * 0.24, 0.05, 0.16, 0xb8efd9, 0xffffff);
  bottle(-width * 0.13, 0.055, 0.24, 0xcdb4f6, 0xffd166);
  const roll = cyl(0.06, 0.06, 0.2, std(0xffffff, { map: clothTex('rail-roll', '#fff0f7', 'rgba(255,143,189,.35)', 'waffle', 1, 1), roughness: 0.95 }), width * 0.14, sy + 0.085, 0.13, 12);
  roll.rotation.z = Math.PI / 2; g.add(roll);
  const pl = buildMiniPlant(0.62, 0xffb8d6, 0x7fcfa6); pl.position.set(width * 0.34, sy + 0.025, 0.13); g.add(pl);
  return g;
}

/* ---------------- room builders ---------------- */

/* Girly pastel room: soft pink plaster walls, heart-and-bow border, pink skirting,
   pink shutters, and an optional pink door on the left wall. */
function roomShell({ floorTex, wallTex, dadoColor = null, rugTex, rugPos = [0, 0.02, 0.2], rugScale = 1, doorZ = null, bandKey = 'white' }) {
  const g = new THREE.Group();
  const floorMat = std(0xffffff, { map: floorTex, roughness: 0.9 });
  const floor = box(HALF * 2, 0.2, HALF * 2, floorMat, 0, -0.1, 0);
  floor.castShadow = false;
  g.add(floor);

  const wallMat = std(0xffffff, { map: wallTex, roughness: 0.97 });
  const backWall = box(HALF * 2, WALL_H, 0.18, wallMat, 0, WALL_H / 2, -HALF + 0.09);
  // The left wall is built in pieces so the pink door gets a real opening (not a slab in front of plaster):
  // two wall spans either side of the door, a lintel span above it, and matching cut skirting / dado / cap.
  const WO = 0.62;                       // half-width of the rough opening in the wall
  const OH = 2.62;                       // top of the opening
  const hasDoor = doorZ !== null;
  const leftSpans = hasDoor ? [[-HALF, doorZ - WO], [doorZ + WO, HALF]] : [[-HALF, HALF]];
  const span = (make) => { for (const [z0, z1] of leftSpans) g.add(make((z0 + z1) / 2, z1 - z0)); };
  g.add(backWall);
  span((zc, len) => box(0.18, WALL_H, len, wallMat, -HALF + 0.09, WALL_H / 2, zc));
  if (hasDoor) g.add(box(0.18, WALL_H - OH, WO * 2, wallMat, -HALF + 0.09, (WALL_H + OH) / 2, doorZ));

  // pink skirting with a little white bead moulding along its top edge
  const trimMat = std(PALETTE.aegean, { roughness: 0.8 });
  g.add(box(HALF * 2, 0.24, 0.08, trimMat, 0, 0.12, -HALF + 0.21));
  span((zc, len) => box(0.08, 0.24, len, trimMat, -HALF + 0.21, 0.12, zc));
  const beadMat = std(PALETTE.whitewash, { roughness: 0.78 });
  g.add(box(HALF * 2, 0.05, 0.1, beadMat, 0, 0.262, -HALF + 0.22));
  span((zc, len) => box(0.1, 0.05, len, beadMat, -HALF + 0.22, 0.262, zc));

  // painted dado (pastel lower wall) with tongue-and-groove beadboard texture and a crisp white cap line
  if (dadoColor) {
    const dadoHex = '#' + (dadoColor & 0xffffff).toString(16).padStart(6, '0');
    const dadoMat = std(0xffffff, { roughness: 0.93, map: beadboardTexture(`dado-${dadoHex}`, dadoHex, 'rgba(120,70,96,.18)', 'rgba(255,255,255,.32)', 24, 1) });
    const capMat = std(PALETTE.whitewash, { roughness: 0.8 });
    const DH = 1.34;
    g.add(box(HALF * 2, DH, 0.05, dadoMat, 0, DH / 2, -HALF + 0.2));
    span((zc, len) => box(0.05, DH, len, dadoMat, -HALF + 0.2, DH / 2, zc));
    g.add(box(HALF * 2, 0.1, 0.1, capMat, 0, DH + 0.05, -HALF + 0.22));
    span((zc, len) => box(0.1, 0.1, len, capMat, -HALF + 0.22, DH + 0.05, zc));
  }

  // white crown moulding along the top of both walls (two stepped rails running right round the room)
  const crownMat = std(PALETTE.whitewash, { roughness: 0.82 });
  g.add(box(HALF * 2, 0.12, 0.1, crownMat, 0, WALL_H - 0.07, -HALF + 0.22));
  g.add(box(HALF * 2, 0.042, 0.15, crownMat, 0, WALL_H - 0.145, -HALF + 0.245));
  span((zc, len) => box(0.1, 0.12, len, crownMat, -HALF + 0.22, WALL_H - 0.07, zc));
  span((zc, len) => box(0.15, 0.042, len, crownMat, -HALF + 0.245, WALL_H - 0.145, zc));
  if (hasDoor) {
    g.add(box(0.1, 0.12, WO * 2, crownMat, -HALF + 0.22, WALL_H - 0.07, doorZ));
    g.add(box(0.15, 0.042, WO * 2, crownMat, -HALF + 0.245, WALL_H - 0.145, doorZ));
  }

  // cute heart-and-bow border band near the top of both walls
  const bandH = 0.4, bandY = 3.62;
  const bandBg = bandKey === 'blue' ? '#ff8fbd' : '#fff0f7';
  const bandLine = bandKey === 'blue' ? '#fff8fb' : '#ff5fa2';
  const bandTex = meanderTexture(`meander-${bandKey}`, bandBg, bandLine).clone();
  bandTex.needsUpdate = true;
  bandTex.wrapS = THREE.RepeatWrapping;
  bandTex.repeat.set((HALF * 2) / (bandH * 1.2 * 4), 1);
  const bandMat = std(0xffffff, { map: bandTex, roughness: 0.9 });
  bandMat.side = THREE.DoubleSide;               // thin wall-mounted plane: keep it readable from any angle
  const bandBack = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, bandH), bandMat);
  bandBack.position.set(0, bandY, -HALF + 0.185);
  g.add(bandBack);
  const bandLeft = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, bandH), bandMat);
  bandLeft.rotation.y = Math.PI / 2;
  bandLeft.position.set(-HALF + 0.185, bandY, 0);
  g.add(bandLeft);

  // Pink door on the left wall with a real opening: a recessed berry-pink corridor behind it, a white frame,
  // a pink leaf hinged on the back jamb that swings into the room, and an arched cat flap at the bottom of
  // the leaf so Mochi can slip in and out on her own.
  let doorRig = null;
  if (hasDoor) {
    const doorWhite = std(PALETTE.whitewash, { roughness: 0.85 });
    const brassMat = std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 });
    const CW = 0.56;                     // clear half-width between the jambs
    const JW = 0.06;                     // jamb thickness
    const CLEAR_H = OH - 0.08;           // clear height under the lintel
    // white frame lining the opening
    for (const s of [-1, 1]) g.add(box(0.26, OH, JW, doorWhite, -HALF + 0.13, OH / 2, doorZ + s * (CW + JW / 2)));
    g.add(box(0.26, 0.08, CW * 2 + JW * 2, doorWhite, -HALF + 0.13, OH - 0.04, doorZ));                 // lintel
    g.add(box(0.32, 0.07, CW * 2 + JW * 2 + 0.2, doorWhite, -HALF + 0.1, OH + 0.035, doorZ));           // little cornice over it
    g.add(box(0.24, 0.05, CW * 2 + 0.02, std(0xf3d9e4, { roughness: 0.9 }), -HALF + 0.12, 0.025, doorZ)); // stone threshold

    // the passage beyond: a short, dim, berry-pink corridor with a warm light spilling from the next room.
    // BoxGeometry face order is [+x, -x, +y, -y, +z, -z]. The +x face is the one that looks into the room,
    // so it is left out entirely (otherwise it would be a flat wall right behind the doorway). The other
    // five faces are double-sided and opaque: seen from the room through the doorway they are the inside of
    // the passage, and seen from any other orbit angle (above, or swung round behind the left wall) they
    // are the outside of a solid berry nook — so the corridor never turns into a see-through hole or pops.
    const corMat = (c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide });
    const corMouth = corMat(0x5a2b4a);
    corMouth.visible = false; corMouth.colorWrite = false; corMouth.depthWrite = false;
    const corridor = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.95, CW * 2 + 0.1), [corMouth, corMat(0x8a4b78), corMat(0x3d1f38), corMat(0x7a4a5e), corMat(0x6a3a5f), corMat(0x6a3a5f)]);
    corridor.position.set(-HALF - 0.85, 1.475, doorZ);
    g.add(corridor);
    const gcv = document.createElement('canvas'); gcv.width = gcv.height = 128;
    const gx = gcv.getContext('2d');
    const gg = gx.createRadialGradient(64, 84, 4, 64, 84, 84);
    gg.addColorStop(0, 'rgba(255,230,182,0.96)'); gg.addColorStop(0.42, 'rgba(255,196,128,0.42)'); gg.addColorStop(1, 'rgba(255,170,100,0)');
    gx.fillStyle = gg; gx.fillRect(0, 0, 128, 128);
    const glowTex = new THREE.CanvasTexture(gcv); glowTex.colorSpace = THREE.SRGBColorSpace;
    // glow card on the corridor's back wall: double-sided so it reads from either side, sized to sit just inside
    // the corridor's side walls (z half-width 0.61) instead of poking through them
    const hallGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.8), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    hallGlow.rotation.y = Math.PI / 2;
    hallGlow.position.set(-HALF - 1.66, 1.4, doorZ);
    g.add(hallGlow);
    const hallLamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffe2b0 }));
    hallLamp.position.set(-HALF - 1.05, 2.28, doorZ);
    g.add(hallLamp);

    // the leaf: an extruded pink slab with an arched cat flap cut through the bottom.
    // Built from the hinge outwards (hinge on the back jamb, leaf runs along +z). The leaf is exactly as wide
    // as the clear opening minus a 2 cm latch-side gap, so closed it fills the doorway and opened it clears the frame.
    const LEAF_W = CW * 2 - 0.02, LEAF_H = CLEAR_H - 0.02, LEAF_T = 0.07;
    const FLAP_Z = LEAF_W * 0.5, FLAP_HW = 0.19, FLAP_BOT = 0.07, FLAP_SPRING = 0.3, FLAP_TOP = FLAP_SPRING + FLAP_HW;
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0.02); leafShape.lineTo(LEAF_W, 0.02); leafShape.lineTo(LEAF_W, LEAF_H); leafShape.lineTo(0, LEAF_H); leafShape.lineTo(0, 0.02);
    const flapHole = new THREE.Path();
    flapHole.moveTo(FLAP_Z - FLAP_HW, FLAP_BOT);
    flapHole.lineTo(FLAP_Z - FLAP_HW, FLAP_SPRING);
    flapHole.absarc(FLAP_Z, FLAP_SPRING, FLAP_HW, Math.PI, 0, true);
    flapHole.lineTo(FLAP_Z + FLAP_HW, FLAP_BOT);
    flapHole.closePath();
    leafShape.holes.push(flapHole);
    const leafMat = std(PALETTE.aegean, { roughness: 0.74 });
    const leafDeep = std(PALETTE.aegeanDeep, { roughness: 0.74 });
    const leafLite = std(0xff7fb4, { roughness: 0.74 });

    // Hinge axis: z sits on the inner face of the back jamb (doorZ - CW) so the leaf sweeps along that face
    // instead of cutting through the jamb when it swings open; x is 2 cm further into the room than before
    // (-4.58), which centres the 7 cm leaf in the 26 cm frame lining: its back face clears the wall's inner
    // face (x -4.62) and its front face sits just behind the frame face (x -4.54), so no two surfaces are coplanar.
    const hinge = new THREE.Group();
    hinge.position.set(-HALF + 0.22, 0, doorZ - CW);
    const leafGeo = new THREE.ExtrudeGeometry(leafShape, { depth: LEAF_T, bevelEnabled: false, curveSegments: 12 });
    leafGeo.rotateY(-Math.PI / 2);                  // shape x → +z along the leaf, extrusion → -x (through the wall)
    const leafMesh = new THREE.Mesh(leafGeo, leafMat);
    leafMesh.position.x = LEAF_T / 2;
    leafMesh.castShadow = true; leafMesh.receiveShadow = true;
    hinge.add(leafMesh);
    // raised panels on both faces, clear of the cat flap
    for (const side of [1, -1]) {
      for (const [y, h] of [[0.88, 0.62], [1.46, 0.52], [2.05, 0.5]]) {
        hinge.add(box(0.03, h, 0.8, leafDeep, side * (LEAF_T / 2 + 0.012), y, FLAP_Z));
        hinge.add(box(0.035, h - 0.14, 0.66, leafLite, side * (LEAF_T / 2 + 0.02), y, FLAP_Z));
      }
    }
    // brass flap surround on the room side
    for (const s of [-1, 1]) hinge.add(box(0.02, FLAP_SPRING - FLAP_BOT + 0.02, 0.022, brassMat, LEAF_T / 2 + 0.022, (FLAP_SPRING + FLAP_BOT) / 2, FLAP_Z + s * (FLAP_HW + 0.016)));
    const flapArch = new THREE.Mesh(new THREE.TorusGeometry(FLAP_HW + 0.016, 0.013, 6, 18, Math.PI), brassMat);
    flapArch.rotation.y = Math.PI / 2;
    flapArch.position.set(LEAF_T / 2 + 0.022, FLAP_SPRING, FLAP_Z);
    hinge.add(flapArch);
    // the flap itself: a pink-tinted flexible panel hinged at the top of the arch, swinging both ways
    const flapShape = new THREE.Shape();
    const FW = FLAP_HW + 0.03, FH = (FLAP_TOP - FLAP_BOT) + 0.04;
    flapShape.moveTo(-FW, 0.02); flapShape.lineTo(-FW, -FH + 0.1); flapShape.quadraticCurveTo(-FW, -FH, -FW + 0.12, -FH);
    flapShape.lineTo(FW - 0.12, -FH); flapShape.quadraticCurveTo(FW, -FH, FW, -FH + 0.1); flapShape.lineTo(FW, 0.02); flapShape.lineTo(-FW, 0.02);
    const flapGeo = new THREE.ExtrudeGeometry(flapShape, { depth: 0.028, bevelEnabled: false, curveSegments: 6 });
    flapGeo.rotateY(-Math.PI / 2);
    const flapMat = std(0xff8fbd, { roughness: 0.38, transparent: true, opacity: 0.86 });
    flapMat.side = THREE.DoubleSide;               // the thin flap is seen from both sides of the door as it swings
    const flap = new THREE.Group();
    flap.position.set(0, FLAP_TOP, FLAP_Z);
    const flapMesh = new THREE.Mesh(flapGeo, flapMat);
    flapMesh.position.x = 0.014;
    flap.add(flapMesh);
    // a little brass paw print on the flap so it reads as a cat door
    flap.add(new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 6, 14), brassMat).translateX(0.036).translateY(-0.25).translateZ(0).rotateY(Math.PI / 2));
    for (const [dz, dy] of [[-0.055, -0.17], [0, -0.155], [0.055, -0.17]]) flap.add(ball(0.017, brassMat, 0.036, dy, dz, 6));
    hinge.add(flap);

    // brass knob on both faces, tiny house number plate, and butt hinges
    hinge.add(ball(0.058, brassMat, LEAF_T / 2 + 0.02, 1.2, LEAF_W - 0.14, 10));
    hinge.add(ball(0.042, brassMat, -(LEAF_T / 2 + 0.015), 1.2, LEAF_W - 0.14, 10));
    hinge.add(box(0.02, 0.16, 0.22, brassMat, LEAF_T / 2 + 0.012, 1.98, FLAP_Z));
    hinge.add(box(0.022, 0.14, 0.05, leafDeep, LEAF_T / 2 + 0.016, 1.98, FLAP_Z));
    for (const hy of [0.36, 2.12]) hinge.add(cyl(0.035, 0.035, 0.17, brassMat, 0, hy, 0.035, 8));   // knuckles sit on the leaf edge, just off the jamb face
    g.add(hinge);
    doorRig = { hinge, open: 0, target: 0, flap, flapOpen: 0 };
    g.userData.door = doorRig;
  }

  // braided rug sitting on a slightly wider berry underlay so the rim reads as a soft shadowed edge
  const rugUnder = new THREE.Mesh(new THREE.CircleGeometry(2.3 * rugScale + 0.14, 48), std(0xc9879f, { roughness: 1 }));
  rugUnder.rotation.x = -Math.PI / 2;
  rugUnder.position.set(rugPos[0], Math.max(0.006, rugPos[1] - 0.008), rugPos[2] + 0.02);
  rugUnder.receiveShadow = true;
  rugUnder.castShadow = false;
  g.add(rugUnder);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(2.3 * rugScale, 48), std(0xffffff, { map: rugTex, roughness: 0.98 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(...rugPos);
  rug.receiveShadow = true;
  g.add(rug);

  // window on back wall: white frame, pink shutters folded open, pale sill
  const win = new THREE.Group();
  const skyMat = std(0xffffff, { map: skyTexture('day'), emissive: 0xffffff, emissiveMap: skyTexture('day'), ei: 0.9 });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.9), skyMat);
  sky.position.set(0, 0, 0.02);
  win.add(sky);
  const frameMat = std(PALETTE.whitewash, { roughness: 0.7 });
  win.add(box(2.74, 0.13, 0.14, frameMat, 0, 0.98, 0.04));
  win.add(box(2.74, 0.13, 0.14, frameMat, 0, -0.98, 0.04));
  win.add(box(0.13, 2.1, 0.14, frameMat, -1.3, 0, 0.04));
  win.add(box(0.13, 2.1, 0.14, frameMat, 1.3, 0, 0.04));
  win.add(box(2.6, 0.07, 0.09, frameMat, 0, 0.08, 0.06));
  win.add(box(0.07, 1.9, 0.09, frameMat, 0, 0, 0.06));
  // pink shutters on either side
  for (const s of [-1, 1]) {
    const sh = new THREE.Group();
    sh.add(box(0.5, 2.08, 0.07, std(PALETTE.aegean, { roughness: 0.78 }), 0, 0, 0));
    for (let k = 0; k < 5; k++) sh.add(box(0.38, 0.05, 0.03, std(PALETTE.aegeanDeep, { roughness: 0.78 }), 0, -0.8 + k * 0.4, 0.045));
    sh.position.set(s * 1.62, 0, 0.08);
    sh.rotation.y = s * -0.16;
    win.add(sh);
  }
  // pink lintel strip + pale sill
  win.add(box(3.3, 0.12, 0.2, std(PALETTE.aegean, { roughness: 0.8 }), 0, 1.1, 0.05));
  win.add(box(3.3, 0.14, 0.4, std(0xf3d9e4, { roughness: 0.9 }), 0, -1.08, 0.16));
  win.position.set(-1.5, 2.08, -HALF + 0.22);
  g.add(win);
  g.userData.sky = skyMat;

  return g;
}

function curtain(x, color, flip = 1) {
  const g = new THREE.Group();
  const hex = '#' + (color & 0xffffff).toString(16).padStart(6, '0');
  // woven linen cloth with soft vertical stripes, plus real pleats pressed into the curved panel geometry
  const mat = std(0xffffff, { roughness: 0.97, map: clothTex(`curtain-${hex}`, hex, 'rgba(255,255,255,.22)', 'linen', 5, 4) });
  const geo = new THREE.CylinderGeometry(0.18, 0.3, 1.95, 22, 4, true, 0, Math.PI * 1.2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
    const a = Math.atan2(vx, vz);
    const k = 1 + 0.07 * Math.sin(a * 9 + vy * 1.4) + 0.028 * Math.sin(a * 17);
    pos.setX(i, vx * k); pos.setZ(i, vz * k);
  }
  geo.computeVertexNormals();
  const c = new THREE.Mesh(geo, mat);
  c.scale.set(1, 1, 0.5);
  c.rotation.y = flip > 0 ? 0.4 : -2.6;
  c.castShadow = true;
  g.add(c);
  // white tie-back with a thin gold cord over it, sized to sit over the pleats
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 8, 20), std(PALETTE.whitewash, { roughness: 0.9 }));
  tie.rotation.x = Math.PI / 2; tie.scale.set(1, 0.54, 1); tie.position.y = -0.42;
  g.add(tie);
  const cord = new THREE.Mesh(new THREE.TorusGeometry(0.302, 0.016, 6, 20), std(PALETTE.brass, { metalness: 0.45, roughness: 0.4 }));
  cord.rotation.x = Math.PI / 2; cord.scale.set(1, 0.54, 1); cord.position.y = -0.42;
  g.add(_small(cord));
  // little tassel bead hanging from the tie
  g.add(_small(ball(0.032, std(PALETTE.brass, { metalness: 0.45, roughness: 0.4 }), 0.0, -0.47, 0.205, 8)));
  g.position.set(x, 2.195, -HALF + 0.55);       // top of the panel at y 3.17 (level with the rod), 0.1 in front of it
  return g;
}

/* ---------------- hung snapshots (album photos framed on the room walls) ---------------- */

// Up to four hung snapshots per room, oldest hang first, always placed in the same slot order.
// A slot is { wall: 'back' | 'left', at, y }: wall 'back' hangs on the back wall at x = at, wall 'left' hangs on
// the left wall at z = at (the diorama's only two walls; both face into the room). Slots stay at eye-ish height
// (y 1.68–2.68) and clear of windows, shutters, curtains, shelves, cabinets, fairy lights, the wardrobe, the door
// opening and the existing art frames.
const PHOTO_FRAME_W = 0.56, PHOTO_FRAME_H = 0.40, PHOTO_FRAME_D = 0.03;
const PHOTO_PIC_W = 0.32, PHOTO_PIC_H = 0.22;
const PHOTO_SLOTS = {
  // back: free column between the window curtain (ends x ≈ 1.0) and the gallery (starts x ≈ 2.17)
  // left: free stretch of the left wall in front of the door, clear of the blossom tree (reaches z ≈ -1.45)
  living: [
    { wall: 'back', at: 1.68, y: 1.85 }, { wall: 'back', at: 1.68, y: 2.42 },
    { wall: 'left', at: -3.35, y: 2.05 }, { wall: 'left', at: -2.15, y: 2.05 },
  ],
  // back: on the tiled backsplash between the jug (x ≈ 0.66) and the upper cabinet/shelves (x ≈ 1.89), under the cabinet
  // left: free wall above the counter, left of the doorway
  kitchen: [
    { wall: 'back', at: 1.02, y: 1.68 }, { wall: 'left', at: -3.30, y: 2.05 },
    { wall: 'left', at: -1.95, y: 2.05 }, { wall: 'left', at: -3.30, y: 2.68 },
  ],
  // back: between the curtain (ends x ≈ 0.55) and the lucky bow above the bed (starts x ≈ 1.70), below the fairy lights
  // left: open wall, well clear of the doorway
  bedroom: [
    { wall: 'back', at: 1.25, y: 1.72 }, { wall: 'back', at: 1.25, y: 2.20 },
    { wall: 'left', at: -1.15, y: 2.05 }, { wall: 'left', at: -2.30, y: 2.05 },
  ],
  // back: between the window shutter (ends x ≈ 0.38) and the splashback's blue border strip (starts x ≈ 1.09)
  // left: free wall left of the doorway, clear of the stool and tiles
  bathroom: [
    { wall: 'back', at: 0.80, y: 1.72 }, { wall: 'back', at: 0.80, y: 2.22 },
    { wall: 'left', at: -3.45, y: 2.08 }, { wall: 'left', at: -2.15, y: 2.08 },
  ],
};
// Placeholder tints shown for the split second before a snapshot decodes (or if the browser cannot decode it).
const PHOTO_TINTS = [0xdff0ff, 0xffe0ee, 0xd9f5e6, 0xfff0b8];

/* Frames the snapshots hung in this room, oldest first, on free wall slots. Reads the latest game state that
   setRoom was called with. Safe with no photos at all (undefined/empty `photos` adds nothing), and safe in a
   non-browser harness where Image or canvas textures are unavailable (plain tinted picture instead). */
function hangPhotos(g, roomName, state) {
  const list = state && Array.isArray(state.photos) ? state.photos : [];
  const hung = list
    .filter((p) => p && p.hung === roomName && typeof p.img === 'string' && p.img.startsWith('data:image/'))
    .sort((a, b) => (a.hungAt || 0) - (b.hungAt || 0))
    .slice(0, 4);
  if (!hung.length) return;
  const slots = PHOTO_SLOTS[roomName] || PHOTO_SLOTS.living;
  // Every wall's plaster face is at -HALF + 0.18. The frame centre sits at -HALF + 0.255 (0.075 m in front of the
  // plaster), so the 3 cm frame spans -HALF + 0.24 … -HALF + 0.27: it clears the plaster (0.18), the dado (0.20,
  // top y 1.44), the kitchen splashback (0.19, top y 2.13) and the bathroom splashback (0.20) by 4–6 cm, and the
  // wall tiles (0.248, top y 1.52) stay below every slot. Nothing is coplanar with the wall or with the existing
  // gallery frames (centred at -HALF + 0.24, so their backs are 3 cm further back).
  const OUT = 0.255;
  const frameMat = std(0xd98fae, { roughness: 0.82 });          // dark wood frame
  const mountMat = std(0xfff8fb, { roughness: 0.92 });          // warm whitewash passepartout
  hung.forEach((p, i) => {
    const slot = slots[i]; if (!slot) return;
    const fg = new THREE.Group();
    const frame = box(PHOTO_FRAME_W, PHOTO_FRAME_H, PHOTO_FRAME_D, frameMat, 0, 0, 0);
    frame.castShadow = true; frame.receiveShadow = true;
    fg.add(frame);
    // passepartout: a slightly smaller board standing 2 mm proud of the frame's front (front face at local z 0.022)
    const mount = box(PHOTO_FRAME_W - 0.07, PHOTO_FRAME_H - 0.07, 0.02, mountMat, 0, 0, 0.012);
    mount.castShadow = false; mount.receiveShadow = true;
    fg.add(mount);
    // the print: a tinted placeholder plane at local z 0.028 (6 mm in front of the mount, never z-fighting)
    const tint = PHOTO_TINTS[i % PHOTO_TINTS.length];
    const picMat = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.85 });
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(PHOTO_PIC_W, PHOTO_PIC_H), picMat);
    pic.position.z = 0.028;
    pic.castShadow = false; pic.receiveShadow = false;
    fg.add(pic);
    // turn the snapshot into a texture; the render loop runs every frame, so the print appears as soon as the
    // data URL has decoded and needsUpdate is raised on load — no explicit redraw request is needed
    try {
      if (typeof Image !== 'undefined') {
        const tex = new THREE.Texture();
        if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        tex.userData.own = true;    // per-photo texture: disposeGroup frees it when the room is rebuilt (cached ones are left alone)
        const img = new Image();
        img.onload = () => {
          tex.image = img;
          tex.needsUpdate = true;
          picMat.map = tex; picMat.color.set(0xffffff); picMat.needsUpdate = true;
        };
        img.src = p.img;            // onerror leaves the tinted placeholder in place
      }
    } catch (err) { /* no Image / texture support here: keep the plain tinted print */ }
    // a barely-there crooked tilt so the frames feel hand-hung (±0.006–0.02 rad)
    fg.rotation.z = ((i % 2 ? -1 : 1) * (0.006 + (i * 0.005)));
    // hang on the chosen wall, turned to face into the room
    if (slot.wall === 'left') {
      fg.rotation.y = Math.PI / 2;                     // plane normal +z → +x, facing into the room
      fg.position.set(-HALF + OUT, slot.y, slot.at);
    } else {
      fg.position.set(slot.at, slot.y, -HALF + OUT);   // back wall frames already face +z
    }
    g.add(fg);
  });
}

/* Maplewood Park — the daytime-only outdoor room. A grassy meadow with a winding path, a duck pond,
   blossom trees, flower beds, a bench, a lamp post, a park sign, a low fence, drifting clouds and
   a big sky dome instead of walls, so it reads as open air from every orbit angle. */
function buildPark() {
  const g = new THREE.Group();
  const rnd = (() => { let s = 20261222; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();

  // ---- meadow ground
  const grassTex = canvasTex('park-grass-tex', 256, 256, (c, w, h) => {
    c.fillStyle = '#7cc97c'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) {
      const x = rnd() * w, y = rnd() * h;
      c.strokeStyle = i % 3 === 0 ? 'rgba(190,240,160,.42)' : 'rgba(56,132,76,.32)';
      c.lineWidth = 1.4 + rnd() * 1.6;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rnd() - 0.5) * 6, y - 6 - rnd() * 7); c.stroke();
    }
    for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.arc(rnd() * w, rnd() * h, 2 + rnd() * 3, 0, 6.3); c.fill(); }
  });
  grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping; grassTex.repeat.set(5, 5);
  const grass = box(HALF * 2 + 12, 0.2, HALF * 2 + 12, std(0xffffff, { map: grassTex, roughness: 1 }), 0, -0.1, 0);
  grass.castShadow = false; grass.receiveShadow = true; g.add(grass);
  // a paler mound ring around the play area so the horizon feels soft
  const farGrass = box(HALF * 2 + 30, 0.2, HALF * 2 + 30, std(0x86cf7f, { roughness: 1 }), 0, -0.24, 0);
  farGrass.castShadow = false; farGrass.receiveShadow = true; g.add(farGrass);

  // ---- winding path
  const pathMat = std(0xf1ddb0, { roughness: 0.96 });
  const pathXs = [];
  for (let i = 0; i < 11; i++) {
    const z = 5.6 - i * 1.12, x = Math.sin(i * 0.72) * 1.05;
    pathXs.push([x, z]);
    const slab = cyl(1, 1, 0.03, pathMat, x, 0.015, z, 22);
    slab.scale.set(0.7, 1, 0.92); slab.castShadow = false; slab.receiveShadow = true; g.add(slab);
  }

  // ---- duck pond on the left
  const pondMat = std(0x74cdea, { roughness: 0.18, metalness: 0.12, emissive: 0x1f6f96, ei: 0.22 });
  const pond = new THREE.Mesh(new THREE.CircleGeometry(1.6, 44), pondMat);
  pond.rotation.x = -Math.PI / 2; pond.position.set(-2.75, 0.03, -2.55); pond.scale.set(1.16, 0.82, 1); g.add(pond);
  const lilyMat = std(0x6fbf72, { roughness: 0.8 });
  for (const [lx, lz, lr] of [[-3.1, -2.2, 0.2], [-2.3, -2.9, 0.16], [-3.35, -2.95, 0.13]]) {
    const pad = cyl(lr, lr, 0.02, lilyMat, lx, 0.05, lz, 14); pad.scale.set(1, 1, 1); g.add(pad);
    g.add(ball(lr * 0.45, std(0xffc1dc, { roughness: 0.7 }), lx + lr * 0.15, 0.1, lz, 8));
  }
  const stoneMat = std(0xd8d3c8, { roughness: 0.95 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.2;
    const st = ball(0.17 + rnd() * 0.07, stoneMat, -2.75 + Math.cos(a) * 1.86, 0.05, -2.55 + Math.sin(a) * 1.34, 9);
    st.scale.set(1.2, 0.55, 1); g.add(st);
  }
  // two little ducks (plus a duckling that trails after its mum)
  const parkDucks = [];
  for (const [dx, dz, dy, ry, ds] of [[-2.5, -2.7, 0.05, 0.6, 1.15], [-3.15, -2.25, 0.05, -2.2, 1.0], [-2.82, -2.98, 0.05, 0.2, 0.62]]) {
    const duck = new THREE.Group();
    const duckBody = ball(0.17, std(0xfffaf0, { roughness: 0.8 }), 0, 0.14, 0, 14); duckBody.scale.set(1.25, 0.85, 0.95); duck.add(duckBody);
    duck.add(ball(0.11, std(0xfff0c8, { roughness: 0.8 }), 0.14, 0.3, 0.02, 12));
    const beak = cone(0.045, 0.1, std(0xf59a2e, { roughness: 0.6 }), 0.26, 0.29, 0.02, 8); beak.rotation.z = -Math.PI / 2; duck.add(beak);
    duck.add(ball(0.02, std(0x2a2228), 0.18, 0.33, 0.08, 6));
    duck.position.set(dx, dy, dz); duck.rotation.y = ry; duck.scale.setScalar(ds); g.add(duck);
    parkDucks.push({ obj: duck, x: dx, z: dz, ry, phase: parkDucks.length * 2.1, r: 0.28 + parkDucks.length * 0.12 });
  }
  // cattails and reeds around the pond's edge
  const reedMat = std(0x5a9a5e, { roughness: 0.9 }), cattailMat = std(0x7a4a2e, { roughness: 0.95 });
  for (const [rx, rz, rh] of [[-4.15, -1.55, 0.95], [-3.95, -1.75, 0.78], [-4.35, -1.85, 1.05], [-1.55, -3.6, 0.85], [-1.35, -3.35, 0.68], [-1.78, -3.4, 0.92], [-4.2, -3.3, 0.82]]) {
    g.add(cyl(0.018, 0.026, rh, reedMat, rx, rh / 2, rz, 6));
    const tip = cyl(0.05, 0.05, 0.22, cattailMat, rx, rh - 0.05, rz, 8); g.add(tip);
  }
  // a few floating petals and ripples so the water feels alive
  const petalMatP = std(0xffc6dc, { roughness: 0.8 });
  const pondPetals = [];
  for (const [px, pz] of [[-2.1, -2.35], [-3.0, -1.95], [-2.55, -3.05], [-3.45, -2.65]]) {
    const petal = ball(0.05, petalMatP, px, 0.06, pz, 7); petal.scale.set(1.3, 0.3, 0.9); petal.castShadow = false; g.add(petal);
    pondPetals.push({ obj: petal, x: px, z: pz, phase: px * 1.7 + pz });
  }

  // ---- trees, bushes and flowers
  const trunkMat = std(0x8f6142, { roughness: 0.95 });
  const treeAt = (x, z, s, blossom) => {
    const t = new THREE.Group();
    const trunk = cyl(0.15 * s, 0.24 * s, 1.8 * s, trunkMat, 0, 0.9 * s, 0, 12); t.add(trunk);
    const leafA = std(blossom ? 0xffb3d4 : 0x6fc27a, { roughness: 0.9 });
    const leafB = std(blossom ? 0xffcfe4 : 0x86d48c, { roughness: 0.9 });
    t.add(ball(1.02 * s, leafA, 0, 2.15 * s, 0, 16));
    t.add(ball(0.76 * s, leafB, 0.62 * s, 1.9 * s, 0.25 * s, 14));
    t.add(ball(0.7 * s, leafB, -0.58 * s, 1.95 * s, -0.18 * s, 14));
    t.add(ball(0.6 * s, leafA, 0.1 * s, 2.72 * s, 0.1 * s, 12));
    if (blossom) for (let i = 0; i < 12; i++) t.add(ball(0.075 * s, std(0xfff3f8, { roughness: 0.8 }), (rnd() - 0.5) * 2.1 * s, (1.6 + rnd() * 1.5) * s, (rnd() - 0.5) * 1.8 * s, 6));
    t.position.set(x, 0, z); t.scale.setScalar(1); g.add(t);
  };
  treeAt(-4.2, -3.7, 1.15, true);
  treeAt(4.25, -3.55, 1.2, true);
  treeAt(-0.2, -4.35, 0.92, false);
  treeAt(4.35, 2.45, 0.98, true);
  treeAt(-4.35, 1.9, 0.9, false);

  const bushMat = std(0x66b872, { roughness: 0.95 });
  for (const [bx, bz, br, bc] of [[-4.3, -1.4, 0.55, 0x66b872], [-3.6, -0.9, 0.4, 0x7bc985], [3.5, -2.1, 0.5, 0x66b872], [4.3, 0.1, 0.42, 0x7bc985], [-1.6, -4.4, 0.46, 0x66b872], [2.1, -4.5, 0.44, 0x7bc985], [-4.4, 3.7, 0.4, 0x66b872]]) {
    const b = ball(br, std(bc, { roughness: 0.95 }), bx, br * 0.62, bz, 14); b.scale.set(1.15, 0.82, 1.05); g.add(b);
  }
  const stemMat = std(0x4fa565, { roughness: 0.9 });
  const flowerCols = [0xff8fbd, 0xfff0a8, 0xffffff, 0xcdb4f6, 0xffb38a, 0xff6fa5];
  for (let i = 0; i < 70; i++) {
    const fx = (rnd() - 0.5) * 9.2, fz = (rnd() - 0.5) * 9.2;
    if (Math.hypot(fx + 2.75, fz + 2.55) < 2.05) continue;            // not in the pond
    if (Math.abs(fx - Math.sin(((5.6 - fz) / 1.12) * 0.72) * 1.05) < 0.55) { /* may fall on the path: a few do, like daisies in the cracks */ if (i % 4) continue; }
    const hgt = 0.16 + rnd() * 0.14;
    g.add(cyl(0.012, 0.014, hgt, stemMat, fx, hgt / 2, fz, 5));
    const head = ball(0.06 + rnd() * 0.025, std(flowerCols[i % flowerCols.length], { roughness: 0.8 }), fx, hgt + 0.02, fz, 8);
    head.scale.set(1, 0.7, 1); head.castShadow = false; g.add(head);
    g.add(ball(0.022, std(0xffd34d, { roughness: 0.7 }), fx, hgt + 0.05, fz, 6));
  }

  // ---- bench by the path, looking at the pond
  const bench = new THREE.Group();
  const wood = std(0xc98f5e, { roughness: 0.85 }), woodDark = std(0xa8744a, { roughness: 0.85 }), iron = std(0x4a4f5a, { roughness: 0.6, metalness: 0.3 });
  for (let i = 0; i < 3; i++) bench.add(box(1.6, 0.055, 0.13, wood, 0, 0.5, -0.14 + i * 0.14));
  for (let i = 0; i < 2; i++) bench.add(box(1.6, 0.13, 0.05, wood, 0, 0.74 + i * 0.17, -0.24).rotateX ? box(1.6, 0.13, 0.05, wood, 0, 0.74 + i * 0.17, -0.24) : null);
  for (const s of [-1, 1]) {
    bench.add(box(0.07, 0.52, 0.07, iron, s * 0.72, 0.26, 0.12));
    bench.add(box(0.07, 0.98, 0.07, iron, s * 0.72, 0.49, -0.24));
    bench.add(box(0.07, 0.06, 0.5, iron, s * 0.72, 0.64, 0.02));
    bench.add(box(0.09, 0.07, 0.56, woodDark, s * 0.74, 0.72, 0.0));
  }
  bench.add(box(1.7, 0.06, 0.08, woodDark, 0, 0.98, -0.24));
  bench.position.set(2.9, 0, 0.75); bench.rotation.y = -1.05; g.add(bench);

  // ---- lamp post (with a warm little lantern)
  const lamp = new THREE.Group();
  const lampMetal = std(0x3f5a4a, { roughness: 0.6, metalness: 0.35 });
  lamp.add(cyl(0.1, 0.14, 0.12, lampMetal, 0, 0.06, 0, 12));
  lamp.add(cyl(0.05, 0.065, 2.5, lampMetal, 0, 1.3, 0, 10));
  lamp.add(cone(0.24, 0.2, lampMetal, 0, 2.72, 0, 14));
  const bulb = ball(0.15, std(0xfff3c4, { emissive: 0xffd479, ei: 0.85, roughness: 0.4 }), 0, 2.56, 0, 14); lamp.add(bulb);
  lamp.position.set(1.85, 0, 2.75); g.add(lamp);

  // ---- park sign
  const signTex = canvasTex('park-sign-tex', 512, 192, (c, w, h) => {
    c.fillStyle = '#f7e8c4'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#8f6142'; c.lineWidth = 10; c.strokeRect(6, 6, w - 12, h - 12);
    c.fillStyle = '#4a6b3f'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 62px "Trebuchet MS", "Arial Black", sans-serif'; c.fillText('Maplewood', w / 2, 64);
    c.font = '900 58px "Trebuchet MS", "Arial Black", sans-serif'; c.fillText('Park', w / 2, 128);
    c.fillStyle = '#e0679a';
    for (const [hx, hy, r] of [[52, 40, 13], [w - 52, 40, 13], [52, h - 40, 13], [w - 52, h - 40, 13]]) {
      c.beginPath(); c.moveTo(hx, hy + r * 0.8); c.bezierCurveTo(hx - r * 1.5, hy - r * 0.4, hx - r * 0.3, hy - r * 1.2, hx, hy - r * 0.2);
      c.bezierCurveTo(hx + r * 0.3, hy - r * 1.2, hx + r * 1.5, hy - r * 0.4, hx, hy + r * 0.8); c.fill();
    }
  });
  const sign = new THREE.Group();
  sign.add(box(0.12, 1.5, 0.12, woodDark, -0.62, 0.75, 0));
  sign.add(box(0.12, 1.5, 0.12, woodDark, 0.62, 0.75, 0));
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.72), std(0xffffff, { map: signTex, roughness: 0.85 }));
  board.position.set(0, 1.42, 0.07); board.castShadow = true; sign.add(board);
  sign.add(box(1.96, 0.78, 0.06, wood, 0, 1.42, 0.03));
  sign.position.set(-3.65, 0, 4.0); sign.rotation.y = 0.42; g.add(sign);

  // ---- low fence along the back and right edges
  const fenceMat = std(0xf7f2e6, { roughness: 0.85 });
  for (let i = 0; i < 12; i++) {
    const x = -4.95 + i * 0.9;
    g.add(box(0.09, 0.78, 0.09, fenceMat, x, 0.39, -4.85));
  }
  g.add(box(10.2, 0.08, 0.05, fenceMat, 0, 0.28, -4.85));
  g.add(box(10.2, 0.08, 0.05, fenceMat, 0, 0.6, -4.85));
  for (let i = 0; i < 7; i++) g.add(box(0.09, 0.78, 0.09, fenceMat, 4.88, 0.39, -1.9 + i * 0.95));

  // ---- a second bench on the far side of the path, and raised flower beds
  const bench2 = bench.clone(true);
  bench2.position.set(-3.15, 0, 1.35); bench2.rotation.y = 1.25; g.add(bench2);
  const bedAt = (bx, bz, br, cols, n) => {
    g.add(cyl(br, br * 1.06, 0.16, std(0xe8d7ba, { roughness: 0.95 }), bx, 0.08, bz, 20));
    g.add(cyl(br - 0.14, br - 0.14, 0.05, std(0x6b4a35, { roughness: 1 }), bx, 0.175, bz, 18));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd() * 0.4, rr = (0.18 + rnd() * 0.58) * (br - 0.26);
      const fx = bx + Math.cos(a) * rr, fz = bz + Math.sin(a) * rr, hgt = 0.2 + rnd() * 0.18;
      g.add(cyl(0.013, 0.016, hgt, stemMat, fx, 0.2 + hgt / 2, fz, 5));
      const hd = ball(0.065 + rnd() * 0.025, std(cols[i % cols.length], { roughness: 0.8 }), fx, 0.22 + hgt, fz, 8);
      hd.scale.set(1, 0.72, 1); hd.castShadow = false; g.add(hd);
      g.add(ball(0.024, std(0xffd34d, { roughness: 0.7 }), fx, 0.25 + hgt, fz, 6));
    }
  };
  bedAt(1.15, -3.35, 0.42, [0xff8fbd, 0xfff0a8, 0xffffff, 0xcdb4f6], 13);
  bedAt(3.55, 2.0, 0.36, [0xffb38a, 0xff6fa5, 0xfff0a8], 10);

  // ---- bunting strung between tall striped poles along the back of the lawn
  const poleA = std(0xfff4e2, { roughness: 0.8 }), poleB = std(0xff8fbd, { roughness: 0.8 });
  for (const [px, pz, ph] of [[-4.55, -4.45, 2.9], [-0.9, -4.45, 3.05], [2.8, -4.45, 2.95]]) {
    for (let s = 0; s < 5; s++) g.add(cyl(0.065, 0.07, ph / 5, s % 2 ? poleB : poleA, px, (s + 0.5) * ph / 5, pz, 10));
    g.add(ball(0.11, std(0xffd34d, { roughness: 0.5, metalness: 0.2 }), px, ph + 0.07, pz, 12));
  }
  const bunA = buildBunting(3.65, 12, [0xff8fbd, 0xfff5fa, 0xcdb4f6, 0xfff0a8, 0xb8efd9], 0.36);
  bunA.position.set(-2.72, 2.72, -4.42); bunA.rotation.y = 0.03; g.add(bunA);
  const bunB = buildBunting(3.7, 12, [0xb8efd9, 0xfff0a8, 0xff8fbd, 0xcdb4f6, 0xfff5fa], 0.34);
  bunB.position.set(0.95, 2.78, -4.42); bunB.rotation.y = -0.03; g.add(bunB);
  const strings = new THREE.LineBasicMaterial({ color: 0xff7fb4 });
  for (const [x0, x1] of [[-4.55, -0.9], [-0.9, 2.8]]) {
    const pts = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector3(x0 + (x1 - x0) * t, 2.86 - 0.32 * (1 - (2 * t - 1) ** 2), -4.43)); }
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), strings));
  }

  // ---- a kite dancing high over the trees, with a ribbon tail
  const kite = new THREE.Group();
  const kiteMat = std(0xff7fb4, { roughness: 0.7 }), kiteMat2 = std(0xfff0a8, { roughness: 0.7 });
  const sailA = box(0.62, 0.62, 0.03, kiteMat, 0, 0, 0); sailA.rotation.z = Math.PI / 4; kite.add(sailA);
  const sailB = box(0.44, 0.44, 0.035, kiteMat2, 0, 0, 0.01); sailB.rotation.z = Math.PI / 4; kite.add(sailB);
  for (const s of [-1, 1]) { const spar = box(0.015, 1.05, 0.05, std(0x8f6142), 0, 0, 0.02); spar.rotation.z = s * Math.PI / 4; kite.add(spar); }
  const tail = [];
  for (let i = 0; i < 6; i++) {
    const bow = new THREE.Group();
    bow.add(ball(0.075, std(i % 2 ? 0xfff0a8 : 0xcdb4f6, { roughness: 0.8 }), -0.065, 0, 0, 8));
    bow.add(ball(0.075, std(i % 2 ? 0xfff0a8 : 0xcdb4f6, { roughness: 0.8 }), 0.065, 0, 0, 8));
    bow.position.set(Math.sin(i * 0.9) * 0.09, -0.58 - i * 0.27, 0); kite.add(bow); tail.push(bow);
  }
  kite.position.set(1.65, 5.4, -3.4); kite.scale.setScalar(1.15); g.add(kite);
  const kiteStringPts = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14; kiteStringPts.push(new THREE.Vector3(1.65 + Math.sin(t * 3.1) * 0.35 - t * 0.2, 0.15 + (5.0) * t, -3.4 + (5.35) * t * 0.98)); }
  const kiteString = new THREE.Line(new THREE.BufferGeometry().setFromPoints(kiteStringPts), new THREE.LineBasicMaterial({ color: 0xfff5fa }));
  g.add(kiteString);

  // ---- butterflies fluttering over the flower beds
  const butterflies = [];
  const bfCols = [0xff8fbd, 0xfff0a8, 0xcdb4f6, 0x8fdcff, 0xffb38a, 0xffffff];
  const bfSpots = [[1.15, 1.25, -3.35], [-3.15, 1.15, 1.35], [3.55, 1.1, 2.0], [-2.2, 1.3, -1.4], [0.6, 1.4, 1.9], [2.4, 1.2, -1.9]];
  for (let i = 0; i < bfSpots.length; i++) {
    const bf = new THREE.Group();
    const wingMat = std(bfCols[i % bfCols.length], { roughness: 0.7, emissive: bfCols[i % bfCols.length], ei: 0.12 });
    const wL = new THREE.Mesh(new THREE.CircleGeometry(0.11, 10), wingMat); wL.position.x = -0.1; wL.rotation.y = 0.5; bf.add(wL);
    const wR = new THREE.Mesh(new THREE.CircleGeometry(0.11, 10), wingMat); wR.position.x = 0.1; wR.rotation.y = -0.5; bf.add(wR);
    bf.add(ball(0.028, std(0x4a3a44), 0, 0, 0.03, 6));
    bf.position.set(bfSpots[i][0], bfSpots[i][1], bfSpots[i][2]);
    g.add(bf); butterflies.push({ obj: bf, wL, wR, x: bfSpots[i][0], y: bfSpots[i][1], z: bfSpots[i][2], phase: i * 1.37 });
  }

  // ---- a little wildflower ring around the park sign, plus a low picket gate at the path's start
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, fx = -3.65 + Math.cos(a) * 0.75, fz = 4.0 + Math.sin(a) * 0.55;
    g.add(cyl(0.012, 0.014, 0.2, stemMat, fx, 0.1, fz, 5));
    g.add(ball(0.06, std(flowerCols[(i + 2) % flowerCols.length], { roughness: 0.8 }), fx, 0.22, fz, 8));
  }
  for (const s of [-1, 1]) {
    g.add(box(0.12, 1.25, 0.12, poleA, s * 0.62, 0.62, 5.75));
    g.add(ball(0.09, std(0xffd34d, { roughness: 0.5, metalness: 0.2 }), s * 0.62, 1.32, 5.75, 10));
  }
  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.055, 8, 22, Math.PI), std(0xff8fbd, { roughness: 0.75 }));
  arch.position.set(0, 1.22, 5.75); g.add(arch);
  const archSignTex = canvasTex('park-arch-tex', 256, 64, (c, w, h) => {
    c.fillStyle = '#fff7e8'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#c2477e'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 30px "Trebuchet MS", "Arial Black", sans-serif'; c.fillText('welcome to the park', w / 2, h / 2 + 2);
  });
  const archSign = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.28), std(0xffffff, { map: archSignTex, roughness: 0.85 }));
  archSign.position.set(0, 1.96, 5.75); g.add(archSign);

  // ---- sky dome, sun and clouds
  const skyTex = canvasTex('park-sky-tex', 64, 256, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#63bcef'); gr.addColorStop(0.42, '#a9e2ff'); gr.addColorStop(0.68, '#e6f8e2'); gr.addColorStop(1, '#b7e69c');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(32, 24, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, toneMapped: false }));
  dome.position.y = -3; g.add(dome);
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xfff3ad, toneMapped: false });
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(2.3, 20, 14), sunMat); sunDisc.position.set(17, 17, -19); g.add(sunDisc);
  const sunHalo = new THREE.Mesh(new THREE.SphereGeometry(3.6, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff8cf, transparent: true, opacity: 0.28, toneMapped: false, depthWrite: false }));
  sunHalo.position.copy(sunDisc.position); g.add(sunHalo);
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const cloudSpecs = [[-13, 9.5, -16, 1.5], [10, 11, -17, 1.9], [-19, 13, 2, 1.7], [19, 12, 3, 1.5], [-4, 15, 16, 1.8], [14, 10, 15, 1.4]];
  const clouds = [];
  for (const [cx, cy, cz, cs] of cloudSpecs) {
    const cloud = new THREE.Group();
    for (const [ox, oy, oz, r] of [[0, 0, 0, 2.1], [2.3, -0.3, 0.3, 1.6], [-2.2, -0.4, -0.2, 1.5], [0.8, 0.8, -0.2, 1.5], [-1, 0.6, 0.3, 1.3]]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), cloudMat);
      puff.position.set(ox, oy, oz); puff.scale.set(1.2, 0.72, 1); cloud.add(puff);
    }
    cloud.position.set(cx, cy, cz); cloud.scale.setScalar(cs); g.add(cloud);
    clouds.push({ obj: cloud, x: cx, y: cy, z: cz, phase: cx * 0.13 });
  }

  const parkAnim = { ducks: parkDucks, petals: pondPetals, clouds, kite, tail, butterflies, bunA, bunB, pondMat, sunHalo };
  return { group: g, anchors: [], lights: {}, dynamics: { shell: g, park: true, parkAnim } };
}

/* Keepsakes that park friends bring the first time they visit Rin's flat. Each little prop sits
   in a row along the front of the living room; setParkGifts() shows only the ones she has been given. */
function buildParkGift(prop) {
  const g = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xe8fbff, roughness: 0.08, metalness: 0, transmission: 0.55, transparent: true, opacity: 0.55 });
  const pinkM = std(0xff8fbd, { roughness: 0.7 });
  if (prop === 'clover') {
    // a glass jam jar with a lucky four-leaf clover and a gingham lid
    g.add(cyl(0.11, 0.115, 0.22, glass, 0, 0.115, 0, 16));
    const lid = cyl(0.12, 0.12, 0.035, std(0xffb0cf, { roughness: 0.7 }), 0, 0.24, 0, 16); g.add(lid);
    g.add(ball(0.035, std(0xfff5a8, { roughness: 0.6 }), 0, 0.27, 0, 8));
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + 0.4, leaf = ball(0.055, std(0x5fc77a, { roughness: 0.75, emissive: 0x2e8a4a, ei: 0.15 }), Math.cos(a) * 0.045, 0.15 + Math.sin(a) * 0.045, 0, 10);
      leaf.scale.set(1.1, 0.45, 0.9); leaf.rotation.z = a; g.add(leaf);
    }
    g.add(cyl(0.008, 0.008, 0.13, std(0x4fa565), 0, 0.08, 0, 6));
  } else if (prop === 'tote') {
    // a patchwork tote bag standing up, with two handles and an embroidered heart
    g.add(box(0.34, 0.34, 0.1, std(0xf6a8c6, { roughness: 0.95 }), 0, 0.17, 0));
    g.add(box(0.12, 0.34, 0.104, std(0xb8efd9, { roughness: 0.95 }), -0.11, 0.17, 0));
    g.add(box(0.12, 0.12, 0.106, std(0xfff0a8, { roughness: 0.95 }), 0.11, 0.28, 0));
    g.add(box(0.12, 0.12, 0.106, std(0xcdb4f6, { roughness: 0.95 }), 0.11, 0.06, 0));
    for (const s of [-1, 1]) {
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 7, 18, Math.PI), std(0xd9588f, { roughness: 0.8 }));
      h.position.set(s * 0.075, 0.36, 0);
      g.add(h);
    }
    const heart = buildHeart(0.055, std(0xff5c93, { roughness: 0.7 })); heart.position.set(0, 0.2, 0.065); g.add(heart);
  } else if (prop === 'crocplush') {
    // a hand-sewn crocodile plushie in a pink harness
    const green = std(0x6fc77a, { roughness: 0.95 }), pale = std(0xc8f0b8, { roughness: 0.95 });
    const body = ball(0.17, green, 0, 0.13, 0, 14); body.scale.set(1.35, 0.82, 0.9); g.add(body);
    const head = ball(0.13, green, 0.2, 0.17, 0, 12); g.add(head);
    const snout = ball(0.1, pale, 0.3, 0.13, 0, 12); snout.scale.set(1.5, 0.55, 0.85); g.add(snout);
    for (const s of [-1, 1]) {
      g.add(ball(0.035, std(0xffffff, { roughness: 0.5 }), 0.25, 0.26, s * 0.075, 8));
      g.add(ball(0.018, std(0x2a2228), 0.265, 0.265, s * 0.095, 6));
      g.add(ball(0.045, green, 0.05, 0.045, s * 0.11, 8));
      g.add(ball(0.045, green, -0.12, 0.045, s * 0.11, 8));
    }
    const tail = cone(0.09, 0.34, green, -0.3, 0.1, 0, 10); tail.rotation.z = Math.PI / 2 - 0.25; g.add(tail);
    for (const [bx, by] of [[-0.08, 0.27], [-0.02, 0.29], [0.04, 0.27]]) g.add(ball(0.035, std(0x4fa565), bx, by, 0, 7));
    const harness = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.022, 7, 20), pinkM); harness.rotation.y = Math.PI / 2; harness.position.set(0.09, 0.13, 0); harness.scale.set(0.9, 0.95, 1.1); g.add(harness);
    const bow = buildBow(0.06, pinkM); bow.position.set(0.09, 0.3, -0.03); bow.rotation.x = -0.4; g.add(bow);
  } else if (prop === 'bows') {
    // three silky bows mounted on a ribbon card
    g.add(box(0.42, 0.26, 0.03, std(0xfff7ee, { roughness: 0.9 }), 0, 0.15, 0));
    g.add(box(0.46, 0.05, 0.04, std(0xffd6e6, { roughness: 0.8 }), 0, 0.29, 0));
    const cols = [0xff5c93, 0xcdb4f6, 0xfff0d8];
    cols.forEach((c, i) => { const b = buildBow(0.07, std(c, { roughness: 0.55 })); b.position.set(-0.13 + i * 0.13, 0.14 + (i === 1 ? 0.03 : 0), 0.035); g.add(b); });
    g.add(box(0.08, 0.22, 0.05, std(0xf6a8c6, { roughness: 0.9 }), 0, 0.13, -0.06));
  } else if (prop === 'posy') {
    // a jam-jar posy of marigolds, daisies and a pink rose
    g.add(cyl(0.1, 0.09, 0.2, glass, 0, 0.1, 0, 16));
    g.add(cyl(0.105, 0.105, 0.02, std(0xffd6e6, { roughness: 0.8 }), 0, 0.19, 0, 16));
    const stemM = std(0x4fa565, { roughness: 0.9 });
    const heads = [[0, 0.44, 0, 0.075, 0xffb23e], [-0.11, 0.39, 0.03, 0.07, 0xfff6d8], [0.11, 0.4, -0.02, 0.07, 0xff7fb0], [0.03, 0.37, 0.1, 0.06, 0xfff6d8], [-0.06, 0.35, -0.09, 0.065, 0xffb23e], [0.14, 0.34, 0.06, 0.06, 0xff9cc4]];
    for (const [hx, hy, hz, hr, hc] of heads) {
      const s = cyl(0.008, 0.01, hy - 0.15, stemM, hx * 0.4, 0.15 + (hy - 0.15) / 2, hz * 0.4, 5); s.rotation.z = -hx * 1.3; s.rotation.x = hz * 1.3; g.add(s);
      const hd = ball(hr, std(hc, { roughness: 0.75 }), hx, hy, hz, 10); hd.scale.set(1, 0.8, 1); g.add(hd);
      g.add(ball(hr * 0.35, std(hc === 0xfff6d8 ? 0xffd34d : 0xfff0a8, { roughness: 0.7 }), hx, hy, hz + hr * 0.72, 7));
    }
    for (const s of [-1, 1]) { const leaf = ball(0.06, std(0x6fc77a, { roughness: 0.9 }), s * 0.09, 0.27 + (s > 0 ? 0.04 : 0), 0.02, 8); leaf.scale.set(1.2, 0.45, 0.8); leaf.rotation.z = s * 0.7; g.add(leaf); }
  }
  return g;
}

function buildLiving(state, owned) {
  const g = new THREE.Group();
  const shell = roomShell({
    floorTex: checkerTilesTexture('floor-living', '#ffe1ee', '#ffd0e2', '#f4b6cf', 6),
    wallTex: plasterTexture('wall-living', '#fff0f7', '#ffdcec', 'rgba(255,143,189,.07)', 'hearts', 'rgba(255,143,189,.15)'),
    dadoColor: 0xffc4da,
    bandKey: 'white',
    doorZ: 2.9,
    rugTex: rugTexture('rug-living', '#ff8fbd', '#fff5fa', 'rgba(255,245,250,.85)', '#ff5fa2'),
    rugPos: [0.1, 0.02, 0.5], rugScale: 1.05,
  });
  g.add(shell);

  const windowAnchor = new THREE.Vector3(-1.5, 2.05, -4.3);
  g.add(curtain(-3.72, PALETTE.aegean, 1));
  g.add(curtain(0.72, PALETTE.aegean, -1));
  // brass curtain rod with ball finials
  const rodM = std(PALETTE.brass, { metalness: 0.55, roughness: 0.3 });
  g.add(cyl(0.03, 0.03, 5.0, rodM, -1.5, 3.17, -HALF + 0.45, 10).rotateZ(Math.PI / 2));
  for (const s of [-1, 1]) g.add(ball(0.07, rodM, -1.5 + s * 2.52, 3.17, -HALF + 0.45, 10));

  // pink bench-sofa with two kitty plushies tucked against the cushions
  const sofa = buildSofa();
  sofa.position.set(2.15, 0, -3.25);
  sofa.rotation.y = -0.06;
  for (const [px, pz, ry, sc, bc] of [[-0.5, -0.12, 0.18, 0.56, 0xff3d6e], [0.58, -0.1, -0.2, 0.52, 0xff8fbd]]) {
    const pl = buildKittyPlush(sc, bc);
    pl.position.set(px, 0.67, pz);
    pl.rotation.y = ry;
    sofa.add(pl);
  }
  g.add(sofa);
  // a big cuddly kitty plush on the floor beside the sofa — far enough right of the sofa's arm (x ≈ 3.69)
  // that its round head and bow stay completely clear of the frame
  const bigPlush = buildKittyPlush(1.2, 0xff3d6e);
  bigPlush.position.set(4.22, 0, -2.72);
  bigPlush.rotation.y = -0.8;
  g.add(bigPlush);
  // an extra cuddly pile of three plushies once the player owns the plushie pile
  if (owned('kitty-plush')) {
    const pile = new THREE.Group();
    const pileDefs = [[-0.36, 0, 0.08, 0.95, 0xff3d6e, 0.4], [0.34, 0, 0.12, 0.9, 0xff8fbd, -0.5], [0.0, 0.02, -0.34, 1.0, 0xcdb4f6, 0.1]];
    for (const [px, py, pz, sc, bc, ry] of pileDefs) {
      const pl = buildKittyPlush(sc, bc);
      pl.position.set(px, py, pz);
      pl.rotation.y = ry;
      pile.add(pl);
    }
    pile.position.set(1.75, 0, 2.35);
    g.add(pile);
  }

  // potted blossom tree, lamp
  const plant = buildPlant(1.15);
  plant.position.set(-4.0, 0, -0.65);
  g.add(plant);
  const lamp = buildLamp(true);
  lamp.position.set(-2.55, 0, -2.05);
  g.add(lamp);

  // flower vase beside the door
  const flowerVase = buildAmphora(1.0);
  flowerVase.position.set(-4.15, 0, 0.55);
  flowerVase.rotation.y = 1.1;
  g.add(flowerVase);

  // wicker basket of yarn with a trailing loose end, tucked between the flower vase and the door
  const yarn = new THREE.Group();
  yarn.add(cyl(0.26, 0.2, 0.3, std(0xffffff, { roughness: 0.95, map: weaveTexture('yarn-basket', '#f6d3e0', '#ffe9f1', '#d9a9bd', 3, 1) }), 0, 0.15, 0, 18));
  yarn.add(new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 7, 22), std(0xffffff, { roughness: 0.95, map: weaveTexture('yarn-rim', '#e9b9cc', '#f8d8e4', '#cf9bb0', 3, 1) })).translateY(0.3).rotateX(Math.PI / 2));
  const yarnBalls = [[0.07, 0.34, 0.04, 0.1, PALETTE.aegean, 0], [-0.08, 0.35, -0.05, 0.095, PALETTE.terracotta], [0.01, 0.4, -0.08, 0.08, PALETTE.lemon]];
  yarnBalls.forEach(([bx, by, bz, br, c], i) => {
    const yb = ball(br, std(c, { roughness: 1 }), bx, by, bz, 12); yarn.add(yb);
    for (let k = 0; k < 2; k++) yarn.add(new THREE.Mesh(new THREE.TorusGeometry(br * (0.72 - k * 0.22), 0.012, 5, 16), std(c, { roughness: 1 })).translateX(bx).translateY(by).translateZ(bz).rotateX(1.2 + k * 0.5).rotateY(0.4));
  });
  const looseYarn = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 6, 16, Math.PI * 1.3), std(PALETTE.aegean, { roughness: 1 }));
  looseYarn.rotation.x = -Math.PI / 2; looseYarn.position.set(0.3, 0.025, 0.14); yarn.add(looseYarn);
  // a knitting needle pair poking out
  for (const s of [-1, 1]) { const nd = cyl(0.012, 0.012, 0.42, std(PALETTE.driftwood, { roughness: 0.7 }), 0.06 + s * 0.03, 0.42, 0.05, 6); nd.rotation.z = s * 0.35; yarn.add(nd); }
  yarn.position.set(-4.12, 0, 1.36);
  yarn.rotation.y = 0.4;
  g.add(yarn);
  // and a round cotton pouf near the right wall beyond the record player
  const pouf = new THREE.Group();
  const poufPink = std(0xffffff, { roughness: 0.96, map: clothTex('pouf-pink', '#ff8fbd', 'rgba(255,255,255,.32)', 'boucle', 4, 2) });
  pouf.add(cyl(0.36, 0.4, 0.2, poufPink, 0, 0.1, 0, 26));
  pouf.add(cyl(0.4, 0.36, 0.16, std(0xffffff, { roughness: 0.97, map: clothTex('pouf-white', '#fff8fb', 'rgba(226,186,204,.5)', 'linen', 4, 2) }), 0, 0.26, 0, 26));
  pouf.add(new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 8, 26), poufPink).translateY(0.33).rotateX(Math.PI / 2));
  // braided piping cords at the seam and a little row of tassels
  pouf.add(new THREE.Mesh(new THREE.TorusGeometry(0.402, 0.014, 6, 28), std(PALETTE.whitewash, { roughness: 0.9 })).translateY(0.2).rotateX(Math.PI / 2));
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + 0.2;
    pouf.add(_small(cyl(0.022, 0.03, 0.07, std(PALETTE.creamDeep, { roughness: 0.95 }), Math.cos(a) * 0.375, 0.14, Math.sin(a) * 0.375, 7)));
  }
  pouf.add(ball(0.05, std(PALETTE.terracotta, { roughness: 0.95 }), 0, 0.36, 0, 10));
  for (let i = 0; i < 6; i++) {                                         // stitched seams around the middle band
    const a = i * Math.PI / 3;
    pouf.add(box(0.03, 0.2, 0.03, std(PALETTE.aegeanDeep, { roughness: 0.95 }), Math.cos(a) * 0.385, 0.22, Math.sin(a) * 0.385, -a));
  }
  pouf.position.set(2.5, 0, 3.42);
  g.add(pouf);

  // blossom vine spilling out of the back-right corner
  // scaled down and nudged in so the outermost bloom tip (0.62 * 0.9 = 0.56 from the pot axis) stays inside the floor edge at x 4.8
  const boug = buildBlossom(0.9);
  boug.position.set(4.24, 0, -4.0);
  g.add(boug);

  // bow-and-heart charm hanging by the door (the old wall eye, now a cute medallion)
  const eye = buildEvilEye(0.17);
  eye.rotation.y = Math.PI / 2;
  eye.position.set(-HALF + 0.3, 2.25, 3.95);
  g.add(eye);
  g.add(cyl(0.008, 0.008, 0.3, std(PALETTE.driftwood), -HALF + 0.3, 2.55, 3.95, 6));

  // gallery of cute pastel pictures on the back wall
  artFrame(g, 2.72, 2.7, 0.82, 0.82, 'lucky-bow', PALETTE.aegean);
  artFrame(g, 3.92, 2.72, 1.06, 0.82, 'boat', PALETTE.whitewash);
  artFrame(g, 2.78, 1.76, 0.74, 0.82, 'leaf', PALETTE.aegean);
  artFrame(g, 3.82, 1.8, 0.56, 0.56, 'meander', PALETTE.whitewash);

  // ---- extra cosy touches: a pennant garland over the window, kitty wall stickers, a floating shelf
  //      with a trailing plant and books, and a little tea table beside the sofa ----
  const livingBunting = buildBunting(3.9, 11, [0xff8fbd, 0xfff5fa, 0xcdb4f6, 0xfff0a8, 0xb8efd9], 0.27);
  livingBunting.position.set(-1.45, 3.62, -HALF + 0.3);
  g.add(livingBunting);
  g.add(decal(stickerTex('living-kitty', 'kitty', '#ffd1e3', '#ffffff', '#ff5fa2'), 0.62, 0.62, 1.32, 3.42, -HALF + 0.22));
  g.add(decal(stickerTex('living-melody', 'melody', '#ffe3ef', '#ff9ccb', '#ff4f8f'), 0.56, 0.56, 2.42, 3.5, -HALF + 0.22));
  g.add(decal(stickerTex('living-kuromi', 'kuromi', '#e3d4f7', '#2a2230', '#ff5fa2'), 0.5, 0.5, -HALF + 0.22, 3.6, 2.72, Math.PI / 2));
  g.add(decal(stickerTex('living-paw', 'paw', '#fff0f7', '#ff8fbd', '#ff5fa2'), 0.44, 0.44, -3.25, 3.25, -HALF + 0.22));
  g.add(decal(stickerTex('living-heart', 'heart', '#fff0f7', '#ff8fbd', '#ff5fa2'), 0.36, 0.36, -0.2, 3.75, -HALF + 0.22));

  const shelf = new THREE.Group();
  const shelfWood = std(0xffffff, { roughness: 0.84, map: woodGrainTex('living-shelf', '#ffb8d6', 'rgba(214,120,160,.36)', 2, 1) });
  shelf.add(box(0.32, 0.06, 1.0, shelfWood, 0, 0, 0));
  shelf.add(box(0.05, 0.16, 0.05, std(0xffffff, { roughness: 0.8 }), 0.02, -0.1, -0.36));
  shelf.add(box(0.05, 0.16, 0.05, std(0xffffff, { roughness: 0.8 }), 0.02, -0.1, 0.36));
  const shelfPlant = buildMiniPlant(0.62, 0xff8fbd, 0x7fcfa6);
  shelfPlant.position.set(-0.02, 0.03, -0.28); shelf.add(shelfPlant);
  // trailing string-of-hearts vine spilling over the shelf edge
  for (let i = 0; i < 9; i++) {
    const leaf = ball(0.045, std(i % 2 ? 0x8fd9b0 : 0xa8e6c4, { roughness: 0.9 }), 0.11 + (i % 2) * 0.035, -0.02 - i * 0.065, -0.36 - Math.sin(i * 0.7) * 0.05, 8);
    leaf.scale.set(0.85, 1, 0.45); shelf.add(leaf);
  }
  for (const [bz, bh, bc] of [[0.03, 0.34, 0xff8fbd], [0.1, 0.29, 0xcdb4f6], [0.17, 0.32, 0xfff0a8], [0.24, 0.27, 0xb8efd9]]) {
    shelf.add(box(0.2, bh, 0.055, std(bc, { roughness: 0.9 }), -0.03, 0.03 + bh / 2, bz));
  }
  // a tiny glass jar of fairy lights on the shelf
  shelf.add(cyl(0.075, 0.075, 0.16, std(0xfff2c8, { emissive: 0xffc46a, ei: 0.9, roughness: 0.3 }), 0.02, 0.11, 0.08, 12));
  const shelfMelody = buildMelodyFigurine(0.36);
  shelfMelody.position.set(0.0, 0.03, 0.16);
  shelfMelody.rotation.y = 1.15;
  shelf.add(shelfMelody);
  shelf.position.set(-HALF + 0.26, 2.18, 1.1);   // clear of the doorway (the door opening spans z 2.28…3.52)
  g.add(shelf);

  const teaTable = new THREE.Group();
  const teaPink = std(PALETTE.aegeanDeep, { roughness: 0.75 });
  teaTable.add(cyl(0.07, 0.11, 0.05, teaPink, 0, 0.03, 0, 18));
  teaTable.add(cyl(0.045, 0.055, 0.46, teaPink, 0, 0.28, 0, 12));
  teaTable.add(cyl(0.33, 0.33, 0.05, std(0xfffafd, { roughness: 0.6 }), 0, 0.53, 0, 26));
  teaTable.add(new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.026, 7, 28), std(PALETTE.hotPink, { roughness: 0.8 })).translateY(0.555).rotateX(Math.PI / 2));
  // a doily, a mug of cocoa, a little plate with a kitty biscuit and a stack of two books
  teaTable.add(cyl(0.2, 0.2, 0.012, std(0xfff5fa, { roughness: 0.95 }), 0.04, 0.563, 0.02, 20));
  teaTable.add(cyl(0.065, 0.055, 0.11, std(0xff7fb4, { roughness: 0.4 }), 0.07, 0.62, 0.05, 14));
  teaTable.add(new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.013, 6, 12), std(0xff7fb4, { roughness: 0.4 })).translateX(0.15).translateY(0.62).translateZ(0.05).rotateY(0.5));
  teaTable.add(cyl(0.055, 0.055, 0.012, std(0x6b4326, { roughness: 0.7 }), 0.07, 0.678, 0.05, 12));
  teaTable.add(cyl(0.11, 0.11, 0.018, std(0xfffafd, { roughness: 0.4 }), -0.11, 0.566, 0.11, 18));
  const biscuit = ball(0.06, std(0xd9a86a, { roughness: 0.9 }), -0.11, 0.6, 0.11, 10); biscuit.scale.set(1.2, 0.3, 0.85); teaTable.add(biscuit);
  teaTable.add(box(0.28, 0.05, 0.22, std(PALETTE.lilac, { roughness: 0.9 }), -0.06, 0.6, -0.16, 0.2));
  teaTable.add(box(0.26, 0.045, 0.2, std(0xfff0a8, { roughness: 0.9 }), -0.05, 0.648, -0.16, 0.05));
  teaTable.position.set(-0.78, 0, -3.18);
  g.add(teaTable);

  // ---- tea & biscuits set (idle prop only — no hotspot): a plump teapot, a second cup and a plate of biscuits on the tea table ----
  const teaSet = new THREE.Group();
  const teaSteam = new THREE.Group();
  {
    const potPink = std(0xff9dc6, { roughness: 0.4 });
    const potWhite = std(0xfffafd, { roughness: 0.5 });
    const pot = new THREE.Group();
    const potBody = ball(0.085, potPink, 0, 0.085, 0, 16); potBody.scale.set(1, 0.9, 1); pot.add(potBody);
    pot.add(cyl(0.05, 0.072, 0.028, potWhite, 0, 0.014, 0, 14));                       // little foot
    pot.add(cyl(0.024, 0.032, 0.04, potWhite, 0, 0.158, 0, 12));                       // lid
    pot.add(ball(0.022, potPink, 0, 0.185, 0, 10));                                    // knob
    const spout = cyl(0.018, 0.036, 0.11, potPink, 0.1, 0.1, 0, 10); spout.rotation.z = -0.95; pot.add(spout);
    const potHandle = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.013, 6, 14, Math.PI * 1.3), potPink);
    potHandle.position.set(-0.08, 0.088, 0); potHandle.rotation.z = Math.PI * 0.36; pot.add(potHandle);
    const potHeart = buildHeart(0.075, potWhite); potHeart.position.set(0, 0.092, 0.083); pot.add(potHeart);
    pot.position.set(0.02, 0, 0.2);
    teaSet.add(pot);
    // a second cup & saucer
    const tc = new THREE.Group();
    tc.add(cyl(0.062, 0.05, 0.012, potWhite, 0, 0.006, 0, 18));
    tc.add(cyl(0.04, 0.032, 0.062, potPink, 0, 0.043, 0, 16));
    tc.add(cyl(0.034, 0.034, 0.008, std(0xb86a3a, { roughness: 0.6 }), 0, 0.072, 0, 14));
    const tcH = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.009, 6, 12), potPink); tcH.position.set(0.048, 0.045, 0); tc.add(tcH);
    tc.position.set(0.255, 0, 0.04);
    teaSet.add(tc);
    // a little plate of biscuits
    const bp = new THREE.Group();
    bp.add(cyl(0.08, 0.06, 0.016, potWhite, 0, 0.008, 0, 18));
    for (const [bx, bz, br, bc] of [[-0.028, 0.015, 0.4, 0xe2ad6f], [0.03, -0.015, -0.5, 0xf0c384], [0.0, 0.032, 1.1, 0xdba362]]) {
      const bk = cyl(0.034, 0.034, 0.016, std(bc, { roughness: 0.9 }), bx, 0.03 + (bc === 0xf0c384 ? 0.012 : 0), bz, 12);
      bk.rotation.y = br; bp.add(bk);
      bp.add(ball(0.009, std(0xff7fb4, { roughness: 0.6 }), bx, 0.04 + (bc === 0xf0c384 ? 0.012 : 0), bz, 6));
    }
    bp.position.set(0.19, 0, -0.16);
    teaSet.add(bp);
    // steam curling from the spout
    for (let i = 0; i < 3; i++) {
      const op = 0.36 - i * 0.06;
      const puff = ball(0.03, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: op, depthWrite: false }), 0, 0, 0, 8);
      puff.castShadow = false; puff.receiveShadow = false; puff.userData.baseOp = op; puff.userData.seed = i * 1.7;
      teaSteam.add(puff);
    }
    teaSteam.position.set(0.1, 0.14, 0.2);
    teaSet.add(teaSteam);
  }
  teaSet.position.set(-0.78, 0.555, -3.18);
  g.add(teaSet);

  // ---- cosy reading corner (idle prop only — no hotspot): a little bookcase against the left wall with a squishy beanbag in front ----
  const readCorner = new THREE.Group();
  {
    const bcWood = std(0xffffff, { roughness: 0.84, map: woodGrainTex('living-bookcase', '#ffb8d6', 'rgba(214,120,160,.36)', 2, 1) });
    const bcDeep = std(0xffffff, { roughness: 0.84, map: woodGrainTex('living-bookcase-deep', '#f26aa6', 'rgba(178,62,120,.4)', 2, 1) });
    const bcWhite = std(0xfffafd, { roughness: 0.7 });
    const bc = new THREE.Group();
    bc.add(box(0.98, 0.06, 0.32, bcDeep, 0, 0.03, 0));                                   // plinth
    bc.add(box(1.02, 0.05, 0.34, bcWhite, 0, 1.925, 0));                                 // white cornice
    for (const sx of [-0.465, 0.465]) bc.add(box(0.05, 1.9, 0.3, bcWood, sx, 0.95, 0));
    bc.add(box(0.93, 1.8, 0.03, bcDeep, 0, 0.95, -0.13));
    for (const sy of [0.42, 0.84, 1.26, 1.62]) bc.add(box(0.9, 0.035, 0.27, bcWood, 0, sy, 0));
    const bcCols = [0xff8fbd, 0xfff0a8, 0xcdb4f6, 0xb8efd9, 0x9ed6f5, 0xffb38f, 0xfffafd, 0xff5fa2];
    for (let r = 0; r < 4; r++) {
      const baseY = [0.06, 0.46, 0.88, 1.28][r];
      const n = r === 2 ? 5 : 8;
      for (let i = 0; i < n; i++) {
        const bh = 0.24 + ((i * 7 + r * 3) % 5) * 0.024;
        const bw = 0.05 + ((i + r) % 2) * 0.014;
        bc.add(box(bw, bh, 0.2, std(bcCols[(i * 3 + r * 5) % bcCols.length], { roughness: 0.9 }), -0.37 + i * 0.1, baseY + bh / 2, 0.02));
      }
    }
    // a little pile of books, a heart ornament and a tiny pot plant on the very top
    bc.add(box(0.24, 0.035, 0.17, std(0xfff0a8, { roughness: 0.9 }), 0.23, 0.9, 0.03, 0.1));
    bc.add(box(0.22, 0.03, 0.16, std(0xcdb4f6, { roughness: 0.9 }), 0.22, 0.935, 0.03, -0.08));
    const bcHeart = buildHeart(0.075, std(0xff5fa2, { roughness: 0.5 })); bcHeart.position.set(0.22, 1.0, 0.08); bc.add(bcHeart);
    const bcPlant = buildMiniPlant(0.5, 0xfffafd, 0x7fcfa6); bcPlant.position.set(-0.3, 1.95, 0); bc.add(bcPlant);
    const bcBooks = buildKittyPlush(0.3, 0xff8fbd); bcBooks.position.set(0.16, 1.95, 0); bcBooks.rotation.y = 0.3; bc.add(bcBooks);
    bc.position.set(-4.43, 0, -2.92);
    bc.rotation.y = Math.PI / 2;
    readCorner.add(bc);
    // squishy beanbag
    const bean = new THREE.Group();
    const beanMat = std(0xffb0d2, { roughness: 0.96 });
    const beanBody = ball(0.37, beanMat, 0, 0.14, 0, 22); beanBody.scale.set(1.08, 0.56, 1.08); bean.add(beanBody);
    const beanDip = ball(0.25, std(0xf58cba, { roughness: 0.97 }), 0, 0.29, 0, 18); beanDip.scale.set(1.0, 0.22, 1.0); bean.add(beanDip);
    const beanSeam = new THREE.Mesh(new THREE.TorusGeometry(0.385, 0.016, 6, 28), std(0xfffafd, { roughness: 0.9 }));
    beanSeam.rotation.x = Math.PI / 2; beanSeam.scale.set(1.02, 1.02, 0.78); beanSeam.position.y = 0.11; bean.add(beanSeam);
    bean.add(ball(0.035, std(0xfffafd, { roughness: 0.9 }), 0, 0.33, 0.0, 10));
    bean.position.set(-3.52, 0, -2.95);
    readCorner.add(bean);
    const rHeart = buildHeart(0.11, std(0xfffafd, { roughness: 0.8 })); rHeart.position.set(-3.52, 0.2, -2.52); rHeart.rotation.x = -0.25; readCorner.add(rHeart);
  }
  g.add(readCorner);
  decal(stickerTex('living-rainbow', 'rainbow'), 0.58, 0.58, 4.28, 3.42, -HALF + 0.22);

  // decor (owned furniture) — each piece is clickable in the room (userData.action)
  let catTree = null, vinyl = null, fiddle = null, perch = null;
  if (owned('cat-tree')) { catTree = buildCatTree(); catTree.position.set(3.75, 0, 0.5); catTree.userData.action = 'cattree'; g.add(catTree); }
  if (owned('perch')) { perch = buildWindowPerch(); perch.position.set(-1.5, 1.06, -4.25); perch.userData.action = 'window'; g.add(perch); }
  if (owned('vinyl')) { vinyl = buildVinyl(); vinyl.position.set(3.7, 0, 2.45); vinyl.rotation.y = -0.55; vinyl.userData.action = 'vinyl'; g.add(vinyl); }
  if (owned('fiddle')) { fiddle = buildFiddle(); fiddle.position.set(3.9, 0, -1.6); fiddle.userData.action = 'fiddle'; g.add(fiddle); }
  sofa.userData.action = 'cuddle';
  lamp.userData.action = 'lamp';
  plant.userData.action = 'plant';

  // ---- new wall decor: hanging trailing plant, knotted macrame, paper lantern string, kitty clock and a
  //      "Home sweet home" plaque, each tucked into a genuinely free stretch of the back and left walls ----
  const plaque = buildSignPlaque('Home sweet home', 'home', { w: 0.46, h: 0.26, bg: '#fff5fa', fg: '#c8447a', accent: '#ff8fbd', border: '#ffb0cf' });
  plaque.position.set(1.14, 2.78, -HALF + 0.19);
  g.add(plaque);
  const trailing = buildTrailingPlant(0.8, 0xff8fbd, 0x7fcfa6, 1);
  trailing.rotation.y = Math.PI / 2;
  trailing.position.set(-HALF + 0.19, 3.95, 0.3);
  g.add(trailing);
  const macrame = buildMacrameHanging(0.62, 0.86);
  macrame.rotation.y = Math.PI / 2;
  macrame.position.set(-HALF + 0.19, 3.3, -4.02);
  g.add(macrame);
  const lanterns = buildLanternString(3, 0.2, [0.38, 0.3, 0.46], [0xffb0cf, 0xfff0a8, 0xd4bcf7]);
  lanterns.rotation.y = Math.PI / 2;
  lanterns.position.set(-HALF + 0.19, 3.95, 1.62);
  g.add(lanterns);
  const wallClock = buildWallClock(0.27, 'living', 0xff8fbd);
  wallClock.rotation.y = Math.PI / 2;
  wallClock.position.set(-HALF + 0.19, 2.98, -2.82);
  g.add(wallClock);

  // album snapshots hung on this room's walls (up to four, oldest first)
  hangPhotos(g, 'living', state);

  const anchors = [
    { action: 'window', label: 'Watch the world go by', pos: windowAnchor, icon: 'sun' },
    { action: 'cuddle', label: 'Sofa snuggles', pos: new THREE.Vector3(2.15, 0.95, -2.8), icon: 'heart' },
  ];

  // keepsakes from park friends: a little row of gifts along the front of the room, hidden until given
  const giftHolder = new THREE.Group();
  const giftProps = {};
  ['clover', 'tote', 'crocplush', 'bows', 'posy'].forEach((prop, i) => {
    const p = buildParkGift(prop);
    p.position.set(-2.55 + i * 0.62, 0, 2.78);
    p.rotation.y = 0.18 - i * 0.09;
    p.visible = false; p.userData.prop = prop;
    giftHolder.add(p); giftProps[prop] = p;
  });
  g.add(giftHolder);

  return { group: g, anchors, lights: { lamp }, dynamics: { shell, olive: plant, boug, sofa, lamp, catTree, vinyl, fiddle, perch: !!perch, giftHolder, giftProps, teaSteam } };
}

function buildKitchen(state, owned) {
  const g = new THREE.Group();
  const shell = roomShell({
    floorTex: checkerTilesTexture('floor-kitchen', '#fff4f9', '#ffc4dd', '#ff9ecb', 8),
    wallTex: plasterTexture('wall-kitchen', '#fff4f9', '#ffe1ee', 'rgba(255,143,189,.06)', 'stripe', 'rgba(255,143,189,.17)'),
    dadoColor: null,
    bandKey: 'blue',
    rugTex: rugTexture('rug-kitchen', '#ffb8d6', '#fff5fa', 'rgba(255,245,250,.85)', '#ff5fa2'),
    rugPos: [0.6, 0.02, 1.7], rugScale: 0.8,
    doorZ: 2.9,
  });
  g.add(shell);

  // grained painted-wood cabinets, a veined marble worktop and warm grained open shelves
  const cabMat = std(0xffffff, { roughness: 0.72, map: woodGrainTex('kitchen-cab', '#ff8fbd', 'rgba(214,96,150,.30)', 2, 1) });
  const cabDeep = std(0xffffff, { roughness: 0.72, map: woodGrainTex('kitchen-cab-deep', '#f25fa0', 'rgba(176,54,116,.34)', 2, 1) });
  const doorMat = std(0xffffff, { roughness: 0.72, map: woodGrainTex('kitchen-door', '#ff7fb4', 'rgba(200,72,132,.32)', 2, 1) });
  const counterMat = std(0xffffff, { roughness: 0.42, map: marbleTex('kitchen-counter', '#fffafd', 'rgba(206,140,178,.5)', 'rgba(255,164,202,.42)', 3, 1) });
  const woodMat = std(0xffffff, { roughness: 0.88, map: woodGrainTex('kitchen-shelf', '#e8a9c0', 'rgba(170,100,130,.4)', 2, 1) });
  const brass = std(PALETTE.brass, { metalness: 0.45, roughness: 0.38 });

  // pink-and-white tiled backsplash between counter and wall cabinets
  const tileTex = checkerTilesTexture('tiles-kitchen', '#fff5fa', '#ffb8d6', '#ffe3ef', 16).clone();
  tileTex.wrapS = THREE.RepeatWrapping; tileTex.needsUpdate = true;
  const splashW = 7.3, splashH = 1.02;
  tileTex.repeat.set(splashW, 1);
  const splash = new THREE.Mesh(new THREE.PlaneGeometry(splashW, splashH), std(0xffffff, { map: tileTex, roughness: 0.35 }));
  splash.position.set(-0.95, 1.62, -HALF + 0.19);
  g.add(splash);

  // lower cabinets along the back wall
  g.add(box(5.4, 1.0, 1.0, cabMat, -1.2, 0.5, -4.1));
  g.add(box(5.62, 0.1, 1.14, counterMat, -1.2, 1.05, -4.06));
  g.add(box(5.62, 0.05, 0.05, std(PALETTE.aegeanLight, { roughness: 0.6 }), -1.2, 1.0, -3.48));
  for (let i = 0; i < 4; i++) {
    const x = -3.5 + i * 1.35;
    g.add(box(1.14, 0.72, 0.06, cabDeep, x, 0.52, -3.58));
    g.add(box(0.98, 0.54, 0.05, doorMat, x, 0.52, -3.55));
    g.add(ball(0.05, brass, x + 0.42, 0.6, -3.5, 10));
    // white heart stripe under each counter door
    g.add(box(0.9, 0.05, 0.03, std(PALETTE.whitewash, { roughness: 0.8 }), x, 0.16, -3.54));
  }
  // a little pink-and-white jug and strawberry bowl on the counter
  const lemons = buildLemonBowl();
  lemons.position.set(-0.55, 1.1, -3.92);
  g.add(lemons);
  const jug = new THREE.Group();
  jug.add(cyl(0.1, 0.14, 0.34, std(PALETTE.whitewash, { roughness: 0.4 }), 0, 0.17, 0, 16));
  jug.add(cyl(0.12, 0.1, 0.06, std(PALETTE.aegean, { roughness: 0.4 }), 0, 0.36, 0, 16));
  jug.add(cyl(0.105, 0.105, 0.05, std(PALETTE.aegean, { roughness: 0.4 }), 0, 0.2, 0, 16));
  jug.position.set(0.52, 1.1, -4.12);
  g.add(jug);

  // oven (white enamel with brass rail) — sits in the gap between the counter and the fridge, on the floor.
  // The whole appliance is an idle prop only (no hotspot); its window glows warm while she is baking cookies.
  const oven = new THREE.Group();
  oven.add(box(1.2, 0.95, 0.9, std(0xf4efe4, { roughness: 0.5 }), 0, 0.475, 0));
  oven.add(box(1.0, 0.5, 0.06, std(0x6a4a66, { roughness: 0.4, metalness: 0.3 }), 0, 0.52, 0.5));
  oven.add(box(0.92, 0.06, 0.1, brass, 0, 0.9, 0.55));
  for (let i = 0; i < 4; i++) oven.add(cyl(0.05, 0.05, 0.06, brass, (i - 1.5) * 0.25, 1.01, 0.5, 12));
  const ovenGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.3), new THREE.MeshBasicMaterial({ color: 0xffb066, transparent: true, opacity: 0, depthWrite: false }));
  ovenGlow.position.set(0, 0.52, 0.535); ovenGlow.visible = false; oven.add(ovenGlow);
  oven.position.set(2.33, 0, -4.1);
  g.add(oven);

  // ---- kettle & coffee corner (idle prop only — no hotspot) on the worktop between the sink and the fruit bowl: a pink
  //      stovetop kettle with a gentle wisp of steam, two chunky mugs, a coffee jar and a spoon on a napkin ----
  const kettleSteam = new THREE.Group();
  const cuppa = new THREE.Group();
  {
    const kettlePink = std(0xff8fbd, { roughness: 0.38, metalness: 0.08 });
    const kettleCream = std(0xfff6ea, { roughness: 0.5 });
    const kettleBrass = std(PALETTE.brass, { metalness: 0.55, roughness: 0.32 });
    const kettle = new THREE.Group();
    const kb = ball(0.13, kettlePink, 0, 0.145, 0, 20); kb.scale.set(1, 0.92, 1); kettle.add(kb);
    kettle.add(cyl(0.126, 0.14, 0.025, kettleCream, 0, 0.012, 0, 20));                  // foot ring
    kettle.add(cyl(0.06, 0.075, 0.025, kettleCream, 0, 0.265, 0, 16));                  // lid
    kettle.add(ball(0.026, kettleBrass, 0, 0.295, 0, 12));                              // knob
    const kSpout = cyl(0.026, 0.042, 0.14, kettlePink, 0.155, 0.175, 0, 10); kSpout.rotation.z = -1.0; kettle.add(kSpout);
    const kHandle = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.014, 6, 18, Math.PI), kettleCream);
    kHandle.position.set(0, 0.25, 0); kettle.add(kHandle);
    for (const s of [-1, 1]) kettle.add(cyl(0.014, 0.014, 0.06, kettleCream, s * 0.085, 0.255, 0, 8));
    const kHeart = buildHeart(0.08, kettleCream); kHeart.position.set(0, 0.152, 0.128); kettle.add(kHeart);   // painted heart on the belly
    kettle.position.set(-0.1, 0, -0.04);
    cuppa.add(kettle);
    // two chunky mugs
    for (const [mx, mz, mc, mry] of [[0.16, 0.14, 0xff9dc6, 0.5], [0.34, 0.02, 0xb8efd9, -0.4]]) {
      const mg = new THREE.Group();
      mg.add(cyl(0.048, 0.042, 0.095, std(mc, { roughness: 0.4 }), 0, 0.048, 0, 16));
      mg.add(cyl(0.04, 0.04, 0.01, std(0x5a3a2a, { roughness: 0.7 }), 0, 0.088, 0, 14));
      mg.add(new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.01, 6, 12), std(mc, { roughness: 0.4 })).translateX(0.055).translateY(0.05).rotateY(0.2));
      mg.position.set(mx, 0, mz); mg.rotation.y = mry; cuppa.add(mg);
    }
    // coffee jar with a wooden lid, a little label and a brass knob
    const cj = new THREE.Group();
    cj.add(cyl(0.058, 0.062, 0.13, std(0x8a5a3a, { transparent: true, opacity: 0.82, roughness: 0.25 }), 0, 0.065, 0, 16));
    cj.add(cyl(0.062, 0.062, 0.03, std(PALETTE.oliveWood, { roughness: 0.85 }), 0, 0.145, 0, 16));
    cj.add(ball(0.02, std(PALETTE.oliveWood, { roughness: 0.85 }), 0, 0.17, 0, 10));
    cj.add(box(0.075, 0.05, 0.008, std(0xfffafd, { roughness: 0.85 }), 0, 0.07, 0.061));
    cj.position.set(0.3, 0, -0.2);
    cuppa.add(cj);
    // a little brass spoon resting on a folded napkin
    cuppa.add(box(0.12, 0.008, 0.085, std(0xfff4f8, { roughness: 0.95 }), 0.02, 0.004, 0.2, 0.25));
    const tsp = cyl(0.008, 0.008, 0.11, kettleBrass, 0.03, 0.018, 0.205, 6); tsp.rotation.z = Math.PI / 2; tsp.rotation.y = 0.25; cuppa.add(tsp);
    const tspBowl = ball(0.022, kettleBrass, -0.028, 0.02, 0.19, 8); tspBowl.scale.set(1.15, 0.4, 0.8); cuppa.add(tspBowl);
  }
  cuppa.position.set(-1.25, 1.1, -4.03);
  g.add(cuppa);
  // the wisp of steam above the kettle spout (world space)
  for (let i = 0; i < 3; i++) {
    const op = 0.3 - i * 0.05;
    const puff = ball(0.034, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: op, depthWrite: false }), 0, 0, 0, 8);
    puff.castShadow = false; puff.receiveShadow = false; puff.userData.baseOp = op; puff.userData.seed = i * 1.9;
    kettleSteam.add(puff);
  }
  kettleSteam.position.set(-1.14, 1.31, -4.07);
  g.add(kettleSteam);

  // ---- plate of freshly baked cookies (idle prop only — no hotspot) on the right end of the worktop, beside the oven ----
  const cookiePlate = new THREE.Group();
  cookiePlate.add(cyl(0.14, 0.105, 0.022, std(0xfffafd, { roughness: 0.5 }), 0, 0.011, 0, 20));
  cookiePlate.add(new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.012, 6, 20), std(0xff8fbd, { roughness: 0.6 })).translateY(0.02).rotateX(Math.PI / 2));
  for (const [cx0, cz0, rot, col, lift] of [[-0.055, 0.03, 0.3, 0xe8b26f, 0], [0.06, 0.02, -0.4, 0xf0bd7a, 0], [0.0, -0.055, 0.9, 0xe2a862, 0], [-0.01, 0.0, 0.1, 0xf3c98a, 0.026]]) {
    const ck = cyl(0.052, 0.052, 0.022, std(col, { roughness: 0.9 }), cx0, 0.036 + lift, cz0, 14);
    ck.rotation.y = rot; cookiePlate.add(ck);
    for (const a of [0.4, 2.2, 4.1]) cookiePlate.add(ball(0.011, std(0x5a3224, { roughness: 0.6 }), cx0 + Math.cos(a + rot) * 0.026, 0.05 + lift, cz0 + Math.sin(a + rot) * 0.026, 6));
  }
  cookiePlate.position.set(1.5, 1.1, -4.14);
  g.add(cookiePlate);

  // sink + brass tap under the window
  g.add(box(1.3, 0.1, 0.7, std(0xe8dbe8, { metalness: 0.3, roughness: 0.35 }), -2.3, 1.11, -4.06));
  g.add(cyl(0.04, 0.04, 0.42, brass, -2.3, 1.32, -4.3, 10));
  g.add(box(0.04, 0.04, 0.26, brass, -2.3, 1.52, -4.18));

  // pink upper cabinet to the right of the window
  g.add(box(1.26, 1.12, 0.52, cabMat, 1.02, 2.56, -4.36));
  g.add(box(1.34, 0.09, 0.58, cabDeep, 1.02, 3.14, -4.36));
  for (const x of [0.7, 1.34]) {
    g.add(box(0.56, 0.86, 0.05, doorMat, x, 2.56, -4.08));
    g.add(ball(0.045, brass, x + (x < 1 ? 0.2 : -0.2), 2.46, -4.04, 10));
  }
  // open shelves + jars
  for (const [sy, xs] of [[2.72, [2.02, 2.44, 2.84]], [2.16, [2.12, 2.6]]]) {
    g.add(box(1.1, 0.08, 0.46, woodMat, 2.44, sy, -4.4));
    xs.forEach((x, i) => {
      const c = [PALETTE.lemon, PALETTE.terracotta, PALETTE.olive, PALETTE.aegeanLight][i % 4];
      const h = 0.26 + ((i + (sy > 2.5 ? 0 : 1)) % 2) * 0.08;
      const jar = cyl(0.115, 0.125, h, std(0xfff2f8, { transparent: true, opacity: 0.72, roughness: 0.4 }), x, sy + 0.04 + h / 2, -4.4, 14);
      jar.castShadow = false;
      g.add(jar);
      g.add(cyl(0.12, 0.12, 0.06, std(c, { roughness: 0.85 }), x, sy + 0.04 + h - 0.05, -4.4, 14));
    });
  }

  // white fridge with pink handles and a kitty magnet
  g.add(box(1.25, 2.35, 1.1, std(0xfffafd, { roughness: 0.5 }), 3.7, 1.18, -3.9));
  g.add(box(1.26, 0.04, 1.12, std(0xffc4da, { roughness: 0.6 }), 3.7, 1.05, -3.9));
  g.add(box(0.06, 0.5, 0.07, std(PALETTE.aegean, { roughness: 0.5 }), 3.22, 1.7, -3.32));
  g.add(box(0.06, 0.4, 0.07, std(PALETTE.aegean, { roughness: 0.5 }), 3.22, 0.62, -3.32));
  const fridgeEye = buildEvilEye(0.11);
  fridgeEye.position.set(3.88, 1.86, -3.33);
  g.add(fridgeEye);
  g.add(box(0.26, 0.32, 0.02, std(0xfff0c8, { roughness: 0.9 }), 3.86, 1.36, -3.34));

  // pink utensil crock in the gap between oven and fridge
  const crock = buildAmphora(0.5);
  crock.position.set(2.62, 0, -4.02);
  g.add(crock);
  for (const [dx, tilt, col] of [[-0.05, -0.22, PALETTE.oliveWood], [0.05, 0.2, PALETTE.driftwood], [0.0, 0.04, PALETTE.woodDeep]]) {
    const spoon = cyl(0.022, 0.022, 0.62, std(col, { roughness: 0.9 }), 2.62 + dx, 0.78, -4.02, 8);
    spoon.rotation.z = tilt;
    g.add(spoon);
    const head = ball(0.075, std(col, { roughness: 0.9 }), 2.62 + dx + Math.sin(tilt) * -0.3, 1.08, -4.02, 10);
    head.scale.set(0.9, 1.2, 0.45);
    g.add(head);
  }

  // ---- woven feeding mat with a stitched pink border, and two proper glazed ceramic bowls ----
  const matWhite = std(0xfff2f8, { roughness: 0.98 });
  const matBlue = std(PALETTE.aegean, { roughness: 0.92 });
  const MAT_X = 0.6, MAT_Z = 1.7;                                                              // centred on the kitchen rug
  g.add(box(2.16, 0.035, 1.02, std(0xf3cfe0, { roughness: 1 }), MAT_X, 0.02, MAT_Z));          // woven base
  g.add(box(2.02, 0.03, 0.9, matWhite, MAT_X, 0.045, MAT_Z));                                  // white woven top
  for (const dz of [-0.415, 0.415]) g.add(box(2.02, 0.032, 0.085, matBlue, MAT_X, 0.048, MAT_Z + dz));   // pink stripes
  for (const dz of [-0.28, 0, 0.28]) g.add(box(2.02, 0.03, 0.035, matBlue, MAT_X, 0.048, MAT_Z + dz));
  for (const dx of [-1.06, 1.06]) g.add(box(0.05, 0.03, 0.9, matBlue, MAT_X + dx, 0.048, MAT_Z));
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {                                       // little tassel fringe at both ends
    const fz = MAT_Z - 0.36 + i * 0.09;
    g.add(box(0.11, 0.018, 0.028, matWhite, MAT_X + s * 1.13, 0.022, fz));
  }
  const bowlGroup = new THREE.Group();
  function makeBowl(x, color, innerColor) {
    const b = new THREE.Group();
    const glaze = std(color, { roughness: 0.32, metalness: 0.05 });
    const white = std(PALETTE.whitewash, { roughness: 0.4 });
    b.add(cyl(0.2, 0.24, 0.045, white, 0, 0.025, 0, 22));                 // little foot ring
    b.add(cyl(0.31, 0.17, 0.2, glaze, 0, 0.135, 0, 26));                  // flared outer wall
    b.add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.026, 8, 28), white).translateY(0.235).rotateX(Math.PI / 2)); // rolled white rim
    b.add(cyl(0.275, 0.275, 0.02, white, 0, 0.228, 0, 26));               // white lip band
    b.add(cyl(0.262, 0.262, 0.022, std(innerColor, { roughness: 0.85 }), 0, 0.231, 0, 26));   // glazed well inside
    b.add(cyl(0.3, 0.3, 0.03, std(color, { roughness: 0.32 }), 0, 0.115, 0, 26));             // decorative mid band
    b.position.set(x, 0.05, MAT_Z);
    bowlGroup.add(b);
    return b;
  }
  const FOOD_X = MAT_X - 0.45, WATER_X = MAT_X + 0.4;                                          // bowls side by side on the mat
  const foodBowl = makeBowl(FOOD_X, PALETTE.terracotta, 0xf6a8c8);
  const waterBowl = makeBowl(WATER_X, PALETTE.aegean, 0xff7fb4);
  // kibble mound (toggled by syncBowls)
  const foodFill = new THREE.Group();
  const kibbleMat = std(0xb97a3e, { roughness: 0.95 });
  const kibbleLight = std(0xd49a58, { roughness: 0.95 });
  const moundBase = cyl(0.215, 0.215, 0.05, kibbleMat, 0, 0, 0, 20);
  foodFill.add(moundBase);
  for (let i = 0; i < 14; i++) {
    const a = i * 2.399, rr = 0.06 + (i % 4) * 0.045;
    const k = ball(0.046, i % 2 ? kibbleLight : kibbleMat, Math.cos(a) * rr, 0.035 + (i % 3) * 0.012, Math.sin(a) * rr, 8);
    k.scale.set(1.05, 0.8, 1.05);
    foodFill.add(k);
  }
  foodFill.position.set(FOOD_X, 0.292, MAT_Z);
  // a little fish-shaped biscuit tucked on top
  const fishK = ball(0.035, std(0xe8c48a, { roughness: 0.9 }), 0.03, 0.07, -0.02, 8); fishK.scale.set(1.5, 0.6, 0.8); foodFill.add(fishK);
  // water surface (toggled by syncBowls), with a little highlight disc
  const waterFill = new THREE.Group();
  waterFill.add(cyl(0.235, 0.235, 0.03, std(0xa9dcff, { roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.88 }), 0, 0, 0, 24));
  waterFill.add(cyl(0.09, 0.09, 0.008, std(0xdff5fb, { roughness: 0.1, transparent: true, opacity: 0.75 }), -0.06, 0.02, 0.04, 14));
  waterFill.position.set(WATER_X, 0.3, MAT_Z);
  g.add(bowlGroup, foodFill, waterFill);
  g.userData.foodBowl = foodBowl;
  g.userData.waterBowl = waterBowl;

  // herb pots (basil, mint, cat grass) on the window sill, each in a glazed pot with a saucer
  if (owned('herbs')) {
    for (let i = 0; i < 3; i++) {
      const px = -1.95 + i * 0.46;
      const potCol = i === 1 ? PALETTE.aegean : PALETTE.terracotta;
      // the saucers and pots sit fully on the window sill (sill front edge is at z ≈ -4.22)
      g.add(cyl(0.15, 0.15, 0.03, std(PALETTE.whitewash, { roughness: 0.5 }), px, 1.085, -4.42, 16));      // saucer
      g.add(cyl(0.13, 0.095, 0.2, std(potCol, { roughness: 0.5 }), px, 1.2, -4.42, 14));                  // tapered pot
      g.add(cyl(0.145, 0.14, 0.05, std(potCol, { roughness: 0.5 }), px, 1.3, -4.42, 14));                 // thick rim
      g.add(cyl(0.115, 0.115, 0.02, std(0x7a4f5e, { roughness: 1 }), px, 1.315, -4.42, 12));              // soil
      const leafA = std(i === 1 ? 0x7db07a : PALETTE.leaf, { roughness: 0.9 });
      const leafB = std(PALETTE.leafLight, { roughness: 0.9 });
      for (let k = 0; k < 5; k++) {
        const a = k * 1.26 + i;
        const lf = ball(0.085, k % 2 ? leafA : leafB, px + Math.cos(a) * 0.08, 1.42 + (k % 2) * 0.05, -4.42 + Math.sin(a) * 0.07, 8);
        lf.scale.set(1, 1.15, 0.8);
        g.add(lf);
      }
      g.add(ball(0.09, leafA, px, 1.5, -4.42, 8));                                                         // crown tuft
    }
  }

  // decor
  let fountain = null;
  // ---- treat jar: a Kilner-style glass jar crammed with little fish biscuits, pink lid and a ribbon ----
  if (owned('treat-jar')) {
    const jar = new THREE.Group();
    const glass = std(0xf6efe0, { transparent: true, opacity: 0.36, roughness: 0.08, metalness: 0.05 });
    jar.add(cyl(0.205, 0.215, 0.4, glass, 0, 0.22, 0, 22));                       // glass body
    jar.add(cyl(0.19, 0.19, 0.03, std(0xf6efe0, { transparent: true, opacity: 0.3, roughness: 0.1 }), 0, 0.015, 0, 22));
    jar.add(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.022, 8, 24), glass).translateY(0.42).rotateX(Math.PI / 2));
    jar.add(cyl(0.175, 0.175, 0.07, glass, 0, 0.455, 0, 22));                      // neck
    jar.add(cyl(0.215, 0.215, 0.075, std(PALETTE.aegean, { roughness: 0.45 }), 0, 0.525, 0, 24));  // pink lid
    jar.add(cyl(0.225, 0.225, 0.025, std(PALETTE.aegeanDeep, { roughness: 0.45 }), 0, 0.5, 0, 24));
    jar.add(ball(0.055, std(PALETTE.brass, { metalness: 0.5, roughness: 0.32 }), 0, 0.585, 0, 12)); // brass knob
    // ribbon bow around the neck
    const ribbon = std(PALETTE.terracotta, { roughness: 0.85 });
    jar.add(new THREE.Mesh(new THREE.TorusGeometry(0.183, 0.024, 7, 22), ribbon).translateY(0.43).rotateX(Math.PI / 2));
    for (const s of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.02, 7, 14), ribbon);
      loop.position.set(s * 0.07, 0.42, 0.2); loop.rotation.y = s * 0.5; jar.add(loop);
    }
    // fish biscuits piled inside
    const biscA = std(0xc98a4e, { roughness: 0.9 }), biscB = std(0xe6b06a, { roughness: 0.9 }), biscC = std(0xa8683a, { roughness: 0.9 });
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4, rr = i < 5 ? 0.11 : 0.075;
      const bk = ball(0.05, i % 3 === 0 ? biscA : i % 3 === 1 ? biscB : biscC, Math.cos(a) * rr, 0.06 + (i < 5 ? 0 : 0.07) + (i % 2) * 0.03, Math.sin(a) * rr, 8);
      bk.scale.set(1.35, 0.72, 0.85); bk.rotation.y = a;
      jar.add(bk);
    }
    jar.position.set(0.02, 1.1, -4.06);
    jar.traverse((o) => { o.userData.action = 'treat'; });
    g.add(jar);
  }
  // ---- bubbling ceramic water fountain (replaces the water bowl at the same spot) ----
  if (owned('fountain')) {
    fountain = new THREE.Group();
    const glazed = std(PALETTE.aegean, { roughness: 0.28, metalness: 0.05 });
    const glazedDeep = std(PALETTE.aegeanDeep, { roughness: 0.3 });
    const porcelain = std(PALETTE.whitewash, { roughness: 0.3 });
    const fWater = std(0xa9dcff, { roughness: 0.08, metalness: 0.12, transparent: true, opacity: 0.86 });
    fountain.add(cyl(0.42, 0.47, 0.06, porcelain, 0, 0.03, 0, 28));               // saucer base
    fountain.add(cyl(0.4, 0.33, 0.24, glazed, 0, 0.17, 0, 28));                   // flared basin
    fountain.add(new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.032, 8, 30), porcelain).translateY(0.29).rotateX(Math.PI / 2));
    fountain.add(cyl(0.36, 0.36, 0.025, fWater, 0, 0.285, 0, 28));                // water surface
    // pink-and-white tiled pillar with a flower spout
    fountain.add(cyl(0.12, 0.17, 0.3, porcelain, 0, 0.42, 0, 18));
    fountain.add(cyl(0.135, 0.135, 0.035, glazed, 0, 0.42, 0, 18));
    fountain.add(cyl(0.15, 0.11, 0.09, glazed, 0, 0.6, 0, 18));
    for (let i = 0; i < 5; i++) {                                                  // petals of the spout
      const a = (i / 5) * Math.PI * 2;
      const petal = ball(0.07, porcelain, Math.cos(a) * 0.13, 0.64, Math.sin(a) * 0.13, 10);
      petal.scale.set(1.15, 0.45, 1.15); fountain.add(petal);
    }
    fountain.add(ball(0.06, glazedDeep, 0, 0.67, 0, 12));                         // spout mouth
    // the animated jet: a soft glassy plume
    const jet = new THREE.Group();
    jet.add(cyl(0.035, 0.06, 0.26, std(0xdff6fb, { transparent: true, opacity: 0.7, roughness: 0.1 }), 0, 0.13, 0, 12));
    jet.add(ball(0.075, std(0xeafaff, { transparent: true, opacity: 0.62, roughness: 0.1 }), 0, 0.27, 0, 12));
    jet.position.set(0, 0.68, 0);
    fountain.add(jet);
    // two thin arcs of falling water + floating bubbles
    for (const s of [-1, 1]) {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 6, 16, Math.PI * 0.62), fWater);
      arc.position.set(s * 0.03, 0.17, 0); arc.rotation.z = s > 0 ? -0.55 : Math.PI - 0.55 - Math.PI * 0.62 + 0.5;
      jet.add(arc);
    }
    for (const [bx, bz, br] of [[0.22, 0.12, 0.045], [-0.2, 0.2, 0.035], [0.05, -0.26, 0.04], [-0.25, -0.1, 0.03]]) {
      const bub = ball(br, std(0xeafaff, { transparent: true, opacity: 0.55, roughness: 0.1 }), bx, 0.31, bz, 10);
      bub.castShadow = false; fountain.add(bub);
    }
    // smooth pebbles in the saucer
    for (const [px, pz, pc] of [[0.33, 0.22, 0x9aa3ad], [-0.34, -0.16, 0xd9c9b0], [-0.28, 0.28, 0x7e97ad]]) {
      const pb = ball(0.055, std(pc, { roughness: 0.7 }), px, 0.07, pz, 10); pb.scale.set(1.3, 0.6, 1); fountain.add(pb);
    }
    fountain.position.set(-0.4, 0.05, 1.5);
    fountain.traverse((o) => { o.userData.action = 'fountain'; });
    fountain.userData.jet = jet;
    g.add(fountain);
    waterBowl.visible = false; waterFill.visible = false;
    g.userData.fountain = fountain;
  }
  // ---- automatic feeder: pink-and-white hopper with a kibble bowl and a kibble mound ----
  if (owned('feeder')) {
    const f = new THREE.Group();
    const shellMat = std(0xf4f0e6, { roughness: 0.42 });
    const trim = std(PALETTE.aegean, { roughness: 0.4 });
    const trimDeep = std(PALETTE.aegeanDeep, { roughness: 0.42 });
    f.add(box(0.62, 0.07, 0.5, trimDeep, 0, 0.035, 0));                           // plinth
    f.add(cyl(0.19, 0.24, 0.62, shellMat, 0, 0.38, -0.02, 22));                  // tower body
    f.add(cyl(0.245, 0.245, 0.05, trim, 0, 0.1, -0.02, 22));                     // pink base band
    f.add(cyl(0.2, 0.2, 0.04, trim, 0, 0.62, -0.02, 22));                        // pink neck band
    f.add(cyl(0.23, 0.2, 0.26, shellMat, 0, 0.78, -0.02, 22));                   // hopper dome
    f.add(cyl(0.245, 0.245, 0.05, trimDeep, 0, 0.93, -0.02, 22));                // pink lid
    f.add(ball(0.055, std(PALETTE.brass, { metalness: 0.5, roughness: 0.32 }), 0, 0.985, -0.02, 12));
    // paw-print badge on the tower front
    f.add(ball(0.05, trimDeep, 0, 0.42, 0.185, 10));
    for (const [px, py] of [[-0.065, 0.5], [0, 0.535], [0.065, 0.5]]) f.add(ball(0.026, trimDeep, px, py, 0.18, 8));
    // front chute + bowl with a small kibble mound
    f.add(cyl(0.07, 0.095, 0.16, trim, 0, 0.24, 0.2, 14));
    f.add(cyl(0.215, 0.17, 0.11, trim, 0, 0.12, 0.33, 20));
    f.add(new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.022, 8, 22), shellMat).translateY(0.175).translateZ(0.33).rotateX(Math.PI / 2));
    f.add(cyl(0.17, 0.17, 0.02, std(0x8a5a2c, { roughness: 0.9 }), 0, 0.168, 0.33, 18));
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4, rr = 0.05 + (i % 3) * 0.035;
      f.add(ball(0.04, std(i % 2 ? 0xc98a4e : 0xa8683a, { roughness: 0.9 }), Math.cos(a) * rr, 0.185 + (i % 2) * 0.012, 0.33 + Math.sin(a) * rr, 8));
    }
    f.position.set(-2.42, 0, 1.06);
    f.rotation.y = 0.35;
    f.traverse((o) => { o.userData.action = 'feed'; });
    g.add(f);
  }
  // ---- kitchen makeover: two pendant lamps over the counter, a brass rail of hanging pans and
  //      utensils, an open cookbook shelf on the left wall, a cake stand, fridge stickers and a mat ----
  for (const px of [-3.05, -0.65]) {
    const pend = new THREE.Group();
    const cord = std(0x8a5a70, { roughness: 0.7 });
    pend.add(cyl(0.012, 0.012, 1.36, cord, 0, 3.38, 0, 6));
    pend.add(cyl(0.08, 0.32, 0.24, std(PALETTE.aegean, { roughness: 0.5 }), 0, 2.62, 0, 22));
    pend.add(new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.022, 6, 18), std(0xfffafd, { roughness: 0.5 })).translateY(2.5).rotateX(Math.PI / 2));
    pend.add(new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.028, 6, 24), std(PALETTE.aegeanDeep, { roughness: 0.5 })).translateY(2.5).rotateX(Math.PI / 2));
    pend.add(ball(0.1, std(0xfff0b8, { emissive: 0xffc46a, ei: 1.1, roughness: 0.4 }), 0, 2.585, 0, 12));
    pend.position.set(px, 0, -3.68);
    g.add(pend);
  }
  const rail = new THREE.Group();
  const railBrass = std(PALETTE.brass, { metalness: 0.55, roughness: 0.32 });
  rail.add(cyl(0.024, 0.024, 1.2, railBrass, 0, 2.24, 0, 10).rotateZ(Math.PI / 2));
  for (const hx of [-0.6, 0.6]) rail.add(ball(0.045, railBrass, hx, 2.24, 0, 10));
  // hooks + hanging pink frying pan, copper saucepan and a little whisk
  for (const [hx, hy] of [[-0.42, 0.1], [-0.12, 0.13], [0.2, 0.11], [0.44, 0.08]]) rail.add(cyl(0.012, 0.012, 0.08, railBrass, hx, 2.2, 0.02, 6).rotateZ(0));
  const pan = new THREE.Group();
  pan.add(cyl(0.17, 0.17, 0.05, std(0xff7fb4, { roughness: 0.4 }), 0, -0.34, 0, 22).rotateX(Math.PI / 2));
  pan.add(cyl(0.135, 0.135, 0.056, std(0x5a3a50, { roughness: 0.35 }), 0, -0.34, 0.004, 22).rotateX(Math.PI / 2));
  pan.add(box(0.06, 0.3, 0.035, std(0xfffafd, { roughness: 0.5 }), 0, -0.08, 0));
  pan.position.set(-0.42, 2.14, 0.05); rail.add(pan);
  const saucepan = new THREE.Group();
  saucepan.add(cyl(0.13, 0.115, 0.2, std(0xf2a07e, { metalness: 0.45, roughness: 0.3 }), 0, -0.34, 0, 18));
  saucepan.add(new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 6, 18), railBrass).translateY(-0.24).rotateX(Math.PI / 2));
  saucepan.add(box(0.055, 0.26, 0.03, railBrass, 0, -0.11, 0));
  saucepan.position.set(-0.12, 2.16, 0.05); rail.add(saucepan);
  const whisk = new THREE.Group();
  whisk.add(cyl(0.022, 0.022, 0.26, std(0xfffafd, { roughness: 0.5 }), 0, -0.12, 0, 8));
  for (const r of [0.055, 0.038]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(r, 0.009, 6, 14), railBrass);
    loop.position.set(0, -0.32, 0.005); loop.scale.set(1, 1.3, 1);
    whisk.add(loop);
  }
  whisk.add(box(0.04, 0.05, 0.045, std(0xfffafd, { roughness: 0.5 }), 0, -0.315, 0));
  whisk.position.set(0.2, 2.15, 0.05); rail.add(whisk);
  const ladle = new THREE.Group();
  ladle.add(cyl(0.02, 0.02, 0.32, railBrass, 0, -0.16, 0, 8));
  const ladleCup = ball(0.075, railBrass, 0, -0.34, 0.02, 12); ladleCup.scale.set(1, 0.55, 1);
  ladle.add(ladleCup);
  ladle.position.set(0.44, 2.16, 0.05); rail.add(ladle);
  rail.position.set(-3.45, 0, -HALF + 0.24);
  g.add(rail);

  const cookShelf = new THREE.Group();
  const csWood = std(0xffffff, { roughness: 0.84, map: woodGrainTex('kitchen-cookshelf', '#ffb8d6', 'rgba(214,120,160,.36)', 2, 1) });
  cookShelf.add(box(0.32, 0.06, 1.2, csWood, 0, 0, 0));
  for (const bz of [-0.42, 0.42]) cookShelf.add(box(0.05, 0.16, 0.05, std(0xfffafd, { roughness: 0.8 }), 0.02, -0.1, bz));
  const cookCols = [0xff8fbd, 0xcdb4f6, 0xfff0a8, 0xb8efd9, 0xfff5fa, 0xffa8c8];
  cookCols.forEach((c, i) => cookShelf.add(box(0.22, 0.28 + (i % 3) * 0.035, 0.055, std(c, { roughness: 0.9 }), 0.02, 0.03 + (0.28 + (i % 3) * 0.035) / 2, -0.48 + i * 0.064)));
  for (const [jz, jh, jc] of [[-0.02, 0.22, 0xfff2f8], [0.14, 0.17, 0xfff0c8]]) {
    cookShelf.add(cyl(0.075, 0.078, jh, std(jc, { transparent: true, opacity: 0.82, roughness: 0.3 }), 0.02, 0.03 + jh / 2, jz, 14));
    cookShelf.add(cyl(0.08, 0.08, 0.045, std(PALETTE.hotPink, { roughness: 0.5 }), 0.02, 0.03 + jh, jz, 14));
  }
  const shelfHerb = buildMiniPlant(0.55, 0xfff5fa, 0x7fcfa6);
  shelfHerb.position.set(0.0, 0.03, 0.38); cookShelf.add(shelfHerb);
  cookShelf.position.set(-HALF + 0.26, 2.12, -0.62);
  g.add(cookShelf);
  g.add(decal(stickerTex('kitchen-kitty', 'melody', '#ffe3ef', '#ff9ccb', '#ff4f8f'), 0.56, 0.56, -HALF + 0.22, 2.86, -0.62, Math.PI / 2));
  g.add(decal(stickerTex('kitchen-heart', 'heart', '#fff5fa', '#ff8fbd', '#ff5fa2'), 0.36, 0.36, -HALF + 0.22, 2.42, -1.55, Math.PI / 2));

  // cake stand with three kitty cupcakes under a glass dome
  const cakes = new THREE.Group();
  cakes.add(cyl(0.06, 0.09, 0.05, std(0xfffafd, { roughness: 0.45 }), 0, 0.025, 0, 16));
  cakes.add(cyl(0.04, 0.045, 0.14, std(0xfffafd, { roughness: 0.45 }), 0, 0.12, 0, 12));
  cakes.add(cyl(0.2, 0.2, 0.028, std(0xfffafd, { roughness: 0.45 }), 0, 0.204, 0, 24));
  for (const [cx0, cz0, c] of [[-0.085, 0.03, 0xff8fbd], [0.085, 0.03, 0xcdb4f6], [0, -0.075, 0xfff0a8]]) {
    cakes.add(cyl(0.055, 0.07, 0.075, std(0xf2c58f, { roughness: 0.9 }), cx0, 0.255, cz0, 12));
    const icing = ball(0.06, std(c, { roughness: 0.7 }), cx0, 0.3, cz0, 12); icing.scale.set(1, 0.62, 1);
    cakes.add(icing);
    cakes.add(ball(0.018, std(0xd8345a, { roughness: 0.6 }), cx0, 0.342, cz0, 8));
  }
  cakes.add(new THREE.Mesh(new THREE.SphereGeometry(0.195, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), std(0xf4fbff, { transparent: true, opacity: 0.24, roughness: 0.08 })).translateY(0.22));
  cakes.add(ball(0.035, std(PALETTE.hotPink, { roughness: 0.5 }), 0, 0.425, 0, 10));
  cakes.position.set(1.16, 1.1, -4.16);
  g.add(cakes);

  // fridge magnets and a little rainbow picture
  g.add(decal(stickerTex('fridge-kitty', 'kuromi', '#e3d4f7', '#2a2230', '#ff5fa2'), 0.34, 0.34, 3.42, 1.74, -3.33));
  g.add(decal(stickerTex('fridge-rainbow', 'rainbow'), 0.34, 0.34, 3.46, 1.24, -3.33));
  g.add(decal(stickerTex('fridge-heart', 'heart', '#fff5fa', '#ff8fbd', '#ff5fa2'), 0.22, 0.22, 3.62, 2.08, -3.33));
  // a non-slip mat in front of the sink with a paw print
  const kmat = new THREE.Group();
  kmat.add(box(1.15, 0.028, 0.56, std(0xf3cfe0, { roughness: 1 }), 0, 0.014, 0));
  kmat.add(box(1.03, 0.026, 0.46, std(0xfff5fa, { roughness: 0.98 }), 0, 0.022, 0));
  for (const z of [-0.19, 0.19]) kmat.add(box(1.03, 0.026, 0.045, std(PALETTE.aegean, { roughness: 0.9 }), 0, 0.026, z));
  const pawMat = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36), new THREE.MeshBasicMaterial({ map: stickerTex('mat-paw', 'paw', '#ffd1e3', '#ff5fa2', '#ff5fa2'), transparent: true, depthWrite: false }));
  pawMat.rotation.x = -Math.PI / 2; pawMat.position.set(0, 0.038, 0); kmat.add(pawMat);
  kmat.position.set(-2.28, 0, -2.7);
  g.add(kmat);
  // a little wooden crate of fresh vegetables beside the fridge
  const crate = new THREE.Group();
  crate.add(box(0.5, 0.3, 0.38, std(PALETTE.oliveWood, { roughness: 0.9 }), 0, 0.15, 0));
  for (const y of [0.08, 0.22]) crate.add(box(0.52, 0.035, 0.4, std(0xd6a86e, { roughness: 0.9 }), 0, y, 0));
  for (const [vx, vz, vc, vr] of [[-0.13, 0.02, 0xff8f6a, 0.08], [0.06, 0.06, 0xffb36a, 0.075], [0.15, -0.06, 0x8fd9b0, 0.07]]) {
    const veg = ball(vr, std(vc, { roughness: 0.85 }), vx, 0.34, vz, 12); crate.add(veg);
    crate.add(ball(0.035, std(0x6fbf8f, { roughness: 0.9 }), vx, 0.4, vz, 8));
  }
  crate.position.set(2.94, 0, -3.0);
  crate.rotation.y = 0.25;
  g.add(crate);

  // ---- a few extra kitchen touches: bread board, tea towel on the oven rail, wall clock ----
  g.add(box(0.56, 0.045, 0.36, std(PALETTE.oliveWood, { roughness: 0.85 }), -2.72, 1.12, -4.02, 0.12));   // bread board
  const loaf = ball(0.15, std(0xd9a45e, { roughness: 0.9 }), -2.74, 1.24, -4.02, 14); loaf.scale.set(1.45, 0.75, 0.95); loaf.rotation.y = 0.12; g.add(loaf);
  for (const dx of [-0.1, 0, 0.1]) { const sl = box(0.025, 0.05, 0.16, std(0xf0d6a4, { roughness: 0.9 }), -2.74 + dx, 1.33, -4.02, 0.12); sl.rotation.y = 0.3; g.add(sl); }
  const teaTowel = std(0xffffff, { roughness: 0.97, map: clothTex('kitchen-teatowel', '#fffafd', 'rgba(255,143,189,.3)', 'waffle', 2, 2) });
  const towelBody = box(0.34, 0.42, 0.035, teaTowel, 1.72, 0.68, -3.515); towelBody.rotation.z = 0.02; g.add(towelBody);          // waffle-weave tea towel folded over the oven rail
  for (const y of [0.56, 0.7, 0.84]) g.add(box(0.345, 0.035, 0.04, std(PALETTE.aegean, { roughness: 0.9 }), 1.72, y, -3.515));
  for (let i = 0; i < 6; i++) g.add(_small(box(0.04, 0.07, 0.022, std(0xfff4f8, { roughness: 0.95 }), 1.575 + i * 0.058, 0.45, -3.515)));   // little fringe along the hem
  const clock = new THREE.Group();
  clock.add(cyl(0.34, 0.34, 0.05, std(PALETTE.aegean, { roughness: 0.5 }), 0, 0, 0, 28).rotateX(Math.PI / 2));
  clock.add(cyl(0.27, 0.27, 0.03, std(0xfffafd, { roughness: 0.6 }), 0, 0, 0.03, 28).rotateX(Math.PI / 2));
  clock.add(box(0.035, 0.2, 0.02, std(PALETTE.ink), 0, 0.07, 0.055));
  clock.add(box(0.14, 0.035, 0.02, std(PALETTE.ink), 0.055, 0, 0.055));
  clock.add(ball(0.03, std(PALETTE.terracotta), 0, 0, 0.07, 8));
  clock.position.set(2.95, 2.98, -HALF + 0.22);
  g.add(clock);

  // a little kitty plush sitting on the counter
  const counterPlush = buildKittyPlush(0.5, 0xff3d6e);
  counterPlush.position.set(0.38, 1.1, -4.02);
  counterPlush.rotation.y = 0.2;
  g.add(counterPlush);

  // ---- new wall decor: trailing herb pot over the left corner, a pastel crockery shelf above the fridge,
  //      an apron peg rail and a cork pinboard on the left wall, and a cluster of painted plates over the pans ----
  const kTrailing = buildTrailingPlant(0.8, 0xffc4da, 0x8fd9b0, 2);
  kTrailing.position.set(-4.06, 3.96, -HALF + 0.19);
  g.add(kTrailing);
  const kShelf = buildDecorShelf(0.86, 'kitchen', 'k');
  kShelf.position.set(3.86, 3.06, -HALF + 0.19);
  g.add(kShelf);
  const kPegs = buildPegRail('apron', 0.86, 'k');
  kPegs.rotation.y = Math.PI / 2;
  kPegs.position.set(-HALF + 0.19, 2.72, 1.35);
  g.add(kPegs);
  const kBoard = buildPinboard(0.72, 0.5, 'jam');
  kBoard.rotation.y = Math.PI / 2;
  kBoard.position.set(-HALF + 0.19, 2.28, 0.45);
  g.add(kBoard);
  const kPlates = buildPlateTrio('k', 'petals');
  kPlates.rotation.y = Math.PI / 2;
  kPlates.position.set(-HALF + 0.19, 2.98, -2.52);
  g.add(kPlates);

  // album snapshots hung on this room's walls (up to four, oldest first)
  hangPhotos(g, 'kitchen', state);

  const anchors = [
    { action: 'feed', label: 'Food bowl', pos: new THREE.Vector3(0.15, 0.45, 1.7), icon: 'bowl' },
    { action: 'water', label: 'Fresh water', pos: new THREE.Vector3(1.0, 0.5, 1.7), icon: 'drop' },
  ];
  return { group: g, anchors, lights: {}, dynamics: { shell, foodFill, waterFill, fountain, ovenGlow, kettleSteam } };
}

function buildBedroom(state, owned) {
  const g = new THREE.Group();
  const shell = roomShell({
    floorTex: woodTexture('#f6c7da', 'rgba(214,130,164,.32)'),
    wallTex: plasterTexture('wall-bedroom', '#fff0f7', '#ffdcec', 'rgba(205,180,246,.09)', 'stars', 'rgba(186,146,238,.2)'),
    dadoColor: 0xffdcec,
    bandKey: 'blue',
    rugTex: rugTexture('rug-bedroom', '#ff9ecb', '#fff5fa', 'rgba(255,245,250,.85)', '#ff5fa2'),
    rugPos: [-0.3, 0.02, 1.7], rugScale: 0.95,
    doorZ: 2.9,
  });
  g.add(shell);

  const white = std(PALETTE.whitewash, { roughness: 0.9 });
  // grained painted-wood furniture, a quilted coverlet and soft linen sheets
  const blue = std(0xffffff, { roughness: 0.78, map: woodGrainTex('bedroom-blue', '#ff8fbd', 'rgba(214,96,150,.3)', 2, 1) });
  const blueDeep = std(0xffffff, { roughness: 0.78, map: woodGrainTex('bedroom-blue-deep', '#f25fa0', 'rgba(176,54,116,.34)', 2, 1) });
  const blueSoft = std(0xffffff, { roughness: 0.96, map: clothTex('bedroom-duvet', '#ff8fbd', 'rgba(255,255,255,.42)', 'quilt', 3, 2) });
  const linen = std(0xffffff, { roughness: 0.97, map: clothTex('bedroom-linen', '#fffafd', 'rgba(224,196,210,.45)', 'linen', 3, 3) });

  // white bed with a pink headboard, pink duvet and candy runner
  const bed = new THREE.Group();
  bed.add(box(2.75, 0.3, 3.3, white, 0, 0.3, 0));
  bed.add(box(2.82, 0.06, 3.36, blueDeep, 0, 0.17, 0));
  bed.add(box(2.76, 0.2, 3.26, linen, 0, 0.54, 0));
  // headboard: blue with a white top rail and a white key strip
  bed.add(box(2.95, 1.0, 0.2, blue, 0, 0.66, -1.68));
  bed.add(box(3.05, 0.1, 0.26, white, 0, 1.2, -1.68));
  bed.add(box(2.9, 0.08, 0.04, white, 0, 0.74, -1.57));
  for (const x of [-1.2, 0, 1.2]) bed.add(box(0.06, 0.56, 0.04, std(0xff7fb4, { roughness: 0.78 }), x, 0.48, -1.57));
  // tufted pearl buttons across the headboard and a piped cream border along its top rail
  for (const x of [-0.92, -0.6, -0.3, 0.3, 0.6, 0.92]) {
    bed.add(_small(ball(0.036, std(0xfff5fa, { roughness: 0.45 }), x, 0.66, -1.552, 8)));
  }
  bed.add(box(3.07, 0.03, 0.03, std(PALETTE.hotPink, { roughness: 0.8 }), 0, 1.245, -1.68));
  // duvet (quilted coverlet) with a rolled top edge and a striped candy runner
  const duvet = box(2.82, 0.26, 2.0, blueSoft, 0, 0.66, 0.55);
  bed.add(duvet);
  const duvetRoll = cyl(0.11, 0.11, 2.8, blueSoft, 0, 0.8, -0.44, 12); duvetRoll.rotation.z = Math.PI / 2; bed.add(duvetRoll);
  bed.add(box(2.84, 0.12, 0.62, linen, 0, 0.77, -0.58));                 // folded top sheet
  bed.add(box(2.85, 0.05, 0.48, std(0xffffff, { roughness: 0.95, map: clothTex('bed-runner', '#ff7fae', 'rgba(255,255,255,.42)', 'stripes', 5, 1) }), 0, 0.8, 1.2));
  bed.add(box(2.86, 0.055, 0.08, white, 0, 0.805, 1.2));
  bed.add(box(2.86, 0.055, 0.08, white, 0, 0.805, 1.04));
  bed.add(box(2.86, 0.055, 0.08, white, 0, 0.805, 1.36));
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    bed.add(_small(box(0.04, 0.11, 0.03, std(0xfff4f8, { roughness: 0.95 }), s * 1.425, 0.775, 0.99 + i * 0.084)));
  }
  // pillows: crisp linen, rose ticking, and a butter-striped scatter cushion
  const pillow = (x, c, ry, w = 0.9, h = 0.24, d = 0.6) => {
    const key = c === 0xfffafd ? 'a' : c === 0xffe3ef ? 'b' : 'c';
    const base = key === 'a' ? '#fffafd' : key === 'b' ? '#ffe3ef' : '#ffe680';
    const acc = key === 'a' ? 'rgba(224,196,210,.45)' : key === 'b' ? 'rgba(255,143,189,.55)' : 'rgba(255,255,255,.72)';
    const kind = key === 'a' ? 'linen' : key === 'b' ? 'ticking' : 'stripes';
    const p = box(w, h, d, std(0xffffff, { roughness: 0.98, map: clothTex(`bed-pillow-${key}`, base, acc, kind, 2, 1.2) }), x, 0.7, -1.2);
    p.rotation.z = ry; bed.add(p); return p;
  };
  pillow(-0.64, 0xfffafd, 0.04);
  pillow(0.56, 0xffe3ef, -0.03);
  bed.add(box(0.5, 0.04, 0.52, std(0xffffff, { roughness: 0.95, map: clothTex('bed-pillow-band', '#ff8fbd', 'rgba(255,255,255,.5)', 'stripes', 2, 1) }), 0.56, 0.83, -1.2));
  const lp = pillow(0.0, PALETTE.lemon, 0.06, 0.44, 0.2, 0.42); lp.position.set(0.06, 0.86, -0.98);
  for (const x of [-1.24, 1.24]) for (const z of [-1.42, 1.42]) bed.add(cyl(0.08, 0.07, 0.24, blueDeep, x, 0.1, z, 8));
  // a kitty plush sitting on the duvet
  const bedPlush = buildKittyPlush(0.62, 0xff3d6e);
  bedPlush.position.set(0.92, 0.79, -0.42);
  bedPlush.rotation.y = -0.3;
  bed.add(bedPlush);
  bed.position.set(1.85, 0, -2.15);
  bed.userData.action = 'nap';
  g.add(bed);

  // pink nightstand + lamp
  const ns = new THREE.Group();
  ns.add(box(0.7, 0.6, 0.62, blue, 0, 0.42, 0));
  ns.add(box(0.78, 0.08, 0.7, white, 0, 0.76, 0));
  ns.add(box(0.54, 0.24, 0.05, blueDeep, 0, 0.5, 0.32));
  ns.add(box(0.52, 0.18, 0.05, std(0xff7fb4, { roughness: 0.78 }), 0, 0.5, 0.34));
  ns.add(ball(0.045, std(PALETTE.brass, { metalness: 0.45, roughness: 0.35 }), 0, 0.5, 0.39, 10));
  for (const x of [-0.3, 0.3]) for (const z of [-0.26, 0.26]) ns.add(cyl(0.04, 0.035, 0.14, blueDeep, x, 0.07, z, 8));
  ns.position.set(0.05, 0, -2.45);
  g.add(ns);
  // book + tiny cactus on the nightstand
  // (nightstand top is at y 0.80: both books rest on it)
  g.add(box(0.32, 0.06, 0.24, std(PALETTE.terracotta, { roughness: 0.9 }), -0.16, 0.83, -2.30, 0.25));
  g.add(box(0.3, 0.05, 0.22, std(PALETTE.aegeanLight, { roughness: 0.9 }), -0.16, 0.885, -2.30, 0.1));
  g.add(cyl(0.08, 0.06, 0.14, std(PALETTE.whitewash, { roughness: 0.6 }), 0.28, 0.87, -2.32, 12));
  g.add(ball(0.075, std(PALETTE.oliveDark), 0.28, 0.99, -2.32, 10));
  const lamp = buildLamp(true);
  lamp.scale.setScalar(0.5);
  lamp.position.set(0.20, 0.80, -2.58);
  g.add(lamp);

  // illustrated wall art (all drawn in-engine, no photographs)
  // (the 'cat' and 'moon' prints hang on the free wall right of the window, clear of the glass and shutters)
  artFrame(g, 2.6, 2.58, 0.78, 0.82, 'cat', PALETTE.aegean);
  artFrame(g, 2.65, 1.68, 0.64, 0.78, 'moon', PALETTE.whitewash);
  artFrame(g, 3.6, 2.2, 0.78, 0.72, 'boat', PALETTE.aegean);
  artFrame(g, 3.62, 1.42, 0.58, 0.58, 'lucky-bow', PALETTE.whitewash);

  // bow-and-heart charm centred over the bed head
  const eye = buildEvilEye(0.15);
  eye.position.set(1.85, 1.78, -HALF + 0.26);
  g.add(eye);
  g.add(cyl(0.008, 0.008, 0.26, std(PALETTE.driftwood), 1.85, 2.04, -HALF + 0.26, 6));

  // candy-pink curtains flanking the window, on a brass rod with ball finials
  g.add(curtain(-3.25, PALETTE.terracotta, 1));
  g.add(curtain(0.25, PALETTE.terracotta, -1));
  const rodMat = std(PALETTE.brass, { metalness: 0.55, roughness: 0.3 });
  g.add(cyl(0.03, 0.03, 3.8, rodMat, -1.5, 3.17, -HALF + 0.45, 10).rotateZ(Math.PI / 2));
  for (const s of [-1, 1]) g.add(ball(0.07, rodMat, -1.5 + s * 1.92, 3.17, -HALF + 0.45, 10));

  // fluffy slippers kicked off beside the bed, and a little bedside table with cocoa by the reading nook
  const slipper = (x, z, ry) => {
    const s = new THREE.Group();
    const fluff = std(0xffe9f2, { roughness: 1 });
    const terry = std(PALETTE.terracotta, { roughness: 1 });
    const sole = ball(0.085, terry, 0, 0.035, 0, 12); sole.scale.set(1.05, 0.42, 1.75); s.add(sole);
    const vamp = ball(0.08, fluff, 0, 0.075, 0.05, 12); vamp.scale.set(1.1, 0.7, 1.15); s.add(vamp);
    s.add(ball(0.042, fluff, 0, 0.095, 0.135, 10));
    s.position.set(x, 0, z); s.rotation.y = ry; g.add(s);
  };
  slipper(0.62, -0.22, 0.5); slipper(0.86, -0.05, 0.15);
  const side = new THREE.Group();
  side.add(cyl(0.1, 0.16, 0.06, blueDeep, 0, 0.03, 0, 18));
  side.add(cyl(0.045, 0.055, 0.5, blueDeep, 0, 0.3, 0, 12));
  side.add(cyl(0.32, 0.32, 0.05, white, 0, 0.58, 0, 26));
  side.add(new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.028, 7, 28), blue).translateY(0.6).rotateX(Math.PI / 2));
  side.add(cyl(0.055, 0.045, 0.1, std(PALETTE.terracotta, { roughness: 0.5 }), 0.08, 0.655, 0.06, 14));   // cocoa mug
  side.add(new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.012, 6, 12), std(PALETTE.terracotta, { roughness: 0.5 })).translateX(0.145).translateY(0.655).translateZ(0.06).rotateY(0.4));
  side.add(cyl(0.048, 0.048, 0.012, std(0x6b4326, { roughness: 0.7 }), 0.08, 0.705, 0.06, 12));
  side.add(box(0.26, 0.05, 0.2, std(PALETTE.terracottaDeep, { roughness: 0.9 }), -0.1, 0.63, -0.08, 0.4)); // book
  side.add(box(0.25, 0.045, 0.19, std(PALETTE.cream, { roughness: 0.9 }), -0.11, 0.675, -0.08, 0.2));
  side.position.set(-0.3, 0, 1.7);                // on the bedroom rug
  g.add(side);

  // ---- writing desk & diary corner (idle prop only — no hotspot): a low pink desk with a diary, heart and pens,
  //      and a round floor cushion to sit on — tucked against the right-hand wall on the empty strip beside the bed ----
  const journalCorner = new THREE.Group();
  {
    const jw = std(0xffffff, { roughness: 0.82, map: woodGrainTex('bedroom-desk', '#ffb8d6', 'rgba(214,120,160,.36)', 2, 1) });
    const jwd = std(0xffffff, { roughness: 0.82, map: woodGrainTex('bedroom-desk-deep', '#f26aa6', 'rgba(178,62,120,.4)', 2, 1) });
    const jwWhite = std(0xfffafd, { roughness: 0.65 });
    const desk = new THREE.Group();
    desk.add(box(0.96, 0.045, 0.46, jw, 0, 0.4, 0));
    desk.add(box(0.9, 0.05, 0.4, jwd, 0, 0.35, 0));
    for (const sx of [-0.42, 0.42]) for (const sz of [-0.17, 0.17]) desk.add(cyl(0.028, 0.022, 0.34, jwd, sx, 0.17, sz, 8));
    desk.add(box(0.7, 0.03, 0.3, jwWhite, 0, 0.1, 0));                                  // low stretcher shelf
    desk.add(box(0.26, 0.05, 0.2, std(0xcdb4f6, { roughness: 0.9 }), -0.05, 0.15, 0.0, 0.15));
    desk.add(box(0.24, 0.045, 0.19, std(0xfff0a8, { roughness: 0.9 }), -0.04, 0.195, 0.0, -0.1));
    // a closed diary with a heart on the cover, a cup of gel pens, a book stack and a tiny desk lamp
    desk.add(box(0.26, 0.04, 0.2, std(0xff8fbd, { roughness: 0.65 }), 0.02, 0.445, -0.06, 0.2));
    desk.add(box(0.24, 0.012, 0.18, std(0xfffaf2, { roughness: 0.95 }), 0.02, 0.47, -0.06, 0.2));
    const dHeart = buildHeart(0.075, jwWhite); dHeart.position.set(0.03, 0.472, -0.035); dHeart.rotation.set(-Math.PI / 2, 0, 0.2); desk.add(dHeart);
    const penCup = new THREE.Group();
    penCup.add(cyl(0.04, 0.034, 0.085, std(0xb8efd9, { roughness: 0.4 }), 0, 0.042, 0, 14));
    for (const [px, pz, tilt, pc] of [[-0.014, 0.005, 0.18, 0xff7fb4], [0.012, -0.01, -0.16, 0xcdb4f6], [0.002, 0.014, 0.05, 0xffd166]]) {
      const pen = cyl(0.007, 0.007, 0.15, std(pc, { roughness: 0.5 }), px, 0.11, pz, 6); pen.rotation.z = tilt; penCup.add(pen);
    }
    penCup.position.set(-0.3, 0.42, 0.08);
    desk.add(penCup);
    desk.add(box(0.2, 0.035, 0.15, std(0x9ed6f5, { roughness: 0.9 }), 0.3, 0.44, 0.1, -0.2));
    desk.add(box(0.18, 0.03, 0.14, std(0xfff0a8, { roughness: 0.9 }), 0.29, 0.473, 0.1, 0.1));
    desk.add(cyl(0.05, 0.06, 0.02, jwWhite, 0.33, 0.43, -0.12, 12));
    desk.add(cyl(0.012, 0.012, 0.2, std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 }), 0.33, 0.54, -0.12, 8));
    const dShade = cone(0.085, 0.11, std(0xffc4da, { roughness: 0.7, emissive: 0xffb0cf, ei: 0.35 }), 0.3, 0.65, -0.11, 14); dShade.rotation.z = 0.6; desk.add(dShade);
    desk.position.set(0, 0, 0);
    journalCorner.add(desk);
    // round floor cushion to sit on
    const cushion = new THREE.Group();
    const cusTop = ball(0.33, std(0xcdb4f6, { roughness: 0.95 }), 0, 0.075, 0, 22); cusTop.scale.set(1, 0.3, 1); cushion.add(cusTop);
    const cusRim = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.055, 7, 28), std(0xb596e6, { roughness: 0.95 }));
    cusRim.rotation.x = Math.PI / 2; cusRim.position.y = 0.07; cushion.add(cusRim);
    cushion.add(ball(0.04, std(0xfffafd, { roughness: 0.9 }), 0, 0.16, 0, 10));        // centre button
    cushion.position.set(0, 0, -0.62);
    journalCorner.add(cushion);
  }
  // whole corner turned to face the room from the right-hand wall: desk at x 4.10…4.56, z -3.18…-2.22; cushion at (3.71, -2.7)
  journalCorner.position.set(4.33, 0, -2.7);
  journalCorner.rotation.y = Math.PI / 2;
  g.add(journalCorner);

  // ---- yoga mat (idle prop only — no hotspot) unrolled on the open floor in front of the window, with a water bottle and a folded towel beside it ----
  const yogaMat = new THREE.Group();
  {
    const matMat = std(0xa9dcf5, { roughness: 0.92 });
    const matEdge = std(0x8fcdee, { roughness: 0.92 });
    yogaMat.add(box(0.6, 0.028, 0.9, matMat, 0, 0.03, 0));                                       // body of the mat
    for (const s of [-1, 1]) yogaMat.add(cyl(0.3, 0.3, 0.028, matMat, 0, 0.03, s * 0.45, 24));     // rounded ends
    for (const s of [-1, 1]) yogaMat.add(box(0.62, 0.012, 0.05, matEdge, 0, 0.046, s * 0.36));    // pale stripes near each end
    for (const sx of [-0.31, 0.31]) yogaMat.add(box(0.016, 0.03, 0.92, matEdge, sx, 0.03, 0));
    const bottle = new THREE.Group();
    bottle.add(cyl(0.036, 0.04, 0.17, std(0xff9dc6, { roughness: 0.4 }), 0, 0.085, 0, 14));
    bottle.add(cyl(0.022, 0.026, 0.035, std(0xfffafd, { roughness: 0.5 }), 0, 0.188, 0, 12));
    bottle.add(cyl(0.024, 0.024, 0.022, std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 }), 0, 0.215, 0, 12));
    bottle.position.set(0.44, 0, 0.42);
    yogaMat.add(bottle);
    const folded = new THREE.Group();
    folded.add(box(0.24, 0.05, 0.16, std(0xfffafd, { roughness: 0.95 }), 0, 0.028, 0));
    folded.add(box(0.235, 0.018, 0.155, std(0xffb0d2, { roughness: 0.95 }), 0, 0.062, 0));
    folded.position.set(-0.46, 0, 0.5);
    folded.rotation.y = 0.2;
    yogaMat.add(folded);
  }
  yogaMat.position.set(-1.0, 0, -3.82);
  g.add(yogaMat);

  // nook + fairy + cloud + moon decor
  let fairy = null, cloudBed = null, nook = null, moonLamp = null;
  if (owned('fairy')) { fairy = buildFairyLights(); fairy.userData.action = 'fairy'; g.add(fairy); g.userData.fairy = fairy; }
  if (owned('cloud-bed')) { cloudBed = buildCloudBed(); cloudBed.position.set(1.85, 0.76, -1.32); cloudBed.userData.action = 'nap'; g.add(cloudBed); }
  if (owned('nook')) {
    // pink-painted reading chair with white cushion
    const n = new THREE.Group();
    n.add(box(0.95, 0.5, 0.95, blue, 0, 0.3, 0));
    n.add(box(0.98, 0.88, 0.18, blueDeep, 0, 0.78, -0.4));
    n.add(box(0.82, 0.12, 0.2, white, 0, 0.98, -0.22));                        // headrest cushion sits just in front of the backrest
    n.add(box(0.72, 0.16, 0.72, white, 0, 0.62, 0.04));
    n.add(box(0.44, 0.36, 0.14, std(PALETTE.terracotta, { roughness: 0.95 }), 0.12, 0.8, -0.22, 0.15));
    for (const x of [-0.38, 0.38]) for (const z of [-0.38, 0.38]) n.add(cyl(0.055, 0.05, 0.16, blueDeep, x, 0.08, z, 8));
    n.position.set(-3.65, 0, 1.3);
    n.rotation.y = 0.5;
    n.userData.action = 'nook';
    nook = n;
    g.add(n);
  }
  if (owned('moon-lamp')) {
    // a glowing crescent moon resting on a little cloud, atop a brass stand (first child = the glow that applyPhase dims)
    const moon = new THREE.Group();
    const glow = std(0xfff2c8, { emissive: 0xffcb70, ei: 1.1, roughness: 0.45 });
    const cloudGlow = std(0xfffafd, { emissive: 0xffd9a0, ei: 0.45, roughness: 0.7 });
    const moonBrass = std(PALETTE.brass, { metalness: 0.55, roughness: 0.3 });
    const R = 0.37, r = 0.315, off = 0.155;
    const ix = (R * R - r * r + off * off) / (2 * off);
    const iy = Math.sqrt(Math.max(0, R * R - ix * ix));
    const phi = Math.atan2(iy, ix), psi = Math.atan2(iy, ix - off);
    const cs = new THREE.Shape();
    cs.absarc(0, 0, R, phi, Math.PI * 2 - phi, false);
    cs.absarc(off, 0, r, Math.PI * 2 - psi, psi, true);
    const cres = new THREE.Mesh(new THREE.ExtrudeGeometry(cs, { depth: 0.085, bevelEnabled: true, bevelThickness: 0.028, bevelSize: 0.026, bevelSegments: 2, curveSegments: 22 }), glow);
    cres.position.set(-0.02, 1.9, -0.07);
    moon.add(cres);
    // the cloud it sits on
    for (const [px, py, pz, pr] of [[-0.24, 1.52, 0.02, 0.15], [-0.02, 1.48, 0.04, 0.2], [0.2, 1.52, 0.03, 0.155], [0.37, 1.56, 0.01, 0.105], [-0.4, 1.57, 0, 0.1]]) {
      const puff = ball(pr, cloudGlow, px, py, pz, 14); puff.scale.set(1.15, 0.8, 0.9); moon.add(puff);
    }
    // stand: pink glazed foot, white collar, slim brass pole and a little cradle under the cloud
    moon.add(cyl(0.28, 0.34, 0.1, blue, 0, 0.05, 0, 24));
    moon.add(new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.03, 8, 28), white).translateY(0.1).rotateX(Math.PI / 2));
    moon.add(cyl(0.06, 0.09, 0.08, blueDeep, 0, 0.14, 0, 16));
    moon.add(cyl(0.028, 0.042, 1.18, moonBrass, 0, 0.77, 0, 12));
    moon.add(ball(0.07, moonBrass, 0, 1.38, 0, 12));
    moon.add(new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.032, 8, 22), moonBrass).translateY(1.4).rotateX(Math.PI / 2));   // cradle ring under the cloud
    moon.position.set(-2.5, 0, -3.6);
    moon.rotation.y = 0.3;
    moon.userData.action = 'lamp';
    moonLamp = moon;
    g.add(moon);
    const ml = new THREE.PointLight(0xffc98a, 5, 5, 2);
    ml.position.set(-2.5, 1.9, -3.1);
    g.add(ml);
    g.userData.moonLight = ml;
    // a little constellation of glowing stars pinned to the wall above it
    const starMat = std(0xfff2c8, { emissive: 0xffc46a, ei: 0.9, roughness: 0.5 });
    for (const [sx, sy, sr] of [[-3.35, 2.72, 0.085], [-3.0, 2.98, 0.06], [-2.62, 2.68, 0.075], [-3.62, 2.38, 0.055], [-2.22, 2.98, 0.06], [-2.36, 2.56, 0.045]]) {
      const st = new THREE.Mesh(new THREE.OctahedronGeometry(sr, 0), starMat);
      st.position.set(sx, sy, -HALF + 0.3); st.rotation.z = 0.3; g.add(st);
    }
  }

  // ---- extra cosy bedroom touches: a pennant garland over the bed, kitty stickers on the back wall,
  //      and a floating display shelf with a trailing plant, books and glowing jars on the old right-hand wall ----
  const bedBunting = buildBunting(2.75, 9, [0xff8fbd, 0xfff5fa, 0xcdb4f6, 0xfff0a8, 0xb8efd9], 0.22);
  bedBunting.position.set(1.85, 3.62, -HALF + 0.3);
  g.add(bedBunting);
  g.add(decal(stickerTex('bed-kitty', 'kitty', '#ffd1e3', '#ffffff', '#ff5fa2'), 0.5, 0.5, 0.92, 2.86, -HALF + 0.22));
  g.add(decal(stickerTex('bed-star', 'star', '#ffe3ef', '#fff', '#ffd166'), 0.3, 0.3, 0.94, 3.34, -HALF + 0.22));
  g.add(decal(stickerTex('bed-cloud', 'cloud', '#ffc4da', '#ffffff', '#ff8fbd'), 0.42, 0.42, 4.24, 3.34, -HALF + 0.22));
  g.add(decal(stickerTex('bed-melody', 'melody', '#ffe3ef', '#ff9ccb', '#ff4f8f'), 0.52, 0.52, 3.42, 3.22, -HALF + 0.22));
  const rshelf = new THREE.Group();
  rshelf.add(box(0.32, 0.06, 1.25, std(0xffffff, { roughness: 0.84, map: woodGrainTex('bedroom-rshelf', '#ffb8d6', 'rgba(214,120,160,.36)', 2, 1) }), 0, 0, 0));
  for (const bz of [-0.45, 0.45]) rshelf.add(box(0.05, 0.16, 0.05, std(0xffffff, { roughness: 0.8 }), -0.02, -0.1, bz));
  const rsPlant = buildMiniPlant(0.64, 0xfff5fa, 0x7fcfa6);
  rsPlant.position.set(0.02, 0.03, -0.36); rshelf.add(rsPlant);
  for (let i = 0; i < 9; i++) {
    const leaf = ball(0.045, std(i % 2 ? 0x8fd9b0 : 0xa8e6c4, { roughness: 0.9 }), -0.1 - (i % 2) * 0.035, -0.02 - i * 0.07, -0.42 - Math.sin(i * 0.6) * 0.05, 8);
    leaf.scale.set(0.45, 1, 0.85); rshelf.add(leaf);
  }
  const rbCols = [0xff8fbd, 0xcdb4f6, 0xfff0a8, 0xb8efd9, 0xfff5fa];
  rbCols.forEach((c, i) => { const h = 0.26 + (i % 3) * 0.035; rshelf.add(box(0.2, h, 0.055, std(c, { roughness: 0.9 }), 0.02, 0.03 + h / 2, -0.12 + i * 0.064)); });
  // two little glowing star jars and a tiny alarm clock
  for (const [jz, jc] of [[0.3, 0xfff2c8], [0.46, 0xffd1e3]]) {
    rshelf.add(cyl(0.075, 0.075, 0.15, std(jc, { emissive: 0xffc46a, ei: 0.75, roughness: 0.35 }), 0.02, 0.105, jz, 12));
    rshelf.add(cyl(0.08, 0.08, 0.035, std(PALETTE.hotPink, { roughness: 0.5 }), 0.02, 0.195, jz, 12));
  }
  const shelfKuromi = buildKuromiFigurine(0.34);
  shelfKuromi.position.set(-0.03, 0.03, 0.56);
  shelfKuromi.rotation.y = -1.2;
  rshelf.add(shelfKuromi);
  rshelf.position.set(HALF - 0.27, 2.2, 0.18);
  g.add(rshelf);
  // a My Melody display figurine on the floor beside the knitted pouf
  const floorMelody = buildMelodyFigurine(0.4);
  floorMelody.position.set(3.34, 0, -0.52); floorMelody.rotation.y = 0.3;
  g.add(floorMelody);
  g.add(decal(stickerTex('bed-rainbow', 'rainbow'), 0.6, 0.6, HALF - 0.22, 3.1, 0.18, -Math.PI / 2));
  g.add(decal(stickerTex('bed-paw', 'kuromi', '#e3d4f7', '#2a2230', '#ff5fa2'), 0.44, 0.44, HALF - 0.22, 2.85, -1.05, -Math.PI / 2));

  // a plump knitted pouf with a folded blanket and a bedtime book on top, on the right-hand side of the room
  const bedPouf = new THREE.Group();
  const knitPink = std(0xffffff, { roughness: 0.96, map: clothTex('bpouf-pink', '#ff8fbd', 'rgba(255,255,255,.34)', 'boucle', 4, 2) });
  bedPouf.add(cyl(0.36, 0.4, 0.2, knitPink, 0, 0.1, 0, 24));
  bedPouf.add(cyl(0.4, 0.36, 0.18, std(0xffffff, { roughness: 0.98, map: clothTex('bpouf-white', '#fffafd', 'rgba(224,196,210,.45)', 'linen', 4, 2) }), 0, 0.27, 0, 24));
  bedPouf.add(new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 8, 26), std(0xffffff, { roughness: 0.96, map: clothTex('bpouf-lilac', '#cdb4f6', 'rgba(255,255,255,.38)', 'boucle', 4, 1) })).translateY(0.36).rotateX(Math.PI / 2));
  // braided seam cord + little tassels round the base
  bedPouf.add(new THREE.Mesh(new THREE.TorusGeometry(0.402, 0.014, 6, 28), std(0xfffafd, { roughness: 0.9 })).translateY(0.2).rotateX(Math.PI / 2));
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + 0.2;
    bedPouf.add(_small(cyl(0.022, 0.03, 0.07, std(PALETTE.creamDeep, { roughness: 0.95 }), Math.cos(a) * 0.375, 0.14, Math.sin(a) * 0.375, 7)));
  }
  bedPouf.add(box(0.34, 0.07, 0.26, std(0xffffff, { roughness: 0.95, map: clothTex('bpouf-blanket', '#ff5fa2', 'rgba(255,255,255,.35)', 'stripes', 2, 1) }), 0.02, 0.405, 0.0, 0.25));
  bedPouf.add(box(0.3, 0.06, 0.23, std(0xffffff, { roughness: 0.95, map: clothTex('bpouf-book', '#ffe680', 'rgba(255,255,255,.5)', 'linen', 1, 1) }), -0.02, 0.462, 0.01, -0.1));
  bedPouf.position.set(3.92, 0, -0.6);
  g.add(bedPouf);

  // ---- Rin's painted wardrobe (click to change her clothes and look) ----
  const wardrobe = new THREE.Group();
  wardrobe.add(box(0.62, 2.2, 1.5, blue, 0, 1.24, 0));
  wardrobe.add(box(0.74, 0.14, 1.62, blueDeep, 0, 2.4, 0));          // cornice
  wardrobe.add(box(0.7, 0.16, 1.58, blueDeep, 0, 0.08, 0));          // plinth (sits on the floor)
  for (const z of [-0.36, 0.36]) {
    // door panels facing into the room (-x)
    wardrobe.add(box(0.05, 1.84, 0.64, std(0xff7fb4, { roughness: 0.72 }), -0.33, 1.26, z));
    wardrobe.add(box(0.03, 0.62, 0.46, blueDeep, -0.36, 0.72, z));
    // white heart stripes lying flat across each door (short along x, long along z)
    wardrobe.add(box(0.035, 0.045, 0.56, white, -0.36, 1.86, z));
    wardrobe.add(box(0.035, 0.045, 0.56, white, -0.36, 1.94, z));
    wardrobe.add(ball(0.045, std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 }), -0.38, 1.3, z > 0 ? 0.08 : -0.08, 10));
  }
  // oval mirror on the left door
  wardrobe.add(cyl(0.24, 0.24, 0.035, std(0xf3e3f0, { roughness: 0.08, metalness: 0.6 }), -0.37, 1.44, -0.36, 22).rotateZ(Math.PI / 2));
  wardrobe.add(new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 24), std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 })).translateX(-0.38).translateY(1.44).translateZ(-0.36).rotateY(Math.PI / 2));
  // a folded hamam towel and a straw hat on top
  wardrobe.add(box(0.42, 0.08, 0.5, std(0xfffafd, { roughness: 0.97 }), 0, 2.51, -0.36));
  wardrobe.add(box(0.44, 0.03, 0.52, std(PALETTE.aegean, { roughness: 0.9 }), 0, 2.50, -0.36));
  wardrobe.add(cyl(0.34, 0.36, 0.05, std(0xe6cf98, { roughness: 0.95 }), 0, 2.495, 0.42, 22));
  wardrobe.add(cyl(0.2, 0.23, 0.16, std(0xe6cf98, { roughness: 0.95 }), 0, 2.6, 0.42, 18));
  wardrobe.add(cyl(0.215, 0.215, 0.045, std(PALETTE.aegean, { roughness: 0.9 }), 0, 2.56, 0.42, 18));
  wardrobe.position.set(4.12, 0, 2.45);
  wardrobe.rotation.y = -0.3;
  wardrobe.userData.action = 'wardrobe';
  g.add(wardrobe);

  // ---- Rin's pink gaming corner: desk against the right wall, chair out in the room facing it ----
  const gaming = new THREE.Group();
  const gPink = std(PALETTE.aegean, { roughness: 0.6 });
  const gPinkDeep = std(PALETTE.aegeanDeep, { roughness: 0.6 });
  const gWhite = std(PALETTE.kittyWhite, { roughness: 0.55 });
  const gLilac = std(PALETTE.lilac, { roughness: 0.6 });
  const gDark = std(0x3a2438, { roughness: 0.45 });
  const gBrass = std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 });
  const deskTopY = GAMING.topY;
  // desk top + side panels + drawer unit
  gaming.add(box(0.66, 0.05, 1.44, gWhite, 4.33, deskTopY - 0.025, 0.9));
  gaming.add(box(0.68, 0.025, 1.46, gPink, 4.33, deskTopY + 0.004, 0.9));         // pink edge inlay
  for (const z of [0.24, 1.56]) gaming.add(box(0.56, 0.72, 0.055, gPink, 4.33, 0.36, z));
  gaming.add(box(0.46, 0.22, 0.4, gWhite, 4.34, 0.6, 1.34));
  gaming.add(box(0.02, 0.04, 0.28, gPinkDeep, 4.1, 0.6, 1.34));
  gaming.add(ball(0.025, gBrass, 4.09, 0.6, 1.34, 8));
  gaming.add(box(0.5, 0.05, 0.9, gPinkDeep, 4.33, 0.06, 0.9));                    // low stretcher shelf

  // monitor: pink frame, stand, and an emissive pixel-game screen facing into the room (-x)
  const screenCv = document.createElement('canvas'); screenCv.width = 96; screenCv.height = 96;
  {
    const c = screenCv.getContext('2d');
    c.fillStyle = '#ffd6ea'; c.fillRect(0, 0, 96, 96);
    c.fillStyle = '#ffe9f3'; c.fillRect(0, 0, 96, 30);
    // pixel heart (top half)
    const px = (x, y, col) => { c.fillStyle = col; c.fillRect(x, y, 6, 6); };
    const heartRows = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
    heartRows.forEach((row, r) => [...row].forEach((ch, k) => { if (ch === 'X') px(6 + k * 6, 4 + r * 6, '#ff4f93'); }));
    // pixel kitty face (bottom half)
    const kittyRows = ['X.....X', 'XX...XX', 'XXXXXXX', 'X.XXX.X', 'XXXXXXX', '.XX.XX.'];
    kittyRows.forEach((row, r) => [...row].forEach((ch, k) => { if (ch === 'X') px(52 + k * 5, 60 + r * 5, '#ffffff'); }));
    px(62, 66, '#2a1f25'); px(70, 66, '#2a1f25'); px(65, 72, '#ffcf3a');
    px(40, 22, '#fff3a8'); px(42, 28, '#fff3a8'); px(80, 12, '#cdb4f6'); px(82, 18, '#cdb4f6');
  }
  const screenTex = new THREE.CanvasTexture(screenCv);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.wrapS = THREE.RepeatWrapping; screenTex.wrapT = THREE.RepeatWrapping;
  const screenMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: screenTex, emissive: 0xffffff, emissiveMap: screenTex, emissiveIntensity: 0.85, roughness: 0.35 });
  const monitor = new THREE.Group();
  monitor.add(box(0.07, 0.5, 0.84, gPinkDeep, 4.43, 1.13, 1.18));
  monitor.add(box(0.035, 0.44, 0.78, gDark, 4.405, 1.13, 1.18));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.4), screenMat);
  screen.rotation.y = -Math.PI / 2;
  screen.position.set(4.385, 1.13, 1.18);
  monitor.add(screen);
  monitor.add(cyl(0.16, 0.18, 0.03, gPinkDeep, 4.5, deskTopY + 0.02, 1.18, 20));
  monitor.add(box(0.05, 0.2, 0.1, gPinkDeep, 4.5, deskTopY + 0.12, 1.18));
  monitor.add(ball(0.03, std(0xfff0a8, { emissive: 0xffd166, ei: 1.2 }), 4.4, 0.86, 1.36, 8)); // power LED
  gaming.add(monitor);

  // keyboard, mouse, headset, controller and a desk plushie
  const keysMat = std(0xffe3ef, { emissive: 0xff7fb4, ei: 0.5, roughness: 0.5 });
  gaming.add(box(0.18, 0.028, 0.56, gWhite, 4.13, deskTopY + 0.018, 1.0));
  gaming.add(box(0.13, 0.016, 0.48, keysMat, 4.13, deskTopY + 0.036, 1.0));
  const mouse = ball(0.055, gWhite, 4.15, deskTopY + 0.035, 1.38, 10); mouse.scale.set(0.85, 0.5, 1.25); gaming.add(mouse);
  gaming.add(box(0.014, 0.008, 0.014, keysMat, 4.15, deskTopY + 0.065, 1.38));
  // headset resting on the desk corner
  const headset = new THREE.Group();
  headset.add(new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 8, 18, Math.PI), gPink).rotateX(0));
  for (const s of [-1, 1]) { const cup = cyl(0.05, 0.055, 0.045, gWhite, s * 0.095, 0.0, 0, 14); cup.rotation.z = Math.PI / 2; headset.add(cup); }
  headset.position.set(4.2, deskTopY + 0.05, 1.5);
  headset.rotation.y = -0.5;
  gaming.add(headset);
  // controller lying on the desktop beside the cat spot
  const pad = new THREE.Group();
  pad.add(box(0.06, 0.03, 0.2, gPink, 0, 0, 0));
  for (const s of [-1, 1]) pad.add(ball(0.045, gPink, 0, -0.005, s * 0.1, 10));
  pad.add(ball(0.02, gLilac, 0.04, 0.012, -0.05, 8));
  pad.add(ball(0.02, gLilac, 0.04, 0.012, 0.05, 8));
  pad.add(ball(0.014, keysMat, 0.04, 0.02, 0, 8));
  pad.position.set(4.12, deskTopY + 0.035, 0.33);
  pad.rotation.y = 0.25;
  gaming.add(pad);
  const deskPlush = buildKuromiFigurine(0.42);
  deskPlush.position.set(4.5, deskTopY, 0.34);
  deskPlush.rotation.y = -0.4;
  gaming.add(deskPlush);

  // RGB PC tower under the desk with a glowing side panel facing into the room
  const pc = new THREE.Group();
  pc.add(box(0.34, 0.54, 0.26, std(0xfff0f7, { roughness: 0.5 }), 4.44, 0.27, 0.46));
  pc.add(box(0.35, 0.04, 0.27, gPinkDeep, 4.44, 0.55, 0.46));
  const pcGlowMat = std(0xffb8d6, { emissive: 0xff7fb4, ei: 1.3, roughness: 0.4 });
  pc.add(box(0.012, 0.42, 0.18, pcGlowMat, 4.262, 0.29, 0.46));
  for (const y of [0.18, 0.29, 0.4]) pc.add(box(0.02, 0.035, 0.16, std(0xcdb4f6, { emissive: 0xcdb4f6, ei: 1.1, roughness: 0.4 }), 4.256, y, 0.46));
  gaming.add(pc);

  // pink gaming chair (Rin's seat)
  const [seatX, seatZ] = GAMING.seat;
  const chair = new THREE.Group();
  chair.add(box(0.62, 0.13, 0.68, gWhite, 0, 0.42, 0));                            // seat cushion
  chair.add(box(0.64, 0.05, 0.72, gPink, 0, 0.345, 0));                            // seat shell
  chair.add(box(0.14, 0.96, 0.64, gPink, -0.33, 0.98, 0));                         // backrest
  chair.add(box(0.1, 0.3, 0.68, gPinkDeep, -0.38, 1.36, 0));                       // headrest wings
  chair.add(box(0.06, 0.2, 0.36, gWhite, -0.27, 1.16, 0));                         // lumbar pillow
  chair.add(box(0.1, 0.2, 0.42, gWhite, -0.405, 1.38, 0));                         // head pillow
  for (const s of [-1, 1]) {
    chair.add(box(0.5, 0.055, 0.09, gWhite, -0.04, 0.7, s * 0.38));                // arm pads
    chair.add(box(0.07, 0.24, 0.07, gPinkDeep, -0.05, 0.57, s * 0.38));            // arm posts
    chair.add(box(0.09, 0.09, 0.66, gPinkDeep, 0, 0.12, s * 0.17).rotateX(s * 0.5)); // base spokes
  }
  chair.add(cyl(0.055, 0.07, 0.24, gWhite, 0, 0.26, 0, 12));                       // gas lift
  chair.add(cyl(0.09, 0.1, 0.05, gPinkDeep, 0, 0.135, 0, 14));
  chair.add(cyl(0.34, 0.38, 0.05, gPinkDeep, 0, 0.05, 0, 18));                     // star base
  const bowChair = buildBow(0.17, std(PALETTE.kittyRed, { roughness: 0.8 }));
  bowChair.position.set(-0.44, 1.05, 0);
  bowChair.rotation.y = -Math.PI / 2;
  chair.add(bowChair);
  // The chair is built in the group's pre-turn coordinates: the whole corner is rotated π and shifted
  // (0, 0, 0.1) below, which maps local (x, z) → world (−x, 0.1 − z). GAMING.seat is the world spot,
  // so undo that mapping here or the chair ends up back on the right-hand wall while the desk moves.
  chair.position.set(-seatX, 0, 0.1 - seatZ);
  gaming.add(chair);

  // LED strip under the desk front, heart neon on the wall, and a soft pink monitor glow
  const ledMat = std(0xffb8d6, { emissive: 0xff5fa2, ei: 1.4, roughness: 0.4 });
  const led = box(0.03, 0.03, 1.3, ledMat, 4.0, deskTopY - 0.06, 0.9);
  gaming.add(led);
  const neonMat = std(0xffb8d6, { emissive: 0xff4f93, ei: 1.6, roughness: 0.35 });
  const neon = buildHeart(0.17, neonMat);
  neon.position.set(4.68, 2.12, 0.9);
  neon.rotation.y = -Math.PI / 2;
  neon.scale.set(1, 1, 0.5);
  gaming.add(neon);
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffc4da, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
  const deskGlow = new THREE.Mesh(new THREE.CircleGeometry(0.62, 28), glowMat);
  deskGlow.rotation.x = -Math.PI / 2;
  deskGlow.position.set(3.86, 0.03, 0.95);
  gaming.add(deskGlow);
  const gameLight = new THREE.PointLight(0xff9ecb, 3.2, 5.5, 2);
  gameLight.position.set(3.95, 1.22, 0.98);
  gaming.add(gameLight);
  gaming.userData.action = 'gaming';
  gaming.traverse((o) => { o.userData.action = 'gaming'; });
  // ---- turn the whole corner round onto the empty left-hand wall: (x, z) → (−x, 0.1 − z) ----
  // Before the turn the desk is against the right wall (+x) with the chair facing it; after it the desk sits
  // against the left wall and the chair faces −x, matching GAMING.seat / GAMING.face / GAMING.cat above.
  gaming.rotation.y = Math.PI;
  gaming.position.set(0, 0, 0.1);
  g.add(gaming);

  // ---- new wall decor: a vintage camera clock right of the boat print, a knotted macrame, a lilac trailing
  //      plant, a straw-hat / tote / umbrella peg rail and an origami crane mobile on the long left wall ----
  const camClock = buildCameraClock(0.2, 'lens');
  camClock.position.set(4.22, 2.82, -HALF + 0.19);
  g.add(camClock);
  const bMacrame = buildMacrameHanging(0.54, 0.84);
  bMacrame.rotation.y = Math.PI / 2;
  bMacrame.position.set(-HALF + 0.19, 3.3, -1.72);
  g.add(bMacrame);
  const bTrailing = buildTrailingPlant(0.8, 0xcdb4f6, 0x8fd9b0, 3);
  bTrailing.rotation.y = Math.PI / 2;
  bTrailing.position.set(-HALF + 0.19, 3.95, -2.95);
  g.add(bTrailing);
  const bPegs = buildPegRail('hat', 0.66, 'b');
  bPegs.rotation.y = Math.PI / 2;
  bPegs.position.set(-HALF + 0.19, 2.72, -3.56);
  g.add(bPegs);
  const bCranes = buildCraneMobile('b');
  bCranes.rotation.y = Math.PI / 2;
  bCranes.position.set(-HALF + 0.19, 3.75, 0.2);
  g.add(bCranes);

  // album snapshots hung on this room's walls (up to four, oldest first)
  hangPhotos(g, 'bedroom', state);

  const anchors = [
    { action: 'nap', label: 'Tuck in for a nap', pos: new THREE.Vector3(2.1, 1.3, -1.75), icon: 'moon' },
    { action: 'story', label: 'Bedtime story', pos: new THREE.Vector3(0.45, 1.3, -1.15), icon: 'cloud' },
    { action: 'wardrobe', label: 'Rin\'s wardrobe', pos: new THREE.Vector3(3.9, 2.2, 2.4), icon: 'wardrobe' },
    { action: 'gaming', label: 'Rin\'s gaming corner', pos: new THREE.Vector3(-3.55, 1.3, -0.8), icon: 'sparkle' },
  ];
  const gamingDyn = {
    screenMat, screenTex, glow: glowMat, ledMat, pcGlow: pcGlowMat, keysMat, neonMat,
    light: gameLight, deskGlow, on: 0,
  };
  return { group: g, anchors, lights: { lamp }, dynamics: { shell, bed, duvet, fairy, cloudBed, nook, moonLamp, gaming: gamingDyn } };
}

/* =========================================================
   Secret Room — the hidden band room (Kuromi / My Melody / Hello Kitty music style).
   Deep plum walls, neon "SECRET ROOM" sign, character posters and bunting, a Kuromi-style black
   electric guitar on its stand (cable into the amp), a whole drum kit in Kuromi / My Melody colours
   on a little riser, amps, a mirror ball and three coloured party lights that pulse with the song.
   ========================================================= */

/* The Kuromi-style black electric guitar: offset double-cutaway body, black pickguard, three
   single-coil pickups, white knobs, maple neck with 21 frets, six chrome tuners, Kuromi stickers.
   Built upright: body centre at y = 0, neck along +y, front face towards +z. */
function buildKuromiStrat() {
  const g = new THREE.Group();
  const gloss = std(0x0e0d13, { roughness: 0.2, metalness: 0.32 });
  const guard = std(0x16151b, { roughness: 0.48, metalness: 0.1 });
  const chrome = std(0xd8dce6, { roughness: 0.22, metalness: 0.9 });
  const maple = std(0x35261e, { roughness: 0.52 });
  const ebony = std(0x17121a, { roughness: 0.42 });
  const pearl = std(0xfff8ee, { roughness: 0.3 });
  const dark = std(0x0a090c, { roughness: 0.4 });
  // body silhouette
  const sh = new THREE.Shape();
  sh.moveTo(-0.085, 0.25);
  sh.bezierCurveTo(-0.075, 0.33, -0.125, 0.36, -0.16, 0.31);
  sh.bezierCurveTo(-0.18, 0.27, -0.165, 0.22, -0.12, 0.2);
  sh.bezierCurveTo(-0.105, 0.12, -0.175, 0.08, -0.18, -0.02);
  sh.bezierCurveTo(-0.19, -0.16, -0.11, -0.27, 0.02, -0.27);
  sh.bezierCurveTo(0.15, -0.27, 0.2, -0.14, 0.175, 0.0);
  sh.bezierCurveTo(0.155, 0.1, 0.1, 0.13, 0.1, 0.2);
  sh.bezierCurveTo(0.16, 0.23, 0.18, 0.32, 0.12, 0.36);
  sh.bezierCurveTo(0.085, 0.38, 0.08, 0.33, 0.08, 0.25);
  sh.lineTo(-0.085, 0.25);
  const bodyGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 10 });
  const body = new THREE.Mesh(bodyGeo, gloss);
  body.position.z = -0.03; body.castShadow = true; body.receiveShadow = true;
  g.add(body);
  // black pickguard (two overlapping rounded lobes like a Strat guard)
  const pgGeo = new THREE.ExtrudeGeometry((() => { const p = new THREE.Shape(); p.absellipse(0, 0.0, 0.128, 0.19, 0, Math.PI * 2, false, 0); return p; })(), { depth: 0.007, bevelEnabled: false, curveSegments: 18 });
  const pg = new THREE.Mesh(pgGeo, guard); pg.position.set(0.0, 0.0, 0.031); g.add(pg);
  const pg2Geo = new THREE.ExtrudeGeometry((() => { const p = new THREE.Shape(); p.absellipse(0, 0.0, 0.085, 0.085, 0, Math.PI * 2, false, 0); return p; })(), { depth: 0.007, bevelEnabled: false, curveSegments: 14 });
  const pg2 = new THREE.Mesh(pg2Geo, guard); pg2.position.set(-0.01, 0.215, 0.031); g.add(pg2);
  // pickups: cream covers with pole pieces
  for (const py of [0.115, 0.025, -0.07]) {
    g.add(box(0.115, 0.034, 0.014, pearl, 0, py, 0.041));
    for (let i = 0; i < 6; i++) g.add(ball(0.0055, chrome, -0.04 + i * 0.016, py, 0.049, 6));
  }
  // bridge + saddles + tremolo arm
  g.add(box(0.105, 0.046, 0.016, chrome, 0, -0.13, 0.043));
  for (let i = 0; i < 6; i++) g.add(box(0.012, 0.03, 0.014, chrome, -0.038 + i * 0.0152, -0.13, 0.052));
  { const arm = cyl(0.006, 0.006, 0.17, chrome, 0.07, -0.08, 0.07, 8); arm.rotation.z = -0.85; arm.rotation.x = 0.5; g.add(arm); g.add(ball(0.012, pearl, 0.132, -0.02, 0.115, 8)); }
  // three white knobs + selector switch
  for (const [kx, ky] of [[0.085, -0.12], [0.09, -0.175], [0.045, -0.21]]) {
    const k = cyl(0.026, 0.03, 0.03, pearl, kx, ky, 0.05, 14); k.rotation.x = Math.PI / 2; g.add(k);
  }
  { const sw = box(0.014, 0.03, 0.02, pearl, 0.062, 0.0, 0.05); sw.rotation.z = 0.35; g.add(sw); }
  // neck + fretboard + frets + inlays
  g.add(box(0.07, 0.63, 0.03, maple, 0, 0.555, 0.022));
  g.add(box(0.067, 0.62, 0.008, ebony, 0, 0.555, 0.04));
  for (let k = 1; k <= 21; k++) {
    const fy = 0.248 + 0.61 * (1 - Math.pow(2, -k / 12));
    g.add(box(0.067, 0.0055, 0.004, chrome, 0, fy, 0.045));
  }
  for (const k of [3, 5, 7, 9, 15, 17, 19, 21]) { const fy = 0.248 + 0.61 * (1 - Math.pow(2, -k / 12)) - 0.01; g.add(ball(0.007, pearl, 0, fy, 0.046, 8)); }
  g.add(ball(0.007, pearl, -0.018, 0.4, 0.046, 8)); g.add(ball(0.007, pearl, 0.018, 0.4, 0.046, 8));
  g.add(box(0.073, 0.012, 0.02, pearl, 0, 0.866, 0.038));     // nut
  // headstock + six tuners (three a side)
  g.add(box(0.088, 0.19, 0.028, gloss, 0, 0.968, 0.034));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const ty = 0.905 + i * 0.045;
    const peg = cyl(0.011, 0.011, 0.04, chrome, s * 0.062, ty, 0.034, 10); peg.rotation.z = Math.PI / 2; g.add(peg);
    g.add(box(0.024, 0.036, 0.014, chrome, s * 0.09, ty, 0.034));
  }
  // six strings from bridge to nut
  for (let i = 0; i < 6; i++) g.add(box(0.0045, 0.99, 0.006, chrome, -0.038 + i * 0.0152, 0.365, 0.053));
  // stickers: Kuromi on the guard, "KUROMI" lettering, a pink heart and a little bow
  const sticker = (key, w, h, x, y, z, draw) => {
    const tex = canvasTex(key, 128, 128, draw);
    const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); g.add(m);
  };
  const kuromiSticker = (c, w, h) => {
    c.clearRect(0, 0, w, h);
    // jester hood: two ears + round hood
    c.fillStyle = '#221a2c'; c.strokeStyle = '#ff9ccb'; c.lineWidth = 6; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(34, 60); c.lineTo(10, 14); c.lineTo(54, 36); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(94, 60); c.lineTo(118, 14); c.lineTo(74, 36); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(64, 70, 44, 38, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    // white face
    c.fillStyle = '#fff7fb'; c.beginPath(); c.ellipse(64, 78, 31, 25, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1c1624'; c.beginPath(); c.ellipse(52, 76, 4.5, 6, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(76, 76, 4.5, 6, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#1c1624'; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.arc(64, 86, 9, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    // pink skull on the hood
    c.fillStyle = '#ff7fb8'; c.beginPath(); c.ellipse(64, 46, 11, 10, 0, 0, Math.PI * 2); c.fill(); c.fillRect(57, 50, 14, 8);
    c.fillStyle = '#221a2c'; c.beginPath(); c.ellipse(59, 46, 2.6, 3, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(69, 46, 2.6, 3, 0, 0, Math.PI * 2); c.fill();
  };
  sticker('strat-st-kuromi', 0.15, 0.15, -0.035, 0.015, 0.042, kuromiSticker);
  sticker('strat-st-text', 0.17, 0.045, -0.02, 0.235, 0.042, (c, w, h) => { c.clearRect(0, 0, w, h); c.font = 'italic 900 46px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 8; c.strokeStyle = '#221a2c'; c.strokeText('KUROMI', w / 2, h / 2 + 3); c.fillStyle = '#ff7fb8'; c.fillText('KUROMI', w / 2, h / 2 + 2); });
  sticker('strat-st-heart', 0.07, 0.07, 0.1, 0.0, 0.042, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#ff7fb8'; c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.moveTo(64, 108); c.bezierCurveTo(8, 70, 20, 18, 64, 46); c.bezierCurveTo(108, 18, 120, 70, 64, 108); c.closePath(); c.fill(); c.stroke(); });
  sticker('strat-st-bow', 0.09, 0.06, -0.085, -0.17, 0.042, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#ff9ccb'; c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.moveTo(64, 64); c.lineTo(16, 30); c.lineTo(16, 98); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(64, 64); c.lineTo(112, 30); c.lineTo(112, 98); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(64, 64, 11, 0, Math.PI * 2); c.fill(); });
  return g;
}

/* A simple guitar A-frame stand (base at y = 0); the guitar leans in it. */
function buildGuitarStand() {
  const g = new THREE.Group();
  const metal = std(0x23202c, { roughness: 0.4, metalness: 0.6 });
  const pad = std(0xff8fbd, { roughness: 0.9 });
  for (const s of [-1, 1]) {
    const leg = box(0.03, 0.03, 0.46, metal, 0, 0.02, 0.02 * s); leg.rotation.x = s * 0.42; leg.position.set(s * 0.13, 0.04, s * 0.1); g.add(leg);
    const post = box(0.024, 0.66, 0.024, metal, s * 0.14, 0.36, -0.13); post.rotation.x = -0.2; g.add(post);
  }
  g.add(box(0.34, 0.05, 0.035, pad, 0, 0.7, -0.01));           // neck cradle
  g.add(box(0.3, 0.03, 0.05, pad, 0, 0.06, 0.05));             // body rest
  return g;
}

/* A guitar/bass amp (combo): black tolex, woven grille, control strip with knobs, a little logo. */
function makeAmp(w = 0.74, h = 0.95, d = 0.38) {
  const g = new THREE.Group();
  const tolex = std(0x16141c, { roughness: 0.82 });
  const trim = std(0xe9c95a, { roughness: 0.35, metalness: 0.5 });
  const grille = std(0xffffff, { roughness: 0.95, map: clothTex(`amp-grille-${Math.round(w * 100)}-${Math.round(h * 100)}`, '#2b2634', 'rgba(160,140,190,.35)', 'linen', 6, 8) });
  const body = box(w, h, d, tolex, 0, h / 2 + 0.04, 0); g.add(body);
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) g.add(box(0.05, 0.07, 0.05, std(0x2a2733, { roughness: 0.5, metalness: 0.4 }), sx * (w / 2 - 0.02), 0.075, sz * (d / 2 - 0.02)));
  const gr = box(w - 0.09, h - 0.24, 0.02, grille, 0, h / 2 - 0.07, d / 2 + 0.004); g.add(gr);
  g.add(box(w - 0.07, 0.014, 0.03, trim, 0, h - 0.085, d / 2 + 0.006));
  const panel = box(w - 0.09, 0.07, 0.02, std(0xcfc6b4, { roughness: 0.4, metalness: 0.3 }), 0, h - 0.03, d / 2 + 0.012); g.add(panel);
  for (let i = 0; i < 5; i++) { const k = cyl(0.018, 0.02, 0.026, std(0x18161c, { roughness: 0.4 }), -w / 2 + 0.14 + i * (w - 0.3) / 4, h - 0.03, d / 2 + 0.03, 10); k.rotation.x = Math.PI / 2; g.add(k); }
  g.add(box(0.11, 0.03, 0.012, trim, -w / 2 + 0.11, h * 0.2, d / 2 + 0.02));   // logo plate
  return g;
}

/* One poster: canvas-painted Kuromi / My Melody / Hello Kitty art in a thin frame, facing +z. */
function makePoster(kind, w = 0.62, h = 0.82) {
  const tex = canvasTex(`poster-${kind}`, 192, 256, (c, W, H) => {
    c.fillStyle = kind === 'kuromi' ? '#241a33' : kind === 'melody' ? '#ffd9ea' : '#ffe9f2'; c.fillRect(0, 0, W, H);
    c.fillStyle = kind === 'kuromi' ? 'rgba(255,143,189,.18)' : 'rgba(255,111,165,.16)';
    for (let i = 0; i < 16; i++) { c.beginPath(); c.arc((i * 53) % W, (i * 97) % H, 5 + (i % 3) * 2, 0, Math.PI * 2); c.fill(); }
    if (kind === 'kuromi') {
      c.fillStyle = '#16121f'; c.strokeStyle = '#ff9ccb'; c.lineWidth = 5; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(58, 104); c.lineTo(22, 38); c.lineTo(84, 66); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(134, 104); c.lineTo(170, 38); c.lineTo(108, 66); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(96, 118, 62, 52, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#fff7fb'; c.beginPath(); c.ellipse(96, 128, 44, 34, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#1b1624'; c.beginPath(); c.ellipse(79, 126, 7, 9, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(113, 126, 7, 9, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#1b1624'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(96, 140, 12, 0.12 * Math.PI, 0.88 * Math.PI); c.stroke();
      c.fillStyle = '#ff7fb8'; c.beginPath(); c.ellipse(96, 84, 14, 13, 0, 0, Math.PI * 2); c.fill(); c.fillRect(87, 90, 18, 10);
      c.fillStyle = '#1b1624'; c.beginPath(); c.arc(92, 84, 3.4, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(100, 84, 3.4, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ff9ccb'; c.font = '900 34px sans-serif'; c.textAlign = 'center'; c.fillText('KUROMI', 96, 224);
    } else if (kind === 'melody') {
      c.fillStyle = '#ff8fbd'; c.strokeStyle = '#fff'; c.lineWidth = 5;
      c.beginPath(); c.ellipse(96, 112, 62, 58, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(40, 70, 20, 40, -0.5, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(152, 70, 20, 40, 0.5, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#fff7fb'; c.beginPath(); c.ellipse(96, 126, 44, 38, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffd0e2'; c.beginPath(); c.ellipse(96, 162, 26, 14, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#1b1624'; c.beginPath(); c.ellipse(78, 122, 7, 9, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(114, 122, 7, 9, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffd34d'; c.beginPath(); c.ellipse(96, 134, 8, 6, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#e0518f'; c.font = '900 30px sans-serif'; c.textAlign = 'center'; c.fillText('MY MELODY', 96, 224);
    } else {
      c.fillStyle = '#fff'; c.strokeStyle = '#1b1624'; c.lineWidth = 5;
      c.beginPath(); c.ellipse(96, 122, 62, 52, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#ffd34d'; c.beginPath(); c.ellipse(96, 130, 12, 9, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#1b1624'; c.beginPath(); c.ellipse(70, 120, 7, 10, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(122, 120, 7, 10, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#1b1624'; c.lineWidth = 4; for (const s of [-1, 1]) for (const d of [-1, 1]) { c.beginPath(); c.moveTo(96 + s * 54, 120); c.lineTo(96 + s * 92, 120 + d * 26); c.stroke(); }
      c.fillStyle = '#ff3d6e'; c.strokeStyle = '#fff'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(132, 80); c.lineTo(162, 62); c.lineTo(162, 98); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(132, 80); c.lineTo(104, 62); c.lineTo(104, 98); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(132, 80, 10, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ff3d6e'; c.font = '900 26px sans-serif'; c.textAlign = 'center'; c.fillText('HELLO KITTY', 96, 224);
    }
  });
  const g = new THREE.Group();
  const frame = std(0x1a1622, { roughness: 0.5, metalness: 0.2 });
  g.add(box(w + 0.05, h + 0.05, 0.025, frame, 0, 0, -0.012));
  const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.12 }));
  art.position.z = 0.003; g.add(art);
  return g;
}

/* The whole drum kit in Kuromi / My Melody colours. Origin is on the floor under the kick drum;
   the drummer sits on the throne at (0, 0, -0.62) looking towards +z (over the kit to the room). */
function buildDrumKit() {
  const g = new THREE.Group();
  const shellBlack = std(0x17141f, { roughness: 0.3, metalness: 0.25 });
  const shellPink = std(0xff8fbd, { roughness: 0.35, metalness: 0.1 });
  const shellWhite = std(0xfff6fa, { roughness: 0.4 });
  const chrome = std(0xd8dce6, { roughness: 0.2, metalness: 0.9 });
  const brass = std(0xe9c15a, { roughness: 0.26, metalness: 0.88 });
  const headCream = std(0xfff2e2, { roughness: 0.7 });
  const headPink = std(0xffb3d1, { roughness: 0.65 });
  const padBlack = std(0x201a2a, { roughness: 0.8 });
  const dark = std(0x0c0a10, { roughness: 0.6 });

  // horizontal drum: shell axis along z, front head facing +z at z + h/2
  const lyingDrum = (r, h, shellMat, headMat, x, y, z, tilt = 0) => {
    const d = new THREE.Group();
    const s = cyl(r, r, h, shellMat, 0, 0, 0, 28); s.rotation.x = Math.PI / 2; d.add(s);
    for (const e of [-1, 1]) { const hoop = cyl(r + 0.012, r + 0.012, 0.03, chrome, 0, 0, e * (h / 2 - 0.012), 28); hoop.rotation.x = Math.PI / 2; d.add(hoop); }
    const head = new THREE.Mesh(new THREE.CircleGeometry(r - 0.012, 28), headMat); head.position.z = h / 2 + 0.006; d.add(head);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const lug = box(0.022, 0.04, 0.022, chrome, Math.cos(a) * (r + 0.012), Math.sin(a) * (r + 0.012), h / 2 - 0.03); lug.rotation.z = a; d.add(lug); }
    d.position.set(x, y, z); d.rotation.x = tilt;
    return { group: d, head };
  };
  const verticalDrum = (r, h, shellMat, headMat, x, y, z, tilt = 0) => {
    const d = new THREE.Group();
    d.add(cyl(r, r, h, shellMat, 0, 0, 0, 24));
    for (const e of [-1, 1]) d.add(cyl(r + 0.012, r + 0.012, 0.028, chrome, 0, e * (h / 2 - 0.012), 0, 24));
    const head = new THREE.Mesh(new THREE.CircleGeometry(r - 0.012, 24), headMat); head.rotation.x = -Math.PI / 2; head.position.y = h / 2 + 0.006; d.add(head);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; d.add(box(0.024, 0.03, 0.04, chrome, Math.cos(a) * (r + 0.006), 0, Math.sin(a) * (r + 0.006))); }
    d.position.set(x, y, z); d.rotation.x = tilt;
    return { group: d, head };
  };

  // --- kick drum (22") with a painted front head
  const kickTex = canvasTex('drum-kick-head', 256, 256, (c, W, H) => {
    const gr = c.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, '#ffd1e3'); gr.addColorStop(0.7, '#ff8fbd'); gr.addColorStop(1, '#e05a98');
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    // Kuromi hood with pink skull
    c.fillStyle = '#1c1624'; c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(74, 112); c.lineTo(38, 44); c.lineTo(104, 74); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(182, 112); c.lineTo(218, 44); c.lineTo(152, 74); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(128, 126, 64, 54, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#fff7fb'; c.beginPath(); c.ellipse(128, 136, 46, 36, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1c1624'; c.beginPath(); c.ellipse(110, 134, 8, 10, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(146, 134, 8, 10, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#1c1624'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(128, 148, 12, 0.12 * Math.PI, 0.88 * Math.PI); c.stroke();
    c.fillStyle = '#ff5fa2'; c.beginPath(); c.ellipse(128, 92, 15, 14, 0, 0, Math.PI * 2); c.fill(); c.fillRect(119, 98, 18, 10);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(123, 92, 3.6, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(133, 92, 3.6, 0, Math.PI * 2); c.fill();
  });
  const kick = lyingDrum(0.31, 0.4, shellBlack, new THREE.MeshStandardMaterial({ map: kickTex, roughness: 0.6 }), 0, 0.33, 0);
  g.add(kick.group);
  // chrome kick spurs
  for (const s of [-1, 1]) { const sp = box(0.03, 0.03, 0.26, chrome, s * 0.3, 0.08, 0.1); sp.rotation.x = 0.6; g.add(sp); }
  // --- two rack toms over the kick, angled toward the drummer
  const rackL = verticalDrum(0.155, 0.21, shellBlack, headCream, -0.17, 0.8, -0.06, 0.42);
  const rackR = verticalDrum(0.175, 0.23, shellPink, headCream, 0.17, 0.82, -0.06, 0.42);
  g.add(rackL.group, rackR.group);
  g.add(cyl(0.018, 0.018, 0.3, chrome, 0, 0.68, -0.02, 8));
  // --- floor tom (right of the drummer, their left), with three legs
  const floorTom = verticalDrum(0.21, 0.34, shellBlack, headPink, 0.52, 0.42, -0.05, 0);
  g.add(floorTom.group);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; const leg = cyl(0.012, 0.012, 0.5, chrome, 0.52 + Math.cos(a) * 0.22, 0.24, -0.05 + Math.sin(a) * 0.22, 8); leg.rotation.z = -Math.cos(a) * 0.16; leg.rotation.x = Math.sin(a) * 0.16; g.add(leg); }
  // --- snare (left of the drummer, their right) on a stand
  const snare = verticalDrum(0.185, 0.145, shellWhite, headCream, -0.44, 0.62, 0.14, 0);
  g.add(snare.group);
  g.add(cyl(0.02, 0.02, 0.55, chrome, -0.44, 0.3, 0.14, 8));
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; const leg = cyl(0.011, 0.011, 0.36, chrome, -0.44 + Math.cos(a) * 0.12, 0.09, 0.14 + Math.sin(a) * 0.12, 8); leg.rotation.z = Math.cos(a) * 0.5; leg.rotation.x = -Math.sin(a) * 0.5; g.add(leg); }
  // My Melody bow clipped to the snare rim
  for (const s of [-1, 1]) { const lobe = ball(0.045, shellPink, -0.44 + s * 0.045, 0.705, 0.33, 10); lobe.scale.set(1, 0.8, 0.5); g.add(lobe); }
  g.add(ball(0.022, shellWhite, -0.44, 0.705, 0.335, 8));
  // --- hi-hat stand (far left) with a Kuromi skull charm on the rod
  g.add(cyl(0.012, 0.012, 1.05, chrome, -0.68, 0.52, 0.02, 8));
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.2; const leg = cyl(0.011, 0.011, 0.3, chrome, -0.68 + Math.cos(a) * 0.1, 0.09, 0.02 + Math.sin(a) * 0.1, 8); leg.rotation.z = Math.cos(a) * 0.55; leg.rotation.x = -Math.sin(a) * 0.55; g.add(leg); }
  const hhBottom = cyl(0.185, 0.185, 0.008, brass, -0.68, 0.9, 0.02, 26); hhBottom.rotation.z = 0.06; g.add(hhBottom);
  const hhTop = cyl(0.185, 0.185, 0.008, brass, -0.68, 0.925, 0.02, 26); hhTop.rotation.z = 0.06; g.add(hhTop);
  g.add(cyl(0.03, 0.06, 0.03, brass, -0.678, 0.955, 0.02, 14));
  g.add(ball(0.03, std(0xffffff, { roughness: 0.5 }), -0.68, 1.07, 0.02, 10)); g.add(cone(0.04, 0.06, padBlack, -0.68, 1.1, 0.02, 8));   // little skull charm
  // --- crash cymbal (left, higher) and ride cymbal (right)
  const crashStand = new THREE.Group();
  crashStand.add(cyl(0.012, 0.012, 1.5, chrome, 0, 0.75, 0, 8));
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.9; const leg = cyl(0.011, 0.011, 0.32, chrome, Math.cos(a) * 0.11, 0.09, Math.sin(a) * 0.11, 8); leg.rotation.z = Math.cos(a) * 0.55; leg.rotation.x = -Math.sin(a) * 0.55; crashStand.add(leg); }
  const crash = new THREE.Group();
  crash.add(cyl(0.25, 0.25, 0.01, brass, 0, 0, 0, 30)); crash.add(cyl(0.06, 0.09, 0.03, brass, 0, 0.02, 0, 16));
  crash.position.set(0, 1.5, 0); crash.rotation.z = 0.24; crash.rotation.x = 0.1; crashStand.add(crash);
  crashStand.position.set(-0.52, 0, -0.42); g.add(crashStand);
  const rideStand = new THREE.Group();
  rideStand.add(cyl(0.012, 0.012, 1.15, chrome, 0, 0.575, 0, 8));
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 1.6; const leg = cyl(0.011, 0.011, 0.32, chrome, Math.cos(a) * 0.11, 0.09, Math.sin(a) * 0.11, 8); leg.rotation.z = Math.cos(a) * 0.55; leg.rotation.x = -Math.sin(a) * 0.55; rideStand.add(leg); }
  const ride = new THREE.Group();
  ride.add(cyl(0.29, 0.29, 0.01, brass, 0, 0, 0, 32)); ride.add(cyl(0.07, 0.1, 0.03, brass, 0, 0.02, 0, 16));
  ride.position.set(0, 1.14, 0); ride.rotation.z = -0.18; ride.rotation.x = 0.08; rideStand.add(ride);
  rideStand.position.set(0.72, 0, 0.18); g.add(rideStand);
  // --- throne at the drummer's spot
  g.add(cyl(0.035, 0.035, 0.44, chrome, 0, 0.24, -0.64, 10));
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 1.2; const leg = cyl(0.012, 0.012, 0.42, chrome, Math.cos(a) * 0.15, 0.07, -0.64 + Math.sin(a) * 0.15, 8); leg.rotation.z = Math.cos(a) * 0.72; leg.rotation.x = -Math.sin(a) * 0.72; g.add(leg); }
  g.add(cyl(0.2, 0.2, 0.085, padBlack, 0, 0.5, -0.64, 22));
  g.add(cyl(0.205, 0.205, 0.03, shellPink, 0, 0.55, -0.64, 22));
  g.add(cyl(0.19, 0.19, 0.05, padBlack, 0, 0.73, -0.84, 22));
  g.add(cyl(0.02, 0.02, 0.2, chrome, 0, 0.62, -0.84, 8));
  // --- tiny Kuromi & My Melody plushies sitting either side of the kick
  const kFig = buildKuromiFigurine(0.42); kFig.position.set(-0.36, 0.02, 0.24); kFig.rotation.y = 0.4; g.add(kFig);
  const mFig = buildMelodyFigurine(0.42); mFig.position.set(0.38, 0.02, 0.26); mFig.rotation.y = -0.4; g.add(mFig);
  // pink rug under the kit
  const rug = cyl(0.98, 0.98, 0.012, std(0x2a1f3d, { roughness: 0.95 }), 0.02, 0.012, -0.1, 36); g.add(rug);
  return { group: g, kickHead: kick.head, snareHead: snare.head, tomL: rackL.head, tomR: rackR.head, floorHead: floorTom.head, hhTop, crash, ride };
}

function buildSecretRoom(state, owned) {
  const g = new THREE.Group();
  const shell = roomShell({
    floorTex: woodTexture('#573a63', 'rgba(24,13,32,.45)'),
    wallTex: plasterTexture('wall-music', '#41305e', '#2f2147', 'rgba(255,143,189,.07)', 'stars', 'rgba(255,214,120,.24)'),
    dadoColor: 0x2c2044,
    bandKey: 'blue',
    rugTex: rugTexture('rug-music', '#2b2144', '#ff8fbd', 'rgba(255,143,189,.55)', '#c9a0ff'),
    rugPos: [0.1, 0.02, 0.55], rugScale: 1.25,
    doorZ: 2.9,
  });
  g.add(shell);

  // ---- neon "RIN AND FRIENDS CONCERT" sign on the back wall (two lines so it reads big from the camera)
  const signTex = canvasTex('sign-rin-friends-concert', 640, 160, (c, W, H) => {
    c.clearRect(0, 0, W, H);
    c.fillStyle = 'rgba(20,12,30,.86)'; c.strokeStyle = '#ff7fb8'; c.lineWidth = 8; c.beginPath(); c.rect(8, 8, W - 16, H - 16); c.fill(); c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = '#ff4f9a'; c.shadowBlur = 24; c.fillStyle = '#ffe3f0'; c.font = '900 56px sans-serif';
    c.fillText('RIN AND FRIENDS', W / 2, 58);
    c.shadowColor = '#9a6bff'; c.fillStyle = '#fff0fa'; c.font = '900 44px sans-serif';
    c.fillText('CONCERT', W / 2, 114);
    c.shadowBlur = 0; c.fillStyle = '#ff9ccb'; c.font = '900 36px sans-serif'; c.fillText('\u2665', 104, 116); c.fillText('\u2665', W - 104, 116);
  });
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, transparent: true, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.95, roughness: 0.6 });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 0.675), signMat);
  sign.position.set(0.15, 3.62, -HALF + 0.2); g.add(sign);

  // ---- bunting in Kuromi black / My Melody pink / white / lilac
  const bun1 = buildBunting(4.4, 13, [0x2b2233, 0xff6fa5, 0xfff5fa, 0xb794f6, 0xffd1e3], 0.34);
  bun1.position.set(-1.7, 3.45, -HALF + 0.28); g.add(bun1);
  const bun2 = buildBunting(3.0, 9, [0xff9ccb, 0xfff5fa, 0x2b2233, 0xffd1e3, 0xc9a0ff], 0.28);
  bun2.position.set(2.5, 3.36, -HALF + 0.28); bun2.rotation.z = -0.06; g.add(bun2);

  // ---- character posters (back wall + left wall)
  const pBack = [['kuromi', 2.62, 2.42, -0.035], ['melody', 3.3, 2.48, 0.03], ['kitty', 3.96, 2.4, -0.02]];
  for (const [kind, px, py, rz] of pBack) { const p = makePoster(kind, 0.58, 0.78); p.position.set(px, py, -HALF + 0.2); p.rotation.z = rz; g.add(p); }
  for (const [kind, pz, rz] of [['kuromi', -3.55, 0.03], ['kitty', -2.85, -0.03]]) {
    const p = makePoster(kind, 0.64, 0.86); p.position.set(-HALF + 0.2, 2.5, pz); p.rotation.y = Math.PI / 2; p.rotation.z = rz; g.add(p);
  }

  // ---- stage riser for the drums
  const riser = box(3.6, 0.2, 2.5, std(0x241a36, { roughness: 0.72 }), 0.55, 0.1, -3.15); g.add(riser);
  g.add(box(3.6, 0.03, 0.05, std(0xff6fa5, { roughness: 0.5, emissive: 0xff3f8c, ei: 0.5 }), 0.55, 0.2, -1.92));
  const riserLights = [];
  const rlCols = [0xff6fa5, 0xb794f6, 0xfff0a8, 0x8fe0ff];
  for (let i = 0; i < 7; i++) {
    const m = std(rlCols[i % 4], { roughness: 0.4, emissive: rlCols[i % 4], ei: 1.2 });
    const b = ball(0.045, m, 0.55 - 1.5 + i * 0.5, 0.2, -1.93, 10); b.castShadow = false; g.add(b); riserLights.push(m);
  }

  // ---- the drum kit on the riser (scaled a little so the drummer can reach every piece)
  const kit = buildDrumKit();
  kit.group.position.set(0.55, 0.2, -2.36);
  kit.group.scale.setScalar(0.92);
  g.add(kit.group);

  // ---- amps: a half stack in the back-left corner and Rin's combo behind her
  const stackBase = makeAmp(0.96, 0.78, 0.42); stackBase.position.set(-3.55, 0, -3.5); stackBase.rotation.y = 0.62; g.add(stackBase);
  const stackTop = makeAmp(0.96, 0.42, 0.4); stackTop.position.set(-3.55, 0.82, -3.52); stackTop.rotation.y = 0.62; g.add(stackTop);
  const combo = makeAmp(0.72, 0.62, 0.34); combo.position.set(-3.05, 0, -0.35); combo.rotation.y = 0.78; g.add(combo);

  // ---- the Kuromi Strat on its stand + its jack cable snaking over to the amp
  const stand = buildGuitarStand(); stand.position.set(-3.28, 0, -1.55); stand.rotation.y = 0.5; g.add(stand);
  const showGuitar = buildKuromiStrat();
  showGuitar.position.set(-3.28, 0.44, -1.52); showGuitar.rotation.set(-0.13, 0.5, -0.05); g.add(showGuitar);
  const cable = (() => {
    const cv = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.05, 0.5, -1.42), new THREE.Vector3(-2.95, 0.05, -1.25), new THREE.Vector3(-2.6, 0.03, -0.6), new THREE.Vector3(-2.75, 0.04, 0.05),
      new THREE.Vector3(-3.15, 0.22, 0.1), new THREE.Vector3(-3.3, 0.42, -0.05),
    ]);
    const m = new THREE.Mesh(new THREE.TubeGeometry(cv, 40, 0.014, 6, false), std(0x111116, { roughness: 0.6 }));
    m.castShadow = true; return m;
  })();
  g.add(cable);
  g.add(cyl(0.022, 0.022, 0.06, std(0xe2b84a, { roughness: 0.3, metalness: 0.85 }), -3.05, 0.5, -1.42, 10));

  // ---- disco / mirror ball hanging above the dance floor
  const ballG = new THREE.Group();
  const mirrorMat = std(0xd9dcf0, { roughness: 0.12, metalness: 0.95, emissive: 0x6a5fa0, ei: 0.35 });
  const sphere = ball(0.26, mirrorMat, 0, 0, 0, 20); sphere.scale.set(1, 1, 1); ballG.add(sphere);
  { // little mirrored facets: a ring of tiny bright tiles around the equator
    const tileMat = std(0xfff6fb, { roughness: 0.1, metalness: 0.6, emissive: 0xffffff, ei: 0.8 });
    for (let r = -2; r <= 2; r++) for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + r * 0.3, lat = r * 0.36, rr = Math.cos(lat) * 0.262;
      const tile = box(0.055, 0.055, 0.012, tileMat, Math.cos(a) * rr, Math.sin(lat) * 0.262, Math.sin(a) * rr, -a + Math.PI / 2);
      tile.rotation.y = Math.PI / 2 - a; tile.rotation.x = lat; tile.castShadow = false; ballG.add(tile);
    }
  }
  ballG.position.set(0.65, 3.62, -0.55); g.add(ballG);
  g.add(cyl(0.008, 0.008, 0.75, std(0x3a3148, { roughness: 0.5 }), 0.65, 4.0, -0.55, 6));

  // ---- party lights: three coloured spot lights on little truss bars (off until the song starts)
  const party = [];
  const trussMat = std(0x262032, { roughness: 0.5, metalness: 0.5 });
  for (const [lx, lz, col] of [[-2.3, -4.3, 0xff4f9a], [0.5, -4.35, 0x8f6bff], [3.3, -4.3, 0x35c8ff]]) {
    const bar = cyl(0.03, 0.03, 2.6, trussMat, lx, 3.72, lz, 8); bar.rotation.z = Math.PI / 2; g.add(bar);
    const head = new THREE.Group();
    head.add(cyl(0.12, 0.15, 0.24, std(0x1c1826, { roughness: 0.45, metalness: 0.4 }), 0, 0, 0, 16));
    const lensMat = std(col, { roughness: 0.3, emissive: col, ei: 0 });
    const lens = cyl(0.1, 0.1, 0.03, lensMat, 0, -0.13, 0, 16); head.add(lens);
    head.position.set(lx, 3.5, lz + 0.05); g.add(head);
    const spot = new THREE.SpotLight(col, 0, 14, 0.42, 0.55, 1.2);
    spot.position.set(lx, 3.4, lz + 0.1); spot.target.position.set(lx * 0.35 + 0.5, 0.2, 0.4); g.add(spot); g.add(spot.target);
    party.push({ head, lensMat, spot, col, baseX: lx, baseZ: lz + 0.05 });
  }
  // two soft coloured point lights washing the floor + the disco ball light
  const washA = new THREE.PointLight(0xff5fa2, 0, 9, 1.6); washA.position.set(-0.6, 2.6, 0.2); g.add(washA);
  const washB = new THREE.PointLight(0x8f6bff, 0, 9, 1.6); washB.position.set(1.8, 2.6, 0.9); g.add(washB);
  const ballLight = new THREE.PointLight(0xffe9f6, 0, 10, 1.5); ballLight.position.set(0.65, 3.5, -0.55); g.add(ballLight);

  // ---- the animal crew's little side stage (a round cushion rug); Mochi + friends dance here
  const animalRug = cyl(1.08, 1.08, 0.014, std(0xff9ccb, { roughness: 0.95, emissive: 0xff5fa2, ei: 0.12 }), 3.2, 0.014, 1.0, 30); g.add(animalRug);
  const animalRing = new THREE.Mesh(new THREE.RingGeometry(0.98, 1.06, 36), new THREE.MeshStandardMaterial({ color: 0xfff2f8, roughness: 0.8, emissive: 0xffd1e3, emissiveIntensity: 0.35 }));
  animalRing.rotation.x = -Math.PI / 2; animalRing.position.set(3.2, 0.024, 1.0); g.add(animalRing);
  // the animal friends: Biscuit the husky, Zippy the cheetah and Peggy the calico
  const pets = [];
  // two tidy rows facing the room, each pet on its own quarter of the rug so nobody bumps or clips
  // (front row: Biscuit the husky, then Mochi in the band code; back row: Zippy the cheetah and Peggy the calico)
  const petSpots = [['husky', 2.70, 0.42, 0.18], ['cheetah', 2.80, 1.60, 0.22], ['calico', 3.62, 1.50, -0.22]];
  for (const [kind, px, pz, ry] of petSpots) {
    const pet = buildPet(kind); pet.group.position.set(px, 0, pz); pet.group.rotation.y = ry; g.add(pet.group);
    pets.push({ pet, kind, x: px, z: pz, ry });
  }

  // ---- a little merch table with a boombox at the right wall? keep the right side open for the animals
  // ---- soft cotton-candy ceiling drapes: a string of star lights across the room
  const stars = buildFairyLights(); if (stars) { stars.position.set(0.4, 3.95, 0.6); stars.rotation.y = 0.35; stars.scale.setScalar(1.15); g.add(stars); }

  // album snapshots hung on this room's walls
  hangPhotos(g, 'music', state);

  const anchors = [
    { action: 'band', label: 'Start the song', pos: new THREE.Vector3(0.55, 1.15, -2.2), icon: 'music' },
    { action: 'pet', label: 'Pet Mochi & friends', pos: new THREE.Vector3(3.2, 0.55, 1.0), icon: 'paw' },
  ];
  // label the guitar / drums hotspots through userData so taps anywhere on them start the band
  showGuitar.traverse((o) => { if (o.isMesh) o.userData.action = 'band'; });
  kit.group.traverse((o) => { if (o.isMesh) o.userData.action = 'band'; });

  const bandDyn = {
    showGuitar, kit, party, washA, washB, ballLight, ballG, riserLights, animalRug, animalRing, pets,
    on: 0, beat: 1, kick: 1, snare: 0, hat: 0, crash: 0, ride: 0, spin: 0,
  };
  return { group: g, anchors, lights: {}, dynamics: { shell, band: bandDyn } };
}

/* Pastel pink tiled bathroom: checker-tiled floor, tiled dado with a heart-and-bow band, marble
   washstand with a brass tap, round brass mirror, towel pegs, wicker laundry basket,
   and (when bought) a painted hamam bathtub, sponge basket, towel ladder and apothecary shelf. */
function buildBathroom(state, owned) {
  const g = new THREE.Group();
  const shell = roomShell({
    floorTex: checkerTilesTexture('floor-bath', '#fff4fa', '#ffc4dd', '#f7a3c4', 10),
    wallTex: plasterTexture('wall-bath', '#fff2f8', '#ffe1ee', 'rgba(205,180,246,.08)', 'scallop', 'rgba(196,158,236,.24)'),
    dadoColor: 0xffc4da,
    bandKey: 'blue',
    rugTex: rugTexture('rug-bath', '#cdb4f6', '#fff5fa', 'rgba(255,245,250,.85)', '#ff8fbd'),
    rugPos: [0.6, 0.02, 1.5], rugScale: 0.8,
    doorZ: 2.9,
  });
  g.add(shell);

  // grained painted-wood tub and vanity, veined blush marble slab, soft terry and waffle towels
  const white = std(0xffffff, { roughness: 0.62, map: woodGrainTex('bath-white', '#fffafc', 'rgba(224,196,210,.32)', 2, 1) });
  const blue = std(0xffffff, { roughness: 0.68, map: woodGrainTex('bath-blue', '#ff8fbd', 'rgba(214,96,150,.3)', 2, 1) });
  const blueDeep = std(0xffffff, { roughness: 0.68, map: woodGrainTex('bath-blue-deep', '#f25fa0', 'rgba(176,54,116,.34)', 2, 1) });
  const brass = std(PALETTE.brass, { metalness: 0.55, roughness: 0.3 });
  const marble = std(0xffffff, { roughness: 0.28, map: marbleTex('bath-marble', '#f6f7f3', 'rgba(150,160,170,.42)', 'rgba(255,170,205,.42)', 2, 1) });
  const waterMat = std(0xa9dcff, { roughness: 0.18, metalness: 0.05 });
  const foam = std(0xfdfcf8, { roughness: 0.35 });

  // ---- pink-and-white checker tiles over the painted dado + a splashback behind the washstand ----
  const dadoH = 1.3;
  const tiledMat = (w, h) => {
    const t = checkerTilesTexture('tiles-bath', '#fff7fb', '#ff9ec6', '#ffd6e8', 18).clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(w / 0.9, h / 0.9);
    t.needsUpdate = true;
    return std(0xffffff, { map: t, roughness: 0.28 });
  };
  const backTiles = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, dadoH), tiledMat(HALF * 2, dadoH));
  backTiles.position.set(0, 0.24 + dadoH / 2 - 0.02, -HALF + 0.248);
  g.add(backTiles);
  // left wall tiles run either side of the pink door so they never cover the doorway
  for (const [z0, z1] of [[-HALF, 2.9 - 0.64], [2.9 + 0.64, HALF]]) {
    const leftTiles = new THREE.Mesh(new THREE.PlaneGeometry(z1 - z0, dadoH), tiledMat(z1 - z0, dadoH));
    leftTiles.rotation.y = Math.PI / 2;
    leftTiles.position.set(-HALF + 0.248, 0.24 + dadoH / 2 - 0.02, (z0 + z1) / 2);
    g.add(leftTiles);
  }
  const splash = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.9), tiledMat(2.5, 1.9));
  splash.position.set(2.4, 2.42, -HALF + 0.2);
  g.add(splash);
  // pink border tiles around the splashback
  g.add(box(2.62, 0.08, 0.04, blueDeep, 2.4, 1.46, -HALF + 0.23));
  g.add(box(2.62, 0.08, 0.04, blueDeep, 2.4, 3.38, -HALF + 0.23));
  for (const x of [1.13, 3.67]) g.add(box(0.08, 2.0, 0.04, blueDeep, x, 2.42, -HALF + 0.23));

  // ---- marble washstand (right of the window) ----
  const vanity = new THREE.Group();
  vanity.add(box(2.05, 0.78, 0.9, blue, 0, 0.43, 0));
  vanity.add(box(2.13, 0.08, 0.98, white, 0, 0.86, 0));
  vanity.add(box(2.2, 0.07, 1.02, marble, 0, 0.93, 0));
  for (const x of [-0.52, 0.52]) {
    vanity.add(box(0.92, 0.58, 0.05, blueDeep, x, 0.44, 0.46));
    vanity.add(box(0.8, 0.46, 0.04, std(0xff7fb4, { roughness: 0.7 }), x, 0.44, 0.49));
    // white key stripe + brass knob
    vanity.add(box(0.66, 0.055, 0.03, white, x, 0.25, 0.5));
    vanity.add(box(0.66, 0.055, 0.03, white, x, 0.63, 0.5));
    vanity.add(ball(0.05, brass, x + (x < 0 ? 0.32 : -0.32), 0.45, 0.52, 10));
  }
  for (const x of [-0.92, 0.92]) for (const z of [-0.34, 0.34]) vanity.add(cyl(0.06, 0.05, 0.14, blueDeep, x, 0.07, z, 8));
  // vessel basin
  vanity.add(cyl(0.46, 0.32, 0.24, marble, -0.44, 1.07, 0.02, 24));
  vanity.add(cyl(0.41, 0.41, 0.03, waterMat, -0.44, 1.19, 0.02, 24));
  const basinRim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.04, 8, 28), blue);
  basinRim.rotation.x = Math.PI / 2; basinRim.position.set(-0.44, 1.19, 0.02);
  vanity.add(basinRim);
  // brass tap + two cross handles
  vanity.add(cyl(0.035, 0.035, 0.52, brass, -0.44, 1.42, -0.36, 10));
  vanity.add(box(0.045, 0.045, 0.32, brass, -0.44, 1.67, -0.22));
  vanity.add(cyl(0.03, 0.03, 0.14, brass, -0.44, 1.6, -0.07, 8));
  for (const s of [-1, 1]) {
    vanity.add(cyl(0.03, 0.035, 0.12, brass, -0.44 + s * 0.24, 1.03, -0.34, 8));
    vanity.add(ball(0.065, brass, -0.44 + s * 0.24, 1.11, -0.34, 10));
  }
  // strawberry soap bar on a little dish + folded hand towel on the slab (where Mochi gets washed)
  vanity.add(cyl(0.13, 0.15, 0.03, white, 0.28, 0.98, -0.2, 14));
  vanity.add(box(0.2, 0.06, 0.12, std(0xffb8d6, { roughness: 0.6 }), 0.28, 1.025, -0.2, 0.3));
  vanity.add(box(0.42, 0.05, 0.3, std(0xfffafd, { roughness: 0.95 }), 0.72, 0.99, 0.22, -0.1));
  // a little kitty plush keeping watch on the corner of the slab
  const vanityPlush = buildKittyPlush(0.34, 0xff8fbd);
  vanityPlush.position.set(0.72, 0.965, -0.28);
  vanityPlush.rotation.y = 0.35;
  vanity.add(vanityPlush);
  vanity.position.set(2.4, 0, -4.02);
  g.add(vanity);
  // soap bubbles waiting by the basin
  for (const [bx, by, bz, br] of [[1.68, 1.25, -3.98, 0.07], [1.9, 1.34, -4.02, 0.05], [1.55, 1.38, -4.04, 0.045]]) g.add(ball(br, foam, bx, by, bz, 10));

  // ---- toothbrush cup (idle prop only — no hotspot) on the right end of the marble slab ----
  const teethSet = new THREE.Group();
  {
    const tstWhite = std(0xfffafd, { roughness: 0.5 });
    const tstMint = std(0xb8efd9, { roughness: 0.4 });
    const tstPink = std(0xff8fbd, { roughness: 0.45 });
    teethSet.add(cyl(0.048, 0.04, 0.115, tstMint, 0, 0.057, 0, 16));
    teethSet.add(new THREE.Mesh(new THREE.TorusGeometry(0.047, 0.009, 6, 16), tstWhite).translateY(0.115).rotateX(Math.PI / 2));
    teethSet.add(buildHeart(0.05, tstWhite).translateY(0.064).translateZ(0.046));
    // two toothbrushes poking out of the cup
    for (const [tx, tz, rz, col] of [[-0.014, 0.008, 0.16, 0xff8fbd], [0.018, -0.012, -0.18, 0x9ed6f5]]) {
      const tb = new THREE.Group();
      tb.add(cyl(0.009, 0.011, 0.18, std(col, { roughness: 0.5 }), 0, 0.09, 0, 8));
      tb.add(box(0.028, 0.06, 0.016, tstWhite, 0, 0.2, 0.008));
      tb.add(box(0.018, 0.032, 0.012, std(0x9fd8e8, { roughness: 0.5 }), 0, 0.21, 0.018));
      tb.position.set(tx, 0.03, tz); tb.rotation.z = rz;
      teethSet.add(tb);
    }
    // a tube of toothpaste lying beside the cup
    const tube = cyl(0.019, 0.024, 0.115, tstWhite, 0.085, 0.024, 0.035, 12); tube.rotation.z = Math.PI / 2; tube.rotation.y = 0.35; teethSet.add(tube);
    const cap = cyl(0.014, 0.014, 0.026, tstPink, 0.148, 0.024, 0.06, 8); cap.rotation.z = Math.PI / 2; cap.rotation.y = 0.35; teethSet.add(cap);
    teethSet.position.set(3.02, 0.965, -4.1);
  }
  g.add(teethSet);

  // ---- skincare bottles & jar (idle prop only — no hotspot) beside the soap dish ----
  const skincareSet = new THREE.Group();
  {
    const skinPink = std(0xffb0cf, { roughness: 0.35 });
    const skinLilac = std(0xcdb4f6, { roughness: 0.35 });
    const skinMint = std(0xb8efd9, { roughness: 0.35 });
    const skinWhite = std(0xfffafd, { roughness: 0.5 });
    // tall pump bottle with a white label
    const b1 = new THREE.Group();
    b1.add(cyl(0.042, 0.046, 0.15, skinPink, 0, 0.075, 0, 16));
    b1.add(cyl(0.024, 0.024, 0.045, skinWhite, 0, 0.17, 0, 12));
    b1.add(cyl(0.012, 0.012, 0.06, skinWhite, 0, 0.205, 0, 8));
    b1.add(box(0.06, 0.018, 0.024, skinWhite, 0.018, 0.24, 0));
    b1.add(cyl(0.0435, 0.0435, 0.06, std(0xfffafd, { roughness: 0.85 }), 0, 0.08, 0, 16));
    b1.add(buildHeart(0.05, skinPink).translateY(0.082).translateZ(0.045));
    b1.position.set(-0.07, 0, -0.04);
    skincareSet.add(b1);
    // smaller dropper bottle
    const b2 = new THREE.Group();
    b2.add(cyl(0.032, 0.036, 0.1, skinLilac, 0, 0.05, 0, 14));
    b2.add(cyl(0.018, 0.022, 0.04, skinWhite, 0, 0.12, 0, 10));
    b2.add(ball(0.02, skinWhite, 0, 0.15, 0, 10));
    b2.add(cyl(0.033, 0.033, 0.04, std(0xfffafd, { roughness: 0.85 }), 0, 0.05, 0, 14));
    b2.position.set(0.03, 0, -0.07);
    skincareSet.add(b2);
    // cream jar with a pink lid and a little spatula
    skincareSet.add(cyl(0.06, 0.064, 0.07, skinMint, 0.06, 0.035, 0.06, 16));
    skincareSet.add(cyl(0.065, 0.065, 0.022, std(0xff8fbd, { roughness: 0.45 }), 0.06, 0.081, 0.06, 16));
    skincareSet.add(ball(0.02, skinWhite, 0.06, 0.1, 0.06, 10));
    const spat = cyl(0.007, 0.007, 0.11, skinWhite, -0.03, 0.02, 0.085, 6); spat.rotation.z = 1.2; spat.rotation.y = 0.5; skincareSet.add(spat);
    // a rolled face cloth at the back
    const roll = cyl(0.03, 0.03, 0.13, std(0xfff4f8, { roughness: 0.96 }), -0.02, 0.032, -0.13, 12); roll.rotation.z = Math.PI / 2; roll.rotation.y = 0.3; skincareSet.add(roll);
    skincareSet.position.set(2.68, 0.965, -3.84);
  }
  g.add(skincareSet);

  // ---- round brass mirror over the basin (clickable) ----
  const mirror = new THREE.Group();
  mirror.add(cyl(0.62, 0.62, 0.05, std(0xf3e3f0, { roughness: 0.08, metalness: 0.6 }), 0, 0, 0, 30).rotateX(Math.PI / 2));
  mirror.add(new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.055, 8, 34), brass));
  mirror.position.set(1.96, 2.42, -HALF + 0.29);
  mirror.userData.action = 'mirror';
  g.add(mirror);
  // bow-and-heart charm hanging beside the mirror
  const eye = buildEvilEye(0.13);
  eye.position.set(3.25, 2.78, -HALF + 0.3);
  g.add(eye);
  g.add(cyl(0.008, 0.008, 0.24, std(PALETTE.driftwood), 3.25, 3.06, -HALF + 0.3, 6));

  // ---- towel pegs on the back wall (left of the window) with a white hamam towel ----
  const pegRail = new THREE.Group();
  pegRail.add(box(1.5, 0.1, 0.07, blue, 0, 0, 0));
  for (const x of [-0.55, 0, 0.55]) pegRail.add(ball(0.055, brass, x, -0.04, 0.08, 10));
  const towelFold = (x, c, len = 1.0, w = 0.44) => {
    const base = c === 0xfffafd ? '#fffafd' : c === 0xffe3ef ? '#ffe3ef' : '#ffd0e0';
    const acc = c === 0xfffafd ? 'rgba(214,180,198,.42)' : c === 0xffe3ef ? 'rgba(255,143,189,.5)' : 'rgba(255,255,255,.6)';
    const kind = c === 0xfffafd ? 'terry' : c === 0xffe3ef ? 'waffle' : 'ticking';
    const t = box(w, len, 0.09, std(0xffffff, { roughness: 0.98, map: clothTex(`bath-towel-${x}`, base, acc, kind, 2, 4) }), x, -len / 2 - 0.02, 0.13);
    pegRail.add(t);
    // rolled hem at the bottom of each towel
    pegRail.add(_small(box(w, 0.05, 0.1, std(base, { roughness: 0.97 }), x, -len + 0.02, 0.13)));
    pegRail.add(box(w + 0.01, 0.06, 0.1, std(PALETTE.aegean, { roughness: 0.9 }), x, -len + 0.16, 0.135));
    pegRail.add(box(w + 0.01, 0.06, 0.1, std(PALETTE.aegean, { roughness: 0.9 }), x, -len + 0.3, 0.135));
    return t;
  };
  towelFold(-0.55, 0xfffafd, 1.05);
  towelFold(0, 0xffe3ef, 0.8, 0.4);
  pegRail.add(box(0.4, 0.7, 0.08, std(0xffffff, { roughness: 0.98, map: clothTex('bath-towel-sand', '#ffd9c2', 'rgba(255,255,255,.55)', 'terry', 2, 3) }), 0.55, -0.44, 0.13));
  pegRail.position.set(-3.75, 2.25, -HALF + 0.2);
  g.add(pegRail);

  // ---- wicker laundry basket in the back-left corner ----
  const basket = new THREE.Group();
  basket.add(cyl(0.42, 0.34, 0.66, std(0xffffff, { roughness: 0.95, map: weaveTexture('bath-basket', '#f4c6d8', '#ffe2ee', '#d79db6', 5, 2) }), 0, 0.33, 0, 18));
  basket.add(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 7, 22), std(0xffffff, { roughness: 0.95, map: weaveTexture('bath-basket-rim', '#e2a9c1', '#f7cfe0', '#c989a5', 5, 1) })).translateY(0.66).rotateX(Math.PI / 2));
  // rope handles looped through the sides
  for (const s of [-1, 1]) basket.add(_small(new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.026, 6, 14, Math.PI), std(0xfff0e2, { roughness: 0.95 })).translateX(s * 0.415).translateY(0.54).rotateY(Math.PI / 2).rotateZ(-Math.PI / 2)));
  const linen1 = ball(0.3, std(0xffffff, { roughness: 0.98, map: clothTex('bath-linen1', '#f2ede2', 'rgba(190,176,160,.4)', 'linen', 2, 2) }), 0.05, 0.62, 0.02, 12); linen1.scale.set(1, 0.55, 1); basket.add(linen1);
  const linen2 = ball(0.2, std(0xffffff, { roughness: 0.98, map: clothTex('bath-linen2', '#ffc4da', 'rgba(255,255,255,.5)', 'terry', 2, 1) }), -0.14, 0.66, -0.06, 12); linen2.scale.set(1, 0.5, 1); basket.add(linen2);
  basket.position.set(-4.02, 0, -3.55);
  g.add(basket);

  // ---- little stool with a warm folded towel near the left wall ----
  const stool = new THREE.Group();
  stool.add(box(0.62, 0.07, 0.44, blue, 0, 0.42, 0));
  for (const x of [-0.24, 0.24]) for (const z of [-0.15, 0.15]) stool.add(cyl(0.035, 0.03, 0.4, blueDeep, x, 0.2, z, 8));
  stool.add(box(0.5, 0.09, 0.36, std(0xfffafd, { roughness: 0.97 }), 0, 0.5, 0));
  stool.add(box(0.46, 0.08, 0.33, std(0xe9c8a8, { roughness: 0.97 }), 0, 0.58, 0));
  stool.position.set(-4.05, 0, 0.55);
  stool.rotation.y = 0.25;
  g.add(stool);

  // ---- extra cosy bathroom touches: a pennant garland over the mirror, kitty stickers, a little
  //      potted fern and a candle on the marble slab, and a rubber duck on the tub rim ----
  const bathBunting = buildBunting(2.5, 9, [0xff8fbd, 0xfff5fa, 0xcdb4f6, 0xfff0a8, 0xb8efd9], 0.22);
  bathBunting.position.set(2.4, 3.68, -HALF + 0.3);
  g.add(bathBunting);
  g.add(decal(stickerTex('bath-kitty', 'melody', '#ffe3ef', '#ff9ccb', '#ff4f8f'), 0.46, 0.46, 0.72, 3.06, -HALF + 0.25));
  g.add(decal(stickerTex('bath-kuromi', 'kuromi', '#e3d4f7', '#2a2230', '#ff5fa2'), 0.42, 0.42, 3.1, 2.96, -HALF + 0.25));
  g.add(decal(stickerTex('bath-star', 'star', '#ffe3ef', '#fff', '#ffd166'), 0.3, 0.3, 3.02, 3.32, -HALF + 0.25));
  g.add(decal(stickerTex('bath-paw', 'kuromi', '#e3d4f7', '#2a2230', '#ff5fa2'), 0.4, 0.4, -HALF + 0.255, 2.98, 2.1, Math.PI / 2));
  g.add(decal(stickerTex('bath-heart', 'heart', '#fff0f7', '#ff8fbd', '#ff5fa2'), 0.3, 0.3, -HALF + 0.255, 2.45, 1.95, Math.PI / 2));
  const fern = buildMiniPlant(0.62, 0xff8fbd, 0x7fcfa6);
  fern.position.set(3.3, 0.965, -4.34);
  g.add(fern);
  // a rose-scented candle in a glass jar beside the basin
  const candle = new THREE.Group();
  candle.add(cyl(0.07, 0.075, 0.13, std(0xffe9f2, { roughness: 0.25, transparent: true, opacity: 0.85 }), 0, 0.065, 0, 14));
  candle.add(cyl(0.055, 0.055, 0.02, std(0xfff2c8, { roughness: 0.7 }), 0, 0.125, 0, 12));
  const flame = ball(0.024, std(0xffc46a, { emissive: 0xffb347, ei: 2.2, roughness: 0.4 }), 0, 0.175, 0, 8);
  flame.scale.set(0.8, 1.5, 0.8); flame.castShadow = false; candle.add(flame);
  candle.position.set(1.46, 0.965, -4.36);
  candle.userData.flame = flame;
  g.add(candle);
  // a cheery rubber duck on the corner of the tub
  const duck = new THREE.Group();
  const duckY = std(0xffd84a, { roughness: 0.5 });
  const dBody = ball(0.085, duckY, 0, 0.075, 0, 14); dBody.scale.set(1.25, 0.9, 1); duck.add(dBody);
  duck.add(ball(0.058, duckY, 0.085, 0.16, 0, 14));
  const dBeak = cone(0.03, 0.06, std(0xff8a3d, { roughness: 0.5 }), 0.145, 0.15, 0, 10); dBeak.rotation.z = -Math.PI / 2; duck.add(dBeak);
  for (const s of [-1, 1]) duck.add(ball(0.011, std(0x2a1f25, { roughness: 0.4 }), 0.105, 0.18, s * 0.04, 8));
  const dTail = cone(0.04, 0.07, duckY, -0.1, 0.12, 0, 10); dTail.rotation.z = 0.9; duck.add(dTail);
  duck.position.set(-1.86, 0.815, -4.3);
  duck.rotation.y = -0.5;
  g.add(duck);

  // ================= special bathroom furniture =================

  // Painted hamam bathtub under the window — Mochi gets washed in here instead of at the basin.
  // The bubble-bath tub is always part of the bathroom now (it is no longer a shop item).
  let tub = null;
  if (true) {
    tub = new THREE.Group();
    const W = 2.0, D = 1.0, H = 0.62, T = 0.1, baseY = 0.14;
    tub.add(box(W, 0.12, D, blueDeep, 0, baseY, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) tub.add(ball(0.09, brass, sx * (W / 2 - 0.16), 0.09, sz * (D / 2 - 0.16), 10));
    tub.add(box(W, H, T, blue, 0, baseY + H / 2, D / 2 - T / 2));
    tub.add(box(W, H, T, blue, 0, baseY + H / 2, -D / 2 + T / 2));
    tub.add(box(T, H, D, blue, -W / 2 + T / 2, baseY + H / 2, 0));
    tub.add(box(T, H, D, blue, W / 2 - T / 2, baseY + H / 2, 0));
    const rimY = baseY + H + 0.01;
    tub.add(box(W + 0.08, 0.07, 0.15, white, 0, rimY, D / 2 - T / 2));
    tub.add(box(W + 0.08, 0.07, 0.15, white, 0, rimY, -D / 2 + T / 2));
    tub.add(box(0.15, 0.07, D + 0.08, white, -W / 2 + T / 2, rimY, 0));
    tub.add(box(0.15, 0.07, D + 0.08, white, W / 2 - T / 2, rimY, 0));
    // white key stripe along the front panel
    for (let i = 0; i < 6; i++) {
      const kx = -0.78 + i * 0.31;
      tub.add(box(0.16, 0.05, 0.03, white, kx, baseY + H * 0.52, D / 2 + 0.012));
      tub.add(box(0.05, 0.2, 0.03, white, kx + 0.1, baseY + H * 0.52, D / 2 + 0.012));
    }
    tub.add(box(W - 2 * T, 0.04, D - 2 * T, std(0xf1f4f3, { roughness: 0.35 }), 0, baseY + 0.06, 0));
    // warm water + bubbles
    const water = new THREE.Mesh(new THREE.PlaneGeometry(W - 2 * T - 0.03, D - 2 * T - 0.03), waterMat.clone());
    water.rotation.x = -Math.PI / 2; water.position.set(0, 0.5, 0);
    tub.add(water);
    for (const [bx, bz, br] of [[-0.72, 0.24, 0.085], [-0.5, -0.26, 0.065], [0.62, 0.24, 0.095], [0.76, -0.16, 0.06], [0.3, 0.3, 0.055], [-0.8, -0.1, 0.055], [0.36, -0.28, 0.05], [0.02, 0.32, 0.05]]) {
      tub.add(ball(br, foam, bx, 0.53, bz, 10));
    }
    // short brass taps on the right rim
    for (const dz of [-0.12, 0.12]) {
      tub.add(cyl(0.03, 0.035, 0.2, brass, W / 2 - 0.05, rimY + 0.13, dz, 8));
      tub.add(ball(0.05, brass, W / 2 - 0.05, rimY + 0.25, dz, 8));
    }
    tub.add(box(0.24, 0.04, 0.04, brass, W / 2 - 0.15, rimY + 0.2, 0));
    // a towel folded over the front rim
    tub.add(box(0.5, 0.36, 0.06, std(0xffffff, { roughness: 0.98, map: clothTex('bath-tubtowel', '#fffafd', 'rgba(255,143,189,.42)', 'waffle', 2, 2) }), -0.45, rimY - 0.12, D / 2 + 0.06));
    tub.add(box(0.51, 0.05, 0.065, blue, -0.45, rimY - 0.24, D / 2 + 0.065));
    for (let i = 0; i < 6; i++) tub.add(_small(box(0.05, 0.07, 0.03, std(0xfff4f8, { roughness: 0.95 }), -0.675 + i * 0.09, rimY - 0.33, D / 2 + 0.062)));
    tub.position.set(-1.6, 0, -3.9);
    tub.userData.action = 'wash';
    g.add(tub);
  }

  // Pastel sponge basket (bath-sponge)
  if (owned('bath-sponge')) {
    const sb = new THREE.Group();
    sb.add(cyl(0.26, 0.2, 0.34, std(0xf0c9d8, { roughness: 0.95 }), 0, 0.17, 0, 16));
    sb.add(new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 7, 20), std(0xdcaac0, { roughness: 0.95 })).translateY(0.34).rotateX(Math.PI / 2));
    for (const [sx, sy, sz, sr, c] of [[-0.08, 0.42, 0.04, 0.13, 0xd9a55a], [0.11, 0.4, -0.06, 0.11, 0xc98f4a], [0.02, 0.44, 0.12, 0.095, 0xe2b46e], [-0.12, 0.38, -0.1, 0.09, 0xb0793c]]) {
      const sp = ball(sr, std(c, { roughness: 1 }), sx, sy, sz, 12);
      sp.scale.set(1, 0.85, 1);
      sb.add(sp);
    }
    sb.position.set(0.55, 0, -4.0);
    g.add(sb);
  }

  // Hamam towel ladder leaning on the back wall, right of the washstand (hamam-towels)
  if (owned('hamam-towels')) {
    const ld = new THREE.Group();
    const woodM = std(PALETTE.oliveWood, { roughness: 0.9 });
    for (const x of [-0.28, 0.28]) ld.add(box(0.07, 2.0, 0.07, woodM, x, 1.0, 0));
    for (let i = 0; i < 5; i++) ld.add(cyl(0.03, 0.03, 0.62, woodM, 0, 0.32 + i * 0.36, 0, 8).rotateZ(Math.PI / 2));
    for (const [y, c, w] of [[1.42, 0xd2447a, 0.62], [1.12, 0xf6f1e6, 0.6], [0.82, 0xff8fbd, 0.62]]) {
      ld.add(box(w, 0.62, 0.07, std(c, { roughness: 0.97 }), 0, y - 0.12, 0.06));
      ld.add(box(w + 0.005, 0.045, 0.075, std(0xffcf7a, { roughness: 0.9 }), 0, y - 0.36, 0.065));
      ld.add(box(w + 0.005, 0.045, 0.075, std(0xffcf7a, { roughness: 0.9 }), 0, y + 0.08, 0.065));
      ld.add(box(w, 0.1, 0.09, std(c, { roughness: 0.97 }), 0, y + 0.2, 0.03));
    }
    ld.position.set(4.05, 0, -HALF + 0.57);        // pulled off the back wall so the leaning top rail clears the plaster
    ld.rotation.x = -0.16;
    g.add(ld);
  }

  // Pastel apothecary shelf above the basket (bath-shelf)
  if (owned('bath-shelf')) {
    const sh = new THREE.Group();
    sh.add(box(1.5, 0.07, 0.36, std(PALETTE.driftwood, { roughness: 0.9 }), 0, 0, 0));
    for (const x of [-0.55, 0.55]) sh.add(box(0.07, 0.26, 0.3, std(PALETTE.oliveWood, { roughness: 0.9 }), x, -0.15, -0.02));
    const bottles = [[-0.52, '0xff8fbd', 0.34, 0.07], [-0.28, '0x8fd9b0', 0.28, 0.06], [-0.06, '0xffdcec', 0.38, 0.065], [0.2, '0xc8643f', 0.24, 0.075], [0.44, '0xff8fbd', 0.3, 0.055], [0.6, '0xd9a55a', 0.2, 0.07]];
    bottles.forEach(([bx, c, bh0, br]) => {
      const col = parseInt(c, 16);
      const bh = bh0 * 0.62;                         // shorter bottles so they clear the towel peg rail above
      sh.add(cyl(br, br, bh, std(col, { roughness: 0.25, transparent: true, opacity: 0.88 }), bx, 0.035 + bh / 2, 0.02, 12));
      sh.add(cyl(br * 0.45, br * 0.5, 0.06, std(PALETTE.oliveWood, { roughness: 0.9 }), bx, 0.035 + bh + 0.025, 0.02, 8));
      sh.add(cyl(br * 0.9, br * 0.9, 0.07, std(0xfff8fb, { roughness: 0.8 }), bx, 0.035 + bh * 0.55, 0.02, 12));
    });
    // a tiny kitty plush tucked onto the shelf end
    const shelfPlush = buildKittyPlush(0.22, 0xff3d6e);
    shelfPlush.position.set(-0.64, 0.035, 0.0);
    shelfPlush.rotation.y = 0.3;
    sh.add(shelfPlush);
    sh.position.set(-3.6, 1.48, -HALF + 0.4);
    g.add(sh);
  }

  // ---- the cat toilet: a hooded litter tray in the right-hand corner. Mochi digs in it, it gets
  //      smellier over time, and scooping it (click the tray or use the bathroom dock) freshens it ----
  const catToilet = new THREE.Group();
  // 1) a woven mat underneath, like the feeding mat in the kitchen but in the bathroom's pinks
  const bathMatC = std(0xfff2f8, { roughness: 0.98 });
  const bathMatB = std(PALETTE.aegean, { roughness: 0.92 });
  catToilet.add(box(1.7, 0.03, 1.34, std(0xf3cfe0, { roughness: 1 }), 0, 0.015, 0));
  catToilet.add(box(1.56, 0.028, 1.2, bathMatC, 0, 0.034, 0));
  for (const z of [-0.52, 0.52]) catToilet.add(box(1.56, 0.03, 0.075, bathMatB, 0, 0.036, z));
  for (const z of [-0.26, 0, 0.26]) catToilet.add(box(1.56, 0.028, 0.03, bathMatB, 0, 0.036, z));
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) catToilet.add(box(0.09, 0.016, 0.026, bathMatC, s * 0.82, 0.016, -0.3 + i * 0.1));
  // 2) deep glazed tray with a white foot and a soft arched hood (open at the front, facing the room)
  const glazedBlue = std(PALETTE.aegean, { roughness: 0.42, metalness: 0.04 });
  const glazedDeep = std(PALETTE.aegeanDeep, { roughness: 0.45, metalness: 0.04 });
  const hoodMat = std(PALETTE.aegean, { roughness: 0.42, metalness: 0.04, side: THREE.DoubleSide });
  catToilet.add(box(1.14, 0.06, 0.9, white, 0, 0.06, 0));                        // white plinth (bottom on the mat, top at y 0.09)
  catToilet.add(box(1.1, 0.08, 0.86, glazedDeep, 0, 0.12, 0));                   // tray floor (bottom tucked into the plinth, top at y 0.16)
  catToilet.add(box(1.12, 0.36, 0.075, glazedBlue, 0, 0.31, 0.4));               // front wall
  catToilet.add(box(1.12, 0.36, 0.075, glazedBlue, 0, 0.31, -0.4));              // back wall
  catToilet.add(box(0.075, 0.36, 0.8, glazedBlue, -0.53, 0.31, 0));              // side walls
  catToilet.add(box(0.075, 0.36, 0.8, glazedBlue, 0.53, 0.31, 0));
  for (const x of [-0.32, 0.32]) {                                                // white painted tiles on the front
    catToilet.add(box(0.24, 0.17, 0.02, white, x, 0.31, 0.44));
    catToilet.add(box(0.1, 0.1, 0.025, bathMatB, x, 0.31, 0.448));
  }
  // white cornice where the tray meets the hood
  catToilet.add(box(1.24, 0.1, 0.11, white, 0, 0.54, 0.42));
  catToilet.add(box(1.24, 0.1, 0.11, white, 0, 0.54, -0.42));
  catToilet.add(box(0.11, 0.1, 0.9, white, -0.56, 0.54, 0));
  catToilet.add(box(0.11, 0.1, 0.9, white, 0.56, 0.54, 0));
  // the arched hood: a half-tube roof with closed back and closed ends
  const hoodRoof = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.1, 22, 1, true, 0, Math.PI), hoodMat);
  hoodRoof.rotation.z = Math.PI / 2; hoodRoof.position.set(0, 0.59, 0);
  catToilet.add(hoodRoof);
  const hoodCapGeo = new THREE.CircleGeometry(0.445, 22, 0, Math.PI);
  const hoodBack = new THREE.Mesh(hoodCapGeo, hoodMat); hoodBack.position.set(0, 0.59, -0.43); catToilet.add(hoodBack);
  for (const s of [-1, 1]) {
    const cap = new THREE.Mesh(hoodCapGeo, hoodMat);
    cap.rotation.y = Math.PI / 2; cap.position.set(s * 0.54, 0.59, 0); catToilet.add(cap);
  }
  // a thin white piping along the mouth of the arch
  const hoodPipe = new THREE.Mesh(new THREE.TorusGeometry(0.452, 0.026, 8, 26, Math.PI), white);
  hoodPipe.position.set(0, 0.59, 0.43); catToilet.add(hoodPipe);
  // brass paw badge on the cornice front
  catToilet.add(ball(0.06, brass, 0, 0.53, 0.485, 10));
  for (const [px, py] of [[-0.085, 0.575], [0, 0.595], [0.085, 0.575]]) catToilet.add(ball(0.03, brass, px, py, 0.485, 8));
  // 3) the sand: its colour darkens with use and clumps pop up in it (driven by syncLitter / poopInTray)
  const litterMat = std(0xf2dbe8, { roughness: 1 });
  catToilet.add(box(0.99, 0.075, 0.73, litterMat, 0, 0.315, 0));
  // 4) a proper scoop hanging on a brass hook on the right-hand side
  const scoop = new THREE.Group();
  const handle = box(0.035, 0.3, 0.035, std(PALETTE.oliveWood, { roughness: 0.8 }), 0, -0.15, 0);
  scoop.add(handle);
  scoop.add(box(0.16, 0.028, 0.2, white, 0, -0.31, 0));
  for (const dx of [-0.045, 0, 0.045]) scoop.add(box(0.016, 0.032, 0.14, glazedDeep, dx, -0.31, 0.01));
  scoop.add(box(0.16, 0.05, 0.02, white, 0, -0.25, 0.09));
  scoop.position.set(0.66, 0.68, 0.2); scoop.rotation.z = -0.08; scoop.rotation.y = -0.25;
  catToilet.add(scoop);
  catToilet.add(ball(0.035, brass, 0.63, 0.68, 0.2, 8));
  catToilet.add(box(0.13, 0.03, 0.03, brass, 0.6, 0.68, 0.2));
  // clumps show up as the tray gets used (toggled by syncLitter)
  const clumps = [];
  for (const [kx, kz, kr] of [[-0.22, 0.12, 0.075], [0.16, -0.1, 0.065], [0.06, 0.2, 0.06], [-0.1, -0.16, 0.055]]) {
    const c = ball(kr, std(0xb98aa0, { roughness: 1 }), kx, 0.372, kz, 8);
    c.scale.set(1.15, 0.8, 1.05);
    c.visible = false; catToilet.add(c); clumps.push(c);
  }
  catToilet.position.set(4.12, 0, 1.75);
  catToilet.rotation.y = -Math.PI / 2;              // mat flush with the right-hand edge, entrance facing into the room
  catToilet.userData.action = 'scoop';
  catToilet.traverse((o) => { o.userData.action = 'scoop'; });
  g.add(catToilet);

  // ---- the little bathroom on the right-hand wall: a white porcelain close-stool with a blue lid (Rin pops in here) ----
  const porcelain = std(0xf8f7f2, { roughness: 0.28, metalness: 0.02 });
  const wc = new THREE.Group();
  wc.add(box(0.26, 0.64, 0.6, porcelain, 0.14, 0.62, 0));                           // cistern against the wall
  wc.add(box(0.3, 0.06, 0.66, blue, 0.14, 0.97, 0));                                // painted blue cistern lid
  wc.add(cyl(0.045, 0.045, 0.03, brass, 0.1, 1.01, 0.16, 12));                      // brass push button
  wc.add(cyl(0.17, 0.21, 0.34, porcelain, -0.04, 0.17, 0, 16));                     // pedestal
  const wcBowl = ball(0.3, porcelain, -0.08, 0.42, 0, 18); wcBowl.scale.set(1.18, 0.56, 1.0); wc.add(wcBowl);
  const wcSeat = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.05, 8, 26), std(0xf3f1ea, { roughness: 0.35 }));
  wcSeat.rotation.x = Math.PI / 2; wcSeat.scale.set(1.14, 0.96, 1); wcSeat.position.set(-0.08, 0.6, 0); wc.add(wcSeat);
  wc.add(cyl(0.2, 0.2, 0.02, std(0x6a4a66, { roughness: 0.5 }), -0.08, 0.585, 0, 20));   // the dark opening under the seat
  const wcWater = cyl(0.205, 0.205, 0.02, std(0xa9dcff, { roughness: 0.12, emissive: 0x3a6a8a, ei: 0.35 }), -0.08, 0.6, 0, 20);
  wcWater.visible = false; wc.add(wcWater);
  // a little ripple ring that spreads out across the water while it swirls (flush animation)
  const wcRipple = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 6, 22), std(0xe4f6ff, { roughness: 0.2, emissive: 0x6ab0d8, ei: 0.55 }));
  wcRipple.rotation.x = Math.PI / 2; wcRipple.position.set(-0.08, 0.616, 0); wcRipple.visible = false; wc.add(wcRipple);
  // a tiny air-freshener sprig on the cistern lid (so the little room always looks cared for)
  wc.add(cyl(0.035, 0.045, 0.09, std(0xff8fbd, { roughness: 0.45 }), 0.2, 1.045, -0.14, 10));
  for (let i = 0; i < 5; i++) { const lf = ball(0.035, std(i % 2 ? 0x8fd9b0 : 0xa8e6c4, { roughness: 0.9 }), 0.2 + Math.cos(i * 1.26) * 0.04, 1.12 + (i % 2) * 0.025, -0.14 + Math.sin(i * 1.26) * 0.04, 8); lf.scale.set(1, 1.2, 0.7); wc.add(lf); }
  // a spare loo roll on a brass holder beside it
  wc.add(cyl(0.022, 0.022, 0.2, brass, 0.1, 1.02, -0.46, 8).rotateX(Math.PI / 2));
  wc.add(cyl(0.085, 0.085, 0.11, std(0xfbfaf5, { roughness: 0.9 }), 0.1, 0.92, -0.46, 14).rotateX(Math.PI / 2));
  wc.position.set(4.32, 0, -0.95);
  wc.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.add(wc);

  // ---- the shower stall: a white-trayed, brass-framed cubicle with a blue-striped curtain, in the front-right corner ----
  const shower = new THREE.Group();
  shower.add(box(1.06, 0.12, 1.06, blue, 0, 0.06, 0));                              // blue tiled kerb
  shower.add(box(0.94, 0.05, 0.94, std(0xf6f8f8, { roughness: 0.45 }), 0, 0.13, 0)); // white shower tray
  for (let i = 0; i < 4; i++) shower.add(box(0.86, 0.014, 0.035, std(0xcdeeff, { roughness: 0.6 }), 0, 0.162, -0.31 + i * 0.205));
  shower.add(cyl(0.06, 0.06, 0.02, std(0x7fa9c8, { roughness: 0.4 }), 0.28, 0.16, -0.28, 12));   // drain
  for (const sx of [-0.5, 0.5]) for (const sz of [-0.5, 0.5]) shower.add(cyl(0.03, 0.03, 2.1, brass, sx, 1.17, sz, 8));
  for (const sz of [-0.5, 0.5]) shower.add(box(1.03, 0.045, 0.045, brass, 0, 2.22, sz));
  for (const sx of [-0.5, 0.5]) shower.add(box(0.045, 0.045, 1.03, brass, sx, 2.22, 0));
  // riser pipe, swan-neck arm and a wide brass rain-shower head in the wall corner
  shower.add(cyl(0.028, 0.028, 1.85, brass, 0.44, 1.2, -0.44, 8));
  const sArm = cyl(0.026, 0.026, 0.44, brass, 0.24, 2.06, -0.44, 8); sArm.rotation.z = Math.PI / 2; shower.add(sArm);
  shower.add(cyl(0.19, 0.1, 0.08, brass, 0.03, 2.0, -0.44, 18));
  shower.add(cyl(0.13, 0.13, 0.012, std(0xcdeeff, { roughness: 0.2 }), 0.03, 1.955, -0.44, 16));
  // the spray: a soft cone of falling water that only shows while Rin is showering
  const sprayMat = new THREE.MeshBasicMaterial({ color: 0xd8f0fb, transparent: true, opacity: 0.32, depthWrite: false });
  const spray = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.3, 1.7, 16, 1, true), sprayMat);
  spray.position.set(0.03, 1.08, -0.44); spray.visible = false; shower.add(spray);
  // warm steam curling up inside the stall: a little cluster of soft puffs that only rise while she showers
  const showerSteam = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const op = 0.3 - (i % 3) * 0.05;
    const puff = ball(0.11 + (i % 3) * 0.035, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: op, depthWrite: false }), 0, 0, 0, 10);
    puff.castShadow = false; puff.receiveShadow = false; puff.userData.baseOp = op; puff.userData.seed = i * 1.37;
    showerSteam.add(puff);
  }
  showerSteam.visible = false;
  shower.add(showerSteam);
  // blue-and-white striped curtain: drawn on the camera side and the room-back side, half-drawn on the way in
  const curtainTex = canvasTex('shower-curtain', 80, 64, (gc, w, h) => {
    gc.fillStyle = '#fff5fa'; gc.fillRect(0, 0, w, h);
    gc.fillStyle = '#ff9ecb'; for (let i = 0; i < 5; i++) gc.fillRect(i * 16, 0, 7, h);
    gc.fillStyle = 'rgba(242,95,160,.18)'; for (let i = 0; i < 5; i++) gc.fillRect(i * 16 + 7, 0, 2, h);
  });
  const curtainMat = std(0xffffff, { map: curtainTex, roughness: 0.92, side: THREE.DoubleSide });
  const makeCurtain = (w, x, z, ry) => {
    const geo = new THREE.PlaneGeometry(w, 1.66, Math.max(4, Math.round(w * 14)), 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 19) * 0.035);
    geo.computeVertexNormals();
    const c = new THREE.Mesh(geo, curtainMat);
    c.position.set(x, 1.36, z); c.rotation.y = ry; c.castShadow = true; shower.add(c);
  };
  // the camera-side curtain is only a gathered half-curtain on the right (x 0.04 … 0.5), so Rin stays in
  // view at the left of the stall while she showers; the back and mouth curtains stay as they were
  makeCurtain(0.46, 0.27, 0.5, 0);        // gathered half-curtain on the camera side
  makeCurtain(1.0, 0, -0.5, 0);           // towards the rest of the bathroom
  makeCurtain(0.42, -0.5, 0.28, Math.PI / 2);   // gathered half-curtain at the mouth, leaving the way in open
  // two little pink tie-backs holding the gathered curtain, and a shower caddy of bottles on the open side
  for (const ty of [1.9, 1.25]) {
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 14), std(0xff8fbd, { roughness: 0.7 }));
    tie.rotation.x = Math.PI / 2; tie.position.set(0.27, ty, 0.5); shower.add(tie);
  }
  const caddy = new THREE.Group();
  caddy.add(box(0.3, 0.04, 0.16, brass, 0, 0, 0));
  for (const [bx2, bh, bc] of [[-0.09, 0.2, 0xff8fbd], [0.0, 0.17, 0xfff0a8], [0.09, 0.22, 0xcdb4f6]]) {
    caddy.add(cyl(0.032, 0.036, bh, std(bc, { roughness: 0.4 }), bx2, 0.02 + bh / 2, 0, 10));
    caddy.add(cyl(0.018, 0.018, 0.04, std(0xffffff, { roughness: 0.5 }), bx2, 0.04 + bh, 0, 8));
  }
  caddy.position.set(-0.42, 1.08, -0.4);
  shower.add(caddy);
  for (const [rx, rz] of [[-0.5, 0.5], [-0.5, -0.5], [0.5, 0.5], [0.5, -0.5]]) shower.add(ball(0.045, brass, rx, 2.25, rz, 10));
  shower.position.set(4.2, 0, 4.1);
  g.add(shower);

  // ---- seaside touches: a striped hamam runner in front of the tub, shells, pebbles and a starfish ----
  const runner = new THREE.Group();
  runner.add(box(1.5, 0.028, 0.56, std(0xfbf6ec, { roughness: 0.98 }), 0, 0.014, 0));
  for (const z of [-0.22, 0.22]) runner.add(box(1.5, 0.03, 0.07, std(PALETTE.terracotta, { roughness: 0.95 }), 0, 0.016, z));
  for (const z of [-0.1, 0.1]) runner.add(box(1.5, 0.028, 0.03, std(PALETTE.aegean, { roughness: 0.95 }), 0, 0.016, z));
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) runner.add(box(0.09, 0.014, 0.026, std(0xfbf6ec, { roughness: 0.98 }), s * 0.79, 0.012, -0.2 + i * 0.08));
  runner.position.set(-1.6, 0, -3.12);
  g.add(runner);
  const shellA = std(0xf6ead8, { roughness: 0.6 }), shellB = std(0xffc4da, { roughness: 0.6 }), pebble = std(0x9aa3ad, { roughness: 0.8 });
  const makeStarfish = (x, y, z, ry) => {
    const sf = new THREE.Group();
    sf.add(ball(0.07, std(0xff8fbd, { roughness: 0.85 }), 0, 0, 0, 10));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const arm = ball(0.05, std(0xff8fbd, { roughness: 0.85 }), Math.cos(a) * 0.11, 0, Math.sin(a) * 0.11, 8);
      arm.scale.set(1.6, 0.42, 0.85); arm.rotation.y = -a;
      sf.add(arm);
    }
    sf.position.set(x, y, z); sf.rotation.y = ry; g.add(sf);
  };
  makeStarfish(-0.42, 0.03, -3.04, 0.5);
  for (const [sx, sy, sz, sr, m, ry] of [[-0.62, 0.05, -3.28, 0.07, shellA, 0.4], [-0.72, 0.045, -3.18, 0.05, shellB, 2.1], [-0.3, 0.045, -3.3, 0.055, shellA, 1.2], [-2.55, 0.045, -3.0, 0.06, pebble, 0]]) {
    const sh = ball(sr, m, sx, sy, sz, 10); sh.scale.set(1.25, 0.45, 1); sh.rotation.y = ry; g.add(sh);
  }
  // a pink bath-oil bottle and a rolled towel resting on the tub's back rim (rim top at y 0.805)
  if (tub) {
    g.add(cyl(0.05, 0.06, 0.2, std(0xff8fbd, { roughness: 0.25, transparent: true, opacity: 0.9 }), -2.36, 0.905, -4.34, 10));
    g.add(cyl(0.025, 0.03, 0.07, std(PALETTE.oliveWood, { roughness: 0.9 }), -2.36, 1.035, -4.34, 8));
    const rolledTowel = cyl(0.06, 0.06, 0.3, std(0xfffafd, { roughness: 0.97 }), -2.12, 0.865, -4.34, 16);
    rolledTowel.rotation.z = Math.PI / 2;
    g.add(rolledTowel);
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 16), std(PALETTE.aegean, { roughness: 0.9 })).translateX(-2.06).translateY(0.865).translateZ(-4.34).rotateY(Math.PI / 2));
  }

  // ---- new wall decor: a brass towel rail with a little bottle shelf on the left wall, a cork pinboard
  //      beside it, a pastel apothecary display shelf high in the back-left corner, an origami crane mobile
  //      right of the splashback, a "Splash!" plaque and a heart garland strung over the pink door ----
  const bTowelRail = buildTowelRail(0.86);
  bTowelRail.rotation.y = Math.PI / 2;
  bTowelRail.position.set(-HALF + 0.19, 2.28, -0.62);
  g.add(bTowelRail);
  const bBoard = buildPinboard(0.6, 0.44, 'bath');
  bBoard.rotation.y = Math.PI / 2;
  bBoard.position.set(-HALF + 0.19, 2.22, 0.68);
  g.add(bBoard);
  const bDecorShelf = buildDecorShelf(0.92, 'bath', 'b');
  bDecorShelf.position.set(-4.02, 3.06, -HALF + 0.19);
  g.add(bDecorShelf);
  const bCranes = buildCraneMobile('bath');
  bCranes.position.set(4.08, 3.68, -HALF + 0.19);
  g.add(bCranes);
  const bSplash = buildSignPlaque('Splash!', 'splash', { w: 0.34, h: 0.2, bg: '#f4fbff', fg: '#3f7fb0', accent: '#ff8fbd', border: '#b8dcf4' });
  bSplash.rotation.y = Math.PI / 2;
  bSplash.position.set(-HALF + 0.19, 3.06, 1.35);
  g.add(bSplash);
  const bGarland = buildHeartGarland(1.15, 5, [0xff7fb4, 0xffffff, 0xcdb4f6, 0xffd166, 0xb8efd9], 0.18);
  bGarland.rotation.y = Math.PI / 2;
  bGarland.position.set(-HALF + 0.19, 3.1, 2.9);
  g.add(bGarland);

  // album snapshots hung on this room's walls (up to four, oldest first)
  hangPhotos(g, 'bathroom', state);

  const anchors = [
    { action: 'wash', label: 'Bubble bath for Mochi', pos: new THREE.Vector3(-1.6, 1.42, -3.85), icon: 'drop' },   // above the painted bubble-bath tub
    { action: 'scoop', label: 'Scoop the litter tray', pos: new THREE.Vector3(3.95, 1.25, 1.75), icon: 'sponge' },
  ];
  return { group: g, anchors, lights: {}, dynamics: { shell, tub, mirror, litter: { sandMat: litterMat, clumps }, catToilet, wc, wcWater, wcRipple, spray, showerSteam, candle: candle.userData.flame } };
}

/* ---------------- cat ---------------- */

/* Mochi, modelled from the reference photos:
   lean warm-cinnamon ticked mackerel kitty, tall pointed dark-backed ears,
   dark "M" and stripes running up between the ears, olive-green eyes with
   dark rims, white only on the chin/lower lip, tawny chest, dark-barred legs,
   dark-ringed tail with a dark tip, terracotta nose. */
/* =====================================================================
   Park friends — light-weight generic people (the same rig layout as Danny /
   Noya, so the visitor state machine, home visits and park encounters all
   drive them the same way) and their animals.
   ===================================================================== */

const NEIGHBOUR_LOOKS = {
  harry:  { skin: 0xe9b790, hair: 0x9a9a98, style: 'cap', cap: 0x5c6152, top: 0x59614f, top2: 0x434a3c, bottom: 0x4a4038, shoes: 0x3a2f28, brow: 'grump', belly: 1.08, waveArm: 0 },
  bram:   { skin: 0xf0c8a6, hair: 0xd8d4cc, style: 'bald', top: 0xc98b4e, top2: 0x9a6a3a, bottom: 0x6e5a48, shoes: 0x4a3a30, beard: true, glasses: true, waveArm: 1 },
  greta:  { skin: 0xc98f6a, hair: 0x2f2a2c, style: 'bun', top: 0x3f9f86, top2: 0x2c7a66, bottom: 0x37474f, shoes: 0x2f2a2c, glasses: true, waveArm: 0 },
  tank:   { skin: 0x8a5a3c, hair: 0x1f1b1c, style: 'short', top: 0x6f9440, top2: 0x527230, bottom: 0x5a5440, shoes: 0x2f2a24, belly: 1.16, waveArm: 1 },
  callum: { skin: 0xf3cdaa, hair: 0xd9772f, style: 'curls', top: 0xf08a3c, top2: 0xc9662a, bottom: 0x3d4a66, shoes: 0x2f2a2c, waveArm: 0 },
  winnie: { skin: 0xe7b79c, hair: 0xf2c14e, style: 'long', top: 0xe85d95, top2: 0xbf3f74, bottom: 0xffe3ef, legs: 0xf7c9d8, shoes: 0xf4f0f4, skirt: true, waveArm: 1 },
  marv:   { skin: 0xdfe7f2, hair: 0xe8f1ff, style: 'cap', cap: 0x6d7fc0, top: 0x7389c4, top2: 0x566aa0, bottom: 0x4a5680, shoes: 0x3a4468, ghost: true, waveArm: 0 },
  priya:  { skin: 0xb9794f, hair: 0x2a1d1a, style: 'long', top: 0x8e5bd0, top2: 0x6b3fa8, bottom: 0x2f2a3f, shoes: 0xe8c25a, waveArm: 1 },
};

function buildChibi(look = {}) {
  const L = look;
  const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return c.getHex(); };
  const g = new THREE.Group();
  const ghost = !!L.ghost;
  const baseOpts = ghost ? { roughness: 0.6, transparent: true, opacity: 0.84, emissive: 0x9db8ff, ei: 0.3 } : { roughness: 0.88 };
  const M = (hex, extra = {}) => std(hex, { ...baseOpts, ...extra });
  const skin = M(L.skin ?? 0xf1c9a8), hairMat = M(L.hair ?? 0x4a3a34, { roughness: 0.72 });
  const topMat = M(L.top ?? 0x6fa8dc), topDeep = M(L.top2 ?? shade(L.top ?? 0x6fa8dc, 0.78));
  const bottomMat = M(L.bottom ?? 0x4a4f6a), shoeMat = M(L.shoes ?? 0x3a3238), dark = M(0x2a2228, { roughness: 0.5 });
  const torus = (r, t, mat, x, y, z, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 7, 24), mat);
    m.position.set(x, y, z); m.rotation.x = rx; m.rotation.z = rz; m.scale.set(sx, sy, sz); m.castShadow = true; return m;
  };

  const bodyWrap = new THREE.Group();
  g.add(bodyWrap);

  // legs (pivot at the hip, like Danny and Noya)
  const legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group();
    const legMat = L.skirt ? M(L.legs ?? L.skin) : bottomMat;
    leg.add(cyl(0.092, 0.082, 0.72, legMat, 0, -0.37, 0, 14));
    leg.add(box(0.17, 0.1, 0.28, shoeMat, 0, -0.79, 0.055));
    leg.add(ball(0.085, shoeMat, 0, -0.8, 0.13, 12));
    leg.position.set(s * 0.108, 0.86, 0);
    bodyWrap.add(leg); legs.push(leg);
  }

  // pelvis, optional skirt
  bodyWrap.add(box(0.34, 0.2, 0.26, bottomMat, 0, 0.9, 0));
  if (L.skirt) {
    const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.36, 0.44, 24, 1, true), M(L.bottom, { roughness: 0.92 }));
    sk.position.set(0, 0.75, 0); sk.castShadow = true; bodyWrap.add(sk);
    bodyWrap.add(torus(0.36, 0.03, M(shade(L.bottom, 0.86)), 0, 0.53, 0, Math.PI / 2));
  }

  // torso
  const belly = L.belly || 1;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19 * belly, 0.34, 8, 18), topMat);
  torso.position.set(0, 1.13, 0); torso.scale.set(1, 1, 0.84); torso.castShadow = true; bodyWrap.add(torso);
  bodyWrap.add(torus(0.19 * belly, 0.028, topDeep, 0, 0.86, 0, Math.PI / 2, 0, 1, 0.86, 1));
  bodyWrap.add(torus(0.088, 0.024, topDeep, 0, 1.475, 0.006, Math.PI / 2));
  // a simple hem/pocket detail on the front of the top
  bodyWrap.add(box(0.16, 0.07, 0.02, topDeep, 0, 1.05, 0.16 * belly));
  bodyWrap.add(cyl(0.062, 0.072, 0.18, skin, 0, 1.5, 0, 14));

  // arms: sleeve -> bare forearm -> hand (arms[0] = their right, [1] = their left)
  const armMat = L.sleeveless ? skin : topMat;
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    const cap = ball(0.086, armMat, 0, -0.03, 0, 12); cap.scale.set(1, 0.95, 1); arm.add(cap);
    arm.add(cyl(0.08, 0.074, 0.18, armMat, 0, -0.11, 0, 14));
    if (!L.sleeveless) arm.add(torus(0.077, 0.015, topDeep, 0, -0.2, 0, Math.PI / 2));
    const fore = new THREE.Group();
    fore.position.set(0, -0.2, 0);
    fore.add(cyl(0.06, 0.05, 0.27, skin, 0, -0.135, 0, 14));
    fore.add(ball(0.058, skin, 0, -0.005, 0, 10));
    const hand = ball(0.058, skin, 0, -0.295, 0, 12); hand.scale.set(0.9, 1.1, 0.82); fore.add(hand);
    const thumb = ball(0.026, skin, -s * 0.044, -0.295, 0.026, 8); thumb.scale.set(0.8, 1.25, 0.8); fore.add(thumb);
    arm.add(fore);
    arm.position.set(s * (0.25 + (belly - 1) * 0.2), 1.39, 0.01);
    arm.rotation.z = s * (0.1 + (belly - 1) * 0.3);
    bodyWrap.add(arm);
    arms.push({ arm, fore });
  }
  for (const s of [-1, 1]) { const sh = ball(0.1, armMat, s * (0.195 + (belly - 1) * 0.2), 1.39, 0, 14); sh.scale.set(0.95, 0.82, 1.1); bodyWrap.add(sh); }

  // head
  const head = new THREE.Group();
  head.position.set(0, 1.63, 0.02);
  bodyWrap.add(head);
  const skull = ball(0.245, skin, 0, 0.005, -0.01, 24); skull.scale.set(0.96, 1.06, 0.98); head.add(skull);
  for (const s of [-1, 1]) { const ear = ball(0.05, skin, s * 0.228, -0.02, 0, 10); ear.scale.set(0.55, 1.15, 0.8); head.add(ear); }
  // eyes: whites, iris, pupil, glint
  const eyeMat = M(L.eye ?? 0x4a382f, { roughness: 0.35 });
  for (const s of [-1, 1]) {
    const white = ball(0.05, M(0xfffaf7, { roughness: 0.5 }), s * 0.088, 0.0, 0.192, 12); white.scale.set(0.94, 1.12, 0.5); head.add(white);
    const iris = ball(0.03, eyeMat, s * 0.088, 0.0, 0.218, 10); iris.scale.set(0.94, 1.08, 0.5); head.add(iris);
    const glint = ball(0.011, std(0xffffff, { roughness: 0.2, emissive: 0xffffff, ei: 0.45 }), s * 0.088 - 0.012, 0.018, 0.234, 6); head.add(glint);
    // brow (grumpy ones tilt down towards the nose)
    const brow = box(0.085, 0.022, 0.02, hairMat, s * 0.088, 0.096, 0.214); brow.rotation.z = L.brow === 'grump' ? s * 0.42 : s * -0.08; head.add(brow);
    // cheek blush
    const cheek = ball(0.04, M(0xf08a9a, { transparent: true, opacity: 0.4, roughness: 0.9 }), s * 0.15, -0.075, 0.176, 10); cheek.scale.set(1, 0.62, 0.3); head.add(cheek);
  }
  const nose = ball(0.02, M(shade(L.skin ?? 0xf1c9a8, 0.88)), 0, -0.04, 0.236, 8); nose.scale.set(1, 0.9, 0.8); head.add(nose);
  const mouth = box(0.075, 0.016, 0.02, M(0x9a5260, { roughness: 0.6 }), 0, L.brow === 'grump' ? -0.1 : -0.105, 0.224);
  mouth.rotation.z = L.brow === 'grump' ? 0.16 : 0; head.add(mouth);
  if (L.brow === 'grump') {
    // moustache-ish frown lines and a bristly grey stubble shadow
    const st1 = box(0.06, 0.014, 0.02, hairMat, -0.06, -0.072, 0.222); st1.rotation.z = -0.5; head.add(st1);
    const st2 = box(0.06, 0.014, 0.02, hairMat, 0.06, -0.072, 0.222); st2.rotation.z = 0.5; head.add(st2);
  }
  // glasses
  if (L.glasses) {
    const frame = M(0xece5ee, { roughness: 0.3, metalness: 0.3 });
    for (const s of [-1, 1]) head.add(torus(0.062, 0.008, frame, s * 0.09, 0.0, 0.232, 0, s * 0.16));
    head.add(box(0.05, 0.011, 0.011, frame, 0, 0.008, 0.238));
  }
  // hair
  if (L.style !== 'bald') {
    const capMat = L.style === 'cap' ? M(L.cap ?? 0x5c6152, { roughness: 0.8 }) : hairMat;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.262, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.54), capMat);
    cap.position.set(0, 0.04, -0.02); cap.rotation.x = -0.28; cap.castShadow = true; head.add(cap);
    if (L.style === 'cap') {
      const brim = box(0.3, 0.03, 0.22, capMat, 0, 0.115, 0.21); brim.rotation.x = 0.12; head.add(brim);
      for (const s of [-1, 1]) { const tuft = ball(0.07, hairMat, s * 0.208, -0.01, -0.02, 10); tuft.scale.set(0.55, 0.9, 0.9); head.add(tuft); }
    } else if (L.style === 'bun') {
      head.add(ball(0.105, hairMat, 0, 0.265, -0.16, 14));
      const fringe = ball(0.13, hairMat, 0.05, 0.155, 0.15, 14); fringe.scale.set(1.3, 0.42, 0.6); head.add(fringe);
    } else if (L.style === 'long') {
      const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.34, 6, 14), hairMat);
      back.position.set(0, -0.17, -0.115); back.scale.set(1.1, 1, 0.58); back.castShadow = true; head.add(back);
      for (const s of [-1, 1]) { const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.26, 6, 10), hairMat); lock.position.set(s * 0.2, -0.16, 0.03); lock.castShadow = true; head.add(lock); }
      const fringe = ball(0.14, hairMat, 0, 0.15, 0.13, 14); fringe.scale.set(1.35, 0.4, 0.66); head.add(fringe);
    } else if (L.style === 'curls') {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        head.add(ball(0.085, hairMat, Math.cos(a) * 0.185, 0.14 + Math.sin(a * 2) * 0.04, Math.sin(a) * 0.16 - 0.02, 10));
      }
      head.add(ball(0.115, hairMat, 0, 0.21, 0.02, 12));
    } else {
      const fringe = ball(0.15, hairMat, -0.03, 0.145, 0.12, 14); fringe.scale.set(1.34, 0.42, 0.72); fringe.rotation.z = 0.12; head.add(fringe);
    }
  } else {
    for (const s of [-1, 1]) { const tuft = ball(0.078, hairMat, s * 0.205, 0.0, -0.03, 10); tuft.scale.set(0.5, 0.95, 0.95); head.add(tuft); }
    const wisp = ball(0.06, hairMat, 0, 0.225, 0.0, 8); wisp.scale.set(1.6, 0.3, 1); head.add(wisp);
  }
  if (L.beard) {
    const b = ball(0.15, hairMat, 0, -0.165, 0.06, 14); b.scale.set(1.08, 0.7, 0.82); head.add(b);
    const st = ball(0.095, hairMat, 0, -0.135, 0.15, 10); st.scale.set(1.25, 0.42, 0.5); head.add(st);
  }
  g.add(blobShadow(0.6));
  return { group: g, bodyWrap, head, arms, legs };
}

/* Animals: a colourful quadruped builder with a few special cases (crocodile, parrot, ghost cat). */
const PET_LOOKS = {
  husky:     { body: 0x8f99a8, belly: 0xf4f6fa, ear: 0x6a7280, eye: 0x5fa8e0, len: 0.6, h: 0.3, w: 0.27, leg: 0.34, tail: 'curl', ears: 'point', mask: true, fluff: 4, tongue: true },
  retriever: { body: 0xdfae5e, belly: 0xf3d59a, ear: 0xc4924a, eye: 0x3a2a1c, len: 0.58, h: 0.3, w: 0.27, leg: 0.34, tail: 'wag', ears: 'flop', cone: true },
  uglydog:   { body: 0x8f8a6a, belly: 0xa39d78, ear: 0x6b6650, eye: 0x4a3a24, len: 0.5, h: 0.26, w: 0.24, leg: 0.26, tail: 'stub', ears: 'wonky', patches: [0x6b6650, 0xb8ab8a, 0x55503c], tongue: true },
  chihuahua: { body: 0xd9b38c, belly: 0xf0d6ba, ear: 0xb98d68, eye: 0x2b2118, len: 0.32, h: 0.17, w: 0.17, leg: 0.2, tail: 'wag', ears: 'big' },
  cheetah:   { body: 0xf2c15a, belly: 0xfbe6ad, ear: 0x3a2f28, eye: 0x2b2118, len: 0.62, h: 0.3, w: 0.21, leg: 0.38, tail: 'long', ears: 'round', spots: 0x3a2f28 },
  calico:    { body: 0xfdf3e4, belly: 0xffffff, ear: 0xf2a65a, eye: 0x7fbf5a, len: 0.42, h: 0.22, w: 0.2, leg: 0.22, tail: 'up', ears: 'point', patches: [0xf2a65a, 0x4a4038, 0x4a4038], cat: true },
  ghostcat:  { body: 0xe8f0ff, belly: 0xffffff, ear: 0xcfdcff, eye: 0x6fd0ff, len: 0.42, h: 0.22, w: 0.2, leg: 0.2, tail: 'up', ears: 'point', cat: true, ghost: true },
  raccoon:   { body: 0x8f9099, belly: 0xd9dbe2, ear: 0x5f6068, eye: 0x1f1b1c, len: 0.46, h: 0.24, w: 0.22, leg: 0.22, tail: 'ringed', ears: 'round', mask: 'bandit', patches: [0x3a3a42] },
};

function buildPet(kind) {
  const g = new THREE.Group();
  const P = PET_LOOKS[kind] || PET_LOOKS.calico;
  const ghost = !!P.ghost;
  const base = ghost ? { roughness: 0.55, transparent: true, opacity: 0.82, emissive: 0x9fc0ff, ei: 0.5 } : { roughness: 0.9 };
  const M = (hex, extra = {}) => std(hex, { ...base, ...extra });
  const dark = M(0x2a2228, { roughness: 0.5 });
  const pet = { group: g, kind, hopUntil: 0 };

  /* ---------- crocodile (Tank's Snappy, in a pink harness) ---------- */
  if (kind === 'crocodile') {
    const green = M(0x6f9a45), plate = M(0xbfd690, { roughness: 0.8 }), deep = M(0x3f6428), pink = M(0xff7fb4, { roughness: 0.7 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.62, 8, 14), green);
    body.rotation.x = Math.PI / 2; body.position.set(0, 0.26, -0.05); body.scale.set(1, 1, 0.74); body.castShadow = true; g.add(body);
    for (let i = 0; i < 5; i++) { const pl = box(0.3, 0.05, 0.11, plate, 0, 0.075, -0.36 + i * 0.155); pl.castShadow = false; g.add(pl); }
    for (let i = 0; i < 6; i++) g.add(cone(0.055, 0.12, deep, 0, 0.44, -0.37 + i * 0.125, 6));
    const legs = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const leg = new THREE.Group();
      leg.add(cyl(0.075, 0.07, 0.15, green, 0, -0.075, 0, 10));
      leg.add(ball(0.085, green, 0, -0.165, 0.025, 8));
      leg.position.set(sx * 0.3, 0.27, sz * 0.3);
      g.add(leg); legs.push(leg);
    }
    const head = new THREE.Group(); head.position.set(0, 0.3, 0.56); g.add(head);
    head.add(box(0.34, 0.22, 0.36, green, 0, 0, 0));
    head.add(box(0.26, 0.11, 0.44, green, 0, -0.035, 0.34));
    head.add(box(0.2, 0.035, 0.3, plate, 0, -0.093, 0.36));          // pale lower jaw
    for (const s of [-1, 1]) {
      head.add(ball(0.086, green, s * 0.12, 0.15, 0.02, 10));
      head.add(ball(0.052, M(0xfff6d8, { roughness: 0.4 }), s * 0.12, 0.175, 0.07, 8));
      head.add(ball(0.026, dark, s * 0.12, 0.185, 0.115, 6));
      for (let i = 0; i < 4; i++) { const t = cone(0.022, 0.06, M(0xfffaf0, { roughness: 0.4 }), s * 0.112, -0.055, 0.2 + i * 0.075, 6); t.rotation.x = Math.PI; head.add(t); }
      head.add(ball(0.02, dark, s * 0.06, 0.005, 0.555, 6));
    }
    const tail = new THREE.Group(); tail.position.set(0, 0.26, -0.56); g.add(tail);
    const t1 = cyl(0.17, 0.125, 0.34, green, 0, 0, -0.15, 10); t1.rotation.x = Math.PI / 2; tail.add(t1);
    const t2 = cyl(0.12, 0.045, 0.36, green, 0, 0, -0.46, 10); t2.rotation.x = Math.PI / 2; tail.add(t2);
    for (let i = 0; i < 3; i++) tail.add(cone(0.05, 0.1, deep, 0, 0.15 - i * 0.025, -0.1 - i * 0.15, 6));
    // pink harness with a little bow on the back
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.045, 8, 22), pink);
    band.position.set(0, 0.26, 0.22); band.scale.set(1, 0.8, 1); band.rotation.x = 0.05; g.add(band);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.035, 8, 22), pink);
    strap.position.set(0, 0.26, 0.22); strap.rotation.y = Math.PI / 2; strap.scale.set(0.8, 1, 1); g.add(strap);
    for (const s of [-1, 1]) { const loop = ball(0.09, pink, s * 0.09, 0.47, 0.22, 10); loop.scale.set(1, 0.65, 0.45); loop.rotation.z = s * 0.5; g.add(loop); }
    g.add(ball(0.05, pink, 0, 0.475, 0.22, 8));
    pet.head = head; pet.tail = tail; pet.legs = legs;
    pet.tick = (now, t) => {
      const hop = Math.max(0, pet.hopUntil - now);
      g.position.y = hop > 0 ? Math.abs(Math.sin((now / 1000) * 20)) * 0.06 * Math.min(1, hop / 250) : 0;
      tail.rotation.y = Math.sin(t * 2.2) * (hop > 0 ? 0.4 : 0.16);
      head.rotation.y = Math.sin(t * 0.8) * 0.14;
      head.rotation.x = Math.sin(t * 1.4) * 0.04;
    };
    return pet;
  }

  /* ---------- parrot (Priya's Mango) on a little T-stand ---------- */
  if (kind === 'parrot') {
    const red = M(0xe6483a), yellow = M(0xffd34d), blue = M(0x3f8fe0), green = M(0x49b56a);
    const standMat = M(0x8a6a4a, { roughness: 0.8 });
    g.add(cyl(0.22, 0.26, 0.06, standMat, 0, 0.03, 0, 16));
    g.add(cyl(0.035, 0.035, 0.86, standMat, 0, 0.46, 0, 10));
    g.add(cyl(0.035, 0.035, 0.46, standMat, 0, 0.88, 0, 10).rotateZ(Math.PI / 2));
    const bird = new THREE.Group(); bird.position.set(0, 0.92, 0); g.add(bird);
    const body = ball(0.15, red, 0, 0.14, 0, 16); body.scale.set(0.9, 1.25, 0.95); bird.add(body);
    const chest = ball(0.11, yellow, 0, 0.11, 0.07, 14); chest.scale.set(0.85, 1.15, 0.7); bird.add(chest);
    const head = new THREE.Group(); head.position.set(0, 0.35, 0.03); bird.add(head);
    head.add(ball(0.135, red, 0, 0, 0, 16));
    const beak = cone(0.055, 0.13, M(0x3a3630, { roughness: 0.5 }), 0, -0.03, 0.15, 8); beak.rotation.x = Math.PI / 2 + 0.5; head.add(beak);
    for (const s of [-1, 1]) { head.add(ball(0.036, M(0xfffaf0, { roughness: 0.4 }), s * 0.07, 0.035, 0.1, 8)); head.add(ball(0.02, dark, s * 0.072, 0.035, 0.125, 6)); }
    for (let i = 0; i < 3; i++) { const crest = ball(0.04, yellow, 0, 0.14, -0.02 - i * 0.05, 8); crest.scale.set(0.7, 1.5, 0.7); crest.rotation.x = -0.5 - i * 0.3; head.add(crest); }
    const wings = [];
    for (const s of [-1, 1]) {
      const wing = new THREE.Group();
      const w1 = ball(0.1, blue, 0, -0.04, -0.02, 12); w1.scale.set(0.42, 1.35, 0.95); wing.add(w1);
      const w2 = ball(0.07, green, 0, -0.16, -0.06, 10); w2.scale.set(0.4, 1.6, 0.9); wing.add(w2);
      wing.position.set(s * 0.13, 0.18, 0); wing.rotation.z = s * 0.22; bird.add(wing); wings.push(wing);
    }
    for (const [dx, col, len] of [[-0.05, blue, 0.42], [0, red, 0.5], [0.05, green, 0.42]]) {
      const f = box(0.045, 0.022, len, M(col), dx, -0.16, -0.26); f.rotation.x = 0.55; bird.add(f);
    }
    pet.head = head; pet.tail = { rotation: { x: 0, y: 0, z: 0 } }; pet.legs = []; pet.bird = bird; pet.wings = wings;
    pet.tick = (now, t) => {
      const hop = Math.max(0, pet.hopUntil - now);
      bird.position.y = 0.92 + Math.sin(t * 2.2) * 0.012 + (hop > 0 ? Math.abs(Math.sin((now / 1000) * 18)) * 0.05 * Math.min(1, hop / 250) : 0);
      const flap = hop > 0 ? Math.abs(Math.sin((now / 1000) * 26)) * 0.9 : Math.sin(t * 1.3) * 0.05;
      wings[0].rotation.z = -0.22 - flap; wings[1].rotation.z = 0.22 + flap;
      head.rotation.y = Math.sin(t * 1.9) * 0.42;
      head.rotation.x = Math.sin(t * 3.1) * 0.12;
    };
    return pet;
  }

  /* ---------- Zippy (Noya's cheetah): a round, floofy cheetah cub with a daisy chain ----------
     Big glittery eyes, a cloud of cream chest fluff, fluffy cheeks and tail tip, bean toes,
     a pink walking harness and a daisy chain round her neck. She trots, bounces and wags. */
  if (kind === 'cheetah') {
    const furM = M(0xf6c368, { roughness: 0.94 }), lightM = M(0xffecc6, { roughness: 0.95 }), deepM = M(0xb97a3c, { roughness: 0.92 });
    const spotM = M(0x6b4526, { roughness: 0.9 }), pinkM = M(0xff8fb8, { roughness: 0.6 }), whiteM = M(0xfffaf0, { roughness: 0.45 });
    const rimM = M(0x3a271c, { roughness: 0.5 });
    const irisM = M(0xa86a2a, { roughness: 0.25, emissive: 0x6a3c10, ei: 0.45 }), pupilM = M(0x1a120c, { roughness: 0.2 });
    const noseM = M(0xe8778f, { roughness: 0.35 }), blushM = M(0xff9fb8, { roughness: 0.8, transparent: true, opacity: 0.55 });
    const harnessM = M(0xff7fb0, { roughness: 0.6 }), brassM = M(0xf0c25a, { metalness: 0.5, roughness: 0.3 });
    const stemM = M(0x9cc76a, { roughness: 0.85 }), petalM = M(0xfffdf6, { roughness: 0.7 }), centreM = M(0xffcf47, { roughness: 0.6 });

    // chubby, fluffy body: a round tummy, a cream bib and a ruff of fluff round the neck
    const belly = ball(0.3, furM, 0, 0.5, -0.02, 22); belly.scale.set(0.96, 0.9, 1.3); belly.castShadow = true; g.add(belly);
    const bib = ball(0.225, lightM, 0, 0.47, 0.235, 16); bib.scale.set(0.95, 1.0, 0.72); g.add(bib);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.35;
      const front = Math.max(0, Math.cos(a));
      const fl = ball(0.085 + front * 0.03, lightM, Math.sin(a) * 0.215, 0.655 + Math.sin(a * 2) * 0.012, 0.11 + Math.cos(a) * 0.2, 10);
      fl.scale.set(1, 0.95, 1); g.add(fl);
    }
    // cheetah spots scattered over her back and flanks
    const spotSeeds = [[-0.2, 0.65, -0.28], [0.02, 0.72, -0.3], [0.2, 0.65, -0.26], [-0.26, 0.55, -0.14], [0.27, 0.56, -0.12],
      [-0.11, 0.75, -0.1], [0.12, 0.74, -0.06], [-0.29, 0.52, 0.04], [0.29, 0.5, 0.06], [-0.02, 0.74, 0.1],
      [-0.26, 0.58, 0.18], [0.25, 0.6, 0.2], [-0.1, 0.73, 0.22], [0.13, 0.71, 0.24], [-0.31, 0.48, -0.3], [0.31, 0.49, -0.32]];
    for (const [sx, sy, sz] of spotSeeds) {
      const sp = ball(0.036, spotM, sx, sy, sz, 8); sp.scale.set(0.55, 0.9, 1.15); sp.castShadow = false; g.add(sp);
    }
    // four chubby legs with big round paws and pink toe beans
    const legs = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(sx * 0.185, 0.3, sz * 0.19 - 0.01);
      const thigh = ball(0.12, furM, 0, -0.03, 0, 12); thigh.scale.set(0.92, 1.15, 1.0); leg.add(thigh);
      leg.add(cyl(0.085, 0.095, 0.16, furM, 0, -0.13, 0, 12));
      const paw = ball(0.105, lightM, 0, -0.215, 0.035, 14); paw.scale.set(1.02, 0.82, 1.16); paw.castShadow = true; leg.add(paw);
      for (const tx of [-0.045, 0, 0.045]) { const bean = ball(0.026, pinkM, tx, -0.205, 0.142, 8); bean.scale.set(0.9, 0.8, 0.5); bean.castShadow = false; leg.add(bean); }
      g.add(leg); legs.push(leg);
    }

    // head: big, round and very fluffy around the cheeks
    const head = new THREE.Group(); head.position.set(0, 0.8, 0.34); g.add(head);
    const skull = ball(0.228, furM, 0, 0, 0, 24); skull.scale.set(1.07, 0.96, 0.98); skull.castShadow = true; head.add(skull);
    for (const s of [-1, 1]) {
      const tuftA = ball(0.095, lightM, s * 0.2, -0.055, -0.005, 12); tuftA.scale.set(0.8, 0.92, 0.82); head.add(tuftA);
      const tuftB = ball(0.07, lightM, s * 0.185, -0.125, 0.03, 10); tuftB.scale.set(0.9, 0.8, 0.8); head.add(tuftB);
      const tuftC = ball(0.05, furM, s * 0.255, -0.02, -0.02, 10); tuftC.scale.set(0.8, 0.9, 0.7); head.add(tuftC);
    }
    const chin = ball(0.065, lightM, 0, -0.155, 0.06, 10); chin.scale.set(1.3, 0.7, 0.9); head.add(chin);
    // little forehead and cheek freckle-spots
    for (const [fx, fy, fz, fr] of [[0, 0.165, 0.12, 0.024], [-0.062, 0.148, 0.13, 0.02], [0.062, 0.148, 0.13, 0.02], [-0.1, 0.115, 0.145, 0.015], [0.1, 0.115, 0.145, 0.015]]) {
      const fs = ball(fr, spotM, fx, fy, fz, 8); fs.scale.set(0.9, 0.8, 0.45); fs.castShadow = false; head.add(fs);
    }
    // dreamy eyes: dark rim, amber iris, big pupil and two sparkles each
    for (const s of [-1, 1]) {
      const ex = s * 0.097, ey = 0.035;
      const rim = ball(0.073, rimM, ex, ey, 0.158, 14); rim.scale.set(0.96, 1.1, 0.5); head.add(rim);
      const iris = ball(0.063, irisM, ex, ey, 0.178, 14); iris.scale.set(0.88, 1.03, 0.5); head.add(iris);
      const pup = ball(0.04, pupilM, ex, ey, 0.194, 12); pup.scale.set(0.82, 1.12, 0.45); head.add(pup);
      head.add(ball(0.022, whiteM, ex - 0.024, ey + 0.032, 0.216, 8));
      head.add(ball(0.011, whiteM, ex + 0.022, ey - 0.026, 0.214, 8));
      // soft blush on the cheeks
      const blush = ball(0.036, blushM, s * 0.165, -0.058, 0.155, 10); blush.scale.set(1.25, 0.62, 0.32); blush.castShadow = false; head.add(blush);
    }
    // cream muzzle, button nose and a tiny "w" smile
    const muzzle = ball(0.115, lightM, 0, -0.066, 0.162, 16); muzzle.scale.set(1.22, 0.84, 0.86); head.add(muzzle);
    const nose = ball(0.043, noseM, 0, -0.028, 0.255, 12); nose.scale.set(1.15, 0.82, 0.8); head.add(nose);
    head.add(ball(0.013, whiteM, -0.013, -0.016, 0.288, 6));
    const mouthM = M(0x5c3a2a, { roughness: 0.6 });
    for (const s of [-1, 1]) {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 5, 10, Math.PI), mouthM);
      arc.position.set(s * 0.028, -0.076, 0.247); arc.rotation.z = Math.PI; arc.rotation.y = s * 0.12; head.add(arc);
    }
    // round fluffy ears with pink insides, cream tufts and dark backs
    const ears = [];
    for (const s of [-1, 1]) {
      const ear = new THREE.Group(); ear.position.set(s * 0.158, 0.172, -0.025); ear.rotation.z = -s * 0.4; head.add(ear);
      const outer = ball(0.098, furM, 0, 0.045, 0, 12); outer.scale.set(1.0, 1.05, 0.55); outer.castShadow = true; ear.add(outer);
      const back = ball(0.07, deepM, 0, 0.085, -0.03, 10); back.scale.set(1.0, 0.9, 0.45); ear.add(back);
      const inner = ball(0.06, M(0xffcfc0, { roughness: 0.8 }), 0, 0.042, 0.03, 10); inner.scale.set(1.0, 1.0, 0.4); ear.add(inner);
      for (const [tx, ty] of [[-0.022, 0.115], [0.022, 0.118], [0, 0.135]]) { const tf = cone(0.024, 0.07, lightM, tx, ty, 0.005, 6); tf.rotation.z = -tx * 8; ear.add(tf); }
      ears.push(ear);
    }

    // pink walking harness with a brass ring and a little heart charm
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.036, 8, 28), harnessM);
    band.position.set(0, 0.525, 0.12); band.rotation.x = Math.PI / 2 - 0.08; band.scale.set(0.98, 1.13, 1); g.add(band);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.03, 8, 28), harnessM);
    strap.position.set(0, 0.52, 0.11); strap.rotation.y = Math.PI / 2; strap.scale.set(1.08, 0.95, 1); g.add(strap);
    g.add(ball(0.045, brassM, 0, 0.5, 0.405, 10));
    g.add(ball(0.03, brassM, 0, 0.445, 0.44, 8));
    // daisy chain collar: a straw-green band with a ring of little white daisies
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.243, 0.022, 8, 26), stemM);
    collar.position.set(0, 0.662, 0.1); collar.rotation.x = Math.PI / 2 - 0.16; collar.scale.set(1, 1.02, 1); g.add(collar);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.2;
      const daisy = new THREE.Group();
      daisy.position.set(Math.sin(a) * 0.245, 0.665, 0.1 + Math.cos(a) * 0.245);
      daisy.rotation.y = a; daisy.rotation.x = -0.16;
      for (let k = 0; k < 5; k++) {
        const pa = (k / 5) * Math.PI * 2;
        const petal = ball(0.034, petalM, Math.cos(pa) * 0.042, Math.sin(pa) * 0.042, 0.012, 8); petal.scale.set(1, 1, 0.36); petal.castShadow = false; daisy.add(petal);
      }
      const centre = ball(0.03, centreM, 0, 0, 0.026, 8); centre.scale.set(1, 1, 0.5); centre.castShadow = false; daisy.add(centre);
      g.add(daisy);
    }

    // big fluffy tail with toffee rings and a cloud-white tip
    const tail = new THREE.Group(); tail.position.set(0, 0.6, -0.37); g.add(tail);
    const tSegs = [];
    for (let i = 0; i < 7; i++) {
      const r = 0.1 - i * 0.006;
      const ringed = i === 1 || i === 3 || i === 5;
      const seg = ball(r, i >= 6 ? lightM : ringed ? deepM : furM, 0, 0.03 + i * 0.052 + i * i * 0.004, -0.03 - i * 0.082, 12);
      seg.scale.set(1, 1, 1.12); seg.castShadow = i < 3; tail.add(seg); tSegs.push(seg);
    }
    const tipA = ball(0.088, lightM, 0, 0.42, -0.575, 12); tail.add(tipA);
    const tipB = ball(0.065, lightM, 0, 0.475, -0.61, 10); tail.add(tipB);
    tail.rotation.x = -0.22;

    g.add(blobShadow(0.72));
    pet.head = head; pet.tail = tail; pet.legs = legs; pet.ears = ears; pet.tailSegs = tSegs;
    pet.tick = (now, t, moving) => {
      const hop = Math.max(0, pet.hopUntil - now);
      const excited = hop > 0;
      g.position.y = (excited ? Math.abs(Math.sin((now / 1000) * 19)) * 0.085 * Math.min(1, hop / 250) : 0) + Math.sin(t * 2.6) * 0.008;
      tail.rotation.y = Math.sin(t * (excited ? 14 : 6.8)) * (excited ? 0.6 : 0.42);
      tail.rotation.x = -0.22 + Math.sin(t * 3.2) * 0.07;
      head.rotation.z = Math.sin(t * 1.9) * 0.055 - 0.05;
      head.rotation.y = Math.sin(t * 0.9) * 0.13;
      head.rotation.x = Math.sin(t * 2.3) * 0.035 + (moving ? 0.05 : 0) - (excited ? 0.06 : 0);
      ears.forEach((e, i) => { const s = i ? 1 : -1; e.rotation.z = -s * (0.4 + Math.sin(t * 5.4 + i * 1.4) * 0.06 + (excited ? Math.sin(t * 17 + i) * 0.1 : 0)); });
      legs.forEach((leg, i) => { const sw = (moving || excited) ? Math.sin(t * 12.5 + i * Math.PI * 0.5) * 0.5 : 0; leg.rotation.x += (sw - leg.rotation.x) * 0.25; });
    };
    return pet;
  }

  /* ---------- four-legged friends ---------- */
  const bodyMat = M(P.body), bellyMat = M(P.belly), earMat = M(P.ear), eyeMat = M(P.eye ?? 0x2b2118, { roughness: 0.35 });
  const legH = P.leg, bodyY = legH + P.h * 0.5;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(P.w * 0.5, Math.max(0.05, P.len - P.w * 0.6), 8, 16), bodyMat);
  torso.rotation.x = Math.PI / 2; torso.position.set(0, bodyY, -0.02); torso.scale.set(1, 1, (P.h / P.w) * 0.98); torso.castShadow = true; g.add(torso);
  const tummy = ball(P.w * 0.44, bellyMat, 0, bodyY - P.h * 0.16, 0.0, 12); tummy.scale.set(1, 0.72, (P.len / P.w) * 1.45); g.add(tummy);

  const legs = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const leg = new THREE.Group();
    leg.add(cyl(P.w * 0.17, P.w * 0.14, legH + 0.1, bodyMat, 0, -legH * 0.5, 0, 10));
    leg.add(ball(P.w * 0.2, P.cat ? bodyMat : bellyMat, 0, -legH - 0.015, 0.025, 10));
    leg.position.set(sx * P.w * 0.33, legH + P.h * 0.24, sz * P.len * 0.3);
    g.add(leg); legs.push(leg);
  }

  // coat markings: patches (calico, ugly dog, raccoon head band) or cheetah spots
  if (P.patches) {
    const cols = P.patches.map((c) => M(c));
    const blobs = [[-0.06, 0.1, 0.08, 0.1], [0.09, 0.02, -0.1, 0.09], [-0.08, -0.05, -0.16, 0.08], [0.1, 0.11, 0.14, 0.07]];
    blobs.forEach(([x, dy, z, r], i) => {
      const patch = ball(r, cols[i % cols.length], x * (P.w / 0.24), bodyY + dy * (P.h / 0.26), z, 10);
      patch.scale.set(0.55, 0.72, 1.15); patch.castShadow = false; g.add(patch);
    });
  }
  if (P.spots) {
    const spotMat = M(P.spots);
    for (let i = 0; i < 14; i++) {
      const z = -P.len * 0.36 + (i % 7) * P.len * 0.12;
      const s = i < 7 ? 1 : -1;
      const dot = ball(0.026, spotMat, s * P.w * 0.4, bodyY + (i % 3 - 1) * P.h * 0.2, z, 6);
      dot.scale.set(0.42, 1, 1); dot.castShadow = false; g.add(dot);
    }
  }

  // head
  const head = new THREE.Group();
  head.position.set(0, bodyY + P.h * 0.46, P.len * 0.5 + 0.015);
  g.add(head);
  const skull = ball(P.w * 0.54, bodyMat, 0, 0.02, 0, 16); skull.scale.set(1, 0.95, 1.06); head.add(skull);
  if (P.mask === 'bandit') {
    const mask = ball(P.w * 0.5, M(0x3a3a42), 0, 0.05, 0.05, 12); mask.scale.set(1.02, 0.5, 0.62); head.add(mask);
    const blaze = ball(P.w * 0.2, bellyMat, 0, 0.13, 0.1, 8); blaze.scale.set(0.8, 0.7, 0.6); head.add(blaze);
  } else if (P.mask) {
    const mk = ball(P.w * 0.5, bellyMat, 0, 0.025, 0.045, 12); mk.scale.set(0.94, 0.86, 0.62); head.add(mk);
  }
  const snout = ball(P.w * 0.3, P.cat ? bodyMat : bellyMat, 0, -0.035, P.w * 0.5, 12); snout.scale.set(1, 0.8, 1.12); head.add(snout);
  head.add(ball(P.w * 0.085, P.cat ? M(0xf08a9a, { roughness: 0.6 }) : dark, 0, -0.005, P.w * 0.8, 8));
  for (const s of [-1, 1]) {
    head.add(ball(P.w * 0.075, eyeMat, s * P.w * 0.25, 0.075, P.w * 0.44, 8));
    head.add(ball(P.w * 0.027, std(0xffffff, { roughness: 0.2, emissive: 0xffffff, ei: ghost ? 0.9 : 0.4 }), s * P.w * 0.25 - 0.013, 0.092, P.w * 0.49, 6));
    if (P.ears === 'point') { const ear = cone(P.w * 0.19, P.w * 0.4, earMat, s * P.w * 0.32, 0.25, -0.02, 8); ear.rotation.z = s * -0.16; head.add(ear); }
    else if (P.ears === 'big') { const ear = ball(P.w * 0.26, earMat, s * P.w * 0.44, 0.17, -0.02, 10); ear.scale.set(0.6, 1.3, 0.4); ear.rotation.z = s * -0.32; head.add(ear); }
    else if (P.ears === 'round') { head.add(ball(P.w * 0.19, earMat, s * P.w * 0.36, 0.19, -0.03, 10)); }
    else if (P.ears === 'flop') { const ear = ball(P.w * 0.2, earMat, s * P.w * 0.48, 0.07, -0.01, 10); ear.scale.set(0.55, 1.25, 0.75); ear.rotation.z = s * 0.3; head.add(ear); }
    else if (P.ears === 'wonky') { const ear = ball(P.w * 0.2, earMat, s * P.w * 0.38, s > 0 ? 0.21 : 0.12, -0.02, 9); ear.scale.set(0.5, s > 0 ? 1.3 : 0.8, 0.5); ear.rotation.z = s > 0 ? -0.95 : 0.15; head.add(ear); }
  }
  // whiskers for the cats
  if (P.cat) for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { const w = cyl(0.006, 0.006, P.w * 0.9, bellyMat, s * P.w * 0.55, -0.03 + k * 0.035, P.w * 0.56, 4); w.rotation.z = Math.PI / 2 + s * k * 0.25; w.rotation.y = s * 0.3; head.add(w); }
  if (P.tongue) { const tongue = box(P.w * 0.18, 0.02, P.w * 0.3, M(0xf07a95, { roughness: 0.6 }), 0, -P.w * 0.18, P.w * 0.72); tongue.rotation.x = 0.4; head.add(tongue); }
  if (P.cone) {
    // Kevin the traffic cone, worn as a hat
    const orange = M(0xf06a2a, { roughness: 0.6 }), white = M(0xfffaf2, { roughness: 0.6 });
    head.add(cyl(0.115, 0.125, 0.045, orange, 0, 0.25, -0.01, 14));
    head.add(cone(0.095, 0.22, orange, 0, 0.38, -0.01, 14));
    head.add(cyl(0.062, 0.074, 0.05, white, 0, 0.36, -0.01, 14));
  }

  // tail
  const tail = new THREE.Group();
  tail.position.set(0, bodyY + P.h * 0.2, -P.len * 0.5 + 0.02);
  g.add(tail);
  if (P.tail === 'curl') {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.048, 8, 16, Math.PI * 1.5), bodyMat);
    t.position.set(0, 0.1, -0.05); t.rotation.set(0.25, 0.35, 0.2); t.castShadow = true; tail.add(t);
  } else if (P.tail === 'long') {
    const t = cyl(0.05, 0.032, P.len * 0.8, bodyMat, 0, -0.03, -P.len * 0.34, 10); t.rotation.x = -1.85; tail.add(t);
    for (let i = 0; i < 4; i++) tail.add(ball(0.034, dark, 0, 0.02 - i * 0.035, -P.len * 0.14 - i * P.len * 0.16, 6));
  } else if (P.tail === 'ringed') {
    for (let i = 0; i < 5; i++) { const seg = ball(0.075 - i * 0.006, i % 2 ? M(0x3a3a42) : bodyMat, 0, 0.02 - i * 0.01, -P.len * 0.12 - i * 0.085, 10); seg.scale.set(0.9, 0.9, 1.3); tail.add(seg); }
  } else if (P.tail === 'up') {
    const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, P.len * 0.6, 6, 10), bodyMat);
    t.position.set(0, 0.12, -0.07); t.rotation.x = 0.45; t.castShadow = true; tail.add(t);
  } else if (P.tail === 'stub') {
    const t = ball(0.07, bodyMat, 0, 0.05, -0.04, 10); t.scale.set(0.85, 1, 1.2); tail.add(t);
  } else {
    const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, P.len * 0.55, 6, 10), bodyMat);
    t.position.set(0, 0.02, -P.len * 0.24); t.rotation.x = 1.0; t.castShadow = true; tail.add(t);
  }
  // fluffy chest ruff for the husky
  if (P.fluff) for (let i = 0; i < P.fluff; i++) { const a = (i / P.fluff) * Math.PI - Math.PI / 2; const f = ball(0.075, bellyMat, Math.sin(a) * P.w * 0.36, bodyY + P.h * 0.34 - Math.cos(a) * 0.05, P.len * 0.32 + Math.cos(a) * 0.04, 10); f.scale.set(1, 1, 0.85); g.add(f); }

  g.add(blobShadow(0.5 + P.len * 0.25));
  pet.head = head; pet.tail = tail; pet.legs = legs;
  pet.tick = (now, t, moving) => {
    const hop = Math.max(0, pet.hopUntil - now);
    g.position.y = (ghost ? 0.14 + Math.sin(t * 1.8) * 0.04 : 0) + (hop > 0 ? Math.abs(Math.sin((now / 1000) * 22)) * 0.08 * Math.min(1, hop / 250) : 0);
    const wag = kind === 'chihuahua' ? 13 : kind === 'uglydog' ? 2.5 : 7;
    tail.rotation.z = Math.sin(t * wag) * (P.tail === 'stub' ? 0.22 : 0.42);
    tail.rotation.x = Math.sin(t * 4.3) * 0.1;
    head.rotation.y = Math.sin(t * 0.9) * 0.15;
    head.rotation.x = Math.sin(t * 1.7) * 0.05 - 0.04;
    legs.forEach((leg, i) => { const sw = moving ? Math.sin(t * 11 + i * Math.PI * 0.5) * 0.5 : 0; leg.rotation.x += (sw - leg.rotation.x) * 0.25; });
  };
  return pet;
}

/* Mochi's mood: looks at his current needs and picks the most urgent one below its comfort line.
   Each need maps to a face/tail/bubble expression: hungry → fish bowl, thirsty → water drop,
   sleepy → Zz, scruffy → sparkles, bored → yarn ball; otherwise he is content. */
const CAT_MOOD_LINES = [['hungry', 'hunger', 32], ['thirsty', 'water', 32], ['sleepy', 'energy', 28], ['scruffy', 'clean', 38], ['bored', 'joy', 32]];
function catMoodFromNeeds(needs) {
  if (!needs) return { mood: 'content', level: 0, need: null, value: null };
  let best = null, worst = 0;
  for (const [mood, key, line] of CAT_MOOD_LINES) {
    const v = Number(needs[key]);
    if (!Number.isFinite(v) || v >= line) continue;
    const u = 1 - v / line;            // 0 at the comfort line, 1 at zero
    if (u > worst) { worst = u; best = { mood, level: Math.round(u * 1000) / 1000, need: key, value: v }; }
  }
  return best || { mood: 'content', level: 0, need: null, value: null };
}

function buildCat(look = {}) {
  const g = new THREE.Group();
  const furId = catLookValue('fur', look.fur);
  const eyeId = catLookValue('eyes', look.eyes);
  const noseId = catLookValue('nose', look.nose);
  const pal = CAT_FUR[furId];
  const eyePal = CAT_EYES[eyeId];
  const nosePal = CAT_NOSE[noseId];
  const coatMat = std(0xffffff, { map: ashCoatTexture(furId, pal.coat), roughness: 0.95 });
  const fur = std(pal.body, { roughness: 0.95 });
  const furWarm = std(pal.head, { roughness: 0.95 });
  const furMid = std(pal.paw, { roughness: 0.95 });
  const furDark = std(pal.dark, { roughness: 0.95 });
  const earBack = std(pal.earBack, { roughness: 0.95 });
  const earInner = std(pal.earIn, { roughness: 0.9 });
  const tawny = std(pal.chest, { roughness: 0.95 });
  const muzzleMat = std(pal.muzzle, { roughness: 0.95 });
  const whiteChin = std(pal.chin, { roughness: 0.95 });
  const noseMat = std(nosePal.hex, { roughness: 0.75 });
  const eyeRim = std(0x261710, { roughness: 0.6 });
  const sclera = std(eyePal.sclera, { roughness: 0.35 });
  const iris = std(eyePal.iris, { roughness: 0.25, emissive: new THREE.Color(eyePal.iris).multiplyScalar(0.32), ei: 0.35 });
  const pupil = std(0x0d0a08, { roughness: 0.25 });
  // the whisker-pad freckles follow the fur's dark tone so they never look painted on
  const freckleMat = std(pal.dark, { roughness: 0.9, transparent: true, opacity: 0.55 });

  const bodyWrap = new THREE.Group();
  g.add(bodyWrap);

  // body: sphere re-oriented so the coat texture runs nose-to-tail down the spine
  const body = ball(0.5, coatMat, 0, 0.58, 0, 28);
  body.geometry.rotateX(Math.PI / 2);
  body.scale.set(0.92, 0.9, 1.24);
  bodyWrap.add(body);

  // tawny chest ruff (not white)
  const chest = ball(0.3, tawny, 0, 0.5, 0.42, 20);
  chest.scale.set(0.84, 1.04, 0.66);
  bodyWrap.add(chest);
  const throat = ball(0.2, tawny, 0, 0.74, 0.36, 16);
  throat.scale.set(0.8, 1.0, 0.7);
  bodyWrap.add(throat);

  // dark dorsal stripe accent along the top of the back (reads clearly from above)
  for (let i = 0; i < 5; i++) {
    const s = box(0.055, 0.032, 0.2, furDark, 0, 1.045 - i * 0.035 - Math.abs(i - 2) * 0.012, -0.36 + i * 0.2);
    s.rotation.x = 0.14 - i * 0.1;
    bodyWrap.add(s);
  }

  // legs: slender, dark-barred, darker paws
  const legs = [];
  for (const [x, z, front] of [[-0.23, 0.34, true], [0.23, 0.34, true], [-0.25, -0.32, false], [0.25, -0.32, false]]) {
    const leg = new THREE.Group();
    const upper = cyl(0.085, 0.075, 0.42, fur, 0, -0.2, 0, 10);
    leg.add(upper);
    for (const [y, w] of [[-0.12, 0.09], [-0.26, 0.085], [-0.36, 0.08]]) {
      leg.add(cyl(w + 0.008, w + 0.006, 0.05, furDark, 0, y, 0, 10));
    }
    const paw = ball(0.092, furMid, 0, -0.43, 0.035, 10);
    paw.scale.set(1.02, 0.82, 1.2);
    leg.add(paw);
    leg.position.set(x, 0.46, z);
    bodyWrap.add(leg);
    legs.push(leg);
  }

  // head
  const head = new THREE.Group();
  head.position.set(0, 1.0, 0.2);
  bodyWrap.add(head);
  const skull = ball(0.37, furWarm, 0, 0, 0, 24);
  skull.scale.set(1.1, 0.96, 0.98);
  head.add(skull);
  // fuller cheeks (cinnamon, ticked look)
  for (const s of [-1, 1]) {
    const cheek = ball(0.17, fur, s * 0.23, -0.11, 0.1, 16);
    cheek.scale.set(0.95, 0.82, 0.92);
    head.add(cheek);
  }
  // tall pointed ears: dark tawny backs, pink insides, dark edges. Each ear is a group pivoted at its
  // base so it can swivel towards sounds and flatten when Mochi is annoyed or sleepy.
  const ears = [];
  for (const s of [-1, 1]) {
    const eg = new THREE.Group();
    eg.position.set(s * 0.25, 0.2, 0);
    const ear = cone(0.16, 0.46, earBack, 0, 0.23, -0.04, 4);
    ear.rotation.z = s * -0.2;
    ear.rotation.y = Math.PI / 4;
    eg.add(ear);
    const inner = cone(0.092, 0.3, earInner, 0, 0.21, 0.03, 4);
    inner.rotation.z = s * -0.2; inner.rotation.y = Math.PI / 4;
    eg.add(inner);
    // dark leading edge of the ear
    const edge = box(0.03, 0.36, 0.035, furDark, s * 0.02, 0.22, 0.06);
    edge.rotation.z = s * -0.2;
    eg.add(edge);
    head.add(eg);
    ears.push(eg);
  }

  // forehead: the dark "M" plus stripes running up between the ears
  for (const [x, y, z, rx, rz, h] of [
    [0, 0.25, 0.3, -0.5, 0, 0.17], [-0.105, 0.25, 0.285, -0.5, 0.15, 0.17], [0.105, 0.25, 0.285, -0.5, -0.15, 0.17],
    [-0.16, 0.31, 0.21, -0.85, 0.34, 0.14], [0.16, 0.31, 0.21, -0.85, -0.34, 0.14],
    [-0.075, 0.37, 0.09, -1.15, 0.08, 0.2], [0.075, 0.37, 0.09, -1.15, -0.08, 0.2], [0, 0.38, 0.07, -1.2, 0, 0.22],
  ]) {
    const m = box(0.042, h, 0.05, furDark, x, y, z);
    m.rotation.x = rx; m.rotation.z = rz;
    head.add(m);
  }
  // cheek stripes + tear lines
  for (const s of [-1, 1]) {
    for (const k of [0, 1]) {
      const cs = box(0.035, 0.15, 0.04, furDark, s * (0.33 - k * 0.03), -0.03 - k * 0.1, 0.1 + k * 0.02);
      cs.rotation.z = s * (0.9 + k * 0.25);
      cs.rotation.y = s * 0.5;
      head.add(cs);
    }
    const tear = box(0.028, 0.15, 0.03, furDark, s * 0.1, -0.06, 0.345);
    tear.rotation.z = s * -0.22; tear.rotation.x = -0.15;
    head.add(tear);
  }

  // muzzle (tawny), terracotta nose, white chin only
  const muzzleL = ball(0.115, muzzleMat, -0.082, -0.1, 0.31, 14); muzzleL.scale.set(1, 0.84, 0.8); head.add(muzzleL);
  const muzzleR = ball(0.115, muzzleMat, 0.082, -0.1, 0.31, 14); muzzleR.scale.set(1, 0.84, 0.8); head.add(muzzleR);
  // lower jaw (hinged at the back) with a white chin, dark mouth and a little pink tongue,
  // so Mochi can open his mouth to chew, lap water and meow
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.165, 0.16);
  const chin = ball(0.088, whiteChin, 0, -0.03, 0.115, 12); chin.scale.set(1.45, 0.66, 0.9); jaw.add(chin);
  const lip = ball(0.045, whiteChin, 0, 0.017, 0.17, 10); lip.scale.set(1.5, 0.55, 0.8); jaw.add(lip);
  const mouthIn = ball(0.06, std(0x6a2f33, { roughness: 0.8 }), 0, 0.03, 0.14, 10); mouthIn.scale.set(1.25, 0.5, 0.9); jaw.add(mouthIn);
  const tongue = ball(0.04, std(0xe98f93, { roughness: 0.55 }), 0, 0.035, 0.17, 10); tongue.scale.set(0.85, 0.32, 1.5); tongue.visible = false; jaw.add(tongue);
  head.add(jaw);
  const nose = cone(0.052, 0.06, noseMat, 0, -0.03, 0.395, 6);
  nose.rotation.x = Math.PI / 2;
  head.add(nose);
  // mouth line
  const mouthMat = std(0x5a3018, { roughness: 0.8 });
  const mouthL = box(0.012, 0.055, 0.02, mouthMat, -0.024, -0.1, 0.365); mouthL.rotation.z = -0.5; head.add(mouthL);
  const mouthR = box(0.012, 0.055, 0.02, mouthMat, 0.024, -0.1, 0.365); mouthR.rotation.z = 0.5; head.add(mouthR);
  // little eyebrows above the eyes: they tilt up at the inner ends (worried) when Mochi needs something
  const browMat = std(pal.dark, { roughness: 0.9 });
  const brows = [];
  for (const s of [-1, 1]) {
    const b = box(0.095, 0.026, 0.028, browMat, s * 0.155, 0.185, 0.325);
    b.rotation.y = s * 0.28;
    head.add(b); brows.push(b);
  }
  // whisker-pad freckles
  for (const s of [-1, 1]) for (const [dx, dy] of [[0.04, 0.02], [0.07, 0.0], [0.055, -0.03]]) {
    head.add(ball(0.011, freckleMat, s * (0.09 + dx), -0.105 + dy, 0.385, 6));
  }

  // eyes: olive-green with dark rims, vertical pupils
  const eyes = [];
  for (const s of [-1, 1]) {
    const eg = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.02, 8, 22), eyeRim);
    eg.add(rim);
    const sc = ball(0.094, sclera, 0, 0, 0.0, 16); sc.scale.set(1, 0.86, 0.3); eg.add(sc);
    const ir = ball(0.062, iris, 0, 0, 0.022, 16); ir.scale.set(1, 1.18, 0.28); eg.add(ir);
    const pu = ball(0.026, pupil, 0, 0, 0.04, 10); pu.scale.set(0.72, 1.9, 0.3); eg.add(pu);
    const gl = ball(0.017, std(0xffffff, { emissive: 0xffffff, ei: 0.6 }), -0.03, 0.034, 0.052, 8); eg.add(gl);
    eg.position.set(s * 0.155, 0.065, 0.305);
    eg.rotation.y = s * 0.28;
    eg.rotation.z = s * -0.08;
    head.add(eg);
    eyes.push(eg);
  }

  // whiskers
  const whiskerMat = new THREE.LineBasicMaterial({ color: 0xfff7e8, transparent: true, opacity: 0.85 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(s * 0.16, -0.08 - i * 0.025, 0.35),
      new THREE.Vector3(s * 0.6, -0.03 - i * 0.06, 0.25),
    ]);
    head.add(new THREE.Line(geo, whiskerMat));
  }

  // tail: dark-ringed with a dark tip
  const tail = new THREE.Group();
  tail.position.set(0, 0.66, -0.56);
  tail.rotation.x = 0.62;
  const tailSegs = [];
  let prev = tail;
  for (let i = 0; i < 8; i++) {
    const seg = new THREE.Group();
    seg.position.set(0, i === 0 ? 0 : 0.025, i === 0 ? 0 : -0.135);
    const ring = i % 2 === 1 || i >= 6;
    const b = ball(0.092 - i * 0.006, ring ? furDark : fur, 0, 0, 0, 10);
    b.scale.set(1, 0.95, 1.5);
    seg.add(b);
    prev.add(seg);
    tailSegs.push(seg);
    prev = seg;
  }
  bodyWrap.add(tail);

  // ---- dress-up outfits: bought in the market, put on Mochi from Rin's wardrobe ----
  // Each outfit is its own group inside `wear` and only the chosen one is visible.
  const wear = {};
  const outfit = (id) => { const w = new THREE.Group(); w.visible = false; wear[id] = w; return w; };

  // candy pink bandana: a blue kerchief under his chin with a knot behind the neck
  {
    const w = outfit('wear-bandana');
    const ginghamM = std(0xffffff, { map: ginghamFabric('pink', '#ff8fbd', '#ff5fa2'), roughness: 0.88 });
    const blueM = ginghamM;
    const blueD = std(PALETTE.hotPink, { roughness: 0.85 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.042, 8, 22), blueM);
    band.rotation.x = Math.PI / 2 - 0.22;
    band.position.set(0, 0.76, 0.24);
    w.add(band);
    const kerchief = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.28, 3), blueM);
    kerchief.rotation.set(Math.PI - 0.18, 0, 0);
    kerchief.scale.set(1, 1, 0.3);
    kerchief.position.set(0, 0.6, 0.52);
    w.add(kerchief);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.035, 0.02), std(PALETTE.whitewash, { roughness: 0.8 }));
    trim.position.set(0, 0.665, 0.565);
    w.add(trim);
    // a tiny gold bell tucked under the knot at the front
    w.add(ball(0.04, std(PALETTE.brass, { metalness: 0.55, roughness: 0.3 }), 0, 0.69, 0.575, 12));
    w.add(box(0.05, 0.012, 0.014, std(0x3b2a12, { roughness: 0.6 }), 0, 0.672, 0.608));
    w.add(ball(0.055, blueD, 0, 0.79, 0.02, 10));
    bodyWrap.add(w);
  }

  // Brass bow tie on a slim blue collar
  {
    const w = outfit('wear-bowtie');
    const goldM = std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.03, 8, 22), std(PALETTE.aegeanDeep, { roughness: 0.8 }));
    collar.rotation.x = Math.PI / 2 - 0.2;
    collar.position.set(0, 0.77, 0.24);
    w.add(collar);
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.17, 10), goldM);
      wing.rotation.z = s * Math.PI / 2;
      wing.scale.set(1, 1, 0.55);
      wing.position.set(s * 0.1, 0.72, 0.5);
      w.add(wing);
    }
    w.add(ball(0.045, goldM, 0, 0.72, 0.52, 10));
    bodyWrap.add(w);
  }

  // Blossom collar: blossom rosettes threaded round a soft collar
  {
    const w = outfit('wear-flower');
    const pink = std(0xc8447a, { roughness: 0.8 });
    const pinkL = std(0xe36a9a, { roughness: 0.8 });
    const cord = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.028, 8, 22), std(0x6f8a4e, { roughness: 0.9 }));
    cord.rotation.x = Math.PI / 2 - 0.22;
    cord.position.set(0, 0.76, 0.24);
    w.add(cord);
    for (let i = 0; i < 7; i++) {
      const a = -0.95 + i * 0.32;                       // from one side of the neck, round the front, to the other
      const fx = Math.sin(a) * 0.255, fz = 0.24 + Math.cos(a) * 0.25;
      const fl = ball(0.06, i % 2 ? pink : pinkL, fx, 0.815 - Math.abs(a) * 0.03, fz, 8);
      fl.scale.set(1.15, 0.75, 1.15);
      w.add(fl);
      w.add(ball(0.022, std(PALETTE.lemon, { roughness: 0.7 }), fx, 0.85 - Math.abs(a) * 0.03, fz, 6));
    }
    bodyWrap.add(w);
  }

  // Knitted jumper: a cream wrap round his middle with terracotta stripes and a rolled neck
  {
    const w = outfit('wear-sweater');
    const creamM = std(0xffffff, { map: knitFabric('cream', '#f7ecd9', '#e2c9a4'), roughness: 0.98 });
    const stripeM = std(0xffffff, { map: knitFabric('rose', '#ff9cc4', '#e86fa4'), roughness: 0.95 });
    const band = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 12, 0, Math.PI * 2, Math.PI * 0.3, Math.PI * 0.42), creamM);
    band.scale.set(0.95, 0.93, 1.27);
    band.position.set(0, 0.58, 0);
    w.add(band);
    for (const zz of [-0.3, 0.02, 0.34]) {
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.475, 0.03, 6, 24), stripeM);
      stripe.scale.set(0.97, 1.22, 1);
      stripe.position.set(0, 0.585, zz);
      w.add(stripe);
    }
    // three little pearly buttons down the back of the jumper
    for (const [by, bz] of [[0.86, -0.42], [0.72, -0.58], [0.55, -0.6]]) w.add(ball(0.036, std(0xfff8ee, { roughness: 0.35 }), 0, by, bz, 10));
    const roll = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 8, 22), creamM);
    roll.rotation.x = Math.PI / 2 - 0.3;
    roll.position.set(0, 0.86, 0.2);
    w.add(roll);
    bodyWrap.add(w);
  }

  // Sailor cap and party hat sit on the head so they tilt with it
  {
    const w = outfit('wear-sailor');
    const whiteM = std(PALETTE.whitewash, { roughness: 0.85 });
    const cap = cyl(0.2, 0.22, 0.13, whiteM, 0, 0.31, 0.02, 18);
    w.add(cap);
    const top = cyl(0.26, 0.24, 0.05, whiteM, 0, 0.39, 0.02, 18);
    w.add(top);
    const brim = cyl(0.17, 0.17, 0.045, std(PALETTE.aegean, { roughness: 0.8 }), 0, 0.27, 0.21, 16);
    brim.rotation.x = 0.22;
    w.add(brim);
    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.026, 6, 20), std(PALETTE.aegean, { roughness: 0.8 }));
    ribbon.rotation.x = Math.PI / 2;
    ribbon.position.set(0, 0.295, 0.02);
    w.add(ribbon);
    w.rotation.x = -0.12;
    head.add(w);
  }
  {
    const w = outfit('wear-party');
    const hatM = std(0xffffff, { map: polkaFabric('party', '#ff8fbd', '#fff7fb', 6), roughness: 0.85 });
    const coneHat = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.36, 18), hatM);
    coneHat.position.set(0, 0.48, 0.0);
    w.add(coneHat);
    for (const [yy, rr] of [[0.37, 0.132], [0.47, 0.085]]) {
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(rr * 0.98, rr * 1.08, 0.045, 18, 1, true), std(PALETTE.aegeanLight, { roughness: 0.8 }));
      stripe.position.set(0, yy, 0);
      w.add(stripe);
    }
    // fluffy cream trim round the brim, with a wee ribbon bow at the side
    const brimTrim = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.028, 8, 22), std(0xfff8ee, { roughness: 0.95 }));
    brimTrim.rotation.x = Math.PI / 2; brimTrim.position.set(0, 0.305, 0.0); w.add(brimTrim);
    const bow = buildBow(0.055, std(PALETTE.lilac, { roughness: 0.8 })); bow.position.set(0.16, 0.33, 0.06); bow.rotation.y = 0.9; w.add(bow);
    w.add(ball(0.055, std(0xfff8ee, { roughness: 0.95 }), 0, 0.68, 0, 10));
    w.add(ball(0.036, std(PALETTE.lemon, { roughness: 0.8 }), 0, 0.72, 0, 8));
    w.rotation.x = -0.2;
    w.rotation.z = 0.12;
    head.add(w);
  }
  // Brass bell collar: slim blue collar with a little gold bell hanging under his chin on a clasp
  {
    const w = outfit('wear-bell');
    const goldM = std(PALETTE.brass, { metalness: 0.55, roughness: 0.3 });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.03, 8, 22), std(PALETTE.aegeanDeep, { roughness: 0.8 }));
    collar.rotation.x = Math.PI / 2 - 0.2;
    collar.position.set(0, 0.77, 0.24);
    w.add(collar);
    // little clasp running from the collar front down to the bell
    const clasp = box(0.028, 0.14, 0.018, goldM, 0, 0.775, 0.555);
    clasp.rotation.x = -0.9;
    w.add(clasp);
    // the bell itself rests against the chest fur below the chin
    w.add(ball(0.064, goldM, 0, 0.70, 0.615, 14));
    const slitM = std(0x3b2a12, { roughness: 0.6 });
    w.add(box(0.075, 0.014, 0.02, slitM, 0, 0.686, 0.672));
    w.add(ball(0.017, slitM, 0, 0.66, 0.658, 8));
    bodyWrap.add(w);
  }

  // Rust-red winter scarf: two chunky terracotta wraps under his cheeks and two cream-tipped tails on the chest
  {
    const w = outfit('wear-scarf');
    const rustM = std(PALETTE.terracotta, { roughness: 0.95 });
    const rustDeep = std(PALETTE.terracottaDeep, { roughness: 0.95 });
    const creamM = std(PALETTE.cream, { roughness: 0.95 });
    const wrapA = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.07, 8, 24), rustM);
    wrapA.rotation.x = Math.PI / 2 - 0.16;
    wrapA.position.set(0, 0.745, 0.235);
    w.add(wrapA);
    const wrapB = new THREE.Mesh(new THREE.TorusGeometry(0.232, 0.064, 8, 24), rustDeep);
    wrapB.rotation.x = Math.PI / 2 - 0.26;
    wrapB.position.set(0, 0.80, 0.21);
    w.add(wrapB);
    // tails hang from the front of the wrap and follow the curve of his chest
    for (const [x, y, z, len, rx, rz, front] of [[0.08, 0.745, 0.575, 0.34, -0.14, -0.05, true], [-0.075, 0.755, 0.565, 0.27, -0.12, 0.09, false]]) {
      const tail = new THREE.Group();
      tail.add(box(0.15, len, 0.045, front ? rustM : rustDeep, 0, -len / 2, 0));
      tail.add(box(0.154, 0.075, 0.05, creamM, 0, -len + 0.03, 0));               // cream tip
      tail.add(box(0.154, 0.028, 0.05, creamM, 0, -len + 0.16, 0));               // cream stripe
      for (const k of [-1, 0, 1]) tail.add(box(0.026, 0.065, 0.026, creamM, k * 0.048, -len - 0.02, 0));   // fringe tassels
      tail.position.set(x, y, z);
      tail.rotation.x = rx; tail.rotation.z = rz;
      w.add(tail);
    }
    bodyWrap.add(w);
  }

  // Round professor glasses: brass rings floating just in front of his eyes, open (clear) lenses,
  // a small bridge and arms sweeping back to his ears. On the head group so they follow his gaze.
  {
    const w = outfit('wear-glasses');
    const brassM = std(PALETTE.brass, { metalness: 0.6, roughness: 0.3 });
    for (const s of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.013, 8, 26), brassM);
      ring.position.set(s * 0.17, 0.065, 0.356);
      ring.rotation.y = s * 0.24;                    // matches the outward angle of his eyes
      w.add(ring);
      // arm: runs from the lens rim back along the side of the skull to the ear base
      const arm = box(0.018, 0.02, 0.33, brassM, s * 0.311, 0.123, 0.18);
      arm.rotation.x = 0.31; arm.rotation.y = -s * 0.25;
      w.add(arm);
      w.add(box(0.02, 0.055, 0.024, brassM, s * 0.352, 0.165, 0.03));          // earpiece curling down in front of the ear
      // faint lens disc so the rings read as spectacles
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.095, 20), std(0xffffff, { transparent: true, opacity: 0.1, roughness: 0.1 }));
      lens.position.set(s * 0.17, 0.065, 0.356);
      lens.rotation.y = s * 0.24;
      w.add(lens);
    }
    w.add(box(0.175, 0.018, 0.02, brassM, 0, 0.068, 0.374));                     // bridge joining the two rings
    head.add(w);
  }

  // Golden laurel crown: a gold ring resting on top of his head between the ear bases,
  // with eight little laurel leaves pointing up and splaying out; tilted back like the sailor cap.
  {
    const w = outfit('wear-crown');
    const goldM = std(PALETTE.brass, { metalness: 0.55, roughness: 0.3 });
    const leafM = std(0xe0b14a, { metalness: 0.45, roughness: 0.35, emissive: 0x4a3208, ei: 0.3 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.021, 8, 28), goldM);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.345, -0.005);
    w.add(ring);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const odd = i % 2 === 1;
      const leaf = cone(odd ? 0.026 : 0.033, odd ? 0.085 : 0.115, leafM, Math.sin(a) * 0.158, 0.395 + (odd ? -0.008 : 0.008), -0.005 + Math.cos(a) * 0.158, 6);
      leaf.scale.set(0.7, 1, 1.05);
      leaf.rotation.x = Math.cos(a) * 0.5;           // lean outward, away from the centre of the ring
      leaf.rotation.z = -Math.sin(a) * 0.5;
      w.add(leaf);
      // a rose-pink jewel set on every other leaf tip, with tiny golden pearls between them
      if (!odd) w.add(ball(0.026, std(0xff5f95, { roughness: 0.2, emissive: 0xb0205a, ei: 0.45 }), Math.sin(a) * 0.158, 0.462, -0.005 + Math.cos(a) * 0.158, 10));
      else w.add(ball(0.018, std(0xfff6d8, { roughness: 0.25, emissive: 0x8a6a20, ei: 0.4 }), Math.sin(a) * 0.158, 0.442, -0.005 + Math.cos(a) * 0.158, 8));
    }
    // a little heart-shaped front piece crowning the ring
    const frontHeart = buildHeart(0.085, std(0xff7fb0, { roughness: 0.35, emissive: 0x9c2a55, ei: 0.35 }));
    frontHeart.position.set(0, 0.42, 0.168); frontHeart.rotation.x = 0.25; w.add(frontHeart);
    w.rotation.x = -0.14;
    head.add(w);
  }
  // ---------------------------------------------------------------------------
  // Extra dress-up outfits: bumblebee, strawberry beret, starry nightcap, daisy crown
  // ---------------------------------------------------------------------------
  // Bumblebee costume: butter-yellow and chocolate stripes, gauzy wings, antennae and a tiny stinger
  {
    const w = outfit('wear-bee');
    const beeY = std(0xffd44a, { roughness: 0.85 }), beeD = std(0x40322e, { roughness: 0.85 });
    for (const [sz, sr, sm] of [[0.3, 0.45, beeD], [0.08, 0.47, beeY], [-0.16, 0.455, beeD], [-0.37, 0.35, beeY]]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(sr, 0.08, 8, 26), sm);
      ring.rotation.x = Math.PI / 2; ring.scale.set(0.95, 1.22, 1.0); ring.position.set(0, 0.585, sz); w.add(ring);
    }
    const wingM = std(0xf4f0ff, { roughness: 0.2, transparent: true, opacity: 0.62, emissive: 0xbfd4ff, ei: 0.35 });
    for (const s of [-1, 1]) {
      const wingA = ball(0.17, wingM, s * 0.34, 1.02, -0.1, 14); wingA.scale.set(0.3, 1.0, 0.62); wingA.rotation.z = s * 0.72; wingA.rotation.x = -0.3; w.add(wingA);
      const wingB = ball(0.12, wingM, s * 0.33, 0.9, -0.22, 12); wingB.scale.set(0.28, 0.95, 0.6); wingB.rotation.z = s * 0.52; wingB.rotation.x = -0.42; w.add(wingB);
      const stalk = cyl(0.012, 0.015, 0.26, beeD, s * 0.15, 1.38, 0.24, 6); stalk.rotation.z = -s * 0.45; w.add(stalk);
      w.add(ball(0.058, beeY, s * 0.21, 1.5, 0.24, 10));
    }
    w.add(ball(0.058, std(0xff6fa5, { roughness: 0.5 }), 0, 0.47, 0.47, 10));      // a pink bow-button on the chest
    const stinger = cone(0.055, 0.15, beeD, 0, 0.62, -0.64, 10); stinger.rotation.x = -Math.PI / 2 - 0.3; w.add(stinger);
    bodyWrap.add(w);
  }
  // Strawberry beret: a berry-red cap with golden seeds, a leafy crown and a little stalk, worn tilted
  {
    const w = outfit('wear-berry');
    const berryM = std(0xff5c7e, { roughness: 0.9 }), berryD = std(0xd93f63, { roughness: 0.9 }), seedM = std(0xffe08a, { roughness: 0.6 });
    const leafM = std(0x6fbf7a, { roughness: 0.85 });
    const cap = ball(0.24, berryM, -0.05, 0.345, 0.0, 20); cap.scale.set(1.22, 0.5, 1.2); w.add(cap);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.035, 8, 24), berryD); rim.rotation.x = Math.PI / 2 - 0.16; rim.position.set(-0.05, 0.3, 0.0); w.add(rim);
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4, rr = 0.05 + (i % 4) * 0.05;
      w.add(ball(0.018, seedM, -0.05 + Math.cos(a) * rr * 1.15, 0.36 + (0.16 - rr) * 0.5, Math.sin(a) * rr * 1.12, 6));
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const leaf = ball(0.06, leafM, -0.05 + Math.cos(a) * 0.085, 0.45, Math.sin(a) * 0.085, 8); leaf.scale.set(1.25, 0.42, 0.75); leaf.rotation.y = -a; w.add(leaf);
    }
    w.add(cyl(0.018, 0.024, 0.09, leafM, -0.05, 0.49, 0, 8));
    w.rotation.z = 0.14; w.rotation.x = -0.08;
    head.add(w);
  }
  // Starry nightcap: a soft lilac sleeping cap that flops back, with a fluffy cream brim, pom-pom and golden stars
  {
    const w = outfit('wear-nightcap');
    const capM = std(0xa992f0, { roughness: 0.92 }), capD = std(0x8a70dd, { roughness: 0.9 }), creamM = std(0xfff4e2, { roughness: 0.95 });
    const starM = std(0xffe074, { roughness: 0.5, emissive: 0xffc94a, ei: 0.5 });
    const brim = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.07, 10, 26), creamM); brim.rotation.x = Math.PI / 2 - 0.12; brim.position.set(0, 0.3, 0); w.add(brim);
    const cap = new THREE.Group(); cap.position.set(0, 0.34, -0.01); cap.rotation.x = -0.62; w.add(cap);
    cap.add(cyl(0.235, 0.16, 0.2, capM, 0, 0.1, 0, 20));
    cap.add(cyl(0.16, 0.09, 0.18, capD, 0, 0.29, 0, 18));
    cap.add(cone(0.09, 0.22, capM, 0, 0.49, 0, 16));
    cap.add(ball(0.078, creamM, 0, 0.62, 0, 12));
    for (const [sx, sy, sz, sr] of [[0.14, 0.12, 0.12, 0.04], [-0.12, 0.24, 0.11, 0.036], [0.03, 0.36, 0.1, 0.034], [-0.07, 0.1, 0.17, 0.03], [0.08, 0.44, 0.05, 0.03]]) {
      const st = new THREE.Mesh(new THREE.OctahedronGeometry(sr, 0), starM); st.position.set(sx, sy, sz); st.rotation.z = 0.3; cap.add(st);
    }
    w.rotation.z = -0.1;
    head.add(w);
  }
  // Daisy crown: a ring of hand-modelled white daisies with sunny centres and little leaves, round his head
  {
    const w = outfit('wear-daisy');
    const stemM = std(0x86c46a, { roughness: 0.9 }), petalM = std(0xfffdf6, { roughness: 0.75 }), centreM = std(0xffcf47, { roughness: 0.6 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.03, 8, 28), stemM); ring.rotation.x = Math.PI / 2 + 0.12; ring.position.set(0, 0.27, 0.0); w.add(ring);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.3;
      const fl = new THREE.Group(); fl.position.set(Math.sin(a) * 0.275, 0.29 + Math.cos(a) * 0.015, Math.cos(a) * 0.275); fl.rotation.y = a; fl.rotation.x = -0.1; w.add(fl);
      for (let k = 0; k < 6; k++) { const pa = (k / 6) * Math.PI * 2; const pt = ball(0.045, petalM, Math.cos(pa) * 0.058, Math.sin(pa) * 0.058, 0.0, 8); pt.scale.set(1, 1, 0.36); pt.castShadow = false; fl.add(pt); }
      const ce = ball(0.042, centreM, 0, 0, 0.022, 8); ce.scale.set(1, 1, 0.55); fl.add(ce);
      if (i % 2 === 0) { const lf = ball(0.04, stemM, 0, -0.085, 0.005, 8); lf.scale.set(0.7, 1.4, 0.35); lf.rotation.z = 0.5; fl.add(lf); }
    }
    w.rotation.x = -0.12; w.rotation.z = 0.05;
    head.add(w);
  }
  const wearIds = Object.keys(wear);

  // ---- mood thought-bubbles: hand-drawn icons on a little cloud that floats over Mochi's head ----
  const thoughtMaps = {};
  const bubbleIcons = {
    hungry(c) {
      c.fillStyle = '#ffb37a';
      c.beginPath(); c.ellipse(-3, -7, 17, 10.5, 0, 0, Math.PI * 2); c.fill();           // fish body
      c.beginPath(); c.moveTo(11, -7); c.lineTo(24, -18); c.lineTo(24, 4); c.closePath(); c.fill();   // tail fin
      c.fillStyle = '#4a2b12'; c.beginPath(); c.arc(-11, -9, 2.4, 0, Math.PI * 2); c.fill();          // eye
      c.strokeStyle = '#e08a4a'; c.lineWidth = 2; c.beginPath(); c.arc(-2, -7, 6, -0.6, 0.9); c.stroke();
      c.fillStyle = '#ff6f95'; c.beginPath(); c.moveTo(-21, 13); c.quadraticCurveTo(0, 27, 21, 13); c.quadraticCurveTo(0, 20, -21, 13); c.fill();   // bowl rim
      c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 18, 3.2, 0, Math.PI * 2); c.fill();
    },
    thirsty(c) {
      c.fillStyle = '#62bdff';
      c.beginPath(); c.moveTo(0, -25); c.bezierCurveTo(13, -8, 19, 2, 19, 9); c.arc(0, 9, 19, 0, Math.PI); c.bezierCurveTo(-19, 2, -13, -8, 0, -25); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.82)'; c.beginPath(); c.ellipse(-7, 8, 4.2, 7.5, 0.45, 0, Math.PI * 2); c.fill();
    },
    sleepy(c) {
      c.fillStyle = '#8a74d8'; c.textAlign = 'center';
      c.font = 'bold 30px sans-serif'; c.fillText('Z', -8, 6);
      c.font = 'bold 20px sans-serif'; c.fillText('z', 13, -6);
      c.font = 'bold 14px sans-serif'; c.fillText('z', 24, -19);
    },
    scruffy(c) {
      const star = (x, y, r, col) => {
        c.fillStyle = col; c.beginPath();
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.38 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
        c.closePath(); c.fill();
      };
      star(-8, 2, 17, '#ffd15c'); star(15, -13, 10, '#ff9ec6'); star(15, 15, 7, '#9fd8ff');
    },
    bored(c) {
      c.fillStyle = '#ff7fb0'; c.beginPath(); c.arc(0, 2, 19, 0, Math.PI * 2); c.fill();       // yarn ball
      c.strokeStyle = '#e2538a'; c.lineWidth = 2.6;
      for (const r of [-9, 0, 9]) { c.beginPath(); c.ellipse(0, 2, 19, Math.abs(r) + 2, 0.5 + r * 0.05, 0, Math.PI * 2); c.stroke(); }
      c.beginPath(); c.moveTo(14, 16); c.bezierCurveTo(24, 24, 8, 30, 20, 32); c.stroke();    // loose strand
    },
    love(c) {
      c.fillStyle = '#ff5f95'; c.beginPath(); c.moveTo(0, 19);
      c.bezierCurveTo(-26, 2, -18, -21, 0, -7); c.bezierCurveTo(18, -21, 26, 2, 0, 19); c.fill();
      c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-9, -5, 3.5, 5.5, 0.5, 0, Math.PI * 2); c.fill();
    },
  };
  for (const id of Object.keys(bubbleIcons)) {
    thoughtMaps[id] = canvasTex('cat-thought-' + id, 128, 128, (c) => {
      c.clearRect(0, 0, 128, 128);
      c.fillStyle = 'rgba(255,255,255,0.96)'; c.strokeStyle = '#ff6f95'; c.lineWidth = 6;
      c.beginPath(); c.arc(64, 48, 41, 0, Math.PI * 2); c.fill(); c.stroke();
      for (const [bx, by, br] of [[22, 98, 9], [10, 116, 5]]) { c.beginPath(); c.arc(bx, by, br, 0, Math.PI * 2); c.fill(); c.stroke(); }
      c.save(); c.translate(64, 48); bubbleIcons[id](c); c.restore();
    });
  }
  const thought = new THREE.Group();
  thought.position.set(0, 1.62, 0.05);
  const thoughtSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: thoughtMaps.hungry, transparent: true, depthTest: false, depthWrite: false }));
  thoughtSprite.scale.set(0.66, 0.66, 1);
  thoughtSprite.position.set(0, 0.52, 0);
  thoughtSprite.renderOrder = 30;
  thought.add(thoughtSprite);
  thought.visible = false;
  g.add(thought);

  const shadow = blobShadow(1.05);
  g.add(shadow);

  // Mochi is a petite cat — scaled down a touch so the room and Rin read at the right proportions
  g.scale.setScalar(0.85);

  return {
    group: g, bodyWrap, head, legs, tailSegs, eyes, ears, jaw, tongue, wear, wearIds, bell: null, shadow,
    brows, mouthL, mouthR, tail, thought, thoughtSprite, thoughtMaps,
    // materials the wardrobe's fur / eye / nose options recolour in place
    mats: { coat: coatMat, fur, furWarm, furMid, furDark, earBack, earInner, tawny, muzzle: muzzleMat, chin: whiteChin, nose: noseMat, sclera, iris, freckle: freckleMat },
    look: { fur: furId, eyes: eyeId, nose: noseId },
  };
}

/* ---------------- danai ---------------- */

/* Rin: very cute pink girl — candy-pink cardigan, soft white tee, pink pleated
   skirt with cosy white socks, pink slippers and a big kitty bow. Articulated
   legs and arms so she can walk, reach, pet, water, read and tidy around the house. */
function buildDanai() {
  const g = new THREE.Group();
  // ---- hand-painted textures (near-white so the look colours tint them through material.color) ----
  // hair: glossy strands with a soft sheen band
  const hairTex = canvasTex('rin-hair-tex', 128, 128, (c, w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    const sheen = c.createLinearGradient(0, 0, w, 0);
    sheen.addColorStop(0, 'rgba(0,0,0,.14)'); sheen.addColorStop(0.28, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.52, 'rgba(255,255,255,.42)'); sheen.addColorStop(0.78, 'rgba(0,0,0,.05)'); sheen.addColorStop(1, 'rgba(0,0,0,.16)');
    c.fillStyle = sheen; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) {
      const x = (i + 0.5) * w / 46 + ((i % 3) - 1) * 1.4;
      const light = i % 4 === 0;
      c.strokeStyle = light ? 'rgba(255,255,255,.6)' : `rgba(0,0,0,${0.06 + (i % 5) * 0.03})`;
      c.lineWidth = light ? 1.3 : 1 + (i % 3) * 0.35;
      c.beginPath();
      for (let y = -4; y <= h + 4; y += 8) {
        const xx = x + Math.sin(y * 0.09 + i * 1.7) * 2.4;
        if (y === -4) c.moveTo(xx, y); else c.lineTo(xx, y);
      }
      c.stroke();
    }
  });
  hairTex.wrapS = hairTex.wrapT = THREE.RepeatWrapping;
  // chunky cable-knit cardigan: columns of V-shaped stitches and raised ribs
  const knitTex = canvasTex('rin-knit-tex', 128, 128, (c, w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    const cols = 8, cw = w / cols;
    for (let i = 0; i < cols; i++) {
      const x0 = i * cw;
      c.fillStyle = 'rgba(0,0,0,.11)'; c.fillRect(x0, 0, 2, h);
      c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(x0 + 2, 0, 2, h);
      c.strokeStyle = i % 2 ? 'rgba(0,0,0,.14)' : 'rgba(255,255,255,.55)'; c.lineWidth = 2.2;
      for (let y = -4; y < h; y += 16) {
        c.beginPath(); c.moveTo(x0 + 4, y + 2); c.lineTo(x0 + cw / 2, y + 11); c.lineTo(x0 + cw - 4, y + 2); c.stroke();
      }
      c.fillStyle = 'rgba(0,0,0,.05)'; c.fillRect(x0 + cw - 2, 0, 2, h);
    }
  });
  knitTex.wrapS = knitTex.wrapT = THREE.RepeatWrapping;
  // pleated skirt: softly shaded knife pleats with a row of tiny white dots near the hem
  const pleatTex = canvasTex('rin-pleat-tex', 128, 64, (c, w, h) => {
    const n = 12, pw = w / n;
    for (let i = 0; i < n; i++) {
      const gx = c.createLinearGradient(i * pw, 0, (i + 1) * pw, 0);
      gx.addColorStop(0, 'rgba(0,0,0,.24)'); gx.addColorStop(0.35, 'rgba(255,255,255,.4)');
      gx.addColorStop(0.7, 'rgba(255,255,255,.06)'); gx.addColorStop(1, 'rgba(0,0,0,.28)');
      c.fillStyle = gx; c.fillRect(i * pw, 0, pw, h);
    }
    c.fillStyle = 'rgba(255,255,255,.72)';
    for (let i = 0; i < n; i++) { c.beginPath(); c.arc((i + 0.5) * pw, h - 11, 2.6, 0, Math.PI * 2); c.fill(); }
  });
  pleatTex.wrapS = THREE.RepeatWrapping;
  // the face: big glossy anime eyes, lashes, soft brows, blush and a sweet little smile (transparent background)
  const faceTex = canvasTex('rin-face-tex', 256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const cx = w / 2;
    for (const s of [-1, 1]) {
      // rosy blush with tiny white hatch lines
      const bx = cx + s * 108, by = 166;
      const bg = c.createRadialGradient(bx, by, 2, bx, by, 32);
      bg.addColorStop(0, 'rgba(255,120,150,.6)'); bg.addColorStop(1, 'rgba(255,120,150,0)');
      c.fillStyle = bg; c.beginPath(); c.ellipse(bx, by, 32, 19, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2;
      for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(bx + k * 8 - 4, by + 3); c.lineTo(bx + k * 8 + 3, by - 5); c.stroke(); }
    }
    for (const s of [-1, 1]) {
      const ex = cx + s * 74, ey = 136, rx = 39, ry = 46;
      // sclera with a soft lid shadow at the top
      c.fillStyle = '#fffafc'; c.beginPath(); c.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2); c.fill();
      const lid = c.createLinearGradient(0, ey - ry, 0, ey - 8);
      lid.addColorStop(0, 'rgba(120,60,100,.4)'); lid.addColorStop(1, 'rgba(120,60,100,0)');
      c.fillStyle = lid; c.beginPath(); c.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2); c.fill();
      // iris: plum → rose → pale pink gradient, outlined, with a deep pupil and a glowing lower crescent
      const ig = c.createLinearGradient(ex, ey - 36, ex, ey + 36);
      ig.addColorStop(0, '#5e1c48'); ig.addColorStop(0.42, '#b83a7e'); ig.addColorStop(0.8, '#ff9bd0'); ig.addColorStop(1, '#ffe0f0');
      c.fillStyle = ig; c.beginPath(); c.ellipse(ex, ey + 2, 31, 39, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#431233'; c.lineWidth = 3; c.stroke();
      c.fillStyle = '#2a0f24'; c.beginPath(); c.ellipse(ex, ey + 2, 14, 20, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,240,250,.8)'; c.beginPath(); c.ellipse(ex, ey + 25, 17, 7, 0, 0, Math.PI * 2); c.fill();
      // sparkle highlights
      c.fillStyle = '#ffffff';
      c.beginPath(); c.ellipse(ex - 12 * 1, ey - 16, 12, 15, -0.3, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(ex + 13, ey + 9, 6, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(ex - 3, ey + 2, 3, 0, Math.PI * 2); c.fill();
      // upper lash line: thick, winged, with two little flicks at the outer corner
      c.strokeStyle = '#2c1228'; c.lineCap = 'round';
      c.lineWidth = 10;
      c.beginPath(); c.moveTo(ex - s * 36, ey - 14); c.quadraticCurveTo(ex, ey - 62, ex + s * 40, ey - 22); c.stroke();
      c.lineWidth = 7;
      c.beginPath(); c.moveTo(ex + s * 38, ey - 22); c.lineTo(ex + s * 52, ey - 34); c.stroke();
      c.beginPath(); c.moveTo(ex + s * 35, ey - 13); c.lineTo(ex + s * 50, ey - 17); c.stroke();
      c.lineWidth = 5;
      c.beginPath(); c.moveTo(ex - s * 37, ey - 12); c.lineTo(ex - s * 44, ey - 22); c.stroke();
      // soft lower lash line
      c.strokeStyle = 'rgba(60,24,54,.6)'; c.lineWidth = 3.4;
      c.beginPath(); c.moveTo(ex - s * 22, ey + 44); c.quadraticCurveTo(ex, ey + 54, ex + s * 25, ey + 42); c.stroke();
      // eyebrow: gentle arch
      c.strokeStyle = 'rgba(74,44,66,.82)'; c.lineWidth = 7; c.lineCap = 'round';
      c.beginPath(); c.moveTo(ex - s * 34, ey - 66); c.quadraticCurveTo(ex + s * 4, ey - 82, ex + s * 36, ey - 68); c.stroke();
    }
    // nose: tiny curved shadow
    c.strokeStyle = 'rgba(196,108,98,.85)'; c.lineWidth = 4.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(cx - 4, 170); c.quadraticCurveTo(cx + 1, 176, cx + 6, 170); c.stroke();
    // open little smile with a rosy lower lip and a glossy highlight
    c.fillStyle = '#c9546e';
    c.beginPath(); c.moveTo(cx - 19, 196); c.quadraticCurveTo(cx, 214, cx + 19, 196); c.quadraticCurveTo(cx, 201, cx - 19, 196); c.fill();
    c.strokeStyle = '#7a2c3e'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(cx - 21, 195); c.quadraticCurveTo(cx, 215, cx + 21, 195); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(cx, 206, 7, 2.8, 0, 0, Math.PI * 2); c.fill();
  });
  // Look-driven materials: setDanaiLook() recolours these in place (skin, hair, cardigan, skirt, accessory).
  const skin = std(0xffe1d4, { roughness: 0.86, map: null });
  const hair = std(0xff9ecb, { roughness: 0.78, map: hairTex });
  const sweater = std(0xff8fbd, { roughness: 0.97, map: knitTex });
  const sweaterDeep = std(0xffb3d1, { roughness: 0.97, map: knitTex });
  const shirt = std(0xfff4fa, { roughness: 0.92 });
  const trousers = std(0xff9ecb, { roughness: 0.9, map: pleatTex });
  const legStripe = std(0xfff5fa, { roughness: 0.92 });
  const slipper = std(0xff5f8f, { roughness: 0.85 });
  const gold = std(PALETTE.brass, { metalness: 0.45, roughness: 0.38 });
  const accMat = std(0xff3d6e, { roughness: 0.95 });       // bow / bandana / flower colour
  const accDeep = std(0xc22655, { roughness: 0.95 });      // shaded accent (bow knot)
  const frameMat = std(0x2c2a2e, { roughness: 0.45, metalness: 0.3 });

  const bodyWrap = new THREE.Group();
  g.add(bodyWrap);

  // legs (hip pivot, foot follows): soft thigh, knee, over-knee sock with a pink stripe and a kitty slipper
  const legs = [];
  const slipperTrim = std(0xfff8fb, { roughness: 0.9 });
  const slipperPink = std(0xffb3d1, { roughness: 0.85 });
  const slipperDark = std(0x3a2433, { roughness: 0.6 });
  // Socks and shoes are toggleable groups per leg, sharing the same hip pivot as the bare leg.
  const sockGroups = { whiteKnee: [], pinkFrilly: [], blackTights: [], striped: [], bare: [] };
  const shoeGroups = { maryJanes: [], pinkSneakers: [], bunnySlippers: [], rainBoots: [], balletFlats: [], platforms: [], sandals: [] };
  const sockWhite = std(0xfffafc, { roughness: 0.94 });
  const sockPink = std(0xffc4dd, { roughness: 0.9 });
  const tightsMat = std(0x2a2228, { roughness: 0.72 });
  const stripePink = std(0xff8fbd, { roughness: 0.92 });
  const soleWhite = std(0xfff8fb, { roughness: 0.75 });
  const soleDark = std(0x3a2e3a, { roughness: 0.7 });
  const shoePink = std(0xff7eb3, { roughness: 0.45 });
  const shoePinkDeep = std(0xf2558f, { roughness: 0.5 });
  const sneakerWhite = std(0xfffafd, { roughness: 0.7 });
  const bootBlue = std(0xa9dcff, { roughness: 0.2, metalness: 0.05 });
  const bootTrim = std(0xfff5fa, { roughness: 0.55 });
  const flatPink = std(0xffc4dd, { roughness: 0.55 });
  const bunnyWhite = std(0xfff4fa, { roughness: 0.96 });
  const bunnyPink = std(0xffb3d1, { roughness: 0.9 });
  for (const s of [-1, 1]) {
    const leg = new THREE.Group();
    leg.add(cyl(0.102, 0.086, 0.26, skin, 0, -0.13, 0, 14));                  // thigh
    leg.add(ball(0.086, skin, 0, -0.268, 0.004, 12));                          // knee
    leg.add(cyl(0.086, 0.058, 0.36, skin, 0, -0.45, 0.004, 14));              // bare calf
    const calfSkin = ball(0.082, skin, 0, -0.4, -0.012, 12); calfSkin.scale.set(1, 1.45, 1); leg.add(calfSkin);
    leg.add(ball(0.062, skin, 0, -0.62, 0, 12));                               // ankle

    const addSock = (id, build) => { const g = new THREE.Group(); build(g); g.visible = false; leg.add(g); sockGroups[id].push(g); };
    // white knee-high socks with a ribbed cuff and two pink top stripes
    addSock('whiteKnee', (g) => {
      g.add(cyl(0.09, 0.061, 0.36, sockWhite, 0, -0.45, 0.004, 14));
      const calf = ball(0.086, sockWhite, 0, -0.4, -0.012, 12); calf.scale.set(1, 1.45, 1); g.add(calf);
      g.add(new THREE.Mesh(new THREE.TorusGeometry(0.093, 0.023, 7, 18), sockWhite).translateY(-0.27).rotateX(Math.PI / 2));
      g.add(new THREE.Mesh(new THREE.TorusGeometry(0.093, 0.012, 6, 18), stripePink).translateY(-0.3).rotateX(Math.PI / 2));
      g.add(new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.008, 6, 18), stripePink).translateY(-0.328).rotateX(Math.PI / 2));
    });
    // frilly ankle socks: two layered ruffles with a tiny bow at the back
    addSock('pinkFrilly', (g) => {
      g.add(cyl(0.068, 0.06, 0.115, sockPink, 0, -0.585, 0.004, 14));
      g.add(ball(0.065, sockPink, 0, -0.635, 0.012, 12));
      g.add(new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.015, 6, 16), sockWhite).translateY(-0.535).rotateX(Math.PI / 2));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r1 = ball(0.029, i % 2 ? sockWhite : sockPink, Math.cos(a) * 0.075, -0.522 + (i % 2) * 0.012, Math.sin(a) * 0.075, 8);
        r1.scale.set(1.1, 0.55, 0.9); g.add(r1);
        const r2 = ball(0.023, i % 2 ? sockPink : sockWhite, Math.cos(a + 0.35) * 0.083, -0.548, Math.sin(a + 0.35) * 0.083, 8);
        r2.scale.set(1.0, 0.5, 0.8); g.add(r2);
      }
      for (const d of [-1, 1]) { const lp = ball(0.028, sockPink, d * 0.026, -0.54, -0.075, 8); lp.scale.set(1.15, 0.72, 0.5); lp.rotation.z = d * 0.3; g.add(lp); }
      g.add(ball(0.018, sockWhite, 0, -0.54, -0.086, 8));
    });
    // opaque black tights hugging thigh, knee and calf
    addSock('blackTights', (g) => {
      g.add(cyl(0.106, 0.066, 0.62, tightsMat, 0, -0.325, 0.002, 14));
      const kn = ball(0.089, tightsMat, 0, -0.268, 0.004, 12); g.add(kn);
      const cf = ball(0.086, tightsMat, 0, -0.4, -0.012, 12); cf.scale.set(1, 1.45, 1); g.add(cf);
      g.add(ball(0.066, tightsMat, 0, -0.62, 0, 12));
      g.add(new THREE.Mesh(new THREE.TorusGeometry(0.107, 0.014, 6, 18), tightsMat).translateY(-0.02).rotateX(Math.PI / 2));
    });
    // pink-and-white striped thigh-highs with a little bow at the cuff
    addSock('striped', (g) => {
      g.add(cyl(0.108, 0.064, 0.58, sockWhite, 0, -0.31, 0.003, 14));
      const kn = ball(0.088, sockWhite, 0, -0.268, 0.004, 12); g.add(kn);
      const cf = ball(0.085, sockWhite, 0, -0.4, -0.012, 12); cf.scale.set(1, 1.45, 1); g.add(cf);
      for (let i = 0; i < 6; i++) {
        const y = -0.085 - i * 0.07, r = 0.106 - i * 0.007;
        g.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.014, 6, 18), stripePink).translateY(y).rotateX(Math.PI / 2));
      }
      g.add(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 6, 18), stripePink).translateY(-0.028).rotateX(Math.PI / 2));
      for (const d of [-1, 1]) { const lp = ball(0.026, stripePink, d * 0.026, -0.035, 0.108, 8); lp.scale.set(1.15, 0.7, 0.5); lp.rotation.z = d * 0.3; g.add(lp); }
    });
    addSock('bare', () => {});

    const addShoe = (id, build) => { const g = new THREE.Group(); build(g); g.visible = false; leg.add(g); shoeGroups[id].push(g); };
    // pink Mary Janes: rounded toe, glossy strap over the instep and a tiny gold buckle
    addShoe('maryJanes', (g) => {
      const toe = ball(0.098, shoePink, 0, -0.672, 0.095, 16); toe.scale.set(0.95, 0.66, 1.55); g.add(toe);
      g.add(box(0.176, 0.035, 0.27, soleDark, 0, -0.706, 0.07));
      g.add(box(0.185, 0.024, 0.275, soleWhite, 0, -0.714, 0.07));
      const heal = ball(0.062, shoePink, 0, -0.655, -0.015, 12); heal.scale.set(1.15, 0.95, 0.8); g.add(heal);
      const strap = ball(0.04, shoePinkDeep, 0, -0.63, 0.085, 12); strap.scale.set(2.1, 0.34, 0.85); g.add(strap);
      g.add(box(0.032, 0.026, 0.022, gold, s * 0.076, -0.63, 0.085));
      g.add(ball(0.017, slipperTrim, 0, -0.606, 0.168, 8));
    });
    // chunky white-and-pink sneakers: thick sole, padded collar, tongue, laces and side stripe
    addShoe('pinkSneakers', (g) => {
      const up = ball(0.094, shoePink, 0, -0.655, 0.07, 16); up.scale.set(0.98, 0.8, 1.45); g.add(up);
      const toeCap = ball(0.086, sneakerWhite, 0, -0.675, 0.145, 14); toeCap.scale.set(0.98, 0.65, 0.82); g.add(toeCap);
      g.add(box(0.202, 0.068, 0.33, sneakerWhite, 0, -0.697, 0.065));
      g.add(box(0.207, 0.026, 0.335, shoePinkDeep, 0, -0.719, 0.065));
      const collar = ball(0.07, sneakerWhite, 0, -0.612, -0.03, 12); collar.scale.set(1.12, 0.62, 0.8); g.add(collar);
      const tongue = ball(0.048, sneakerWhite, 0, -0.598, 0.09, 10); tongue.scale.set(1.1, 0.5, 1.3); g.add(tongue);
      for (const z of [0.065, 0.105, 0.145]) g.add(box(0.11, 0.014, 0.018, shoePinkDeep, 0, -0.59 + (z - 0.06) * 0.35, z));
      for (const d of [-1, 1]) { const st = box(0.018, 0.028, 0.18, sneakerWhite, d * 0.09, -0.642, 0.055); st.rotation.y = -d * 0.15; g.add(st); }
    });
    // fluffy bunny slippers: plump white toe, pink inner ears, bead eyes, whiskers and a bob tail
    addShoe('bunnySlippers', (g) => {
      const toe = ball(0.104, bunnyWhite, 0, -0.675, 0.1, 16); toe.scale.set(1.0, 0.73, 1.55); g.add(toe);
      g.add(box(0.2, 0.052, 0.13, bunnyWhite, 0, -0.705, 0.04));
      g.add(box(0.214, 0.044, 0.07, bunnyPink, 0, -0.65, -0.03));
      for (const e of [-1, 1]) {
        const ear = ball(0.037, bunnyWhite, e * 0.05, -0.558, 0.11, 10); ear.scale.set(0.85, 2.25, 0.55); ear.rotation.z = e * 0.2; ear.rotation.x = 0.22; g.add(ear);
        const inner = ball(0.023, bunnyPink, e * 0.05, -0.55, 0.132, 8); inner.scale.set(0.75, 2.05, 0.36); inner.rotation.z = e * 0.2; inner.rotation.x = 0.22; g.add(inner);
        g.add(ball(0.013, slipperDark, e * 0.036, -0.64, 0.223, 6));
        g.add(box(0.048, 0.008, 0.008, slipperDark, e * 0.068, -0.655, 0.2, e * 0.3));
      }
      g.add(ball(0.016, shoePink, 0, -0.652, 0.236, 8));
      const tail = ball(0.045, bunnyWhite, 0, -0.63, -0.085, 10); g.add(tail);
    });
    // glossy pastel rain boots: tall shaft with a white cuff, rounded foot and thick sole
    addShoe('rainBoots', (g) => {
      g.add(cyl(0.087, 0.078, 0.29, bootBlue, 0, -0.5, 0.0, 16));
      const foot = ball(0.09, bootBlue, 0, -0.665, 0.085, 16); foot.scale.set(1.0, 0.72, 1.62); g.add(foot);
      g.add(box(0.196, 0.05, 0.32, bootTrim, 0, -0.705, 0.07));
      g.add(new THREE.Mesh(new THREE.TorusGeometry(0.089, 0.02, 7, 18), bootTrim).translateY(-0.36).rotateX(Math.PI / 2));
      const shine = box(0.018, 0.14, 0.012, std(0xffffff, { roughness: 0.15, emissive: 0xffffff, ei: 0.25 }), -0.045, -0.49, 0.078); shine.rotation.z = 0.08; g.add(shine);
      for (const [dx, dz] of [[0.04, 0.14], [-0.035, 0.07], [0.025, -0.02]]) { const dot = ball(0.022, bootTrim, dx, -0.605 - (dz > 0.1 ? 0.02 : 0), dz, 8); dot.scale.set(1, 0.9, 0.45); g.add(dot); }
    });
    // ballet flats: low pink slipper with a slim sole and a little bow on the toe
    addShoe('balletFlats', (g) => {
      const body = ball(0.09, flatPink, 0, -0.684, 0.075, 16); body.scale.set(0.98, 0.45, 1.65); g.add(body);
      g.add(box(0.18, 0.018, 0.295, soleWhite, 0, -0.713, 0.07));
      g.add(new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.012, 6, 14), stripePink).translateY(-0.642).translateZ(-0.01).rotateX(0.18));
      for (const d of [-1, 1]) { const lp = ball(0.03, stripePink, d * 0.031, -0.656, 0.2, 8); lp.scale.set(1.2, 0.62, 0.45); lp.rotation.z = d * 0.32; g.add(lp); }
      g.add(ball(0.016, sockWhite, 0, -0.656, 0.212, 8));
    });
    // chunky pastel platforms: thick two-tone sole, rounded pink upper and a cute ankle strap
    addShoe('platforms', (g) => {
      g.add(box(0.2, 0.075, 0.32, soleDark, 0, -0.682, 0.065));
      g.add(box(0.212, 0.035, 0.335, shoePink, 0, -0.652, 0.065));
      g.add(box(0.19, 0.03, 0.13, soleDark, 0, -0.63, 0.165));
      const up = ball(0.092, flatPink, 0, -0.618, 0.075, 16); up.scale.set(0.98, 0.72, 1.5); g.add(up);
      const collar = ball(0.07, shoePink, 0, -0.59, -0.02, 12); collar.scale.set(1.1, 0.55, 0.8); g.add(collar);
      const strap = ball(0.038, stripePink, 0, -0.578, 0.07, 10); strap.scale.set(2.25, 0.32, 0.85); g.add(strap);
      for (const d of [-1, 1]) g.add(ball(0.015, sockWhite, d * 0.045, -0.586, 0.185, 8));
    });
    // simple pink sandals: slim sole, two soft straps and an ankle band
    addShoe('sandals', (g) => {
      g.add(box(0.18, 0.024, 0.295, soleWhite, 0, -0.708, 0.07));
      const foot = ball(0.08, skin, 0, -0.675, 0.085, 14); foot.scale.set(0.98, 0.5, 1.55); g.add(foot);
      const s1 = ball(0.034, shoePink, 0, -0.648, 0.14, 10); s1.scale.set(2.25, 0.34, 0.8); g.add(s1);
      const s2 = ball(0.034, stripePink, 0, -0.64, 0.045, 10); s2.scale.set(2.25, 0.34, 0.8); g.add(s2);
      g.add(new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.013, 6, 16), shoePink).translateY(-0.605).rotateX(Math.PI / 2));
      for (const d of [-1, 1]) g.add(ball(0.016, stripePink, d * 0.07, -0.645, 0.04, 8));
    });

    leg.position.set(s * 0.125, 0.74, 0);
    bodyWrap.add(leg);
    legs.push(leg);
  }
  // Everything from the skirt through the cardigan and neck bow goes into `outfit`, so Rin can slip
  // out of her everyday clothes while she showers (see setDanaiShowerState below).
  const outfitStart = bodyWrap.children.length;
  // flared pleated skirt: sculpted knife pleats (deepening towards the hem), a painted pleat texture,
  // a frilly white lace hem and a snug ribbed waistband tie with a little bow
  trousers.side = THREE.DoubleSide;
  const skirtGeo = new THREE.CylinderGeometry(0.235, 0.43, 0.38, 48, 5, true);
  {
    const spos = skirtGeo.attributes.position;
    for (let i = 0; i < spos.count; i++) {
      const x = spos.getX(i), y = spos.getY(i), z = spos.getZ(i);
      const a = Math.atan2(x, z);
      const t = Math.max(0, Math.min(1, (0.19 - y) / 0.38));   // 0 at the waist, 1 at the hem
      const k = 1 + (0.02 + 0.06 * t) * Math.cos(a * 12) * t;
      spos.setX(i, x * k); spos.setZ(i, z * k);
    }
    skirtGeo.computeVertexNormals();
  }
  const skirt = new THREE.Mesh(skirtGeo, trousers);
  skirt.position.set(0, 0.75, 0);
  skirt.castShadow = true;
  bodyWrap.add(skirt);
  // lace hem: a ring of soft white scallops peeking out beneath the pleats
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = 0.435 + 0.014 * Math.cos(a * 12);
    const scallop = ball(0.052, legStripe, Math.sin(a) * r, 0.55, Math.cos(a) * r, 10);
    scallop.scale.set(0.62, 0.62, 1.0); scallop.rotation.y = a;
    bodyWrap.add(scallop);
  }
  const skirtHem = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.022, 7, 32), legStripe);
  skirtHem.rotation.x = Math.PI / 2;
  skirtHem.position.set(0, 0.585, 0);
  bodyWrap.add(skirtHem);
  // ribbed waistband + ribbon bow on her left hip
  const waistBand = new THREE.Mesh(new THREE.TorusGeometry(0.238, 0.036, 8, 26), sweaterDeep);
  waistBand.rotation.x = Math.PI / 2; waistBand.position.set(0, 0.915, 0);
  bodyWrap.add(waistBand);
  const hipBow = new THREE.Group();
  for (const s of [-1, 1]) {
    const loop = ball(0.062, sweaterDeep, s * 0.06, 0.012, 0, 10); loop.scale.set(1.15, 0.72, 0.42); loop.rotation.z = s * 0.32; hipBow.add(loop);
    const tail = ball(0.034, sweaterDeep, s * 0.035, -0.055, 0.004, 8); tail.scale.set(0.65, 1.3, 0.4); tail.rotation.z = s * 0.3; hipBow.add(tail);
  }
  hipBow.add(ball(0.03, accMat, 0, 0, 0.02, 8));
  hipBow.position.set(0.135, 0.9, 0.2); hipBow.rotation.y = 0.55;
  bodyWrap.add(hipBow);
  // two dainty ribbon bands circling the skirt, in the accessory colour and the sock stripe colour,
  // with a tiny bow at the back so she looks lovely from behind too
  const bandA = new THREE.Mesh(new THREE.TorusGeometry(0.392, 0.02, 7, 40), accMat);
  bandA.rotation.x = Math.PI / 2; bandA.position.set(0, 0.648, 0); bandA.castShadow = true; bodyWrap.add(bandA);
  const bandB = new THREE.Mesh(new THREE.TorusGeometry(0.366, 0.01, 6, 40), legStripe);
  bandB.rotation.x = Math.PI / 2; bandB.position.set(0, 0.7, 0); bodyWrap.add(bandB);
  const backBow = new THREE.Group();
  for (const s of [-1, 1]) {
    const loop = ball(0.07, accMat, s * 0.068, 0.012, 0, 10); loop.scale.set(1.2, 0.74, 0.4); loop.rotation.z = s * 0.34; backBow.add(loop);
    const tail = ball(0.036, accMat, s * 0.04, -0.07, 0.006, 8); tail.scale.set(0.66, 1.5, 0.4); tail.rotation.z = s * 0.28; backBow.add(tail);
  }
  backBow.add(ball(0.032, accDeep, 0, 0, 0.022, 8));
  backBow.position.set(0, 0.655, -0.392); backBow.rotation.y = Math.PI;
  bodyWrap.add(backBow);
  // torso: soft tee with a peter-pan collar and neck, under a chunky cable-knit cardigan
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.235, 0.34, 8, 18), shirt);
  torso.position.set(0, 1.06, 0);
  torso.scale.set(1, 1, 0.86);
  torso.castShadow = true;
  bodyWrap.add(torso);
  const neckMesh = cyl(0.072, 0.08, 0.2, skin, 0, 1.44, 0, 14);                   // neck (stays visible in the shower)
  bodyWrap.add(neckMesh);
  for (const s of [-1, 1]) {                                                     // rounded peter-pan collar
    const collar = ball(0.09, shirt, s * 0.085, 1.37, 0.155, 12);
    collar.scale.set(1.15, 0.5, 0.72); collar.rotation.z = s * 0.42; collar.rotation.y = s * 0.25;
    bodyWrap.add(collar);
  }
  // Cardigan: two softly rounded, body-hugging side panels (open down the front), a curved back
  // panel that follows the torso instead of a flat board, rounded plackets, pockets and rolled hems.
  for (const s of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.3, 8, 14), sweater);
    side.position.set(s * 0.185, 1.05, 0);
    side.scale.set(0.96, 1, 1.22);
    side.castShadow = true; side.receiveShadow = true;
    bodyWrap.add(side);
    // soft rounded shoulder caps that blend the sleeves into the cardigan
    const shoulder = ball(0.125, sweater, s * 0.218, 1.295, 0.0, 14);
    shoulder.scale.set(0.95, 0.82, 1.25);
    bodyWrap.add(shoulder);
    // rounded ribbed placket down the open front
    const placket = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.52, 6, 10), sweaterDeep);
    placket.position.set(s * 0.132, 1.05, 0.174);
    placket.scale.set(1, 1, 0.62);
    placket.castShadow = true;
    bodyWrap.add(placket);
    // rounded rolled hem hugging the bottom of the side panel
    const hem = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.27, 6, 10), sweaterDeep);
    hem.rotation.z = Math.PI / 2;
    hem.position.set(s * 0.186, 0.752, 0.0);
    hem.scale.set(1, 1, 2.3);
    hem.castShadow = true;
    bodyWrap.add(hem);
    // plump rounded patch pocket, flush against the side panel
    const pocket = ball(0.064, sweaterDeep, s * 0.2, 0.868, 0.162, 12);
    pocket.scale.set(1.0, 0.88, 0.42);
    bodyWrap.add(pocket);
  }
  // curved back panel hugging the torso, in the same knit as the side panels so it reads as one cardigan
  const backPanel = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.3, 8, 14), sweater);
  backPanel.position.set(0, 1.045, -0.138);
  backPanel.scale.set(1.42, 0.94, 0.46);
  backPanel.castShadow = true; backPanel.receiveShadow = true;
  bodyWrap.add(backPanel);
  // gold buttons down the right placket, each with a tiny bright catch-light
  for (const y of [0.88, 1.02, 1.16, 1.28]) {
    bodyWrap.add(ball(0.03, gold, 0.155, y, 0.187, 10));
    bodyWrap.add(ball(0.009, std(0xffffff, { emissive: 0xffffff, ei: 0.6, roughness: 0.3 }), 0.148, y + 0.01, 0.214, 6));
  }
  // little hand-embroidered hearts down her cardigan (they follow the accessory colour), each with a dot highlight
  const heartStitch = (x, y, z, r, mat) => {
    for (const d of [-1, 1]) { const lobe = ball(r, mat, x + d * r * 0.78, y + r * 0.42, z, 8); lobe.scale.set(1, 1, 0.5); bodyWrap.add(lobe); }
    const pt = cone(r * 0.98, r * 1.65, mat, x, y - r * 0.62, z, 10); pt.rotation.x = Math.PI; pt.scale.set(1, 1, 0.5); bodyWrap.add(pt);
  };
  for (const [hx, hy, hr] of [[-0.225, 1.19, 0.03], [-0.225, 1.055, 0.024], [-0.225, 0.95, 0.026], [0.225, 1.17, 0.022]]) heartStitch(hx, hy, 0.184, hr, accMat);
  heartStitch(-0.2, 0.86, 0.194, 0.02, accDeep);
  bodyWrap.add(ball(0.008, std(0xffffff, { emissive: 0xffffff, ei: 0.5, roughness: 0.4 }), -0.239, 1.205, 0.198, 6));

  // Gather the whole outfit into one toggleable group (the bare neck and body stay put).
  const outfit = new THREE.Group();
  for (const piece of bodyWrap.children.slice(outfitStart)) if (piece !== neckMesh) outfit.add(piece);
  bodyWrap.add(outfit);

  // red kitty neck bow (shown with the kitty white top)
  const neckBowMat = std(0xff3d6e, { roughness: 0.8 });
  const neckBow = new THREE.Group();
  for (const s of [-1, 1]) {
    const loop = ball(0.095, neckBowMat, s * 0.082, 0, 0, 12);
    loop.scale.set(1.1, 0.72, 0.45);
    loop.rotation.z = s * 0.3;
    neckBow.add(loop);
    const tail = ball(0.045, neckBowMat, s * 0.05, -0.08, 0.008, 8);
    tail.scale.set(0.72, 1.2, 0.42);
    tail.rotation.z = s * 0.3;
    neckBow.add(tail);
  }
  neckBow.add(ball(0.04, std(0xc22655, { roughness: 0.8 }), 0, 0, 0.04, 10));
  neckBow.position.set(0, 1.33, 0.25);
  neckBow.visible = false;
  outfit.add(neckBow);

  // arms: shoulder pivot -> puffed upper sleeve -> forearm with a ribbed cuff -> mitten hand with thumb
  const arms = [];
  const armSleeves = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    // cardigan sleeves live in their own groups so the bare arms can show while she showers
    const upperSleeve = new THREE.Group(); arm.add(upperSleeve); armSleeves.push(upperSleeve);
    const sleeveTop = ball(0.092, sweater, 0, -0.04, 0, 14); sleeveTop.scale.set(1, 0.95, 1); upperSleeve.add(sleeveTop);
    upperSleeve.add(cyl(0.082, 0.07, 0.3, sweater, 0, -0.15, 0, 14));
    const fore = new THREE.Group();
    fore.position.set(0, -0.3, 0);
    const foreSleeve = new THREE.Group(); fore.add(foreSleeve); armSleeves.push(foreSleeve);
    foreSleeve.add(cyl(0.07, 0.06, 0.25, sweater, 0, -0.125, 0, 14));
    foreSleeve.add(new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.026, 7, 16), sweaterDeep).translateY(-0.245).rotateX(Math.PI / 2));
    // mitten hand: palm, fingertips and a little thumb
    const hand = ball(0.062, skin, 0, -0.3, 0, 12); hand.scale.set(0.9, 1.1, 0.82); fore.add(hand);
    const fingers = ball(0.05, skin, 0, -0.345, 0.008, 10); fingers.scale.set(1.05, 0.95, 0.72); fore.add(fingers);
    const thumb = ball(0.028, skin, -s * 0.048, -0.3, 0.03, 8); thumb.scale.set(0.8, 1.25, 0.8); thumb.rotation.z = -s * 0.5; fore.add(thumb);
    // a bead bracelet in the accessory colour on her right wrist (+x side)
    if (s > 0) {
      fore.add(new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.014, 6, 16), accMat).translateY(-0.24).rotateX(Math.PI / 2));
      for (let k = 0; k < 5; k++) { const a = k * 1.256; fore.add(ball(0.017, k % 2 ? gold : legStripe, Math.cos(a) * 0.07, -0.222, Math.sin(a) * 0.07, 8)); }
    }
    arm.add(fore);
    arm.position.set(s * 0.31, 1.26, 0.01);
    arm.rotation.z = s * 0.14;
    bodyWrap.add(arm);
    arms.push({ arm, fore });
  }

  // head: soft skull + face ball, a textured hair cap tilted back to the forehead and nape, and a curved
  // painted face plate (anime eyes, lashes, brows, blush and smile) floating a hair's breadth in front
  hairTex.repeat.set(3, 2);
  const head = new THREE.Group();
  head.position.set(0, 1.52, 0.02);
  bodyWrap.add(head);
  const skull = ball(0.26, skin, 0, 0.005, -0.01, 24);
  skull.scale.set(1, 1.08, 0.98);
  head.add(skull);
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.29, 30, 20, 0, Math.PI * 2, 0, Math.PI * 0.62), hair);
  hairCap.position.set(0, 0.05, -0.01);
  hairCap.rotation.x = -0.62;
  hairCap.castShadow = true;
  head.add(hairCap);
  const face = ball(0.248, skin, 0, -0.02, 0.06, 22);
  face.scale.set(0.92, 1.0, 0.9);
  head.add(face);
  // soft side-swept fringe: overlapping locks across the forehead, longer at the temples
  const fringeLocks = [
    [0.01, 0.178, 0.222, 0.092, 1.3, 0.6, 0.5, -0.12],
    [-0.1, 0.168, 0.215, 0.086, 1.15, 0.62, 0.5, 0.3],
    [0.108, 0.17, 0.213, 0.086, 1.1, 0.62, 0.5, -0.34],
    [-0.19, 0.118, 0.178, 0.078, 0.72, 1.12, 0.56, 0.22],
    [0.196, 0.118, 0.176, 0.078, 0.72, 1.12, 0.56, -0.22],
    [-0.052, 0.196, 0.232, 0.07, 1.2, 0.5, 0.46, 0.18],
    [0.06, 0.2, 0.234, 0.07, 1.15, 0.5, 0.46, -0.2],
  ];
  for (const [fx, fy, fz, fr, sx, sy, sz, rz] of fringeLocks) {
    const lock = ball(fr, hair, fx, fy, fz, 14);
    lock.scale.set(sx, sy, sz); lock.rotation.z = rz;
    head.add(lock);
  }
  // the painted face plate
  const faceMat = std(0xffffff, { map: faceTex, transparent: true, roughness: 0.72, depthWrite: false });
  const facePlate = new THREE.Mesh(new THREE.SphereGeometry(0.268, 34, 26, Math.PI / 2 - 0.75, 1.5, 0.45, 1.18), faceMat);
  facePlate.position.set(0, -0.145, 0.068);
  facePlate.renderOrder = 2;
  head.add(facePlate);
  // ---- hairstyles (only the chosen one is visible) ----
  const hairStyles = {};
  const bun = new THREE.Group();
  bun.add(ball(0.15, hair, 0, 0.3, -0.08, 16));
  bun.add(new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.025, 6, 14), accMat).translateY(0.2).translateZ(-0.05).rotateX(Math.PI / 2));
  bun.position.set(0, 0, 0);
  head.add(bun);
  hairStyles.bun = bun;
  // ponytail: a swinging tail of hair at the back, tied with a bandana-coloured scrunchie
  const ponytail = new THREE.Group();
  const ptail = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.3, 6, 12), hair);
  ptail.position.set(0, -0.14, -0.06); ptail.rotation.x = 0.45; ptail.scale.set(1, 1, 0.8);
  ponytail.add(ptail);
  ponytail.add(ball(0.1, hair, 0, 0.06, 0, 12));
  ponytail.add(new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.028, 6, 14), accMat).translateY(0.05).translateZ(-0.03).rotateX(1.1));
  ponytail.position.set(0, 0.2, -0.26);
  head.add(ponytail);
  hairStyles.ponytail = ponytail;
  // long and loose: a layered curtain of hair falling past the shoulders — a full back mass, soft nape
  // locks, and two face-framing front locks that drape over her cardigan, each built from capsules so
  // they taper and catch the light like real hair
  const longHair = new THREE.Group();
  const backMass = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.48, 6, 14), hair);
  backMass.position.set(0, -0.36, -0.155); backMass.scale.set(1.42, 1, 0.56); backMass.castShadow = true; longHair.add(backMass);
  for (const s of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.4, 6, 12), hair);
    side.position.set(s * 0.175, -0.34, -0.11); side.scale.set(0.95, 1, 0.62); side.rotation.z = s * 0.07; longHair.add(side);
    // a slightly lighter, wavy outer strand that breaks up the silhouette and ends in a curling tip
    const wave = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.3, 6, 10), hair);
    wave.position.set(s * 0.245, -0.4, -0.06); wave.rotation.z = s * 0.16; wave.rotation.x = 0.1; longHair.add(wave);
    const waveTip = ball(0.062, hair, s * 0.298, -0.585, -0.045, 10); waveTip.scale.set(1, 1.25, 0.75); waveTip.rotation.z = s * 0.35; longHair.add(waveTip);
    // front lock draped over the shoulder and resting on the cardigan
    const front = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.36, 6, 12), hair);
    front.position.set(s * 0.243, -0.3, 0.172); front.rotation.x = -0.1; front.rotation.z = s * 0.05; front.scale.set(1, 1, 0.72); longHair.add(front);
    const frontTip = ball(0.058, hair, s * 0.252, -0.535, 0.158, 10); frontTip.scale.set(0.9, 1.35, 0.7); frontTip.rotation.z = s * 0.2; longHair.add(frontTip);
    const frontWisp = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.2, 5, 8), hair);
    frontWisp.position.set(s * 0.292, -0.46, 0.135); frontWisp.rotation.z = s * 0.22; frontWisp.rotation.x = -0.15; longHair.add(frontWisp);
  }
  const nape = ball(0.15, hair, 0, -0.17, -0.14, 12); nape.scale.set(1.35, 0.9, 0.7); longHair.add(nape);
  longHair.position.set(0, 0.12, 0);
  head.add(longHair);
  hairStyles.long = longHair;
  // bob: rounded and chin-length with soft side locks
  const bob = new THREE.Group();
  bob.add(ball(0.22, hair, -0.17, -0.08, 0.0, 14));
  bob.add(ball(0.22, hair, 0.17, -0.08, 0.0, 14));
  bob.add(box(0.46, 0.2, 0.2, hair, 0, -0.2, -0.06));
  head.add(bob);
  hairStyles.bob = bob;
  // side braid: falls from behind her left ear (+x) over the shoulder and down her chest. It is kept
  // forward of the cardigan panels (panel fronts sit at z = 0.16 in body space) so it drapes over them.
  const braid = new THREE.Group();
  for (const [x, y, z, r, dx] of [
    [0.25, -0.02, 0.04, 0.085, -0.012], [0.262, -0.12, 0.10, 0.092, 0.014], [0.245, -0.235, 0.155, 0.088, -0.012],
    [0.228, -0.34, 0.19, 0.078, 0.01], [0.214, -0.435, 0.21, 0.064, -0.008], [0.206, -0.505, 0.22, 0.048, 0],
  ]) {
    const lobe = ball(r, hair, x + dx, y, z, 12);       // overlapping lobes, alternating a touch side to side like a plait
    lobe.scale.set(0.92, 1.32, 0.9);
    braid.add(lobe);
  }
  braid.add(ball(0.04, hair, 0.203, -0.565, 0.222, 10));                       // tapered tip
  const braidTie = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.016, 6, 14), gold);
  braidTie.position.set(0.205, -0.535, 0.222);
  braidTie.rotation.x = Math.PI / 2 - 0.2;
  braid.add(braidTie);
  head.add(braid);
  hairStyles.braid = braid;
  // short pixie crop: a close-fitting cap over the top and back of the skull (set back so the face
  // stays clear), a swept fringe above the brows and little sideburn wisps in front of the ears
  const pixie = new THREE.Group();
  const pixieCap = new THREE.Mesh(new THREE.SphereGeometry(0.302, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.6), hair);
  pixieCap.position.set(0, 0.072, -0.056);
  pixieCap.scale.set(1, 1, 1.03);
  pixie.add(pixieCap);
  const fringeA = ball(0.09, hair, 0.035, 0.158, 0.222, 14);
  fringeA.scale.set(1.55, 0.56, 0.6); fringeA.rotation.z = -0.16;
  pixie.add(fringeA);
  const fringeB = ball(0.07, hair, -0.12, 0.148, 0.205, 12);
  fringeB.scale.set(1.1, 0.5, 0.55); fringeB.rotation.z = 0.4;
  pixie.add(fringeB);
  for (const s of [-1, 1]) {
    const wisp = ball(0.062, hair, s * 0.262, 0.005, 0.085, 10);
    wisp.scale.set(0.5, 1.35, 0.72);
    pixie.add(wisp);
  }
  head.add(pixie);
  hairStyles.pixie = pixie;
  for (const k in hairStyles) hairStyles[k].visible = k === 'long';

  // ---- accessories (one visible at a time) ----
  // bandana / headband
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.035, 8, 22, Math.PI), accMat);
  band.position.set(0, 0.09, 0.0);
  band.rotation.set(-0.25, 0, 0);
  head.add(band);
  // round brass glasses: wire rims with real glass lenses, a curved bridge and temple arms back to the ears
  const glasses = new THREE.Group();
  const glassMat = std(0xdff2ff, { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22 });
  for (const s of [-1, 1]) {
    const lens = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 6, 20), gold);
    lens.position.set(s * 0.1, -0.02, 0.322);
    lens.rotation.y = s * 0.22;
    glasses.add(lens);
    const pane = new THREE.Mesh(new THREE.CircleGeometry(0.064, 20), glassMat);
    pane.position.set(s * 0.1, -0.02, 0.319); pane.rotation.y = s * 0.22;
    glasses.add(pane);
    const arm = box(0.012, 0.012, 0.34, gold, s * 0.232, -0.02, 0.155, s * -0.42);
    glasses.add(arm);
    glasses.add(ball(0.02, gold, s * 0.112, -0.02, 0.33, 8));
  }
  glasses.add(box(0.055, 0.012, 0.012, gold, 0, -0.012, 0.335));
  head.add(glasses);
  // blossom flower tucked above her ear
  const flower = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const petal = ball(0.055, accMat, Math.cos(a) * 0.065, Math.sin(a) * 0.065, 0, 8);
    petal.scale.set(1, 1, 0.45);
    flower.add(petal);
  }
  flower.add(ball(0.03, std(0xf6d36a, { roughness: 0.6 }), 0, 0, 0.025, 8));
  flower.position.set(0.215, 0.15, 0.15);
  flower.rotation.set(-0.3, 0.55, 0);
  head.add(flower);
  // candy pink headscarf: a kerchief shell over the top and back of the skull (larger than the pixie cap,
  // set back so it never covers her face), with a rolled hem, a knot and two little tails behind
  const scarfMat = std(0xff8fbd, { roughness: 0.9 });        // recoloured by applyDanaiLook for the headscarf accessory
  const headscarf = new THREE.Group();
  const kerchief = new THREE.Mesh(new THREE.SphereGeometry(0.318, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), scarfMat);
  kerchief.position.set(0, 0.068, -0.06);
  kerchief.scale.set(1, 1, 1.03);
  headscarf.add(kerchief);
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.296, 0.018, 6, 26), scarfMat);
  hem.rotation.x = Math.PI / 2;
  hem.position.set(0, -0.049, -0.06);
  hem.scale.set(1, 1.03, 1);                                // torus lies in xz after the rotation: its local y is world z
  headscarf.add(hem);
  headscarf.add(ball(0.06, scarfMat, 0, -0.075, -0.358, 12));            // knot at the nape
  for (const s of [-1, 1]) {
    const end = ball(0.048, scarfMat, s * 0.052, -0.135, -0.36, 10);
    end.scale.set(0.8, 1.4, 0.5); end.rotation.z = s * 0.35;
    headscarf.add(end);
  }
  head.add(headscarf);
  // straw sun hat: a wide flat brim with a rolled edge, a ribbon band and a rounded crown, tilted back a little
  const strawMat = std(0xe8c47a, { roughness: 0.9 });
  const sunhat = new THREE.Group();
  sunhat.add(cyl(0.46, 0.49, 0.032, strawMat, 0, 0.345, -0.01, 26));
  const brimRim = new THREE.Mesh(new THREE.TorusGeometry(0.485, 0.026, 6, 28), std(0xd6ac5e, { roughness: 0.9 }));
  brimRim.rotation.x = Math.PI / 2; brimRim.position.set(0, 0.345, -0.01);
  sunhat.add(brimRim);
  const crown = ball(0.235, strawMat, 0, 0.36, -0.01, 20);
  crown.scale.set(1, 0.66, 1);
  sunhat.add(crown);
  const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.228, 0.03, 6, 22), std(PALETTE.terracotta, { roughness: 0.85 }));
  hatBand.rotation.x = Math.PI / 2; hatBand.position.set(0, 0.378, -0.01);
  sunhat.add(hatBand);
  sunhat.rotation.x = -0.12;
  head.add(sunhat);
  // statement gold hoop earrings, hanging at ear height on both sides
  const hoops = new THREE.Group();
  for (const s of [-1, 1]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.013, 8, 20), gold);
    hoop.position.set(s * 0.272, -0.105, 0.02);
    hoop.rotation.y = Math.PI / 2 + s * 0.25;
    hoops.add(hoop);
  }
  head.add(hoops);
  // big pink kitty bow perched on the side of her head: two plump satin loops, a knot, two tails, a
  // little white kitty-face charm on the knot and a sprinkle of white polka dots
  const bow = new THREE.Group();
  const bowShine = std(0xffffff, { roughness: 0.3, emissive: 0xffffff, ei: 0.18 });
  for (const s of [-1, 1]) {
    const loop = ball(0.135, accMat, s * 0.12, 0.012, 0, 16);
    loop.scale.set(1.1, 0.78, 0.46);
    loop.rotation.z = s * 0.28;
    bow.add(loop);
    // inner fold of the loop, slightly darker, and a soft satin highlight along the top
    const fold = ball(0.07, accDeep, s * 0.095, 0.0, 0.038, 10); fold.scale.set(1.1, 0.62, 0.34); fold.rotation.z = s * 0.28; bow.add(fold);
    const shine = ball(0.05, bowShine, s * 0.135, 0.052, 0.03, 8); shine.scale.set(1.5, 0.34, 0.3); shine.rotation.z = s * 0.3; shine.castShadow = false; bow.add(shine);
    const tail = ball(0.056, accMat, s * 0.07, -0.092, 0.008, 10);
    tail.scale.set(0.74, 1.32, 0.42);
    tail.rotation.z = s * 0.34;
    bow.add(tail);
    const tailTip = ball(0.034, accDeep, s * 0.108, -0.16, 0.012, 8); tailTip.scale.set(0.9, 0.9, 0.5); bow.add(tailTip);
    for (const [dx, dy] of [[0.16, 0.02], [0.2, -0.02], [0.11, -0.03]]) { const dot = ball(0.014, bowShine, s * dx, dy, 0.052, 6); dot.castShadow = false; bow.add(dot); }
  }
  bow.add(ball(0.058, accDeep, 0, 0, 0.058, 12));
  // tiny white kitty face charm on the knot (ears, eyes, nose)
  for (const s of [-1, 1]) bow.add(cone(0.02, 0.034, bowShine, s * 0.025, 0.062, 0.082, 8));
  const charm = ball(0.036, bowShine, 0, 0.012, 0.092, 10); charm.scale.set(1.1, 0.92, 0.5); bow.add(charm);
  for (const s of [-1, 1]) bow.add(ball(0.007, std(0x3a2433, { roughness: 0.5 }), s * 0.016, 0.016, 0.11, 6));
  bow.add(ball(0.007, std(0xffd166, { roughness: 0.5 }), 0, 0.002, 0.112, 6));
  bow.position.set(0.168, 0.232, 0.146);
  bow.rotation.set(-0.2, 0.34, -0.3);
  head.add(bow);
  glasses.visible = false; flower.visible = false; headscarf.visible = false; sunhat.visible = false; hoops.visible = false; bow.visible = false;
  // the face itself is painted on the curved face plate above (big glossy eyes, lashes, brows, blush,
  // button nose and a sweet smile); here we only add little gold stud earrings peeking from under the hair
  for (const s of [-1, 1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.011, 6, 14), gold);
    ring.position.set(s * 0.255, -0.07, 0.025);
    ring.rotation.y = Math.PI / 2;
    head.add(ring);
  }

  // hand props (shown only while the matching activity runs)
  const props = {};
  const book = new THREE.Group();
  book.add(box(0.34, 0.04, 0.26, std(PALETTE.aegean, { roughness: 0.8 }), 0, -0.012, 0));
  book.add(box(0.32, 0.05, 0.24, std(PALETTE.whitewash, { roughness: 0.9 }), 0, 0.028, 0));
  book.add(box(0.34, 0.04, 0.26, std(PALETTE.terracotta, { roughness: 0.8 }), 0, 0.066, 0));
  book.add(box(0.025, 0.07, 0.26, std(PALETTE.ink), 0, 0.03, 0));
  book.position.set(0, 1.0, 0.5);
  book.rotation.x = -0.75;
  bodyWrap.add(book);
  props.book = book;

  const can = new THREE.Group();
  can.add(cyl(0.12, 0.13, 0.22, std(PALETTE.aegean, { roughness: 0.5 }), 0, 0, 0, 16));
  can.add(cyl(0.115, 0.115, 0.03, std(PALETTE.whitewash, { roughness: 0.5 }), 0, 0.11, 0, 16));
  const spout = cyl(0.022, 0.04, 0.34, std(PALETTE.aegean, { roughness: 0.5 }), 0.22, 0.04, 0, 10);
  spout.rotation.z = -0.95;
  can.add(spout);
  can.add(ball(0.04, std(PALETTE.aegeanLight), 0.36, 0.14, 0, 8));
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 14, Math.PI), std(PALETTE.aegeanDeep));
  handle.position.set(-0.12, 0.02, 0);
  handle.rotation.z = Math.PI / 2;
  can.add(handle);
  can.position.set(0.2, 0.66, 0.52);
  can.rotation.z = 0.35;
  bodyWrap.add(can);
  props.can = can;

  const pouch = new THREE.Group();
  const bag = ball(0.11, std(PALETTE.terracotta, { roughness: 0.9 }), 0, 0, 0, 12);
  bag.scale.set(1, 1.15, 0.8);
  pouch.add(bag);
  pouch.add(new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 12), std(PALETTE.whitewash)).translateY(0.1).rotateX(Math.PI / 2));
  for (let i = 0; i < 3; i++) pouch.add(ball(0.032, std(0xe0a45e), -0.04 + i * 0.04, 0.15, 0.02, 8));
  pouch.position.set(0.22, 0.72, 0.48);
  bodyWrap.add(pouch);
  props.pouch = pouch;

  const rag = new THREE.Group();
  rag.add(box(0.22, 0.035, 0.2, std(PALETTE.whitewash, { roughness: 0.95 }), 0, 0, 0));
  rag.add(box(0.225, 0.04, 0.07, std(PALETTE.aegean, { roughness: 0.95 }), 0, 0, 0.05));
  rag.position.set(0.24, 0.92, 0.44);
  rag.rotation.z = 0.2;
  bodyWrap.add(rag);
  props.rag = rag;

  // dinner plate she carries from the counter to Mochi's bowl
  const dish = new THREE.Group();
  dish.add(cyl(0.17, 0.13, 0.035, std(PALETTE.whitewash, { roughness: 0.5 }), 0, 0, 0, 18));
  dish.add(cyl(0.15, 0.15, 0.01, std(PALETTE.aegean, { roughness: 0.6 }), 0, 0.022, 0, 18));
  const mound = ball(0.1, std(0xd9964f, { roughness: 0.85 }), 0, 0.05, 0, 12); mound.scale.set(1.1, 0.5, 1.1); dish.add(mound);
  for (const [dx, dz, c] of [[-0.04, 0.02, 0x7f9a4c], [0.05, -0.03, 0xd8673f], [0.0, 0.05, 0xf0c36a]]) dish.add(ball(0.032, std(c), dx, 0.085, dz, 8));
  dish.position.set(0, 0.98, 0.5);
  bodyWrap.add(dish);
  props.dish = dish;

  // straw broom for sweeping by the pink door
  const broom = new THREE.Group();
  broom.add(cyl(0.026, 0.026, 1.62, std(PALETTE.oliveWood, { roughness: 0.9 }), 0, 0.81, 0, 8));
  broom.add(box(0.34, 0.06, 0.1, std(PALETTE.aegeanDeep, { roughness: 0.8 }), 0, 0.2, 0.02));
  const bristles = box(0.36, 0.2, 0.12, std(0xd9b36a, { roughness: 0.95 }), 0, 0.09, 0.05);
  broom.add(bristles);
  broom.position.set(0.34, 0.0, 0.34);
  broom.rotation.x = 0.3;
  bodyWrap.add(broom);
  props.broom = broom;

  // her phone in a purple Kuromi case: dark body, purple shell, lavender bumper, a little white skull
  // with pink pom-poms, and a softly glowing screen
  const phone = new THREE.Group();
  phone.add(box(0.075, 0.15, 0.014, std(0x2a2230, { roughness: 0.45 }), 0, 0, 0));
  phone.add(box(0.082, 0.158, 0.008, std(0x6b4a91, { roughness: 0.55 }), 0, 0, -0.006));
  phone.add(box(0.086, 0.034, 0.012, std(0xeadcf7, { roughness: 0.6 }), 0, 0.05, -0.008));
  const pSkull = ball(0.018, std(0xfbf8fb, { roughness: 0.5 }), 0, 0.008, -0.012, 10); pSkull.scale.set(1, 1.08, 0.4); phone.add(pSkull);
  phone.add(box(0.016, 0.012, 0.006, std(0xfbf8fb), 0, -0.008, -0.012));
  for (const s of [-1, 1]) {
    phone.add(ball(0.006, std(0x2a2230), s * 0.006, 0.009, -0.019, 6));
    phone.add(ball(0.008, std(0xff5fa2, { roughness: 0.5 }), s * 0.032, 0.034, -0.008, 6));
  }
  const pScreen = box(0.06, 0.12, 0.004, std(0xdff2ff, { emissive: 0xbfe4ff, ei: 0.55, roughness: 0.3 }), 0, 0, 0.009);
  phone.add(pScreen);
  phone.position.set(0.02, 1.13, 0.37);
  phone.rotation.set(-0.62, 0.04, 0.12);
  phone.visible = false;
  bodyWrap.add(phone);
  props.phone = phone;
  props.phoneScreen = pScreen;       // its little screen shows the live selfie preview while she takes a selfie

  // frying pan for cooking at the stove, with four little steam puffs that curl up while she stirs
  const pan = new THREE.Group();
  pan.add(cyl(0.17, 0.14, 0.05, std(0x2f2b33, { roughness: 0.5, metalness: 0.3 }), 0, 0, 0, 18));
  pan.add(cyl(0.15, 0.15, 0.02, std(0xd9964f, { roughness: 0.85 }), 0, 0.026, 0, 16));
  for (const [dx, dz, c] of [[-0.05, 0.03, 0x7f9a4c], [0.05, -0.04, 0xd8673f], [0.02, 0.06, 0xf0c36a], [-0.06, -0.05, 0xf7e3b0]]) pan.add(ball(0.028, std(c), dx, 0.042, dz, 8));
  pan.add(box(0.045, 0.028, 0.3, std(0x2a2230, { roughness: 0.6 }), 0, 0.02, -0.3));
  pan.position.set(0.02, 0.86, 0.56);
  pan.rotation.x = 0.12;
  pan.visible = false;
  bodyWrap.add(pan);
  props.pan = pan;
  const panSteam = new THREE.Group();
  for (let i = 0; i < 4; i++) panSteam.add(ball(0.045, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false }), 0, 0, 0, 8));
  pan.add(panSteam);
  props.panSteam = panSteam;

  // a heart chocolate she savours after Noya's visit: dark chocolate heart with a pink drizzle and a gold speck
  const choc = new THREE.Group();
  const chocDark = std(0x5a2f22, { roughness: 0.42, metalness: 0.05 });
  const chocMilk = std(0x8a5236, { roughness: 0.45 });
  const chocPink = std(0xff8fc0, { roughness: 0.5 });
  for (const d of [-1, 1]) { const lobe = ball(0.038, chocDark, d * 0.03, 0.022, 0, 12); lobe.scale.set(1, 0.95, 0.74); choc.add(lobe); }
  const point = ball(0.045, chocDark, 0, -0.012, 0, 12); point.scale.set(1.08, 1.0, 0.72); choc.add(point);
  const tipC = cone(0.034, 0.05, chocDark, 0, -0.048, 0, 12); tipC.rotation.x = Math.PI; tipC.scale.set(1, 1, 0.72); choc.add(tipC);
  const drizzle = box(0.012, 0.062, 0.012, chocPink, 0.004, 0.004, 0.028); drizzle.rotation.z = -0.55; choc.add(drizzle);
  const drizzle2 = box(0.009, 0.04, 0.012, chocMilk, -0.03, 0.012, 0.028); drizzle2.rotation.z = 0.5; choc.add(drizzle2);
  const speck = ball(0.011, std(0xffe08a, { roughness: 0.4, metalness: 0.2 }), 0.034, 0.026, 0.03, 8); choc.add(speck);
  choc.position.set(0.05, 1.16, 0.36);
  choc.rotation.set(-0.25, 0.15, 0.1);
  choc.visible = false;
  bodyWrap.add(choc);
  props.choc = choc;

  // dust puffs the broom kicks up while she sweeps
  const dust = new THREE.Group();
  for (let i = 0; i < 4; i++) dust.add(ball(0.05, new THREE.MeshBasicMaterial({ color: 0xfff1f7, transparent: true, opacity: 0.4, depthWrite: false }), 0, 0, 0, 8));
  dust.visible = false;
  bodyWrap.add(dust);
  props.dust = dust;

  // ---- hand props for the homely mini-activities (cup for tea/cuppa, baking tray, journal, toothbrush, cream jar) ----
  const propWhite = std(0xfffafd, { roughness: 0.6 });
  const propPink = std(0xff9ecb, { roughness: 0.55 });
  const steamBall = (r, op) => { const m = ball(r, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: op, depthWrite: false }), 0, 0, 0, 8); m.castShadow = false; return m; };

  const cup = new THREE.Group();
  cup.add(cyl(0.062, 0.05, 0.115, propPink, 0, 0, 0, 16));
  cup.add(new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.014, 6, 14), propPink).translateX(0.074).translateY(0).rotateY(Math.PI / 2));
  cup.add(cyl(0.056, 0.056, 0.012, std(0x6b4326, { roughness: 0.7 }), 0, 0.058, 0, 14));
  cup.add(new THREE.Mesh(new THREE.TorusGeometry(0.061, 0.009, 6, 16), propWhite).translateY(0.058).rotateX(Math.PI / 2));
  const cupSteam = new THREE.Group();
  for (let i = 0; i < 3; i++) cupSteam.add(steamBall(0.036, 0.42));
  cup.add(cupSteam);
  cup.position.set(0.02, 1.1, 0.38);
  cup.visible = false;
  bodyWrap.add(cup);
  props.cup = cup; props.cupSteam = cupSteam;

  const tray = new THREE.Group();
  tray.add(box(0.46, 0.028, 0.32, std(0x5a5260, { roughness: 0.45, metalness: 0.25 }), 0, 0, 0));
  tray.add(box(0.42, 0.01, 0.28, std(0xfff4e4, { roughness: 0.9 }), 0, 0.019, 0));
  for (let i = 0; i < 6; i++) {
    const cx0 = (i % 3 - 1) * 0.125, cz0 = (i < 3 ? -0.065 : 0.065);
    const ck = ball(0.052, std(0xe2ad6f, { roughness: 0.9 }), cx0, 0.05, cz0, 12); ck.scale.set(1, 0.38, 1); tray.add(ck);
    for (const [dx, dz] of [[-0.018, 0.012], [0.016, -0.01], [0.004, 0.02]]) tray.add(ball(0.011, std(0x5a3224, { roughness: 0.6 }), cx0 + dx, 0.071, cz0 + dz, 6));
  }
  const traySteam = new THREE.Group();
  for (let i = 0; i < 3; i++) traySteam.add(steamBall(0.045, 0.36));
  tray.add(traySteam);
  tray.position.set(0.0, 0.93, 0.48);
  tray.visible = false;
  bodyWrap.add(tray);
  props.tray = tray; props.traySteam = traySteam;

  const journal = new THREE.Group();
  journal.add(box(0.31, 0.03, 0.23, std(0xd85a91, { roughness: 0.65 }), 0, 0, 0));
  journal.add(box(0.288, 0.016, 0.21, std(0xfffaf2, { roughness: 0.95 }), 0, 0.023, 0));
  journal.add(box(0.014, 0.036, 0.23, std(0xb64074, { roughness: 0.6 }), 0, 0.004, 0));
  for (let i = 0; i < 4; i++) journal.add(box(0.1 - (i % 2) * 0.022, 0.006, 0.009, std(0xb88aa2, { roughness: 0.9 }), -0.07, 0.034, -0.07 + i * 0.04));
  journal.add(cyl(0.011, 0.011, 0.25, std(0xffd166, { roughness: 0.5 }), 0.18, 0.035, 0.02, 8).rotateZ(Math.PI / 2));
  journal.add(cone(0.014, 0.04, std(0x3a2e3a, { roughness: 0.6 }), 0.315, 0.035, 0.02, 8).rotateZ(-Math.PI / 2));
  journal.position.set(0, 0.9, 0.42);
  journal.rotation.x = -0.72;
  journal.visible = false;
  bodyWrap.add(journal);
  props.journal = journal;

  const brush = new THREE.Group();
  brush.add(cyl(0.012, 0.012, 0.22, propPink, 0, 0, 0, 8));
  const bristleHead = box(0.05, 0.07, 0.028, propWhite, 0, 0.135, 0.018); brush.add(bristleHead);
  for (let i = 0; i < 4; i++) brush.add(box(0.01, 0.012, 0.036, std(0x9fd8e8, { roughness: 0.5 }), -0.018 + i * 0.012, 0.105 + (i % 2) * 0.06, 0.022));
  brush.add(ball(0.018, propWhite, 0, 0.155, 0.038, 8));
  brush.position.set(0.06, 1.34, 0.34);
  brush.visible = false;
  bodyWrap.add(brush);
  props.brush = brush;

  const cream = new THREE.Group();
  cream.add(cyl(0.05, 0.055, 0.07, std(0xffc4dd, { roughness: 0.45 }), 0, 0, 0, 14));
  cream.add(cyl(0.044, 0.044, 0.018, std(0xfffafd, { roughness: 0.7 }), 0, 0.04, 0, 14));
  const dollop = ball(0.032, std(0xffffff, { roughness: 0.65 }), 0, 0.068, 0, 10); dollop.scale.set(1.15, 0.6, 1.15); cream.add(dollop);
  cream.position.set(-0.1, 1.04, 0.4);
  cream.visible = false;
  bodyWrap.add(cream);
  props.cream = cream;

  // ---- shower outfit, towel wrap, frothy censor cloud and hair bubbles (only shown during the shower step) ----
  const showerWear = new THREE.Group();
  const sTopMat = std(0xa9dcff, { roughness: 0.86 });
  const sTrimMat = std(0xffd1e3, { roughness: 0.88 });
  const sShortMat = std(0x9ed6f5, { roughness: 0.88 });
  const sBand = ball(0.262, sTopMat, 0, 1.165, 0.012, 20); sBand.scale.set(1.0, 0.46, 0.88); showerWear.add(sBand);
  for (const s of [-1, 1]) {
    const cupTop = ball(0.105, sTopMat, s * 0.09, 1.145, 0.15, 14); cupTop.scale.set(1.0, 0.84, 0.62); showerWear.add(cupTop);
    const strap = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.2, 5, 8), sTopMat); strap.position.set(s * 0.115, 1.325, 0.105); strap.rotation.x = 0.34; strap.rotation.z = -s * 0.1; showerWear.add(strap);
  }
  const topTrim = new THREE.Mesh(new THREE.TorusGeometry(0.248, 0.016, 6, 24), sTrimMat); topTrim.rotation.x = Math.PI / 2; topTrim.position.set(0, 1.105, 0.012); topTrim.scale.set(1, 0.9, 1); showerWear.add(topTrim);
  for (const d of [-1, 1]) { const lp = ball(0.04, sTrimMat, d * 0.042, 1.2, 0.24, 10); lp.scale.set(1.15, 0.72, 0.45); lp.rotation.z = d * 0.3; showerWear.add(lp); }
  showerWear.add(ball(0.027, propWhite, 0, 1.2, 0.255, 8));
  const sHips = ball(0.278, sShortMat, 0, 0.845, 0.0, 20); sHips.scale.set(1.0, 0.62, 0.9); showerWear.add(sHips);
  for (const s of [-1, 1]) {
    const legCuff = cyl(0.112, 0.105, 0.15, sShortMat, s * 0.122, 0.735, 0.0, 16); legCuff.scale.z = 0.94; showerWear.add(legCuff);
  }
  const sWaist = new THREE.Mesh(new THREE.TorusGeometry(0.244, 0.026, 7, 24), sTrimMat); sWaist.rotation.x = Math.PI / 2; sWaist.position.set(0, 0.962, 0.0); sWaist.scale.set(1, 0.9, 1); showerWear.add(sWaist);
  showerWear.visible = false;
  bodyWrap.add(showerWear);

  const showerTowel = new THREE.Group();
  const towelCloth = std(0xfff4fa, { roughness: 0.96 });
  const towelWrapMesh = cyl(0.265, 0.325, 0.62, towelCloth, 0, 0.9, 0, 22); towelWrapMesh.scale.z = 0.86; showerTowel.add(towelWrapMesh);
  const towelRoll = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.036, 7, 24), towelCloth); towelRoll.rotation.x = Math.PI / 2; towelRoll.position.set(0, 1.205, 0); towelRoll.scale.set(1, 0.86, 1); showerTowel.add(towelRoll);
  const towelBand = new THREE.Mesh(new THREE.TorusGeometry(0.298, 0.02, 6, 24), sTrimMat); towelBand.rotation.x = Math.PI / 2; towelBand.position.set(0, 0.84, 0); towelBand.scale.set(1, 0.86, 1); showerTowel.add(towelBand);
  const towelFlap = ball(0.085, towelCloth, 0.15, 1.15, 0.19, 12); towelFlap.scale.set(1.15, 0.62, 0.42); showerTowel.add(towelFlap);
  showerTowel.visible = false;
  bodyWrap.add(showerTowel);

  const showerCensor = new THREE.Group();
  const censorPuffs = [];
  const censorDefs = [
    [0, 1.02, 0.3, 0.245, 0xffffff, 0.72], [-0.2, 1.08, 0.23, 0.175, 0xffe4f1, 0.64],
    [0.2, 1.08, 0.23, 0.175, 0xffe4f1, 0.64], [0, 0.82, 0.23, 0.19, 0xffffff, 0.68],
    [0, 1.2, 0.2, 0.145, 0xffd1e3, 0.56], [-0.14, 0.92, 0.36, 0.13, 0xffffff, 0.55],
    [0.15, 0.94, 0.36, 0.13, 0xffe9f3, 0.55],
  ];
  censorDefs.forEach(([x, y, z, r, col, op], i) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false }));
    puff.position.set(x, y, z); puff.renderOrder = 4; puff.castShadow = false; puff.userData.base = [x, y, z, r];
    showerCensor.add(puff); censorPuffs.push(puff);
  });
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9;
    const bub = ball(0.032 + (i % 3) * 0.012, new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffffff : 0xffd1e3, transparent: true, opacity: 0.8, depthWrite: false }), Math.cos(a) * 0.25, 1.0 + Math.sin(a * 1.7) * 0.2, 0.46, 8);
    bub.castShadow = false; bub.renderOrder = 5; showerCensor.add(bub); censorPuffs.push(bub);
  }
  showerCensor.visible = false;
  bodyWrap.add(showerCensor);

  const showerBubbles = new THREE.Group();
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, r = 0.03 + (i % 4) * 0.012;
    const bb = ball(r, new THREE.MeshBasicMaterial({ color: i % 3 ? 0xffffff : 0xffd1e3, transparent: true, opacity: 0.9, depthWrite: false }), Math.cos(a) * (0.12 + (i % 3) * 0.055), 0.25 + (i % 4) * 0.026, 0.05 + Math.sin(a) * 0.15, 8);
    bb.castShadow = false; bb.userData.base = [bb.position.x, bb.position.y, bb.position.z, r]; showerBubbles.add(bb);
  }
  showerBubbles.visible = false;
  head.add(showerBubbles);

  const shadow = blobShadow(0.75);
  g.add(shadow);

  return {
    group: g, bodyWrap, head, arms, legs, armSleeves, outfit, sockGroups, shoeGroups, showerWear, showerTowel, showerCensor, censorPuffs, showerBubbles, props, hairStyles, neckBow,
    acc: { band, glasses, flower, headscarf, sunhat, hoops, bow },
    mats: { skin, hair, sweater, sweaterDeep, trousers, legStripe, accMat, accDeep, frameMat, scarfMat },
  };
}

/* Danny — the day-1 visitor. A slim young man with centre-parted straight dark hair reaching his
   jaw, thin round glasses, a light moustache and short beard, a charcoal tee with a pink bubble
   print on the chest, baggy "drip" jeans stacked at the ankle and chunky high-top sneakers. Same
   hip/shoulder pivots as Rin so he can stride in, wave, crouch to pet Mochi and walk out on his own. */
function buildDanny() {
  const g = new THREE.Group();
  const skin = std(0xffe2d2, { roughness: 0.86 });
  const tee = std(0x2c2c35, { roughness: 0.95 });
  const teeDeep = std(0x1f1f27, { roughness: 0.95 });
  const jeans = std(0x3b465e, { roughness: 0.93 });
  const jeansLight = std(0x51608a, { roughness: 0.93 });     // lighter wash on pockets and folds
  const jeansWash = std(0x64739c, { roughness: 0.92 });      // faded seams and cuffs
  const jeansCuff = std(0x53607c, { roughness: 0.93 });
  const shoe = std(0xf4f0f4, { roughness: 0.78 });
  const shoePure = std(0xffffff, { roughness: 0.62 });
  const outsole = std(0x3a3640, { roughness: 0.75 });
  const hairHi = std(0x4d3d42, { roughness: 0.58 });         // glossy strand highlights
  const sole = std(0x2a2a31, { roughness: 0.7 });
  const pink = std(0xff5fa2, { roughness: 0.8 });

  // hair texture: straight, combed strands with a soft glossy band
  const hairTex = canvasTex('danny-hair-tex', 128, 128, (c, w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    const sheen = c.createLinearGradient(0, 0, w, 0);
    sheen.addColorStop(0, 'rgba(0,0,0,.16)'); sheen.addColorStop(0.3, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,.36)'); sheen.addColorStop(0.74, 'rgba(0,0,0,.06)'); sheen.addColorStop(1, 'rgba(0,0,0,.2)');
    c.fillStyle = sheen; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 54; i++) {
      const x = (i + 0.5) * w / 54 + ((i % 3) - 1) * 1.2;
      const light = i % 5 === 0;
      c.strokeStyle = light ? 'rgba(255,255,255,.42)' : `rgba(0,0,0,${0.1 + (i % 4) * 0.035})`;
      c.lineWidth = light ? 1.2 : 1.1 + (i % 3) * 0.3;
      c.beginPath(); c.moveTo(x, -2); c.lineTo(x + ((i % 4) - 1.5) * 1.5, h + 2); c.stroke();
    }
  });
  hairTex.wrapS = hairTex.wrapT = THREE.RepeatWrapping; hairTex.repeat.set(3, 2);
  const hairMat = std(0x2e2327, { roughness: 0.72, map: hairTex });

  // painted face: warm friendly eyes behind the glasses, thick brows, light moustache, short beard and a shy smile
  const faceTex = canvasTex('danny-face-tex', 256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const cx = w / 2;
    c.lineCap = 'round'; c.lineJoin = 'round';
    // short beard: soft stubble hugging the jaw and chin, lightest on the cheeks
    for (const [lw, a] of [[34, 0.13], [22, 0.15], [12, 0.14]]) {
      c.strokeStyle = `rgba(46,32,36,${a})`; c.lineWidth = lw;
      c.beginPath(); c.moveTo(34, 150); c.quadraticCurveTo(52, 226, 128, 240); c.quadraticCurveTo(204, 226, 222, 150); c.stroke();
    }
    // chin patch
    c.fillStyle = 'rgba(46,32,36,.2)'; c.beginPath(); c.ellipse(cx, 224, 30, 15, 0, 0, Math.PI * 2); c.fill();
    // soft warm cheeks
    for (const s of [-1, 1]) {
      const bx = cx + s * 86, by = 158;
      const bg = c.createRadialGradient(bx, by, 2, bx, by, 28);
      bg.addColorStop(0, 'rgba(232,138,118,.28)'); bg.addColorStop(1, 'rgba(232,138,118,0)');
      c.fillStyle = bg; c.beginPath(); c.ellipse(bx, by, 28, 18, 0, 0, Math.PI * 2); c.fill();
    }
    // brows
    c.strokeStyle = '#2a1d20'; c.lineWidth = 9;
    c.beginPath(); c.moveTo(cx - 86, 100); c.quadraticCurveTo(cx - 62, 88, cx - 36, 95); c.stroke();
    c.beginPath(); c.moveTo(cx + 36, 95); c.quadraticCurveTo(cx + 62, 88, cx + 86, 100); c.stroke();
    // eyes
    for (const s of [-1, 1]) {
      const ex = cx + s * 58, ey = 128;
      c.fillStyle = '#fffaf7'; c.beginPath(); c.ellipse(ex, ey, 25, 15.5, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#3c2921'; c.beginPath(); c.arc(ex + s * 1, ey + 1, 11.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#150e0c'; c.beginPath(); c.arc(ex + s * 1, ey + 1, 5.4, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ex - 3.5, ey - 3.5, 3.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(ex + 5, ey + 5, 1.6, 0, Math.PI * 2); c.fill();
      // upper lash line and a light lower lid
      c.strokeStyle = '#261a1c'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(ex - 26, ey - 1); c.quadraticCurveTo(ex, ey - 24, ex + 26, ey - 1); c.stroke();
      c.strokeStyle = 'rgba(120,80,70,.5)'; c.lineWidth = 2.6;
      c.beginPath(); c.moveTo(ex - 18, ey + 14); c.quadraticCurveTo(ex, ey + 20, ex + 18, ey + 14); c.stroke();
    }
    // nose: soft bridge shade, tip line and two tiny nostril shadows
    c.strokeStyle = 'rgba(190,118,98,.6)'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(cx + 2, 140); c.quadraticCurveTo(cx + 7, 154, cx - 4, 161); c.stroke();
    c.fillStyle = 'rgba(150,88,78,.5)';
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(cx + s * 11, 165, 5, 3, 0, 0, Math.PI * 2); c.fill(); }
    // light moustache: two soft strokes sweeping out from above the lip
    c.strokeStyle = 'rgba(52,36,38,.66)'; c.lineWidth = 9;
    c.beginPath(); c.moveTo(cx - 3, 180); c.quadraticCurveTo(cx - 20, 175, cx - 36, 188); c.stroke();
    c.beginPath(); c.moveTo(cx + 3, 180); c.quadraticCurveTo(cx + 20, 175, cx + 36, 188); c.stroke();
    // friendly closed smile
    c.strokeStyle = '#9a5260'; c.lineWidth = 6;
    c.beginPath(); c.moveTo(cx - 28, 198); c.quadraticCurveTo(cx, 216, cx + 28, 198); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(cx - 14, 211); c.quadraticCurveTo(cx, 218, cx + 14, 211); c.stroke();
  });
  // charcoal tee with a hot-pink bubble-graffiti print across the chest (transparent background)
  const printTex = canvasTex('danny-print-tex', 256, 160, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const cx = w / 2;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineCap = 'round';
    const bubble = (text, x, y, px, fill, rim) => {
      c.font = `900 ${px}px "Arial Black", Impact, "Trebuchet MS", sans-serif`;
      c.lineWidth = px * 0.26; c.strokeStyle = rim; c.strokeText(text, x, y);
      c.fillStyle = fill; c.fillText(text, x, y);
      c.lineWidth = px * 0.05; c.strokeStyle = 'rgba(255,255,255,.55)'; c.strokeText(text, x, y);
    };
    bubble('COZY', cx, 68, 70, '#ff5fa2', '#ffd1e3');
    bubble('CLUB', cx, 126, 34, '#ff8fbd', '#ffe3ef');
    // bubble dots and little sparkles around the lettering
    for (const [bx, by, br] of [[24, 34, 9], [232, 40, 7], [18, 112, 6], [238, 110, 8], [206, 18, 4.5], [44, 16, 4]]) {
      c.fillStyle = '#ff8fbd'; c.beginPath(); c.arc(bx, by, br, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(bx - br * 0.3, by - br * 0.3, br * 0.3, 0, Math.PI * 2); c.fill();
    }
    const spark = (sx, sy, r) => {
      c.fillStyle = '#ffd1e3'; c.beginPath();
      c.moveTo(sx, sy - r); c.quadraticCurveTo(sx, sy, sx + r, sy); c.quadraticCurveTo(sx, sy, sx, sy + r);
      c.quadraticCurveTo(sx, sy, sx - r, sy); c.quadraticCurveTo(sx, sy, sx, sy - r); c.fill();
    };
    spark(22, 70, 12); spark(236, 74, 10); spark(128, 14, 7);
    // a small bubble-pink heart under the lettering
    c.fillStyle = '#ff5fa2';
    c.beginPath(); c.moveTo(cx, 152); c.bezierCurveTo(cx - 22, 136, cx - 10, 126, cx, 138); c.bezierCurveTo(cx + 10, 126, cx + 22, 136, cx, 152); c.fill();
  });

  const bodyWrap = new THREE.Group();
  g.add(bodyWrap);

  // legs: baggy ("drip") jeans — wide thigh and shin, cargo pocket, side seam, soft stacked folds
  // spilling over a wide cuff — into chunky high-top sneakers with a pink tongue and midsole stripe.
  // Leg pivot is at y = 0.89 so the outsole bottom (~ -0.884) just clears the floor.
  const legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group();
    leg.add(cyl(0.126, 0.12, 0.32, jeans, 0, -0.16, 0, 16));                         // baggy thigh
    leg.add(ball(0.12, jeans, 0, -0.33, 0.006, 14));                                // knee
    leg.add(cyl(0.122, 0.116, 0.31, jeans, 0, -0.49, 0.006, 16));                   // wide shin
    // faded side seam down the outside of the leg
    leg.add(box(0.012, 0.54, 0.03, jeansWash, s * 0.124, -0.33, 0.004));
    // cargo pocket on the outer thigh with a stitched flap
    leg.add(box(0.03, 0.15, 0.13, jeansLight, s * 0.126, -0.32, 0.02));
    leg.add(box(0.036, 0.034, 0.138, jeansWash, s * 0.128, -0.252, 0.02));
    // stacked folds pooling above the shoe (torus rings, slightly tilted so they look slouched)
    const stackY = [-0.545, -0.592, -0.636];
    stackY.forEach((y, i) => {
      const fold = new THREE.Mesh(new THREE.TorusGeometry(0.106 - i * 0.004, 0.03, 8, 18), i === 1 ? jeansLight : jeans);
      fold.rotation.x = Math.PI / 2; fold.rotation.z = (i % 2 ? -1 : 1) * 0.07;
      fold.position.set(s * (i % 2 ? 0.006 : -0.004), y, 0.008 + (i - 1) * 0.008);
      fold.scale.set(1, 1, 0.86 + i * 0.05);
      leg.add(fold);
    });
    leg.add(cyl(0.118, 0.114, 0.06, jeansCuff, 0, -0.675, 0.012, 16));             // wide cuff hem
    // ---- chunky high-top sneaker ----
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.03, 8, 16), shoe);
    collar.rotation.x = Math.PI / 2; collar.position.set(0, -0.694, 0.0); leg.add(collar);   // padded high collar
    leg.add(cyl(0.078, 0.09, 0.11, shoe, 0, -0.745, 0.0, 16));                      // high-top shaft
    leg.add(box(0.186, 0.12, 0.2, shoe, 0, -0.783, -0.012));                        // heel counter
    const toe = ball(0.104, shoe, 0, -0.8, 0.092, 16); toe.scale.set(1.04, 0.64, 1.5); leg.add(toe);
    const toeCap = ball(0.088, shoePure, 0, -0.812, 0.158, 14); toeCap.scale.set(1.02, 0.52, 0.82); leg.add(toeCap);
    const tongue = box(0.096, 0.08, 0.04, pink, 0, -0.716, 0.092); tongue.rotation.x = 0.34; leg.add(tongue);   // pink tongue
    for (let k = 0; k < 3; k++) {                                                   // three lace bars
      const lace = box(0.148, 0.02, 0.026, shoePure, 0, -0.742 - k * 0.03, 0.128 + k * 0.018);
      lace.rotation.x = 0.18; leg.add(lace);
    }
    leg.add(box(0.21, 0.05, 0.37, shoe, 0, -0.838, 0.058));                         // chunky midsole
    for (const side of [-1, 1]) leg.add(box(0.01, 0.02, 0.3, pink, side * 0.107, -0.838, 0.05));  // pink midsole stripe
    leg.add(box(0.216, 0.024, 0.376, outsole, 0, -0.872, 0.058));                   // dark rubber outsole (bottom -0.884)
    leg.position.set(s * 0.118, 0.89, 0);
    bodyWrap.add(leg);
    legs.push(leg);
  }
  // pelvis / baggy jeans seat with a belt loop and a little chain on one hip
  bodyWrap.add(box(0.4, 0.21, 0.29, jeans, 0, 0.925, 0));
  const seat = ball(0.222, jeans, 0, 0.895, -0.02, 16); seat.scale.set(1, 0.72, 0.9); bodyWrap.add(seat);
  for (const s of [-1, 1]) bodyWrap.add(box(0.035, 0.09, 0.02, jeansLight, s * 0.13, 0.985, 0.14));    // belt loops
  const chainMat = std(0xd9d4de, { roughness: 0.35, metalness: 0.6 });
  for (let k = 0; k < 5; k++) {
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.007, 6, 10), chainMat);
    link.position.set(-0.215 - k * 0.006, 0.925 - k * 0.045, 0.1 - k * 0.012);
    link.rotation.y = k % 2 ? 0.6 : 0.1; link.rotation.z = 0.35; bodyWrap.add(link);
  }

  // torso: relaxed charcoal tee, slim build
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.36, 8, 18), tee);
  torso.position.set(0, 1.15, 0); torso.scale.set(1, 1, 0.86); torso.castShadow = true;
  bodyWrap.add(torso);
  // soft tee hem and the ribbed crew collar
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 7, 24), teeDeep);
  hem.rotation.x = Math.PI / 2; hem.position.set(0, 0.84, 0); hem.scale.set(1, 0.86, 1);
  bodyWrap.add(hem);
  bodyWrap.add(new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.026, 8, 20), teeDeep).translateY(1.5).translateZ(0.005).rotateX(Math.PI / 2));
  // the bubble-graffiti print, curved over the chest
  const printMat = std(0xffffff, { map: printTex, transparent: true, roughness: 0.9, depthWrite: false });
  const printPlate = new THREE.Mesh(new THREE.SphereGeometry(0.234, 28, 12, Math.PI / 2 - 0.64, 1.28, 1.02, 0.86), printMat);
  printPlate.position.set(0, 1.19, 0.0); printPlate.renderOrder = 2;
  bodyWrap.add(printPlate);
  bodyWrap.add(cyl(0.064, 0.074, 0.2, skin, 0, 1.52, 0, 14));                       // neck

  // arms: short tee sleeves → bare forearms → hands, with a thin dark wristband
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    const cap = ball(0.088, tee, 0, -0.03, 0, 12); cap.scale.set(1, 0.95, 1); arm.add(cap);
    arm.add(cyl(0.083, 0.078, 0.2, tee, 0, -0.12, 0, 14));
    arm.add(new THREE.Mesh(new THREE.TorusGeometry(0.079, 0.016, 6, 16), teeDeep).translateY(-0.215).rotateX(Math.PI / 2));
    const fore = new THREE.Group();
    fore.position.set(0, -0.22, 0);
    fore.add(cyl(0.062, 0.052, 0.3, skin, 0, -0.15, 0, 14));
    fore.add(ball(0.062, skin, 0, -0.01, 0, 10));                                   // elbow
    fore.add(new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 14), teeDeep).translateY(-0.275).rotateX(Math.PI / 2));
    const hand = ball(0.058, skin, 0, -0.335, 0, 12); hand.scale.set(0.9, 1.1, 0.82); fore.add(hand);
    const fingers = ball(0.046, skin, 0, -0.38, 0.006, 10); fingers.scale.set(1.05, 0.95, 0.72); fore.add(fingers);
    const thumb = ball(0.026, skin, -s * 0.046, -0.335, 0.028, 8); thumb.scale.set(0.8, 1.25, 0.8); thumb.rotation.z = -s * 0.5; fore.add(thumb);
    arm.add(fore);
    arm.position.set(s * 0.275, 1.4, 0.01);
    arm.rotation.z = s * 0.1;
    bodyWrap.add(arm);
    arms.push({ arm, fore });
  }
  // rounded shoulders that blend the sleeves into the tee
  for (const s of [-1, 1]) {
    const shoulder = ball(0.105, tee, s * 0.2, 1.4, 0.0, 14); shoulder.scale.set(0.95, 0.82, 1.12); bodyWrap.add(shoulder);
  }

  // head
  const head = new THREE.Group();
  head.position.set(0, 1.63, 0.02);
  bodyWrap.add(head);
  const skull = ball(0.25, skin, 0, 0.005, -0.01, 24); skull.scale.set(0.96, 1.08, 0.98); head.add(skull);
  const faceBall = ball(0.238, skin, 0, -0.02, 0.06, 22); faceBall.scale.set(0.9, 1.0, 0.9); head.add(faceBall);
  const jaw = ball(0.15, skin, 0, -0.135, 0.06, 16); jaw.scale.set(1.0, 0.86, 0.95); head.add(jaw);
  // ears
  for (const s of [-1, 1]) { const ear = ball(0.05, skin, s * 0.232, -0.02, 0.0, 10); ear.scale.set(0.55, 1.15, 0.8); head.add(ear); }
  // the painted face plate
  const faceMat = std(0xffffff, { map: faceTex, transparent: true, roughness: 0.72, depthWrite: false });
  const facePlate = new THREE.Mesh(new THREE.SphereGeometry(0.262, 34, 26, Math.PI / 2 - 0.78, 1.56, 0.42, 1.22), faceMat);
  facePlate.position.set(0, -0.155, 0.07); facePlate.renderOrder = 2; head.add(facePlate);

  // hair: sleek centre-parted curtain cut — a flat bob silhouette to the jaw, two straight front
  // curtains falling from the parting over the ears to rounded tips at the jawline, glossy strands
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.27, 30, 20, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hairCap.position.set(0, 0.05, -0.02); hairCap.rotation.x = -0.4; hairCap.castShadow = true; head.add(hairCap);
  // the parting: a narrow pale line at the top centre
  const partLine = ball(0.016, std(0x6a5559, { roughness: 0.7 }), 0, 0.27, 0.075, 8);
  partLine.scale.set(0.5, 0.42, 2.0); partLine.rotation.x = -0.3; head.add(partLine);
  for (const s of [-1, 1]) {
    // top sweep curving from the parting over the temple
    const sweep = ball(0.086, hairMat, s * 0.102, 0.176, 0.168, 14);
    sweep.scale.set(1.24, 0.6, 0.58); sweep.rotation.z = s * -0.42; sweep.rotation.y = s * 0.26; head.add(sweep);
    const temple = ball(0.068, hairMat, s * 0.196, 0.105, 0.118, 12);
    temple.scale.set(0.78, 1.5, 0.62); temple.rotation.z = s * -0.12; head.add(temple);
    // long straight front curtain, covering the ear and ending at the jaw
    const curtain = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.27, 6, 12), hairMat);
    curtain.position.set(s * 0.204, -0.045, 0.088); curtain.rotation.z = s * 0.06; curtain.rotation.x = -0.03;
    curtain.scale.set(1, 1, 0.72); curtain.castShadow = true; head.add(curtain);
    const curtainTip = ball(0.058, hairMat, s * 0.222, -0.207, 0.084, 12);
    curtainTip.scale.set(0.94, 1.16, 0.72); head.add(curtainTip);
    // a thin inner wisp framing the cheek
    const wisp = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.11, 5, 8), hairMat);
    wisp.position.set(s * 0.168, -0.115, 0.182); wisp.rotation.z = s * 0.16; wisp.rotation.x = -0.1; head.add(wisp);
    // glossy strand highlights running down the curtain
    for (const [dx, dy, len, tilt] of [[0.012, 0.0, 0.23, 0.05], [-0.018, 0.03, 0.16, 0.12]]) {
      const strand = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, len, 4, 6), hairHi);
      strand.position.set(s * (0.212 + dx), 0.06 + dy - len * 0.5, 0.132); strand.rotation.z = s * tilt; strand.rotation.x = -0.14;
      head.add(strand);
    }
  }
  // back mass stopping at the nape (a flat bob, not shoulder length)
  const backHair = new THREE.Mesh(new THREE.CapsuleGeometry(0.158, 0.14, 6, 14), hairMat);
  backHair.position.set(0, -0.03, -0.125); backHair.scale.set(1.34, 1, 0.6); backHair.castShadow = true; head.add(backHair);
  for (const s of [-1, 1]) {
    const nape = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.14, 6, 10), hairMat);
    nape.position.set(s * 0.148, -0.1, -0.045); nape.rotation.z = s * 0.06; head.add(nape);
  }

  // thin round glasses with near-clear lenses and slim temples running back to the ears
  const frameMat = std(0xece5ee, { roughness: 0.32, metalness: 0.3 });
  const lensMat = std(0xf4fbff, { roughness: 0.06, metalness: 0.05, transparent: true, opacity: 0.2 });
  for (const s of [-1, 1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.0085, 7, 24), frameMat);
    ring.position.set(s * 0.096, -0.032, 0.318); ring.rotation.y = s * 0.2; ring.scale.set(1.04, 1, 1);
    head.add(ring);
    const pane = new THREE.Mesh(new THREE.CircleGeometry(0.06, 20), lensMat);
    pane.position.set(s * 0.096, -0.032, 0.316); pane.rotation.y = s * 0.2; pane.scale.set(1.04, 1, 1);
    head.add(pane);
    head.add(box(0.011, 0.011, 0.34, frameMat, s * 0.226, -0.03, 0.152, s * -0.4));   // temple arm
    head.add(ball(0.016, frameMat, s * 0.104, -0.03, 0.327, 8));                        // hinge blob
  }
  head.add(box(0.058, 0.011, 0.011, frameMat, 0, -0.022, 0.334));                       // bridge

  const shadow = blobShadow(0.62);
  g.add(shadow);

  return { group: g, bodyWrap, head, arms, legs };
}

/* Noya — the day-2 visitor. A cute girl in a Kuromi-inspired outfit: black jester hood with two
   long pointed tips and pink pom-poms, a pink skull emblem on the forehead, lilac hair peeking
   out, a black-and-purple dress with a pink frilled hem, striped stockings, pink boots, and a
   ribboned box of heart chocolates she holds out in front of her. Same rig layout as Danny
   (legs / bodyWrap / head / arms) plus a skirt, wobbling hood tips and the chocolate box. */
function buildNoya() {
  const g = new THREE.Group();
  const hoodC = std(0x241b2e, { roughness: 0.86 });
  const hoodHi = std(0x3d2c55, { roughness: 0.7 });
  const purple = std(0x7f51c9, { roughness: 0.8 });
  const purpleDeep = std(0x55318f, { roughness: 0.84 });
  const pink = std(0xff79b8, { roughness: 0.72 });
  const pinkDeep = std(0xf24f9c, { roughness: 0.72 });
  const pinkSoft = std(0xffc2de, { roughness: 0.8 });
  const white = std(0xfff6fb, { roughness: 0.78 });
  const skin = std(0xffe3d4, { roughness: 0.88 });
  const hair = std(0xf4b3e0, { roughness: 0.68 });
  const hairHi = std(0xffd9f0, { roughness: 0.5 });
  const stripeA = std(0x2c2139, { roughness: 0.88 });
  const stripeB = std(0x7f51c9, { roughness: 0.86 });

  // painted face: huge sparkly violet eyes, rosy cheeks and a tiny happy smile
  const faceTex = canvasTex('noya-face-tex', 256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const cx = w / 2;
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const s of [-1, 1]) {
      const bx = cx + s * 78, by = 170;
      const bg = c.createRadialGradient(bx, by, 2, bx, by, 32);
      bg.addColorStop(0, 'rgba(255,128,170,.5)'); bg.addColorStop(1, 'rgba(255,128,170,0)');
      c.fillStyle = bg; c.beginPath(); c.ellipse(bx, by, 32, 20, 0, 0, Math.PI * 2); c.fill();
    }
    for (const s of [-1, 1]) {
      const ex = cx + s * 54, ey = 136;
      c.fillStyle = '#fff8fc'; c.beginPath(); c.ellipse(ex, ey, 29, 31, 0, 0, Math.PI * 2); c.fill();
      const iris = c.createLinearGradient(0, ey - 24, 0, ey + 26);
      iris.addColorStop(0, '#5c2e9e'); iris.addColorStop(0.55, '#9a5be0'); iris.addColorStop(1, '#ff9ed0');
      c.fillStyle = iris; c.beginPath(); c.ellipse(ex + s * 1.5, ey + 2, 21, 25, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#2a1440'; c.beginPath(); c.ellipse(ex + s * 1.5, ey + 1, 10, 14, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ex - 7, ey - 9, 7, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(ex + 8, ey + 10, 3.6, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(ex - 2, ey + 15, 2.2, 0, Math.PI * 2); c.fill();
      // thick eyelashes sweeping out at the corners
      c.strokeStyle = '#24162e'; c.lineWidth = 8;
      c.beginPath(); c.moveTo(ex - s * 30, ey - 4); c.quadraticCurveTo(ex, ey - 38, ex + s * 30, ey - 6); c.stroke();
      c.lineWidth = 5;
      c.beginPath(); c.moveTo(ex + s * 27, ey - 9); c.lineTo(ex + s * 39, ey - 19); c.stroke();
      c.beginPath(); c.moveTo(ex + s * 22, ey - 20); c.lineTo(ex + s * 30, ey - 32); c.stroke();
      // brow
      c.strokeStyle = 'rgba(180,96,150,.75)'; c.lineWidth = 5;
      c.beginPath(); c.moveTo(ex - 20, ey - 48); c.quadraticCurveTo(ex, ey - 55, ex + 20, ey - 48); c.stroke();
    }
    // tiny nose and open happy smile
    c.strokeStyle = 'rgba(214,132,132,.7)'; c.lineWidth = 3.5;
    c.beginPath(); c.moveTo(cx, 172); c.quadraticCurveTo(cx + 5, 180, cx - 2, 183); c.stroke();
    c.fillStyle = '#b8496c'; c.beginPath(); c.moveTo(cx - 24, 198); c.quadraticCurveTo(cx, 202, cx + 24, 198); c.quadraticCurveTo(cx + 14, 224, cx, 224); c.quadraticCurveTo(cx - 14, 224, cx - 24, 198); c.fill();
    c.fillStyle = '#ff9ab8'; c.beginPath(); c.ellipse(cx, 215, 11, 6, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(cx - 8, 202, 9, 3, -0.2, 0, Math.PI * 2); c.fill();
  });

  // skirt material needs both faces (open bell mesh)
  const skirtMat = std(0x7f51c9, { roughness: 0.78 }); skirtMat.side = THREE.DoubleSide;
  const peplumMat = std(0x241b2e, { roughness: 0.86 }); peplumMat.side = THREE.DoubleSide;

  const bodyWrap = new THREE.Group();
  g.add(bodyWrap);

  // ---- legs: striped stockings, pink boots, pivot at y = 0.86 ----
  const legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group();
    leg.add(cyl(0.072, 0.064, 0.42, stripeA, 0, -0.21, 0, 16));
    for (const y of [-0.09, -0.2, -0.31]) leg.add(cyl(0.07, 0.068, 0.045, stripeB, 0, y, 0, 16));
    leg.add(new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.018, 6, 16), pink).translateY(-0.405).rotateX(Math.PI / 2));
    leg.add(ball(0.066, stripeA, 0, -0.425, 0, 12));                            // knee
    // boot: cuff, shaft, rounded toe, heart charm and a dark sole
    leg.add(new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.026, 8, 18), white).translateY(-0.46).rotateX(Math.PI / 2));
    leg.add(cyl(0.08, 0.09, 0.22, pink, 0, -0.57, 0.004, 16));
    leg.add(box(0.03, 0.06, 0.02, pinkSoft, 0, -0.545, 0.088));                 // little boot strap
    const toe = ball(0.092, pink, 0, -0.752, 0.078, 16); toe.scale.set(1.02, 0.66, 1.55); leg.add(toe);
    const tip = ball(0.062, pinkSoft, 0, -0.742, 0.166, 12); tip.scale.set(0.9, 0.62, 0.9); leg.add(tip);
    // stitched heart on the toe of each boot
    for (const d of [-1, 1]) { const lobe = ball(0.016, pinkDeep, d * 0.013, -0.728, 0.218, 8); lobe.scale.set(1, 1, 0.6); leg.add(lobe); }
    const heartPt = cone(0.02, 0.03, pinkDeep, 0, -0.74, 0.22, 8); heartPt.rotation.x = Math.PI; heartPt.scale.set(1, 1, 0.6); leg.add(heartPt);
    leg.add(box(0.17, 0.05, 0.3, white, 0, -0.792, 0.062));                     // chunky white midsole
    leg.add(box(0.176, 0.034, 0.306, hoodC, 0, -0.827, 0.062));                 // dark sole (bottom ≈ -0.844)
    for (const d of [-1, 1]) leg.add(ball(0.034, white, d * 0.06, -0.52, 0.082, 8)); // bow loops on the cuff
    leg.add(ball(0.02, pinkDeep, 0, -0.52, 0.094, 8));
    leg.position.set(s * 0.108, 0.86, 0);
    bodyWrap.add(leg);
    legs.push(leg);
  }
  // little white bloomers peeking under the skirt
  const bloomers = ball(0.24, white, 0, 0.83, 0.0, 18); bloomers.scale.set(1.08, 0.5, 0.95); bodyWrap.add(bloomers);

  // ---- skirt: purple bell with a black scalloped peplum, pink frilled hem and a heart buckle ----
  const skirt = new THREE.Group();
  skirt.position.set(0, 0.98, 0);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.35, 0.38, 26, 1, true), skirtMat);
  bell.position.y = -0.16; bell.castShadow = true; skirt.add(bell);
  const peplum = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.385, 0.15, 26, 1, true), peplumMat);
  peplum.position.y = -0.315; peplum.castShadow = true; skirt.add(peplum);
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.375, 0.026, 8, 34), pink);
  hem.rotation.x = Math.PI / 2; hem.position.y = -0.385; hem.castShadow = true; skirt.add(hem);
  // pink ribbon panels down the front and a white frill at the waist
  for (const a of [-0.42, 0, 0.42]) {
    const panel = box(0.05, 0.34, 0.02, a === 0 ? pink : pinkSoft, Math.sin(a) * 0.245, -0.17, Math.cos(a) * 0.245, a);
    panel.rotation.x = 0.2; skirt.add(panel);
  }
  const ready = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.034, 8, 26), pinkSoft);
  ready.rotation.x = Math.PI / 2; ready.position.y = 0.028; skirt.add(ready);
  // little heart buckle at the waist
  for (const d of [-1, 1]) { const lobe = ball(0.034, pink, d * 0.026, -0.004, 0.176, 10); lobe.scale.set(1, 1, 0.55); skirt.add(lobe); }
  const hpt = cone(0.045, 0.065, pink, 0, -0.04, 0.178, 10); hpt.rotation.x = Math.PI; hpt.scale.set(1, 1, 0.5); skirt.add(hpt);
  // knife pleats all around the bell: alternating light and deep violet panels that catch the light as she walks
  const pleatA = std(0x9a6fe2, { roughness: 0.72 }); const pleatB = std(0x6841ad, { roughness: 0.78 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const pleat = new THREE.Group(); pleat.rotation.y = a;
    const strip = box(0.024, 0.3, 0.016, i % 2 ? pleatA : pleatB, 0, -0.085, 0.213);
    strip.rotation.x = -0.45; pleat.add(strip);
    skirt.add(pleat);
  }
  // frilly scalloped ruffle around the hem: alternating pink and white bobbles peeking under the frill
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const bob = ball(0.034, i % 2 ? pinkSoft : white, Math.sin(a) * 0.385, -0.408, Math.cos(a) * 0.385, 10);
    bob.scale.set(0.95, 0.68, 0.72); bob.rotation.y = a; skirt.add(bob);
  }
  // little pink bows dotted around the peplum
  for (const a of [-2.35, -0.8, 0.8, 2.35]) {
    const bb = new THREE.Group(); bb.rotation.y = a; bb.position.set(0, -0.305, 0.305);
    for (const d of [-1, 1]) { const lp = ball(0.036, pinkDeep, d * 0.032, 0, 0.006, 8); lp.scale.set(1.1, 0.8, 0.5); lp.rotation.z = d * 0.3; bb.add(lp); }
    bb.add(ball(0.022, pinkSoft, 0, 0, 0.016, 8));
    skirt.add(bb);
  }
  // big satin bow at the back of the waist, with long tails that sway with the skirt
  const waistBow = new THREE.Group(); waistBow.position.set(0, 0.02, -0.19);
  for (const d of [-1, 1]) {
    const loop = ball(0.092, pinkDeep, d * 0.086, 0.02, -0.02, 12); loop.scale.set(1.18, 0.82, 0.46); loop.rotation.z = d * 0.3; waistBow.add(loop);
    const loopHi = ball(0.034, pinkSoft, d * 0.106, 0.046, -0.046, 8); loopHi.scale.set(1, 0.8, 0.5); waistBow.add(loopHi);
    const tail = ball(0.055, pinkDeep, d * 0.07, -0.11, -0.03, 10); tail.scale.set(0.7, 1.7, 0.4); tail.rotation.z = d * 0.34; waistBow.add(tail);
  }
  waistBow.add(ball(0.05, pink, 0, 0.012, -0.038, 10));
  skirt.add(waistBow);
  // two dangling gold belt charms on her hip: a little heart and a star on fine chains
  const charms = [];
  const goldMat = std(0xf6c95a, { roughness: 0.4, metalness: 0.35 });
  const mkCharm = (x, z, kind, len) => {
    const c = new THREE.Group(); c.position.set(x, 0.0, z);
    c.add(cyl(0.006, 0.006, len, goldMat, 0, -len / 2, 0, 6));
    if (kind === 'heart') {
      for (const d of [-1, 1]) { const lobe = ball(0.024, pink, d * 0.017, -len - 0.004, 0, 8); lobe.scale.set(1, 1, 0.6); c.add(lobe); }
      const pt = cone(0.03, 0.045, pink, 0, -len - 0.03, 0, 8); pt.rotation.x = Math.PI; pt.scale.set(1, 1, 0.6); c.add(pt);
    } else {
      const star = ball(0.026, goldMat, 0, -len - 0.014, 0, 8); star.scale.set(1, 1, 0.6); c.add(star);
      const starHi = ball(0.011, std(0xfff6d6, { roughness: 0.35, metalness: 0.2 }), 0, -len - 0.008, 0.016, 6); c.add(starHi);
    }
    skirt.add(c); charms.push(c);
  };
  mkCharm(-0.165, 0.065, 'heart', 0.11);
  mkCharm(-0.095, 0.148, 'star', 0.075);

  // dark inner disc so you never see up the skirt
  const under = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), std(0x2c2139, { roughness: 0.9 }));
  under.rotation.x = Math.PI / 2; under.position.y = -0.33; skirt.add(under);
  bodyWrap.add(skirt);

  // ---- torso: black bodice with a purple front panel, pink buttons and a collar bow ----
  const bodice = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.24, 8, 18), hoodC);
  bodice.position.set(0, 1.2, 0); bodice.scale.set(1, 1, 0.82); bodice.castShadow = true;
  bodyWrap.add(bodice);
  const front = new THREE.Mesh(new THREE.SphereGeometry(0.172, 20, 14, Math.PI / 2 - 0.55, 1.1, 0.75, 0.95), purple);
  front.position.set(0, 1.2, 0.005); front.scale.set(1, 1.12, 0.86); bodyWrap.add(front);
  for (let k = 0; k < 3; k++) bodyWrap.add(ball(0.024, pinkSoft, 0, 1.32 - k * 0.075, 0.152, 10));
  bodyWrap.add(new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.03, 8, 20), white).translateY(1.455).translateZ(0.006).rotateX(Math.PI / 2));
  // collar bow
  for (const d of [-1, 1]) { const loop = ball(0.055, pink, d * 0.062, 1.43, 0.128, 12); loop.scale.set(1.15, 0.75, 0.5); loop.rotation.z = d * 0.25; bodyWrap.add(loop); }
  bodyWrap.add(ball(0.032, pinkDeep, 0, 1.43, 0.15, 10));
  bodyWrap.add(cyl(0.055, 0.062, 0.14, skin, 0, 1.5, 0, 12));                      // neck

  // ---- arms: puff sleeves, long gloves, pink cuffs; arms[1] carries the chocolate box ----
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    const puff = ball(0.098, hoodC, 0, -0.02, 0, 14); puff.scale.set(1.05, 0.95, 1.05); arm.add(puff);
    arm.add(new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.02, 6, 16), purple).translateY(-0.1).rotateX(Math.PI / 2));
    arm.add(cyl(0.06, 0.054, 0.2, hoodC, 0, -0.13, 0, 14));
    const fore = new THREE.Group();
    fore.position.set(0, -0.22, 0);
    fore.add(ball(0.058, hoodC, 0, -0.01, 0, 10));
    fore.add(cyl(0.054, 0.047, 0.25, hoodC, 0, -0.125, 0, 14));
    fore.add(new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.022, 7, 16), pink).translateY(-0.205).rotateX(Math.PI / 2));
    fore.add(new THREE.Mesh(new THREE.TorusGeometry(0.047, 0.018, 7, 16), pinkSoft).translateY(-0.255).rotateX(Math.PI / 2));
    const hand = ball(0.052, skin, 0, -0.3, 0, 12); hand.scale.set(0.9, 1.05, 0.82); fore.add(hand);
    const thumb = ball(0.024, skin, -s * 0.042, -0.295, 0.03, 8); thumb.scale.set(0.8, 1.2, 0.8); fore.add(thumb);
    arm.add(fore);
    arm.position.set(s * 0.235, 1.37, 0.005);
    arm.rotation.z = s * 0.16;
    bodyWrap.add(arm);
    arms.push({ arm, fore });
  }
  for (const s of [-1, 1]) { const sh = ball(0.105, hoodC, s * 0.17, 1.38, 0.0, 14); sh.scale.set(0.95, 0.82, 1.05); bodyWrap.add(sh); }

  // ---- head ----
  const head = new THREE.Group();
  head.position.set(0, 1.6, 0.02);
  bodyWrap.add(head);
  const skull = ball(0.235, skin, 0, 0.0, 0.0, 24); skull.scale.set(0.96, 1.05, 0.96); head.add(skull);
  const jaw = ball(0.14, skin, 0, -0.13, 0.055, 16); jaw.scale.set(0.96, 0.86, 0.9); head.add(jaw);
  // lilac-pink hair peeking out: fringe wisps and two side locks
  for (const [hx, hy, hr] of [[-0.13, 0.115, 0.062], [-0.045, 0.14, 0.06], [0.05, 0.14, 0.06], [0.135, 0.115, 0.062]]) {
    const wisp = ball(hr, hair, hx, hy, 0.19, 12); wisp.scale.set(1.05, 0.8, 0.55); wisp.rotation.z = -hx * 1.2; head.add(wisp);
  }
  for (const s of [-1, 1]) {
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.19, 6, 12), hair);
    lock.position.set(s * 0.215, -0.13, 0.095); lock.rotation.z = s * 0.12; lock.scale.set(0.95, 1, 0.72); head.add(lock);
    const lockTip = ball(0.05, hair, s * 0.232, -0.27, 0.09, 10); lockTip.scale.set(0.95, 1.1, 0.72); head.add(lockTip);
    const shine = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.13, 4, 6), hairHi);
    shine.position.set(s * 0.224, -0.11, 0.132); shine.rotation.z = s * 0.12; head.add(shine);
  }
  // painted face plate
  const faceMat = std(0xffffff, { map: faceTex, transparent: true, roughness: 0.7, depthWrite: false });
  const facePlate = new THREE.Mesh(new THREE.SphereGeometry(0.246, 34, 26, Math.PI / 2 - 0.8, 1.6, 0.46, 1.2), faceMat);
  facePlate.position.set(0, -0.15, 0.058); facePlate.renderOrder = 2; head.add(facePlate);

  // ---- Kuromi hood: black back and top, face-framing flaps, pink skull, two jester tips with pom-poms ----
  const hoodBack = ball(0.29, hoodC, 0, 0.02, -0.075, 26); hoodBack.scale.set(1.03, 1.06, 0.92); head.add(hoodBack);
  const hoodTop = new THREE.Mesh(new THREE.SphereGeometry(0.3, 30, 18, 0, Math.PI * 2, 0, Math.PI * 0.42), hoodC);
  hoodTop.position.set(0, 0.02, -0.01); hoodTop.castShadow = true; head.add(hoodTop);
  for (const s of [-1, 1]) {
    const flap = ball(0.09, hoodC, s * 0.238, -0.075, 0.055, 14); flap.scale.set(0.62, 1.55, 0.95); head.add(flap);
    const curl = ball(0.055, hoodC, s * 0.222, -0.235, 0.1, 12); curl.scale.set(0.9, 0.75, 0.8); head.add(curl);
    const sheen = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.018, 6, 18, Math.PI * 0.5), hoodHi);
    sheen.position.set(0, 0.08, -0.02); sheen.rotation.set(Math.PI / 2, 0, s > 0 ? -0.5 : Math.PI - 0.5); head.add(sheen);
  }
  // scalloped white/purple trim framing the face
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.36;
    head.add(ball(0.042, i % 2 ? pinkSoft : purple, Math.sin(a) * 0.245, 0.088 + Math.cos(a) * 0.075, Math.cos(a) * 0.17 + 0.075, 10));
  }
  // pink skull emblem on the forehead
  const skullBadge = new THREE.Group();
  skullBadge.position.set(0, 0.205, 0.238); skullBadge.rotation.x = -0.38;
  const skullDome = ball(0.065, pink, 0, 0, 0, 16); skullDome.scale.set(1, 0.92, 0.42); skullBadge.add(skullDome);
  const skullJaw = box(0.062, 0.034, 0.028, pink, 0, -0.055, 0.002); skullBadge.add(skullJaw);
  for (const d of [-1, 1]) {
    const eye = ball(0.018, hoodC, d * 0.026, 0.004, 0.026, 10); eye.scale.set(0.85, 1.15, 0.5); skullBadge.add(eye);
    skullBadge.add(box(0.01, 0.022, 0.016, hoodC, d * 0.02, -0.058, 0.018));
  }
  const nose = ball(0.008, hoodC, 0, -0.022, 0.028, 8); nose.scale.set(1, 1.2, 0.5); skullBadge.add(nose);
  const bowL = ball(0.04, pinkDeep, -0.092, 0.05, -0.005, 10); bowL.scale.set(1.1, 0.8, 0.45); bowL.rotation.z = 0.4; skullBadge.add(bowL);
  const bowR = ball(0.04, pinkDeep, 0.092, 0.05, -0.005, 10); bowR.scale.set(1.1, 0.8, 0.45); bowR.rotation.z = -0.4; skullBadge.add(bowR);
  head.add(skullBadge);
  // two long jester tips
  const hoodTips = [];
  const poms = [];
  for (const s of [-1, 1]) {
    const tip = new THREE.Group();
    tip.position.set(s * 0.14, 0.235, -0.02);
    tip.rotation.z = -s * 0.78; tip.rotation.x = -0.12;
    tip.add(cyl(0.03, 0.085, 0.32, hoodC, 0, 0.13, 0, 12));
    const bend = new THREE.Group(); bend.position.set(0, 0.28, 0); bend.rotation.z = -s * 0.42; tip.add(bend);
    bend.add(cyl(0.018, 0.032, 0.2, hoodC, 0, 0.09, 0, 10));
    bend.add(new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.012, 6, 12), purple).translateY(0.005).rotateX(Math.PI / 2));
    const pom = ball(0.062, pink, 0, 0.215, 0, 14); pom.scale.set(1, 0.95, 1); bend.add(pom);
    const pomHi = ball(0.02, pinkSoft, -0.022, 0.238, 0.03, 8); bend.add(pomHi);
    head.add(tip);
    hoodTips.push(tip); poms.push(pom);
  }

  // ---- heart-chocolate box prop, held in front by the right-hand arm (arms[1]) ----
  const boxG = new THREE.Group();
  boxG.position.set(0, -0.33, 0.11); boxG.rotation.x = -0.55;
  const boxOuter = box(0.24, 0.075, 0.17, purple, 0, 0, 0); boxG.add(boxOuter);
  boxG.add(box(0.215, 0.03, 0.145, std(0xfff1f7, { roughness: 0.85 }), 0, 0.04, 0));
  // open lid tilted back
  const lid = new THREE.Group(); lid.position.set(0, 0.055, -0.08); lid.rotation.x = -0.9;
  lid.add(box(0.242, 0.03, 0.172, pinkDeep, 0, 0, -0.086));
  lid.add(box(0.07, 0.036, 0.18, pinkSoft, 0, 0, -0.086));
  boxG.add(lid);
  // six little heart chocolates in two rows
  const chocMats = [std(0x7a4632, { roughness: 0.5 }), std(0xf58cbb, { roughness: 0.5 }), std(0xfff2f6, { roughness: 0.55 }), std(0xa968d6, { roughness: 0.5 })];
  for (let i = 0; i < 6; i++) {
    const cx = (i % 3 - 1) * 0.066, cz = (Math.floor(i / 3) - 0.5) * 0.062;
    const hm = chocMats[i % chocMats.length];
    for (const d of [-1, 1]) { const lobe = ball(0.022, hm, cx + d * 0.017, 0.066, cz, 10); lobe.scale.set(1, 0.8, 1.1); boxG.add(lobe); }
    const pt = ball(0.022, hm, cx, 0.06, cz + 0.018, 10); pt.scale.set(1.2, 0.75, 1.1); boxG.add(pt);
  }
  // pink ribbon bow on the front of the box
  for (const d of [-1, 1]) { const lp = ball(0.032, pink, d * 0.036, 0.0, 0.092, 10); lp.scale.set(1.1, 0.8, 0.5); boxG.add(lp); }
  boxG.add(ball(0.02, pinkSoft, 0, 0.0, 0.102, 8));
  arms[1].fore.add(boxG);

  const shadow = blobShadow(0.66);
  g.add(shadow);

  return { group: g, bodyWrap, head, arms, legs, skirt, hoodTips, poms, box: boxG, charms, heightY: 1.32 };
}

/* ---------------- main API ---------------- */

export function createDiorama(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2a1826);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  // Camera rig: each room has a reference orbit spot (camRoom) around its framing centre (camHome);
  // the live look-at point (camTarget) follows Rin wherever she goes, so the camera keeps her in view.
  const camRoom = new THREE.Vector3(7.7, 9.3, 10.6);
  const camHome = new THREE.Vector3(0, 0.5, -0.35);
  const camTarget = camHome.clone();
  camera.position.copy(camRoom);
  camera.lookAt(camTarget);

  // Orbit camera: the room can be dragged round to any side, tilted and zoomed.
  const view = { yaw: 0, pitch: 0, zoom: 1 };
  const camWant = new THREE.Vector3();
  const camOffset = new THREE.Vector3();

  // ---- handheld phone view: when Rin opens her phone (or the camera) the camera eases from the orbit
  // view into her first-person eyes while her Kuromi-cased phone is lifted into the bottom of the frame.
  // kind: null (put away) | 'messages' (read the phone in hand) | 'camera' (rear camera looking ahead)
  //       | 'camera-selfie' (the view swings round in front of Rin, who holds her phone up for a selfie).
  const hand = { kind: null, want: 0, open: 0, selfieWant: 0, selfie: 0, yaw: 0, pitch: 0 };
  const PHONE_W = 0.215, PHONE_H = 0.215 * (700 / 390), PHONE_T = 0.022;   // front face matches the 390×700 phone shell
  const phoneRig = new THREE.Group();
  phoneRig.visible = false;
  let phoneScr = null, vfTexRef = null;                     // the rig's screen mesh + its idle viewfinder texture
  {
    const caseM = std(0x5d3f84, { roughness: 0.5 });
    const bumpM = std(0xeadcf7, { roughness: 0.6 });
    const bezelM = std(0x231b2e, { roughness: 0.4 });
    const pomM = std(0xff7fb4, { roughness: 0.55 });
    phoneRig.add(box(PHONE_W, PHONE_H, PHONE_T, caseM, 0, 0, 0));
    phoneRig.add(box(PHONE_W + 0.014, 0.052, PHONE_T + 0.01, bumpM, 0, PHONE_H / 2 - 0.008, 0));      // lavender top bumper
    phoneRig.add(box(PHONE_W + 0.014, 0.052, PHONE_T + 0.01, bumpM, 0, -PHONE_H / 2 + 0.008, 0));    // and bottom bumper
    phoneRig.add(box(0.05, 0.09, PHONE_T + 0.01, bumpM, -PHONE_W / 2 + 0.002, 0.08, 0));             // side button strip
    phoneRig.add(box(PHONE_W, PHONE_H, 0.008, bezelM, 0, 0, PHONE_T / 2 + 0.002));                   // dark bezel
    for (const s of [-1, 1]) phoneRig.add(ball(0.027, pomM, s * 0.06, PHONE_H / 2 + 0.02, -0.004, 10)); // Kuromi-style pom-poms
    // screen: a softly glowing viewfinder drawn on a canvas (the real phone UI is the DOM overlay mapped on top)
    const vfTex = canvasTex('phone-viewfinder', 256, 460, (c, w, h) => {
      const grd = c.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#33264a'); grd.addColorStop(0.55, '#5a4173'); grd.addColorStop(1, '#221a33');
      c.fillStyle = grd; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.arc(w / 2, h * 0.46, 78, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.88)'; c.lineWidth = 7; c.lineCap = 'round';
      const mx = 34, my = 40, L = 34, cy = h * 0.46;
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const px = w / 2 + sx * (w / 2 - mx), py = cy + sy * (h * 0.38 - my);
        c.beginPath(); c.moveTo(px - sx * L, py); c.lineTo(px, py); c.lineTo(px, py - sy * L); c.stroke();
      }
      c.fillStyle = '#ff6f95'; c.beginPath(); c.arc(w / 2, cy, 9, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 4; c.beginPath(); c.arc(w / 2, cy, 30, 0, Math.PI * 2); c.stroke();
    });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(PHONE_W - 0.02, PHONE_H - 0.028), new THREE.MeshBasicMaterial({ map: vfTex }));
    scr.position.set(0, 0, PHONE_T / 2 + 0.007);
    phoneRig.add(scr);
    phoneScr = scr; vfTexRef = vfTex;
    // the hand holding the phone grips it by the edges, never across the screen: palm cupped behind the
    // lower-right corner, four fingertips curling round the right edge from the back (they poke just past
    // the bezel, clear of the glass), the thumb resting along the left edge, and the sleeve running down out of frame
    const skinM = std(0xf3c8b8, { roughness: 0.82 });
    const sleeveM = std(0xffb7d2, { roughness: 0.9 });
    const edgeR = PHONE_W / 2, edgeL = -PHONE_W / 2;
    const palm = ball(0.05, skinM, edgeR + 0.03, -PHONE_H / 2 + 0.11, -0.036, 14); palm.scale.set(0.8, 1.2, 0.62); phoneRig.add(palm);
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.024, 5, 10), skinM);
      f.position.set(edgeR + 0.0135, 0.108 - i * 0.06, -0.003);        // x: just outside the glass; z: wraps from behind round to the front
      f.rotation.x = Math.PI / 2; f.rotation.z = (i - 1.5) * 0.05;
      phoneRig.add(f);
    }
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.07, 5, 10), skinM);
    thumb.position.set(edgeL - 0.0125, -PHONE_H / 2 + 0.115, -0.002); thumb.rotation.x = Math.PI / 2; thumb.rotation.z = 0.06; phoneRig.add(thumb);
    const thenar = ball(0.032, skinM, edgeL - 0.02, -PHONE_H / 2 + 0.06, -0.03, 10); thenar.scale.set(0.8, 1.1, 0.7); phoneRig.add(thenar);
    const wrist = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.36, 6, 12), sleeveM);
    wrist.position.set(edgeR + 0.085, -PHONE_H / 2 - 0.2, -0.085); wrist.rotation.z = 0.32; wrist.rotation.x = 0.34; phoneRig.add(wrist);
  }
  scene.add(phoneRig);

  // ---- live camera preview: the phone's screen is a little render target.
  //      'rear' = the room ahead, seen from the back of the phone and rendered widescreen to suit the sideways phone.
  //      'selfie' = what her front camera sees: Rin in the middle of the frame with the room around her.
  let previewMode = '';                      // '' | 'rear' | 'selfie' — what the phone's screen is showing right now
  const previewCam = new THREE.PerspectiveCamera(60, 16 / 9, 0.04, 80);
  const PREVIEW_SIZE = { rear: [596, 324], selfie: [390, 700] };    // rear: widescreen like the sideways phone's glass
  let lastShot = null;                                              // { mode, w, h } of the most recent capture()
  const SCREEN_W = PHONE_W - 0.02, SCREEN_H = PHONE_H - 0.028;       // the glass panel on the rig's front
  const previewRTs = {};                     // one render target per mode, created on first use (needs the renderer)
  const screenDarkM = new THREE.MeshBasicMaterial({ color: 0x171122 });   // blank glass while the phone app is mapped on top
  function previewTarget(mode) {
    if (!previewRTs[mode]) {
      const [w, h] = PREVIEW_SIZE[mode];
      const rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });
      rt.texture.center.set(0.5, 0.5);
      rt.texture.rotation = mode === 'rear' ? Math.PI / 2 : 0;      // the sideways phone: turn the widescreen picture upright on its glass
      previewRTs[mode] = rt;
    }
    return previewRTs[mode];
  }
  // which live camera, if any, the phone's screen should be showing right now
  function previewModeNow() {
    if (hand.open <= 0.3) return '';
    if (hand.kind === 'camera') return 'rear';
    if (hand.kind === 'camera-selfie') return 'selfie';
    return '';
  }
  // the live preview camera for a mode: 'rear' sits on the phone's back looking out; 'selfie' is arm's length
  // in front of Rin (a touch above eye level, a little to her right) looking back at her with the room around her
  function aimPreviewCam(mode) {
    const rp = danai.group.position, ry = danai.group.rotation.y;
    const fx = Math.sin(ry), fz = Math.cos(ry);          // the way Rin is facing
    if (mode === 'rear') {
      phoneRig.updateMatrixWorld(true);
      _v.set(0, PHONE_H * 0.08, -PHONE_T / 2 - 0.02).applyMatrix4(phoneRig.matrixWorld);
      _v2.set(0, 0, -1).transformDirection(phoneRig.matrixWorld);
      previewCam.up.set(0, 1, 0);
      previewCam.position.copy(_v);
      previewCam.lookAt(_v.x + _v2.x, _v.y + _v2.y, _v.z + _v2.z);
      previewCam.fov = 58;
    } else {
      previewCam.up.set(0, 1, 0);
      previewCam.position.set(rp.x + fx * 1.08 + fz * 0.14, rp.y + 1.55, rp.z + fz * 1.08 - fx * 0.14);
      previewCam.lookAt(rp.x, rp.y + 1.38, rp.z);
      previewCam.fov = 66;
    }
    previewCam.aspect = PREVIEW_SIZE[mode][0] / PREVIEW_SIZE[mode][1];
    previewCam.updateProjectionMatrix();
  }
  // renders the live view of `mode` into its render target, never filming the phone that is filming
  // (nor, for the selfie camera, the phone in Rin's raised hand)
  function renderPreview(mode) {
    const rt = previewTarget(mode);
    scene.updateMatrixWorld();
    aimPreviewCam(mode);
    const rigWas = phoneRig.visible; phoneRig.visible = false;
    const pp = danai.props.phone, ppWas = pp ? pp.visible : false; if (pp && mode === 'selfie') pp.visible = false;
    const tgtWas = renderer.getRenderTarget();
    renderer.setRenderTarget(rt);
    renderer.render(scene, previewCam);
    renderer.setRenderTarget(tgtWas);
    if (pp) pp.visible = ppWas;
    phoneRig.visible = rigWas;
    return rt;
  }
  // 'live' = the held phone's glass shows the camera preview; 'messages' = blank glass (the phone app sits on it);
  // 'idle' = the softly drawn viewfinder. Rin's own raised phone (selfie) shows the selfie preview on its screen too.
  function setPhoneScreenMode(mode) {
    if (!phoneScr) return;
    if (!phoneScr.userData.vfMat) phoneScr.userData.vfMat = phoneScr.material;
    const vfMat = phoneScr.userData.vfMat;
    const live = mode === 'rear' || mode === 'selfie';
    const tex = live ? previewTarget(mode).texture : null;
    if (live) {
      if (phoneScr.material !== vfMat) phoneScr.material = vfMat;
      if (vfMat.map !== tex) { vfMat.map = tex; vfMat.needsUpdate = true; }
    } else if (mode === 'messages') {
      if (phoneScr.material !== screenDarkM) phoneScr.material = screenDarkM;
    } else {
      if (phoneScr.material !== vfMat) phoneScr.material = vfMat;
      if (vfMat.map !== vfTexRef) { vfMat.map = vfTexRef; vfMat.needsUpdate = true; }
    }
    const ps = danai.props.phoneScreen;
    if (ps) {
      const m = ps.material;
      if (live && mode === 'selfie') {
        if (m.map !== tex) {
          m.map = tex; m.emissiveMap = tex; m.color.set(0xffffff); m.emissive.set(0xffffff); m.emissiveIntensity = 0.9;
          m.roughness = 1; m.needsUpdate = true;
        }
      } else if (m.map || m.emissiveMap) {
        m.map = null; m.emissiveMap = null; m.color.set(0xdff2ff); m.emissive.set(0xbfe4ff); m.emissiveIntensity = 0.55;
        m.roughness = 0.3; m.needsUpdate = true;
      }
    }
  }
  function updatePhonePreview() {
    const mode = previewModeNow();
    if (mode !== previewMode) { previewMode = mode; setPhoneScreenMode(mode); }
    if (!mode) return;
    renderPreview(mode);
    setPhoneScreenMode(mode);        // rebind in case the render target or camera was only just created
  }
  // the photo the phone's camera just took: exactly what is showing on its screen (the live preview camera's view),
  // drawn through the main canvas so it has the same tone mapping and colour as the preview
  function capturePreview(mode, quality, maxWidth) {
    const [pw, ph] = PREVIEW_SIZE[mode];
    const aspect = pw / ph;
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(1, rect.width), cssH = Math.max(1, rect.height);
    let vw = cssW, vh = cssW / aspect;                       // the biggest region of the canvas with the photo's shape
    if (vh > cssH) { vh = cssH; vw = cssH * aspect; }
    scene.updateMatrixWorld();
    aimPreviewCam(mode);
    const rigWas = phoneRig.visible; phoneRig.visible = false;
    const pp = danai.props.phone, ppWas = pp ? pp.visible : false; if (pp && mode === 'selfie') pp.visible = false;
    const vpWas = new THREE.Vector4(); renderer.getViewport(vpWas);
    renderer.setScissorTest(true);                           // draw only into the bottom-left vw×vh corner of the canvas
    renderer.setViewport(0, 0, vw, vh);
    renderer.setScissor(0, 0, vw, vh);
    renderer.render(scene, previewCam);
    renderer.setScissorTest(false);
    renderer.setViewport(vpWas);
    if (pp) pp.visible = ppWas;
    phoneRig.visible = rigWas;
    const dpr = renderer.getPixelRatio();
    const sw = vw * dpr, sh = vh * dpr;
    const maxH = Math.round(maxWidth * 1.42);
    const scale = Math.min(1, maxWidth / sw, maxH / sh);
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round(sw * scale)); out.height = Math.max(1, Math.round(sh * scale));
    out.getContext('2d').drawImage(canvas, 0, canvas.height - sh, sw, sh, 0, 0, out.width, out.height);
    renderer.render(scene, camera);                          // put the room view back on the canvas straight away
    lastShot = { mode, w: out.width, h: out.height };
    return out.toDataURL('image/jpeg', quality);
  }

  const _up = new THREE.Vector3(0, 1, 0);
  const _camLook = camTarget.clone();
  const _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
  const _anchors = {
    fpPos: new THREE.Vector3(), fpLook: new THREE.Vector3(),
    selfPos: new THREE.Vector3(), selfLook: new THREE.Vector3(),
    right: new THREE.Vector3(), fwd: new THREE.Vector3(),
  };
  function smoothK(x) { x = clampNum(x, 0, 1); return x * x * (3 - 2 * x); }
  // where the first-person eye sits (just in front of Rin's face, looking where she faces + the player's glance)
  // and where the selfie camera swings to (in front of her, looking back at her face)
  function phoneAnchors(out) {
    const rp = danai.group.position, ry = danai.group.rotation.y;
    const fx = Math.sin(ry), fz = Math.cos(ry);
    const lim = HALF - 0.42;
    out.fpPos.set(clampNum(rp.x + fx * 0.34, -lim, lim), rp.y + 1.47, clampNum(rp.z + fz * 0.34, -lim, lim));
    const ly = ry + hand.yaw, lx = Math.sin(ly), lz = Math.cos(ly);
    out.fpLook.set(rp.x + lx * 3.4, rp.y + 1.3 + hand.pitch * 2.4, rp.z + lz * 3.4);
    out.selfPos.set(clampNum(rp.x + fx * 1.72, -lim, lim), rp.y + 1.42, clampNum(rp.z + fz * 1.72, -lim, lim));
    out.selfLook.set(rp.x, rp.y + 1.42, rp.z);
    out.right.set(fz, 0, -fx); out.fwd.set(fx, 0, fz);
  }

  // lights
  const hemi = new THREE.HemisphereLight(0xffe9c9, 0x6b4a3a, 0.85);
  scene.add(hemi);
  const ambient = new THREE.AmbientLight(0xfff0dc, 0.35);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xfff0d0, 2.1);
  sun.position.set(4.5, 9.5, 6.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -8; sun.shadow.camera.right = 8;
  sun.shadow.camera.top = 8; sun.shadow.camera.bottom = -8;
  sun.shadow.camera.near = 0.5; sun.shadow.camera.far = 40;
  sun.shadow.bias = -0.0008;
  scene.add(sun);
  const windowLight = new THREE.DirectionalLight(0xcfe4ff, 0.5);
  windowLight.position.set(-5, 5, -6);
  scene.add(windowLight);

  const roomHolder = new THREE.Group();
  scene.add(roomHolder);

  let currentRoom = null;
  let roomData = null;
  let phase = 'day';
  let lampOn = true;
  let fairyOn = true;
  let vinylSpin = 0;
  let roomToken = 0;
  // dancing to the gramophone: Mochi and Rin twirl together on the living-room rug while the record plays.
  // The dance stops the moment the music does, someone leaves the room, Mochi is picked up / chased,
  // or the player walks Rin away or asks her to do something; it picks up again by itself afterwards.
  let danceOn = false;
  let danceT0 = 0;
  let danceHoldUntil = 0;
  let catPetLockUntil = 0;      // while > now Mochi stays put and purrs for whoever is petting him

  // ---- Secret Room band: Rin on guitar, Danny on drums, Noya dancing out front, Mochi and his pals
  //      bopping on the side stage. Driven by the song clock the app passes in (bandTimeFn) and the
  //      per-beat accents measured from the track (bandMap, from analyzeBand in bandbeat.js). ----
  const BAND_SPOT = {
    rin: { x: -1.55, z: -0.45, ry: 0.34 },
    danny: { x: 0.55, y: -0.05, z: -2.95 },
    noya: { x: 0.95, z: 1.95, ry: -0.28 },
    cat: { x: 3.70, z: 0.46, ry: -0.16 },
  };
  // Rin's guitar, held across her body: the neck points up to her left (+x), the body rests by her right hip
  const BAND_GUITAR = { x: 0.02, y: 1.02, z: 0.29, rx: -0.16, ry: 0.1, rz: -1.02, s: 0.82 };
  let bandOn = false;
  let bandEnded = false;        // the song has finished: cast holds a relaxed after-show pose until Exit
  let bandTimeFn = null;        // () => seconds into the song
  let bandMap = null;           // accent table from analyzeBand()
  let bandLastI = -1, bandLastPart = '';
  let bandT = 0, bandBeat = bandAt(0, null), bandClock = 0, bandSeed = 0;
  let bandGuitar = null;        // Rin's own Kuromi Strat (built on first use, hung on her body)
  let bandSticks = null;        // Danny's drumsticks [{ mesh, rest, tip }]
  let bandLift = 0;             // 0..1 eased "band is on stage" weight
  let bandParty = 0;            // 0..1 eased party-light weight
  let bandFlare = 0;            // extra flash on the big downbeats
  let bandHold = 0;             // smoothed "hold the pose" weight so stopping the band eases back
  let bandSpin = 0, bandGroove = 0, bandNoyaYaw = 0, bandNoyaPos = { x: BAND_SPOT.noya.x, z: BAND_SPOT.noya.z };
  let bandNoyaSpin = 0, bandNoyaSpinV = 0;
  let bandNoyaMove = 0, bandNoyaBar = -1;      // Noya's current dance move and the 8-beat bar it was chosen for
  let bandFretY = 0.56;                        // where the fretting hand sits along the neck (guitar-local y)
  let bandStrum = 0;                           // strumming-hand height (guitar-local y) right now, for the smoke test
  let bandCatTwirl = 0, bandCatTwirlTo = 0, bandCatBar = -1;   // Mochi's eased twirl on the rug
  const bandHit = { kick: 0, snare: 0, hat: 0, crash: 0, ride: 0, tomR: 0, tomL: 0, floor: 0, strum: 0, off: 0, loud: 0 };
  const bandPetHop = [0, 0, 0, 0];
  const bandPetSeed = [0.35, 2.3, 4.1, 5.5];

  const cat = buildCat(CAT_DEFAULT_LOOK);
  cat.group.position.set(0.2, 0, 0.6);
  scene.add(cat.group);

  const danai = buildDanai();
  danai.group.position.set(-2.4, 0, 1.4);
  danai.group.rotation.y = 0.4;
  scene.add(danai.group);

  /* ---- Visitors: Danny (day 1) and Noya (day 2). Both only ever come into the living room and
     live at scene level so they survive room swaps. One generic rig drives each of them. ---- */
  const figurineHolder = new THREE.Group();
  scene.add(figurineHolder);
  let kuromiSpot = null;          // { room, x, z } where the player put Danny's gift (3D floor coords)
  let placedFigurine = null;      // the mesh currently on show in the room, if any
  /* Each visitor gets the same little state machine: 'hidden' | 'enter' | 'play' | 'talk' | 'leave'. */
  const VISITOR_DOOR = { x: -4.5, z: 2.9 };
  function makeVisitorRig(key, model, cfg, pet) {
    model.group.visible = false;
    model.group.position.set(cfg.wait.x, 0, cfg.wait.z);
    model.group.rotation.y = 0.25;
    scene.add(model.group);
    if (pet) { pet.group.visible = false; scene.add(pet.group); }
    // a little floating heart that pops up while the visiting animal and Mochi play together
    const petHeart = buildHeart(0.17, std(0xff6fa8, { roughness: 0.45, emissive: 0xff3f88, ei: 0.4 }));
    petHeart.visible = false;
    scene.add(petHeart);
    // three separate little hearts that drift up when the neighbour greets, pets or chats in the park
    // (kept apart from petHeart, which the pet-and-Mochi play logic owns)
    const parkHearts = [];
    for (let i = 0; i < 3; i++) {
      const hm = std(0xff6fa8, { roughness: 0.45, emissive: 0xff3f88, ei: 0.45, transparent: true, opacity: 0.9 });
      const h = buildHeart(0.075 + i * 0.014, hm);
      h.visible = false;
      scene.add(h);
      parkHearts.push(h);
    }
    return {
      key, model, cfg, pet: pet || null, petHeart, parkHearts,
      petPlay: { on: false, mode: '', step: 0, until: 0, ang: 0.4, dir: 1, nextNudge: 0 },
      mode: 'hidden',
      target: new THREE.Vector2(cfg.wait.x, cfg.wait.z),
      walkPhase: 0,
      petAt: 0,               // next time they reach out to pet Mochi while playing with him
      petUntil: 0,            // while > now their hand is busy fussing the cat
      talkUntil: 0,           // while > now they have stopped to chat with the player
      parkMode: false,        // true while they are the day's park encounter (stands at cfg.park)
      parkWaveUntil: 0,       // while > now they wave hello in the park
      parkPetUntil: 0,        // while > now they lean down to their animal in the park
      parkTalkUntil: 0,       // while > now they chat with Rin in the park
      parkCrouch: 0,          // 0..1 eased kneel while fussing their animal
      parkTalkW: 0,           // 0..1 eased talk weight
      parkWaveW: 0,           // 0..1 eased wave weight
      parkHeartsUntil: 0,     // hearts float up from the animal while > now
      parkIdleSeed: Math.random() * Math.PI * 2,   // phase offset for idle wandering
    };
  }
  // cfg: where they wait in the living room, how close they stand to Mochi, which arm waves
  // (0 / 1), for Noya which arm carries the chocolate box, and where they stand in the park.
  // Danny and Noya keep their own hand-built models; the other eight neighbours share buildChibi.
  const PARK_SPOT = { x: -1.1, z: 0.8 };
  const parkCfg = (wait) => ({ wait, bound: 3.9, petDist: 0.9, petReach: 1.3, screenY: 1.25, park: PARK_SPOT });
  const visitorRigs = {
    danny:  makeVisitorRig('danny', buildDanny(), { wait: { x: -1.75, z: 1.0 }, bound: 3.9, petDist: 0.92, petReach: 1.3, screenY: 1.2, waveArm: 1, boxArm: -1, park: PARK_SPOT, petSide: 0.72 }, buildPet('husky')),
    noya:   makeVisitorRig('noya', buildNoya(), { wait: { x: -0.95, z: 1.6 }, bound: 3.9, petDist: 0.88, petReach: 1.3, screenY: 1.32, waveArm: 0, boxArm: 1, park: { x: -1.2, z: 0.7 }, petSide: 0.74 }, buildPet('cheetah')),
    harry:  makeVisitorRig('harry', buildChibi(NEIGHBOUR_LOOKS.harry), parkCfg({ x: -1.2, z: 1.7 }), buildPet('uglydog')),
    bram:   makeVisitorRig('bram', buildChibi(NEIGHBOUR_LOOKS.bram), parkCfg({ x: -1.05, z: 1.55 }), buildPet('calico')),
    greta:  makeVisitorRig('greta', buildChibi(NEIGHBOUR_LOOKS.greta), parkCfg({ x: -1.05, z: 1.55 }), buildPet('raccoon')),
    tank:   makeVisitorRig('tank', buildChibi(NEIGHBOUR_LOOKS.tank), parkCfg({ x: -1.05, z: 1.55 }), buildPet('crocodile')),
    callum: makeVisitorRig('callum', buildChibi(NEIGHBOUR_LOOKS.callum), parkCfg({ x: -1.05, z: 1.55 }), buildPet('retriever')),
    winnie: makeVisitorRig('winnie', buildChibi(NEIGHBOUR_LOOKS.winnie), parkCfg({ x: -1.05, z: 1.55 }), buildPet('chihuahua')),
    marv:   makeVisitorRig('marv', buildChibi(NEIGHBOUR_LOOKS.marv), parkCfg({ x: -1.05, z: 1.55 }), buildPet('ghostcat')),
    priya:  makeVisitorRig('priya', buildChibi(NEIGHBOUR_LOOKS.priya), parkCfg({ x: -1.05, z: 1.55 }), buildPet('parrot')),
  };
  const VISITOR_KEYS = Object.keys(visitorRigs);
  const VISITOR_NAMES = { danny: 'Danny', noya: 'Noya', harry: 'Harry', bram: 'Bram', greta: 'Greta', tank: 'Tank', callum: 'Callum', winnie: 'Winnie', marv: 'Marv', priya: 'Priya' };
  function visitorRig(key) { return visitorRigs[key] || visitorRigs.danny; }

  /* Park encounters: the day's neighbour stands at the park spot with their animal beside them. */
  function mixNum(a, b, k) { return a + (b - a) * k; }
  function parkResetMood(r) {
    r.parkWaveUntil = 0; r.parkPetUntil = 0; r.parkTalkUntil = 0; r.parkHeartsUntil = 0;
    r.parkCrouch = 0; r.parkTalkW = 0; r.parkWaveW = 0;
    if (r.parkHearts) for (const h of r.parkHearts) h.visible = false;
  }
  function parkSetEncounter(key) {
    if (!key || !visitorRigs[key]) return false;
    const inPark = currentRoom === 'park';
    for (const k of VISITOR_KEYS) {
      const r = visitorRigs[k];
      if (k === key) continue;
      r.parkMode = false; parkResetMood(r);
      r.model.group.visible = false;
      if (r.pet) r.pet.group.visible = false;
      resetPetPlay(r);
    }
    const rig = visitorRigs[key];
    rig.mode = 'hidden'; rig.talkUntil = 0; rig.petUntil = 0; rig.petAt = 0;
    rig.parkMode = true; parkResetMood(rig);
    resetPetPlay(rig);
    const pk = rig.cfg.park || PARK_SPOT;
    rig.model.group.position.set(pk.x, 0, pk.z);
    rig.model.group.rotation.y = 0.62;
    rig.model.bodyWrap.position.y = 0;
    rig.model.bodyWrap.rotation.set(0, 0, 0);
    rig.model.head.rotation.set(0, 0, 0);
    rig.model.legs.forEach((leg) => { leg.rotation.x = 0; });
    rig.model.arms.forEach((a) => { a.arm.rotation.set(0, 0, 0); a.fore.rotation.x = 0; });
    if (rig.model.box) rig.model.box.visible = false;
    rig.model.group.visible = inPark;
    const pet = rig.pet;
    if (pet) {
      pet.group.position.set(pk.x - 0.74, 0, pk.z - 0.02);
      pet.group.rotation.set(0, 0.62, 0);
      pet.hopUntil = 0;
      pet.group.visible = inPark;
    }
    return true;
  }
  function parkClearEncounter() {
    for (const k of VISITOR_KEYS) {
      const r = visitorRigs[k];
      r.parkMode = false; parkResetMood(r);
      if (r.model.box) r.model.box.visible = true;
      if (r.mode === 'hidden') r.model.group.visible = false;
      if (r.pet) r.pet.group.visible = false;
      resetPetPlay(r);
    }
  }
  function parkRig() {
    for (const k of VISITOR_KEYS) if (visitorRigs[k].parkMode) return visitorRigs[k];
    return null;
  }
  /* Keepsakes from park friends: pass the list of gift prop names that should show in the living room. */
  let parkGiftList = [];
  function applyParkGifts() {
    const d = roomData && roomData.dynamics;
    if (!d || !d.giftHolder) return;
    d.giftHolder.visible = true;
    for (const prop of Object.keys(d.giftProps || {})) d.giftProps[prop].visible = parkGiftList.includes(prop);
  }
  function setParkGifts(list) {
    parkGiftList = Array.isArray(list) ? list.filter((x) => typeof x === 'string') : [];
    applyParkGifts();
    return parkGiftList.length;
  }
  function parkGreet() {
    const rig = parkRig();
    if (!rig || currentRoom !== 'park') return false;
    const now = performance.now();
    rig.parkWaveUntil = now + 2400;
    rig.parkHeartsUntil = Math.max(rig.parkHeartsUntil, now + 1500);
    // their animal bounces along excitedly too
    if (rig.pet) rig.pet.hopUntil = Math.max(rig.pet.hopUntil, now + 2300);
    return true;
  }
  function parkPet() {
    const rig = parkRig();
    if (!rig || currentRoom !== 'park' || !rig.pet) return false;
    const now = performance.now();
    rig.parkPetUntil = now + 2200;
    rig.parkHeartsUntil = Math.max(rig.parkHeartsUntil, now + 3000);
    rig.pet.hopUntil = Math.max(rig.pet.hopUntil, now + 2600);
    return true;
  }
  function parkTalk(ms = 2400) {
    const rig = parkRig();
    if (!rig || currentRoom !== 'park') return false;
    const dur = clampNum(Number(ms) || 2400, 600, 9000);
    const now = performance.now();
    rig.parkTalkUntil = now + dur;
    rig.parkHeartsUntil = Math.max(rig.parkHeartsUntil, now + Math.min(dur, 1600));
    return true;
  }
  function parkState() {
    const rig = parkRig();
    const now = performance.now();
    if (!rig || currentRoom !== 'park') return { greet: false, pet: false, talk: false, petHop: false };
    return {
      greet: now < rig.parkWaveUntil,
      pet: now < rig.parkPetUntil,
      talk: now < rig.parkTalkUntil,
      petHop: !!rig.pet && now < rig.pet.hopUntil,
    };
  }

  /* Fade a little heart (its lobes and tip all share the passed material, but each mesh gets its own). */
  function heartFade(h, op) {
    const kids = h.children;
    for (let i = 0; i < kids.length; i++) {
      const m = kids[i].material;
      if (m) { m.transparent = true; m.opacity = op; }
    }
  }

  /* A visitor's animal: beside its owner on the way in and out, and — whenever Mochi is free and
     playMode is on — off playing with him. The two take turns: the pet trots over for a bouncy
     play-bow and nose-touch (a heart pops up between them), zooms in circles round Mochi while he
     pads after it, then comes back for another bow. Works in the living room and out in the park. */
  function updateVisitorPet(rig, now, dt, t, moving, excited, playMode = false) {
    const pet = rig.pet; if (!pet) return;
    const g = pet.group; const owner = rig.model.group;
    const heart = rig.petHeart;
    if (!owner.visible) { g.visible = false; if (heart) heart.visible = false; return; }
    g.visible = true;
    const yaw = owner.rotation.y;
    const side = rig.cfg.petSide ?? 0.66, fwd = 0.1;
    let tx = owner.position.x + side * Math.cos(yaw) + fwd * Math.sin(yaw);
    let tz = owner.position.z - side * Math.sin(yaw) + fwd * Math.cos(yaw);
    const inPark = !!rig.parkMode;
    const cp = cat.group.position;
    const catFree = currentRoom === (inPark ? 'park' : 'living') && cat.group.visible && !catCarried && !catDoor && cp.y < 0.5
      && (inPark || (!chaseActive && !treatAnim && !followDanai));
    const ps = rig.petPlay;
    // while the owner is waving hello, leaning down to fuss their animal (or chatting with Rin in the
    // park), the animal stays close to them instead of running off to play with Mochi
    const waveOn = inPark && now < rig.parkWaveUntil + 500;
    const fussOn = inPark && now < rig.parkPetUntil + 600;
    const talkOn = inPark && now < rig.parkTalkUntil + 400;
    const ownerTurn = excited || waveOn || fussOn || talkOn;
    const canPlay = playMode && catFree && !ownerTurn;
    let petPlay = false;
    if (canPlay) {
      petPlay = true;
      if (!ps.on) {
        ps.on = true; ps.step = 0; ps.mode = 'greet';
        ps.ang = Math.atan2(g.position.x - cp.x, g.position.z - cp.z) || 0.4;
        ps.until = now + 1700; ps.nextNudge = now + 450; ps.dir = Math.random() < 0.5 ? 1 : -1;
      } else if (now > ps.until) {
        ps.step = (ps.step + 1) % 4;
        ps.mode = ['zoom', 'sniff', 'zoom', 'greet'][ps.step];
        ps.until = now + (ps.mode === 'zoom' ? 2500 : ps.mode === 'sniff' ? 1700 : 1900);
        if (ps.mode === 'zoom') ps.dir = -(ps.dir || 1);
        ps.nextNudge = now + 250;
      }
      const rad = inPark ? 1.02 : 0.86;
      const bound = inPark ? 3.5 : rig.cfg.bound;
      if (ps.mode === 'zoom') {
        ps.ang += dt * 3.1 * (ps.dir || 1);
        tx = cp.x + Math.cos(ps.ang) * rad; tz = cp.z + Math.sin(ps.ang) * rad;
      } else if (ps.mode === 'sniff') {
        tx = cp.x + Math.cos(ps.ang) * (inPark ? 0.95 : 0.7); tz = cp.z + Math.sin(ps.ang) * (inPark ? 0.95 : 0.7);
      } else {
        tx = cp.x + Math.cos(ps.ang) * (inPark ? 1.15 : 0.8); tz = cp.z + Math.sin(ps.ang) * (inPark ? 1.15 : 0.8);
      }
      tx = clampNum(tx, -bound, bound); tz = clampNum(tz, -bound, bound);
      // Mochi answers: a happy hop and a look at his friend, a pounce, or a trot after it
      if (now > ps.nextNudge) {
        const dist = Math.hypot(g.position.x - cp.x, g.position.z - cp.z);
        if (ps.mode === 'greet' && dist < 1.7) { ps.nextNudge = now + 1200; catPlayReact('greet', g.position.x, g.position.z, now); }
        else if (ps.mode === 'sniff' && dist < 1.35) { ps.nextNudge = now + 1200; catPlayReact('pounce', g.position.x, g.position.z, now); }
        else if (ps.mode === 'zoom') { ps.nextNudge = now + 1500; catPlayReact('chase', g.position.x, g.position.z, now); }
        else ps.nextNudge = now + 400;
      }
    } else if (ps.on) { ps.on = false; ps.mode = ''; }

    // In the park, when nobody is fussing or chatting, the animal pads about in a small figure-of-eight
    // beside its owner, sniffing the grass and looking up at the flowers.
    const idling = inPark && !ownerTurn && !petPlay;
    if (idling) {
      const seed = rig.parkIdleSeed;
      const a = t * 0.72 + seed;
      const seek = 0.34 + Math.sin(t * 0.43 + seed) * 0.14;
      tx = owner.position.x + side * Math.cos(yaw) + fwd * Math.sin(yaw) + Math.cos(a) * seek;
      tz = owner.position.z - side * Math.sin(yaw) + fwd * Math.cos(yaw) + Math.sin(a * 1.6 + seed) * seek * 0.7;
      tx = clampNum(tx, -3.5, 3.5); tz = clampNum(tz, -3.5, 3.5);
    }

    if (heart) {
      const close = Math.hypot(g.position.x - cp.x, g.position.z - cp.z);
      const show = petPlay && (ps.mode === 'greet' || ps.mode === 'sniff') && close < 1.7;
      heart.visible = show;
      if (show) {
        heart.position.set((g.position.x + cp.x) / 2, (inPark ? 1.32 : 1.04) + Math.sin(t * 4.2) * 0.05, (g.position.z + cp.z) / 2 + 0.06);
        heart.scale.setScalar(0.82 + Math.sin(t * 5.5) * 0.14);
        heart.rotation.set(0, 0.25, Math.sin(t * 3.1) * 0.12);
      }
    }

    // fussing keeps the little hearts coming: they drift up from the animal and fade as they rise
    if (inPark && fussOn) rig.parkHeartsUntil = Math.max(rig.parkHeartsUntil, now + 900);
    const hearts = rig.parkHearts;
    if (hearts) {
      const heartOn = inPark && now < rig.parkHeartsUntil;
      const hr = hearts.length;
      for (let i = 0; i < hr; i++) {
        const h = hearts[i];
        h.visible = heartOn;
        if (!heartOn) continue;
        const k = ((now * 0.00062 + i / hr) % 1 + 1) % 1;
        const fade = Math.min(1, (rig.parkHeartsUntil - now) / 450);
        h.position.set(
          g.position.x - 0.1 + Math.sin(k * 5 + i * 2.1) * 0.13 + (i - 1) * 0.07,
          0.52 + k * 0.82,
          g.position.z + 0.18 + Math.cos(k * 3.4 + i * 1.3) * 0.06
        );
        h.scale.setScalar(Math.max(0.02, (0.5 + Math.sin(k * Math.PI) * 0.62) * (0.85 + i * 0.1)));
        h.rotation.set(0, 0.25 + Math.sin(t * 1.3 + i) * 0.3, Math.sin(t * 2.6 + i * 1.4) * 0.22);
        heartFade(h, Math.sin(k * Math.PI) * 0.95 * (0.3 + 0.7 * fade));
      }
    }

    const speed = petPlay ? (ps.mode === 'zoom' ? 9.5 : 6.5) : idling ? 2.6 : 6;
    const px0 = g.position.x, pz0 = g.position.z;
    g.position.x += (tx - g.position.x) * Math.min(1, dt * speed);
    g.position.z += (tz - g.position.z) * Math.min(1, dt * speed);
    const stepDist = Math.hypot(g.position.x - px0, g.position.z - pz0);
    const trotting = petPlay ? stepDist > dt * 0.5 : idling ? stepDist > dt * 0.2 : moving;
    let wantYaw = yaw;
    if (petPlay) wantYaw = ps.mode === 'zoom' && stepDist > dt * 0.5 ? Math.atan2(g.position.x - px0, g.position.z - pz0) : Math.atan2(cp.x - g.position.x, cp.z - g.position.z);
    else if (inPark && ownerTurn) wantYaw = Math.atan2(owner.position.x - g.position.x, owner.position.z - g.position.z);
    else if (idling && stepDist > dt * 0.12) wantYaw = Math.atan2(g.position.x - px0, g.position.z - pz0);
    let dyaw = wantYaw - g.rotation.y;
    while (dyaw > Math.PI) dyaw -= Math.PI * 2;
    while (dyaw < -Math.PI) dyaw += Math.PI * 2;
    g.rotation.y += dyaw * Math.min(1, dt * (petPlay ? 7 : 4));
    // play-bow: nose dipped and bouncing on the front paws while greeting or touching noses
    const bowing = petPlay && (ps.mode === 'greet' || ps.mode === 'sniff') && stepDist < dt * 1.4;
    g.rotation.x += ((bowing ? 0.22 + Math.sin(t * 9) * 0.07 : 0) - g.rotation.x) * Math.min(1, dt * 8);
    if (excited && g.hopUntil < now && Math.random() < dt * 1.4) g.hopUntil = now + 700;
    pet.tick(now, t, trotting);
    // in the park the animal gazes up at its owner while being fussed or while the owner chats,
    // and sniffs about with its nose near the grass when idling
    if (inPark && pet.head) {
      if (fussOn || talkOn || waveOn) {
        pet.head.rotation.x -= 0.2;
        pet.head.rotation.y *= 0.25;
      } else if (idling) {
        pet.head.rotation.x += 0.15 + Math.sin(t * 2.6 + rig.parkIdleSeed) * 0.07;
        pet.head.rotation.y = Math.sin(t * 1.4 + rig.parkIdleSeed) * 0.4;
      }
    }
    // Mochi watches his friend being fussed
    if (inPark && fussOn && catFree) catLookAt(g.position.x, g.position.z);
  }

  /* Show the placed figurine only in its own room; called from setRoom and after (re)placing it. */
  function syncPlacedFigurine() {
    if (placedFigurine) { figurineHolder.remove(placedFigurine); placedFigurine = null; }
    if (!kuromiSpot || kuromiSpot.room !== currentRoom) return;
    placedFigurine = buildKuromiFigurine(1.75);     // a proper statement figurine, about 0.9 m tall
    placedFigurine.position.set(kuromiSpot.x, 0, kuromiSpot.z);
    placedFigurine.rotation.y = 0.3;
    figurineHolder.add(placedFigurine);
  }

  /* A visitor walks in through the pink door, heads for their spot and starts playing with Mochi. */
  function visitorCome(key = 'danny') {
    const rig = visitorRig(key); const r = rig.model;
    if (rig.mode !== 'hidden' && rig.mode !== 'leave') return false;
    rig.parkMode = false; parkResetMood(rig);
    if (r.box) r.box.visible = true;
    rig.mode = 'enter';
    r.group.visible = currentRoom === 'living';
    r.group.position.set(VISITOR_DOOR.x - 0.35, 0, VISITOR_DOOR.z);
    r.group.rotation.y = Math.PI / 2;
    rig.target.set(rig.cfg.wait.x, rig.cfg.wait.z);
    const nowT = performance.now();
    rig.petAt = nowT + 900;
    rig.petUntil = 0; rig.talkUntil = 0;
    rig.walkPhase = 0;
    return true;
  }

  /* They say goodbye and walk back out through the door; hidden again once through it. */
  function visitorLeave(key = 'danny') {
    const rig = visitorRig(key);
    if (rig.mode === 'hidden' || rig.mode === 'leave') return false;
    rig.mode = 'leave';
    rig.talkUntil = 0;
    rig.target.set(VISITOR_DOOR.x - 0.35, VISITOR_DOOR.z);
    return true;
  }

  /* Stop and wave hello (or hold up the chocolate box) for a moment when the player clicks them. */
  function visitorTalk(ms = 2400, key = 'danny') {
    const rig = visitorRig(key);
    if (rig.mode === 'hidden' || rig.mode === 'leave') return false;
    rig.mode = 'talk';
    rig.talkUntil = performance.now() + ms;
    return true;
  }

  /* Make a visitor vanish immediately (used when time jumps or the game is reset). */
  function visitorClear(key = null) {
    for (const k of VISITOR_KEYS) {
      if (key && k !== key) continue;
      const rig = visitorRigs[k];
      rig.mode = 'hidden';
      rig.talkUntil = 0; rig.petUntil = 0;
      rig.parkMode = false; parkResetMood(rig);
      if (rig.model.box) rig.model.box.visible = true;
      rig.model.group.visible = false;
      rig.model.group.position.set(rig.cfg.wait.x, 0, rig.cfg.wait.z);
      rig.target.set(rig.cfg.wait.x, rig.cfg.wait.z);
      if (rig.pet) rig.pet.group.visible = false;
      resetPetPlay(rig);
    }
  }
  function visitorMode(key = 'danny') {
    const rig = visitorRig(key);
    if (rig.mode === 'hidden' || rig.mode === 'leave' || currentRoom !== 'living' || !rig.model.group.visible) return 'hidden';
    return rig.mode;
  }

  /* Per-frame visitor behaviour: stroll in from the pink door, hover beside Mochi, pet him every few
     seconds, wave when chatting, then head home. Works for both rigs. */
  function updateVisitorRig(rig, now, dt, t) {
    const { model, cfg } = rig;
    if (rig.musicMode) return;      // on stage in the Secret Room: bandFrame poses them
    // ---- park encounter: stand at the park spot beside Rin, wave hello, fuss their animal ----
    if (rig.parkMode) {
      if (currentRoom !== 'park') { model.group.visible = false; if (rig.pet) rig.pet.group.visible = false; return; }
      model.group.visible = true;
      const dp = model.group.position;
      const pk = cfg.park || PARK_SPOT;
      const ease = Math.min(1, dt * 3);
      dp.x += (pk.x - dp.x) * ease; dp.z += (pk.z - dp.z) * ease; dp.y = 0;
      if (model.box) model.box.visible = false;
      const waving = now < rig.parkWaveUntil;
      const fussing = now < rig.parkPetUntil;
      const talking = now < rig.parkTalkUntil;
      const petLeft = !!rig.pet && rig.pet.group.position.x < dp.x;
      // eased weights so the kneel, the chatty gestures and the wave all blend in and out smoothly
      const kC = Math.min(1, dt * 5), kT = Math.min(1, dt * 4.5), kW = Math.min(1, dt * 6);
      rig.parkCrouch += ((fussing ? 1 : 0) - rig.parkCrouch) * kC;
      rig.parkTalkW += ((talking ? 1 : 0) - rig.parkTalkW) * kT;
      rig.parkWaveW += ((waving ? 1 : 0) - rig.parkWaveW) * kW;
      const crouch = rig.parkCrouch, talkW = rig.parkTalkW, waveW = rig.parkWaveW;
      // turn more toward Rin while chatting, otherwise a little toward Rin and a little toward the camera
      const toRin = Math.atan2(danai.group.position.x - dp.x, danai.group.position.z - dp.z);
      const wantYaw = toRin * (0.55 + 0.35 * talkW) + 0.62 * (0.45 - 0.22 * talkW);
      let dyaw = wantYaw - model.group.rotation.y;
      while (dyaw > Math.PI) dyaw -= Math.PI * 2;
      while (dyaw < -Math.PI) dyaw += Math.PI * 2;
      model.group.rotation.y += dyaw * Math.min(1, dt * 5);

      // legs: kneel with one knee forward and the other leg tucked back while fussing; small bounces while waving
      const legEase = Math.min(1, dt * 9);
      for (let i = 0; i < model.legs.length; i++) {
        const leg = model.legs[i];
        const front = petLeft ? i === 0 : i === 1;
        const target = (front ? -0.85 : 0.35) * crouch + (waving ? Math.abs(Math.sin(t * 9.5 + i * 1.4)) * 0.05 * waveW : 0);
        leg.rotation.x += (target - leg.rotation.x) * legEase;
      }

      // body: a bouncy hop with the wave, a little bob while chatting, sinking down as they kneel
      const bounce = waveW * Math.abs(Math.sin(t * 9.5)) * 0.04;
      const talkBob = talkW * (Math.abs(Math.sin(t * 2.6)) * 0.028 + Math.sin(t * 5.2) * 0.008);
      model.bodyWrap.position.y = Math.sin(t * 1.7 + 0.5) * 0.01 * (1 - crouch) - 0.25 * crouch + bounce + talkBob;
      const leanWant = 0.05 * (1 - crouch) - 0.035 * talkW * (1 - crouch) + 0.36 * crouch - 0.05 * waveW * (1 - crouch);
      model.bodyWrap.rotation.x += (leanWant - model.bodyWrap.rotation.x) * Math.min(1, dt * 9);
      const swayWant = Math.sin(t * 0.9) * 0.014 * (1 - crouch) * (1 - talkW)
        + talkW * Math.sin(t * 3.4) * 0.065 + crouch * Math.sin(t * 4.2) * 0.03 + waveW * Math.sin(t * 5) * 0.03;
      model.bodyWrap.rotation.z += (swayWant - model.bodyWrap.rotation.z) * Math.min(1, dt * 11);

      // head: down at their animal while fussing, nodding and turning between Rin and the camera while
      // chatting, up and bright while waving, with the odd glance toward their animal when idle
      const lookPet = crouch > 0.02 ? crouch : Math.max(0, Math.sin(t * 0.62 + 0.9)) ** 3 * 0.75 * (1 - talkW) * (1 - waveW);
      const headYawWant = (petLeft ? 0.3 : -0.3) * lookPet + Math.sin(t * 1.3) * 0.22 * talkW
        + Math.sin(t * 0.8 + 1) * 0.08 * (1 - talkW) * (1 - crouch);
      const headPitchWant = 0.02 + 0.32 * crouch + talkW * (-0.04 + Math.sin(t * 4.8) * 0.075)
        - 0.1 * waveW * (1 - crouch) * (1 - talkW);
      model.head.rotation.x += (headPitchWant - model.head.rotation.x) * Math.min(1, dt * 9);
      model.head.rotation.y += (headYawWant - model.head.rotation.y) * Math.min(1, dt * 9);
      model.head.rotation.z = Math.sin(t * 0.7) * 0.022 * (1 - crouch) + Math.sin(t * 2.6) * 0.055 * talkW + 0.07 * crouch;

      // arms: start from a relaxed idle sway, then blend in the wave, the kneel-and-stroke and the
      // two-handed "let me tell you about my day" gestures
      const waveArm = cfg.waveArm ?? 1;
      let ax0 = -Math.sin(t * 0.9) * 0.07, az0 = -0.1, af0 = -0.16;
      let ax1 = Math.sin(t * 0.9) * 0.07, az1 = 0.1, af1 = -0.16;
      if (waveW > 0.001) {
        const w = Math.sin(t * 9.5);
        const wAx = -2.5 + Math.sin(t * 4.75) * 0.09, wAf = -0.3 + w * 0.2;
        const oAx = -0.14, oAf = -0.44;
        if (waveArm === 1) {
          const wAz = 0.42 + w * 0.38;
          ax1 = mixNum(ax1, wAx, waveW); az1 = mixNum(az1, wAz, waveW); af1 = mixNum(af1, wAf, waveW);
          ax0 = mixNum(ax0, oAx, waveW); az0 = mixNum(az0, -0.16, waveW); af0 = mixNum(af0, oAf, waveW);
        } else {
          const wAz = -0.42 - w * 0.38;
          ax0 = mixNum(ax0, wAx, waveW); az0 = mixNum(az0, wAz, waveW); af0 = mixNum(af0, wAf, waveW);
          ax1 = mixNum(ax1, oAx, waveW); az1 = mixNum(az1, 0.16, waveW); af1 = mixNum(af1, oAf, waveW);
        }
      }
      if (crouch > 0.001) {
        const s = Math.sin(t * 8.5);
        const pAx = -1.05 + s * 0.2, pAz = petLeft ? 0.06 : -0.06, pAf = -0.46 + s * 0.2;
        const bAx = -0.32, bAz = petLeft ? -0.32 : 0.32, bAf = -0.98;
        if (petLeft) {
          ax0 = mixNum(ax0, pAx, crouch); az0 = mixNum(az0, pAz, crouch); af0 = mixNum(af0, pAf, crouch);
          ax1 = mixNum(ax1, bAx, crouch); az1 = mixNum(az1, bAz, crouch); af1 = mixNum(af1, bAf, crouch);
        } else {
          ax1 = mixNum(ax1, pAx, crouch); az1 = mixNum(az1, pAz, crouch); af1 = mixNum(af1, pAf, crouch);
          ax0 = mixNum(ax0, bAx, crouch); az0 = mixNum(az0, bAz, crouch); af0 = mixNum(af0, bAf, crouch);
        }
      }
      const talkA = talkW * (1 - crouch);
      if (talkA > 0.001) {
        const g0 = Math.sin(t * 2.3), g1 = Math.sin(t * 2.3 + Math.PI);
        ax0 = mixNum(ax0, -0.5 + g0 * 0.22, talkA); az0 = mixNum(az0, -0.42 - g0 * 0.12, talkA); af0 = mixNum(af0, -1.15 + g0 * 0.3, talkA);
        ax1 = mixNum(ax1, -0.55 + g1 * 0.22, talkA); az1 = mixNum(az1, 0.42 + g1 * 0.14, talkA); af1 = mixNum(af1, -1.2 + g1 * 0.32, talkA);
      }
      const eArm = Math.min(1, dt * 10);
      const a0 = model.arms[0], a1 = model.arms[1];
      a0.arm.rotation.x += (ax0 - a0.arm.rotation.x) * eArm;
      a0.arm.rotation.z += (az0 - a0.arm.rotation.z) * eArm;
      a0.fore.rotation.x += (af0 - a0.fore.rotation.x) * eArm;
      a1.arm.rotation.x += (ax1 - a1.arm.rotation.x) * eArm;
      a1.arm.rotation.z += (az1 - a1.arm.rotation.z) * eArm;
      a1.fore.rotation.x += (af1 - a1.fore.rotation.x) * eArm;

      updateVisitorPet(rig, now, dt, t, false, fussing, true);

      // ---- Rin looks over at her new friend: down at the animal being fussed, across at the neighbour
      // while chatting, and gives Mochi a little happy bounce when the animal is petted ----
      const petG = rig.pet && rig.pet.group;
      const rinW = Math.max(crouch * 0.7, talkW * 0.6, waveW * 0.35);
      if (rinW > 0.01 && danai.group.visible) {
        const usePet = crouch >= talkW && petG;
        const ox = usePet ? petG.position.x : dp.x, oz = usePet ? petG.position.z : dp.z;
        const pdx = ox - danai.group.position.x, pdz = oz - danai.group.position.z;
        const ang = Math.atan2(pdx, pdz) - danai.group.rotation.y;
        let yawWant = Math.sin(ang) * (Math.abs(ang) > Math.PI / 2 ? 0.75 : 0.95);
        yawWant = clampNum(yawWant, -0.85, 0.85) * rinW;
        const dist = Math.hypot(pdx, pdz) || 1;
        const pitchWant = (usePet ? clampNum((0.95 - dist) * 0.55, -0.1, 0.34) : 0) * crouch
          - 0.06 * talkW * (1 - crouch) + Math.sin(t * 1.9) * 0.03 * crouch + Math.sin(t * 4.2) * 0.04 * talkW;
        danai.head.rotation.y += (yawWant - danai.head.rotation.y) * Math.min(1, dt * 6);
        danai.head.rotation.x += (pitchWant - danai.head.rotation.x) * Math.min(1, dt * 6);
        danai.head.rotation.z += (Math.sin(t * 1.6) * 0.06 * rinW - danai.head.rotation.z) * Math.min(1, dt * 6);
      }
      return;
    }
    if (rig.mode === 'hidden') {
      if (rig.pet && rig.pet.group.visible) rig.pet.group.visible = false;
      return;
    }
    if (currentRoom !== 'living') {
      // they only ever visit the living room; if the player wanders off mid-goodbye they slip out quietly
      if (rig.mode === 'leave') rig.mode = 'hidden';
      model.group.visible = false;
      if (rig.pet) rig.pet.group.visible = false;
      return;
    }
    model.group.visible = true;
    const dp = model.group.position;
    const cp = cat.group.position;
    const catHere = cat.group.visible && !catCarried && !catDoor && !followDanai && cp.y < 0.5;
    const catUp = catHere && !chaseActive && !treatAnim;
    // decide where they want to be
    if (rig.mode === 'enter') {
      rig.target.set(cfg.wait.x, cfg.wait.z);
      if (Math.hypot(rig.target.x - dp.x, rig.target.y - dp.z) < 0.1) { rig.mode = 'play'; rig.petAt = now + 600; }
    } else if (rig.mode === 'leave') {
      rig.target.set(VISITOR_DOOR.x - 0.35, VISITOR_DOOR.z);
    } else if (rig.mode === 'talk') {
      if (now > rig.talkUntil) rig.mode = 'play';
    } else if (catUp) {
      // play: hover about a step from Mochi, on whichever side they are already standing
      const cdx = dp.x - cp.x, cdz = dp.z - cp.z, cl = Math.hypot(cdx, cdz) || 1;
      rig.target.set(
        clampNum(cp.x + (cdx / cl) * cfg.petDist, -cfg.bound, cfg.bound),
        clampNum(cp.z + (cdz / cl) * cfg.petDist, -cfg.bound, cfg.bound)
      );
    } else if (catHere) {
      rig.target.set(dp.x, dp.z);          // Mochi is up on furniture: wait nearby and watch
    } else {
      rig.target.set(cfg.wait.x, cfg.wait.z);
    }
    // petting: every few seconds they reach down for a fuss, and Mochi stays put and purrs
    const petting = now < rig.petUntil;
    if (rig.mode === 'play' && catUp && !petting && now > rig.petAt && Math.hypot(cp.x - dp.x, cp.z - dp.z) < cfg.petReach
      && catPose !== 'sleep' && catPose !== 'eat' && catPose !== 'drink' && catPose !== 'pounce') {
      rig.petUntil = now + 1700; rig.petAt = now + 3600 + Math.random() * 1900;
      holdCatForPet(1700);
      catLookAt(dp.x, dp.z);
    }
    // walk towards the target unless busy chatting or fussing the cat
    const busy = rig.mode === 'talk' || petting;
    const tdx = rig.target.x - dp.x, tdz = rig.target.y - dp.z, tdist = Math.hypot(tdx, tdz);
    let dMove = false;
    let wantYaw = model.group.rotation.y;
    if (!busy && tdist > 0.07) {
      const speed = rig.mode === 'leave' ? 1.85 : 1.6;
      const step = Math.min(tdist, dt * speed);
      // the doorway sits a little outside the playing area, so give visitors room to reach it on the way out
      const roam = rig.mode === 'leave' ? 1.1 : 0.5;
      dp.x = clampNum(dp.x + (tdx / tdist) * step, -cfg.bound - roam, cfg.bound + roam);
      dp.z = clampNum(dp.z + (tdz / tdist) * step, -cfg.bound - roam, cfg.bound + roam);
      dMove = step > 0.0004;
      rig.walkPhase += dt * 9.5;
      wantYaw = Math.atan2(tdx, tdz);
    } else if (rig.mode === 'play' && catHere && !petting) {
      wantYaw = Math.atan2(cp.x - dp.x, cp.z - dp.z);     // turn to face Mochi
    } else if (rig.mode === 'talk') {
      wantYaw = 0.25;                                      // turn towards the camera to say hello
    }
    let dyaw = wantYaw - model.group.rotation.y;
    while (dyaw > Math.PI) dyaw -= Math.PI * 2;
    while (dyaw < -Math.PI) dyaw += Math.PI * 2;
    model.group.rotation.y += dyaw * Math.min(1, dt * 7);
    dp.y = 0;
    // reaching the door on the way out
    if (rig.mode === 'leave' && tdist < 0.16) { rig.mode = 'hidden'; model.group.visible = false; if (rig.pet) rig.pet.group.visible = false; return; }

    // ---- pose: legs stride, body bobs, one arm strokes Mochi or waves hello ----
    model.legs.forEach((leg, i) => {
      const swing = dMove ? Math.sin(rig.walkPhase + i * Math.PI) * 0.48 : 0;
      leg.rotation.x += (swing - leg.rotation.x) * 0.22;
    });
    const lean = petting ? 0.36 : rig.mode === 'talk' ? -0.02 : dMove ? 0.06 : 0.08;
    model.bodyWrap.position.y = (dMove ? Math.abs(Math.sin(rig.walkPhase)) * 0.028 : 0)
      + Math.sin(t * 1.5) * 0.01 - (petting ? 0.045 : 0);
    model.bodyWrap.rotation.x += (lean - model.bodyWrap.rotation.x) * 0.1;
    model.bodyWrap.rotation.z += (((dMove ? Math.sin(rig.walkPhase) * 0.025 : 0) + (rig.mode === 'talk' ? Math.sin(t * 1.6) * 0.03 : 0)) - model.bodyWrap.rotation.z) * 0.1;
    const headPitch = rig.mode === 'talk' ? -0.08 : petting ? 0.24 : (catHere && rig.mode === 'play') ? 0.18 : 0.02;
    model.head.rotation.x += (headPitch - model.head.rotation.x) * 0.08;
    model.head.rotation.y += (((rig.mode === 'talk' ? Math.sin(t * 1.4) * 0.1 : 0)) - model.head.rotation.y) * 0.08;
    model.head.rotation.z = Math.sin(t * 0.7) * 0.022 + (rig.mode === 'talk' ? Math.sin(t * 2.4) * 0.03 : 0);
    // arms: [0] = their right (screen left), [1] = their left
    const armSwing = dMove ? Math.sin(rig.walkPhase) * 0.4 : 0;
    let ax0 = -armSwing, az0 = -0.1, af0 = -0.16;
    let ax1 = armSwing, az1 = 0.1, af1 = -0.16;
    if (cfg.boxArm === 1) { ax1 = -0.44 + armSwing * 0.16; az1 = 0.24; af1 = -1.32; }   // Noya holds out the chocolates
    const wave = cfg.waveArm;
    if (petting) {
      const s = Math.sin(t * 7);
      const petSide = cp.x >= dp.x ? 1 : 0;            // arm on Mochi's side
      if (petSide === 1) { ax1 = -1.08 + s * 0.26; az1 = -0.04; af1 = -0.4 + s * 0.16; ax0 = -0.22; af0 = -0.5; }
      else { ax0 = -1.08 + s * 0.26; az0 = 0.04; af0 = -0.4 + s * 0.16; ax1 = -0.22; af1 = -0.5; }
    } else if (rig.mode === 'talk') {
      if (wave === 1) { ax1 = -2.42; az1 = 0.34 + Math.sin(t * 10) * 0.3; af1 = -0.24; ax0 = -0.1; af0 = -0.3; }
      else { ax0 = -2.42; az0 = -0.34 - Math.sin(t * 10) * 0.3; af0 = -0.24; ax1 = -0.1; af1 = -0.3; }
    } else if (!dMove && rig.mode === 'play') {
      if (wave === 1) { ax0 = Math.sin(t * 0.9) * 0.07; ax1 = -Math.sin(t * 0.9) * 0.07; }
      else { ax0 = Math.sin(t * 0.9) * 0.07; }
    }
    const easeD = 0.16;
    [[model.arms[0], ax0, az0, af0], [model.arms[1], ax1, az1, af1]].forEach(([a, ax, az, af]) => {
      a.arm.rotation.x += (ax - a.arm.rotation.x) * easeD;
      a.arm.rotation.z += (az - a.arm.rotation.z) * easeD;
      a.fore.rotation.x += (af - a.fore.rotation.x) * easeD;
    });
    // Noya's extra life: a swaying skirt, bouncing jester tips and a gently bobbing chocolate box
    if (model.skirt) {
      model.skirt.rotation.z = Math.sin(t * 1.8 + rig.walkPhase * 0.5) * 0.03 + (dMove ? Math.sin(rig.walkPhase) * 0.05 : 0);
      model.skirt.rotation.x = dMove ? Math.cos(rig.walkPhase * 2) * 0.022 : Math.sin(t * 1.3) * 0.016;
    }
    if (model.hoodTips) model.hoodTips.forEach((tip, i) => {
      const s = i === 0 ? -1 : 1;
      tip.rotation.z = -s * 0.78 + Math.sin(t * 2.3 + i * 1.7) * 0.085 + (dMove ? Math.sin(rig.walkPhase + i * Math.PI) * 0.07 : 0) + (rig.mode === 'talk' ? Math.sin(t * 6 + i) * 0.04 : 0);
      tip.rotation.x = -0.12 + Math.cos(t * 1.9 + i * 1.3) * 0.05;
    });
    if (model.box && !petting && rig.mode !== 'talk') model.box.rotation.z = Math.sin(t * 1.6) * 0.05;
    // her belt charms jingle and swing on their chains as she walks and bounces
    if (model.charms) model.charms.forEach((c, i) => {
      c.rotation.z = Math.sin(t * 2.6 + i * 1.4) * 0.16 + (dMove ? Math.sin(rig.walkPhase + i * 0.9) * 0.3 : 0);
      c.rotation.x = -0.25 + Math.sin(t * 2.1 + i * 0.8) * 0.1 + (dMove ? Math.abs(Math.cos(rig.walkPhase)) * 0.18 : 0);
    });
    // the guest's animal follows them in, then goes off to play with Mochi while they settle in
    if (rig.pet) updateVisitorPet(rig, now, dt, t, dMove && !busy, petting, rig.mode === 'play' || rig.mode === 'talk');
  }

  // Stop any pet-and-Mochi play (when the visitor leaves, the room changes or the game resets).
  function resetPetPlay(rig) {
    if (rig.petPlay) { rig.petPlay.on = false; rig.petPlay.mode = ''; }
    if (rig.petHeart) rig.petHeart.visible = false;
  }

  /* ----- Secret Room band -----
     Rin plays the Kuromi Strat, Danny drums on the kit, Noya dances out front, and Mochi + Biscuit, Zippy
     and Peggy bop on their cushion rug. `bandStart` puts everyone on their marks and `bandFrame` (called
     from the frame loop while bandOn) poses them from the song clock + the beat accents in bandMap. */

  /* ---- Two-bone arm IK ----
     Every arm hangs along -y from its shoulder pivot (arm.position in bodyWrap space) and its forearm hinges
     at the elbow (`q` negative bends it forward in the arm's bend plane). While the band plays the arm uses
     rotation order 'ZYX' — x raises the arm forward/up, y (w) swivels the bend plane around the upright axis
     at the shoulder, z tips it out to the side — so the shoulder works like a real ball joint. Without that
     swivel the hand could only reach a slice of the reach ball and fell short of the top of the guitar neck.
     bandFk gives the hand's offset from the shoulder for joint angles (x, z, w, q). bandReach takes the elbow
     bend straight from the distance (law of cosines) and solves the three shoulder angles for the direction
     with damped Gauss-Newton, keeps them inside human limits and eases the rig toward the solution, so the
     hand lands on the target. `out` gets { solved, gap }: how far the IK can physically get, and how far
     the (eased) hand is from the asked-for spot this frame. */
  const bandFkOut = [0, 0, 0];
  function bandFk(L1, L2, x, z, w, q, out) {
    const a = -(L1 + L2 * Math.cos(q)), b = -L2 * Math.sin(q);
    const cx = Math.cos(x), sx = Math.sin(x), sw = Math.sin(w), cw = Math.cos(w), sz = Math.sin(z), cz = Math.cos(z);
    // 'ZYX' euler: Rx (raise forward) first, then Ry (swivel), then Rz (tip out to the side)
    const u = a * cx - b * sx, v = a * sx + b * cx;
    const px = v * sw, py = u, pz = v * cw;
    out[0] = px * cz - py * sz; out[1] = px * sz + py * cz; out[2] = pz;
    return out;
  }
  function bandDet3(a, b, c, d, e, f, g, h, i) {
    return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  }
  function bandReach(a, tx, ty, tz, k, out) {
    if (!a.ik) {
      if (a.arm.rotation.order !== 'ZYX') a.arm.rotation.order = 'ZYX';
      a.ik = { x: a.arm.rotation.x, z: a.arm.rotation.z, w: a.arm.rotation.y, q: a.fore.rotation.x };
      a.L1 = -a.fore.position.y;
      a.L2 = a.handLen || 0.3;
      a.J = new Float64Array(9);
    }
    const ik = a.ik, L1 = a.L1, L2 = a.L2, J = a.J;
    // aim for the nearest point the arm could possibly touch
    let dx = tx - a.arm.position.x, dy = ty - a.arm.position.y, dz = tz - a.arm.position.z;
    const dist = Math.hypot(dx, dy, dz) || 1e-6;
    const maxR = (L1 + L2) * 0.995, minR = Math.abs(L1 - L2) * 1.05 + 0.015;
    const sc = dist > maxR ? maxR / dist : dist < minR ? minR / dist : 1;
    dx *= sc; dy *= sc; dz *= sc;
    // the elbow bend follows from the distance alone, so the hand always sits at the right radius
    const rho = dist * sc;
    const cq = Math.max(-1, Math.min(1, (rho * rho - L1 * L1 - L2 * L2) / (2 * L1 * L2)));
    const q = Math.max(-2.5, Math.min(-0.02, -Math.acos(cq)));
    let x = ik.x, z = ik.z, w = ik.w;
    for (let it = 0; it < 12; it++) {
      bandFk(L1, L2, x, z, w, q, bandFkOut);
      const ex = dx - bandFkOut[0], ey = dy - bandFkOut[1], ez = dz - bandFkOut[2];
      if (ex * ex + ey * ey + ez * ez < 1e-10) break;
      // numeric Jacobian (3x3, one column per shoulder angle) around the current pose
      const h = 1e-3, f0 = bandFkOut[0], f1 = bandFkOut[1], f2 = bandFkOut[2];
      bandFk(L1, L2, x + h, z, w, q, bandFkOut); J[0] = (bandFkOut[0] - f0) / h; J[1] = (bandFkOut[1] - f1) / h; J[2] = (bandFkOut[2] - f2) / h;
      bandFk(L1, L2, x, z + h, w, q, bandFkOut); J[3] = (bandFkOut[0] - f0) / h; J[4] = (bandFkOut[1] - f1) / h; J[5] = (bandFkOut[2] - f2) / h;
      bandFk(L1, L2, x, z, w + h, q, bandFkOut); J[6] = (bandFkOut[0] - f0) / h; J[7] = (bandFkOut[1] - f1) / h; J[8] = (bandFkOut[2] - f2) / h;
      // normal equations (JᵀJ + λI) δ = Jᵀe, solved with Cramer's rule
      const lam = 2e-3;
      const m00 = J[0] * J[0] + J[1] * J[1] + J[2] * J[2] + lam;
      const m01 = J[0] * J[3] + J[1] * J[4] + J[2] * J[5];
      const m02 = J[0] * J[6] + J[1] * J[7] + J[2] * J[8];
      const m11 = J[3] * J[3] + J[4] * J[4] + J[5] * J[5] + lam;
      const m12 = J[3] * J[6] + J[4] * J[7] + J[5] * J[8];
      const m22 = J[6] * J[6] + J[7] * J[7] + J[8] * J[8] + lam;
      const b0 = J[0] * ex + J[1] * ey + J[2] * ez;
      const b1 = J[3] * ex + J[4] * ey + J[5] * ez;
      const b2 = J[6] * ex + J[7] * ey + J[8] * ez;
      const det = bandDet3(m00, m01, m02, m01, m11, m12, m02, m12, m22);
      if (Math.abs(det) < 1e-12) break;
      const dX = bandDet3(b0, m01, m02, b1, m11, m12, b2, m12, m22) / det;
      const dZ = bandDet3(m00, b0, m02, m01, b1, m12, m02, b2, m22) / det;
      const dW = bandDet3(m00, m01, b0, m01, m11, b1, m02, m12, b2) / det;
      x = Math.max(-3.05, Math.min(0.55, x + dX));       // raise: up over the head … a little behind the back
      z = Math.max(-1.5, Math.min(1.5, z + dZ));         // tip: out to the side, never far past horizontal
      w = Math.max(-1.45, Math.min(1.45, w + dW));       // swivel: which way the bend plane faces
    }
    // remember the solved pose as the next frame's seed (so the solution never jumps or drifts)
    ik.x = x; ik.z = z; ik.w = w; ik.q = q;
    bandFk(L1, L2, x, z, w, q, bandFkOut);
    const err = Math.hypot(dx - bandFkOut[0], dy - bandFkOut[1], dz - bandFkOut[2]);
    // ease the rig toward the solution so poses blend instead of snapping
    const ke = k >= 1 ? 1 : Math.max(0, k);
    a.arm.rotation.x += (x - a.arm.rotation.x) * ke;
    a.arm.rotation.z += (z - a.arm.rotation.z) * ke;
    a.arm.rotation.y += (w - a.arm.rotation.y) * ke;
    a.fore.rotation.x += (q - a.fore.rotation.x) * ke;
    if (out) {
      bandFk(L1, L2, a.arm.rotation.x, a.arm.rotation.z, a.arm.rotation.y, a.fore.rotation.x, bandFkOut);
      out.solved = err;
      out.gap = Math.hypot(tx - a.arm.position.x - bandFkOut[0], ty - a.arm.position.y - bandFkOut[1], tz - a.arm.position.z - bandFkOut[2]);
      out.t = [tx, ty, tz]; out.dist = dist;
    }
    return err;
  }

  // points in the guitar's own space → bodyWrap space (where Rin's shoulders and the IK live)
  const bandTmpA = new THREE.Vector3(), bandTmpB = new THREE.Vector3();
  const bandInvM = new THREE.Matrix4();
  const bandProbeV = new THREE.Vector3();
  /* World-space check for the smoke test: how far the actual hand (fore end, in world space, after every
     parent transform) is from the hand target (also taken to world space through the arm's parent). */
  function bandHandGap(a) {
    if (!a || !a.reach || !a.reach.t) return null;
    a.fore.updateWorldMatrix(true, false);
    a.fore.localToWorld(bandProbeV.set(0, -a.handLen, 0));
    const hx = bandProbeV.x, hy = bandProbeV.y, hz = bandProbeV.z;
    bandProbeV.set(a.reach.t[0], a.reach.t[1], a.reach.t[2]);
    a.arm.parent.updateWorldMatrix(true, false);
    bandProbeV.applyMatrix4(a.arm.parent.matrixWorld);
    return +Math.hypot(hx - bandProbeV.x, hy - bandProbeV.y, hz - bandProbeV.z).toFixed(4);
  }
  function bandElbowBody(a) {
    if (!a || !a.fore) return null;
    a.fore.updateWorldMatrix(true, false);
    a.fore.getWorldPosition(bandProbeV);
    a.arm.parent.updateWorldMatrix(true, false);
    a.arm.parent.worldToLocal(bandProbeV);
    return [+bandProbeV.x.toFixed(3), +bandProbeV.y.toFixed(3), +bandProbeV.z.toFixed(3)];
  }
  function bandOnGuitar(gx, gy, gz, out) {
    if (!bandGuitar) return out.set(gx, gy, gz);
    bandGuitar.updateMatrix();
    return out.set(gx, gy, gz).applyMatrix4(bandGuitar.matrix);
  }

  // drum targets in Danny's own space (he sits at BAND_SPOT.danny facing +z, kit at 0.55, -2.36 scaled 0.92)
  const BAND_DRUM = {
    snare: [-0.405, 0.9, 0.72], hats: [-0.63, 1.09, 0.6], tomR: [-0.16, 1.07, 0.53], crash: [-0.48, 1.6, 0.22],
    ride: [0.66, 1.28, 0.75], tomL: [0.155, 1.09, 0.53], floor: [0.48, 0.79, 0.54],
    restR: [-0.3, 0.86, 0.16], restL: [0.3, 0.86, 0.16],
  };

  /* Bring Danny and Noya on stage, Rin to her mark, the guitar off its stand and the sticks into Danny's
     hands. Called when the song starts (and again if the room is rebuilt while it plays). */
  function bandPlaceCast() {
    danai.group.visible = true;
    danai.group.position.set(BAND_SPOT.rin.x, 0, BAND_SPOT.rin.z);
    danai.group.rotation.y = BAND_SPOT.rin.ry;
    const dm = visitorRigs.danny.model, nm = visitorRigs.noya.model;
    dm.group.visible = true; dm.group.position.set(BAND_SPOT.danny.x, BAND_SPOT.danny.y, BAND_SPOT.danny.z); dm.group.rotation.y = 0;
    nm.group.visible = true; nm.group.position.set(bandNoyaPos.x, 0, bandNoyaPos.z); nm.group.rotation.y = bandNoyaYaw;
    if (dm.box) dm.box.visible = false; if (nm.box) nm.box.visible = false;
    for (const key of ['danny', 'noya']) {
      const rig = visitorRigs[key];
      if (rig.pet) rig.pet.group.visible = false;
      if (rig.petHeart) rig.petHeart.visible = false;
    }
  }

  function bandStart(opts = {}) {
    bandTimeFn = typeof opts.time === 'function' ? opts.time : null;
    bandMap = opts.map || null;
    bandLastI = -1; bandLastPart = '';
    bandT = 0; bandBeat = bandAt(0, bandMap);
    bandClock = performance.now(); bandSeed = Math.random() * 6.28;
    for (const k in bandHit) bandHit[k] = 0;
    bandEnded = false;
    bandLift = 0; bandParty = 0; bandFlare = 0; bandHold = 0; bandGroove = 0; bandSpin = 0;
    bandNoyaYaw = -0.28; bandNoyaPos.x = BAND_SPOT.noya.x; bandNoyaPos.z = BAND_SPOT.noya.z; bandNoyaSpin = 0; bandNoyaSpinV = 0;
    bandNoyaMove = 0; bandNoyaBar = -1; bandFretY = 0.56; bandStrum = 0; bandCatTwirl = 0; bandCatTwirlTo = 0; bandCatBar = -1;
    for (let i = 0; i < bandPetHop.length; i++) bandPetHop[i] = 0;
    // Rin drops whatever she was doing and gets on her mark
    if (doorWalk) doorWalk = null;
    danaiAct = null; danaiGo = null; danaiLook = null; catBiz = null; catCall = null; catDoor = null; followDanai = false;
    if (treatAnim) { treatAnim = null; treat.visible = false; }
    danaiNextIdle = Infinity; danaiRoamAt = Infinity;
    danceOn = false; danceHoldUntil = 0;
    setDanaiShowerState(false, false);
    destRing.visible = false;
    // visitors switch from visiting mode to band mode
    for (const key of ['danny', 'noya']) {
      const rig = visitorRigs[key];
      rig.mode = 'hidden'; rig.parkMode = false; rig.musicMode = true; parkResetMood(rig);
      rig.talkUntil = 0; rig.petUntil = 0; rig.petAt = Infinity; rig.target.set(rig.cfg.wait.x, rig.cfg.wait.z);
      rig.model.legs.forEach((leg) => { leg.rotation.x = 0; leg.rotation.z = 0; });
      resetPetPlay(rig);
    }
    // the guitar comes off its stand and into Rin's hands; the sticks into Danny's
    const dyn = roomData && roomData.dynamics && roomData.dynamics.band;
    if (dyn && dyn.showGuitar) dyn.showGuitar.visible = false;
    if (!bandGuitar) {
      bandGuitar = buildKuromiStrat();
      bandGuitar.scale.setScalar(BAND_GUITAR.s);
      bandGuitar.position.set(BAND_GUITAR.x, BAND_GUITAR.y, BAND_GUITAR.z);
      bandGuitar.rotation.set(BAND_GUITAR.rx, BAND_GUITAR.ry, BAND_GUITAR.rz);
      danai.bodyWrap.add(bandGuitar);
    }
    bandGuitar.updateMatrix();
    bandGuitar.visible = true;
    if (!bandSticks) {
      bandSticks = [];
      const dm = visitorRigs.danny.model;
      const woodM = std(0xe2b27a, { roughness: 0.55 });
      const tipM = std(0xfff0d8, { roughness: 0.4 });
      for (let i = 0; i < 2; i++) {
        const m = new THREE.Group();
        m.add(cyl(0.011, 0.016, 0.34, woodM, 0, -0.34, 0, 8));
        m.add(ball(0.02, tipM, 0, -0.51, 0, 8));
        m.position.set(0, -0.3, 0.02);
        m.visible = false;
        dm.arms[i].fore.add(m);
        bandSticks.push(m);
      }
    }
    bandSticks.forEach((s) => { s.visible = true; });
    // hand reach (shoulder → fingertips) for the IK, and a fresh seed each show so the arms ease in from rest
    for (const A of danai.arms) { A.handLen = 0.34; A.ik = null; A.reach = { solved: 0, gap: 0 }; }
    for (const A of visitorRigs.danny.model.arms) { A.handLen = 0.38; A.ik = null; A.reach = { solved: 0, gap: 0 }; }
    for (const A of visitorRigs.noya.model.arms) { A.handLen = 0.33; A.ik = null; A.reach = null; }
    catPetLockUntil = 0;
    if (cat.group.visible) { catPose = 'happy'; poseUntil = Infinity; }
    bandOn = true;
    bandPlaceCast();
    return true;
  }

  /* The song finished by itself: keep the cast on stage in a relaxed after-show pose (lights dimmed to a
     soft glow) until the player presses Exit or leaves the room. */
  function bandEnd() {
    if (!bandOn) return false;
    bandEnded = true;
    bandTimeFn = () => 1e6;                 // bandAt() reports the outro: no hits, gentle sway
    return true;
  }

  function bandStop() {
    const was = bandOn;
    bandOn = false;
    bandEnded = false;
    bandTimeFn = null; bandMap = null;
    for (const key of ['danny', 'noya']) {
      const rig = visitorRigs[key];
      rig.musicMode = false;
      rig.model.group.visible = false;
      rig.model.group.position.set(rig.cfg.wait.x, 0, rig.cfg.wait.z);
      rig.model.group.rotation.y = 0.25;
      rig.target.set(rig.cfg.wait.x, rig.cfg.wait.z);
      rig.model.legs.forEach((leg) => { leg.rotation.x = 0; leg.rotation.z = 0; });
      if (rig.model.box) rig.model.box.visible = true;
      if (rig.pet) rig.pet.group.visible = false;
      if (rig.petHeart) rig.petHeart.visible = false;
      resetPetPlay(rig);
    }
    if (bandGuitar) bandGuitar.visible = false;
    if (bandSticks) bandSticks.forEach((s) => { s.visible = false; });
    // the IK leaves the arms in 'ZYX' order with a shoulder swivel; put both rigs back the way everything else expects
    for (const arms of [danai.arms, visitorRigs.danny.model.arms, visitorRigs.noya.model.arms]) {
      for (const A of arms) {
        A.arm.rotation.order = 'XYZ'; A.arm.rotation.y = 0; A.ik = null; A.reach = null;
      }
    }
    const dyn = roomData && roomData.dynamics && roomData.dynamics.band;
    if (dyn) {
      if (dyn.showGuitar) dyn.showGuitar.visible = true;
      for (const p of dyn.party) { p.spot.intensity = 0; p.lensMat.emissiveIntensity = 0; p.head.rotation.set(0, 0, 0); }
      dyn.washA.intensity = 0; dyn.washB.intensity = 0; dyn.ballLight.intensity = 0;
      for (const m of dyn.riserLights) m.emissiveIntensity = 0.3;
      dyn.animalRing.material.emissiveIntensity = 0.35;
      dyn.on = 0;
      for (const p of dyn.pets) {
        p.pet.group.position.set(p.x, 0, p.z); p.pet.group.rotation.set(0, p.ry, 0); p.pet.group.scale.set(1, 1, 1); p.pet.hopUntil = 0;
        if (p.pet.head) p.pet.head.rotation.set(0, 0, 0);
        if (p.pet.tail) p.pet.tail.rotation.set(p.kind === 'cheetah' ? -0.22 : 0, 0, 0);
        if (p.pet.legs) for (const leg of p.pet.legs) leg.rotation.x = 0;
      }
    }
    bandLift = 0; bandParty = 0; bandFlare = 0; bandHold = 0;
    // Rin and Mochi go back to their own lives (unless we are still in the Secret Room, where chores stay off)
    danaiNextIdle = currentRoom === 'music' ? Infinity : performance.now() + 1200;
    danaiRoamAt = currentRoom === 'music' ? Infinity : performance.now() + 16000 + Math.random() * 7000;
    if (catPose === 'happy' && poseUntil === Infinity) { catPose = 'idle'; poseUntil = 0; }
    cat.group.rotation.z = 0;
    if (cat.group.visible) catTarget.set(cat.group.position.x, 0, cat.group.position.z);
    return was;
  }

  /* Per-frame band animation (called from the frame loop right after the visitors update, so it has the
     last word on Rin, Danny, Noya, Mochi, the pets and the party lights while the song plays). */
  function bandFrame(now, dt, t) {
    const dyn = roomData && roomData.dynamics && roomData.dynamics.band;
    // the band owns the room: no chores, no wandering off and no click-to-walk while it is on stage
    danaiGo = null; danaiAct = null; danaiNextIdle = Infinity; danaiRoamAt = Infinity;
    if (catDoor) catDoor = null;
    // ---- song clock + current beat ----
    if (bandTimeFn) { const v = bandTimeFn(); if (typeof v === 'number' && isFinite(v) && v >= 0) bandT = v; } else bandT += dt;
    const beat = bandAt(bandT, bandMap);
    bandBeat = beat;
    const newBeat = beat.part !== bandLastPart || beat.i !== bandLastI;
    if (newBeat) {
      bandLastPart = beat.part; bandLastI = beat.i;
      const d = Math.max(0.35, 1 - dt * 6);
      if (beat.part === 'main') {
        bandHit.kick = Math.max(bandHit.kick * d, beat.kick);
        bandHit.snare = Math.max(bandHit.snare * d, beat.snare);
        bandHit.hat = Math.max(bandHit.hat * 0.5, 0.3 + 0.55 * beat.hat + 0.25 * beat.loud);
        // fills: a kick without a backbeat rolls round the toms; a quiet beat rides the cymbal
        const fill = beat.snare < 0.3;
        bandHit.tomR = fill && beat.kick > 0.35 ? 0.45 + 0.55 * beat.loud : Math.max(bandHit.tomR * 0.5, 0);
        bandHit.tomL = fill && beat.kick > 0.35 ? (beat.i % 2 ? 0.45 + 0.55 * beat.loud : 0) : Math.max(bandHit.tomL * 0.6, 0);
        bandHit.floor = fill && beat.kick > 0.5 && beat.i % 2 === 0 ? 0.5 + 0.5 * beat.loud : Math.max(bandHit.floor * 0.6, 0);
        bandHit.ride = beat.snare < 0.42 ? 0.4 + 0.6 * beat.loud : Math.max(bandHit.ride * 0.3, 0.15 + 0.25 * beat.kick);
        const big = beat.i >= BAND_SONG.heavyBeat && (beat.i - BAND_SONG.heavyBeat) % 8 === 0;
        bandHit.crash = big ? 0.95 : bandHit.crash * 0.72;
        bandHit.loud = beat.loud;
        if (big) bandFlare = 1;
      } else if (beat.part === 'intro') {
        bandHit.hat = Math.max(bandHit.hat * 0.5, 0.25 + 0.5 * beat.strum);
        bandHit.strum = beat.strum; bandHit.off = beat.off; bandHit.loud = beat.loud;
      } else {
        bandHit.strum = beat.strum; bandHit.loud = beat.loud;
      }
    }
    const k8 = Math.exp(-dt * 8), k9 = Math.exp(-dt * 9), kh = Math.exp(-dt * 13);
    bandHit.kick *= k8; bandHit.snare *= k9; bandHit.strum *= k8; bandHit.off *= Math.exp(-dt * 10);
    bandHit.hat *= kh; bandHit.ride *= Math.exp(-dt * 4.5); bandHit.crash *= Math.exp(-dt * 2.1);
    bandHit.tomR *= Math.exp(-dt * 10); bandHit.tomL *= Math.exp(-dt * 10); bandHit.floor *= Math.exp(-dt * 9);
    bandFlare *= Math.exp(-dt * 2.4);
    bandLift += (1 - bandLift) * Math.min(1, dt * 4);
    // after the song the lights drop to a soft glow instead of the full party
    bandParty += ((bandEnded ? 0.2 : 1) - bandParty) * Math.min(1, dt * (bandEnded ? 1.6 : 2.6));
    const idle = bandEnded ? 1 : 0;

    // groove: a pulse that peaks on every beat and fades through it; stronger on loud/emphasised beats
    const pulse = Math.exp(-beat.ph * 3.4) * (beat.part === 'main' ? 0.45 + 0.55 * beat.loud : beat.part === 'intro' ? 0.25 + 0.35 * beat.strum : 0);
    bandGroove += (pulse - bandGroove) * Math.min(1, dt * 20);
    const g = bandGroove;
    const ph = beat.ph, bAng = ph * Math.PI * 2;

    // ---------------- Rin: Kuromi Strat ----------------
    {
      const rb = BAND_SPOT.rin;
      const e = Math.min(1, dt * 7);
      danai.group.position.x += (rb.x - danai.group.position.x) * e;
      danai.group.position.z += (rb.z - danai.group.position.z) * e;
      danai.group.position.y += (0 - danai.group.position.y) * e;
      let dyr = rb.ry - danai.group.rotation.y; while (dyr > Math.PI) dyr -= Math.PI * 2; while (dyr < -Math.PI) dyr += Math.PI * 2;
      danai.group.rotation.y += dyr * e;
      // lean into the song, rock on the beat, little knee bounce on the big hits
      const bw = danai.bodyWrap;
      const lean = 0.07 + 0.05 * g + 0.03 * Math.sin(bAng + 0.6);
      bw.rotation.x += (lean - bw.rotation.x) * Math.min(1, dt * 8);
      const rock = (1 - idle * 0.7) * Math.sin(bAng * 0.5 + 0.4) * 0.075 + 0.03 * Math.sin(t * 1.7) + idle * 0.05 * Math.sin(t * 1.3 + 0.4);
      bw.rotation.z += (rock - bw.rotation.z) * Math.min(1, dt * 8);
      bw.rotation.y += (Math.sin(bAng * 0.5) * 0.12 - bw.rotation.y) * Math.min(1, dt * 6);
      bw.position.y += (Math.abs(Math.sin(bAng * 0.5 + 0.4)) * 0.035 + g * 0.03 - bw.position.y) * Math.min(1, dt * 12);
      danai.head.rotation.x += ((0.06 + 0.1 * g + 0.05 * Math.sin(bAng + 1)) - danai.head.rotation.x) * Math.min(1, dt * 9);
      danai.head.rotation.z += (Math.sin(bAng * 0.5) * 0.08 - danai.head.rotation.z) * Math.min(1, dt * 8);
      danai.head.rotation.y += ((0.1 + Math.sin(bAng * 0.5) * 0.1) - danai.head.rotation.y) * Math.min(1, dt * 8);
      danai.legs.forEach((leg, i) => {
        const tap = 0.2 * g * (i === 0 ? 1 : 0.5) * Math.abs(Math.sin(bAng * 0.5));
        leg.rotation.x += ((0.03 + tap) - leg.rotation.x) * Math.min(1, dt * 14);
        leg.rotation.z += ((i === 0 ? -0.07 : 0.07) - leg.rotation.z) * Math.min(1, dt * 8);
      });
      // arms: two-bone IK onto the guitar itself. The fretting hand rides the fretboard (slow slides up and
      // down the neck plus a little vibrato), the strumming hand crosses the strings over the pickups —
      // down toward the floor on the beat, back up between beats, with a bigger swing on accented strums.
      const kA = Math.min(1, dt * 20);
      const strumAmp = 0.02 + 0.042 * Math.min(1, Math.max(beat.strum, beat.off)) + 0.018 * g;
      const swing = Math.cos(bAng);                               // +1 on the beat (down-stroke), -1 on the off-beat
      const wantStrum = 0.035 - strumAmp * swing;
      // her left hand frets up on the top half of the neck (guitar-local y ≈ 0.47…0.65 of the 0.24…0.87
      // fretboard): it slides along with the chord changes and adds a little vibrato on the loud beats
      const wantFret = 0.56 + 0.085 * Math.sin(bAng * 0.125 + 0.6) + 0.025 * Math.sin(bAng * 0.5);
      bandFretY += (wantFret - bandFretY) * Math.min(1, dt * 5);
      const vib = 0.005 * Math.sin(bAng * 2) * (0.35 + 0.65 * g);
      // hand spots in the guitar's own space (y up the neck, +z out in front of the strings), then in bodyWrap
      bandOnGuitar(0.0, bandFretY + vib, 0.075, bandTmpA);        // left hand: fingers wrapped round the upper neck
      bandOnGuitar(0.0, wantStrum, 0.105 + 0.008 * g, bandTmpB);  // right hand: just over the strings, middle of the body
      bandReach(danai.arms[1], bandTmpA.x, bandTmpA.y, bandTmpA.z, kA, danai.arms[1].reach);
      bandReach(danai.arms[0], bandTmpB.x, bandTmpB.y, bandTmpB.z, kA, danai.arms[0].reach);
      bandStrum = wantStrum;
    }

    // ---------------- Danny: drums ----------------
    {
      const dm = visitorRigs.danny.model;
      const dp = BAND_SPOT.danny;
      const e = Math.min(1, dt * 8);
      dm.group.position.x += (dp.x - dm.group.position.x) * e;
      dm.group.position.z += (dp.z - dm.group.position.z) * e;
      dm.group.position.y = dp.y + g * 0.02 - bandHit.crash * 0.03;
      dm.group.rotation.y += (0 - dm.group.rotation.y) * e;
      // seated: thighs forward and knees apart round the kick drum
      dm.legs.forEach((leg, i) => {
        leg.rotation.x += ((-1.12 + 0.05 * Math.sin(bAng * 0.5 + i)) - leg.rotation.x) * Math.min(1, dt * 9);
        leg.rotation.z += ((i === 0 ? -0.42 : 0.42) - leg.rotation.z) * Math.min(1, dt * 9);
      });
      dm.bodyWrap.rotation.x += ((0.17 + 0.06 * g + 0.05 * bandHit.crash) - dm.bodyWrap.rotation.x) * Math.min(1, dt * 9);
      dm.bodyWrap.rotation.z += ((bandHit.kick * 0.05 * Math.sin(bAng) + bandHit.snare * 0.04 * Math.sin(bAng + 1.4)) - dm.bodyWrap.rotation.z) * Math.min(1, dt * 10);
      dm.head.rotation.x += ((0.08 + 0.13 * g + 0.06 * Math.sin(bAng * 0.5)) - dm.head.rotation.x) * Math.min(1, dt * 14);
      dm.head.rotation.z += (Math.sin(bAng * 0.5 + 0.3) * 0.07 - dm.head.rotation.z) * Math.min(1, dt * 10);
      // which drums is each hand hitting right now?
      let rt = BAND_DRUM.hats, rAmp = 0.2, rHit = bandHit.hat;
      if (beat.part === 'main') {
        if (bandHit.crash > 0.45) { rt = BAND_DRUM.crash; rAmp = 0.3; rHit = bandHit.crash; }
        else if (bandHit.tomR > 0.3) { rt = BAND_DRUM.tomR; rAmp = 0.24; rHit = bandHit.tomR; }
        else if (bandHit.snare >= 0.42) { rt = BAND_DRUM.snare; rAmp = 0.28; rHit = bandHit.snare; }
      } else if (beat.part === 'outro' || beat.part === 'lull') { rt = BAND_DRUM.restR; rAmp = 0.04; rHit = 0; }
      let lt = BAND_DRUM.ride, lAmp = 0.2, lHit = bandHit.ride;
      if (beat.part === 'main') {
        if (bandHit.crash > 0.6) { lt = BAND_DRUM.crash; lAmp = 0.28; lHit = bandHit.crash; }
        else if (bandHit.floor > 0.35) { lt = BAND_DRUM.floor; lAmp = 0.22; lHit = bandHit.floor; }
        else if (bandHit.tomL > 0.35) { lt = BAND_DRUM.tomL; lAmp = 0.22; lHit = bandHit.tomL; }
      } else { lt = BAND_DRUM.restL; lAmp = 0.04; lHit = 0; }
      const kD = Math.min(1, dt * 24);
      const upR = 0.3 + 0.7 * (1 - Math.min(1, rHit)), upL = 0.3 + 0.7 * (1 - Math.min(1, lHit));
      // the drum spots are in Danny's own space; his torso leans and bobs, so bring them into bodyWrap
      // space (inverse of the bodyWrap matrix) before the IK aims the arms — the sticks land on the drums.
      dm.bodyWrap.updateMatrix(); bandInvM.copy(dm.bodyWrap.matrix).invert();
      const A0 = dm.arms[0];
      bandTmpA.set(rt[0], rt[1] + rAmp * upR, rt[2] - rAmp * 0.55 * upR).applyMatrix4(bandInvM);
      bandReach(A0, bandTmpA.x, bandTmpA.y, bandTmpA.z, kD, A0.reach);
      const A1 = dm.arms[1];
      bandTmpB.set(lt[0], lt[1] + lAmp * upL, lt[2] - lAmp * 0.55 * upL).applyMatrix4(bandInvM);
      bandReach(A1, bandTmpB.x, bandTmpB.y, bandTmpB.z, kD, A1.reach);
    }

    // ---------------- Noya: dancing out front ----------------
    {
      const nm = visitorRigs.noya.model;
      // ---- move schedule: a fresh dance move every 8 beats once the full band kicks in ----
      //      0 sway & wave · 1 sky point · 2 overhead clap & jumps · 3 twirl · 4 side kicks & pump · 5 disco point
      const hb = BAND_SONG.heavyBeat;
      const bar = beat.part === 'main' && beat.i >= hb ? Math.floor((beat.i - hb) / 8) : -1;
      if (bar !== bandNoyaBar) {
        bandNoyaBar = bar;
        bandNoyaMove = bar < 0 ? 0 : ((bar % 6) + 6) % 6;
      }
      // intro (bar -1) and the after-show pose (idle) each have their own routine; once a new bar starts
      // bandNoyaMove changes and the pose eases over to the new move
      const mv = idle ? -1 : (bar >= 0 ? bandNoyaMove : 0);
      // shared waves
      const sw8 = Math.sin(bAng * 0.125 + 0.5);      // one slow swing per bar (8 beats)
      const sw4 = Math.sin(bAng * 0.25 + 0.3);       // one swing per 4 beats
      const sw2 = Math.sin(bAng * 0.5);              // one swing per 2 beats
      const sw1 = Math.sin(bAng + 0.5);              // one swing per beat
      const bhop = Math.abs(Math.sin(ph * Math.PI)); // 0 on the beat, 1 on the half-beat
      // targets for this frame (filled per move, then eased into the rig so moves blend)
      let tx = BAND_SPOT.noya.x, tz = BAND_SPOT.noya.z - 0.05, yawO = 0, hopAmp = 0.05 + 0.04 * g, hopHi = 0;
      let leanZ = 0, leanX = 0.04 + 0.07 * g, headZ = 0, headX = -0.06 + 0.06 * sw2, headY = 0;
      let flare = 0.06 * g;
      // arms as [arm.x, arm.z, fore.x] — index 0 is her right (-x side), 1 her left (+x side)
      const t0 = [-0.35, -0.25, -0.3], t1 = [-0.35, 0.25, -0.3];
      let lx0 = -0.05 * bhop, lz0 = -0.09, lx1 = -0.05 * bhop, lz1 = 0.09;   // leg targets (x = kick forward, z = out to the side)
      let spinTo = null;
      const spinRest = Math.round(bandNoyaSpin / (Math.PI * 4)) * Math.PI * 4;   // nearest full twin-twirl rest angle
      if (mv === -1) {
        // after the show: one arm high in a proud wave, the other on her hip, swaying gently
        const wv = Math.sin(t * 3.2);
        tx = BAND_SPOT.noya.x + 0.12 * Math.sin(t * 0.8); tz = BAND_SPOT.noya.z - 0.08; yawO = 0.15 * Math.sin(t * 0.8);
        hopAmp = 0; leanX = 0.03 + 0.03 * Math.sin(t * 1.3); leanZ = 0.07 * Math.sin(t * 0.9);
        headZ = 0.08 * Math.sin(t * 0.9); headX = -0.04; headY = 0.18 * Math.sin(t * 0.8);
        t1[0] = -2.35 + 0.14 * wv; t1[1] = 0.42 + 0.28 * wv; t1[2] = -0.22 - 0.2 * wv;
        t0[0] = -0.3; t0[1] = -0.6; t0[2] = -1.25;
        spinTo = spinRest;
      } else if (mv === 0) {
        // 0 · sway & wave: step side to side, one arm high and waving, the other out low
        const wv = Math.sin(bAng * 0.5 + 0.4);
        tx = BAND_SPOT.noya.x + sw8 * 0.34; tz = BAND_SPOT.noya.z - 0.06 + 0.1 * Math.sin(bAng * 0.125 + 1.6);
        yawO = sw8 * 0.42;
        hopAmp = 0.045 + 0.05 * g + 0.04 * bandHit.loud * g;
        leanZ = 0.13 * sw8 + 0.03 * Math.sin(t * 6); leanX = 0.04 + 0.06 * g;
        headZ = 0.15 * sw8; headX = -0.06 + 0.05 * Math.sin(bAng * 0.25); headY = 0.24 * sw8;
        t1[0] = -2.5 - 0.2 * g; t1[1] = 0.42 + 0.34 * wv; t1[2] = -0.25 + 0.32 * wv;
        t0[0] = -0.45 - 0.2 * g; t0[1] = -1.05 - 0.12 * bandHit.loud; t0[2] = -0.32 + 0.2 * Math.sin(bAng + 1);
        lx0 = -0.07 * bhop; lx1 = -0.07 * bhop; lz0 = -0.09 - 0.1 * sw8; lz1 = 0.09 - 0.1 * sw8;
        spinTo = spinRest;
      } else if (mv === 1) {
        // 1 · sky point: point up at the sky with one arm, the other hand on the hip, then swap
        const up1 = 0.5 + 0.5 * sw2, up0 = 1 - up1;
        const pt = Math.sin(t * 10);
        t1[0] = -1.0 - 1.72 * up1; t1[1] = 0.88 - 0.6 * up1 + 0.08 * pt * up1; t1[2] = -1.12 + 0.98 * up1;
        t0[0] = -1.0 - 1.72 * up0; t0[1] = -(0.88 - 0.6 * up0 + 0.08 * pt * up0); t0[2] = -1.12 + 0.98 * up0;
        tx = BAND_SPOT.noya.x + 0.12 * sw2; tz = BAND_SPOT.noya.z - 0.05 + 0.05 * sw1;
        yawO = 0.34 * sw2;
        hopAmp = 0.035 + 0.055 * g + 0.05 * bandHit.loud * g;
        leanZ = 0.06 * sw2; leanX = 0.02 + 0.05 * g;
        headZ = 0.08 * sw2; headX = -0.2 + 0.04 * g; headY = 0.16 * sw2;
        lx0 = -0.3 * Math.max(0, sw2) - 0.06 * bhop; lx1 = -0.3 * Math.max(0, -sw2) - 0.06 * bhop;
        spinTo = spinRest;
      } else if (mv === 2) {
        // 2 · overhead clap & jumps: both arms up high, clapping on the beat, big hops on loud beats
        const clap = Math.abs(Math.sin(bAng)) * (0.55 + 0.45 * g);
        t0[0] = -2.72 + 0.08 * clap; t0[1] = -(0.24 + 0.32 * clap); t0[2] = -0.22 - 0.36 * clap;
        t1[0] = -2.72 + 0.08 * clap; t1[1] = 0.24 + 0.32 * clap; t1[2] = -0.22 - 0.36 * clap;
        tx = BAND_SPOT.noya.x + 0.1 * sw8; tz = BAND_SPOT.noya.z - 0.16;
        yawO = 0.12 * sw4;
        hopAmp = 0.06 + 0.1 * g + 0.09 * bandHit.loud * g;
        leanZ = 0.04 * sw8; leanX = 0.01 + 0.07 * g;
        headZ = 0.06 * sw2; headX = -0.14 - 0.06 * g; headY = 0.06 * sw4;
        lx0 = -0.18 * bhop; lx1 = -0.18 * bhop; lz0 = -0.12 - 0.08 * bhop; lz1 = 0.12 + 0.08 * bhop;
        flare = 0.12 * bhop + 0.06 * g;
        spinTo = spinRest;
      } else if (mv === 3) {
        // 3 · twirl: two full spins across the bar with her arms out wide; the skirt flares as she turns
        const sb = beat.i - hb - bar * 8 + ph;                    // 0..8 through the bar
        const turns = 2;
        spinTo = Math.round(bandNoyaSpin / (Math.PI * 2 * turns)) * Math.PI * 2 * turns + (sb / 8) * Math.PI * 2 * turns;
        t0[0] = -0.18; t0[1] = -1.28 - 0.1 * g; t0[2] = -0.12 + 0.08 * sw1;
        t1[0] = -0.18; t1[1] = 1.28 + 0.1 * g; t1[2] = -0.12 - 0.08 * sw1;
        tx = BAND_SPOT.noya.x + 0.16 * Math.sin(sb * 0.42); tz = BAND_SPOT.noya.z - 0.08 + 0.07 * sw4;
        yawO = 0.1 * Math.sin(sb * 0.8);
        hopAmp = 0.035 + 0.055 * g + 0.04 * bandHit.loud * g;
        leanZ = 0.1 * Math.sin(sb * 0.8); leanX = 0.02 + 0.04 * g;
        headZ = 0.12 * Math.sin(sb * 0.8); headX = -0.04; headY = 0.1 * Math.sin(sb * 0.8 + 1);
        lx0 = -0.1 * sw4; lx1 = 0.1 * sw4; lz0 = -0.1; lz1 = 0.1;
        flare = 0.34;
        hopHi = 0.03;
      } else if (mv === 4) {
        // 4 · side kicks & pump: alternate side kicks with both arms pumping up and down
        const kw = Math.sin(bAng + 0.5 + Math.PI);               // +1 → left leg kicks, -1 → right leg
        const pump = 0.5 + 0.5 * Math.cos(bAng);
        t0[0] = -0.6 - 0.7 * pump; t0[1] = -0.42 - 0.3 * pump; t0[2] = -1.45 + 0.85 * pump;
        t1[0] = -0.6 - 0.7 * pump; t1[1] = 0.42 + 0.3 * pump; t1[2] = -1.45 + 0.85 * pump;
        tx = BAND_SPOT.noya.x - 0.26 * kw; tz = BAND_SPOT.noya.z - 0.06;
        yawO = 0.2 * kw;
        hopAmp = 0.03 + 0.05 * g + 0.04 * bandHit.loud * g;
        leanZ = -0.15 * kw; leanX = 0.03 + 0.05 * g;
        headZ = -0.1 * kw; headX = -0.05; headY = 0.2 * kw;
        const out1 = Math.max(0, kw), out0 = Math.max(0, -kw);
        lx0 = -0.05 * bhop; lx1 = -0.05 * bhop;
        lz0 = -(0.08 + 0.62 * out0); lz1 = 0.08 + 0.62 * out1;
        flare = 0.16 * Math.max(out0, out1) + 0.06 * g;
        spinTo = spinRest;
      } else {
        // 5 · disco point: one arm points high, the other low, swapping every beat, hips swinging
        const d = sw2 >= 0 ? Math.pow(Math.abs(sw2), 0.6) : -Math.pow(Math.abs(sw2), 0.6);   // -1..1
        const w1 = 0.5 + 0.5 * d, w0 = 1 - w1;
        t1[0] = -2.3 * w1 - 0.3 * (1 - w1); t1[1] = 0.92 * w1 + 0.18 * (1 - w1); t1[2] = -0.14 - 0.5 * (1 - w1);
        t0[0] = -2.3 * w0 - 0.3 * (1 - w0); t0[1] = -(0.92 * w0 + 0.18 * (1 - w0)); t0[2] = -0.14 - 0.5 * (1 - w0);
        tx = BAND_SPOT.noya.x + 0.28 * sw8; tz = BAND_SPOT.noya.z - 0.05 + 0.1 * sw4;
        yawO = 0.3 * d;
        hopAmp = 0.03 + 0.055 * g + 0.04 * bandHit.loud * g;
        leanZ = 0.14 * d; leanX = 0.03 + 0.05 * g;
        headZ = 0.08 * d; headX = -0.1 - 0.06 * Math.abs(d); headY = 0.24 * d;
        lx0 = -0.05 * bhop; lx1 = -0.05 * bhop; lz0 = -0.08 - 0.06 * Math.max(0, -d); lz1 = 0.08 + 0.06 * Math.max(0, d);
        spinTo = spinRest;
      }
      // twirl: ease the angle along the path (never the short way round)
      if (spinTo !== null) bandNoyaSpin += (spinTo - bandNoyaSpin) * Math.min(1, dt * 6);
      // ease position, facing and body channels so each new move blends in smoothly
      const e = Math.min(1, dt * 5), k9 = Math.min(1, dt * 9), kA = Math.min(1, dt * 11);
      bandNoyaPos.x += (tx - bandNoyaPos.x) * e; bandNoyaPos.z += (tz - bandNoyaPos.z) * e;
      bandNoyaYaw += ((BAND_SPOT.noya.ry + yawO) - bandNoyaYaw) * Math.min(1, dt * 6);
      nm.group.position.set(bandNoyaPos.x, 0, bandNoyaPos.z);
      nm.group.rotation.y = bandNoyaYaw + bandNoyaSpin;
      // hop on the beat (plus any extra lift the move wants)
      const hop = bhop * hopAmp + hopHi * Math.max(0, Math.sin(ph * Math.PI)) * (1 - idle);
      nm.group.position.y = hop;
      const bw = nm.bodyWrap;
      // undo any previous frame's spin on the bodyWrap: only the group turns
      bw.rotation.z += (leanZ - bw.rotation.z) * k9;
      bw.rotation.x += (leanX - bw.rotation.x) * k9;
      bw.rotation.y += (0 - bw.rotation.y) * k9;
      bw.position.y += (0 - bw.position.y) * k9;
      nm.head.rotation.z += (headZ - nm.head.rotation.z) * k9;
      nm.head.rotation.x += (headX - nm.head.rotation.x) * k9;
      nm.head.rotation.y += (headY - nm.head.rotation.y) * Math.min(1, dt * 8);
      // legs: kicks, hops and tiptoe steps (leg 0 = her right, leg 1 = her left)
      nm.legs.forEach((leg, i) => {
        const wantX = i === 0 ? lx0 : lx1, wantZ = i === 0 ? lz0 : lz1;
        leg.rotation.x += (wantX - leg.rotation.x) * Math.min(1, dt * 14);
        leg.rotation.z += (wantZ - leg.rotation.z) * Math.min(1, dt * 12);
      });
      // arms
      const a0 = nm.arms[0], a1 = nm.arms[1];
      a0.arm.rotation.x += (t0[0] - a0.arm.rotation.x) * kA;
      a0.arm.rotation.z += (t0[1] - a0.arm.rotation.z) * kA;
      a0.fore.rotation.x += (t0[2] - a0.fore.rotation.x) * kA;
      a1.arm.rotation.x += (t1[0] - a1.arm.rotation.x) * kA;
      a1.arm.rotation.z += (t1[1] - a1.arm.rotation.z) * kA;
      a1.fore.rotation.x += (t1[2] - a1.fore.rotation.x) * kA;
      // her skirt, hood tips and belt charms swing with the dance
      if (nm.skirt) {
        nm.skirt.rotation.z += ((0.26 * leanZ - 0.1 * Math.sin(bAng)) - nm.skirt.rotation.z) * Math.min(1, dt * 12);
        nm.skirt.rotation.x += ((flare + 0.08 * Math.max(0, Math.cos(bAng * 0.5))) - nm.skirt.rotation.x) * Math.min(1, dt * 12);
      }
      if (nm.hoodTips) nm.hoodTips.forEach((tip, i) => {
        const s = i === 0 ? -1 : 1;
        tip.rotation.z = -s * 0.78 + Math.sin(bAng * 0.5 + i * 1.7) * 0.22 + 0.1 * g * s + 0.25 * leanZ;
        tip.rotation.x = -0.12 + Math.cos(bAng + i * 1.3) * 0.14 + hop * 2.2;
      });
      if (nm.charms) nm.charms.forEach((c, i) => {
        c.rotation.z = Math.sin(bAng * 0.5 + i * 1.4) * 0.35 + Math.sin(t * 5 + i) * 0.1 + 0.3 * leanZ;
        c.rotation.x = -0.25 + Math.sin(bAng + i * 0.8) * 0.25 + Math.abs(Math.sin(ph * Math.PI)) * 0.3;
      });
    }

    // ---------------- Mochi + the pets on the side stage ----------------
    {
      // every bar line once the full band is in comes with a big crash: that's when Mochi adds a twirl
      const hbC = BAND_SONG.heavyBeat;
      const cbar = beat.part === 'main' && beat.i >= hbC ? Math.floor((beat.i - hbC) / 8) : -1;
      if (cbar !== bandCatBar) {
        bandCatBar = cbar;
        if (cbar >= 0 && !idle) bandCatTwirlTo += Math.PI * 2;
      }
      bandCatTwirl += (bandCatTwirlTo - bandCatTwirl) * Math.min(1, dt * 4.2);
      const live = 1 - idle;
      const cp = BAND_SPOT.cat;
      if (cat.group.visible && !catCarried) {
        const e = Math.min(1, dt * 6);
        // Mochi keeps to his own corner of the rug: a little side sway, a hop on every beat and a twirl per bar
        const cx = cp.x + Math.sin(bAng * 0.25 + 0.9) * 0.045, cz = cp.z + Math.sin(bAng * 0.5 + 0.3) * 0.03;
        cat.group.position.x += (cx - cat.group.position.x) * e;
        cat.group.position.z += (cz - cat.group.position.z) * e;
        const mhop = Math.abs(Math.sin(ph * Math.PI + 0.35));
        cat.group.position.y = mhop * (0.035 + 0.075 * g + 0.05 * bandHit.loud * g) * live;
        cat.group.rotation.y = cp.ry + 0.22 * Math.sin(bAng * 0.25 + 0.5) + bandCatTwirl;
        cat.group.rotation.z = 0.06 * Math.sin(bAng * 0.5 + 0.8) * (0.4 + 0.6 * g) * live;
        catTarget.set(cx, 0, cz);
        catPose = 'happy'; poseUntil = Infinity;
        catBiz = null; catCall = null; followDanai = false; catDoor = null;
        // dance with the rig itself: a nodding head, a tilt on the beat and a lively tail swish
        if (cat.head) {
          cat.head.rotation.x = -0.1 + 0.15 * Math.sin(bAng * 0.5 + 0.4) * (0.5 + 0.5 * g) - 0.1 * mhop * g * live;
          cat.head.rotation.y = 0.3 * Math.sin(bAng * 0.25 + 0.8);
          cat.head.rotation.z = 0.12 + 0.14 * Math.sin(bAng + 0.5) * (0.4 + 0.6 * g);
        }
        if (cat.tail) cat.tail.rotation.x = 0.82 + 0.14 * Math.sin(bAng * 0.5 + 0.2);
        if (cat.tailSegs) cat.tailSegs.forEach((seg, i) => {
          seg.rotation.y = Math.sin(bAng + i * 0.6) * (0.24 + 0.16 * g) * (i === 0 ? 0.6 : 1);
          seg.rotation.x = -0.12 + 0.08 * Math.sin(bAng + i * 0.5);
        });
      }
      if (dyn) {
        // the animal crew: two rows, each pet with its own dance and never straying more than a few centimetres
        // from its own spot on the rug, so neighbours can never bump or clip into each other
        for (let i = 0; i < dyn.pets.length; i++) {
          const P = dyn.pets[i], pet = P.pet, gp = pet.group;
          const sd = bandPetSeed[i] ?? i * 1.7;
          const hp = Math.abs(Math.sin(ph * Math.PI + 0.3 + i * 0.28));      // on the beat, slightly staggered
          const hopBase = P.kind === 'calico' ? 0.095 : P.kind === 'cheetah' ? 0.06 : 0.075;
          const hop = hopBase * hp * (0.3 + 0.7 * g + 0.45 * bandHit.loud * g) * live;
          gp.position.x = P.x + Math.sin(bAng * 0.25 + sd) * 0.045;
          gp.position.z = P.z + Math.sin(bAng * 0.5 + sd * 1.6) * 0.03;
          gp.position.y = hop;
          gp.rotation.y = P.ry + Math.sin(bAng * 0.25 + sd + 0.7) * 0.26 * (0.5 + 0.5 * g) + 0.14 * Math.sin(bAng + sd) * g * live;
          gp.rotation.z = Math.sin(bAng * 0.5 + sd) * 0.085 * g * live;
          gp.rotation.x = P.kind === 'calico' ? 0 : -0.1 * hp * g * live;
          // squash & stretch on the hop
          const st = hp * (0.05 + 0.09 * g) * live;
          gp.scale.set(1 - st * 0.45, 1 + st, 1 - st * 0.45);
          const legs = pet.legs || [], head = pet.head, tail = pet.tail;
          if (P.kind === 'calico') {
            // Peggy the calico: dainty paw taps and head tilts, tail held high and swishing on the beat
            if (head) {
              head.rotation.z = 0.16 * Math.sin(bAng * 0.5 + 0.6) * g + 0.06 * Math.sin(bAng + sd);
              head.rotation.x = -0.05 + 0.1 * Math.sin(bAng + sd) * g * live;
              head.rotation.y = 0.3 * Math.sin(bAng * 0.25 + sd);
            }
            if (tail) { tail.rotation.z = Math.sin(bAng + 0.3) * (0.42 + 0.3 * g); tail.rotation.x = 0.12 * Math.sin(bAng * 0.5) * g; }
            if (legs.length >= 4) {
              legs[1].rotation.x = -0.38 * Math.max(0, Math.sin(bAng)) * (0.4 + 0.6 * g) * live;
              legs[3].rotation.x = -0.38 * Math.max(0, Math.sin(bAng + Math.PI)) * (0.4 + 0.6 * g) * live;
            }
          } else if (P.kind === 'cheetah') {
            // Zippy the cheetah: alternating front-paw pumps, big sweeping tail and wiggling ears
            if (head) {
              head.rotation.z = 0.16 * Math.sin(bAng + 0.5) * (0.4 + 0.6 * g);
              head.rotation.x = -0.06 - 0.13 * Math.sin(bAng * 0.5 + 0.3) * g * live;
              head.rotation.y = 0.26 * Math.sin(bAng * 0.25 + 0.8);
            }
            if (tail) { tail.rotation.y = Math.sin(bAng * 0.5 + 1.1) * (0.42 + 0.24 * g); tail.rotation.x = -0.22 + 0.2 * hp * live; }
            if (pet.ears) pet.ears.forEach((ear, k) => {
              const s = k ? 1 : -1;
              ear.rotation.z = -s * (0.4 + 0.11 * Math.sin(bAng + k * 1.6) * g + 0.08 * hp * live);
            });
            if (legs.length >= 4) {
              legs[1].rotation.x = -0.45 * Math.max(0, Math.sin(bAng + 0.9)) * (0.45 + 0.55 * g) * live;
              legs[3].rotation.x = -0.45 * Math.max(0, Math.sin(bAng + 0.9 + Math.PI)) * (0.45 + 0.55 * g) * live;
              legs[0].rotation.x = legs[2].rotation.x = 0.14 * hp * live;
            }
          } else {
            // Biscuit the husky: bouncy head bob, fast tail wag and both front paws pumping on the beat
            if (head) {
              head.rotation.x = -0.04 + 0.18 * Math.sin(bAng + 0.6) * (0.35 + 0.65 * g) * live - 0.09 * hp * live;
              head.rotation.z = 0.13 * Math.sin(bAng * 0.5 + 0.2) * g;
              head.rotation.y = 0.3 * Math.sin(bAng * 0.25 + 1.2);
            }
            if (tail) { tail.rotation.z = Math.sin(bAng * 2 + sd) * (0.34 + 0.3 * g); tail.rotation.x = Math.sin(bAng + 0.4) * 0.16 * g * live; }
            if (legs.length >= 4) {
              legs[1].rotation.x = legs[3].rotation.x = -0.36 * hp * (0.4 + 0.6 * g) * live;
              legs[0].rotation.x = legs[2].rotation.x = 0.16 * hp * live;
            }
          }
          pet.hopUntil = 0;
        }
        // the ring and the rug glow with the beat
        dyn.animalRing.material.emissiveIntensity = 0.3 + 0.7 * g + 0.3 * bandHit.kick;
        dyn.animalRug.material.emissiveIntensity = 0.1 + 0.3 * g;
      }
    }

    // ---------------- party lights, mirror ball, drum kit shimmy ----------------
    if (dyn) {
      const P = bandParty;
      dyn.on = P;
      // spot heads sweep the room in time; lenses and beams pulse with the groove
      const sweep = bAng * 0.25;
      for (let i = 0; i < dyn.party.length; i++) {
        const p = dyn.party[i];
        const ph2 = sweep + i * 2.094;
        p.head.rotation.y = Math.sin(ph2) * 0.75 + Math.sin(t * 0.7 + i) * 0.15;
        p.head.rotation.x = 0.35 + Math.sin(ph2 * 1.0 + 1.1) * 0.28 + 0.1 * g;
        p.head.rotation.z = Math.sin(ph2 * 0.5 + i) * 0.12;
        p.lensMat.emissiveIntensity = P * (1.5 + 2.2 * g + 1.5 * bandHit.kick);
        p.spot.intensity = P * (16 + 26 * g + 22 * bandHit.kick + 26 * bandFlare * (i === 1 ? 1 : 0.6));
        // aim the actual light with the head: each beam sweeps across the dance floor
        const tx = Math.sin(ph2) * 2.6 + 0.5, tz = 1.2 + Math.cos(ph2 * 0.5 + i * 1.3) * 1.7;
        p.spot.target.position.set(tx, 0.3, tz);
      }
      dyn.washA.intensity = P * (4 + 8 * g + 5 * bandHit.kick);
      dyn.washB.intensity = P * (4 + 8 * g + 5 * bandHit.snare);
      dyn.ballLight.intensity = P * (3 + 6 * g + 6 * bandFlare);
      // mirror ball: speeds up when the band kicks in, little extra spin on accents
      bandSpin += dt * P * (0.7 + 0.5 * bandGroove + 0.9 * bandHit.kick);
      dyn.ballG.rotation.y = bandSpin;
      dyn.ballG.position.y = 3.62 + Math.sin(t * 1.3) * 0.02;
      // riser LEDs chase round in time with the beat
      for (let i = 0; i < dyn.riserLights.length; i++) {
        const m = dyn.riserLights[i];
        const w = 0.5 + 0.5 * Math.sin(bAng * 0.5 - i * 0.9);
        m.emissiveIntensity = 0.25 + P * (0.5 + 2.6 * w * (0.35 + 0.65 * Math.max(g, bandHit.kick)));
      }
      // the kit plays itself: kick head thumps, snare head twitches, cymbals bob and tilt
      const K = dyn.kit;
      K.kickHead.scale.set(1 + bandHit.kick * 0.035, 1 + bandHit.kick * 0.035, 1);
      K.snareHead.rotation.x = -bandHit.snare * 0.05;
      K.hhTop.position.y = 0.925 + bandHit.hat * 0.028;
      K.crash.rotation.x = 0.1 + bandHit.crash * 0.22 * Math.sin(t * 18);
      K.crash.rotation.z = 0.24 + bandHit.crash * 0.1;
      K.ride.rotation.x = 0.08 + bandHit.ride * 0.09 * Math.sin(t * 15 + 1);
      K.ride.rotation.z = -0.18 - bandHit.ride * 0.07;
      // the amp's grille cloth doesn't move, but the mirror ball light catches the guitar on its stand
    }
  }

  /* ----- Rin's shower mode -----
     While she is under the spray her everyday outfit (skirt, top, cardigan, neck bow, sleeves and
     footwear) is swapped for a modest pastel shower set, wrapped in a frothy censor cloud, and a
     fluffy towel takes over at the very end. `danaiSockId` / `danaiShoeId` remember the player's
     chosen socks and shoes so they come straight back when the shower ends. */
  let danaiShowerOn = false, danaiShowerTowel = false;
  let danaiSockId = 'whiteKnee', danaiShoeId = 'maryJanes';

  function applyDanaiFootwear() {
    const show = !danaiShowerOn;
    for (const id in danai.sockGroups) {
      const on = show && id === danaiSockId;
      const list = danai.sockGroups[id];
      for (let i = 0; i < list.length; i++) list[i].visible = on;
    }
    for (const id in danai.shoeGroups) {
      const on = show && id === danaiShoeId;
      const list = danai.shoeGroups[id];
      for (let i = 0; i < list.length; i++) list[i].visible = on;
    }
  }

  function setDanaiShowerState(on, towel = false) {
    const wantOn = !!on, wantTowel = wantOn && !!towel;
    if (danaiShowerOn === wantOn && danaiShowerTowel === wantTowel) return;
    danaiShowerOn = wantOn; danaiShowerTowel = wantTowel;
    if (danai.outfit) danai.outfit.visible = !wantOn;
    if (danai.armSleeves) for (let i = 0; i < danai.armSleeves.length; i++) danai.armSleeves[i].visible = !wantOn;
    applyDanaiFootwear();
    if (danai.showerWear) danai.showerWear.visible = wantOn && !wantTowel;
    if (danai.showerTowel) danai.showerTowel.visible = wantTowel;
    if (danai.showerCensor) danai.showerCensor.visible = wantOn && !wantTowel;
    if (danai.showerBubbles) danai.showerBubbles.visible = false;
  }

  // Recolour Rin / swap her hair and accessory from the chosen look (skin, hair, top, bottom, accessory).
  function applyDanaiLook(look) {
    const L = { ...DANAI_DEFAULT_LOOK, ...(look || {}) };
    const m = danai.mats;
    const hairC = danaiLookValue('hairColor', L.hairColor).hex;
    const topC = danaiLookValue('top', L.top).hex;
    const bot = danaiLookValue('bottom', L.bottom);
    const acc = danaiLookValue('accessory', L.accessory);
    m.skin.color.set(danaiLookValue('skin', L.skin).hex);
    m.hair.color.set(hairC);
    const isKitty = L.top === 'kitty';
    m.sweater.color.set(topC);
    // trims (plackets, hems, pockets, cuffs) are a soft lighter tone of the top — never a dark red
    if (isKitty) m.sweaterDeep.color.set('#ff6f95'); else m.sweaterDeep.color.set(topC).lerp(new THREE.Color(0xffffff), 0.3);
    m.trousers.color.set(bot.hex);
    m.legStripe.color.set(bot.stripe || '#ffc4da');
    m.accMat.color.set(acc.hex);
    m.accDeep.color.set(acc.hex).multiplyScalar(0.72);
    danai.neckBow.visible = isKitty;
    for (const k in danai.hairStyles) danai.hairStyles[k].visible = k === (danai.hairStyles[L.hair] ? L.hair : 'long');
    danai.acc.bow.visible = L.accessory === 'bow';
    danai.acc.band.visible = L.accessory === 'scarfBlue' || L.accessory === 'scarfRed';
    danai.acc.glasses.visible = L.accessory === 'glasses';
    danai.acc.flower.visible = L.accessory === 'flower';
    danai.acc.headscarf.visible = L.accessory === 'headscarf';
    danai.acc.sunhat.visible = L.accessory === 'sunhat';
    danai.acc.hoops.visible = L.accessory === 'hoops';
    m.scarfMat.color.set(acc.hex);        // headscarf takes the accessory colour (candy pink blue by default)
    // socks & shoes: unknown / missing ids fall back to the classic white knee socks and Mary Janes
    danaiSockId = danai.sockGroups[L.socks] ? L.socks : 'whiteKnee';
    danaiShoeId = danai.shoeGroups[L.shoes] ? L.shoes : 'maryJanes';
    applyDanaiFootwear();
  }
  applyDanaiLook(DANAI_DEFAULT_LOOK);

  /* ----- Rin state (she walks around and keeps house) ----- */
  const danaiTarget = new THREE.Vector3(-2.4, 0, 1.4);
  let danaiAct = null;           // current activity: { name, label, started, performMs, endsAt, until, idle }
  let danaiLook = null;          // [x, z] she turns to face while acting
  let danaiWalkPhase = 0;
  let danaiNextIdle = performance.now() + 1500;
  let danaiRoamAt = performance.now() + 11000 + Math.random() * 6000;   // when she next fancies a wander to another room
  let danaiLastExplicitAt = -1e9;      // last time the player asked Rin to do something (she holds off wandering for a bit)
  const DANAI_ROOMS = ['living', 'kitchen', 'bedroom', 'bathroom'];
  let danaiLastIdle = '';
  let danaiOwned = () => false;
  const DANAI_BOUND = 4.1;
  let danaiGo = null;            // click-to-walk: { x, z, t0 } while Rin walks to a spot the player tapped
  // a soft ring on the floor marking where the player asked Rin to go
  const destRing = new THREE.Mesh(
    new THREE.RingGeometry(0.17, 0.25, 30),
    new THREE.MeshBasicMaterial({ color: 0xfff1d0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
  );
  destRing.rotation.x = -Math.PI / 2;
  destRing.visible = false;
  destRing.renderOrder = 2;
  scene.add(destRing);
  let lastState = null;      // kept so Rin can notice a smelly litter tray or an empty bowl on her own

  // A gentle idle line the UI can show as a caption ("Rin is watering the blossom tree…").
  let danaiCaption = '';
  let danaiCaptionUntil = 0;

  // Cached canvas textures are shared between rooms, so only geometries and materials are disposed here —
  // plus per-instance textures marked userData.own (the hung snapshot photos in hangPhotos).
  function disposeGroup(group) {
    group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => {
          if (m.map && m.map.userData && m.map.userData.own) m.map.dispose?.();
          m.dispose?.();
        });
      }
    });
  }

  /* Phase for the outside view and lighting: the Secret Room (the Rin and Friends concert room) is always a
     night-time venue, whatever the real clock says — the clock itself keeps running for everything else. */
  function outsidePhase() { return currentRoom === 'music' ? 'night' : phase; }

  function applyPhase() {
    const ph0 = outsidePhase();
    const isNight = ph0 === 'night';
    const isDusk = ph0 === 'dusk';
    const isDawn = ph0 === 'dawn';
    // the sun travels across the room: soft gold in the morning, warm across noon,
    // low and amber at dusk, cool blue moonlight at night
    sun.intensity = isNight ? 0.28 : isDusk ? 1.6 : isDawn ? 1.35 : 2.45;
    sun.color.set(isNight ? 0x9fb4e0 : isDusk ? 0xffa268 : isDawn ? 0xffd2ae : 0xfff2d6);
    sun.position.set(isNight ? 5 : isDusk ? -5.5 : isDawn ? 5.5 : 2.2, isNight ? 8 : isDusk ? 5.5 : isDawn ? 6.5 : 10.5, isDusk ? 4.5 : 6.5);
    hemi.intensity = isNight ? 0.34 : isDusk ? 0.62 : isDawn ? 0.74 : 0.9;
    hemi.color.set(isNight ? 0x8aa0d8 : isDusk ? 0xffc09a : isDawn ? 0xffdcc2 : 0xfff3dc);
    hemi.groundColor.set(isNight ? 0x2a2746 : isDusk ? 0x7a4636 : isDawn ? 0x6b4a3a : 0x7a5a44);
    ambient.intensity = isNight ? 0.3 : isDusk ? 0.28 : isDawn ? 0.28 : 0.34;
    ambient.color.set(isNight ? 0x8f96d8 : isDusk ? 0xffc6a8 : isDawn ? 0xffe2cf : 0xfff4e2);
    windowLight.intensity = isNight ? 0.7 : isDusk ? 0.85 : isDawn ? 0.7 : 0.45;
    windowLight.color.set(isNight ? 0x9fb8ff : isDusk ? 0xffc890 : isDawn ? 0xffdcc0 : 0xcfe4ff);
    renderer.toneMappingExposure = isNight ? 0.92 : isDusk ? 1.0 : isDawn ? 1.02 : 1.08;
    scene.background.setHex(isNight ? 0x120e22 : isDusk ? 0x3a1f2e : isDawn ? 0x2c2133 : 0x241a20);

    if (roomData) {
      const dyn = roomData.dynamics;
      const sky = dyn.shell.userData.sky;
      if (sky) {
        const tex = skyTexture(ph0);
        sky.map = tex; sky.emissiveMap = tex;
        sky.emissiveIntensity = isNight ? 0.75 : isDusk ? 1.05 : 0.95;
        sky.needsUpdate = true;
      }
      const lamp = roomData.lights?.lamp;
      if (lamp) {
        const on = lampOn;
        if (lamp.userData.light) {
          lamp.userData.light.intensity = on ? (isNight ? 18 : isDusk ? 11 : 5) : 0;
          lamp.userData.light.visible = on;
        }
        if (lamp.userData.shade) lamp.userData.shade.material.emissiveIntensity = on ? 1.0 : 0.1;
        if (lamp.userData.bulb) lamp.userData.bulb.material.emissiveIntensity = on ? 1.2 : 0.05;
      }
      // moon lamp only glows when switched on (and always a little at night)
      const ml = dyn.moonLight;
      if (ml) ml.intensity = (lampOn ? (isNight ? 11 : 2.5) : 0);
      const moonLamp = dyn.moonLamp;
      if (moonLamp && moonLamp.children[0]) {
        const mm = moonLamp.children[0].material;
        if (mm && mm.emissive) mm.emissiveIntensity = lampOn ? (isNight ? 1.3 : 0.55) : 0.08;
      }
    }
  }

  function setRoom(roomName, state, onReady, opts = {}) {
    currentRoom = roomName;
    roomToken++;
    // changing rooms puts the handheld phone away: the camera eases back out to the room view
    hand.kind = null; hand.want = 0; hand.selfieWant = 0; hand.yaw = 0; hand.pitch = 0;
    // a treat mid-toss belongs to the room we are leaving: drop it, or the interrupted animation
    // would leave Mochi thinking he is still busy with it for good
    if (treatAnim) { treatAnim = null; treat.visible = false; }
    if (roomData) { roomHolder.remove(roomData.group); disposeGroup(roomData.group); }
    const owned = (id) => state.furniture.includes(id) && !state.stowed.includes(id);
    danaiOwned = owned;
    if (roomName === 'park') roomData = buildPark();
    else if (roomName === 'kitchen') roomData = buildKitchen(state, owned);
    else if (roomName === 'bedroom') roomData = buildBedroom(state, owned);
    else if (roomName === 'bathroom') roomData = buildBathroom(state, owned);
    else if (roomName === 'music') roomData = buildSecretRoom(state, owned);
    else roomData = buildLiving(state, owned);
    roomHolder.add(roomData.group);
    if (roomName === 'living') applyParkGifts();
    applyPhase();
    // camera per room: framing centre + orbit reference spot. The camera glides over to the new
    // room (no hard cut) and its look-at point keeps following Rin.
    if (roomName === 'park') { camRoom.set(6.2, 7.6, 10.4); camHome.set(0, 1.05, -0.1); }
    else if (roomName === 'kitchen') { camRoom.set(7.2, 9.0, 10.9); camHome.set(0, 0.55, -0.5); }
    else if (roomName === 'bedroom') { camRoom.set(8.2, 9.4, 10.3); camHome.set(0, 0.65, -0.7); }
    else if (roomName === 'bathroom') { camRoom.set(7.4, 9.1, 10.6); camHome.set(0, 0.55, -0.45); }
    else if (roomName === 'music') { camRoom.set(8.0, 9.6, 10.9); camHome.set(0.3, 0.75, -0.7); }
    else { camRoom.set(7.7, 9.3, 10.6); camHome.set(0, 0.5, -0.35); }
    // fresh starting spots in the new room
    const spots = {
      living: { cat: [0.15, 0.62], danai: [-2.5, 1.5] },
      kitchen: { cat: [0.9, 2.1], danai: [2.6, 1.5] },
      bedroom: { cat: [-1.0, 1.4], danai: [-3.0, 1.0] },
      bathroom: { cat: [-0.5, 1.5], danai: [0.4, 1.9] },
      park: { cat: [1.4, 1.1], danai: [0.35, 1.65] },
      music: { cat: [3.7, 0.46], danai: [-1.55, -0.45] },
    }[roomName];
    catSeq++;
    catHome.set(spots.cat[0], spots.cat[1]);
    // Rin lives in the room that is shown; Mochi only appears here when he is actually in this room
    // (`opts.catHere`, default true). `opts.fromCat` means he followed Rin through the door and trots in.
    const fromDoor = !!opts.fromDoor;
    const fromCat = fromDoor && !!opts.fromCat;
    const nowT = performance.now();
    const catAt = fromCat ? [DOOR_SPOT.x, DOOR_SPOT.z] : spots.cat;
    cat.group.position.set(catAt[0], 0, catAt[1]);
    catTarget.set(catAt[0], 0, catAt[1]);
    cat.group.visible = opts.catHere !== false;
    catDoor = null;
    catIdleNext = nowT + 4200 + Math.random() * 3000;
    cat.group.rotation.y = fromCat ? Math.PI / 2 : roomName === 'kitchen' ? Math.PI : roomName === 'bedroom' ? 0.6 : roomName === 'bathroom' ? 0.35 : roomName === 'music' ? 0.2 : 0.25;
    catPose = 'idle'; poseUntil = 0;
    catBiz = null; catLastLitter = nowT - 4000; catCall = null; followDanai = false; litterMade = 0;
    danai.group.visible = true;
    danai.group.position.set(fromDoor ? DOOR_SPOT.x : spots.danai[0], 0, fromDoor ? DOOR_SPOT.z : spots.danai[1]);
    danai.group.position.y = 0;
    danai.group.rotation.y = fromDoor ? Math.PI / 2 : roomName === 'kitchen' ? -0.5 : roomName === 'bedroom' ? 0.6 : roomName === 'bathroom' ? 0.1 : roomName === 'music' ? 0.32 : 0.4;
    danaiAct = null; danaiLook = null; danaiLastIdle = ''; danaiGo = null;
    setDanaiShowerState(false, false);       // always step out of shower mode on a room change
    destRing.visible = false;
    danaiTarget.set(spots.danai[0], 0, spots.danai[1]);
    danaiNextIdle = nowT + 900;
    danaiRoamAt = nowT + 11000 + Math.random() * 9000;   // she settles in, does a few things here, then may wander on
    if (roomName === 'park') danaiRoamAt = Infinity;     // no door out of the park: she stays with you and Mochi
    catPetLockUntil = 0; danceOn = false; danceHoldUntil = 0;
    // the new room's door is wide open as they step through, and swings shut behind them
    doorWalk = null;
    const dr = getDoor();
    if (dr) {
      if (dr.flap) dr.flapTarget = 0;
      if (fromDoor) { dr.open = 1; dr.target = 1; later(900, () => { const d2 = getDoor(); if (d2) d2.target = 0; }); }
      else { dr.open = 0; dr.target = 0; }
    }
    if (fromDoor) doorWalk = { stage: 'enter', t0: nowT, target: spots.danai.slice() };
    lastState = state;
    applyCatWear(state.catWear || 'none');
    applyCatLook(state.catLook || CAT_DEFAULT_LOOK);
    // the placed Kuromi figurine only shows in its own room, and Danny only ever visits the living room
    syncPlacedFigurine();
    for (const k of VISITOR_KEYS) {
      const rig = visitorRigs[k];
      if (roomName === 'park') {
        // home visits pause while we are out; the park encounter (if one was set) is the one on show
        if (rig.mode !== 'hidden') {
          rig.mode = 'hidden'; rig.talkUntil = 0; rig.petUntil = 0;
          rig.target.set(rig.cfg.wait.x, rig.cfg.wait.z);
          rig.model.group.position.set(rig.cfg.wait.x, 0, rig.cfg.wait.z);
        }
        rig.model.group.visible = !!rig.parkMode;
        if (rig.pet) rig.pet.group.visible = !!rig.parkMode;
        resetPetPlay(rig);
      } else {
        rig.parkMode = false; parkResetMood(rig);
        if (rig.model.box) rig.model.box.visible = true;
        rig.model.group.visible = roomName === 'living' && (rig.mode === 'enter' || rig.mode === 'play' || rig.mode === 'talk');
        if (roomName !== 'living' && rig.mode === 'leave') rig.mode = 'hidden';
        if (!rig.model.group.visible && rig.pet) rig.pet.group.visible = false;
        if (!rig.model.group.visible) resetPetPlay(rig);
      }
    }
    // the band stays on stage if the room is rebuilt mid-song (or after the song, waiting for Exit)
    if (roomName === 'music' && bandOn) {
      const bd = roomData && roomData.dynamics && roomData.dynamics.band;
      if (bd && bd.showGuitar) bd.showGuitar.visible = false;
      bandPlaceCast();
      if (cat.group.visible) { catPose = 'happy'; poseUntil = Infinity; }
    }
    syncBowls(state);
    syncLitter(state);
    if (onReady) onReady();
  }

  function getDoor() {
    return (roomData && roomData.dynamics && roomData.dynamics.shell && roomData.dynamics.shell.userData.door) || null;
  }

  // Shows the outfit Mochi is wearing (one of the dress-up groups built in buildCat) and hides the rest.
  function applyCatWear(id) {
    const want = cat.wearIds.includes(id) ? id : null;
    for (const k of cat.wearIds) cat.wear[k].visible = k === want;
  }

  // Recolours Mochi's fur, eyes and nose in place (the wardrobe's "Mochi's look" options). The coat
  // texture is swapped for the matching variant; every other part just changes its material colour.
  function applyCatLook(look) {
    const furId = catLookValue('fur', look && look.fur);
    const eyeId = catLookValue('eyes', look && look.eyes);
    const noseId = catLookValue('nose', look && look.nose);
    const pal = CAT_FUR[furId], eyePal = CAT_EYES[eyeId], nosePal = CAT_NOSE[noseId];
    const m = cat.mats;
    if (cat.look.fur !== furId) {
      m.coat.map = ashCoatTexture(furId, pal.coat);
      m.coat.needsUpdate = true;
      m.fur.color.set(pal.body); m.furWarm.color.set(pal.head); m.furMid.color.set(pal.paw); m.furDark.color.set(pal.dark);
      m.earBack.color.set(pal.earBack); m.earInner.color.set(pal.earIn); m.tawny.color.set(pal.chest);
      m.muzzle.color.set(pal.muzzle); m.chin.color.set(pal.chin); m.freckle.color.set(pal.dark);
      cat.look.fur = furId;
    }
    if (cat.look.eyes !== eyeId) {
      m.sclera.color.set(eyePal.sclera); m.iris.color.set(eyePal.iris);
      m.iris.emissive.set(eyePal.iris).multiplyScalar(0.32);
      cat.look.eyes = eyeId;
    }
    if (cat.look.nose !== noseId) { m.nose.color.set(nosePal.hex); cat.look.nose = noseId; }
  }

  function syncBowls(state) {
    if (!roomData) return;
    const food = state.bowls.food > 0.06;
    const water = state.bowls.water > 0.06;
    if (roomData.dynamics.foodFill) roomData.dynamics.foodFill.visible = food;
    if (roomData.dynamics.waterFill) roomData.dynamics.waterFill.visible = water;
  }

  /* The litter tray in the bathroom: sand darkens and clumps appear as it gets dirtier. */
  function syncLitter(state) {
    const l = roomData && roomData.dynamics && roomData.dynamics.litter;
    if (!l) return;
    const clean = state && state.needs ? (state.needs.litter ?? 80) : 80;
    const dirty = 1 - clampNum(clean, 0, 100) / 100;
    l.sandMat.color.setRGB(0.90 - dirty * 0.36, 0.83 - dirty * 0.36, 0.66 - dirty * 0.30);
    const n = Math.max(Math.min(l.clumps.length, Math.round(dirty * (l.clumps.length + 0.6))), Math.min(l.clumps.length, litterMade));
    l.clumps.forEach((c, i) => { c.visible = i < n; });
  }

  /* Mochi has just used the tray: one more fresh clump appears and the sand gets a little darker. */
  function poopInTray() {
    const l = roomData && roomData.dynamics && roomData.dynamics.litter;
    if (!l) return;
    litterMade = Math.min(l.clumps.length, litterMade + 1);
    const c = l.clumps[litterMade - 1];
    if (c) { c.visible = true; c.scale.setScalar(0.2); c.userData.pop = performance.now(); }
    try { l.sandMat.color.multiplyScalar(0.94); } catch (e) { /* ignore */ }
  }

  /* ----- cat behaviour ----- */
  const DOOR_SPOT = { x: -4.5, z: 2.9 };            // just inside the doorway of the pink door on the left wall
  const DOOR_AT = { x: -3.35, z: 2.9 };             // where Rin stands to reach the handle before going through
  const catHome = new THREE.Vector2(0.15, 0.62);     // where Mochi settles after walking in from the door
  const CARRY_Y = 0.5;                               // height Mochi rides at in Rin's arms (tucked at her waist)
  let doorWalk = null;       // Rin going out through the door / stepping in from it ({ stage, t0, cat, target, onGone })
  let catDoor = null;        // Mochi using the cat flap on his own: { mode: 'in'|'out', stage, spot?, onGone? }
  let catCarried = false;    // Mochi is riding in Rin's arms (picked up by the player, carried to his bed)
  let followDanai = false;   // Mochi pads along behind Rin through the door
  let catBiz = null;         // Mochi's own errand (e.g. { kind: 'toilet', stage, t0 })
  let catLastLitter = 0;     // last time he used the litter tray on his own
  let catCall = null;        // { until } while he is trotting over because Rin called him
  let litterMade = 0;        // how many clumps Mochi has buried since this room was built
  const catTarget = new THREE.Vector3(0.2, 0, 0.6);
  let catPose = 'idle';
  let poseUntil = 0;
  let blinkTimer = 3;
  let walkPhase = 0;
  let catSeq = 0;          // bumped by petting / new moves so stale hop timers are ignored
  let catIdleNext = 0;     // next moment Mochi chooses an idle behaviour or a little wander
  let catOnDesk = false;   // Mochi has hopped up onto Rin's gaming desk to keep her company
  let deskJoinAt = 0;      // when he will hop up during this gaming session (0 = not scheduled yet)
  let deskJoinDone = false; // he has already jumped up once for this gaming session

  function later(ms, fn) {
    const token = roomToken;
    setTimeout(() => { if (token === roomToken) fn(); }, ms);
  }
  function catLater(ms, fn) {
    const s = catSeq;
    later(ms, () => { if (s === catSeq) fn(); });
  }

  let poseSince = 0;         // when the current pose began (drives one-off flourishes like the hello chirp)
  function setCatPose(pose, ms = 0) {
    if (pose !== catPose) poseSince = performance.now();
    catPose = pose;
    poseUntil = ms ? performance.now() + ms : 0;
  }

  function catLookAt(x, z) {
    const dx = x - cat.group.position.x;
    const dz = z - cat.group.position.z;
    cat.group.rotation.y = Math.atan2(dx, dz);
  }

  // Keep Mochi on the spot, purring, for at least `ms` from now. Called every frame while Rin is
  // petting / brushing him and by petCat() for the player's own clicks, so he can never trot off
  // halfway through a fuss.
  function holdCatForPet(ms) {
    const now = performance.now();
    catPetLockUntil = Math.max(catPetLockUntil, now + ms);
    catTarget.set(cat.group.position.x, cat.group.position.y > 0.08 ? catTarget.y : 0, cat.group.position.z);
    if (catPose === 'happy') poseUntil = Math.max(poseUntil, catPetLockUntil);
    else setCatPose('happy', catPetLockUntil - now);
    catIdleNext = Math.max(catIdleNext, catPetLockUntil + 2400);
  }

  // `y` lifts Mochi onto furniture (sofa seat, window perch, bed…). He walks on
  // the floor first and hops up once he reaches the spot.
  function moveCat(x, z, pose = 'walk', y = 0) {
    catTarget.set(clampNum(x, -BOUND, BOUND), y, clampNum(z, -BOUND, BOUND));
    setCatPose(pose);
  }

  function clampNum(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // A visiting animal wants to play: when Mochi is free he looks at his friend and hops hello,
  // pounces at it, or pads after it as it zooms round him — in the living room and in the park.
  function catPlayReact(kind, x, z, now) {
    const inPark = currentRoom === 'park';
    if (!inPark && currentRoom !== 'living') return false;
    const cp = cat.group.position;
    if (!cat.group.visible || catCarried || catDoor || cp.y > 0.5) return false;
    if (now < catPetLockUntil || danceOn || chaseActive || treatAnim || catCall || catBiz || catOnDesk) return false;
    if (!inPark && followDanai) return false;
    catLookAt(x, z);
    const dx = x - cp.x, dz = z - cp.z, d = Math.hypot(dx, dz) || 1;
    const free = catPose === 'idle' || catPose === 'happy';
    if (kind === 'greet') {
      if (!free) return false;
      setCatPose('happy', 1500); catIdleNext = now + 3800;
      return true;
    }
    if (kind === 'pounce') {
      if (!free) return false;
      setCatPose('pounce', 1250); catIdleNext = now + 3600;
      return true;
    }
    if (kind === 'chase') {
      if (catPose !== 'idle' || d < 0.95) return false;
      if (d < 2.7) {
        const nx = clampNum(cp.x + (dx / d) * Math.max(0.2, d - 0.74), -BOUND, BOUND);
        const nz = clampNum(cp.z + (dz / d) * Math.max(0.2, d - 0.74), -BOUND, BOUND);
        if (inPark || catSpotOk(nx, nz)) { moveCat(nx, nz, 'walk'); catIdleNext = now + 5200; }
        else setCatPose('pounce', 1100);
        return true;
      }
    }
    return false;
  }

  // the cat toilet in the bathroom: where Mochi stands to use it, and the tray itself
  const TOILET_POS = { x: 4.0, z: 1.75 };
  const TOILET_STAND = { x: 3.15, z: 1.75 };        // Mochi potters up in front of the tray entrance (which faces -x)

  // Is (x, z) clear floor where Mochi can potter about without walking through furniture?
  function catSpotOk(x, z) {
    const near = (fx, fz, r) => Math.hypot(x - fx, z - fz) < r;
    if (x < -2.5 && z > 2.0 && z < 3.8) return false;                    // the pink door walkway
    const room = currentRoom || 'living';
    if (room === 'bedroom') {
      if (x > -0.1 && z < 0.55) return false;                           // bed + nightstand
      if (near(-0.3, 1.7, 0.5)) return false;                           // side table on the rug
      if (near(-3.65, 1.3, 1.0)) return false;                          // reading nook
      if (near(4.1, 2.45, 0.9)) return false;                           // wardrobe
    } else if (room === 'bathroom') {
      if (z < -2.2) return false;                                       // vanity, tub, basin
      if (near(4.05, 1.75, 1.1)) return false;                          // around the litter tray
      if (near(0.55, -4.0, 0.6)) return false;
      if (near(4.22, -0.95, 0.82)) return false;                        // the bathroom on the right-hand wall
      if (x > 3.35 && z > 3.3) return false;                            // the shower corner
    } else if (room === 'kitchen') {
      if (z < -3.0) return false;                                       // counters and appliances
      if (near(0.6, 1.7, 0.9)) return false;                            // bowls mat on the rug
    } else if (room === 'park') {
      if (Math.hypot(x + 2.75, z + 2.55) < 2.35) return false;          // duck pond and its stones
      if (near(2.9, 0.75, 1.25)) return false;                          // bench
      if (near(1.85, 2.75, 0.55)) return false;                         // lamp post
      if (near(-3.65, 4.0, 1.15)) return false;                         // park sign
      if (near(-4.2, -3.7, 1.2) || near(4.25, -3.55, 1.25) || near(-0.2, -4.35, 1.0) || near(4.35, 2.45, 1.0) || near(-4.35, 1.9, 0.95)) return false;  // tree trunks
      if (Math.abs(x) > 4.2 || z < -4.1 || z > 4.4) return false;       // keep him on the lawn, clear of the fence
    } else {
      if (x > 0.5 && z < -2.2) return false;                            // sofa
      if (near(-4.0, -0.65, 0.7)) return false;                         // blossom tree
      if (near(-2.55, -2.05, 0.42)) return false;                       // floor lamp
      if (near(3.75, 0.5, 0.7)) return false;                           // cat tree
      if (near(3.7, 2.45, 0.75)) return false;                          // record player
    }
    return true;
  }

  function catFreeSpot() {
    let tx = 0, tz = 0.8;
    for (let i = 0; i < 24; i++) {
      tx = (Math.random() * 2 - 1) * 2.9;
      tz = (Math.random() * 2 - 1) * 2.0 + 0.45;
      if (catSpotOk(tx, tz)) break;
    }
    return [tx, tz];
  }

  /* ----- Rin behaviour ----- */

  function danaiFace(target, dt, k = 0.15) {
    let d = target - danai.group.rotation.y;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    danai.group.rotation.y += d * Math.min(1, k * dt * 60);
  }

  // Never let her stand inside the bed (or outside the room).
  function clampDanaiSpot(x, z) {
    let sx = clampNum(x, -DANAI_BOUND, DANAI_BOUND), sz = clampNum(z, -DANAI_BOUND, DANAI_BOUND);
    if (currentRoom === 'bedroom' && sx > 0.1 && sz < 0.2) sz = 0.35;
    if (currentRoom === 'bedroom' && sx > 4.0) sx = 3.9;
    // bathroom: keep her in front of the vanity, basin and tub, and out of the bathroom and shower corner
    if (currentRoom === 'bathroom' && sz < -3.35) sz = -3.35;
    // she may sit right on the close-stool (hence the slightly larger bound when heading there)
    if (currentRoom === 'bathroom' && sx > 3.95 && sz > -1.7 && sz < -0.2) sx = 3.95;
    // stays at the mouth of the shower unless she is properly inside the stall (x 3.7…4.5, z 3.55…4.45)
    const inStall = sx > 3.7 && sx < 4.5 && sz > 3.55 && sz < 4.45;
    if (currentRoom === 'bathroom' && sx > 3.62 && sz > 3.4 && !inStall) sx = 3.62;
    return [sx, sz];
  }

  // A free spot about `dist` away from (x, z), on the side Rin is already on.
  function danaiStandBeside(x, z, dist = 0.95) {
    let dx = danai.group.position.x - x, dz = danai.group.position.z - z;
    let d = Math.hypot(dx, dz);
    if (d < 0.15) { dx = 0.7; dz = 0.7; d = 1; }
    return clampDanaiSpot(x + (dx / d) * dist, z + (dz / d) * dist);
  }

  // Idle chores she picks from on her own in each room.
  function danaiTasks() {
    const room = currentRoom || 'living';
    if (room === 'park') return [];      // out at the park she just enjoys the day with Mochi and the neighbours
    if (room === 'kitchen') {
      return [
        { name: 'tidy', label: 'wiping around the sink', spot: [-2.3, -3.08], face: [-2.3, -4.2], performMs: 3000, carry: 'rag' },
        { name: 'tidy', label: 'wiping down the counter by the oven', spot: [1.5, -3.08], face: [1.5, -4.15], performMs: 2800, carry: 'rag' },
        { name: 'water', label: 'watering the strawberry pots on the windowsill', performMs: 1800, chain: [
          { name: 'fill', label: 'filling the pink watering can at the sink', spot: [-2.3, -3.05], face: [-2.3, -4.2], performMs: 1200, carry: 'can' },
          { name: 'water', label: 'watering the strawberry pots on the windowsill', spot: [-1.95, -2.85], face: [-1.7, -4.1], performMs: 1900, carry: 'can' },
        ] },
        { name: 'dishes', label: 'washing the dishes', performMs: 2600, chain: [
          { name: 'grab', label: 'picking up the dirty plate from the counter', spot: [1.02, -3.08], face: [1.02, -4.1], performMs: 750, carry: 'dish' },
          { name: 'dishes', label: 'scrubbing the plate at the sink', spot: [-2.25, -3.05], face: [-2.3, -4.2], performMs: 3800, carry: 'dish' },
        ] },
        { name: 'read', label: 'reading a recipe', spot: [3.25, 0.25], face: [3.6, 2.8], performMs: 3400, carry: 'book' },
        // supper on the stove: fetch the pan, set it on the hob, stir and season while it sizzles
        { name: 'cook', label: 'cooking a little supper on the stove', performMs: 9000, chain: [
          { name: 'grab', label: 'fetching the frying pan from the counter', spot: [1.05, -2.95], face: [1.02, -4.1], performMs: 700, carry: 'pan' },
          { name: 'cook', label: 'stirring supper on the stove', spot: [1.42, -2.92], face: [1.5, -3.9], performMs: 8200, carry: 'pan' },
        ] },
        // another pan moment at the stove so cooking comes up often
        { name: 'cook', label: 'warming up a late-night snack on the stove', spot: [1.42, -2.92], face: [1.5, -3.9], performMs: 9400, carry: 'pan' },
        // a fresh cuppa and a tray of cookies from the oven
        { name: 'cuppa', label: 'making a fresh cuppa at the kettle', performMs: 5000, chain: [
          { name: 'grab', label: 'pouring a fresh cup at the kettle', spot: [-1.15, -3.02], face: [-1.25, -4.08], performMs: 1200, carry: 'cup' },
          { name: 'cuppa', label: 'blowing on a fresh cuppa', spot: [-1.05, -2.55], face: [-0.7, -1.9], performMs: 3600, carry: 'cup' },
        ] },
        { name: 'bake', label: 'baking a batch of cookies', performMs: 5000, chain: [
          { name: 'grab', label: 'taking the cookie tray out of the oven', spot: [2.08, -2.98], face: [2.33, -4.1], performMs: 1100, carry: 'tray' },
          { name: 'bake', label: 'showing off a tray of warm cookies', spot: [1.85, -2.7], face: [1.6, -1.6], performMs: 3600, carry: 'tray' },
        ] },
        { name: 'sweep', label: 'sweeping the kitchen floor', spot: [0.55, 0.75], face: [1.4, 2.6], performMs: 3600, carry: 'broom' },
        { name: 'stretch', label: 'having a big stretch', spot: [-3.3, 2.5], face: [-3.3, 4.4], performMs: 2400 },
        { name: 'stroll', label: 'pottering about the kitchen', spot: [-1.6, 1.3], face: [-0.6, 3.6], performMs: 3200 },
      ];
    }
    if (room === 'bathroom') {
      const tub = roomData && roomData.dynamics && roomData.dynamics.tub;
      return [
        { name: 'scrub', label: 'scrubbing the pink basin', spot: [1.95, -3.3], face: [1.96, -4.1], performMs: 3000, carry: 'rag' },
        { name: 'mirror', label: 'polishing the round mirror', spot: [2.3, -3.3], face: [1.96, -4.3], performMs: 2600, carry: 'rag' },
        { name: 'mop', label: 'mopping the bathroom tiles', spot: [0.3, -1.1], face: [0.5, -3.2], performMs: 3200, carry: 'broom' },
        { name: 'towel', label: 'folding the fluffy towels', spot: [3.25, -3.2], face: [4.05, -4.3], performMs: 2800 },
        { name: 'teeth', label: 'brushing her teeth at the vanity mirror', spot: [2.6, -3.22], face: [1.96, -4.3], performMs: 3800, carry: 'brush' },
        { name: 'skincare', label: 'patting on her face cream at the vanity', spot: [2.66, -3.24], face: [2.68, -4.02], performMs: 3600, carry: 'cream' },
        // popping to the bathroom: sit a moment, flush, then wash her hands at the basin
        { name: 'pop', label: 'popping to the bathroom (back in a moment!)', performMs: 3200, chain: [
          { name: 'pop', label: 'popping to the little bathroom (back in a moment!)', spot: [4.16, -0.95], face: [3.0, -0.95], performMs: 3600, sit: true, lift: 0.46 },   // sits on the seat facing −x (away from the cistern)
          { name: 'flush', label: 'flushing the bathroom', spot: [3.86, -0.8], face: [4.3, -0.85], performMs: 1500 },
          { name: 'hands', label: 'washing her hands at the basin', spot: [2.25, -3.28], face: [1.96, -4.2], performMs: 2600 },
        ] },
        // a quick shower in the new shower stall in the front-right corner
        { name: 'shower', label: 'taking a quick shower (back soon!)', spot: [4.06, 3.86], face: [4.24, 3.64], performMs: 5200 },
        ...((lastState && lastState.needs && lastState.needs.litter < 55) ? [{ name: 'scoop', label: 'scooping the cat toilet', spot: [3.05, 1.85], face: [3.95, 1.75], performMs: 2800, carry: 'rag' }] : []),
        ...(tub ? [{ name: 'scrub', label: 'wiping the rim of the bubble-bath tub', spot: [-0.15, -3.16], face: [-1.2, -3.8], performMs: 3000, carry: 'rag' }] : []),
        { name: 'mop', label: 'drying the bathroom floor', spot: [-1.6, 1.2], face: [-1.2, 3.6], performMs: 3200, carry: 'broom' },
        { name: 'stretch', label: 'having a big stretch', spot: [-2.4, 1.7], face: [-2.4, 4.3], performMs: 2400 },
        { name: 'window', label: 'daydreaming by the little window', spot: [-1.35, -3.1], face: [-1.5, -4.3], performMs: 3200 },
        { name: 'stroll', label: 'pottering about the bathroom', spot: [-0.4, 2.2], face: [0.6, 4.2], performMs: 3200 },
      ];
    }
    if (room === 'bedroom') {
      return [
        { name: 'game', label: 'playing a cozy game at her PC', spot: GAMING.seat, face: GAMING.face, performMs: 15000, sit: true, lift: GAMING.lift, desk: true },
        // lounging on the bed scrolling her phone in its purple Kuromi case
        { name: 'phone', label: 'scrolling on her Kuromi-cased phone on the bed', spot: [2.35, -1.45], face: [1.4, -0.35], performMs: 10000, sit: true, lift: 0.82 },
        { name: 'fluff', label: 'fluffing the pillows', spot: [-0.05, -1.4], face: [0.9, -3.2], performMs: 3000 },
        { name: 'tidy', label: 'straightening the nightstand', spot: [-0.05, -1.75], face: [0.05, -2.45], performMs: 2600, carry: 'rag' },
        { name: 'read', label: 'curling up with a book in the nook', spot: [-2.7, 1.3], face: [-3.65, 1.3], performMs: 3600, carry: 'book' },
        { name: 'read', label: 'sitting on the edge of the bed with a book', spot: [2.55, -1.38], face: [1.6, -0.4], performMs: 4200, carry: 'book', sit: true, lift: 0.82 },
        { name: 'journal', label: 'writing in her diary at the little desk', spot: [3.71, -2.7], face: [4.33, -2.7], performMs: 4200, carry: 'journal', sit: true, lift: 0.2 },
        { name: 'yoga', label: 'doing a little yoga flow on the mat', spot: [-1.0, -3.82], face: [-1.0, -4.5], performMs: 4400 },
        { name: 'sweep', label: 'sweeping the bedroom floor', spot: [-1.7, 0.75], face: [-0.6, 2.8], performMs: 3200, carry: 'broom' },
        { name: 'stretch', label: 'having a big stretch', spot: [-1.1, 1.0], face: [-1.1, 4.2], performMs: 2400 },
        { name: 'window', label: 'watching the clouds drift by', spot: [-1.35, -3.1], face: [-1.5, -4.3], performMs: 3200 },
        { name: 'stroll', label: 'pottering about the bedroom', spot: [-1.9, 1.4], face: [-0.8, 3.8], performMs: 3200 },
      ];
    }
    return [
      { name: 'fluff', label: 'fluffing the sofa cushions', spot: [1.25, -2.15], face: [2.1, -3.0], performMs: 3000 },
      { name: 'read', label: 'curling up on the sofa with a book', spot: [3.05, -2.9], face: [2.0, -2.98], performMs: 4400, carry: 'book', sit: true, lift: 0.46 },
      // flopping onto the sofa to scroll her phone in its purple Kuromi case
      { name: 'phone', label: 'scrolling on her Kuromi-cased phone on the sofa', spot: [3.05, -2.9], face: [1.9, -2.5], performMs: 9600, sit: true, lift: 0.46 },
      { name: 'phone', label: 'checking her Kuromi-cased phone on the rug', spot: [0.5, -1.1], face: [0.1, -2.6], performMs: 8400, sit: true, lift: 0.2 },
      { name: 'water', label: 'watering the blossom tree', spot: [-3.25, -0.35], face: [-4.0, -0.65], performMs: 2800, carry: 'can' },
      { name: 'read', label: 'reading a book on the rug', spot: [0.45, -1.3], face: [0.45, -3.4], performMs: 3600, carry: 'book' },
      { name: 'read', label: 'curling up on the beanbag with a book', spot: [-3.5, -2.92], face: [-2.55, -1.9], performMs: 3800, carry: 'book', sit: true, lift: 0.24 },
      { name: 'tea', label: 'having tea and biscuits at the little tea table', spot: [-0.78, -2.3], face: [-0.78, -3.18], performMs: 4200, carry: 'cup', sit: true, lift: 0.2 },
      { name: 'sweep', label: 'sweeping by the pink door', spot: [-3.2, 0.6], face: [-4.4, 2.2], performMs: 3200, carry: 'broom' },
      { name: 'mop', label: 'mopping the living-room floor', spot: [-1.5, -0.4], face: [-2.8, 0.5], performMs: 3200, carry: 'broom' },
      { name: 'stretch', label: 'having a big stretch', spot: [-1.6, 1.7], face: [-1.6, 4.4], performMs: 2400 },
      { name: 'window', label: 'watching the clouds drift by', spot: [0.1, -3.05], face: [-1.5, -4.3], performMs: 3400 },
      { name: 'stroll', label: 'strolling about the living room', spot: [-1.7, 0.7], face: [-0.9, 3.9], performMs: 3400 },
    ];
  }

  function setDanaiCaption(text, ms = 3400) {
    danaiCaption = text;
    danaiCaptionUntil = performance.now() + ms;
  }

  // Start an activity. `explicit` ones come from the player's actions (feed, pet…),
  // idle ones are chosen by Rin herself.
  /* Activities are sequences of steps: walk to `spot`, face `face`, perform
     `name` for `performMs` while holding prop `carry`. That lets Rin fetch
     the plate from the counter, carry it over and put it down in the bowl. */
  function mkStep(s) {
    // sitting steps (sofa cuddle, bedtime story on the bed) may use spots inside the bed area
    const spot = s.spot ? (s.sit ? [s.spot[0], s.spot[1]] : clampDanaiSpot(s.spot[0], s.spot[1])) : null;
    return {
      name: s.name, label: s.label, spot, face: s.face || null, performMs: s.performMs || 2400,
      carry: s.carry || null, sit: !!s.sit, lift: s.lift || 0, desk: !!s.desk, pet: !!s.pet, phase: 'walk', endsAt: 0,
    };
  }

  function startDanaiSeq(steps, explicit) {
    const list = steps.map(mkStep);
    if (!list.length) return;
    cancelAutoTravel();                              // a chore or request takes priority over her own wander off
    const now = performance.now();
    danaiGo = null;                                  // a chore or a request overrides a click-to-walk
    setDanaiShowerState(false, false);
    if (explicit) { danceOn = false; danaiLastExplicitAt = now; }   // an errand stops the dancing for now
    danaiAct = { steps: list, idx: 0, explicit: !!explicit };
    beginStep(now, true);
    danaiNextIdle = now + (explicit ? 6500 : 900);
  }

  /* Rin's own trips between rooms. If she set off for the pink door by herself and the player then
     asks for something, the trip is called off where it stands (she turns back from the door). */
  function cancelAutoTravel() {
    if (!doorWalk || !doorWalk.auto) return;
    doorWalk = null;
    danai.group.visible = true;
    danai.group.position.y = 0;
    const dr = getDoor();
    if (dr) dr.target = 0;
    danaiRoamAt = performance.now() + 14000 + Math.random() * 8000;
  }

  /* Picks another room and walks Rin out through the pink door towards it. The app hears about
     the new room through `api.onDanaiRoom(room)` the moment she is through, swaps the room in and
     lets her step in from that room's door. Without a listener (e.g. headless tests) she stays put. */
  function startAutoRoam(now) {
    const from = currentRoom || 'living';
    const choices = DANAI_ROOMS.filter((r) => r !== from);
    if (!choices.length || typeof api.onDanaiRoom !== 'function') { danaiRoamAt = now + 12000; return; }
    const to = choices[Math.floor(Math.random() * choices.length)];
    danaiRoamAt = Infinity;                          // set again by setRoom once she has arrived
    api.walkThroughDoor({ auto: true, to, onGone: () => { if (typeof api.onDanaiRoom === 'function') api.onDanaiRoom(to); } });
  }

  function beginStep(now, first) {
    const st = danaiAct.steps[danaiAct.idx];
    setDanaiShowerState(false, false);       // every new step starts back in her everyday clothes
    danaiLook = st.face || null;
    if (st.spot) {
      const dd = Math.hypot(st.spot[0] - danai.group.position.x, st.spot[1] - danai.group.position.z);
      if (dd > 0.14) {
        st.phase = 'walk';
        danaiTarget.set(st.spot[0], 0, st.spot[1]);
      } else {
        st.phase = 'perform';
        st.endsAt = now + st.performMs;
      }
    } else {
      st.phase = 'perform';
      st.endsAt = now + st.performMs;
    }
    if (danaiAct.explicit) {
      setDanaiCaption(`Rin is ${st.label}…`, (st.phase === 'walk' ? 4600 : st.performMs + 1800));
    }
    if (first) danaiTarget.set(danaiTarget.x, 0, danaiTarget.z);
  }

  // Single-step activity (kept for simple things like a wave).
  function startDanaiAct(name, label, spot, face, performMs, explicit, carry = null) {
    startDanaiSeq([{ name, label, spot, face, performMs, carry }], explicit);
  }

  function sendDanai(action) {
    const catPos = cat.group.position;
    const cx = catPos.x, cz = catPos.z;
    const kitchen = currentRoom === 'kitchen';
    switch (action) {
      case 'serve':
        if (kitchen) {
          // counter -> pick up the plate -> carry it to the mat -> put it down for Mochi
          startDanaiSeq([
            { name: 'grab', label: 'picking up Mochi\'s dinner from the counter', spot: [1.02, -3.08], face: [1.02, -4.1], performMs: 800 },
            { name: 'serve', label: 'carrying dinner to Mochi\'s bowl', spot: [0.15, 0.9], face: [0.15, 1.7], performMs: 1700, carry: 'dish' },
          ], true);
        } else {
          startDanaiSeq([{ name: 'serve', label: 'serving Mochi\'s dinner', spot: null, face: [cx, cz], performMs: 1200, carry: 'dish' }], true);
        }
        break;
      case 'water':
        if (kitchen) {
          // sink -> fill the pink watering can -> carry it to the mat -> pour into the bowl
          startDanaiSeq([
            { name: 'fill', label: 'filling the pink watering can at the sink', spot: [-2.3, -3.05], face: [-2.3, -4.2], performMs: 1250, carry: 'can' },
            { name: 'water', label: 'pouring fresh water for Mochi', spot: [1.0, 0.95], face: [1.0, 1.7], performMs: 1550, carry: 'can' },
          ], true);
        } else {
          startDanaiSeq([{ name: 'water', label: 'offering Mochi fresh water', spot: danaiStandBeside(cx, cz, 1.0), face: [cx, cz], performMs: 1300, carry: 'can' }], true);
        }
        break;
      case 'pet':
        // `pet: true` locks Mochi on the spot for the whole fuss (see holdCatForPet) so he never walks off mid-pat
        setCatPose('happy', 2200); catLookAt(danai.group.position.x, danai.group.position.z);
        startDanaiSeq([{ name: 'pet', label: 'giving Mochi a fuss', spot: danaiStandBeside(cat.group.position.x, cat.group.position.z, 0.98), face: [cat.group.position.x, cat.group.position.z], performMs: 3200, pet: true }], true);
        break;
      case 'cuddle':
        // Rin climbs up beside Mochi — the blue sofa in the living room, or the bed in the bedroom — and snuggles him there
        if (currentRoom === 'living') {
          startDanaiSeq([{ name: 'cuddle', label: 'snuggling up with Mochi on the sofa', spot: [3.05, -2.9], face: [1.95, -2.98], performMs: 5600, sit: true, lift: 0.46 }], true);
        } else if (currentRoom === 'bedroom') {
          startDanaiSeq([{ name: 'cuddle', label: 'cuddling up with Mochi on the bed', spot: [2.5, -1.5], face: [1.42, -1.62], performMs: 5600, sit: true, lift: 0.8 }], true);
        } else {
          setCatPose('happy', 2200);
          startDanaiSeq([{ name: 'pet', label: 'giving Mochi a big cuddle', spot: danaiStandBeside(cat.group.position.x, cat.group.position.z, 0.98), face: [cat.group.position.x, cat.group.position.z], performMs: 3600, pet: true }], true);
        }
        break;
      case 'brush':
        setCatPose('happy', 2200); catLookAt(danai.group.position.x, danai.group.position.z);
        startDanaiSeq([{ name: 'brush', label: 'brushing Mochi\'s coat', spot: danaiStandBeside(cat.group.position.x, cat.group.position.z, 0.98), face: [cat.group.position.x, cat.group.position.z], performMs: 2800, pet: true }], true);
        break;
      case 'treat':
        setCatPose('happy', 2200); catLookAt(danai.group.position.x, danai.group.position.z);
        startDanaiSeq([
          { name: 'grab', label: 'shaking a treat out of her pouch', spot: null, face: [cx, cz], performMs: 600, carry: 'pouch' },
          { name: 'treat', label: 'offering Mochi a treat', spot: danaiStandBeside(cx, cz, 1.1), face: [cx, cz], performMs: 1700, carry: 'pouch' },
        ], true);
        break;
      case 'cheer':
        startDanaiSeq([{ name: 'cheer', label: 'cheering Mochi on', spot: danaiStandBeside(cx, cz, 1.7), face: [cx, cz], performMs: 2200 }], true);
        break;
      case 'story':
        // pick a book from the nightstand, then sit on the bed facing Mochi and read aloud
        startDanaiSeq([
          { name: 'grab', label: 'choosing a storybook', spot: [-0.35, -2.25], face: [0.05, -2.45], performMs: 750 },
          { name: 'story', label: 'reading Mochi a bedtime story in bed', spot: [2.5, -1.5], face: [1.42, -1.62], performMs: 5800, carry: 'book', sit: true, lift: 0.8 },
        ], true);
        break;
      case 'tuck':
        startDanaiSeq([{ name: 'tuck', label: 'tucking Mochi in', spot: [0.3, 0.45], face: [1.85, -2.0], performMs: 3000 }], true);
        break;
      case 'window':
        startDanaiSeq([{ name: 'window', label: 'watching the clouds with Mochi', spot: [-0.15, -3.3], face: [-1.5, -4.3], performMs: 3200 }], true);
        break;
      case 'wash': {
        // bathroom: fill the basin/tub with the pink watering can, then scrub Mochi into a mound of bubbles
        const inBath = currentRoom === 'bathroom';
        const tub = inBath && roomData && roomData.dynamics.tub;
        const catSpot = tub ? [-1.6, -3.9] : [2.84, -4.0];
        const stand = tub ? [-0.12, -3.16] : [3.66, -3.3];
        setCatPose('happy', 2500);
        if (inBath) {
          startDanaiSeq([
            { name: 'fill', label: 'filling the tub with warm water', spot: stand, face: catSpot, performMs: 1500, carry: 'can' },
            { name: 'wash', label: 'washing Mochi in warm bubbles', spot: stand, face: catSpot, performMs: 4400, carry: 'rag' },
          ], true);
        } else {
          startDanaiSeq([{ name: 'wash', label: 'washing Mochi with a warm flannel', spot: danaiStandBeside(cx, cz, 0.98), face: [cx, cz], performMs: 3000, carry: 'rag' }], true);
        }
        break;
      }
      case 'scoop':
        if (currentRoom === 'bathroom') {
          startDanaiSeq([{ name: 'scoop', label: 'scooping the cat toilet', spot: [3.05, 1.85], face: [3.95, 1.75], performMs: 2800, carry: 'rag' }], true);
        } else {
          startDanaiSeq([{ name: 'scoop', label: 'tidying up', spot: danaiStandBeside(cx, cz, 1.0), face: [cx, cz], performMs: 1600, carry: 'rag' }], true);
        }
        break;
      case 'game':
        // she settles in for a proper session at her PC — about seventeen seconds unless called away
        startDanaiSeq([{ name: 'game', label: 'playing a cozy game at her PC', spot: GAMING.seat, face: GAMING.face, performMs: 17000, sit: true, lift: GAMING.lift, desk: true }], true);
        break;
      case 'wave': startDanaiAct('wave', 'waving hello', null, [cx, cz], 1700, false); break;
      case 'cheer-idle': startDanaiAct('cheer', 'cheering', null, [cx, cz], 1500, false); break;
      // ---- the little home comforts: each plays its own routine in the matching room, or in place elsewhere ----
      case 'read':
        if (currentRoom === 'living') {
          startDanaiSeq([{ name: 'read', label: 'curling up on the beanbag with a book', spot: [-3.5, -2.92], face: [-2.55, -1.9], performMs: 5800, carry: 'book', sit: true, lift: 0.24 }], true);
        } else if (currentRoom === 'bedroom') {
          startDanaiSeq([{ name: 'read', label: 'curling up with a book in the bedroom nook', spot: [-2.7, 1.3], face: [-3.65, 1.3], performMs: 5200, carry: 'book', sit: true, lift: 0.2 }], true);
        } else {
          startDanaiAct('read', 'curling up with a good book', null, [cx, cz], 4200, true, 'book');
        }
        break;
      case 'tea':
        if (currentRoom === 'living') {
          startDanaiSeq([{ name: 'tea', label: 'having tea and biscuits at the little tea table', spot: [-0.78, -2.3], face: [-0.78, -3.18], performMs: 5800, carry: 'cup', sit: true, lift: 0.2 }], true);
        } else {
          startDanaiSeq([{ name: 'tea', label: 'having a cosy cup of tea and biscuits', spot: null, face: [cx, cz], performMs: 5200, carry: 'cup' }], true);
        }
        break;
      case 'cuppa':
        if (currentRoom === 'kitchen') {
          startDanaiSeq([
            { name: 'grab', label: 'pouring a fresh cup at the kettle', spot: [-1.15, -3.02], face: [-1.25, -4.08], performMs: 1200, carry: 'cup' },
            { name: 'cuppa', label: 'blowing on a fresh cuppa', spot: [-1.05, -2.55], face: [-0.7, -1.9], performMs: 4200, carry: 'cup' },
          ], true);
        } else {
          startDanaiSeq([{ name: 'cuppa', label: 'warming her hands on a fresh cuppa', spot: null, face: [cx, cz], performMs: 4000, carry: 'cup' }], true);
        }
        break;
      case 'bake':
        if (currentRoom === 'kitchen') {
          startDanaiSeq([
            { name: 'grab', label: 'taking the cookie tray out of the oven', spot: [2.08, -2.98], face: [2.33, -4.1], performMs: 1100, carry: 'tray' },
            { name: 'bake', label: 'showing off a tray of warm cookies', spot: [1.85, -2.7], face: [1.6, -1.6], performMs: 4200, carry: 'tray' },
          ], true);
        } else {
          startDanaiSeq([{ name: 'bake', label: 'holding out a tray of warm cookies', spot: null, face: [cx, cz], performMs: 3800, carry: 'tray' }], true);
        }
        break;
      case 'journal':
        if (currentRoom === 'bedroom') {
          startDanaiSeq([{ name: 'journal', label: 'writing in her diary at the little desk', spot: [3.71, -2.7], face: [4.33, -2.7], performMs: 5600, carry: 'journal', sit: true, lift: 0.2 }], true);
        } else {
          startDanaiSeq([{ name: 'journal', label: 'jotting in her diary', spot: null, face: [cx, cz], performMs: 4800, carry: 'journal' }], true);
        }
        break;
      case 'yoga':
        if (currentRoom === 'bedroom') {
          startDanaiSeq([{ name: 'yoga', label: 'doing a little yoga flow on the mat', spot: [-1.0, -3.82], face: [-1.0, -4.5], performMs: 5600 }], true);
        } else {
          startDanaiSeq([{ name: 'yoga', label: 'doing a little stretch and yoga flow', spot: null, face: [cx, cz], performMs: 4600 }], true);
        }
        break;
      case 'teeth':
        if (currentRoom === 'bathroom') {
          startDanaiSeq([{ name: 'teeth', label: 'brushing her teeth at the vanity mirror', spot: [2.6, -3.22], face: [1.96, -4.3], performMs: 4200, carry: 'brush' }], true);
        } else {
          startDanaiSeq([{ name: 'teeth', label: 'brushing her teeth', spot: null, face: [cx, cz], performMs: 3800, carry: 'brush' }], true);
        }
        break;
      case 'skincare':
        if (currentRoom === 'bathroom') {
          startDanaiSeq([{ name: 'skincare', label: 'patting on her face cream at the vanity', spot: [2.66, -3.24], face: [2.68, -4.02], performMs: 4200, carry: 'cream' }], true);
        } else {
          startDanaiSeq([{ name: 'skincare', label: 'patting on a little face cream', spot: null, face: [cx, cz], performMs: 3800, carry: 'cream' }], true);
        }
        break;
      case 'shower':
        // Only in the bathroom: Rin steps into the shower stall (curtain drawn, shower wear + frothy
        // steam censor, lathers up, sways under the spray, then wraps a fluffy towel at the end).
        if (currentRoom === 'bathroom') {
          startDanaiSeq([{ name: 'shower', label: 'taking a quick shower (back soon!)', spot: [4.06, 3.86], face: [4.24, 3.64], performMs: 5200 }], true);
        }
        break;
      case 'pop':
        // Only in the bathroom (idle-only routine, no hotspot): she sits on the close-stool seat itself
        // (bowl at x ≈ 4.24, z −0.95) facing −x, away from the cistern, then flushes and washes her hands.
        if (currentRoom === 'bathroom') {
          startDanaiSeq([
            { name: 'pop', label: 'popping to the little bathroom (back in a moment!)', spot: [4.16, -0.95], face: [3.0, -0.95], performMs: 3600, sit: true, lift: 0.46 },
            { name: 'flush', label: 'flushing the bathroom', spot: [3.86, -0.8], face: [4.3, -0.85], performMs: 1500 },
            { name: 'hands', label: 'washing her hands at the basin', spot: [2.25, -3.28], face: [1.96, -4.2], performMs: 2600 },
          ], true);
        }
        break;
      default: return;
    }
  }

  function startIdleTask(now) {
    const room = currentRoom || 'living';
    const cx = cat.group.position.x, cz = cat.group.position.z;
    const catHere = cat.group.visible;
    const catAwake = catHere && catPose !== 'sleep' && catPose !== 'eat' && catPose !== 'drink';
    // She drops by to pet or brush Mochi quite often when Mochi is up and about (never when he is in another room).
    const bondChance = catHere ? (catAwake ? 0.55 : 0.12) : 0;
    if (Math.random() < bondChance) {
      const brush = Math.random() < 0.3;
      const [sx, sz] = danaiStandBeside(cx, cz, 0.98);
      if (catAwake) { setCatPose('happy', 1800); catLookAt(danai.group.position.x, danai.group.position.z); }
      // `pet: true` keeps Mochi still and purring under her hands for the whole fuss
      if (catHere) startDanaiSeq([{ name: brush ? 'brush' : 'pet', label: brush ? 'brushing Mochi\'s coat' : 'giving Mochi a fuss', spot: [sx, sz], face: [cx, cz], performMs: 3000 + Math.random() * 1600, pet: true }], false);
      return;
    }
    const pool = danaiTasks().filter((t) => `${room}:${t.name}:${t.label}` !== danaiLastIdle);
    if (!pool.length) { danaiNextIdle = now + 900; return; }
    let t = pool[Math.floor(Math.random() * pool.length)];
    // Rin is a bit gamer-y: in the bedroom she gravitates to her pink gaming corner quite often
    if (room === 'bedroom' && Math.random() < 0.45) {
      const g = pool.find((x) => x.name === 'game');
      if (g) t = g;
    }
    danaiLastIdle = `${room}:${t.name}:${t.label}`;
    // A task may be a chain: e.g. fill the can at the sink, then water the herbs.
    const chain = t.chain || [t];
    startDanaiSeq(chain.map((c) => ({
      name: c.name, label: c.label, spot: c.spot, face: c.face, carry: c.carry || null,
      sit: !!c.sit, lift: c.lift || 0, desk: !!c.desk,
      performMs: (c.performMs || 2800) + Math.random() * 900,
    })), false);
    danaiNextIdle = now + 600;       // she stays busy: the next chore follows soon after this one ends
  }

  /* ----- chase toys ----- */
  const toy = new THREE.Group();

  // feather wand
  const toyStick = new THREE.Group();
  const wand = cyl(0.018, 0.018, 0.62, std(0x8a6a4a), 0, 0.31, 0, 6);
  wand.rotation.z = Math.PI / 2.3;
  toyStick.add(wand);
  const featherShape = new THREE.Shape();
  featherShape.moveTo(0, 0);
  featherShape.bezierCurveTo(0.18, 0.1, 0.3, 0.3, 0.24, 0.52);
  featherShape.bezierCurveTo(0.16, 0.66, 0.02, 0.5, 0, 0);
  const featherMesh = new THREE.Mesh(new THREE.ShapeGeometry(featherShape, 12), std(PALETTE.gold, { roughness: 0.8, side: THREE.DoubleSide, emissive: 0x3a2208, ei: 0.2 }));
  featherMesh.position.set(-0.28, 0.16, 0);
  featherMesh.scale.setScalar(1.5);
  toyStick.add(featherMesh);

  // crinkly paper ball: a faceted cream ball of scrunched paper
  const toyPaper = new THREE.Group();
  const paperBall = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), std(0xf6efe0, { roughness: 0.95, flatShading: true }));
  paperBall.rotation.set(0.4, 0.7, 0.2);
  toyPaper.add(paperBall);
  toyPaper.add(ball(0.06, std(0xe3d4b6, { roughness: 0.95 }), 0.09, 0.1, 0.06, 6));
  toyPaper.add(ball(0.05, std(0xe9dcc4, { roughness: 0.95 }), -0.09, -0.05, 0.09, 6));

  // toy mouse
  const toyMouse = new THREE.Group();
  const mouseBody = ball(0.15, std(0x9aa3ad, { roughness: 0.9 }), 0, 0, 0, 14);
  mouseBody.scale.set(1.1, 0.8, 1.5);
  toyMouse.add(mouseBody);
  toyMouse.add(ball(0.075, std(0xd99a9a), -0.1, 0.1, -0.1, 10));
  toyMouse.add(ball(0.075, std(0xd99a9a), 0.1, 0.1, -0.1, 10));
  const mouseTail = cyl(0.014, 0.014, 0.42, std(0xe7a7a7), 0, 0.02, 0.34, 6);
  mouseTail.rotation.x = Math.PI / 2.1;
  toyMouse.add(mouseTail);
  toyMouse.add(ball(0.03, std(0x2c1b26), -0.07, 0.04, -0.2, 8));
  toyMouse.add(ball(0.03, std(0x2c1b26), 0.07, 0.04, -0.2, 8));

  // laser dot
  const toyDot = new THREE.Group();
  toyDot.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), new THREE.MeshBasicMaterial({ color: 0xff3b3b })));
  toyDot.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 14), new THREE.MeshBasicMaterial({ color: 0xff6b5a, transparent: true, opacity: 0.28 })));
  toyDot.add(new THREE.PointLight(0xff4030, 6, 4));

  // catnip banana: a curved yellow crescent with dark tips
  const toyBanana = new THREE.Group();
  const bananaArc = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.062, 8, 16, Math.PI * 0.9), std(PALETTE.lemon, { roughness: 0.85 }));
  bananaArc.rotation.z = Math.PI * 0.05;
  toyBanana.add(bananaArc);
  for (const a of [0.06, Math.PI * 0.9 - 0.06]) toyBanana.add(ball(0.04, std(0x5a4a2a, { roughness: 0.9 }), Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0, 8));
  toyBanana.rotation.x = 0.5;

  // treat puzzle box: a blue box with a sliding lid, holes and a couple of treats peeking out
  const toyPuzzle = new THREE.Group();
  toyPuzzle.add(box(0.4, 0.16, 0.4, std(PALETTE.aegean, { roughness: 0.8 }), 0, 0, 0));
  toyPuzzle.add(box(0.42, 0.04, 0.42, std(PALETTE.whitewash, { roughness: 0.8 }), 0.03, 0.09, 0));
  for (const [dx, dz] of [[-0.1, -0.08], [0.08, 0.06], [-0.02, 0.11]]) toyPuzzle.add(ball(0.03, std(0xc98f4a, { roughness: 0.9 }), dx, 0.12, dz, 6));
  toyPuzzle.add(ball(0.035, std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 }), 0.1, 0.115, -0.08, 8));

  // bubble blower: a little bottle of soap solution, a wand and a floating cluster of bubbles
  const toyBubbles = new THREE.Group();
  toyBubbles.add(cyl(0.075, 0.085, 0.2, std(0x9fd8e8, { transparent: true, opacity: 0.7, roughness: 0.15 }), -0.08, 0, 0, 12));
  toyBubbles.add(cyl(0.045, 0.05, 0.07, std(PALETTE.terracotta, { roughness: 0.7 }), -0.08, 0.135, 0, 12));
  const wandStick = cyl(0.018, 0.018, 0.32, std(PALETTE.aegeanDeep, { roughness: 0.7 }), 0.08, 0.04, 0.02, 8);
  wandStick.rotation.z = -0.7; toyBubbles.add(wandStick);
  const wandRing = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 6, 14), std(PALETTE.terracotta, { roughness: 0.7 }));
  wandRing.position.set(0.2, 0.16, 0.02); toyBubbles.add(wandRing);
  const soapM = std(0xeafaff, { transparent: true, opacity: 0.5, roughness: 0.05 });
  for (const [bx, by, bz, br] of [[0.3, 0.28, 0.04, 0.08], [0.18, 0.36, -0.06, 0.055], [-0.02, 0.3, 0.1, 0.045], [0.4, 0.16, -0.08, 0.04]]) {
    const bb = new THREE.Mesh(new THREE.SphereGeometry(br, 12, 12), soapM);
    bb.position.set(bx, by, bz);
    bb.castShadow = false;
    toyBubbles.add(bb);
  }

  const toyVariants = { feather: toyStick, paper: toyPaper, mouse: toyMouse, laser: toyDot, banana: toyBanana, puzzle: toyPuzzle, bubbles: toyBubbles };
  for (const v of Object.values(toyVariants)) { v.visible = false; toy.add(v); }
  toy.visible = false;
  toy.traverse((o) => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial) o.castShadow = true; });
  scene.add(toy);

  let chaseActive = false;
  let toyPos = new THREE.Vector3(0, 0.55, 0.4);
  let toyBob = 0;
  let toyModel = 'feather';

  function applyToy(toyId) {
    if (toyId) toyModel = toyId;
    for (const [key, v] of Object.entries(toyVariants)) v.visible = key === toyModel;
    toy.visible = chaseActive;
  }

  function placeToy3D() {
    toyPos.set((Math.random() * 2 - 1) * 3.1, 0.5, (Math.random() * 2 - 1) * 2.4 + 0.7);
    toy.position.copy(toyPos);
    toyBob = 0;
  }

  /* ----- tossed treats ----- */
  const treat = new THREE.Group();
  treat.add(cyl(0.1, 0.11, 0.055, std(0xe0a45e, { roughness: 0.8 }), 0, 0, 0, 14));
  treat.add(ball(0.032, std(0xb5653c), 0, 0.03, 0, 8));
  treat.visible = false;
  scene.add(treat);
  let treatAnim = null;

  function tossTreat(x, z) {
    cancelAutoTravel();
    const tx = clampNum(x, -BOUND, BOUND);
    const tz = clampNum(z, -BOUND, BOUND);
    treatAnim = {
      from: new THREE.Vector3(cat.group.position.x, 1.0, cat.group.position.z),
      to: new THREE.Vector3(tx, 0.07, tz),
      start: performance.now(),
      dur: 640,
      eaten: false,
    };
    treat.visible = true;
    treat.position.copy(treatAnim.from);
    catTarget.set(clampNum(tx, -BOUND, BOUND), 0, clampNum(tz - 0.32, -BOUND, BOUND));
    setCatPose('walk');
    later(760, () => {
      if (!treatAnim) return;
      catLookAt(tx, tz);
      setCatPose('pounce', 430);
    });
    later(1180, () => {
      if (!treatAnim) return;
      treatAnim.eaten = true;
      setCatPose('eat', 1400);
    });
    later(2650, () => {
      treat.visible = false;
      treatAnim = null;
    });
  }

  const api = {
    setPhase(p) { phase = p; applyPhase(); },
    setRoom(roomName, state, opts) { setRoom(roomName, state, null, opts || {}); },
    rotateView(action) {
      if (action === 'left') view.yaw += Math.PI / 6;
      else if (action === 'right') view.yaw -= Math.PI / 6;
      else if (action === 'up') view.pitch = clampNum(view.pitch - 0.12, -0.5, 0.55);
      else if (action === 'down') view.pitch = clampNum(view.pitch + 0.12, -0.5, 0.55);
      else if (action === 'in') view.zoom = clampNum(view.zoom - 0.1, 0.72, 1.42);
      else if (action === 'out') view.zoom = clampNum(view.zoom + 0.1, 0.72, 1.42);
      else if (action === 'reset') { view.yaw = 0; view.pitch = 0; view.zoom = 1; }
    },
    syncBowls, syncLitter,
    moveCat,
    setToy(toyId) { applyToy(toyId); },
    onPick: null,
    onLitter: null,      // called with a small amount when Mochi uses his litter tray on his own
    onDanaiRoom: null,   // called with the room name when Rin walks out through the pink door on her own

    getAnchors() {
      if (!roomData) return [];
      const list = roomData.anchors.map((a) => ({ action: a.action, label: a.label, icon: a.icon, pos: a.pos.clone() }));
      // Danny is an anchor of his own while he visits the living room, so his chip chats to him
      for (const k of VISITOR_KEYS) {
        const rig = visitorRigs[k]; const g = rig.model.group;
        if (currentRoom === 'living' && g.visible && (rig.mode === 'enter' || rig.mode === 'play' || rig.mode === 'talk')) {
          list.push({ action: 'visitor-talk', label: VISITOR_NAMES[k] || 'Visitor', icon: 'heart', pos: g.position.clone().add(new THREE.Vector3(0, rig.cfg.screenY, 0)) });
        }
      }
      return list;
    },

    // names of every interactive/hoverable prop in the current room (userData.action on the room group)
    roomActions() {
      const out = new Set();
      if (roomData && roomData.group) roomData.group.traverse((o) => { if (o.userData && o.userData.action) out.add(o.userData.action); });
      return [...out];
    },

    project(vec) {
      const v = vec.clone().project(camera);
      const rect = canvas.getBoundingClientRect();
      return { x: (v.x * 0.5 + 0.5) * rect.width, y: (-v.y * 0.5 + 0.5) * rect.height, visible: v.z < 1 };
    },

    floorPoint(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
      const ray = new THREE.Raycaster();
      ray.setFromCamera(ndc, camera);
      const hit = new THREE.Vector3();
      if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit)) return null;
      return { x: clampNum(hit.x, -BOUND, BOUND), z: clampNum(hit.z, -BOUND, BOUND) };
    },

    petCat() {
      // Stop Mochi wherever he is right now (even mid-walk), cancel any pending hop
      // or goTo timer, turn him towards Rin and make him purr.
      catSeq++;
      catBiz = null; catCall = null; followDanai = false;
      danceOn = false; danceHoldUntil = performance.now() + 1200;   // a quick pat pauses the dance, then they carry on
      catLookAt(danai.group.position.x, danai.group.position.z);
      // stays put and purrs for as long as the player keeps Mochi company (he cannot wander off mid-pat)
      holdCatForPet(7000);
    },

    // quick playful swats at the pom-pom on the cat tree
    swatTree() {
      setCatPose('pounce', 1800);
      later(1800, () => setCatPose('look', 2600));
    },

    tossTreat,

    danaiWave() {
      // quick friendly wave in place (does not pull her away from a walk)
      if (danaiAct && danaiAct.explicit && danaiAct.steps[danaiAct.idx].phase === 'walk') return;
      startDanaiAct('wave', 'waving hello', null, [cat.group.position.x, cat.group.position.z], 1700, false);
    },

    // Rin savours one of Noya's heart chocolates: lifts it to her lips, takes a bite and chews happily
    danaiEat() {
      startDanaiSeq([{ name: 'eat', label: 'savouring a heart chocolate', spot: null, face: null, performMs: 2600, carry: 'choc' }], true);
    },

    // Where Rin's face is on screen (percent of the canvas), for floating FX in the 2D overlay layer
    danaiScreen() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const p = api.project(danai.group.position.clone().add(new THREE.Vector3(0, 1.42, 0)));
      if (p.visible === false) return null;
      return { x: (p.x / rect.width) * 100, y: (p.y / rect.height) * 100 };
    },

    /* ---- Visitors (key: 'danny' or 'noya'): come in, wave hello, go home; they play with Mochi on their own ---- */
    visitorCome(key) { return visitorCome(key || 'danny'); },
    visitorLeave(key) { return visitorLeave(key || 'danny'); },
    visitorTalk(ms, key) { return visitorTalk(ms || 2400, key || 'danny'); },
    visitorHide(key) { visitorClear(key || null); },
    visitorStatus(key) { return visitorMode(key || 'danny'); },
    parkSetEncounter(key) { return parkSetEncounter(key); },
    setParkGifts(list) { return setParkGifts(list); },
    parkClearEncounter() { parkClearEncounter(); },
    parkGreet() { return parkGreet(); },
    parkPet() { return parkPet(); },
    parkTalk(ms) { return parkTalk(ms); },
    parkState() { return parkState(); },
    /* ---- Secret Room band: start the performance, let it finish after the song, stop on Exit / leaving ---- */
    bandStart(opts) { return bandStart(opts || {}); },
    bandEnd() { return bandEnd(); },
    bandStop() { return bandStop(); },
    bandStatus() {
      const err = (a) => (a && a.reach && a.reach.t ? {
        solved: +a.reach.solved.toFixed(4), gap: +a.reach.gap.toFixed(4), world: bandHandGap(a), elbow: bandElbowBody(a), dist: +a.reach.dist.toFixed(3),
        t: a.reach.t.map((v) => +v.toFixed(3)),
      } : null);
      const dm = visitorRigs.danny.model;
      const pets = ((roomData && roomData.dynamics && roomData.dynamics.band && roomData.dynamics.band.pets) || []).map((p) => ({
        kind: p.kind, x: +p.pet.group.position.x.toFixed(3), z: +p.pet.group.position.z.toFixed(3), y: +p.pet.group.position.y.toFixed(3),
      }));
      return {
        on: bandOn, ended: bandEnded, t: bandT, part: bandBeat.part, beat: bandBeat.i, ph: +bandBeat.ph.toFixed(4),
        groove: +bandGroove.toFixed(3), strum: +bandStrum.toFixed(4), fret: +bandFretY.toFixed(3),
        reach: { rinL: err(danai.arms[1]), rinR: err(danai.arms[0]), dannyL: err(dm.arms[1]), dannyR: err(dm.arms[0]) },
        noya: { move: bandNoyaBar < 0 || bandEnded ? -1 : bandNoyaMove, bar: bandNoyaBar, spin: +bandNoyaSpin.toFixed(3), x: +bandNoyaPos.x.toFixed(3), z: +bandNoyaPos.z.toFixed(3) },
        catTwirl: +bandCatTwirl.toFixed(3), pets,
      };
    },
    // Is the visiting animal off playing with Mochi right now? (home living room or park)
    petPlayInfo(key) {
      const rig = visitorRig(key || 'danny');
      const g = rig.pet && rig.pet.group, catG = cat.group;
      if (!g || !g.visible || !catG.visible) return null;
      const ps = rig.petPlay;
      return {
        on: !!ps.on, mode: ps.mode, heart: !!(rig.petHeart && rig.petHeart.visible), petKind: rig.pet.kind,
        pet: { x: g.position.x, z: g.position.z, visible: g.visible },
        cat: { x: catG.position.x, z: catG.position.z },
        dist: Math.hypot(g.position.x - catG.position.x, g.position.z - catG.position.z),
        bound: rig.cfg.bound, room: currentRoom, tripped: ps.step, until: ps.until, ang: ps.ang, dir: ps.dir,
        catMode: catPose, catBusy: { carried: catCarried, door: !!catDoor, follow: followDanai, chase: chaseActive, treat: !!treatAnim, call: !!catCall, biz: !!catBiz, desk: catOnDesk, dance: danceOn, y: catG.position.y, locked: performance.now() < catPetLockUntil },
      };
    },
    visitorScreen(key) {
      const rig = visitorRig(key || 'danny'); const g = rig.model.group;
      if (currentRoom !== 'living' || !g.visible) return null;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const p = api.project(g.position.clone().add(new THREE.Vector3(0, rig.cfg.screenY, 0)));
      if (!p.visible) return null;
      return { x: (p.x / rect.width) * 100, y: (p.y / rect.height) * 100 };
    },

    // Rin's current floor position and visibility (read-only; handy for checks that her walk stays smooth)
    danaiSpot() {
      const p = danai.group.position;
      const st = danaiAct && danaiAct.steps[danaiAct.idx];
      return { x: p.x, y: p.y, z: p.z, visible: danai.group.visible, caption: api.danaiStatus(), act: st ? `${st.name}:${st.phase}` : '' };
    },

    /* ---- the placeable Kuromi figurine: one figurine, put down anywhere on the floor of any room ---- */
    placeFigurine(room, x, z) {
      kuromiSpot = {
        room: room || currentRoom || 'living',
        x: clampNum(Number(x) || 0, -BOUND + 0.12, BOUND - 0.12),
        z: clampNum(Number(z) || 0, -BOUND + 0.12, BOUND - 0.12),
      };
      syncPlacedFigurine();
      return { ...kuromiSpot };
    },
    clearFigurine() { kuromiSpot = null; syncPlacedFigurine(); },
    figurineSpot() { return kuromiSpot ? { ...kuromiSpot } : null; },
    figurineScreen() {
      if (!placedFigurine) return null;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const p = api.project(placedFigurine.position.clone().add(new THREE.Vector3(0, 0.5, 0)));
      if (!p.visible) return null;
      return { x: (p.x / rect.width) * 100, y: (p.y / rect.height) * 100 };
    },

    // clickable furniture toggles: return the new state for UI messages
    toggleLamp() {
      lampOn = !lampOn;
      applyPhase();
      return lampOn;
    },
    toggleFairy() {
      fairyOn = !fairyOn;
      return fairyOn;
    },
    toggleFountain() {
      const f = roomData && roomData.dynamics.fountain;
      if (!f) return false;
      if (f.userData.on === undefined) f.userData.on = true;
      f.userData.on = !f.userData.on;
      return f.userData.on;
    },
    spinVinyl(force) {
      // with no argument it toggles; pass true/false to set the deck on or off explicitly
      if (typeof force === 'boolean') vinylSpin = force ? 5.5 : 0;
      else vinylSpin = vinylSpin > 0 ? 0 : 5.5;
      if (vinylSpin <= 0) danceOn = false;
      else { danceHoldUntil = 0; danaiLastIdle = ''; }   // a fresh record: they get up and dance straight away
      return vinylSpin > 0;
    },

    // Recolour Mochi (fur / eyes / nose) from the wardrobe's "Mochi's look" options { fur, eyes, nose }.
    setCatLook(look) { applyCatLook(look || CAT_DEFAULT_LOOK); },

    isCatHere() { return !!cat.group.visible; },
    catSpot() { return { x: cat.group.position.x, y: cat.group.position.y, z: cat.group.position.z, room: currentRoom }; },

    /* Rin picks Mochi up (true) or sets him down on the floor beside her (false).
       While carried he rides in her arms: the frame loop keeps him tucked in front of her as she
       walks around the room or goes through the pink door. Returns false if he cannot be picked up
       right now (not in this room, asleep in bed, chasing a toy or still slipping in through the flap). */
    setCatCarried(on) {
      on = !!on;
      if (on === catCarried) return true;
      if (on) {
        if (!roomData || !cat.group.visible || catPose === 'sleep' || chaseActive || catDoor || treatAnim) return false;
        cancelAutoTravel();
        catCarried = true;
        catSeq++;
        catBiz = null; catCall = null; followDanai = false;
        catPetLockUntil = 0;      // a cuddle in her arms beats staying put for a pat
        danceOn = false;          // the dance breaks off while she holds him (and picks up again once he is down)
        // she stops whatever chore she was doing to scoop him up
        if (!doorWalk) { danaiAct = null; danaiLook = null; danaiGo = null; danaiNextIdle = performance.now() + 4200; setDanaiShowerState(false, false); }
        poseUntil = 0;
        setCatPose('idle');
        const fr = danai.group.rotation.y;
        cat.group.position.set(
          danai.group.position.x + Math.sin(fr) * 0.36,
          danai.group.position.y + CARRY_Y,
          danai.group.position.z + Math.cos(fr) * 0.36,
        );
        cat.group.rotation.y = fr;
        catTarget.set(cat.group.position.x, 0, cat.group.position.z);
        catIdleNext = performance.now() + 8000;
        return true;
      }
      catCarried = false;
      catSeq++;
      // Set him down on clear floor just in front of Rin (or the nearest free spot).
      const fr = danai.group.rotation.y;
      const fx = Math.sin(fr), fz = Math.cos(fr);
      let sx = null, sz = null;
      for (const [ahead, side] of [[0.82, 0], [0.66, 0.5], [0.66, -0.5], [0.5, 0.72], [0.5, -0.72], [0.28, 0]]) {
        const x = clampNum(danai.group.position.x + fx * ahead - fz * side, -BOUND, BOUND);
        const z = clampNum(danai.group.position.z + fz * ahead + fx * side, -BOUND, BOUND);
        if (catSpotOk(x, z)) { sx = x; sz = z; break; }
      }
      if (sx === null) { const f = catFreeSpot(); sx = f[0]; sz = f[1]; }
      cat.group.position.set(sx, 0, sz);
      catTarget.set(sx, 0, sz);
      cat.group.rotation.y = Math.atan2(danai.group.position.x - sx, danai.group.position.z - sz);
      setCatPose('idle'); poseUntil = 0;
      catIdleNext = performance.now() + 3600 + Math.random() * 2200;
      return true;
    },

    /* Rin herself walks to the pink door, swings it open and steps through. If `cat` is true Mochi pads
       along behind her and slips through too. `onGone` fires the moment they are out of the room. */
    walkThroughDoor(opts = {}) {
      const o = opts || {};
      if (!roomData || !danai.group.visible) { if (typeof o.onGone === 'function') o.onGone(); return; }
      const auto = !!o.auto;
      if (!auto) cancelAutoTravel();
      const withCat = !!o.cat && !auto && cat.group.visible && catPose !== 'sleep' && !catDoor;
      catSeq++;
      catPetLockUntil = 0; danceOn = false;
      danaiAct = null; danaiLook = null; danaiGo = null;
      setDanaiShowerState(false, false);
      doorWalk = { stage: 'walk', t0: performance.now(), cat: withCat, onGone: typeof o.onGone === 'function' ? o.onGone : null, fired: false, auto, to: o.to || null };
      danaiTarget.set(DOOR_AT.x, 0, DOOR_AT.z);
      followDanai = withCat;
      if (withCat) { catBiz = null; catCall = null; catTarget.set(DOOR_AT.x + 0.66, 0, DOOR_AT.z + 0.2); setCatPose('walk'); }
      if (!auto) { danaiLastExplicitAt = performance.now(); setDanaiCaption('Rin is opening the pink door…', 5000); }
    },

    /* Click-to-walk: Rin walks to the spot the player tapped (a ring marks it on the floor).
       Any chore, door trip or new tap replaces it. Returns true if she set off. */
    walkDanaiTo(x, z) {
      if (!roomData || !danai.group.visible || doorWalk || chaseActive) return false;
      danaiLastExplicitAt = performance.now();
      danaiRoamAt = Math.max(danaiRoamAt, performance.now() + 16000);
      const [sx, sz] = clampDanaiSpot(x, z);
      danaiAct = null; danaiLook = null;
      setDanaiShowerState(false, false);
      danaiGo = { x: sx, z: sz, t0: performance.now() };
      danaiTarget.set(sx, 0, sz);
      danaiLastIdle = '';
      danaiNextIdle = performance.now() + 700;
      // walking away from the gramophone stops the dance; if the record is still on they drift back to it shortly
      danceOn = false;
      danceHoldUntil = performance.now() + 5200;
      return true;
    },

    /* Mochi slips out through the cat flap in the pink door on his own business. `onGone` fires once he is through. */
    catWalkOut(onGone) {
      if (chaseActive || !roomData || !cat.group.visible || catDoor || catPose === 'sleep' || treatAnim || doorWalk || catCarried) return false;
      catSeq++;
      catPetLockUntil = 0;
      catBiz = null; catCall = null; followDanai = false;
      catPose = 'walk'; poseUntil = 0;
      catDoor = { mode: 'out', stage: 'toDoor', onGone: typeof onGone === 'function' ? onGone : null };
      catTarget.set(-HALF + 0.62, 0, DOOR_AT.z);
      catIdleNext = performance.now() + 12000;
      return true;
    },

    /* Mochi comes in through the cat flap: the flap lifts, he slips in and trots to `spot` (or a clear spot
       beside Rin). Used when he is in another room, so he is not visible in this one yet. */
    catWalkIn(spot) {
      if (chaseActive || !roomData) return false;
      const dx = danai.group.position.x, dz = danai.group.position.z;
      let tx, tz;
      if (spot && spot.length === 2) { tx = spot[0]; tz = spot[1]; }
      else {
        const ux = DOOR_SPOT.x - dx, uz = DOOR_SPOT.z - dz, ul = Math.hypot(ux, uz) || 1;
        tx = dx + (ux / ul) * 1.0; tz = dz + (uz / ul) * 1.0;        // a step from Rin, on the doorway side
      }
      tx = clampNum(tx, -BOUND, BOUND); tz = clampNum(tz, -BOUND, BOUND);
      if (!catSpotOk(tx, tz)) { const f = catFreeSpot(); tx = f[0]; tz = f[1]; }
      catSeq++;
      catCarried = false; catPetLockUntil = 0;
      catBiz = null; followDanai = false; catCall = null;
      cat.group.position.set(-HALF - 0.24, 0, DOOR_AT.z);
      cat.group.rotation.y = Math.PI / 2;
      cat.group.visible = true;
      catPose = 'walk'; poseUntil = 0;
      catTarget.set(-HALF + 0.62, 0, DOOR_AT.z);
      const dr = getDoor(); if (dr) dr.flapTarget = 1;
      const nowT = performance.now();
      catDoor = { mode: 'in', stage: 'through', spot: [tx, tz] };
      catCall = { until: nowT + 16000 };
      catIdleNext = nowT + 12000;
      return true;
    },

    /* Rin calls Mochi: he trots over to her feet. If he is in another room (and not asleep) the cat flap
       lifts and he slips in through the pink door. Returns 'here' | 'coming' | 'incoming' | 'sleeping' | 'busy'. */
    callAsh() {
      if (chaseActive || catDoor || (doorWalk && doorWalk.stage !== 'enter')) return 'busy';
      if (cat.group.visible && catPose === 'sleep') return 'sleeping';
      if (cat.group.visible) { catPetLockUntil = 0; danceOn = false; danceHoldUntil = performance.now() + 4200; }
      const dx = danai.group.position.x, dz = danai.group.position.z;
      if (!cat.group.visible) {
        api.catWalkIn();
        return 'incoming';
      }
      const cx = cat.group.position.x, cz = cat.group.position.z;
      const dist = Math.hypot(cx - dx, cz - dz);
      if (dist < 1.05) {
        // already at her feet: a little meow, then a purr
        catSeq++; catCall = null; catBiz = null; followDanai = false;
        catLookAt(dx, dz);
        setCatPose('meow', 1200);
        catLater(1150, () => { catLookAt(danai.group.position.x, danai.group.position.z); setCatPose('happy', 2600); });
        catIdleNext = performance.now() + 6500;
        return 'here';
      }
      catSeq++; catBiz = null; followDanai = false;
      const ux = cx - dx, uz = cz - dz, ul = Math.hypot(ux, uz) || 1;
      const sx = clampNum(dx + (ux / ul) * 0.95, -BOUND, BOUND), sz = clampNum(dz + (uz / ul) * 0.95, -BOUND, BOUND);
      catTarget.set(sx, 0, sz);
      setCatPose('walk');
      catCall = { until: performance.now() + 14000 };
      catIdleNext = performance.now() + 14000;
      return 'coming';
    },

    // Walk over and do something: serve, water, pet, brush, treat, cheer, story, tuck, window, wave
    danaiDo(action) {
      if (chaseActive && action !== 'cheer') return;
      sendDanai(action);
    },

    // Idle caption for the HUD, e.g. "Rin is watering the blossom tree" ('' when empty)
    danaiStatus() {
      return performance.now() < danaiCaptionUntil ? danaiCaption : '';
    },

    // Mochi actually uses the furniture: onto the sofa, up on the window perch,
    // onto the bed for naps and stories, into the reading chair or cat tree.
    goTo(action, done) {
      catSeq++;
      catCarried = false; catPetLockUntil = 0;
      // off to a cosy spot: the dance pauses, and picks up again once he is back on his paws
      danceOn = false; danceHoldUntil = performance.now() + 6500;
      const arriving = !!catDoor;             // he was just slipping in through the cat flap
      catDoor = null;                         // a half-finished trip in must not fight the hop onto the furniture
      catBiz = null; catCall = null; followDanai = false;
      catIdleNext = performance.now() + 9000;
      if (action === 'door') { walkThroughDoor({ cat: true, onGone: done }); return; }
      // He is still in another room (or only halfway in at the flap): he appears at the pink door and trots over.
      if (action !== 'enter' && (arriving || !cat.group.visible) && ['cuddle', 'story', 'nap', 'window', 'nook', 'cattree', 'wash', 'lookself', 'toilet'].includes(action)) {
        cat.group.visible = true;
        cat.group.position.set(DOOR_SPOT.x + 0.1, 0, DOOR_SPOT.z);
        cat.group.rotation.y = Math.PI / 2;
        setCatPose('walk');
      }
      if (action === 'cuddle') {
        if (currentRoom === 'bedroom') {
          // hop up onto the bed beside Rin for a bedtime cuddle, facing her
          moveCat(1.42, -1.62, 'walk', 0.86);
          catLater(1250, () => { catLookAt(2.5, -1.5); setCatPose('happy', 5600); });
        } else {
          // hop onto the blue bench-sofa beside Rin, facing the room
          moveCat(1.95, -2.98, 'walk', 0.5);
          catLater(1150, () => { cat.group.rotation.y = 0.05; setCatPose('happy', 5600); });
        }
      } else if (action === 'window') {
        // up onto the window perch (or the stone sill if no perch is owned)
        const y = roomData && roomData.dynamics.perch ? 1.29 : 1.09;
        moveCat(-1.5, -4.06, 'walk', y);
        catLater(1200, () => { cat.group.rotation.y = Math.PI; setCatPose('look', 5600); });
      } else if (action === 'nap') {
        // curl up in the middle of the bed (higher, on top of the cloud bed if it is out)
        const hasCloud = !!(lastState && (lastState.furniture || []).includes('cloud-bed') && !(lastState.stowed || []).includes('cloud-bed'));
        moveCat(1.85, -2.08, 'walk', hasCloud ? 1.14 : 0.86);
        catLater(1250, () => { cat.group.rotation.y = 0; setCatPose('sleep'); });
      } else if (action === 'story') {
        // sit on the bed facing Rin, who sits on the other side of the bed and reads
        moveCat(1.42, -1.62, 'walk', 0.86);
        catLater(1250, () => { catLookAt(2.42, -1.45); setCatPose('look', 6200); });
      } else if (action === 'nook') {
        // curl up in the blue reading chair
        moveCat(-3.33, 1.25, 'walk', 0.72);
        catLater(1250, () => { cat.group.rotation.y = Math.atan2(0.6, 2.2); setCatPose('happy', 5600); });
      } else if (action === 'cattree') {
        // climb the little Cycladic cat tree
        moveCat(3.55, 0.72, 'walk', 0.74);
        catLater(1300, () => { cat.group.rotation.y = Math.atan2(-0.8, 2.4); setCatPose('look', 5600); });
      } else if (action === 'wash') {
        // into the painted bubble-bath tub if it is owned, otherwise up onto the marble washstand slab
        const tub = roomData && roomData.dynamics.tub;
        if (tub) {
          moveCat(-1.6, -3.9, 'walk', 0.36);
          catLater(1250, () => { cat.group.rotation.y = 0.35; setCatPose('happy', 6500); });
        } else {
          moveCat(2.84, -4.0, 'walk', 0.97);
          catLater(1250, () => { cat.group.rotation.y = 0.55; setCatPose('happy', 6500); });
        }
      } else if (action === 'lookself') {
        // hop over to the mirror for a quick grooming check
        moveCat(2.1, -3.3, 'walk', 0);
        catLater(900, () => { catLookAt(1.96, -4.4); setCatPose('groom', 3000); });
      } else if (action === 'toilet') {
        // trot up to the litter tray and dig about for a moment
        moveCat(TOILET_STAND.x, TOILET_STAND.z, 'walk', 0);
        catLater(1250, () => { catLookAt(TOILET_POS.x, TOILET_POS.z); setCatPose('dig', 5200); });
      } else if (action === 'enter') {
        // just arrived through the door: trot in from the doorway to the room's usual spot
        if (cat.group.visible) {
          followDanai = false;
          cat.group.position.set(DOOR_SPOT.x + 0.15, 0, DOOR_SPOT.z + 0.05);
          cat.group.rotation.y = Math.PI / 2;
          const [hx, hz] = [catHome.x, catHome.y];
          moveCat(hx, hz, 'walk', 0);
          // a little greeting hop once he is in
          catLater(1500 + Math.hypot(hx - DOOR_SPOT.x, hz - DOOR_SPOT.z) * 420, () => { setCatPose('look', 1800); catLookAt(danai.group.position.x, danai.group.position.z); });
        }
      }

      return;   // 'door' is handled by walkThroughDoor() so Rin herself walks out
    },

    wake() {
      catTarget.copy(cat.group.position);
      if (currentRoom === 'bedroom') moveCat(0.5, 0.9, 'walk');
      else setCatPose('idle');
    },

    eat() {
      catPetLockUntil = 0; danceOn = false; danceHoldUntil = performance.now() + 6000;
      moveCat(0.15, 2.5, 'walk');
      catIdleNext = performance.now() + 6500;      // stays at his bowl for the meal instead of wandering off
      later(700, () => { catLookAt(0.15, 1.6); setCatPose('eat', 4200); });
    },

    drink() {
      catPetLockUntil = 0; danceOn = false; danceHoldUntil = performance.now() + 3500;
      moveCat(1.0, 2.5, 'walk');
      catIdleNext = performance.now() + 5200;      // stays at the water bowl for his drink
      later(650, () => { catLookAt(1.0, 1.6); setCatPose('drink', 2800); });
    },

    chaseStart(toyId) {
      cancelAutoTravel();
      chaseActive = true;
      catPetLockUntil = 0; danceOn = false;
      applyToy(toyId);
      placeToy3D();
    },
    chaseStop() { chaseActive = false; toy.visible = false; },
    isChasing() { return chaseActive; },
    chaseCaught() {
      catTarget.set(clampNum(toyPos.x, -BOUND, BOUND), 0, clampNum(toyPos.z + 0.3, -BOUND, BOUND));
      setCatPose('pounce', 560);
      placeToy3D();
    },
    toyScreen() { return api.project(toyPos.clone().add(new THREE.Vector3(0, 0.24, 0))); },
    catScreen() {
      if (!cat.group.visible) return null;        // Mochi is in another room right now
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const p = api.project(cat.group.position.clone().add(new THREE.Vector3(0, 0.85, 0)));
      return { x: (p.x / rect.width) * 100, y: (p.y / rect.height) * 100 };
    },

    pointerPick(clientX, clientY) {
      if (hand.open > 0.05) return null;                         // holding the phone: the room is not clickable
      if (performance.now() < suppressClickUntil) return null;   // just finished orbiting the room
      const rect = canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
      const ray = new THREE.Raycaster();
      ray.setFromCamera(ndc, camera);
      if (chaseActive) {
        const toyHit = ray.intersectObject(toy, true);
        if (toyHit.length) return 'toy';
      }
      if (cat.group.visible) {
        const catHit = ray.intersectObject(cat.group, true);
        if (catHit.length) return 'cat';
      }
      const danaiHit = ray.intersectObject(danai.group, true);
      if (danaiHit.length) return 'danai';
      for (const k of VISITOR_KEYS) {
        const g = visitorRigs[k].model.group;
        if (!g.visible) continue;
        if (ray.intersectObject(g, true).length) return k;
      }
      if (placedFigurine) {
        const figHit = ray.intersectObject(placedFigurine, true);
        if (figHit.length) return 'figurine';
      }
      if (roomData) {
        const roomHit = ray.intersectObject(roomData.group, true);
        if (roomHit.length) {
          // interactive furniture carries userData.action ('act:cuddle', 'act:nap'…)
          let o = roomHit[0].object;
          while (o) {
            if (o.userData && o.userData.action) return `act:${o.userData.action}`;
            o = o.parent;
          }
          return 'room';
        }
      }
      return null;
    },

    setDanaiLook(look) { applyDanaiLook(look); },
    setCatWear(id) { applyCatWear(id || 'none'); },

    // Handheld phone view: 'messages' reads Rin's phone in first person, 'camera' is the rear camera
    // looking ahead through her phone, 'camera-selfie' swings round in front of her holding it up,
    // and null puts the phone away (the camera eases back out to the orbit view).
    setPhoneView(kind) {
      const k = kind === 'messages' || kind === 'camera' || kind === 'camera-selfie' ? kind : null;
      hand.kind = k; hand.want = k ? 1 : 0; hand.selfieWant = k === 'camera-selfie' ? 1 : 0;
      if (k === null) { hand.yaw = 0; hand.pitch = 0; }
      if (k) {
        // Rin stops what she is doing and stays right where she is while her phone is up
        cancelAutoTravel();
        if (danaiAct || danaiGo) { danaiAct = null; danaiGo = null; danaiLook = null; danaiNextIdle = performance.now() + 3500; setDanaiShowerState(false, false); }
        catBiz = null; catCall = null; followDanai = false;
      }
      return true;
    },
    // Read-only state for the UI: how far the move-in has eased (open 0..1, selfie 0..1), where the camera is,
    // and the projected phone-front quad (TL, TR, BR, BL in viewport px) so the phone UI can sit on the held phone.
    phoneView() {
      const out = {
        kind: hand.kind, open: hand.open, selfie: hand.selfie,
        active: hand.open > 0.02 && !!hand.kind,
        firstPerson: hand.open > 0.5 && !!hand.kind,
        rigVisible: phoneRig.visible,
        preview: previewMode,                       // '' | 'rear' | 'selfie' — what the phone's glass is showing live
        shot: lastShot,                             // the last snapshot: { mode: 'room' | 'rear' | 'selfie', w, h }
        camera: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
        screen: null,
      };
      if (phoneRig.visible && phoneScr) {
        camera.updateMatrixWorld();
        camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
        phoneScr.updateWorldMatrix(true, false);
        const rect = canvas.getBoundingClientRect();
        const hw = SCREEN_W / 2, hh = SCREEN_H / 2;
        const corners = [[-hw, hh], [hw, hh], [hw, -hh], [-hw, -hh]];   // TL, TR, BR, BL of the glass panel
        const pts = []; let ok = true;
        for (const [lx, ly] of corners) {
          _v.set(lx, ly, 0).applyMatrix4(phoneScr.matrixWorld);
          _v2.copy(_v).applyMatrix4(camera.matrixWorldInverse);
          if (_v2.z > -0.05) { ok = false; break; }                 // a corner slipped behind the lens
          _v.project(camera);
          pts.push({ x: rect.left + (_v.x * 0.5 + 0.5) * rect.width, y: rect.top + (-_v.y * 0.5 + 0.5) * rect.height });
        }
        if (ok) out.screen = pts;
      }
      return out;
    },

    // Mochi's current mood readout: what his face, tail and thought bubble are showing right now.
    // mood: 'content' | 'hungry' | 'thirsty' | 'sleepy' | 'scruffy' | 'bored'; level 0..1 = urgency.
    catMood() {
      const m = catMoodFromNeeds(lastState && lastState.needs);
      const visible = !!(cat.thought && cat.thought.visible);
      return { mood: m.mood, level: m.level, need: m.need, value: m.value, bubble: visible ? (cat.thought.userData.id || null) : null };
    },

    capture(quality = 0.72, maxWidth = 720) {
      try {
        // camera modes: the snapshot is exactly what the phone's camera is showing on its screen
        const camMode = previewModeNow();
        if (camMode) return capturePreview(camMode, quality, maxWidth);
        const rigWas = phoneRig.visible; phoneRig.visible = false;   // the held phone never ends up in its own shot
        renderer.render(scene, camera);
        phoneRig.visible = rigWas;
        const srcW = canvas.width, srcH = canvas.height;
        if (!srcW || !srcH) return '';
        const scale = Math.min(1, maxWidth / srcW);
        const out = document.createElement('canvas');
        out.width = Math.max(1, Math.round(srcW * scale));
        out.height = Math.max(1, Math.round(srcH * scale));
        const g = out.getContext('2d');
        g.drawImage(canvas, 0, 0, out.width, out.height);
        lastShot = { mode: 'room', w: out.width, h: out.height };
        return out.toDataURL('image/jpeg', quality);
      } catch (e) { return ''; }
    },

    resize() {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) {
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
    },

    render() { renderer.render(scene, camera); },
  };

  /* ----- animation loop ----- */
  let last = performance.now();
  let pointer = { x: 0, y: 0 };
  window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  // drag the room round to see it from every side; wheel / pinch-zoom for closer looks
  let drag = null;
  let suppressClickUntil = 0;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.moved > 5) {
      if (hand.open > 0.05) {
        // first person: drag to glance around while holding the phone
        hand.yaw = clampNum(hand.yaw - dx * 0.005, -0.85, 0.85);
        hand.pitch = clampNum(hand.pitch - dy * 0.004, -0.35, 0.45);
      } else {
        view.yaw -= dx * 0.0065;
        view.pitch = clampNum(view.pitch + dy * 0.004, -0.5, 0.55);
      }
      canvas.style.cursor = 'grabbing';
    }
  });
  const endDrag = () => {
    if (!drag) return;
    if (drag.moved > 6) suppressClickUntil = performance.now() + 180;   // a drag should not also pet the cat
    drag = null;
    canvas.style.cursor = '';
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (hand.open > 0.05) return;               // no orbiting zoom while the phone is held up
    view.zoom = clampNum(view.zoom + (e.deltaY > 0 ? 0.08 : -0.08), 0.72, 1.42);
  }, { passive: false });

  function frame(now) {
    // Never let dt go backwards or jump: the follow-camera easing (1 - e^(-k·dt)) and every walk
    // step depend on dt staying in [0, 0.05], even if the clock jumps (tab switch, fake timers).
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    api.resize();

    // camera: always follows Rin. The look-at point eases towards her spot on the floor (clamped a
    // little so the room stays framed nicely), while the room's own angle from setRoom, the user's
    // orbit (drag / buttons / wheel) and a light pointer parallax sit on top of it.
    {
      const followX = clampNum(danai.group.position.x * 0.92, -2.5, 2.5);
      const followZ = clampNum(danai.group.position.z * 0.92, -2.5, 2.5);
      const followK = 1 - Math.exp(-dt * 3.4);
      camTarget.x += (followX - camTarget.x) * followK;
      camTarget.z += (followZ - camTarget.z) * followK;
      camTarget.y += (camHome.y - camTarget.y) * followK;
    }
    camOffset.copy(camRoom).sub(camHome);
    const baseR = camOffset.length() || 1;
    const radius = baseR * view.zoom;
    const theta = Math.atan2(camOffset.x, camOffset.z) + view.yaw + pointer.x * 0.05;
    const basePhi = Math.acos(clampNum(camOffset.y / baseR, -1, 1));
    // The high-end phi clamp (lowest camera tilt, "drag down") is 1.43, not 1.34: at zoom 1.42 the orbit radius
    // is baseR * 1.42 ≈ 22–23 m, so phi 1.34 put the camera at y ≈ 5.7–5.9 — well above the 4.2 m walls, where it
    // looked down over them and saw past the open side of the diorama (corridor interior, glow card, wall edges).
    // At phi 1.43 the camera's y is target.y + radius * cos(1.43): living 3.69, kitchen 3.72, bedroom 3.89,
    // bathroom 3.70 — all under 4.0, i.e. a clear 0.3–0.5 m below the wall top (WALL_H 4.2) even at max zoom 1.42.
    const phi = clampNum(basePhi - view.pitch - pointer.y * 0.025, 0.42, 1.43);
    camWant.set(
      camTarget.x + radius * Math.sin(phi) * Math.sin(theta),
      camTarget.y + radius * Math.cos(phi),
      camTarget.z + radius * Math.sin(phi) * Math.cos(theta),
    );
    // Belt-and-braces: whatever the room's camera target or zoom, the orbit camera never rises above the wall tops.
    camWant.y = Math.min(camWant.y, currentRoom === 'park' ? 11 : WALL_H - 0.15);

    // ---- handheld phone: ease the camera from the orbit view into Rin's eyes (or round in front of her for a selfie) ----
    const tSec = now / 1000;
    hand.open += (hand.want - hand.open) * (1 - Math.exp(-dt * 5.2));
    if (Math.abs(hand.want - hand.open) < 0.0015) hand.open = hand.want;
    hand.selfie += (hand.selfieWant - hand.selfie) * (1 - Math.exp(-dt * 5.2));
    if (Math.abs(hand.selfieWant - hand.selfie) < 0.0015) hand.selfie = hand.selfieWant;
    const viewK = smoothK(hand.open);            // 0 = orbit camera, 1 = first person holding the phone
    const selfieK = smoothK(hand.selfie);        // 0 = first person, 1 = selfie camera in front of Rin
    if (viewK > 0.0005) {
      phoneAnchors(_anchors);
      const sway = viewK * (1 - selfieK);        // lean the first-person view a little with the pointer
      _v.copy(_anchors.fpPos).addScaledVector(_anchors.right, pointer.x * 0.07 * sway).addScaledVector(_up, -pointer.y * 0.05 * sway);
      camWant.lerp(_v, viewK);
      _v2.copy(_camLook).lerp(_anchors.fpLook, viewK).addScaledVector(_anchors.right, pointer.x * 0.85 * sway).addScaledVector(_up, -pointer.y * 0.45 * sway);
      camWant.lerp(_anchors.selfPos, selfieK);
      _v2.lerp(_anchors.selfLook, selfieK);
      camWant.y = Math.min(camWant.y, WALL_H - 0.2);
      camera.position.lerp(camWant, 1 - Math.exp(-dt * (7.5 + viewK * 6)));
      _camLook.lerp(_v2, 1 - Math.exp(-dt * (9 + viewK * 8)));
    } else {
      camera.position.lerp(camWant, 1 - Math.exp(-dt * 7.5));
      _camLook.lerp(camTarget, 1 - Math.exp(-dt * 9));
    }
    camera.lookAt(_camLook);

    // ---- the phone in her hand: rises into the frame as the camera moves in.
    //      messages: portrait, held up large on the right (centred on a narrow screen); the phone app is mapped onto its glass.
    //      rear camera: held sideways, almost as big as the stage, its glass showing the live rear-camera view.
    //      selfie: the rig melts away and Rin's own raised phone shows the selfie preview instead. ----
    {
      const show = hand.open > 0.004 && (hand.kind === 'messages' || ((hand.kind === 'camera' || hand.kind === 'camera-selfie') && hand.selfie < 0.45));
      phoneRig.visible = show;
      if (show) {
        const aspect = camera.aspect || 1;
        const vy = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);   // visible height per metre at 1 m
        const vx = vy * aspect;                                               // visible width per metre at 1 m
        const k = smoothK(clampNum((hand.open - 0.12) / 0.88, 0, 1));        // 0 = still below the frame, 1 = held up
        if (hand.kind === 'messages') {
          // portrait phone as tall as the stage allows (its pom-poms clip a touch at the very top and bottom)
          const fitH = 0.90;                                    // share of the stage height taken by the phone body
          const dist = (PHONE_H / 2) / ((fitH / 2) * vy);
          const wide = clampNum((aspect - 0.95) / 0.5, 0, 1);   // wide screens: sit right of centre with the room to the left
          const fx = 0.5 + 0.165 * wide;
          _v.set((fx - 0.5) * dist * vx, -0.006 * dist * vy - (1 - k) * 1.05, -dist - (1 - k) * 0.15).applyQuaternion(camera.quaternion);
          phoneRig.position.copy(camera.position).add(_v);
          phoneRig.quaternion.copy(camera.quaternion);
          phoneRig.rotateX(-0.04 + (1 - k) * 0.85 + Math.sin(tSec * 1.5) * 0.007 * k);
          phoneRig.rotateY((-0.11 + Math.sin(tSec * 1.2) * 0.009 * k) * (0.35 + 0.65 * wide));
          phoneRig.rotateZ(0.025 * wide + Math.sin(tSec * 1.05 + 0.6) * 0.007 * k);
        } else {
          // rear camera: sideways (top of the phone to the left), almost filling the stage between the hint and the shutter bar
          const fitW = 0.9, fitH = 0.86;
          const dist = Math.max((PHONE_H / 2 + 0.047) / ((fitW / 2) * vx), (PHONE_W / 2 + 0.018) / ((fitH / 2) * vy));
          _v.set(0, 0.014 * dist * vy - (1 - k) * 1.05, -dist - (1 - k) * 0.15).applyQuaternion(camera.quaternion);
          phoneRig.position.copy(camera.position).add(_v);
          phoneRig.quaternion.copy(camera.quaternion);
          phoneRig.rotateX(0.06 + (1 - k) * 0.6 + Math.sin(tSec * 1.7) * 0.009 * k);
          phoneRig.rotateY(Math.sin(tSec * 1.3) * 0.012 * k);
          phoneRig.rotateZ(Math.PI / 2 + Math.sin(tSec * 1.1 + 0.6) * 0.012 * k);
        }
      }
    }

    // the pink door: swings open or swings shut behind whoever went through it
    const doorRig = getDoor();
    if (doorRig) {
      doorRig.open += (doorRig.target - doorRig.open) * Math.min(1, dt * 5.5);
      doorRig.hinge.rotation.y = doorRig.open * 1.72;
      // the arched cat flap at the bottom of the leaf: pushes open one way or the other and swings shut again
      if (doorRig.flap) {
        const ft = doorRig.flapTarget || 0;
        doorRig.flapOpen += (ft - doorRig.flapOpen) * Math.min(1, dt * 9);
        doorRig.flap.rotation.z = doorRig.flapOpen * 1.3 + Math.sin(now * 0.008) * 0.03 * Math.abs(doorRig.flapOpen);
      }
    }
    // while Rin is going out through the door Mochi trots after her and slips through too
    if (doorWalk && doorWalk.cat && cat.group.visible) {
      if (doorWalk.stage === 'open' && now - doorWalk.t0 > 240) catTarget.set(DOOR_AT.x + 0.3, 0, DOOR_AT.z + 0.04);
      else if (doorWalk.stage === 'through' || doorWalk.stage === 'gone') catTarget.set(DOOR_SPOT.x + 0.16, 0, DOOR_SPOT.z);
    }

    // Mochi's own trips through the cat flap in the pink door: out to wander into another room,
    // or in when Rin calls him from elsewhere. The flap lifts as he pushes through and falls shut behind him.
    if (catDoor && doorRig) {
      const cx0 = cat.group.position.x, cz0 = cat.group.position.z;
      if (catDoor.mode === 'out') {
        if (catDoor.stage === 'toDoor') {
          catTarget.set(-HALF + 0.62, 0, DOOR_AT.z);
          if (Math.hypot(catTarget.x - cx0, catTarget.z - cz0) < 0.12) { catDoor.stage = 'through'; doorRig.flapTarget = 1; }
        } else if (catDoor.stage === 'through') {
          catTarget.set(-HALF - 0.34, 0, DOOR_AT.z);
          doorRig.flapTarget = 1;
          if (cx0 < -HALF - 0.14) {
            cat.group.visible = false; catPose = 'idle'; poseUntil = 0;
            catTarget.set(catHome.x, 0, catHome.y);
            doorRig.flapTarget = 0;
            const cb = catDoor.onGone; catDoor = null;
            if (typeof cb === 'function') cb();
          }
        }
      } else if (catDoor.mode === 'in') {
        if (catDoor.stage === 'through') {
          doorRig.flapTarget = 1;
          if (cx0 > -HALF + 0.3) { catDoor.stage = 'toSpot'; doorRig.flapTarget = 0; }   // clear of the doorway: let the flap fall shut
        } else if (catDoor.stage === 'toSpot') {
          const sp = catDoor.spot || [catHome.x, catHome.y];
          catTarget.set(sp[0], 0, sp[1]);
          if (Math.hypot(sp[0] - cx0, sp[1] - cz0) < 0.14) catDoor = null;
        }
      }
    }

    // cat movement — while carried Mochi rides in Rin's arms instead of walking about
    if (catCarried && !cat.group.visible) catCarried = false;
    const handBusy = !!hand.kind;          // Rin has her phone out: she and Mochi hold still until it is put away
    let moving = false;
    if (catCarried) {
      const fr = danai.group.rotation.y;
      cat.group.position.set(
        danai.group.position.x + Math.sin(fr) * 0.36,
        danai.group.position.y + CARRY_Y + Math.sin(now * 0.0024) * 0.012,    // soft bob as she walks
        danai.group.position.z + Math.cos(fr) * 0.36,
      );
      cat.group.rotation.y = fr;
      catTarget.set(cat.group.position.x, 0, cat.group.position.z);
      walkPhase += dt * 2;
    } else {
      if (handBusy && cat.group.visible) catTarget.set(cat.group.position.x, 0, cat.group.position.z);
      const dx = catTarget.x - cat.group.position.x;
      const dz = catTarget.z - cat.group.position.z;
      const dist = Math.hypot(dx, dz);
      moving = dist > 0.06;
      if (moving) {
        const speed = (followDanai || catCall ? 2.35 : 1.9) * dt;
        cat.group.position.x += dx * Math.min(1, speed * 2.2);
        cat.group.position.z += dz * Math.min(1, speed * 2.2);
        cat.group.rotation.y = Math.atan2(dx, dz);
        walkPhase += dt * (followDanai || catCall ? 13.5 : 11);
      } else {
        walkPhase += dt * 2;
      }
      // he made it through the door behind Rin
      if (doorWalk && doorWalk.cat && cat.group.visible && (doorWalk.stage === 'through' || doorWalk.stage === 'gone')
        && Math.hypot(cat.group.position.x - (DOOR_SPOT.x + 0.16), cat.group.position.z - DOOR_SPOT.z) < 0.2) {
        cat.group.visible = false; catPose = 'idle'; poseUntil = 0; followDanai = false;
      }
      // hop up / hop down to the target height (only rises once Mochi is at the spot)
      const wantY = (catTarget.y > 0.01 && dist < 0.4) ? catTarget.y : 0;
      cat.group.position.y += (wantY - cat.group.position.y) * Math.min(1, dt * (wantY > cat.group.position.y ? 7 : 9));
    }

    // being petted: Mochi stays exactly where he is and purrs, however busy the room is around him
    if (now < catPetLockUntil) {
      if (!cat.group.visible || catCarried || doorWalk || catDoor || chaseActive) catPetLockUntil = 0;
      else {
        catTarget.set(cat.group.position.x, cat.group.position.y > 0.08 ? catTarget.y : 0, cat.group.position.z);
        moving = false;
        if (catPose === 'happy') poseUntil = Math.max(poseUntil, catPetLockUntil);
        else setCatPose('happy', catPetLockUntil - now);
        // keep looking up at Rin while she fusses him
        const pdx = danai.group.position.x - cat.group.position.x, pdz = danai.group.position.z - cat.group.position.z;
        if (Math.hypot(pdx, pdz) < 2.6) {
          let td = Math.atan2(pdx, pdz) - cat.group.rotation.y;
          while (td > Math.PI) td -= Math.PI * 2;
          while (td < -Math.PI) td += Math.PI * 2;
          cat.group.rotation.y += td * Math.min(1, dt * 4.5);
        }
      }
    }

    // dancing: Rin and Mochi skip round the rug in a ring, facing each other and bouncing in time
    if (danceOn) {
      const a = ((now - danceT0) / 1000) * 1.5;
      const rx = 0.9, rz = 0.56, mx = 0.75, mz = 0.45;
      const dxn = Math.cos(a) * rx, dzn = Math.sin(a) * rz;
      danai.group.position.x = mx + dxn; danai.group.position.z = mz + dzn;
      danai.group.position.y = Math.abs(Math.sin(a * 2)) * 0.09;
      danai.group.rotation.y = Math.atan2(-dxn, -dzn);
      danaiWalkPhase += dt * 8.5;
      const cxp = mx - dxn, czp = mz - dzn;
      cat.group.position.x = cxp; cat.group.position.z = czp;
      cat.group.position.y = Math.abs(Math.sin(a * 2 + 0.85)) * 0.08;
      cat.group.rotation.y = Math.atan2(dxn, dzn);
      catTarget.set(cxp, 0, czp);
      catPose = 'happy'; poseUntil = 0;
      walkPhase += dt * 12;
      moving = false;
    } else if (catPose === 'happy' && poseUntil === 0 && cat.group.visible && !catCarried && !treatAnim) {
      // the dance just ended: Mochi settles back down (his other 'happy' poses always carry a timer)
      catPose = 'idle';
    }

    // expire timed poses, then fall back to walk / idle
    if (poseUntil && now > poseUntil && catPose !== 'sleep') { catPose = 'idle'; poseUntil = 0; }
    if (catPose === 'walk' && !moving) catPose = 'idle';
    if (catPose === 'idle' && moving) catPose = 'walk';

    // ---- Mochi's own life: wander, groom, stare, pounce at nothing, and use his litter tray on his own ----
    const danaiBusyWithCat = danaiAct && danaiAct.explicit;
    // he was called over: once he reaches Rin's feet he looks up and purrs
    if (catCall && !moving && !doorWalk && !catDoor && now < catCall.until) {
      catCall = null; catBiz = null;
      catLookAt(danai.group.position.x, danai.group.position.z);
      setCatPose('happy', 3000);
      catIdleNext = now + 4500 + Math.random() * 3000;
    } else if (catCall && now >= catCall.until) {
      catCall = null;
    }
    // his own trip to the cat toilet: when the tray is getting smelly he pads over, digs,
    // buries a fresh clump, then potters off again
    if (catBiz && catBiz.kind === 'toilet') {
      if (currentRoom !== 'bathroom' || !cat.group.visible || doorWalk) {
        catBiz = null;
      } else if (catBiz.stage === 'go') {
        if (!moving) {
          catBiz.stage = 'dig'; catBiz.t0 = now;
          catLookAt(TOILET_POS.x, TOILET_POS.z);
          setCatPose('dig', 5600);                       // rake, squat, then bury it with both paws
        }
      } else if (catBiz.stage === 'dig') {
        if (!catBiz.done && now - catBiz.t0 > 1500) {
          catBiz.done = true;
          poopInTray();
          if (typeof api.onLitter === 'function') { try { api.onLitter(7); } catch (e) { /* ignore */ } }
        }
        if (now - catBiz.t0 > 4600) {
          catBiz = null; catLastLitter = now;
          moveCat(TOILET_STAND.x - 1.5, TOILET_STAND.z - 0.55, 'walk');
          catIdleNext = now + 5000 + Math.random() * 4000;
        }
      }
    } else if (!handBusy && !chaseActive && !catCarried && roomData && !danaiBusyWithCat && !treatAnim && !doorWalk && !catCall && !catDoor && cat.group.visible && !danceOn && !catOnDesk && now > catIdleNext) {
      const catDown = cat.group.position.y < 0.06;
      const litterNow = lastState && lastState.needs ? (lastState.needs.litter ?? 86) : 86;
      const trayDirty = currentRoom === 'bathroom' && litterNow < 66;
      const r = Math.random();
      if (catPose === 'idle' && !moving && trayDirty && now > catLastLitter + 9000 && (r < 0.6 || litterNow < 42)) {
        // off to the litter tray on his own business
        catBiz = { kind: 'toilet', stage: 'go', t0: now };
        catTarget.set(TOILET_STAND.x, 0, TOILET_STAND.z);
        setCatPose('walk');
        catIdleNext = now + 15000;
      } else if (catPose === 'idle' && !moving && catDown && r < 0.4) {
        // wander to another clear spot on the floor
        const spot = catFreeSpot();
        moveCat(spot[0], spot[1], 'walk');
        catIdleNext = now + 6200 + Math.random() * 4800;
      } else if (catPose === 'idle' && !moving && r < 0.6) {
        setCatPose('groom', 2600); catIdleNext = now + 5200;
      } else if (catPose === 'idle' && !moving && r < 0.8) {
        setCatPose('pounce', 1300); catIdleNext = now + 4300;
      } else if (catPose === 'idle' && !moving && r < 0.92) {
        setCatPose('look', 2400); catIdleNext = now + 4800;
      } else {
        catIdleNext = now + 2400;
      }
    }
    // clumps pop into view with a tiny scale bounce when Mochi (or a scoop) has just added one
    if (roomData && roomData.dynamics && roomData.dynamics.litter) {
      for (const c of roomData.dynamics.litter.clumps) {
        if (c.visible && c.userData.pop) {
          const k = Math.min(1, (now - c.userData.pop) / 380);
          c.scale.setScalar(0.2 + 0.8 * k + Math.sin(k * Math.PI) * 0.25);
          if (k >= 1) { c.scale.setScalar(1); c.userData.pop = 0; }
        }
      }
    }

    // treat arc
    if (treatAnim) {
      if (treatAnim.eaten) {
        treat.visible = false;
      } else {
        const k = Math.min(1, (now - treatAnim.start) / treatAnim.dur);
        treat.position.lerpVectors(treatAnim.from, treatAnim.to, k);
        if (k < 1) treat.position.y += Math.sin(k * Math.PI) * 1.15;
        treat.rotation.x = (now - treatAnim.start) * 0.012;
        treat.rotation.z = Math.sin(now * 0.02) * 0.4;
      }
    }

    // pose handling: every pose has its own little routine so Mochi feels alive
    const p = catPose;
    const t = now / 1000;
    const poseT = (now - poseSince) / 1000;                  // seconds since this pose began
    const breathe = Math.sin(t * 1.9) * 0.014;
    const isSleep = p === 'sleep';
    const isEat = p === 'eat';
    const isDrink = p === 'drink';
    const isPounce = p === 'pounce';
    const isGroom = p === 'groom';
    const isDig = p === 'dig';
    const isHappy = p === 'happy';
    const isMeow = p === 'meow';
    const isStretch = p === 'stretch';
    const isRun = moving && (followDanai || catCall);

    // ---- mood: whichever need is most urgent colours his face, ears, tail and thought bubble ----
    const mood = catMoodFromNeeds(lastState && lastState.needs);
    const mId = mood.mood;
    const mLvl = clampNum(mood.level, 0, 1);                        // 0 at the comfort line … 1 at zero
    const sad = mId === 'hungry' || mId === 'thirsty' || mId === 'scruffy' || mId === 'sleepy';
    const perky = mId === 'content' || mId === 'bored';

    // eating: quick munching bursts, then a pause to lift his head and lick his lips
    const eatK = isEat ? (now % 3000) / 3000 : 0;
    const eatLift = isEat && eatK > 0.78 ? Math.sin(((eatK - 0.78) / 0.22) * Math.PI) : 0;
    // drinking: steady little laps, the tongue flicks out and back
    const lap = isDrink ? Math.max(0, Math.sin(t * 12)) : 0;
    // digging in the litter tray: alternating front paws rake back; every few seconds both paws bury the spot
    const digA = Math.sin(t * 11), digB = Math.sin(t * 11 + Math.PI);
    const bury = isDig ? Math.max(0, Math.sin(t * 3.2)) : 0;

    // body
    cat.bodyWrap.position.y = isSleep ? -0.16 + Math.sin(t * 1.15) * 0.012
      : breathe
      + (isPounce ? Math.abs(Math.sin(t * 22)) * 0.14 : 0)
      + (isGroom ? -0.03 + Math.sin(t * 8) * 0.015 : 0)
      + (isEat ? -0.05 + Math.abs(Math.sin(t * 12)) * 0.012 * (1 - eatLift) : 0)
      + (isDrink ? -0.06 : 0)
      + (isDig ? -0.08 - bury * 0.04 : 0)
      + (isStretch ? 0.03 : 0);
    cat.bodyWrap.rotation.x = isSleep ? 0 : isEat ? 0.2 - eatLift * 0.1 : isDrink ? 0.2 : isPounce ? -0.14 : isDig ? 0.16 : isStretch ? 0.3 : isGroom ? 0.06 : 0;
    cat.bodyWrap.scale.y = isSleep ? 0.72 + Math.sin(t * 1.15) * 0.022 : isStretch ? 0.96 : 1;
    cat.bodyWrap.scale.z = isStretch ? 1.08 : 1;
    cat.bodyWrap.rotation.z = (isSleep ? 0.1 : 0) + (isDig ? Math.sin(t * 5.5) * 0.035 : 0) + (isHappy ? Math.sin(t * 9) * 0.012 : 0);

    // head
    const headBase = { idle: 0, happy: -0.1, look: -0.16, eat: 0.5 - eatLift * 0.45, drink: 0.46, sleep: 0.24, pounce: -0.24, groom: 0.5, dig: 0.34 - bury * 0.14, walk: 0, meow: -0.3, stretch: 0.26 }[p] ?? 0;
    const headY = isSleep ? -0.4 : isEat ? -0.12 * (1 - eatLift) : isDrink ? -0.18 : isDig ? -0.2 - bury * 0.08 : isGroom ? -0.06 : 0;
    cat.head.rotation.x += ((headBase
      + (p === 'walk' ? Math.sin(t * 6) * 0.02 : 0)
      + (isGroom ? Math.sin(t * 8) * 0.07 : 0)
      + (isDrink ? Math.sin(t * 12) * 0.035 : 0)
      + (isEat ? Math.sin(t * 12) * 0.03 * (1 - eatLift) : 0)
      + (isRun ? Math.sin(t * 13) * 0.04 : 0)) - cat.head.rotation.x) * 0.14;
    // head yaw: dips towards the lifted paw while grooming, sways when happy, watches the paws while digging
    const headYawWant = isGroom ? 0.42 * Math.sin(t * 4)
      : isHappy ? Math.sin(t * 1.6) * 0.16
      : isDig ? Math.sin(t * 5.5 + 0.6) * 0.14
      : isMeow ? Math.sin(t * 7) * 0.05
      : (p === 'idle' || p === 'look') ? Math.sin(t * 0.6) * 0.3 : 0;
    cat.head.rotation.y += (headYawWant - cat.head.rotation.y) * 0.09;
    cat.head.position.y += ((1.02 + headY + (p === 'walk' ? Math.abs(Math.sin(walkPhase)) * 0.02 : 0)) - cat.head.position.y) * 0.1;
    cat.head.rotation.z = (isSleep ? 0.18 : isHappy ? 0.1 + Math.sin(t * 4) * 0.05 : isMeow ? -0.12 : 0) + (sad ? Math.sin(t * 0.9) * 0.09 * (0.5 + mLvl) : 0) + Math.sin(t * 0.7) * 0.02;

    // mouth: chewing, lapping water, licking a paw, burying, and a little hello chirp when he perks up
    let jawWant = 0, tongueOut = false, tongueZ = 0.17;
    if (isEat) jawWant = (0.12 + Math.abs(Math.sin(t * 12)) * 0.28) * (1 - eatLift);
    else if (isDrink) { jawWant = 0.1 + lap * 0.16; tongueOut = true; tongueZ = 0.17 + lap * 0.11; }
    else if (isMeow) { const k = (now % 900) / 900; jawWant = 0.08 + Math.max(0, Math.sin(k * Math.PI * 2)) * 0.34; }
    else if (isGroom && Math.sin(t * 8) > 0.55) { tongueOut = true; jawWant = 0.1; tongueZ = 0.2; }
    else if (isHappy && poseT < 0.55) jawWant = Math.sin((poseT / 0.55) * Math.PI) * 0.26;
    else if (isDig && bury > 0.6) jawWant = 0.12;
    cat.jaw.rotation.x += (jawWant - cat.jaw.rotation.x) * 0.35;
    cat.tongue.visible = tongueOut;
    if (tongueOut) cat.tongue.position.z = tongueZ;

    // floating thought bubble: heart while petted, Zz while asleep, otherwise the top need (if any)
    const bubbleId = isHappy ? 'love' : isSleep ? 'sleepy' : (mId !== 'content' ? mId : null);
    if (cat.thought) {
      const th = cat.thought;
      if (bubbleId && cat.thoughtMaps && cat.thoughtMaps[bubbleId]) {
        if (th.userData.id !== bubbleId) {
          th.userData.id = bubbleId; th.userData.t = 0;
          cat.thoughtSprite.material.map = cat.thoughtMaps[bubbleId];
          cat.thoughtSprite.material.needsUpdate = true;
        }
        th.visible = true;
        th.userData.t = Math.min(1, (th.userData.t || 0) + dt / 0.3);
        th.scale.setScalar(0.55 + 0.45 * (1 - Math.pow(1 - th.userData.t, 3)));
        th.position.y = 1.62 + Math.sin(t * 2.1) * 0.035;
      } else {
        th.visible = false; th.userData.id = null; th.userData.t = 0;
      }
    }

    // eyes blink; contented squint while purring, half-closed while grooming; big watery eyes when hungry or scruffy
    blinkTimer -= dt;
    const blinking = blinkTimer < 0.12;
    if (blinkTimer < 0) blinkTimer = (mId === 'sleepy' ? 3.6 : 2.6) + Math.random() * 3.4;
    const happySquint = isHappy ? 0.42 + 0.3 * Math.sin(poseT * 2.4) : 1;
    const moodEye = mId === 'hungry' || mId === 'scruffy' ? 1.04 + mLvl * 0.16 : mId === 'sleepy' ? 0.66 : mId === 'thirsty' ? 1.02 : 1;
    const eyeScale = (isSleep ? 0.12 : isGroom ? 0.55 : blinking ? 0.16 : Math.max(0.3, happySquint)) * (isSleep || isGroom || blinking ? 1 : moodEye);
    cat.eyes.forEach((e) => { e.scale.y += (eyeScale - e.scale.y) * 0.35; });

    // eyebrows: worried lift at the inner ends for a need, relaxed and high when content
    if (cat.brows) cat.brows.forEach((b, i) => {
      const s = i === 0 ? -1 : 1;
      const worry = sad ? 0.28 + mLvl * 0.24 : mId === 'bored' ? -0.08 : 0.06 + Math.sin(t * 2 + i) * 0.02;
      b.rotation.z += (-s * worry - b.rotation.z) * 0.14;
      b.position.y += ((0.185 + (sad ? 0.014 : perky ? 0.02 : 0)) - b.position.y) * 0.14;
    });
    // mouth corners: default little smile, lifted for happy, drooped into a frown for hunger/thirst/sleepiness
    if (cat.mouthL && cat.mouthR) {
      const curve = isHappy ? 0.74 : isEat || isDrink ? 0.45 : isMeow ? 0.2 : sad ? 0.42 - mLvl * 0.7 : 0.5;
      cat.mouthL.rotation.z += (-curve - cat.mouthL.rotation.z) * 0.14;
      cat.mouthR.rotation.z += (curve - cat.mouthR.rotation.z) * 0.14;
    }

    // legs
    cat.legs.forEach((leg, i) => {
      if (isSleep) { leg.rotation.x += ((-0.2) - leg.rotation.x) * 0.1; return; }
      const front = i < 2;
      let want;
      if (isDig) {
        if (bury > 0.02 && front) want = -0.35 - bury * 0.75;                               // both front paws sweep sand back
        else if (front) want = -0.25 - Math.max(0, i === 0 ? digA : digB) * 0.8;            // alternate rake, left then right
        else want = 0.08;
      } else if (isGroom && i === 1) want = -1.15 + Math.sin(t * 8) * 0.22;                // right front paw lifted to his mouth
      else if (isDrink && front) want = -0.12;
      else if (isEat && front) want = -0.1;
      else if (isPounce) want = front ? -0.5 + Math.abs(Math.sin(t * 22)) * 0.3 : 0.35;
      else if (isStretch) want = front ? -1.05 : 0.32;                                     // a big play-bow stretch
      else if (isMeow) want = 0.06;
      else want = moving ? Math.sin(walkPhase + i * Math.PI / 2) * (isRun ? 0.56 : 0.42) : 0;
      leg.rotation.x += (want - leg.rotation.x) * 0.24;
    });

    // tail root: lifted and perky when content, drooping low when hungry, thirsty or sleepy
    if (cat.tail) {
      const tailLift = isSleep ? -0.46 : isHappy ? 0.22 : mId === 'sleepy' ? -0.34 : mId === 'hungry' || mId === 'thirsty' ? -0.2 - mLvl * 0.26 : mId === 'scruffy' ? -0.18 : mId === 'bored' ? -0.08 : 0.14;
      const tailWant = Math.max(0.06, 0.62 + tailLift + Math.sin(t * 1.3) * 0.04);
      cat.tail.rotation.x += (tailWant - cat.tail.rotation.x) * 0.08;
    }
    // tail: lazy sway when idle, upright happy lash, quick swish when pouncing or running
    cat.tailSegs.forEach((seg, i) => {
      const base = isSleep ? 0.05 : isHappy ? 0.2 : isPounce ? 0.24 : isDig ? 0.12 : isRun ? 0.14 : 0.08;
      const speed = isSleep ? 0.8 : isHappy ? 3.2 : isPounce ? 5.5 : isDig ? 2.6 : moving ? 3.4 : 1.8;
      seg.rotation.y = Math.sin(t * speed + i * 0.55) * base * (i === 0 ? 0.6 : 1);
      seg.rotation.x = (isSleep ? -0.1 : isHappy ? -0.14 : -0.02) + Math.sin(t * 1.3 + i * 0.4) * 0.04 - (isPounce ? 0.06 : 0);
    });

    // ears: flatten a touch when digging hard or fast asleep, swivel towards the view, flick now and then
    const flickT = (now % 4300) / 4300;
    const flick = flickT > 0.94 ? Math.sin(((flickT - 0.94) / 0.06) * Math.PI) : 0;
    cat.ears.forEach((ear, i) => {
      const s = i === 0 ? -1 : 1;
      const moodDroop = mId === 'sleepy' ? 0.3 : mId === 'hungry' || mId === 'thirsty' ? 0.16 + mLvl * 0.16 : mId === 'scruffy' ? 0.2 : mId === 'bored' ? 0.14 : 0;
      const flatten = (isDig ? 0.28 : isSleep ? 0.2 : isPounce ? 0.16 : isGroom ? 0.06 : 0) + moodDroop;
      const wantZ = -s * flatten + flick * (i === 0 ? 0.24 : -0.1) + Math.sin(t * 0.8 + i * 2.1) * 0.03;
      const wantY = (p === 'look' ? Math.sin(t * 0.9) * 0.2 : 0) + flick * (i === 0 ? 0.22 : 0.06);
      const wantX = (moodDroop > 0.1 && !isDig && !isPounce) ? 0.16 + moodDroop * 0.4 : 0;
      ear.rotation.z += (wantZ - ear.rotation.z) * 0.14;
      ear.rotation.y += (wantY - ear.rotation.y) * 0.2;
      ear.rotation.x += (wantX - ear.rotation.x) * 0.1;
    });
    if (cat.bell) cat.bell.rotation.z = Math.sin(t * 3) * 0.16;

    // ---- Rin and the pink door: she walks up to it, reaches for the knob, it swings open and she steps through ----
    let dDoor = 0;            // 0..1 how far she is reaching for the door handle
    if (doorWalk) {
      const P = danai.group.position;
      if (doorWalk.stage === 'enter') {
        // arriving in a new room: step in from the doorway and walk to her usual spot
        const ex = doorWalk.target[0] - P.x, ez = doorWalk.target[1] - P.z;
        const ed = Math.hypot(ex, ez);
        if (ed > 0.08) {
          const stepLen = Math.min(ed, 1.95 * dt);          // steady pace in from the door, never a zip
          P.x += (ex / ed) * stepLen; P.z += (ez / ed) * stepLen;
          danaiFace(Math.atan2(ex, ez), dt, 0.18);
          danaiWalkPhase += dt * 9.8;
        } else {
          doorWalk = null;
          danaiNextIdle = now + 1400 + Math.random() * 1400;
        }
      } else if (doorWalk.stage === 'walk') {
        const wx = DOOR_AT.x - P.x, wz = DOOR_AT.z - P.z;
        const wd = Math.hypot(wx, wz);
        if (wd > 0.08) {
          const stepLen = Math.min(wd, 2.15 * dt);
          P.x += (wx / wd) * stepLen; P.z += (wz / wd) * stepLen;
          danaiFace(Math.atan2(wx, wz), dt, 0.2);
          danaiWalkPhase += dt * 10.5;
        } else {
          doorWalk.stage = 'open'; doorWalk.t0 = now;
          if (doorRig) doorRig.target = 1;
        }
      } else if (doorWalk.stage === 'open') {
        danaiFace(-Math.PI / 2, dt, 0.3);
        dDoor = Math.min(1, (now - doorWalk.t0) / 140);
        if (now - doorWalk.t0 > 430) { doorWalk.stage = 'through'; P.y = 0; }
      } else if (doorWalk.stage === 'through') {
        dDoor = 1;
        const goal = DOOR_SPOT.x - 0.24;
        P.x -= Math.sign(P.x - goal) * Math.min(Math.abs(P.x - goal), 3.7 * dt);
        danaiFace(-Math.PI / 2, dt, 0.4);
        danaiWalkPhase += dt * 11.5;
        if (Math.abs(P.x - goal) < 0.03) {
          danai.group.visible = false;
          doorWalk.stage = 'gone';
          if (!doorWalk.fired) { doorWalk.fired = true; const cb = doorWalk.onGone; if (cb) cb(); }
        }
      } else {
        dDoor = 1;           // 'gone': waiting for the app to swap the room
      }
    }

    // ---- dancing to the gramophone: while the record spins in the living room, Rin and Mochi twirl round
    //      the rug together. It stops for music off, a room change, Mochi being picked up / chased / fed / sent
    //      to bed, or Rin being called away — and picks up again by itself when they are free. ----
    const catCanDance = cat.group.visible && !catCarried && !chaseActive && !treatAnim && !catDoor && catPose !== 'sleep'
      && !followDanai && !catCall;
    const wantDance = vinylSpin > 0 && currentRoom === 'living' && catCanDance && !handBusy && !doorWalk && !danaiAct && !danaiGo && now >= danceHoldUntil;
    if (!wantDance) danceOn = false;
    else if (!danceOn) {
      if (cat.group.position.y > 0.15) {
        // he is still perched up on the sofa or bed from a cuddle or story: hop down to the rug first,
        // then the two of them start dancing
        moveCat(0.1, 0.45, 'walk', 0);
        danceHoldUntil = now + 900;
      } else { danceOn = true; danceT0 = now; }
    }

    // ---- Rin: walk where the player tapped, or to each step of her task, then perform it ----
    if (doorWalk) {
      // handled above; her normal tasks pause while she is at the door
    } else if (danaiGo) {
      const gx = danaiGo.x - danai.group.position.x, gz = danaiGo.z - danai.group.position.z;
      const gd = Math.hypot(gx, gz);
      if (gd > 0.08) {
        // constant walking pace, however far the spot is — she never zips or slides across the room
        const stepLen = Math.min(gd, 2.35 * dt);
        danai.group.position.x += (gx / gd) * stepLen;
        danai.group.position.z += (gz / gd) * stepLen;
        danaiFace(Math.atan2(gx, gz), dt, 0.2);
        danaiWalkPhase += dt * 10.5;
      } else {
        danaiGo = null;
        danaiNextIdle = now + 500 + Math.random() * 900;
      }
    } else if (danaiAct) {
      const st = danaiAct.steps[danaiAct.idx];
      if (st.phase === 'walk') {
        const ddx = danaiTarget.x - danai.group.position.x;
        const ddz = danaiTarget.z - danai.group.position.z;
        const dd = Math.hypot(ddx, ddz);
        if (dd > 0.1) {
          // steady stroll to the spot (a little brisker for things the player asked for)
          const speed = danaiAct.explicit ? 2.25 : 1.6;
          const stepLen = Math.min(dd, speed * dt);
          danai.group.position.x += (ddx / dd) * stepLen;
          danai.group.position.z += (ddz / dd) * stepLen;
          danaiFace(Math.atan2(ddx, ddz), dt, 0.18);
          danaiWalkPhase += dt * (speed > 2 ? 11.2 : 9.6);
        } else {
          st.phase = 'perform';
          st.endsAt = now + st.performMs;
          if (danaiAct.explicit) setDanaiCaption(`Rin is ${st.label}…`, st.performMs + 1800);
        }
      } else {
        if (st.name === 'stroll' && st.spot) {
          // a stroll is a gentle amble in a small loop around her spot rather than standing on one tile
          const ang = t * 0.72 + danaiAct.idx * 1.7;
          const px = st.spot[0] + Math.cos(ang) * 0.44, pz = st.spot[1] + Math.sin(ang) * 0.3;
          const vx = px - danai.group.position.x, vz = pz - danai.group.position.z;
          const vd = Math.hypot(vx, vz);
          danai.group.position.x += vx * Math.min(1, dt * 4.2);
          danai.group.position.z += vz * Math.min(1, dt * 4.2);
          if (vd > 0.008) danaiFace(Math.atan2(vx, vz), dt, 0.2);
          danaiWalkPhase += dt * 8.6 * Math.min(1, vd * 9 + 0.3);
        } else if (danaiLook) danaiFace(Math.atan2(danaiLook[0] - danai.group.position.x, danaiLook[1] - danai.group.position.z), dt, 0.14);
        if (now >= st.endsAt) {
          danaiAct.idx++;
          if (danaiAct.idx >= danaiAct.steps.length) {
            const wasExplicit = danaiAct.explicit;
            danaiAct = null;
            danaiNextIdle = now + (wasExplicit ? 1500 + Math.random() * 1500 : 450 + Math.random() * 1200);
          } else {
            beginStep(now, false);
          }
        }
      }
    } else if (!handBusy && !chaseActive && !catCarried && !treatAnim && roomData && !wantDance && currentRoom !== 'music') {
      // (the Secret Room is band-only: Rin never wanders off or starts chores in there)
      // When nothing is asked of her and the flat is quiet, Rin sometimes sets off to another room by herself.
      if (now > danaiRoamAt && now - danaiLastExplicitAt > 7000 && !(vinylSpin > 0 && currentRoom === 'living')) {
        startAutoRoam(now);
      } else if (now > danaiNextIdle) {
        startIdleTask(now);
      }
    }
    const dStep = danaiAct ? danaiAct.steps[danaiAct.idx] : null;
    const dAct = dStep && dStep.phase === 'perform' ? dStep.name : '';
    const dCarry = dStep ? dStep.carry : null;
    const dWalk = !!(dStep && dStep.phase === 'walk');
    // ---- shower mode: everyday outfit off, modest shower set + frothy censor cloud on; in the last
    // 15% of the step the water stops and a fluffy towel takes over. Every exit path resets it too. ----
    const showerNow = dAct === 'shower' && !!dStep && dStep.phase === 'perform' && !doorWalk;
    const showerK = showerNow ? clampNum(1 - (dStep.endsAt - now) / dStep.performMs, 0, 1) : 0;
    setDanaiShowerState(showerNow, showerK > 0.86);
    // sitting steps: Rin sits on the sofa / bed (lifted to the seat height, legs folded)
    const dSit = !!(dStep && dStep.sit && dStep.phase === 'perform');
    const wantLift = dSit ? (dStep.lift || 0) : 0;
    if (!danceOn) danai.group.position.y += (wantLift - danai.group.position.y) * Math.min(1, dt * 7);
    // Rin is petting or brushing Mochi: keep him pinned to the spot, purring, until she is done
    if (dStep && dStep.pet && !doorWalk && cat.group.visible) holdCatForPet(500);

    // ---- Rin's pink gaming corner: the rig glows while she plays, and Mochi sometimes hops up onto the desk ----
    const gDyn = roomData && roomData.dynamics && roomData.dynamics.gaming;
    const gamingNow = dAct === 'game' && currentRoom === 'bedroom' && !!(dStep && dStep.phase === 'perform');
    if (gDyn) {
      gDyn.on += ((gamingNow ? 1 : 0) - gDyn.on) * Math.min(1, dt * 5);
      const gOn = gDyn.on;
      const pulse = 0.82 + 0.18 * Math.sin(t * 3.6);
      if (gDyn.light) gDyn.light.intensity = 0.85 + gOn * 3.4 * pulse;
      if (gDyn.glow) gDyn.glow.opacity = 0.10 + gOn * 0.34 * pulse;
      if (gDyn.screenMat) gDyn.screenMat.emissiveIntensity = 0.5 + gOn * 0.85 * pulse;
      if (gDyn.pcGlow) gDyn.pcGlow.emissiveIntensity = 0.7 + gOn * 1.2 * pulse;
      if (gDyn.ledMat) gDyn.ledMat.emissiveIntensity = 0.5 + gOn * 1.3 * pulse;
      if (gDyn.keysMat) gDyn.keysMat.emissiveIntensity = 0.25 + gOn * 0.9;
      if (gDyn.neonMat) gDyn.neonMat.emissiveIntensity = 0.7 + gOn * 1.1 * pulse;
      if (gDyn.screenTex && gOn > 0.02) gDyn.screenTex.offset.y = (t * 0.02) % 1;
    }
    const catBusy = !cat.group.visible || catCarried || chaseActive || treatAnim || catDoor || doorWalk || followDanai || catCall || catBiz;
    if (gamingNow) {
      if (!catBusy) {
        if (!deskJoinAt && !deskJoinDone) deskJoinAt = now + 1200 + Math.random() * 2800;
        if (deskJoinAt && !catOnDesk && now >= deskJoinAt) {
          deskJoinAt = 0; deskJoinDone = true; catOnDesk = true;
          moveCat(GAMING.cat[0], GAMING.cat[2], 'walk', GAMING.cat[1]);
          catIdleNext = now + 20000;
        }
      } else if (!catOnDesk && !deskJoinDone) {
        deskJoinAt = 0;
      }
      // once he has hopped up and settled, Mochi curls up on the desktop and watches the screen with her
      if (catOnDesk && catPose !== 'sleep' && !moving && now >= catPetLockUntil && Math.abs(cat.group.position.y - GAMING.cat[1]) < 0.05) {
        cat.group.rotation.y = Math.atan2(GAMING.face[0] - GAMING.cat[0], GAMING.face[1] - GAMING.cat[2]);
        setCatPose('sleep');
      }
    } else {
      deskJoinAt = 0; deskJoinDone = false;
      if (catOnDesk) {
        catOnDesk = false;
        // if he was still heading for the desk (or curled up on it), hop back down to the bedroom floor
        if (cat.group.visible && !catCarried && !chaseActive && !treatAnim && !catDoor
          && catTarget.y > 0.3 && Math.abs(catTarget.x - GAMING.cat[0]) < 0.25 && Math.abs(catTarget.z - GAMING.cat[2]) < 0.25) {
          moveCat(-2.3, -0.55, 'walk', 0);
        }
      }
    }

    // walking on foot: a task walk, or her own legs on the way to / through the door (and skipping while dancing)
    const dStride = dWalk || !!danaiGo || danceOn || dAct === 'stroll' || !!(doorWalk && (doorWalk.stage === 'walk' || doorWalk.stage === 'through' || doorWalk.stage === 'enter'));
    // legs swing while walking, fold forward when sitting
    danai.legs.forEach((leg, i) => {
      const swing = dSit ? -1.42 + i * 0.08 : dStride ? Math.sin(danaiWalkPhase + i * Math.PI) * 0.5 : 0;
      leg.rotation.x += (swing - leg.rotation.x) * 0.22;
    });
    // body lean + breathing (plus a light bob while sweeping)
    const sweepBob = (dAct === 'sweep' || dAct === 'mop') ? Math.abs(Math.sin(t * 2.9 * 2 + 0.5)) * 0.014 : 0;
    const sitDrop = dSit ? -0.4 : 0;
    // showering: she bobs and sways a little under the warm water; on the loo she sways gently with a small bounce
    const showerBounce = dAct === 'shower' ? Math.abs(Math.sin(t * 2.3)) * 0.022 : 0;
    const popShift = dAct === 'pop' ? Math.sin(t * 1.15) * 0.014 : 0;
    danai.bodyWrap.position.y = sitDrop + (dStride ? Math.abs(Math.sin(danaiWalkPhase)) * 0.03 : 0) + sweepBob + showerBounce + Math.sin(t * 1.4) * 0.012;
    const lean = dStride ? (doorWalk ? 0.1 : 0.06)
      : dAct === 'shower' ? (showerK > 0.74 && showerK < 0.86 ? -0.11 : showerK > 0.24 && showerK < 0.74 ? 0.085 : 0.04) + Math.sin(t * 2.3) * 0.03
      : dAct === 'pop' ? 0.08 + Math.sin(t * 1.15) * 0.035
      : dAct === 'game' ? 0.1
      : dAct === 'cook' ? 0.09 + Math.sin(t * 2.2) * 0.02
      : dAct === 'phone' ? (dSit ? 0.04 : 0.1)
      : ['tidy', 'fluff', 'serve', 'tuck'].includes(dAct) ? 0.2
      : dAct === 'sweep' ? 0.16 + Math.sin(t * 2.9) * 0.04
      : dAct === 'grab' ? 0.16
      : dAct === 'fill' ? 0.1
      : dAct === 'water' ? 0.16
      : dAct === 'wash' ? 0.22
      : dAct === 'scrub' ? 0.18
      : dAct === 'mop' ? 0.24
      : dAct === 'scoop' ? 0.2
      : (dAct === 'pet' || dAct === 'brush') ? 0.12
      : dAct === 'stretch' ? -0.12
      : dAct === 'yoga' ? Math.sin(t * 1.1) * 0.07 - 0.02
      : dAct === 'journal' ? 0.16 + Math.sin(t * 2.3) * 0.03
      : dAct === 'tea' ? 0.06 + Math.max(0, Math.sin(t * 1.25)) * 0.03
      : dAct === 'cuppa' ? 0.06 + Math.max(0, Math.sin(t * 1.1 + 0.6)) * 0.03
      : dAct === 'teeth' ? 0.08
      : dAct === 'skincare' ? 0.03
      : dAct === 'bake' ? 0.08 + Math.sin(t * 5.2) * 0.015
      : (dAct === 'story' || dAct === 'read') ? 0.05 : 0;
    danai.bodyWrap.rotation.x += (lean - danai.bodyWrap.rotation.x) * 0.1;
    // head: looks down at her task, up when waving or cheering
    const headPitch = dStride ? 0.02
      : (dAct === 'story' || dAct === 'read') ? 0.3
      : ['pet', 'brush', 'tidy', 'fluff', 'water', 'tuck', 'grab', 'fill'].includes(dAct) ? 0.26
      : ['dishes', 'hands'].includes(dAct) ? 0.34
      : dAct === 'phone' ? 0.36
      : dAct === 'journal' ? 0.4 + Math.sin(t * 2.3) * 0.04
      : dAct === 'tea' ? 0.1 - Math.max(0, Math.sin(t * 1.25)) * 0.18
      : dAct === 'cuppa' ? 0.08 - Math.max(0, Math.sin(t * 1.1 + 0.6)) * 0.18
      : dAct === 'teeth' ? 0.05 + Math.sin(t * 10) * 0.03
      : dAct === 'skincare' ? 0.02
      : dAct === 'bake' ? 0.22
      : dAct === 'yoga' ? -0.05
      : dAct === 'cook' ? 0.3 + Math.sin(t * 0.6) * 0.03
      : dAct === 'pop' ? 0.08
      : dAct === 'flush' ? 0.2
      : dAct === 'shower' ? (showerK < 0.24 ? 0.08 : showerK < 0.56 ? 0.15 + Math.sin(t * 5.2) * 0.05
        : showerK < 0.74 ? 0.04 : showerK < 0.86 ? -0.34 : -0.05)
      : dAct === 'sweep' ? 0.18
      : dAct === 'scoop' ? 0.3
      : ['mop', 'scrub', 'mirror'].includes(dAct) ? 0.24
      : dAct === 'game' ? 0.06
      : (dAct === 'wave' || dAct === 'cheer' || dAct === 'dance') ? -0.16
      : dAct === 'window' ? -0.12 : 0;
    danai.head.rotation.x += (headPitch - danai.head.rotation.x) * 0.1;
    danai.head.rotation.z = Math.sin(t * 0.6) * 0.03 + ((dAct === 'read' || dAct === 'story') ? Math.sin(t * 1.8) * 0.03 : 0)
      + (danceOn ? Math.sin(t * 3) * 0.12 : 0) + (dAct === 'shower' ? Math.sin(t * 1.6) * 0.08 : 0)
      + (dAct === 'phone' ? Math.sin(t * 3.4) * 0.055 : 0) + (dAct === 'cook' ? Math.sin(t * 2.2 + 0.8) * 0.05 : 0);
    // while she has nothing to do she looks around the room and shifts her weight
    const dIdle = !danaiAct && !doorWalk && !danaiGo && !danceOn;
    danai.head.rotation.y += (((dIdle ? Math.sin(t * 0.45) * 0.42 : 0)) - danai.head.rotation.y) * 0.05;
    danai.bodyWrap.rotation.z += (((danceOn ? Math.sin(t * 3) * 0.13
      : dAct === 'shower' ? Math.sin(t * 1.3) * 0.07
      : dAct === 'pop' ? Math.sin(t * 1.15 + 0.6) * 0.045
      : dAct === 'phone' ? Math.sin(t * 0.85 + 0.4) * 0.045
      : dAct === 'sweep' ? Math.sin(t * 2.9) * 0.07
      : dAct === 'yoga' ? Math.sin(t * 1.1) * 0.06
      : dAct === 'bake' ? Math.sin(t * 5.2) * 0.025
      : (dAct === 'tea' || dAct === 'cuppa') ? Math.sin(t * 1.25) * 0.02
      : dAct === 'flush' ? 0.05 + Math.sin(t * 7) * 0.02
      : dIdle ? Math.sin(t * 0.7) * 0.025 : 0)) - danai.bodyWrap.rotation.z) * 0.08;

    // arms: [rotation.x (forward/up = negative), rotation.z (splay), forearm bend]
    let ax0 = -Math.sin(danaiWalkPhase) * 0.35 * (dStride ? 1 : 0) + Math.sin(t * 0.8) * 0.05;
    let az0 = -0.14, af0 = -0.12;
    let ax1 = Math.sin(danaiWalkPhase) * 0.35 * (dStride ? 1 : 0) + Math.sin(t * 0.8 + 1) * 0.05;
    let az1 = 0.14, af1 = -0.12;
    if (dAct === 'game') {
      // perched in her pink gaming chair, tapping the keyboard and nudging the mouse, with the odd happy fist-pump
      const pump = Math.max(0, Math.sin(t * 1.7 + 0.4)) ** 6;
      ax0 = -1.02 + Math.sin(t * 9.5) * 0.07; az0 = 0.16; af0 = -0.62 + Math.sin(t * 13) * 0.09;
      ax1 = -1.02 + Math.sin(t * 9.5 + 2.1) * 0.07 - pump * 0.5; az1 = -0.16 - pump * 0.25; af1 = -0.62 + Math.sin(t * 13 + 1.4) * 0.09 - pump * 0.2;
    }
    else if (dAct === 'serve') { ax0 = -1.0; az0 = 0.18; af0 = -0.7; ax1 = -1.0; az1 = -0.18; af1 = -0.7; }
    else if (dAct === 'water') { ax1 = -0.95 + Math.sin(t * 5) * 0.08; az1 = 0.12; af1 = -0.5; ax0 = -0.25; af0 = -0.4; }
    else if (dAct === 'pet' || dAct === 'brush') { ax1 = -1.05 + Math.sin(t * 6.5) * 0.3; az1 = 0.06; af1 = -0.35 + Math.sin(t * 6.5) * 0.15; ax0 = -0.2; af0 = -0.5; }
    else if (dAct === 'cuddle') {
      // sitting on the sofa with one arm around Mochi, gently stroking him
      ax0 = -0.82 + Math.sin(t * 2.2) * 0.08; az0 = -0.62 + Math.sin(t * 3) * 0.05; af0 = -0.62 + Math.sin(t * 5.5) * 0.12;
      ax1 = -0.55; az1 = 0.16; af1 = -0.7 + Math.sin(t * 2.2 + 1) * 0.05;
    }
    else if (dAct === 'treat') { ax1 = -1.15 + Math.sin(t * 9) * 0.08; af1 = -0.45; ax0 = -0.2; af0 = -0.5; }
    else if (dAct === 'cheer') { ax0 = -2.55 + Math.sin(t * 10) * 0.18; az0 = -0.35; af0 = -0.2; ax1 = -2.55 + Math.sin(t * 10 + 1) * 0.18; az1 = 0.35; af1 = -0.2; }
    else if (dAct === 'wave') { ax1 = -2.45; az1 = 0.35 + Math.sin(t * 11) * 0.3; af1 = -0.25; }
    else if (dAct === 'story') { ax0 = -1.15; az0 = 0.22; af0 = -1.25; ax1 = -1.15; az1 = -0.22; af1 = -1.25; }
    else if (dAct === 'read') {
      // cosied up with a book: one hand steadies the spine while the other turns a page now and then
      const turn = Math.max(0, Math.sin(t * 1.15));
      ax0 = -1.15; az0 = 0.22; af0 = -1.25;
      ax1 = -1.15 + turn * 0.14; az1 = -0.22 - turn * 0.1; af1 = -1.25 + turn * 0.26;
    }
    else if (dAct === 'tea') {
      // cupping her tea in both hands and lifting it for little sips
      const sip = Math.max(0, Math.sin(t * 1.25));
      ax0 = -1.0 - sip * 0.36; az0 = 0.3 - sip * 0.14; af0 = -1.35 - sip * 0.34;
      ax1 = -1.0 - sip * 0.36; az1 = -0.3 + sip * 0.14; af1 = -1.35 - sip * 0.34;
    }
    else if (dAct === 'cuppa') {
      // cradling the fresh cup, blowing on it softly, then a happy sip
      const sip = Math.max(0, Math.sin(t * 1.1 + 0.6));
      const blow = Math.sin(t * 3.2) * 0.02;
      ax0 = -1.0 - sip * 0.36; az0 = 0.3 - sip * 0.14; af0 = -1.35 - sip * 0.34;
      ax1 = -1.0 - sip * 0.36 - blow; az1 = -0.3 + sip * 0.14; af1 = -1.35 - sip * 0.34 + blow;
    }
    else if (dAct === 'bake') {
      // holding the tray of warm cookies out in front, giving it a proud little jiggle
      const jig = Math.sin(t * 5.2) * 0.035;
      ax0 = -1.08 + jig; az0 = 0.2; af0 = -0.82;
      ax1 = -1.08 - jig; az1 = -0.2; af1 = -0.82;
    }
    else if (dAct === 'journal') {
      // pen in one hand scribbling little lines while the other holds the page flat
      const write = Math.sin(t * 8.2) * 0.5 + Math.sin(t * 2.3) * 0.5;
      ax0 = -1.18; az0 = 0.3; af0 = -0.95;
      ax1 = -1.32 + write * 0.07; az1 = -0.26; af1 = -1.0 + Math.sin(t * 9.4) * 0.14;
      danai.head.rotation.z += Math.sin(t * 0.9) * 0.05;
    }
    else if (dAct === 'yoga') {
      // a little sun-salutation flow: sweeping her arms up overhead, folding forward, then settling again
      const yk = clampNum(1 - (dStep.endsAt - now) / dStep.performMs, 0, 1);
      const flow = Math.sin(yk * Math.PI * 4);
      const reach = Math.max(0, flow), fold = Math.max(0, -flow);
      ax0 = -1.2 - reach * 1.75 + fold * 0.55; az0 = 0.24 + reach * 0.12; af0 = -0.5 - reach * 0.4 + fold * 0.55;
      ax1 = -1.2 - reach * 1.75 + fold * 0.55; az1 = -0.24 - reach * 0.12; af1 = -0.5 - reach * 0.4 + fold * 0.55;
      danai.head.rotation.x += -0.14 * reach + 0.16 * fold;
    }
    else if (dAct === 'teeth') {
      // right hand scrubbing little circles with the toothbrush, left hand resting on her hip
      const s = Math.sin(t * 10), c = Math.cos(t * 10);
      ax1 = -2.02 + s * 0.1; az1 = -0.32 + c * 0.14; af1 = -1.38 + s * 0.22;
      ax0 = 0.22; az0 = -0.46; af0 = -1.15;
      danai.head.rotation.z += s * 0.05;
    }
    else if (dAct === 'skincare') {
      // one hand holds the cream jar at her chest while the other dabs and pats it onto her cheeks
      const pat = Math.sin(t * 6.4);
      ax0 = -0.98; az0 = 0.3; af0 = -1.35;
      ax1 = -2.05 + pat * 0.12; az1 = -0.4; af1 = -1.45 + pat * 0.12;
      danai.head.rotation.z += Math.sin(t * 1.3) * 0.05;
    }
    else if (dAct === 'tuck') { ax0 = -1.0 + Math.sin(t * 5) * 0.12; az0 = 0.1; af0 = -0.45; ax1 = -1.0 - Math.sin(t * 5) * 0.12; az1 = -0.1; af1 = -0.45; }
    else if (dAct === 'grab') { const k = Math.sin(t * 9) * 0.06; ax1 = -1.25 + k; az1 = -0.05; af1 = -0.3; ax0 = -0.35; az0 = 0.1; af0 = -0.7; }
    else if (dAct === 'fill') { ax1 = -1.0; az1 = 0.06; af1 = -0.55; ax0 = -0.85; az0 = -0.1; af0 = -0.6; }
    else if (dAct === 'sweep' || dAct === 'mop') {
      // both hands on the handle: a long push out to the side, a small lift, then gather it back in
      const ph = t * 2.9, s = Math.sin(ph), lift = Math.max(0, Math.sin(ph * 2 + 0.5));
      const push = 0.5 + 0.5 * s;
      ax1 = -0.96 - push * 0.24 + lift * 0.14; az1 = 0.08 - s * 0.44; af1 = -0.5 - push * 0.22;
      ax0 = -0.7 - push * 0.2 + lift * 0.1; az0 = -0.24 - s * 0.32; af0 = -0.72 - push * 0.14;
    }
    else if (dAct === 'cook') {
      // one hand holds the pan handle and gives supper a good stir, the other shakes seasoning in
      const s = Math.sin(t * 5.4), s2 = Math.sin(t * 2.2);
      ax0 = -1.1 + s * 0.12; az0 = 0.08 + s * 0.2; af0 = -0.62 - s * 0.16;
      ax1 = -1.16 + s2 * 0.16; az1 = -0.22 + Math.sin(t * 7) * 0.08; af1 = -0.82 - Math.abs(s2) * 0.22;
    }
    else if (dAct === 'phone') {
      // phone propped in one hand, the other thumb scrolling; now and then a little giggle wiggle
      const scroll = Math.sin(t * 6.5), gig = Math.max(0, Math.sin(t * 0.9)) ** 4;
      ax1 = -1.2 + Math.sin(t * 1.3) * 0.03; az1 = -0.32; af1 = -1.26 + Math.sin(t * 1.1) * 0.03;
      ax0 = -1.0 - gig * 0.06; az0 = 0.36 + gig * 0.06; af0 = -1.22 + scroll * 0.16;
    }
    else if (dAct === 'tidy') { ax1 = -1.0 + Math.sin(t * 5.5) * 0.22; az1 = -0.05; af1 = -0.45 + Math.sin(t * 5.5) * 0.12; ax0 = 0.25; az0 = -0.05; af0 = -1.2; }
    else if (dAct === 'fluff') { ax0 = -0.95 + Math.sin(t * 6) * 0.22; az0 = 0.12; af0 = -0.55; ax1 = -0.95 - Math.sin(t * 6) * 0.22; az1 = -0.12; af1 = -0.55; }
    else if (dAct === 'stretch') { ax0 = -2.95; az0 = -0.3; af0 = -0.1; ax1 = -2.95; az1 = 0.3; af1 = -0.1; }
    else if (dAct === 'window') { ax1 = -1.45; az1 = 0.05; af1 = -0.05; }
    else if (dAct === 'wash') { const s = Math.sin(t * 7); ax0 = -1.05 + s * 0.22; az0 = 0.18; af0 = -0.5 + s * 0.16; ax1 = -1.05 - s * 0.22; az1 = -0.18; af1 = -0.5 - s * 0.16; }
    else if (dAct === 'scrub') { const s = Math.sin(t * 7.5); ax1 = -1.0 + s * 0.22; az1 = -0.05; af1 = -0.4 + s * 0.15; ax0 = -0.95 - s * 0.22; az0 = 0.05; af0 = -0.4 - s * 0.15; }
    else if (dAct === 'mirror') { ax1 = -1.7 + Math.sin(t * 5) * 0.16; az1 = -0.1 + Math.cos(t * 5) * 0.2; af1 = -0.5; ax0 = 0.2; az0 = -0.05; af0 = -1.2; }
    // scooping the litter tray: one hand digs in and lifts the clumps with the scoop, the other steadies the hood
    else if (dAct === 'scoop') { const s = Math.sin(t * 5.2); ax1 = -0.95 + s * 0.32; az1 = 0.1 + s * 0.12; af1 = -0.55 + s * 0.22; ax0 = -0.42; az0 = 0.12; af0 = -0.8; }
    else if (dAct === 'towel') { const s = Math.sin(t * 5); ax0 = -0.95 + s * 0.18; az0 = 0.12; af0 = -0.7; ax1 = -0.95 - s * 0.18; az1 = -0.12; af1 = -0.7; }
    // washing up: one hand holds the plate up, the other scrubs it in circles; hands: rubbing together
    else if (dAct === 'dishes') { const s = Math.sin(t * 8); ax0 = -1.15; az0 = 0.18; af0 = -0.75 + s * 0.2; ax1 = -1.15 + s * 0.16; az1 = -0.18; af1 = -0.8 - s * 0.2; }
    else if (dAct === 'hands') { const s = Math.sin(t * 9); ax0 = -1.05 + s * 0.12; az0 = 0.3; af0 = -0.95 - s * 0.15; ax1 = -1.05 - s * 0.12; az1 = -0.3; af1 = -0.95 + s * 0.15; }
    else if (dAct === 'eat') {
      // savouring a heart chocolate: her right hand lifts it to her lips, then comes down to her chest
      // while she chews happily (the other hand drifts up to cover a delighted giggle)
      const k = dStep ? Math.max(0, Math.min(1, 1 - (dStep.endsAt - now) / dStep.performMs)) : 0;
      const up = Math.min(1, k / 0.42), down = Math.max(0, (k - 0.46) / 0.14);
      const lift = up * (1 - down);
      const chew = k > 0.52 ? Math.abs(Math.sin((k - 0.52) * Math.PI * 10)) : 0;
      ax0 = -0.95 - lift * 1.25 + chew * 0.05; az0 = 0.34 - lift * 0.2; af0 = -0.95 - lift * 0.55 + chew * 0.08;
      ax1 = -0.3 - down * 0.72 + chew * 0.03; az1 = -0.2 - down * 0.1; af1 = -0.45 - down * 0.7;
    }
    // sitting on the bathroom with her hands folded in her lap, then reaching up for the chain
    else if (dAct === 'pop') {
      // hands resting in her lap with a little idle fidget, and one foot tapping now and then
      const s = Math.sin(t * 1.15);
      ax0 = -0.6 + s * 0.08; az0 = 0.3; af0 = -1.3 + s * 0.1;
      ax1 = -0.6 - s * 0.08; az1 = -0.3; af1 = -1.3 - s * 0.1;
    }
    else if (dAct === 'flush') {
      // reaching up for the brass push button and pressing it a couple of times
      const press = Math.max(0, Math.sin(t * 4.6));
      ax1 = -1.5 - press * 0.3; az1 = 0.12; af1 = -0.28 + press * 0.22;
      ax0 = -0.3 + Math.sin(t * 1.8) * 0.06; az0 = -0.25; af0 = -0.55;
    }
    // showering: arms alternate — one up lathering her hair, the other scrubbing shoulder and arm — with a
    // soft sway, while her head tips back and side to side under the spray
    // showering (a Sims-style idle with a little routine): wash her arms, both hands up lathering her
    // hair into a foam of bubbles, a scrub with a happy shoulder shimmy, a long soak leaning back into
    // the warm spray, then the water stops and she hugs her towel around herself
    else if (dAct === 'shower') {
      const s = Math.sin(t * 3.1), s2 = Math.sin(t * 6.2), sh = Math.sin(t * 7.7);
      if (showerK < 0.24) {
        // phase 1: hands sliding up and down her arms
        const p1 = showerK / 0.24;
        ax0 = -0.95 - p1 * 0.45 + s2 * 0.16; az0 = 0.34 + s2 * 0.18; af0 = -1.2 - s2 * 0.3;
        ax1 = -0.95 - (1 - p1) * 0.45 - s2 * 0.16; az1 = -0.34 - s2 * 0.18; af1 = -1.2 + s2 * 0.3;
      } else if (showerK < 0.56) {
        // phase 2: both hands up, working shampoo into a big foam of bubbles
        const lather = Math.sin(t * 5.6), l2 = Math.sin(t * 2.3);
        ax0 = -2.28 + lather * 0.2 + l2 * 0.06; az0 = 0.5 + lather * 0.14; af0 = -1.62 - lather * 0.34;
        ax1 = -2.28 - lather * 0.2 - l2 * 0.06; az1 = -0.5 + lather * 0.14; af1 = -1.62 + lather * 0.34;
      } else if (showerK < 0.74) {
        // phase 3: scrubbing her arms with a shoulder shimmy and a happy wiggle
        ax0 = -1.2 + s * 0.3; az0 = 0.32 - sh * 0.16; af0 = -1.15 - s * 0.28;
        ax1 = -1.2 - s * 0.3; az1 = -0.32 + sh * 0.16; af1 = -1.15 + s * 0.28;
      } else if (showerK < 0.86) {
        // phase 4: head tipped back, arms drifting out to soak up the warm spray
        const soak = Math.sin(t * 2.2);
        ax0 = -0.45 + soak * 0.06; az0 = -0.62 - soak * 0.08; af0 = -0.55 - soak * 0.08;
        ax1 = -0.45 - soak * 0.06; az1 = 0.62 + soak * 0.08; af1 = -0.55 + soak * 0.08;
      } else {
        // phase 5: reaching for her towel and hugging it round herself
        const wrapK = clampNum((showerK - 0.86) / 0.14, 0, 1);
        const hug = Math.sin(wrapK * Math.PI);
        ax0 = -0.85 - hug * 0.25; az0 = 0.12 + hug * 0.62; af0 = -1.25 - hug * 0.35;
        ax1 = -0.85 - hug * 0.25; az1 = -0.12 - hug * 0.62; af1 = -1.25 - hug * 0.35;
      }
    }
    // dancing with Mochi: both arms up and swaying, like a happy twirl round the rug
    if (danceOn) { const dn = Math.sin(t * 5.2); ax0 = -1.75 + dn * 0.5; az0 = -1.0; af0 = -0.55; ax1 = -1.75 - dn * 0.5; az1 = 1.0; af1 = -0.55; }
    // carrying Mochi: both arms curl in front of her, cradling him against her cardigan
    if (catCarried) { const sway = Math.sin(t * 2.4) * 0.03; ax0 = -0.92 + sway; az0 = 0.42; af0 = -0.82; ax1 = -0.92 - sway; az1 = -0.42; af1 = -0.82; }
    // while she walks with a prop in hand her arms hold it steady
    if (dWalk && dCarry === 'dish') { ax0 = -1.1; ax1 = -1.1; az0 = 0.08; az1 = -0.08; af0 = -0.35; af1 = -0.35; }
    else if (dWalk && dCarry === 'can') { ax1 = -0.3; az1 = 0.16; af1 = -0.25; }
    else if (dWalk && dCarry === 'broom') { ax1 = -0.5; az1 = 0.12; af1 = -0.4; ax0 = -0.35; az0 = -0.2; af0 = -0.5; }
    else if (dWalk && (dCarry === 'cup' || dCarry === 'tray' || dCarry === 'journal' || dCarry === 'brush' || dCarry === 'cream')) {
      ax0 = -0.95; az0 = 0.26; af0 = -0.95; ax1 = -0.95; az1 = -0.26; af1 = -0.95;
    }
    // selfie: right arm lifts her phone up beside her face
    if (hand.selfie > 0.01) {
      const k = hand.selfie;
      ax1 += (-1.68 - ax1) * k; az1 += (-0.3 - az1) * k; af1 += (-1.3 - af1) * k;
    }
    // reaching for the brass knob and pushing the pink door open (right arm leads)
    if (dDoor > 0.01) {
      const k = dDoor;
      ax1 += (-1.38 - ax1) * k; az1 += (0.1 - az1) * k; af1 += (-0.32 - af1) * k;
      ax0 += (-0.28 - ax0) * k * 0.6;
    }
    const ease = 0.16;
    // while the Secret Room band plays, bandFrame's arm IK owns Rin's arms (her fretting and strumming
    // hands stay on the guitar) — easing them toward the idle pose here would drag them back off it
    if (!bandOn) [[0, ax0, az0, af0], [1, ax1, az1, af1]].forEach(([i, ax, az, af]) => {
      const a = danai.arms[i];
      a.arm.rotation.x += (ax - a.arm.rotation.x) * ease;
      a.arm.rotation.z += (az - a.arm.rotation.z) * ease;
      a.fore.rotation.x += (af - a.fore.rotation.x) * ease;
    });
    // hand props (visible only while the current step carries them)
    danai.props.book.visible = dCarry === 'book' && !danceOn;
    danai.props.can.visible = dCarry === 'can';
    danai.props.pouch.visible = dCarry === 'pouch';
    danai.props.rag.visible = dCarry === 'rag';
    danai.props.dish.visible = dCarry === 'dish';
    danai.props.broom.visible = dCarry === 'broom';
    danai.props.phone.visible = dAct === 'phone' || hand.selfie > 0.04;
    danai.props.choc.visible = dAct === 'eat';
    danai.props.pan.visible = dCarry === 'pan';
    danai.props.dust.visible = dAct === 'sweep' || dAct === 'mop';
    // hand props for the homely activities (cup for tea/cuppa, tray for baking, diary, toothbrush, face cream)
    if (danai.props.cup) danai.props.cup.visible = dCarry === 'cup';
    if (danai.props.tray) danai.props.tray.visible = dCarry === 'tray';
    if (danai.props.journal) danai.props.journal.visible = dCarry === 'journal';
    if (danai.props.brush) danai.props.brush.visible = dCarry === 'brush';
    if (danai.props.cream) danai.props.cream.visible = dCarry === 'cream';
    // ---- shower extras: the frothy censor cloud puffs gently over her swim set, hair bubbles foam up
    // during the lather phase and pop once the towel comes out ----
    if (danaiShowerOn && danai.censorPuffs) {
      const puffs = danai.censorPuffs;
      const nP = puffs.length;
      for (let i = 0; i < nP; i++) {
        const p = puffs[i], b = p.userData.base;
        if (!b) continue;
        const ph = t * 2.6 + i * 1.9;
        p.position.set(
          b[0] + Math.sin(ph * 0.7) * 0.016,
          b[1] + Math.sin(ph) * 0.016,
          b[2] + Math.cos(ph * 0.8) * 0.012
        );
        const sc = 1 + Math.sin(ph * 1.3) * 0.07;
        p.scale.set(sc, sc * (1 + Math.sin(ph * 0.9) * 0.05), sc);
      }
    }
    if (danai.showerBubbles) {
      const showBub = danaiShowerOn && !danaiShowerTowel && showerK > 0.24 && showerK < 0.72;
      danai.showerBubbles.visible = showBub;
      if (showBub) {
        const kids = danai.showerBubbles.children;
        for (let i = 0; i < kids.length; i++) {
          const bb = kids[i], b = bb.userData.base;
          if (!b) continue;
          const ph = t * 3.4 + i * 1.3;
          bb.position.set(b[0] + Math.sin(ph * 0.6) * 0.028, b[1] + Math.sin(ph) * 0.022 + Math.sin(t * 1.1 + i) * 0.006, b[2]);
          bb.scale.setScalar(0.8 + Math.sin(ph * 1.2) * 0.2);
        }
      }
    }
    // sweeping: the broom head pushes out along the floor with her hands and lifts a little on the way back
    if (dCarry === 'broom' && (dAct === 'sweep' || dAct === 'mop')) {
      const ph = t * 2.9, s = Math.sin(ph), lift = Math.max(0, Math.sin(ph * 2 + 0.5));
      danai.props.broom.rotation.x = 0.32 - lift * 0.1;
      danai.props.broom.rotation.z = s * 0.2;
      danai.props.broom.position.set(0.3 + s * 0.22, lift * 0.05, 0.34);
    } else if (dCarry === 'broom') {
      danai.props.broom.rotation.x = 0.3; danai.props.broom.rotation.z = 0; danai.props.broom.position.set(0.34, 0, 0.34);
    }
    // dust puffs drifting up where the broom just swept
    if (danai.props.dust.visible) {
      const ph = t * 2.9;
      danai.props.dust.children.forEach((m, i) => {
        const k = ((ph / (Math.PI * 2)) + i / 4 + 1) % 1;
        const side = Math.sin(ph * 0.5 + i * 1.9);
        m.position.set(0.3 + side * (0.2 + k * 0.34), 0.035 + k * 0.2, 0.44 + k * 0.22);
        m.scale.setScalar(0.45 + 1.0 * Math.sin(k * Math.PI));
        m.material.opacity = 0.32 * Math.sin(k * Math.PI);
      });
    }
    // eating a heart chocolate: it rises from her hand to her lips, gets a nibble, then she chews with happy little head-bobs
    if (dAct === 'eat' && dStep) {
      const k = Math.max(0, Math.min(1, 1 - (dStep.endsAt - now) / dStep.performMs));
      const up = Math.min(1, k / 0.42); const ease = up * up * (3 - 2 * up);
      const down = Math.max(0, Math.min(1, (k - 0.5) / 0.2));
      const chewing = k > 0.52;
      const bob = chewing ? Math.abs(Math.sin((k - 0.52) * Math.PI * 10)) : 0;
      const bites = chewing ? (k > 0.62 ? 1 : 0) + (k > 0.78 ? 1 : 0) : 0;
      const c = danai.props.choc;
      c.position.set(
        0.05 - ease * 0.03 + Math.sin(t * 2.2) * 0.006,
        1.16 + ease * 0.415 - down * 0.34 + bob * 0.012,
        0.36 - ease * 0.085 + down * 0.04
      );
      c.rotation.set(-0.25 + ease * 0.22 - down * 0.2 + Math.sin(t * 5) * 0.04 * (1 - chewing), 0.15 - ease * 0.25, 0.1 + ease * 0.2);
      const bite = 1 - Math.min(0.62, bites * 0.31);
      c.scale.setScalar((0.75 + ease * 0.25) * bite);
      // head gives a contented tilt and bobs with every chew
      danai.head.rotation.x += (chewing ? -0.05 + bob * 0.11 : ease * 0.07) - 0.04;
      danai.head.rotation.z += Math.sin(t * 1.9) * 0.05 + (chewing ? Math.sin(t * 12) * 0.025 : 0);
    }
    // selfie: she lifts the Kuromi phone up beside her face, screen turned to the camera on the other side
    if (hand.selfie > 0.01 && danai.props.phone) {
      const e = hand.selfie, ph = danai.props.phone;
      ph.scale.setScalar(1 + e * 0.72);
      ph.position.x += (0.21 - ph.position.x) * e;
      ph.position.y += (1.5 - ph.position.y) * e;
      ph.position.z += (0.47 - ph.position.z) * e;
      ph.rotation.x += ((-0.05 + Math.sin(t * 1.4) * 0.02) - ph.rotation.x) * e;
      ph.rotation.y += ((-0.24) - ph.rotation.y) * e;
      ph.rotation.z += ((0.07) - ph.rotation.z) * e;
    } else if (danai.props.phone) {
      danai.props.phone.scale.setScalar(1);
    }
    // her phone in the Kuromi case: held steady with a tiny scroll wobble
    if (dAct === 'phone' && hand.selfie < 0.01) {
      danai.props.phone.position.set(0.02 + Math.sin(t * 1.3) * 0.015, 1.13 + Math.sin(t * 1.1) * 0.012, 0.37);
      danai.props.phone.rotation.set(-0.62 + Math.sin(t * 9) * 0.025, 0.04, 0.12 + Math.sin(t * 0.9) * 0.05);
    }
    // cooking at the stove: the pan jiggles on the hob while steam curls up from the supper
    if (dCarry === 'pan') {
      danai.props.pan.position.set(0.02 + Math.sin(t * 5.4) * 0.012, 0.86 + Math.sin(t * 2.2) * 0.006, 0.56);
      danai.props.pan.rotation.set(0.12 + Math.sin(t * 2.2) * 0.03, 0, Math.sin(t * 5.4) * 0.06);
    }
    if (dCarry === 'pan' && dAct === 'cook') {
      danai.props.panSteam.children.forEach((m, i) => {
        const k = ((t * 0.45 + i / 4) % 1 + 1) % 1;
        m.position.set(Math.sin(t * 1.3 + i * 1.7) * (0.03 + k * 0.08), 0.07 + k * 0.5, Math.cos(t * 1.1 + i * 2.3) * 0.04 + k * 0.04);
        m.scale.setScalar(0.4 + k * 1.7);
        m.material.opacity = 0.42 * Math.sin(k * Math.PI);
      });
    }
    // a cup of tea (or a fresh coffee): cradled at her chest, then lifted for little sips; the steam
    // curls up from the cup whenever it is not right at her lips
    if (dCarry === 'cup') {
      const c = danai.props.cup;
      const cupSip = dAct === 'tea' ? Math.max(0, Math.sin(t * 1.25))
        : dAct === 'cuppa' ? Math.max(0, Math.sin(t * 1.1 + 0.6)) : 0;
      if (dAct === 'grab') {
        c.position.set(0.02 + Math.sin(t * 3.2) * 0.02, 1.08 + Math.sin(t * 4.1) * 0.012, 0.4);
        c.rotation.set(0.1, 0, 0.28 + Math.sin(t * 4.1) * 0.08);
      } else {
        c.position.set(0.02, 1.12 + cupSip * 0.3 + Math.sin(t * 1.4) * 0.008, 0.38 - cupSip * 0.04);
        c.rotation.set(-0.06 - cupSip * 0.5, 0.06, 0.05 * Math.sin(t * 1.25));
      }
      danai.props.cupSteam.visible = dAct !== 'grab' && cupSip < 0.45;
      if (danai.props.cupSteam.visible) {
        danai.props.cupSteam.children.forEach((m, i) => {
          const k = ((t * 0.5 + i / 3) % 1 + 1) % 1;
          m.position.set(Math.sin(t * 1.4 + i * 1.9) * (0.012 + k * 0.035), 0.06 + k * 0.2, Math.cos(t * 1.2 + i * 2.1) * 0.014);
          m.scale.setScalar(0.4 + k * 1.2);
          m.material.opacity = 0.42 * Math.sin(k * Math.PI);
        });
      }
    }
    // a tray of warm cookies: lifted from the oven and held out proudly with a happy little jiggle
    if (dCarry === 'tray') {
      const tr = danai.props.tray;
      if (dAct === 'bake' && dStep) {
        const k = clampNum(1 - (dStep.endsAt - now) / dStep.performMs, 0, 1);
        const out = Math.min(1, k / 0.28), o1 = out * out * (3 - 2 * out);
        const jig = Math.sin(t * 5.2) * 0.014;
        tr.position.set(jig, 0.93 + o1 * 0.05 + Math.sin(t * 2.4) * 0.008, 0.48 + (1 - o1) * 0.2);
        tr.rotation.set(-0.12 * (1 - o1) + Math.sin(t * 5.2) * 0.03, 0, Math.sin(t * 2.5) * 0.04);
        danai.props.traySteam.children.forEach((m, i) => {
          const tk = ((t * 0.44 + i / 3) % 1 + 1) % 1;
          m.position.set(Math.sin(t * 1.2 + i * 1.7) * (0.025 + tk * 0.05), 0.06 + tk * 0.24, Math.cos(t * 1.1 + i * 2.3) * (0.025 + tk * 0.04));
          m.scale.setScalar(0.4 + tk * 1.35);
          m.material.opacity = 0.36 * Math.sin(tk * Math.PI) * o1;
        });
      } else {
        tr.position.set(0, 0.93, 0.48);
        tr.rotation.set(-0.12, 0, 0);
      }
    }
    // her diary: held open at chest height, tilted up toward her face as she writes
    if (dCarry === 'journal') {
      const jr = danai.props.journal;
      jr.position.set(0, 0.92 + Math.sin(t * 2.1) * 0.01, 0.42);
      jr.rotation.set(-0.72 + Math.sin(t * 2.3) * 0.03 - (dWalk ? 0.25 : 0), 0.05, Math.sin(t * 1.1) * 0.02);
    }
    // her toothbrush: little circles at the mirror
    if (dCarry === 'brush') {
      const br = danai.props.brush;
      if (dAct === 'teeth') {
        const s = Math.sin(t * 10), c = Math.cos(t * 10);
        br.position.set(0.07 + s * 0.035, 1.34 + c * 0.028, 0.345);
        br.rotation.set(0.05, 0, -0.25 + s * 0.32);
      } else {
        br.position.set(0.07, 1.2, 0.36);
        br.rotation.set(0.05, 0, -0.1);
      }
    }
    // the little pot of face cream: held in one hand while the other dips in and pats it on
    if (dCarry === 'cream') {
      const cr = danai.props.cream;
      const pat = Math.sin(t * 6.4);
      if (dAct === 'skincare') {
        cr.position.set(-0.1 + pat * 0.02, 1.06 + Math.abs(pat) * 0.03, 0.41);
        cr.rotation.set(0, 0, pat * 0.12);
      } else {
        cr.position.set(-0.1, 1.04 + Math.sin(t * 2.2) * 0.008, 0.4);
        cr.rotation.set(0, 0, 0);
      }
    }
    // gentle sway for carried items
    if (dCarry === 'dish' && dStep && dStep.phase === 'perform') {
      const k = Math.max(0, Math.min(1, (dStep.endsAt - now) / 500));
      if (dStep.name === 'dishes') {
        // held low over the sink and given a good scrub
        danai.props.dish.position.set(0, 0.8 + Math.sin(t * 8) * 0.025, 0.56);
        danai.props.dish.rotation.x = 0.2; danai.props.dish.rotation.z = Math.sin(t * 8) * 0.1;
      } else {
        // tip the plate forward as she sets it down at the end of the "serve" step
        danai.props.dish.position.set(0, 0.98 - (1 - k) * 0.3, 0.5 + (1 - k) * 0.14);
        danai.props.dish.rotation.x = -(1 - k) * 0.5; danai.props.dish.rotation.z = 0;
      }
    } else if (dCarry === 'dish') {
      danai.props.dish.position.set(0, 0.98, 0.5); danai.props.dish.rotation.x = 0; danai.props.dish.rotation.z = 0;
    }
    if (dCarry === 'can' && dStep && dStep.phase === 'perform' && dStep.name === 'water') {
      danai.props.can.rotation.z = 0.35 + Math.max(0, Math.min(1, (dStep.endsAt - now) / 500)) * 0.75;
    } else {
      danai.props.can.rotation.z = 0.35;
    }

    // the "walk here" ring on the floor under the spot the player tapped
    if (danaiGo) {
      const mk = Math.min(1, (now - danaiGo.t0) / 180);
      destRing.visible = true;
      destRing.position.set(danaiGo.x, 0.03, danaiGo.z);
      destRing.scale.setScalar(0.55 + 0.45 * mk + Math.sin(t * 7) * 0.07);
      destRing.material.opacity = 0.8 * mk * (0.72 + 0.28 * Math.sin(t * 7));
    } else if (destRing.visible) {
      destRing.visible = false;
    }

    // ---- visitors: each rig strolls in from the pink door, keeps Mochi company, waves and leaves ----
    for (const k of VISITOR_KEYS) updateVisitorRig(visitorRigs[k], now, dt, t);

    // ---- Secret Room band: Rin on guitar, Danny on drums, Noya dancing, the animals bopping on the side ----
    if (bandOn) bandFrame(now, dt, t);

    // ---- interactive furniture comes alive ----
    if (roomData) {
      const dyn = roomData.dynamics;
      if (dyn.vinyl) dyn.vinyl.userData.disc.rotation.y += dt * vinylSpin;
      if (dyn.fountain) {
        const jet = dyn.fountain.userData.jet;
        const on = dyn.fountain.userData.on !== false;
        if (jet) {
          jet.visible = on;
          jet.scale.set(1 + Math.sin(t * 7) * 0.12, on ? 1 + Math.sin(t * 5.3) * 0.2 : 0.3, 1 + Math.cos(t * 6) * 0.12);
        }
      }
      if (dyn.fairy) {
        let bi = 0;
        dyn.fairy.traverse((o) => {
          if (!o.isMesh || !o.material || !o.material.emissive) return;
          const e = o.material.emissive;
          if (e.r + e.g + e.b < 0.25) return;               // only the glowing bulbs
          const base = (outsidePhase() === 'night') ? 1.0 : (phase === 'dusk' || phase === 'dawn') ? 0.75 : 0.35;
          o.material.emissiveIntensity = fairyOn ? base + Math.sin(t * 2.8 + bi * 1.3) * 0.35 : 0.04;
          bi++;
        });
      }
      if (dyn.catTree && dyn.catTree.userData.pom) {
        const pom = dyn.catTree.userData.pom;
        pom.position.x = 0.62 + Math.sin(t * 2.1) * 0.09;
        pom.position.z = 0.2 + Math.cos(t * 1.7) * 0.06;
      }
      // the bathroom: the flush swirls the water for a moment; the shower spray runs while Rin washes
      if (dyn.wcWater) {
        const flushing = dAct === 'flush' || (dStep && dStep.name === 'pop' && dStep.phase === 'perform' && dStep.endsAt - now < 800);
        dyn.wcWater.visible = !!flushing;
        if (flushing) {
          dyn.wcWater.rotation.y += dt * 14;
          dyn.wcWater.scale.setScalar(0.9 + 0.1 * Math.sin(t * 16));
          // a ripple ring chases itself across the water, growing and fading, twice a second
          if (dyn.wcRipple) {
            const k = (t * 1.9) % 1;
            dyn.wcRipple.visible = true;
            dyn.wcRipple.scale.setScalar(0.55 + k * 1.05);
            dyn.wcRipple.material.opacity = 1;
            dyn.wcRipple.material.transparent = true;
            dyn.wcRipple.material.opacity = (1 - k) * 0.85;
          }
        } else if (dyn.wcRipple) dyn.wcRipple.visible = false;
      }
      if (dyn.spray) {
        const on = dAct === 'shower' && !!(dStep && dStep.phase === 'perform');
        dyn.spray.visible = on;
        if (on) {
          // a pulsing cone of warm water with a shimmering sway, as if the spray is breathing
          dyn.spray.material.opacity = 0.26 + 0.1 * Math.sin(t * 13) + 0.05 * Math.sin(t * 5.3);
          dyn.spray.scale.set(1 + Math.sin(t * 9) * 0.07, 1, 1 + Math.cos(t * 11) * 0.07);
          dyn.spray.rotation.y = Math.sin(t * 2.1) * 0.12;
        }
      }
      // warm steam curling up around the shower stall while the water runs
      if (dyn.showerSteam) {
        const on = dAct === 'shower' && !!(dStep && dStep.phase === 'perform');
        dyn.showerSteam.visible = on;
        if (on) {
          const puffs = dyn.showerSteam.children;
          const n = puffs.length;
          for (let i = 0; i < n; i++) {
            const p = puffs[i], seed = p.userData.seed;
            const k = ((t * 0.26 + i / n) % 1 + 1) % 1;
            p.position.set(Math.sin(k * 4 + seed) * 0.2 - 0.04, 0.28 + k * 1.45, -0.28 + Math.cos(k * 3 + seed) * 0.18);
            p.scale.setScalar(0.45 + k * 1.3);
            p.material.opacity = p.userData.baseOp * Math.sin(k * Math.PI);
          }
        }
      }
      // gentle steam wisps: curling up from the teapot in the living room and the kettle in the kitchen
      for (const key of ['teaSteam', 'kettleSteam']) {
        const st = dyn[key];
        if (!st) continue;
        const puffs = st.children, n = puffs.length;
        const rate = key === 'teaSteam' ? 0.34 : 0.3;
        for (let i = 0; i < n; i++) {
          const p = puffs[i], seed = p.userData.seed || 0;
          const k = ((t * rate + i / n) % 1 + 1) % 1;
          p.position.set(Math.sin(k * 4 + seed) * 0.028, k * 0.22, Math.cos(k * 3 + seed) * 0.028);
          p.scale.setScalar(0.45 + k * 1.2);
          p.material.opacity = p.userData.baseOp * Math.sin(k * Math.PI);
        }
      }
      // the oven window glows warm while she is baking cookies (during the "bake" step, and as she
      // reaches in to take the tray out)
      if (dyn.ovenGlow) {
        let baking = false;
        if (dStep && dStep.phase === 'perform') {
          if (dStep.name === 'bake') baking = true;
          else if (dStep.name === 'grab' && danaiAct && danaiAct.steps[danaiAct.idx + 1] && danaiAct.steps[danaiAct.idx + 1].name === 'bake') baking = true;
        }
        dyn.ovenGlow.visible = baking;
        if (baking) dyn.ovenGlow.material.opacity = 0.42 + Math.sin(t * 3.1) * 0.12;
      }
      // the candle flame on the basin flickers softly all the time
      if (dyn.candle) {
        const fl = 0.82 + 0.18 * Math.sin(t * 11.3) + 0.1 * Math.sin(t * 3.7);
        dyn.candle.scale.set(0.8 * fl, 1.5 * (0.9 + 0.2 * Math.sin(t * 7.1)), 0.8 * fl);
        dyn.candle.position.x = Math.sin(t * 5.9) * 0.006;
      }
      if (dyn.olive) dyn.olive.rotation.z = Math.sin(t * 0.9) * 0.012;
      if (dyn.boug) dyn.boug.rotation.z = Math.sin(t * 1.1 + 1) * 0.014;
      if (dyn.fiddle) dyn.fiddle.rotation.z = Math.sin(t * 1.2) * 0.018;
      // ---- the park comes alive: ducks paddle, petals drift, clouds roll by, the kite dances,
      // bunting sways and butterflies flutter around the flower beds
      if (dyn.parkAnim) {
        const pa = dyn.parkAnim;
        for (const d of pa.ducks || []) {
          const a = t * 0.22 + d.phase;
          d.obj.position.x = d.x + Math.cos(a) * d.r;
          d.obj.position.z = d.z + Math.sin(a) * d.r * 0.72;
          d.obj.position.y = 0.05 + Math.sin(t * 1.8 + d.phase) * 0.018;
          d.obj.rotation.y = Math.atan2(-Math.cos(a) * d.r * 0.72, -Math.sin(a) * d.r);
        }
        for (const p of pa.petals || []) {
          p.obj.position.x = p.x + Math.sin(t * 0.5 + p.phase) * 0.14;
          p.obj.position.z = p.z + Math.cos(t * 0.4 + p.phase) * 0.1;
          p.obj.rotation.y = t * 0.25 + p.phase;
        }
        for (const c of pa.clouds || []) {
          c.obj.position.x = ((c.x + t * 0.16 + 24) % 48) - 24;
          c.obj.position.y = c.y + Math.sin(t * 0.35 + c.phase) * 0.18;
        }
        if (pa.sunHalo) pa.sunHalo.scale.setScalar(1 + Math.sin(t * 0.9) * 0.05);
        if (pa.kite) {
          pa.kite.position.y = 5.35 + Math.sin(t * 1.1) * 0.28;
          pa.kite.position.x = 1.65 + Math.sin(t * 0.55) * 0.35;
          pa.kite.rotation.z = Math.sin(t * 1.3) * 0.22 + 0.2;
          pa.kite.rotation.y = Math.sin(t * 0.4) * 0.35;
        }
        if (pa.tail) pa.tail.forEach((b, i) => { b.rotation.z = Math.sin(t * 3.2 - i * 0.8) * 0.35; b.position.x = Math.sin(i * 0.9 + t * 1.6) * 0.13; });
        if (pa.bunA) pa.bunA.rotation.z = Math.sin(t * 0.85) * 0.025;
        if (pa.bunB) pa.bunB.rotation.z = Math.sin(t * 0.85 + 1.2) * 0.025;
        if (pa.pondMat && pa.pondMat.emissiveIntensity !== undefined) pa.pondMat.emissiveIntensity = 0.2 + Math.sin(t * 0.8) * 0.06;
        for (const b of pa.butterflies || []) {
          const ph = t * 0.7 + b.phase;
          b.obj.position.set(b.x + Math.sin(ph) * 0.55, b.y + Math.sin(t * 2.3 + b.phase) * 0.16, b.z + Math.cos(ph * 0.8) * 0.45);
          b.obj.rotation.y = Math.sin(ph) * 0.8;
          const flap = 0.35 + Math.abs(Math.sin(t * 11 + b.phase)) * 0.95;
          b.wL.rotation.y = 0.5 + flap; b.wR.rotation.y = -0.5 - flap;
        }
      }
    }

    // toy bob while chasing
    if (chaseActive) {
      toyBob += dt;
      toy.position.set(toyPos.x, toyPos.y + Math.sin(toyBob * 3.4) * 0.08, toyPos.z);
      toy.rotation.y += dt * 1.2;
      toy.rotation.z = Math.sin(toyBob * 2.2) * 0.15;
    }

    updatePhonePreview();            // live camera view on the phone's screen (rear / selfie), before the main render
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);

  return api;
}
