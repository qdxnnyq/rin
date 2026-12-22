/* =========================================================
   Rin's Cat House — 3D dollhouse diorama
   Top-down cutaway room with modeled cat, Rin and furniture.
   ========================================================= */

import * as THREE from '../vendor/three.module.min.js';
import { DANAI_DEFAULT_LOOK, danaiLookValue, CAT_FUR, CAT_EYES, CAT_NOSE, CAT_DEFAULT_LOOK, catLookValue } from './data.js';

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
    const planks = 6; const pw = w / planks;
    for (let i = 0; i < planks; i++) {
      g.fillStyle = i % 2 ? 'rgba(0,0,0,.045)' : 'rgba(255,255,255,.035)';
      g.fillRect(i * pw, 0, pw, h);
      g.strokeStyle = dark; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(i * pw, 0); g.lineTo(i * pw, h); g.stroke();
      for (let k = 0; k < 7; k++) {
        g.strokeStyle = `rgba(0,0,0,${0.03 + Math.random() * 0.05})`;
        g.lineWidth = 1 + Math.random() * 2;
        const x = i * pw + 8 + Math.random() * (pw - 16);
        g.beginPath(); g.moveTo(x, Math.random() * h); g.bezierCurveTo(x + 6, h * 0.35, x - 6, h * 0.65, x + 3, h); g.stroke();
      }
      // board seams
      const seam = Math.random() * h;
      g.strokeStyle = dark; g.lineWidth = 2;
      g.beginPath(); g.moveTo(i * pw, seam); g.lineTo((i + 1) * pw, seam); g.stroke();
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

/* Whitewashed candy pink stucco: soft blotches instead of pattern repeats. */
function plasterTexture(key, base, tone, blotch = 'rgba(120,110,96,.07)') {
  return canvasTex(key, 256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    g.fillStyle = tone; g.fillRect(0, 0, w, 18);
    g.fillStyle = blotch;
    for (let i = 0; i < 46; i++) {
      const x = (i * 97 + 31) % w, y = (i * 53 + 17) % h, r = 12 + (i * 29) % 34;
      g.globalAlpha = 0.35 + ((i * 7) % 5) / 10;
      g.beginPath(); g.ellipse(x, y, r, r * 0.45, (i * 0.9) % 3.1, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
  });
}

/* Checkerboard floor tiles with grout lines (Greek taverna / kitchen floors). */
function checkerTilesTexture(key, a, b, grout, n = 8) {
  return canvasTex(key, 512, 512, (g, w, h) => {
    g.fillStyle = grout; g.fillRect(0, 0, w, h);
    const s = w / n, gap = 2.5;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const odd = (x + y) % 2;
      g.fillStyle = odd ? a : b;
      g.fillRect(x * s + gap, y * s + gap, s - gap * 2, s - gap * 2);
      g.fillStyle = 'rgba(255,255,255,.07)';
      g.fillRect(x * s + gap, y * s + gap, s - gap * 2, 4);
      g.fillStyle = 'rgba(0,0,0,.05)';
      g.fillRect(x * s + gap, (y + 1) * s - gap - 4, s - gap * 2, 4);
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
    g.fillStyle = c2; g.beginPath(); g.arc(cx, cy, w * 0.075, 0, Math.PI * 2); g.fill();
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
  const pot = std(potColor, { roughness: 0.45 });
  g.add(cyl(0.13, 0.1, 0.18, pot, 0, 0.09, 0, 16));
  g.add(cyl(0.145, 0.14, 0.035, std(0xffffff, { roughness: 0.5 }), 0, 0.18, 0, 16));
  g.add(cyl(0.115, 0.115, 0.02, std(0x6a4a58, { roughness: 1 }), 0, 0.195, 0, 12));
  const leaf = std(leafColor, { roughness: 0.9 });
  const leaf2 = std(0xa8e6c4, { roughness: 0.9 });
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9, r = 0.07 + (i % 3) * 0.035;
    const lf = ball(0.075, i % 2 ? leaf : leaf2, Math.cos(a) * r, 0.28 + (i % 3) * 0.055, Math.sin(a) * r, 10);
    lf.scale.set(1, 1.25, 0.72); lf.rotation.y = -a; lf.rotation.z = 0.35;
    g.add(lf);
  }
  g.add(ball(0.07, leaf, 0, 0.4, 0, 10));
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
  const paint = std(PALETTE.aegean, { roughness: 0.82 });
  const paintDeep = std(PALETTE.aegeanDeep, { roughness: 0.82 });
  const linen = std(PALETTE.whitewash, { roughness: 0.96 });
  const linenShade = std(0xfbe9f1, { roughness: 0.96 });
  // painted wood frame + back rail
  g.add(box(3.0, 0.16, 1.15, paintDeep, 0, 0.36, 0));
  g.add(box(3.0, 0.86, 0.14, paint, 0, 0.82, -0.5));
  g.add(box(3.1, 0.1, 0.2, paintDeep, 0, 1.28, -0.5));
  g.add(box(0.16, 0.72, 1.15, paint, -1.46, 0.62, 0));
  g.add(box(0.16, 0.72, 1.15, paint, 1.46, 0.62, 0));
  g.add(box(3.06, 0.08, 0.2, paintDeep, 0, 0.36, 0.5));
  // seat + back cushions in white linen
  g.add(box(1.36, 0.22, 0.96, linen, -0.69, 0.56, 0.03));
  g.add(box(1.36, 0.22, 0.96, linenShade, 0.69, 0.56, 0.03));
  g.add(box(1.3, 0.56, 0.2, linen, -0.69, 0.94, -0.33));
  g.add(box(1.3, 0.56, 0.2, linenShade, 0.69, 0.94, -0.33));
  // cushions: candy pink, hot pink and a lilac one, with a heart cushion and a little bow on top
  const c1 = box(0.56, 0.54, 0.18, std(PALETTE.aegeanLight, { roughness: 0.95 }), -0.94, 1.0, -0.12, 0.24);
  c1.rotation.z = 0.12;
  const c2 = box(0.52, 0.5, 0.17, std(PALETTE.hotPink, { roughness: 0.95 }), 0.96, 0.98, -0.14, -0.22);
  c2.rotation.z = -0.1;
  const c3 = box(0.44, 0.42, 0.16, std(PALETTE.lilac, { roughness: 0.95 }), 0.32, 0.9, -0.1, 0.1);
  c3.rotation.z = 0.05;
  g.add(c1, c2, c3);
  // heart cushion tucked on the left seat + bow pinned to the back rail
  const hc = buildHeart(0.2, std(PALETTE.kittyRed, { roughness: 0.95 }));
  hc.position.set(-0.42, 0.86, -0.02); hc.rotation.set(-0.2, 0.2, 0.1);
  g.add(hc);
  const bow = buildBow(0.2, std(PALETTE.hotPink, { roughness: 0.9 }));
  bow.position.set(0.0, 1.28, -0.4); bow.rotation.set(0.2, 0, 0);
  g.add(bow);
  // striped throw folded over the right arm
  for (let i = 0; i < 4; i++) g.add(box(0.5, 0.035, 0.9, std(i % 2 ? PALETTE.aegean : PALETTE.whitewash, { roughness: 0.96 }), 1.12 - (i % 2) * 0.0, 0.7 + i * 0.034, 0.06, 0.05));
  for (const x of [-1.32, 1.32]) for (const z of [-0.44, 0.44]) {
    g.add(cyl(0.055, 0.045, 0.3, paintDeep, x, 0.15, z, 10));
  }
  return g;
}

/* Potted pink blossom tree: curly trunk, cloud of candy-pink blooms, little blossoms, pink pot. */
function buildPlant(scale = 1) {
  const g = new THREE.Group();
  const potMat = std(PALETTE.terracotta, { roughness: 0.9 });
  g.add(cyl(0.3, 0.21, 0.46, potMat, 0, 0.23, 0, 18));
  g.add(cyl(0.34, 0.32, 0.09, std(PALETTE.terracottaDeep), 0, 0.48, 0, 18));
  g.add(cyl(0.34, 0.32, 0.04, std(PALETTE.whitewash), 0, 0.3, 0, 18));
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
  // little blossoms dotted over the crown
  const blossomMat = std(PALETTE.hotPink, { roughness: 0.6 });
  const blossomHi = std(PALETTE.white, { roughness: 0.6 });
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4, r = 0.42 + (i % 3) * 0.08;
    g.add(ball(0.06, i % 3 === 0 ? blossomHi : blossomMat, Math.cos(a) * r, 1.9 - (i % 4) * 0.13, Math.sin(a) * r, 8));
  }
  g.scale.setScalar(scale);
  g.userData.top = new THREE.Vector3(0, 2.0 * scale, 0);
  return g;
}

function buildLamp(on = true) {
  const g = new THREE.Group();
  g.add(cyl(0.045, 0.05, 1.5, std(PALETTE.aegeanDeep, { roughness: 0.6 }), 0, 0.78, 0, 8));
  g.add(cyl(0.26, 0.3, 0.06, std(PALETTE.terracotta), 0, 0.03, 0, 16));   // bottom of the foot rests at y 0
  g.add(cyl(0.12, 0.2, 0.1, std(PALETTE.terracottaDeep), 0, 0.1, 0, 14));
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 0.44, 20, 1, true), std(0xfff1d8, { emissive: 0xffbc6a, ei: on ? 0.85 : 0.1, side: THREE.DoubleSide }));
  shade.position.y = 1.62;
  shade.castShadow = false;
  g.add(shade);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.022, 6, 24), std(PALETTE.aegean, { roughness: 0.7 }));
  rim.rotation.x = Math.PI / 2; rim.position.y = 1.4;
  g.add(rim);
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
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.012, 6, 24), pink).rotateX(Math.PI / 2).translateY(0.038));
  // body + feet + arms
  const body = ball(0.105, white, 0, 0.15, 0, 16); body.scale.set(1, 1.08, 0.92); g.add(body);
  for (const s of [-1, 1]) {
    const foot = ball(0.048, white, s * 0.055, 0.065, 0.03, 10); foot.scale.set(1, 0.72, 1.3); g.add(foot);
    const arm = ball(0.042, white, s * 0.115, 0.165, 0.02, 10); arm.scale.set(1.15, 0.8, 0.8); arm.rotation.z = s * -0.55; g.add(arm);
  }
  // jester collar cape in pink with a scalloped edge
  const cape = cyl(0.06, 0.135, 0.075, pink, 0, 0.205, 0, 16); g.add(cape);
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.016, 6, 18), pinkDeep).rotateX(Math.PI / 2).translateY(0.168));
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
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.012, 6, 24), pinkDeep).rotateX(Math.PI / 2).translateY(0.038));
  // little dress flaring to a white hem, white feet, white arms, round white tail
  g.add(cyl(0.07, 0.13, 0.115, dress, 0, 0.155, 0, 16));
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 6, 18), white).rotateX(Math.PI / 2).translateY(0.098));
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
  for (const r of [0.245, 0.215, 0.185]) disc.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 6, 34), std(0x3b3238, { roughness: 0.3, metalness: 0.2 })).rotateX(Math.PI / 2).translateY(0.012));
  disc.add(cyl(0.098, 0.098, 0.024, std(PALETTE.terracotta, { roughness: 0.6 }), 0, 0.002, 0, 22));
  disc.add(cyl(0.07, 0.07, 0.027, std(PALETTE.lemon, { roughness: 0.6 }), 0, 0.003, 0, 20));
  disc.add(new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.008, 6, 22), cream).rotateX(Math.PI / 2).translateY(0.016));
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
  const white = std(PALETTE.whitewash, { roughness: 0.98 });
  g.add(box(2.44, 0.22, 1.74, std(PALETTE.aegeanDeep, { roughness: 0.85 }), 0, 0.11, 0));
  // striped mattress: alternating pink and white bands
  for (let i = 0; i < 6; i++) {
    g.add(box(0.4, 0.14, 1.62, i % 2 ? white : std(PALETTE.aegeanLight, { roughness: 0.96 }), -1.0 + i * 0.4, 0.29, 0));
  }
  // white bolster pillow
  const bolster = cyl(0.17, 0.17, 1.5, white, -1.02, 0.44, 0, 14);
  bolster.rotation.x = Math.PI / 2;
  g.add(bolster);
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

  // pink skirting
  const trimMat = std(PALETTE.aegean, { roughness: 0.8 });
  g.add(box(HALF * 2, 0.24, 0.08, trimMat, 0, 0.12, -HALF + 0.21));
  span((zc, len) => box(0.08, 0.24, len, trimMat, -HALF + 0.21, 0.12, zc));

  // painted dado (pastel lower wall) with a crisp white cap line
  if (dadoColor) {
    const dadoMat = std(dadoColor, { roughness: 0.93 });
    const capMat = std(PALETTE.whitewash, { roughness: 0.8 });
    const DH = 1.34;
    g.add(box(HALF * 2, DH, 0.05, dadoMat, 0, DH / 2, -HALF + 0.2));
    span((zc, len) => box(0.05, DH, len, dadoMat, -HALF + 0.2, DH / 2, zc));
    g.add(box(HALF * 2, 0.1, 0.1, capMat, 0, DH + 0.05, -HALF + 0.22));
    span((zc, len) => box(0.1, 0.1, len, capMat, -HALF + 0.22, DH + 0.05, zc));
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
    flap.add(new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 6, 14), brassMat).rotateY(Math.PI / 2).translateX(0.036).translateY(-0.25).translateZ(0));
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
  const mat = std(color, { roughness: 0.98 });
  const geo = new THREE.CylinderGeometry(0.18, 0.3, 1.95, 12, 1, true, 0, Math.PI * 1.2);
  const c = new THREE.Mesh(geo, mat);
  c.scale.set(1, 1, 0.5);
  c.rotation.y = flip > 0 ? 0.4 : -2.6;
  c.castShadow = true;
  g.add(c);
  // white tie-back
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 6, 14), std(PALETTE.whitewash, { roughness: 0.9 }));
  tie.rotation.x = Math.PI / 2; tie.scale.set(1, 0.5, 1); tie.position.y = -0.42;
  g.add(tie);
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

