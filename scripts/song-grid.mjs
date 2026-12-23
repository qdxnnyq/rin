/* Secret Room band sync — offline beat analysis.
   Input: raw 16-bit mono PCM (decoded with ffmpeg, e.g. 22050 Hz).
   Output: JSON on stdout with tempo, beat phase, section list and compact per-beat accents. */
import { readFileSync } from 'node:fs';
const SR = Number(process.argv[3] || 22050);
const raw = readFileSync(process.argv[2]);
const n = Math.floor(raw.length / 2);
const x = new Float32Array(n);
for (let i = 0; i < n; i++) x[i] = raw.readInt16LE(i * 2) / 32768;
const dur = n / SR;

// ---------- FFT ----------
const N = 1024, HOP = 256;
const win = new Float32Array(N);
for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1));
const rev = new Uint16Array(N);
for (let i = 0; i < N; i++) { let r = 0, v = i; for (let b = 0; b < 10; b++) { r = (r << 1) | (v & 1); v >>= 1; } rev[i] = r; }
function fft(re, im) {
  for (let i = 0; i < N; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= N; len <<= 1) {
    const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang), half = len >> 1;
    for (let i = 0; i < N; i += len) { let cr = 1, ci = 0; for (let k = 0; k < half; k++) { const a = i + k, b = a + half; const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr; re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti; const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr; } }
  }
}
const frames = Math.floor((n - N) / HOP);
const fr = SR / HOP;
const binHz = SR / N;
const bandOf = (lo, hi) => [Math.max(1, Math.round(lo / binHz)), Math.min(N / 2 - 1, Math.round(hi / binHz))];
const BANDS = { kick: bandOf(35, 130), snare: bandOf(160, 260), noise: bandOf(2500, 7000), hat: bandOf(7000, 10500), mid: bandOf(250, 2000), all: bandOf(40, 8000) };
const flux = {}, energy = {};
for (const k of Object.keys(BANDS)) { flux[k] = new Float32Array(frames); energy[k] = new Float32Array(frames); }
let prev = new Float32Array(N / 2);
const re = new Float32Array(N), im = new Float32Array(N);
for (let f = 0; f < frames; f++) {
  const off = f * HOP;
  for (let i = 0; i < N; i++) { re[i] = (x[off + i] || 0) * win[i]; im[i] = 0; }
  fft(re, im);
  const mag = new Float32Array(N / 2);
  for (let b = 1; b < N / 2; b++) mag[b] = Math.hypot(re[b], im[b]);
  for (const k of Object.keys(BANDS)) {
    const [b0, b1] = BANDS[k]; let fl = 0, en = 0;
    for (let b = b0; b <= b1; b++) { const d = mag[b] - prev[b]; if (d > 0) fl += d; en += mag[b] * mag[b]; }
    flux[k][f] = fl; energy[k][f] = Math.sqrt(en);
  }
  prev = mag;
}
const tOf = (f) => (f * HOP + N / 2) / SR;
const sampleAt = (arr, t) => { const p = (t * SR - N / 2) / HOP; const i = Math.round(p); let m = 0; for (let j = -2; j <= 2; j++) { const q = i + j; if (q >= 0 && q < frames) m = Math.max(m, arr[q]); } return m; };

// broadband onset envelope with local-mean removal
const onset = new Float32Array(frames);
for (let f = 0; f < frames; f++) onset[f] = flux.all[f] + flux.hat[f] * 0.6 + flux.kick[f] * 0.5;
{
  const w = Math.round(fr * 0.35); const pre = new Float64Array(frames + 1);
  for (let i = 0; i < frames; i++) pre[i + 1] = pre[i] + onset[i];
  for (let i = 0; i < frames; i++) { const a = Math.max(0, i - w), b = Math.min(frames, i + w + 1); onset[i] = Math.max(0, onset[i] - (pre[b] - pre[a]) / (b - a) * 1.05); }
}

// ---------- tempo: comb score for bpm in [60, 180], with 0.25 grid ----------
function combScore(bpm, t0, t1) {
  const per = 60 / bpm; let s = 0, c = 0;
  for (let t = t0; t < t1; t += per) { let m = 0; for (let k = -1; k <= 1; k++) m = Math.max(m, sampleAt(onset, t + k * 6 / 1000)); s += m; c++; }
  return s / Math.max(1, c);
}
function bestPhase(bpm, t0, t1) {
  const per = 60 / bpm; let best = -1, bo = 0;
  for (let k = 0; k < 80; k++) { const off = t0 + (k / 80) * per; const s = combScore(bpm, off, t1); if (s > best) { best = s; bo = off; } }
  return { off: bo, score: best };
}
function topTempos(t0, t1, lo = 100, hi = 170, step = 0.25, K = 4) {
  const res = [];
  for (let bpm = lo; bpm <= hi; bpm += step) {
    const ph = bestPhase(bpm, t0, t1);
    // reward also the half-tempo grid (for robustness) lightly
    res.push([bpm, ph.score, ph.off]);
  }
  const mx = Math.max(...res.map((r) => r[1]));
  res.sort((a, b) => b[1] - a[1]);
  const out = [];
  for (const r of res) { if (out.some((o) => Math.abs(o[0] - r[0]) < 1.5)) continue; out.push(r); if (out.length === K) break; }
  return { out: out.map(([b, s, o]) => [+b.toFixed(2), +(s / mx).toFixed(3), +o.toFixed(3)]), mx };
}
console.log('dur', dur.toFixed(2), 'fps', fr.toFixed(2));
console.log('GLOBAL 100-170:', JSON.stringify(topTempos(0, dur - 2).out));
for (let t = 0; t + 8 <= dur; t += 8) {
  console.log(`win ${String(t).padStart(3)}-${String(t + 8).padStart(3)}`, JSON.stringify(topTempos(t, t + 8, 100, 170, 0.5, 3).out));
}

// ---------- evaluate a candidate (bpm) phase stability across windows ----------
function phaseTrack(bpm, win = 8) {
  const per = 60 / bpm; const rows = [];
  for (let t = 0; t + win <= dur; t += win) {
    const ph = bestPhase(bpm, t, t + win);
    rows.push([t, +(ph.off % per).toFixed(3), +ph.score.toFixed(1)]);
  }
  return rows;
}
for (const bpm of [130, 129.5, 65, 86.6, 153.5, 76.75]) {
  console.log('phase track bpm', bpm, JSON.stringify(phaseTrack(bpm)));
}
