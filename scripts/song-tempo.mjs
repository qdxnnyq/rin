/* Refine the tempo estimate: comb-filter tempogram over the onset envelope, per 8 s window + global,
   printing the top candidates so tempo changes / metrical ambiguity can be judged. */
import { readFileSync } from 'node:fs';
const pcmPath = process.argv[2] || '/tmp/song.pcm';
const SR = Number(process.argv[3] || 11025);
const raw = readFileSync(pcmPath);
const n = Math.floor(raw.length / 2);
const x = new Float32Array(n);
for (let i = 0; i < n; i++) x[i] = raw.readInt16LE(i * 2) / 32768;
const N = 1024, HOP = 128;
const win = new Float32Array(N);
for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1));
const frames = Math.floor((n - N) / HOP);
const fr = SR / HOP;
// log-energy flux in 3 bands (bass <200, mid 200-2000, high >2000) using a simple Goertzel-free band energy via time-domain filters
function bandEnergy(x, lo, hi) {
  // FFT per frame is heavy; do a crude 2-pole bandpass per band using biquad? Simpler: FFT once per frame, reuse.
  return null;
}
// one FFT per frame (N=1024 real) → band energies
const rev = new Uint16Array(N);
for (let i = 0; i < N; i++) { let r = 0, v = i; for (let b = 0; b < 10; b++) { r = (r << 1) | (v & 1); v >>= 1; } rev[i] = r; }
function fft(re, im) {
  for (let i = 0; i < N; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= N; len <<= 1) {
    const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang), half = len >> 1;
    for (let i = 0; i < N; i += len) { let cr = 1, ci = 0; for (let k = 0; k < half; k++) { const a = i + k, b = a + half; const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr; re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti; const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr; } }
  }
}
const B = 64;                       // 64 log-spaced bands 40 Hz..5 kHz
const edges = []; for (let b = 0; b <= B; b++) edges.push(40 * Math.pow(5000 / 40, b / B));
const bands = Array.from({ length: B }, () => new Float32Array(frames));
const re = new Float32Array(N), im = new Float32Array(N);
for (let f = 0; f < frames; f++) {
  const off = f * HOP;
  for (let i = 0; i < N; i++) { re[i] = x[off + i] * win[i]; im[i] = 0; }
  fft(re, im);
  for (let b = 0; b < B; b++) {
    const k0 = Math.max(1, Math.floor(edges[b] * N / SR)), k1 = Math.max(k0 + 1, Math.ceil(edges[b + 1] * N / SR));
    let e = 0; for (let k = k0; k < k1 && k < N / 2; k++) e += re[k] * re[k] + im[k] * im[k];
    bands[b][f] = Math.log(1 + e * 10);
  }
}
const onset = new Float32Array(frames);
for (let b = 0; b < B; b++) for (let f = 1; f < frames; f++) { const d = bands[b][f] - bands[b][f - 1]; if (d > 0) onset[f] += d; }
// remove slow trend
{ const w = Math.round(fr * 0.25); let acc = 0; const pref = new Float32Array(frames + 1); for (let i = 0; i < frames; i++) pref[i + 1] = pref[i] + onset[i]; for (let i = 0; i < frames; i++) { const a = Math.max(0, i - w), c = Math.min(frames, i + w + 1); onset[i] = Math.max(0, onset[i] - (pref[c] - pref[a]) / (c - a) * 0.9); } }

function comb(bpm, f0, f1) {
  const per = 60 / bpm * fr; let s = 0, c = 0;
  for (let p = f0; p < f1; p += per) {
    const i = Math.round(p); let m = 0;
    for (let j = -1; j <= 1; j++) { const q = i + j; if (q >= 0 && q < frames) m = Math.max(m, onset[q]); }
    s += m; c++;
  }
  return s / Math.max(1, c);
}
function top3(f0, f1) {
  const res = [];
  for (let bpm = 60; bpm <= 200; bpm += 0.5) {
    let v = comb(bpm, f0, f1);
    v = v + 0.45 * comb(bpm * 2, f0, f1) + 0.45 * comb(bpm / 2, f0, f1);
    res.push([bpm, v]);
  }
  res.sort((a, b) => b[1] - a[1]);
  const out = [];
  for (const [bpm, v] of res) { if (out.some((o) => Math.abs(o[0] - bpm) < 2.5)) continue; out.push([bpm, +v.toFixed(2)]); if (out.length === 3) break; }
  return out;
}
console.log('global top3', JSON.stringify(top3(0, frames)));
for (let t = 0; t + 8 <= n / SR; t += 6) {
  console.log(`t=${String(t).padStart(3)}s`, JSON.stringify(top3(Math.floor(t * fr), Math.floor((t + 8) * fr))));
}