function buildLiving(state, owned) {
  const g = new THREE.Group();
  const shell = roomShell({
    floorTex: checkerTilesTexture('floor-living', '#ffe1ee', '#ffd0e2', '#f4b6cf', 6),
    wallTex: plasterTexture('wall-living', '#fff0f7', '#ffdcec', 'rgba(255,143,189,.07)'),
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
  yarn.add(cyl(0.26, 0.2, 0.3, std(0xf0c9d8, { roughness: 0.95 }), 0, 0.15, 0, 18));
  yarn.add(new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 7, 22), std(0xdcaac0, { roughness: 0.95 })).rotateX(Math.PI / 2).translateY(0.3));
  const yarnBalls = [[0.07, 0.34, 0.04, 0.1, PALETTE.aegean, 0], [-0.08, 0.35, -0.05, 0.095, PALETTE.terracotta], [0.01, 0.4, -0.08, 0.08, PALETTE.lemon]];
  yarnBalls.forEach(([bx, by, bz, br, c], i) => {
    const yb = ball(br, std(c, { roughness: 1 }), bx, by, bz, 12); yarn.add(yb);
    for (let k = 0; k < 2; k++) yarn.add(new THREE.Mesh(new THREE.TorusGeometry(br * (0.72 - k * 0.22), 0.012, 5, 16), std(c, { roughness: 1 })).rotateX(1.2 + k * 0.5).rotateY(0.4).translateX(bx).translateY(by).translateZ(bz));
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
  pouf.add(cyl(0.36, 0.4, 0.2, std(PALETTE.aegean, { roughness: 0.95 }), 0, 0.1, 0, 26));
  pouf.add(cyl(0.4, 0.36, 0.16, std(PALETTE.whitewash, { roughness: 0.97 }), 0, 0.26, 0, 26));
  pouf.add(new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 8, 26), std(PALETTE.aegean, { roughness: 0.95 })).rotateX(Math.PI / 2).translateY(0.33));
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
  const shelfWood = std(0xffb8d6, { roughness: 0.85 });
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
  shelf.position.set(-HALF + 0.26, 2.18, 2.28);
  g.add(shelf);

  const teaTable = new THREE.Group();
  const teaPink = std(PALETTE.aegeanDeep, { roughness: 0.75 });
  teaTable.add(cyl(0.07, 0.11, 0.05, teaPink, 0, 0.03, 0, 18));
  teaTable.add(cyl(0.045, 0.055, 0.46, teaPink, 0, 0.28, 0, 12));
  teaTable.add(cyl(0.33, 0.33, 0.05, std(0xfffafd, { roughness: 0.6 }), 0, 0.53, 0, 26));
  teaTable.add(new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.026, 7, 28), std(PALETTE.hotPink, { roughness: 0.8 })).rotateX(Math.PI / 2).translateY(0.555));
  // a doily, a mug of cocoa, a little plate with a kitty biscuit and a stack of two books
  teaTable.add(cyl(0.2, 0.2, 0.012, std(0xfff5fa, { roughness: 0.95 }), 0.04, 0.563, 0.02, 20));
  teaTable.add(cyl(0.065, 0.055, 0.11, std(0xff7fb4, { roughness: 0.4 }), 0.07, 0.62, 0.05, 14));
  teaTable.add(new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.013, 6, 12), std(0xff7fb4, { roughness: 0.4 })).rotateY(0.5).translateX(0.15).translateY(0.62).translateZ(0.05));
  teaTable.add(cyl(0.055, 0.055, 0.012, std(0x6b4326, { roughness: 0.7 }), 0.07, 0.678, 0.05, 12));
  teaTable.add(cyl(0.11, 0.11, 0.018, std(0xfffafd, { roughness: 0.4 }), -0.11, 0.566, 0.11, 18));
  const biscuit = ball(0.06, std(0xd9a86a, { roughness: 0.9 }), -0.11, 0.6, 0.11, 10); biscuit.scale.set(1.2, 0.3, 0.85); teaTable.add(biscuit);
  teaTable.add(box(0.28, 0.05, 0.22, std(PALETTE.lilac, { roughness: 0.9 }), -0.06, 0.6, -0.16, 0.2));
  teaTable.add(box(0.26, 0.045, 0.2, std(0xfff0a8, { roughness: 0.9 }), -0.05, 0.648, -0.16, 0.05));
  teaTable.position.set(-0.78, 0, -3.18);
  g.add(teaTable);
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

  // album snapshots hung on this room's walls (up to four, oldest first)
  hangPhotos(g, 'living', state);

  const anchors = [
    { action: 'window', label: 'Watch the world go by', pos: windowAnchor, icon: 'sun' },
    { action: 'cuddle', label: 'Sofa snuggles', pos: new THREE.Vector3(2.15, 0.95, -2.8), icon: 'heart' },
  ];
  return { group: g, anchors, lights: { lamp }, dynamics: { shell, olive: plant, boug, sofa, lamp, catTree, vinyl, fiddle, perch: !!perch } };
}

function buildKitchen(state, owned) {
  const g = new THREE.Group();
  const shell = roomShell({
    floorTex: checkerTilesTexture('floor-kitchen', '#fff4f9', '#ffc4dd', '#ff9ecb', 8),
    wallTex: plasterTexture('wall-kitchen', '#fff4f9', '#ffe1ee', 'rgba(255,143,189,.06)'),
    dadoColor: null,
    bandKey: 'blue',
    rugTex: rugTexture('rug-kitchen', '#ffb8d6', '#fff5fa', 'rgba(255,245,250,.85)', '#ff5fa2'),
    rugPos: [0.6, 0.02, 1.7], rugScale: 0.8,
    doorZ: 2.9,
  });
  g.add(shell);

  const cabMat = std(PALETTE.aegean, { roughness: 0.72 });
  const cabDeep = std(PALETTE.aegeanDeep, { roughness: 0.72 });
  const doorMat = std(0xff7fb4, { roughness: 0.72 });
  const counterMat = std(PALETTE.whitewash, { roughness: 0.6 });
  const woodMat = std(PALETTE.oliveWood, { roughness: 0.9 });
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

  // oven (white enamel with brass rail) — sits in the gap between the counter and the fridge, on the floor
  g.add(box(1.2, 0.95, 0.9, std(0xf4efe4, { roughness: 0.5 }), 2.33, 0.475, -4.1));
  g.add(box(1.0, 0.5, 0.06, std(0x6a4a66, { roughness: 0.4, metalness: 0.3 }), 2.33, 0.52, -3.6));
  g.add(box(0.92, 0.06, 0.1, brass, 2.33, 0.9, -3.55));
  for (let i = 0; i < 4; i++) g.add(cyl(0.05, 0.05, 0.06, brass, 2.33 + (i - 1.5) * 0.25, 1.01, -3.6, 12));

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
  g.add(box(2.16, 0.035, 1.02, std(0xf3cfe0, { roughness: 1 }), -0.8, 0.02, 1.5));           // woven base
  g.add(box(2.02, 0.03, 0.9, matWhite, -0.8, 0.045, 1.5));                                   // white woven top
  for (const z of [1.085, 1.915]) g.add(box(2.02, 0.032, 0.085, matBlue, -0.8, 0.048, z));   // pink stripes
  for (const z of [1.22, 1.5, 1.78]) g.add(box(2.02, 0.03, 0.035, matBlue, -0.8, 0.048, z));
  for (const x of [-1.86, 0.26]) g.add(box(0.05, 0.03, 0.9, matBlue, x, 0.048, 1.5));
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {                                       // little tassel fringe at both ends
    const fz = 1.14 + i * 0.09;
    g.add(box(0.11, 0.018, 0.028, matWhite, -0.8 + s * 1.13, 0.022, fz));
  }
  const bowlGroup = new THREE.Group();
  function makeBowl(x, color, innerColor) {
    const b = new THREE.Group();
    const glaze = std(color, { roughness: 0.32, metalness: 0.05 });
    const white = std(PALETTE.whitewash, { roughness: 0.4 });
    b.add(cyl(0.2, 0.24, 0.045, white, 0, 0.025, 0, 22));                 // little foot ring
    b.add(cyl(0.31, 0.17, 0.2, glaze, 0, 0.135, 0, 26));                  // flared outer wall
    b.add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.026, 8, 28), white).rotateX(Math.PI / 2).translateY(0.235)); // rolled white rim
    b.add(cyl(0.275, 0.275, 0.02, white, 0, 0.228, 0, 26));               // white lip band
    b.add(cyl(0.262, 0.262, 0.022, std(innerColor, { roughness: 0.85 }), 0, 0.231, 0, 26));   // glazed well inside
    b.add(cyl(0.3, 0.3, 0.03, std(color, { roughness: 0.32 }), 0, 0.115, 0, 26));             // decorative mid band
    b.position.set(x, 0.05, 1.5);
    bowlGroup.add(b);
    return b;
  }
  const foodBowl = makeBowl(-1.25, PALETTE.terracotta, 0xf6a8c8);
  const waterBowl = makeBowl(-0.4, PALETTE.aegean, 0xff7fb4);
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
  foodFill.position.set(-1.25, 0.292, 1.5);
  // a little fish-shaped biscuit tucked on top
  const fishK = ball(0.035, std(0xe8c48a, { roughness: 0.9 }), 0.03, 0.07, -0.02, 8); fishK.scale.set(1.5, 0.6, 0.8); foodFill.add(fishK);
  // water surface (toggled by syncBowls), with a little highlight disc
  const waterFill = new THREE.Group();
  waterFill.add(cyl(0.235, 0.235, 0.03, std(0xa9dcff, { roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.88 }), 0, 0, 0, 24));
  waterFill.add(cyl(0.09, 0.09, 0.008, std(0xdff5fb, { roughness: 0.1, transparent: true, opacity: 0.75 }), -0.06, 0.02, 0.04, 14));
  waterFill.position.set(-0.4, 0.3, 1.5);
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
    jar.add(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.022, 8, 24), glass).rotateX(Math.PI / 2).translateY(0.42));
    jar.add(cyl(0.175, 0.175, 0.07, glass, 0, 0.455, 0, 22));                      // neck
    jar.add(cyl(0.215, 0.215, 0.075, std(PALETTE.aegean, { roughness: 0.45 }), 0, 0.525, 0, 24));  // pink lid
    jar.add(cyl(0.225, 0.225, 0.025, std(PALETTE.aegeanDeep, { roughness: 0.45 }), 0, 0.5, 0, 24));
    jar.add(ball(0.055, std(PALETTE.brass, { metalness: 0.5, roughness: 0.32 }), 0, 0.585, 0, 12)); // brass knob
    // ribbon bow around the neck
    const ribbon = std(PALETTE.terracotta, { roughness: 0.85 });
    jar.add(new THREE.Mesh(new THREE.TorusGeometry(0.183, 0.024, 7, 22), ribbon).rotateX(Math.PI / 2).translateY(0.43));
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
    fountain.add(new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.032, 8, 30), porcelain).rotateX(Math.PI / 2).translateY(0.29));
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
    f.add(new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.022, 8, 22), shellMat).rotateX(Math.PI / 2).translateY(0.175).translateZ(0.33));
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
    pend.add(new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.022, 6, 18), std(0xfffafd, { roughness: 0.5 })).rotateX(Math.PI / 2).translateY(2.5));
    pend.add(new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.028, 6, 24), std(PALETTE.aegeanDeep, { roughness: 0.5 })).rotateX(Math.PI / 2).translateY(2.5));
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
  saucepan.add(new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 6, 18), railBrass).rotateX(Math.PI / 2).translateY(-0.24));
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
  const csWood = std(0xffb8d6, { roughness: 0.85 });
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
  g.add(box(0.34, 0.42, 0.035, std(0xfffafd, { roughness: 0.97 }), 1.72, 0.68, -3.515));                 // striped tea towel over the oven rail
  for (const y of [0.56, 0.7, 0.84]) g.add(box(0.345, 0.035, 0.04, std(PALETTE.aegean, { roughness: 0.9 }), 1.72, y, -3.515));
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

  // album snapshots hung on this room's walls (up to four, oldest first)
  hangPhotos(g, 'kitchen', state);

  const anchors = [
    { action: 'feed', label: 'Food bowl', pos: new THREE.Vector3(-1.25, 0.45, 1.5), icon: 'bowl' },
    { action: 'water', label: 'Fresh water', pos: new THREE.Vector3(-0.4, 0.5, 1.5), icon: 'drop' },
  ];
  return { group: g, anchors, lights: {}, dynamics: { shell, foodFill, waterFill, fountain } };
}

function buildBedroom(state, owned) {
  const g = new THREE.Group();
  const shell = roomShell({
    floorTex: woodTexture('#f6c7da', 'rgba(214,130,164,.32)'),
    wallTex: plasterTexture('wall-bedroom', '#fff0f7', '#ffdcec', 'rgba(205,180,246,.09)'),
    dadoColor: 0xffdcec,
    bandKey: 'blue',
    rugTex: rugTexture('rug-bedroom', '#ff9ecb', '#fff5fa', 'rgba(255,245,250,.85)', '#ff5fa2'),
    rugPos: [-0.3, 0.02, 1.7], rugScale: 0.95,
    doorZ: 2.9,
  });
  g.add(shell);

  const white = std(PALETTE.whitewash, { roughness: 0.9 });
  const blue = std(PALETTE.aegean, { roughness: 0.78 });
  const blueDeep = std(PALETTE.aegeanDeep, { roughness: 0.78 });
  const blueSoft = std(0xff8fbd, { roughness: 0.95 });
  const linen = std(0xfffafd, { roughness: 0.97 });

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
  // duvet
  const duvet = box(2.82, 0.26, 2.0, blueSoft, 0, 0.66, 0.55);
  bed.add(duvet);
  bed.add(box(2.84, 0.12, 0.62, linen, 0, 0.77, -0.52));                 // folded top sheet
  bed.add(box(2.85, 0.05, 0.48, std(PALETTE.terracotta, { roughness: 0.95 }), 0, 0.8, 1.2));
  bed.add(box(2.86, 0.055, 0.08, white, 0, 0.805, 1.2));
  bed.add(box(2.86, 0.055, 0.08, white, 0, 0.805, 1.04));
  bed.add(box(2.86, 0.055, 0.08, white, 0, 0.805, 1.36));
  // pillows: white, striped, lemon
  const pillow = (x, c, ry, w = 0.9, h = 0.24, d = 0.6) => { const p = box(w, h, d, std(c, { roughness: 0.98 }), x, 0.7, -1.2); p.rotation.z = ry; bed.add(p); return p; };
  pillow(-0.64, 0xfffafd, 0.04);
  pillow(0.56, 0xffe3ef, -0.03);
  bed.add(box(0.5, 0.04, 0.52, std(PALETTE.aegean, { roughness: 0.95 }), 0.56, 0.83, -1.2));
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
  side.add(new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.028, 7, 28), blue).rotateX(Math.PI / 2).translateY(0.6));
  side.add(cyl(0.055, 0.045, 0.1, std(PALETTE.terracotta, { roughness: 0.5 }), 0.08, 0.655, 0.06, 14));   // cocoa mug
  side.add(new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.012, 6, 12), std(PALETTE.terracotta, { roughness: 0.5 })).rotateY(0.4).translateX(0.145).translateY(0.655).translateZ(0.06));
  side.add(cyl(0.048, 0.048, 0.012, std(0x6b4326, { roughness: 0.7 }), 0.08, 0.705, 0.06, 12));
  side.add(box(0.26, 0.05, 0.2, std(PALETTE.terracottaDeep, { roughness: 0.9 }), -0.1, 0.63, -0.08, 0.4)); // book
  side.add(box(0.25, 0.045, 0.19, std(PALETTE.cream, { roughness: 0.9 }), -0.11, 0.675, -0.08, 0.2));
  side.position.set(-2.15, 0, 2.0);
  g.add(side);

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
    moon.add(new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.03, 8, 28), white).rotateX(Math.PI / 2).translateY(0.1));
    moon.add(cyl(0.06, 0.09, 0.08, blueDeep, 0, 0.14, 0, 16));
    moon.add(cyl(0.028, 0.042, 1.18, moonBrass, 0, 0.77, 0, 12));
    moon.add(ball(0.07, moonBrass, 0, 1.38, 0, 12));
    moon.add(new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.032, 8, 22), moonBrass).rotateX(Math.PI / 2).translateY(1.4));   // cradle ring under the cloud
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
  rshelf.add(box(0.32, 0.06, 1.25, std(0xffb8d6, { roughness: 0.85 }), 0, 0, 0));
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
  bedPouf.add(cyl(0.36, 0.4, 0.2, std(0xff8fbd, { roughness: 0.96 }), 0, 0.1, 0, 24));
  bedPouf.add(cyl(0.4, 0.36, 0.18, std(0xfffafd, { roughness: 0.98 }), 0, 0.27, 0, 24));
  bedPouf.add(new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 8, 26), std(0xcdb4f6, { roughness: 0.96 })).rotateX(Math.PI / 2).translateY(0.36));
  bedPouf.add(box(0.34, 0.07, 0.26, std(PALETTE.hotPink, { roughness: 0.95 }), 0.02, 0.405, 0.0, 0.25));
  bedPouf.add(box(0.3, 0.06, 0.23, std(0xfff0a8, { roughness: 0.95 }), -0.02, 0.462, 0.01, -0.1));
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
  wardrobe.add(new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 24), std(PALETTE.brass, { metalness: 0.5, roughness: 0.35 })).rotateY(Math.PI / 2).translateX(-0.38).translateY(1.44).translateZ(-0.36));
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

/* Pastel pink tiled bathroom: checker-tiled floor, tiled dado with a heart-and-bow band, marble
   washstand with a brass tap, round brass mirror, towel pegs, wicker laundry basket,
   and (when bought) a painted hamam bathtub, sponge basket, towel ladder and apothecary shelf. */
function buildBathroom(state, owned) {
  const g = new THREE.Group();
  const shell = roomShell({
    floorTex: checkerTilesTexture('floor-bath', '#fff4fa', '#ffc4dd', '#f7a3c4', 10),
    wallTex: plasterTexture('wall-bath', '#fff2f8', '#ffe1ee', 'rgba(205,180,246,.08)'),
    dadoColor: 0xffc4da,
    bandKey: 'blue',
    rugTex: rugTexture('rug-bath', '#cdb4f6', '#fff5fa', 'rgba(255,245,250,.85)', '#ff8fbd'),
    rugPos: [0.6, 0.02, 1.5], rugScale: 0.8,
    doorZ: 2.9,
  });
  g.add(shell);

  const white = std(PALETTE.whitewash, { roughness: 0.65 });
  const blue = std(PALETTE.aegean, { roughness: 0.68 });
  const blueDeep = std(PALETTE.aegeanDeep, { roughness: 0.68 });
  const brass = std(PALETTE.brass, { metalness: 0.55, roughness: 0.3 });
  const marble = std(0xf3f4f0, { roughness: 0.3 });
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
    const t = box(w, len, 0.09, std(c, { roughness: 0.97 }), x, -len / 2 - 0.02, 0.13);
    pegRail.add(t);
    pegRail.add(box(w + 0.01, 0.06, 0.1, std(PALETTE.aegean, { roughness: 0.9 }), x, -len + 0.16, 0.135));
    pegRail.add(box(w + 0.01, 0.06, 0.1, std(PALETTE.aegean, { roughness: 0.9 }), x, -len + 0.3, 0.135));
    return t;
  };
  towelFold(-0.55, 0xfffafd, 1.05);
  towelFold(0, 0xffe3ef, 0.8, 0.4);
  pegRail.add(box(0.4, 0.7, 0.08, std(PALETTE.terracottaLight, { roughness: 0.97 }), 0.55, -0.44, 0.13));
  pegRail.position.set(-3.75, 2.25, -HALF + 0.2);
  g.add(pegRail);

  // ---- wicker laundry basket in the back-left corner ----
  const basket = new THREE.Group();
  basket.add(cyl(0.42, 0.34, 0.66, std(0xf0c9d8, { roughness: 0.95 }), 0, 0.33, 0, 18));
  basket.add(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 7, 22), std(0xdcaac0, { roughness: 0.95 })).rotateX(Math.PI / 2).translateY(0.66));
  const linen1 = ball(0.3, std(0xf2ede2, { roughness: 0.98 }), 0.05, 0.62, 0.02, 12); linen1.scale.set(1, 0.55, 1); basket.add(linen1);
  const linen2 = ball(0.2, std(0xffc4da, { roughness: 0.98 }), -0.14, 0.66, -0.06, 12); linen2.scale.set(1, 0.5, 1); basket.add(linen2);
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
    tub.add(box(0.5, 0.36, 0.06, std(0xfffafd, { roughness: 0.97 }), -0.45, rimY - 0.12, D / 2 + 0.06));
    tub.add(box(0.51, 0.05, 0.065, blue, -0.45, rimY - 0.24, D / 2 + 0.065));
    tub.position.set(-1.6, 0, -3.9);
    tub.userData.action = 'wash';
    g.add(tub);
  }

  // Pastel sponge basket (bath-sponge)
  if (owned('bath-sponge')) {
    const sb = new THREE.Group();
    sb.add(cyl(0.26, 0.2, 0.34, std(0xf0c9d8, { roughness: 0.95 }), 0, 0.17, 0, 16));
    sb.add(new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 7, 20), std(0xdcaac0, { roughness: 0.95 })).rotateX(Math.PI / 2).translateY(0.34));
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
  catToilet.position.set(3.45, 0, 1.85);
  catToilet.rotation.y = -0.3;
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
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 16), std(PALETTE.aegean, { roughness: 0.9 })).rotateY(Math.PI / 2).translateX(-2.06).translateY(0.865).translateZ(-4.34));
  }

  // album snapshots hung on this room's walls (up to four, oldest first)
  hangPhotos(g, 'bathroom', state);

  const anchors = [
    { action: 'wash', label: 'Bubble bath for Mochi', pos: new THREE.Vector3(-1.6, 1.42, -3.85), icon: 'drop' },   // above the painted bubble-bath tub
    { action: 'scoop', label: 'Scoop the litter tray', pos: new THREE.Vector3(3.45, 1.25, 1.85), icon: 'sponge' },
  ];
  return { group: g, anchors, lights: {}, dynamics: { shell, tub, mirror, litter: { sandMat: litterMat, clumps }, catToilet, wc, wcWater, wcRipple, spray, candle: candle.userData.flame } };
}

/* ---------------- cat ---------------- */

/* Mochi, modelled from the reference photos:
   lean warm-cinnamon ticked mackerel kitty, tall pointed dark-backed ears,
   dark "M" and stripes running up between the ears, olive-green eyes with
   dark rims, white only on the chin/lower lip, tawny chest, dark-barred legs,
   dark-ringed tail with a dark tip, terracotta nose. */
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
    const blueM = std(PALETTE.aegean, { roughness: 0.85 });
    const blueD = std(PALETTE.aegeanDeep, { roughness: 0.85 });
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
    const creamM = std(0xf3e6cf, { roughness: 0.98 });
    const band = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 12, 0, Math.PI * 2, Math.PI * 0.3, Math.PI * 0.42), creamM);
    band.scale.set(0.95, 0.93, 1.27);
    band.position.set(0, 0.58, 0);
    w.add(band);
    for (const zz of [-0.3, 0.02, 0.34]) {
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.475, 0.028, 6, 24), std(PALETTE.terracotta, { roughness: 0.95 }));
      stripe.scale.set(0.97, 1.22, 1);
      stripe.position.set(0, 0.585, zz);
      w.add(stripe);
    }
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
    const hatM = std(PALETTE.terracotta, { roughness: 0.85 });
    const coneHat = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.36, 18), hatM);
    coneHat.position.set(0, 0.48, 0.0);
    w.add(coneHat);
    for (const [yy, rr] of [[0.37, 0.132], [0.47, 0.085]]) {
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(rr * 0.98, rr * 1.08, 0.045, 18, 1, true), std(PALETTE.aegeanLight, { roughness: 0.8 }));
      stripe.position.set(0, yy, 0);
      w.add(stripe);
    }
    w.add(ball(0.055, std(PALETTE.lemon, { roughness: 0.8 }), 0, 0.68, 0, 10));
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
    }
    w.rotation.x = -0.14;
    head.add(w);
  }
  const wearIds = Object.keys(wear);

  const shadow = blobShadow(1.05);
  g.add(shadow);

  // Mochi is a petite cat — scaled down a touch so the room and Rin read at the right proportions
  g.scale.setScalar(0.85);

  return {
    group: g, bodyWrap, head, legs, tailSegs, eyes, ears, jaw, tongue, wear, wearIds, bell: null, shadow,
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
  const sweaterDeep = std(0xf25fa0, { roughness: 0.97, map: knitTex });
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
  for (const s of [-1, 1]) {
    const leg = new THREE.Group();
    leg.add(cyl(0.102, 0.086, 0.26, skin, 0, -0.13, 0, 14));                  // thigh
    leg.add(ball(0.086, skin, 0, -0.268, 0.004, 12));                          // knee
    leg.add(cyl(0.09, 0.06, 0.36, legStripe, 0, -0.45, 0.004, 14));            // cosy sock (calf, tapering to the ankle)
    const calf = ball(0.086, legStripe, 0, -0.4, -0.012, 12); calf.scale.set(1, 1.45, 1); leg.add(calf);
    // ribbed cuff at the top of the sock, with a pink stripe just under it
    leg.add(new THREE.Mesh(new THREE.TorusGeometry(0.093, 0.024, 7, 18), legStripe).rotateX(Math.PI / 2).translateY(-0.27));
    leg.add(new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.012, 6, 18), slipperPink).rotateX(Math.PI / 2).translateY(-0.305));
    leg.add(ball(0.064, legStripe, 0, -0.62, 0.0, 12));                        // ankle
    // kitty slipper: rounded fluffy toe, a cuff around the opening, pointy ears and a tiny embroidered face
    const toe = ball(0.105, slipper, 0, -0.675, 0.1, 16); toe.scale.set(1.0, 0.72, 1.55); leg.add(toe);
    leg.add(box(0.2, 0.055, 0.13, slipper, 0, -0.705, 0.04));
    leg.add(box(0.215, 0.045, 0.07, slipperTrim, 0, -0.65, -0.03));
    leg.add(box(0.222, 0.03, 0.03, slipperPink, 0, -0.635, -0.03));
    for (const e of [-1, 1]) {
      const ear = cone(0.04, 0.075, slipper, e * 0.062, -0.6, 0.155, 8);
      ear.rotation.x = 0.25; ear.rotation.z = -e * 0.3;
      leg.add(ear);
      leg.add(ball(0.013, slipperDark, e * 0.035, -0.64, 0.225, 6));           // beady eyes
      leg.add(box(0.05, 0.008, 0.008, slipperDark, e * 0.07, -0.655, 0.205, e * 0.3)); // whiskers
    }
    leg.add(ball(0.014, std(0xfff0a8, { roughness: 0.6 }), 0, -0.65, 0.236, 6)); // button nose
    leg.position.set(s * 0.125, 0.74, 0);
    bodyWrap.add(leg);
    legs.push(leg);
  }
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
  // torso: soft tee with a peter-pan collar and neck, under a chunky cable-knit cardigan
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.235, 0.34, 8, 18), shirt);
  torso.position.set(0, 1.06, 0);
  torso.scale.set(1, 1, 0.86);
  torso.castShadow = true;
  bodyWrap.add(torso);
  bodyWrap.add(cyl(0.072, 0.08, 0.2, skin, 0, 1.44, 0, 14));                     // neck
  for (const s of [-1, 1]) {                                                     // rounded peter-pan collar
    const collar = ball(0.09, shirt, s * 0.085, 1.37, 0.155, 12);
    collar.scale.set(1.15, 0.5, 0.72); collar.rotation.z = s * 0.42; collar.rotation.y = s * 0.25;
    bodyWrap.add(collar);
  }
  for (const s of [-1, 1]) {
    const panel = box(0.17, 0.64, 0.3, sweater, s * 0.215, 1.05, 0.0);
    panel.rotation.z = s * 0.05;
    bodyWrap.add(panel);
    // soft rounded shoulder caps that blend the sleeves into the cardigan
    const shoulder = ball(0.125, sweater, s * 0.225, 1.3, 0.0, 14);
    shoulder.scale.set(0.95, 0.82, 1.28);
    bodyWrap.add(shoulder);
    const backPanel = box(0.24, 0.62, 0.08, sweaterDeep, s * 0.12, 1.06, -0.23);
    bodyWrap.add(backPanel);
    // ribbed placket down the open front, a patch pocket and a rolled hem
    bodyWrap.add(box(0.055, 0.62, 0.05, sweaterDeep, s * 0.155, 1.05, 0.158));
    bodyWrap.add(box(0.2, 0.045, 0.3, sweaterDeep, s * 0.2, 0.745, 0.0));
    const pocket = box(0.115, 0.1, 0.03, sweaterDeep, s * 0.2, 0.86, 0.152);
    pocket.rotation.z = s * -0.05;
    bodyWrap.add(pocket);
  }
  // gold buttons down the right placket, each with a tiny bright catch-light
  for (const y of [0.88, 1.02, 1.16, 1.28]) {
    bodyWrap.add(ball(0.03, gold, 0.155, y, 0.187, 10));
    bodyWrap.add(ball(0.009, std(0xffffff, { emissive: 0xffffff, ei: 0.6, roughness: 0.3 }), 0.148, y + 0.01, 0.214, 6));
  }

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
  bodyWrap.add(neckBow);

  // arms: shoulder pivot -> puffed upper sleeve -> forearm with a ribbed cuff -> mitten hand with thumb
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    const sleeveTop = ball(0.092, sweater, 0, -0.04, 0, 14); sleeveTop.scale.set(1, 0.95, 1); arm.add(sleeveTop);
    arm.add(cyl(0.082, 0.07, 0.3, sweater, 0, -0.15, 0, 14));
    const fore = new THREE.Group();
    fore.position.set(0, -0.3, 0);
    fore.add(cyl(0.07, 0.06, 0.25, sweater, 0, -0.125, 0, 14));
    fore.add(new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.026, 7, 16), sweaterDeep).rotateX(Math.PI / 2).translateY(-0.245));
    // mitten hand: palm, fingertips and a little thumb
    const hand = ball(0.062, skin, 0, -0.3, 0, 12); hand.scale.set(0.9, 1.1, 0.82); fore.add(hand);
    const fingers = ball(0.05, skin, 0, -0.345, 0.008, 10); fingers.scale.set(1.05, 0.95, 0.72); fore.add(fingers);
    const thumb = ball(0.028, skin, -s * 0.048, -0.3, 0.03, 8); thumb.scale.set(0.8, 1.25, 0.8); thumb.rotation.z = -s * 0.5; fore.add(thumb);
    // a bead bracelet in the accessory colour on her right wrist (+x side)
    if (s > 0) {
      fore.add(new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.014, 6, 16), accMat).rotateX(Math.PI / 2).translateY(-0.24));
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
  bun.add(new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.025, 6, 14), accMat).rotateX(Math.PI / 2).translateY(0.2).translateZ(-0.05));
  bun.position.set(0, 0, 0);
  head.add(bun);
  hairStyles.bun = bun;
  // ponytail: a swinging tail of hair at the back, tied with a bandana-coloured scrunchie
  const ponytail = new THREE.Group();
  const ptail = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.3, 6, 12), hair);
  ptail.position.set(0, -0.14, -0.06); ptail.rotation.x = 0.45; ptail.scale.set(1, 1, 0.8);
  ponytail.add(ptail);
  ponytail.add(ball(0.1, hair, 0, 0.06, 0, 12));
  ponytail.add(new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.028, 6, 14), accMat).rotateX(1.1).translateY(0.05).translateZ(-0.03));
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
  pouch.add(new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 12), std(PALETTE.whitewash)).rotateX(Math.PI / 2).translateY(0.1));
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
  phone.add(box(0.06, 0.12, 0.004, std(0xdff2ff, { emissive: 0xbfe4ff, ei: 0.55, roughness: 0.3 }), 0, 0, 0.009));
  phone.position.set(0.02, 1.13, 0.37);
  phone.rotation.set(-0.62, 0.04, 0.12);
  phone.visible = false;
  bodyWrap.add(phone);
  props.phone = phone;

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

  // dust puffs the broom kicks up while she sweeps
  const dust = new THREE.Group();
  for (let i = 0; i < 4; i++) dust.add(ball(0.05, new THREE.MeshBasicMaterial({ color: 0xfff1f7, transparent: true, opacity: 0.4, depthWrite: false }), 0, 0, 0, 8));
  dust.visible = false;
  bodyWrap.add(dust);
  props.dust = dust;

  const shadow = blobShadow(0.75);
  g.add(shadow);

  return { group: g, bodyWrap, head, arms, legs, props, hairStyles, neckBow, acc: { band, glasses, flower, headscarf, sunhat, hoops, bow }, mats: { skin, hair, sweater, sweaterDeep, trousers, legStripe, accMat, accDeep, frameMat, scarfMat } };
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
  bodyWrap.add(new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.026, 8, 20), teeDeep).rotateX(Math.PI / 2).translateY(1.5).translateZ(0.005));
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
    arm.add(new THREE.Mesh(new THREE.TorusGeometry(0.079, 0.016, 6, 16), teeDeep).rotateX(Math.PI / 2).translateY(-0.215));
    const fore = new THREE.Group();
    fore.position.set(0, -0.22, 0);
    fore.add(cyl(0.062, 0.052, 0.3, skin, 0, -0.15, 0, 14));
    fore.add(ball(0.062, skin, 0, -0.01, 0, 10));                                   // elbow
    fore.add(new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 14), teeDeep).rotateX(Math.PI / 2).translateY(-0.275));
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

  const cat = buildCat(CAT_DEFAULT_LOOK);
  cat.group.position.set(0.2, 0, 0.6);
  scene.add(cat.group);

  const danai = buildDanai();
  danai.group.position.set(-2.4, 0, 1.4);
  danai.group.rotation.y = 0.4;
  scene.add(danai.group);

  /* ---- Danny, the day-1 visitor (he only ever comes into the living room), and the placeable
     Kuromi figurine he gives the player. Both live at scene level so they survive room swaps. ---- */
  const danny = buildDanny();
  danny.group.visible = false;
  danny.group.position.set(-2.2, 0, 1.6);
  scene.add(danny.group);
  const figurineHolder = new THREE.Group();
  scene.add(figurineHolder);
  let kuromiSpot = null;          // { room, x, z } where the player put Danny's gift (3D floor coords)
  let placedFigurine = null;      // the mesh currently on show in the room, if any
  // Danny's state machine: 'hidden' | 'enter' | 'play' | 'talk' | 'leave'
  let dannyMode = 'hidden';
  const dannyTarget = new THREE.Vector2(-1.75, 1.0);
  const DANNY_WAIT = { x: -1.75, z: 1.0 };
  const DANNY_DOOR = { x: -4.5, z: 2.9 };
  const DANNY_BOUND = 3.9;
  let dannyWalkPhase = 0;
  let dannyPetAt = 0;             // next time he reaches out to pet Mochi while playing with him
  let dannyPetUntil = 0;          // while > now his hand is busy fussing the cat
  let dannyTalkUntil = 0;         // while > now he has stopped to chat with the player
  let dannyClock = performance.now();   // the animation-frame clock (same timebase as the frame loop's `now`)

  /* Show the placed figurine only in its own room; called from setRoom and after (re)placing it. */
  function syncPlacedFigurine() {
    if (placedFigurine) { figurineHolder.remove(placedFigurine); placedFigurine = null; }
    if (!kuromiSpot || kuromiSpot.room !== currentRoom) return;
    placedFigurine = buildKuromiFigurine(1.75);     // a proper statement figurine, about 0.9 m tall
    placedFigurine.position.set(kuromiSpot.x, 0, kuromiSpot.z);
    placedFigurine.rotation.y = 0.3;
    figurineHolder.add(placedFigurine);
  }

  /* Danny walks in through the pink door, heads for his spot and starts playing with Mochi. */
  function dannyCome() {
    if (dannyMode !== 'hidden' && dannyMode !== 'leave') return false;
    dannyMode = 'enter';
    danny.group.visible = currentRoom === 'living';
    danny.group.position.set(DANNY_DOOR.x - 0.35, 0, DANNY_DOOR.z);
    danny.group.rotation.y = Math.PI / 2;
    dannyTarget.set(DANNY_WAIT.x, DANNY_WAIT.z);
    dannyPetAt = dannyClock + 900;
    dannyPetUntil = 0; dannyTalkUntil = 0;
    dannyWalkPhase = 0;
    return true;
  }

  /* He says goodbye and walks back out through the door; hidden again once he is through it. */
  function dannyLeave() {
    if (dannyMode === 'hidden' || dannyMode === 'leave') return false;
    dannyMode = 'leave';
    dannyTalkUntil = 0;
    dannyTarget.set(DANNY_DOOR.x - 0.25, DANNY_DOOR.z);
    return true;
  }

  /* Stop and wave hello for a couple of seconds when the player clicks him. */
  function dannyTalk(ms = 2400) {
    if (dannyMode === 'hidden' || dannyMode === 'leave') return false;
    dannyMode = 'talk';
    dannyTalkUntil = dannyClock + ms;
    return true;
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
    if (isKitty) m.sweaterDeep.color.set('#ff3d6e'); else m.sweaterDeep.color.set(topC).multiplyScalar(0.72);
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

  function applyPhase() {
    const isNight = phase === 'night';
    const isDusk = phase === 'dusk';
    const isDawn = phase === 'dawn';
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
        const tex = skyTexture(phase);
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
    if (roomData) { roomHolder.remove(roomData.group); disposeGroup(roomData.group); }
    const owned = (id) => state.furniture.includes(id) && !state.stowed.includes(id);
    danaiOwned = owned;
    if (roomName === 'kitchen') roomData = buildKitchen(state, owned);
    else if (roomName === 'bedroom') roomData = buildBedroom(state, owned);
    else if (roomName === 'bathroom') roomData = buildBathroom(state, owned);
    else roomData = buildLiving(state, owned);
    roomHolder.add(roomData.group);
    applyPhase();
    // camera per room: framing centre + orbit reference spot. The camera glides over to the new
    // room (no hard cut) and its look-at point keeps following Rin.
    if (roomName === 'kitchen') { camRoom.set(7.2, 9.0, 10.9); camHome.set(0, 0.55, -0.5); }
    else if (roomName === 'bedroom') { camRoom.set(8.2, 9.4, 10.3); camHome.set(0, 0.65, -0.7); }
    else if (roomName === 'bathroom') { camRoom.set(7.4, 9.1, 10.6); camHome.set(0, 0.55, -0.45); }
    else { camRoom.set(7.7, 9.3, 10.6); camHome.set(0, 0.5, -0.35); }
    // fresh starting spots in the new room
    const spots = {
      living: { cat: [0.15, 0.62], danai: [-2.5, 1.5] },
      kitchen: { cat: [0.9, 2.1], danai: [2.6, 1.5] },
      bedroom: { cat: [-1.0, 1.4], danai: [-3.0, 1.0] },
      bathroom: { cat: [-0.5, 1.5], danai: [0.4, 1.9] },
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
    cat.group.rotation.y = fromCat ? Math.PI / 2 : roomName === 'kitchen' ? Math.PI : roomName === 'bedroom' ? 0.6 : roomName === 'bathroom' ? 0.35 : 0.25;
    catPose = 'idle'; poseUntil = 0;
    catBiz = null; catLastLitter = nowT - 4000; catCall = null; followDanai = false; litterMade = 0;
    danai.group.visible = true;
    danai.group.position.set(fromDoor ? DOOR_SPOT.x : spots.danai[0], 0, fromDoor ? DOOR_SPOT.z : spots.danai[1]);
    danai.group.position.y = 0;
    danai.group.rotation.y = fromDoor ? Math.PI / 2 : roomName === 'kitchen' ? -0.5 : roomName === 'bedroom' ? 0.6 : roomName === 'bathroom' ? 0.1 : 0.4;
    danaiAct = null; danaiLook = null; danaiLastIdle = ''; danaiGo = null;
    destRing.visible = false;
    danaiTarget.set(spots.danai[0], 0, spots.danai[1]);
    danaiNextIdle = nowT + 900;
    danaiRoamAt = nowT + 11000 + Math.random() * 9000;   // she settles in, does a few things here, then may wander on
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
    danny.group.visible = roomName === 'living' && (dannyMode === 'enter' || dannyMode === 'play' || dannyMode === 'talk');
    if (roomName !== 'living' && dannyMode === 'leave') dannyMode = 'hidden';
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

  // the cat toilet in the bathroom: where Mochi stands to use it, and the tray itself
  const TOILET_POS = { x: 3.42, z: 1.95 };
  const TOILET_STAND = { x: 2.9, z: 2.6 };

  // Is (x, z) clear floor where Mochi can potter about without walking through furniture?
  function catSpotOk(x, z) {
    const near = (fx, fz, r) => Math.hypot(x - fx, z - fz) < r;
    if (x < -2.5 && z > 2.0 && z < 3.8) return false;                    // the pink door walkway
    const room = currentRoom || 'living';
    if (room === 'bedroom') {
      if (x > -0.1 && z < 0.55) return false;                           // bed + nightstand
      if (near(-3.65, 1.3, 1.0)) return false;                          // reading nook
      if (near(4.1, 2.45, 0.9)) return false;                           // wardrobe
    } else if (room === 'bathroom') {
      if (z < -2.2) return false;                                       // vanity, tub, basin
      if (near(3.35, 2.25, 1.15)) return false;                         // around the litter tray
      if (near(0.55, -4.0, 0.6)) return false;
      if (near(4.22, -0.95, 0.82)) return false;                        // the bathroom on the right-hand wall
      if (x > 3.35 && z > 3.3) return false;                            // the shower corner
    } else if (room === 'kitchen') {
      if (z < -3.0) return false;                                       // counters and appliances
      if (near(-0.8, 1.5, 0.75)) return false;                          // bowls mat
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
    if (room === 'kitchen') {
      return [
        { name: 'tidy', label: 'wiping the kitchen counter', spot: [-0.35, -2.75], face: [-0.6, -4.0], performMs: 3000, carry: 'rag' },
        { name: 'tidy', label: 'wiping down the stove', spot: [1.55, -2.85], face: [1.5, -3.8], performMs: 2800, carry: 'rag' },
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
        // popping to the bathroom: sit a moment, flush, then wash her hands at the basin
        { name: 'pop', label: 'popping to the bathroom (back in a moment!)', performMs: 3200, chain: [
          { name: 'pop', label: 'popping to the little bathroom (back in a moment!)', spot: [3.9, -0.95], face: [4.25, -0.95], performMs: 3600, sit: true, lift: 0.46 },
          { name: 'flush', label: 'flushing the bathroom', spot: [3.86, -0.8], face: [4.3, -0.85], performMs: 1500 },
          { name: 'hands', label: 'washing her hands at the basin', spot: [2.25, -3.28], face: [1.96, -4.2], performMs: 2600 },
        ] },
        // a quick shower in the new shower stall in the front-right corner
        { name: 'shower', label: 'taking a quick shower (back soon!)', spot: [4.06, 3.86], face: [4.24, 3.64], performMs: 5200 },
        ...((lastState && lastState.needs && lastState.needs.litter < 55) ? [{ name: 'scoop', label: 'scooping the cat toilet', spot: [2.72, 1.5], face: [3.4, 1.85], performMs: 2800, carry: 'rag' }] : []),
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
            { name: 'serve', label: 'carrying dinner to Mochi\'s bowl', spot: [-0.78, 0.7], face: [-1.25, 1.5], performMs: 1700, carry: 'dish' },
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
            { name: 'water', label: 'pouring fresh water for Mochi', spot: [-0.08, 0.76], face: [-0.4, 1.5], performMs: 1550, carry: 'can' },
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
          startDanaiSeq([{ name: 'scoop', label: 'scooping the cat toilet', spot: [2.72, 1.5], face: [3.4, 1.85], performMs: 2800, carry: 'rag' }], true);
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
      if (currentRoom === 'living' && danny.group.visible && (dannyMode === 'enter' || dannyMode === 'play' || dannyMode === 'talk')) {
        list.push({ action: 'visitor-talk', label: 'Danny', icon: 'heart', pos: danny.group.position.clone().add(new THREE.Vector3(0, 1.25, 0)) });
      }
      return list;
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

    /* ---- Danny the visitor: come in, wave hello, go home; he plays with Mochi on his own ---- */
    visitorCome() { return dannyCome(); },
    visitorLeave() { return dannyLeave(); },
    visitorTalk(ms) { return dannyTalk(ms); },
    visitorStatus() {
      if (dannyMode === 'hidden' || dannyMode === 'leave' || currentRoom !== 'living' || !danny.group.visible) return 'hidden';
      return dannyMode;
    },
    visitorScreen() {
      if (currentRoom !== 'living' || !danny.group.visible) return null;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const p = api.project(danny.group.position.clone().add(new THREE.Vector3(0, 1.1, 0)));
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
        if (!doorWalk) { danaiAct = null; danaiLook = null; danaiGo = null; danaiNextIdle = performance.now() + 4200; }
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
      moveCat(-1.25, 2.3, 'walk');
      later(700, () => { catLookAt(-1.25, 1.4); setCatPose('eat', 4200); });
    },

    drink() {
      catPetLockUntil = 0; danceOn = false; danceHoldUntil = performance.now() + 3500;
      moveCat(-0.4, 2.3, 'walk');
      later(650, () => { catLookAt(-0.4, 1.4); setCatPose('drink', 2800); });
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
      if (danny.group.visible) {
        const dannyHit = ray.intersectObject(danny.group, true);
        if (dannyHit.length) return 'danny';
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

    capture(quality = 0.72, maxWidth = 720) {
      try {
        renderer.render(scene, camera);
        const srcW = canvas.width, srcH = canvas.height;
        if (!srcW || !srcH) return '';
        const scale = Math.min(1, maxWidth / srcW);
        const out = document.createElement('canvas');
        out.width = Math.max(1, Math.round(srcW * scale));
        out.height = Math.max(1, Math.round(srcH * scale));
        const g = out.getContext('2d');
        g.drawImage(canvas, 0, 0, out.width, out.height);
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
      view.yaw -= dx * 0.0065;
      view.pitch = clampNum(view.pitch + dy * 0.004, -0.5, 0.55);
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
    view.zoom = clampNum(view.zoom + (e.deltaY > 0 ? 0.08 : -0.08), 0.72, 1.42);
  }, { passive: false });

  function frame(now) {
    // Never let dt go backwards or jump: the follow-camera easing (1 - e^(-k·dt)) and every walk
    // step depend on dt staying in [0, 0.05], even if the clock jumps (tab switch, fake timers).
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    dannyClock = now;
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
    camWant.y = Math.min(camWant.y, WALL_H - 0.15);
    camera.position.lerp(camWant, 1 - Math.exp(-dt * 7.5));
    camera.lookAt(camTarget);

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
    } else if (!chaseActive && !catCarried && roomData && !danaiBusyWithCat && !treatAnim && !doorWalk && !catCall && !catDoor && cat.group.visible && !danceOn && !catOnDesk && now > catIdleNext) {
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
    cat.head.rotation.z = (isSleep ? 0.18 : isHappy ? 0.1 + Math.sin(t * 4) * 0.05 : isMeow ? -0.12 : 0) + Math.sin(t * 0.7) * 0.02;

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

    // eyes blink; contented squint while purring, half-closed while grooming
    blinkTimer -= dt;
    const blinking = blinkTimer < 0.12;
    if (blinkTimer < 0) blinkTimer = 2.6 + Math.random() * 3.4;
    const happySquint = isHappy ? 0.42 + 0.3 * Math.sin(poseT * 2.4) : 1;
    const eyeScale = isSleep ? 0.12 : isGroom ? 0.55 : blinking ? 0.16 : Math.max(0.3, happySquint);
    cat.eyes.forEach((e) => { e.scale.y += (eyeScale - e.scale.y) * 0.35; });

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
      const flatten = isDig ? 0.28 : isSleep ? 0.2 : isPounce ? 0.16 : isGroom ? 0.06 : 0;
      const wantZ = -s * flatten + flick * (i === 0 ? 0.24 : -0.1) + Math.sin(t * 0.8 + i * 2.1) * 0.03;
      const wantY = (p === 'look' ? Math.sin(t * 0.9) * 0.2 : 0) + flick * (i === 0 ? 0.22 : 0.06);
      ear.rotation.z += (wantZ - ear.rotation.z) * 0.14;
      ear.rotation.y += (wantY - ear.rotation.y) * 0.2;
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
    const wantDance = vinylSpin > 0 && currentRoom === 'living' && catCanDance && !doorWalk && !danaiAct && !danaiGo && now >= danceHoldUntil;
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
    } else if (!chaseActive && !catCarried && !treatAnim && roomData && !wantDance) {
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
      : dAct === 'shower' ? 0.05 + Math.sin(t * 2.3) * 0.03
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
      : (dAct === 'story' || dAct === 'read') ? 0.05 : 0;
    danai.bodyWrap.rotation.x += (lean - danai.bodyWrap.rotation.x) * 0.1;
    // head: looks down at her task, up when waving or cheering
    const headPitch = dStride ? 0.02
      : (dAct === 'story' || dAct === 'read') ? 0.3
      : ['pet', 'brush', 'tidy', 'fluff', 'water', 'tuck', 'grab', 'fill'].includes(dAct) ? 0.26
      : ['dishes', 'hands'].includes(dAct) ? 0.34
      : dAct === 'phone' ? 0.36
      : dAct === 'cook' ? 0.3 + Math.sin(t * 0.6) * 0.03
      : dAct === 'pop' ? 0.08
      : dAct === 'flush' ? 0.2
      : dAct === 'shower' ? -0.3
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
    else if (dAct === 'story' || dAct === 'read') { ax0 = -1.15; az0 = 0.22; af0 = -1.25; ax1 = -1.15; az1 = -0.22; af1 = -1.25; }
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
    else if (dAct === 'shower') {
      const s = Math.sin(t * 3.1), s2 = Math.sin(t * 6.2), blend = 0.5 + 0.5 * Math.sin(t * 1.05);
      const lather = -2.0 + s2 * 0.3, scrub = -1.35 - s * 0.35;
      ax0 = scrub * (1 - blend * 0.45) - blend * 0.15; az0 = -0.42 - s2 * 0.2; af0 = -1.35 - s2 * 0.32;
      ax1 = lather * blend + scrub * (1 - blend) * 0.5 - 0.5; az1 = 0.42 + s2 * 0.24; af1 = -1.42 + s2 * 0.3;
    }
    // tiny extra flourishes that layer on top of a running shower: little shoulder shimmy
    if (dAct === 'shower') { const sh = Math.sin(t * 7.7) * 0.07; az0 -= sh; az1 += sh; }
    // dancing with Mochi: both arms up and swaying, like a happy twirl round the rug
    if (danceOn) { const dn = Math.sin(t * 5.2); ax0 = -1.75 + dn * 0.5; az0 = -1.0; af0 = -0.55; ax1 = -1.75 - dn * 0.5; az1 = 1.0; af1 = -0.55; }
    // carrying Mochi: both arms curl in front of her, cradling him against her cardigan
    if (catCarried) { const sway = Math.sin(t * 2.4) * 0.03; ax0 = -0.92 + sway; az0 = 0.42; af0 = -0.82; ax1 = -0.92 - sway; az1 = -0.42; af1 = -0.82; }
    // while she walks with a prop in hand her arms hold it steady
    if (dWalk && dCarry === 'dish') { ax0 = -1.1; ax1 = -1.1; az0 = 0.08; az1 = -0.08; af0 = -0.35; af1 = -0.35; }
    else if (dWalk && dCarry === 'can') { ax1 = -0.3; az1 = 0.16; af1 = -0.25; }
    else if (dWalk && dCarry === 'broom') { ax1 = -0.5; az1 = 0.12; af1 = -0.4; ax0 = -0.35; az0 = -0.2; af0 = -0.5; }
    // reaching for the brass knob and pushing the pink door open (right arm leads)
    if (dDoor > 0.01) {
      const k = dDoor;
      ax1 += (-1.38 - ax1) * k; az1 += (0.1 - az1) * k; af1 += (-0.32 - af1) * k;
      ax0 += (-0.28 - ax0) * k * 0.6;
    }
    const ease = 0.16;
    [[0, ax0, az0, af0], [1, ax1, az1, af1]].forEach(([i, ax, az, af]) => {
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
    danai.props.phone.visible = dAct === 'phone';
    danai.props.pan.visible = dCarry === 'pan';
    danai.props.dust.visible = dAct === 'sweep' || dAct === 'mop';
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
    // her phone in the Kuromi case: held steady with a tiny scroll wobble
    if (dAct === 'phone') {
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

    // ---- Danny the visitor: strolls in from the pink door, keeps Mochi company, waves hello and leaves ----
    if (dannyMode !== 'hidden') {
      if (currentRoom !== 'living') {
        // he only ever visits the living room; if the player wanders off mid-goodbye he slips out quietly
        if (dannyMode === 'leave') dannyMode = 'hidden';
        danny.group.visible = false;
      } else {
        danny.group.visible = true;
        const dp = danny.group.position;
        const cp = cat.group.position;
        const catHere = cat.group.visible && !catCarried && !catDoor && !followDanai && cp.y < 0.5;
        const catUp = catHere && !chaseActive && !treatAnim;
        // decide where he wants to be
        if (dannyMode === 'enter') {
          dannyTarget.set(DANNY_WAIT.x, DANNY_WAIT.z);
          if (Math.hypot(dannyTarget.x - dp.x, dannyTarget.y - dp.z) < 0.1) { dannyMode = 'play'; dannyPetAt = now + 600; }
        } else if (dannyMode === 'leave') {
          dannyTarget.set(DANNY_DOOR.x - 0.35, DANNY_DOOR.z);
        } else if (dannyMode === 'talk') {
          if (now > dannyTalkUntil) dannyMode = 'play';
        } else if (catUp) {
          // play: hover about a step from Mochi, on whichever side Danny is already standing
          const cdx = dp.x - cp.x, cdz = dp.z - cp.z, cl = Math.hypot(cdx, cdz) || 1;
          dannyTarget.set(
            clampNum(cp.x + (cdx / cl) * 0.92, -DANNY_BOUND, DANNY_BOUND),
            clampNum(cp.z + (cdz / cl) * 0.92, -DANNY_BOUND, DANNY_BOUND)
          );
        } else if (catHere) {
          dannyTarget.set(dp.x, dp.z);          // Mochi is up on furniture: wait nearby and watch
        } else {
          dannyTarget.set(DANNY_WAIT.x, DANNY_WAIT.z);
        }
        // petting: every few seconds he reaches down for a fuss, and Mochi stays put and purrs
        const petting = now < dannyPetUntil;
        if (dannyMode === 'play' && catUp && !petting && now > dannyPetAt && Math.hypot(cp.x - dp.x, cp.z - dp.z) < 1.3
          && catPose !== 'sleep' && catPose !== 'eat' && catPose !== 'drink' && catPose !== 'pounce') {
          dannyPetUntil = now + 1700; dannyPetAt = now + 3600 + Math.random() * 1900;
          holdCatForPet(1700);
          catLookAt(dp.x, dp.z);
        }
        // walk towards the target unless busy chatting or fussing the cat
        const busy = dannyMode === 'talk' || petting;
        const tdx = dannyTarget.x - dp.x, tdz = dannyTarget.y - dp.z, tdist = Math.hypot(tdx, tdz);
        let dMove = false;
        let wantYaw = danny.group.rotation.y;
        if (!busy && tdist > 0.07) {
          const speed = dannyMode === 'leave' ? 1.85 : 1.6;
          const step = Math.min(tdist, dt * speed);
          dp.x = clampNum(dp.x + (tdx / tdist) * step, -DANNY_BOUND - 0.5, DANNY_BOUND + 0.5);
          dp.z = clampNum(dp.z + (tdz / tdist) * step, -DANNY_BOUND - 0.5, DANNY_BOUND + 0.5);
          dMove = step > 0.0004;
          dannyWalkPhase += dt * 9.5;
          wantYaw = Math.atan2(tdx, tdz);
        } else if (dannyMode === 'play' && catHere && !petting) {
          wantYaw = Math.atan2(cp.x - dp.x, cp.z - dp.z);     // turn to face Mochi
        } else if (dannyMode === 'talk') {
          wantYaw = 0.25;                                      // turn towards the camera to say hello
        }
        let dyaw = wantYaw - danny.group.rotation.y;
        while (dyaw > Math.PI) dyaw -= Math.PI * 2;
        while (dyaw < -Math.PI) dyaw += Math.PI * 2;
        danny.group.rotation.y += dyaw * Math.min(1, dt * 7);
        dp.y = 0;
        // reaching the door on his way out
        if (dannyMode === 'leave' && tdist < 0.16) { dannyMode = 'hidden'; danny.group.visible = false; }

        // ---- pose: legs stride, body bobs, one arm strokes Mochi or waves hello ----
        danny.legs.forEach((leg, i) => {
          const swing = dMove ? Math.sin(dannyWalkPhase + i * Math.PI) * 0.48 : 0;
          leg.rotation.x += (swing - leg.rotation.x) * 0.22;
        });
        const lean = petting ? 0.36 : dannyMode === 'talk' ? -0.02 : dMove ? 0.06 : 0.08;
        danny.bodyWrap.position.y = (dMove ? Math.abs(Math.sin(dannyWalkPhase)) * 0.028 : 0)
          + Math.sin(t * 1.5) * 0.01 - (petting ? 0.045 : 0);
        danny.bodyWrap.rotation.x += (lean - danny.bodyWrap.rotation.x) * 0.1;
        danny.bodyWrap.rotation.z += (((dMove ? Math.sin(dannyWalkPhase) * 0.025 : 0) + (dannyMode === 'talk' ? Math.sin(t * 1.6) * 0.03 : 0)) - danny.bodyWrap.rotation.z) * 0.1;
        const headPitch = dannyMode === 'talk' ? -0.08 : petting ? 0.24 : (catHere && dannyMode === 'play') ? 0.18 : 0.02;
        danny.head.rotation.x += (headPitch - danny.head.rotation.x) * 0.08;
        danny.head.rotation.y += (((dannyMode === 'talk' ? Math.sin(t * 1.4) * 0.1 : 0)) - danny.head.rotation.y) * 0.08;
        danny.head.rotation.z = Math.sin(t * 0.7) * 0.022 + (dannyMode === 'talk' ? Math.sin(t * 2.4) * 0.03 : 0);
        // arms: [0] = his right (screen left), [1] = his left — whichever is on Mochi's side does the petting
        const armSwing = dMove ? Math.sin(dannyWalkPhase) * 0.4 : 0;
        let ax0 = -armSwing, az0 = -0.1, af0 = -0.16;
        let ax1 = armSwing, az1 = 0.1, af1 = -0.16;
        if (petting) {
          const s = Math.sin(t * 7);
          const petSide = cp.x >= dp.x ? 1 : 0;            // arm on Mochi's side
          if (petSide === 1) { ax1 = -1.08 + s * 0.26; az1 = -0.04; af1 = -0.4 + s * 0.16; ax0 = -0.22; af0 = -0.5; }
          else { ax0 = -1.08 + s * 0.26; az0 = 0.04; af0 = -0.4 + s * 0.16; ax1 = -0.22; af1 = -0.5; }
        } else if (dannyMode === 'talk') {
          ax1 = -2.42; az1 = 0.34 + Math.sin(t * 10) * 0.3; af1 = -0.24;
          ax0 = -0.1; af0 = -0.3;
        } else if (!dMove && dannyMode === 'play') {
          ax0 = Math.sin(t * 0.9) * 0.07; ax1 = -Math.sin(t * 0.9) * 0.07;
        }
        const easeD = 0.16;
        [[danny.arms[0], ax0, az0, af0], [danny.arms[1], ax1, az1, af1]].forEach(([a, ax, az, af]) => {
          a.arm.rotation.x += (ax - a.arm.rotation.x) * easeD;
          a.arm.rotation.z += (az - a.arm.rotation.z) * easeD;
          a.fore.rotation.x += (af - a.fore.rotation.x) * easeD;
        });
      }
    }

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
          const base = (phase === 'night') ? 1.0 : (phase === 'dusk' || phase === 'dawn') ? 0.75 : 0.35;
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
      // the candle flame on the basin flickers softly all the time
      if (dyn.candle) {
        const fl = 0.82 + 0.18 * Math.sin(t * 11.3) + 0.1 * Math.sin(t * 3.7);
        dyn.candle.scale.set(0.8 * fl, 1.5 * (0.9 + 0.2 * Math.sin(t * 7.1)), 0.8 * fl);
        dyn.candle.position.x = Math.sin(t * 5.9) * 0.006;
      }
      if (dyn.olive) dyn.olive.rotation.z = Math.sin(t * 0.9) * 0.012;
      if (dyn.boug) dyn.boug.rotation.z = Math.sin(t * 1.1 + 1) * 0.014;
      if (dyn.fiddle) dyn.fiddle.rotation.z = Math.sin(t * 1.2) * 0.018;
    }

    // toy bob while chasing
    if (chaseActive) {
      toyBob += dt;
      toy.position.set(toyPos.x, toyPos.y + Math.sin(toyBob * 3.4) * 0.08, toyPos.z);
      toy.rotation.y += dt * 1.2;
      toy.rotation.z = Math.sin(toyBob * 2.2) * 0.15;
    }

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);

  return api;
}
