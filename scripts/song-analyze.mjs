/* Offline song analysis for the Secret Room band: reads a 16-bit mono PCM file (decoded with ffmpeg),
   estimates tempo (autocorrelation of spectral flux), the beat grid and the song's section structure,
   and prints a compact JSON summary. Usage: node scripts/song-analyze.mjs /tmp/song.pcm 11025 */
import { readFileSync, writeFileSync } from 'node:fs';

const pcmPath = process.argv[2] || '/tmp/song.pcm';
const SR = Number(process.argv[3] || 11025);
const raw = readFileSync(pcmPath);
const n = Math.floor(raw.length / 2);
const x = new Float32Array(n);
for (let i = 0; i < n; i++) x[i] = raw.readInt16LE(i * 2) / 32768;

// ---- frame-wise features: window 1024, hop 256 (≈23.2 ms at 11025 Hz) ----
const N = 1024, HOP = 256;
const win = new Float32Array(N);
for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1));
const rev = new Uint16Array(N);
for (let i = 0; i < N; i++) { let r = 0, v = i; for (let b = 0; b < 10; b++) { r = (r << 1) | (v & 1); v >>= 1; } rev[i] = r; }

function fftMag(re, im) {
  for (let i = 0; i < N; i++) { const j = rev[i]; if (j > i) { const t = re[i]; re[i] = re[j]; re[j] = t; const u = im[i]; im[i] = im[j]; im[j] = u; } }
  for (let len = 2; len <= N; len <<= 1) {
    const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang), half = len >> 1;
    for (let i = 0; i < N; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < half; k++) {
        const a = i + k, b = a + half;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
      }
    }
  }
}

const frames = Math.floor((n - N) / HOP);
const bins = N / 2;
const fluxLo = new Float32Array(frames), fluxHi = new Float32Array(frames), rms = new Float32Array(frames), cent = new Float32Array(frames);
let prevMag = new Float32Array(bins);
const re = new Float32Array(N), im = new Float32Array(N);
for (let f = 0; f < frames; f++) {
  const off = f * HOP;
  let e = 0;
  for (let i = 0; i < N; i++) { const s = x[off + i] * win[i]; re[i] = s; im[i] = 0; e += s * s; }
  rms[f] = Math.sqrt(e / N);
  fftMag(re, im);
  const mag = new Float32Array(bins);
  let lo = 0, hi = 0, csum = 0, msum = 0;
  for (let b = 1; b < bins; b++) {
    const m = Math.hypot(re[b], im[b]);
    mag[b] = m;
    const d = m - prevMag[b]; if (d > 0) { if (b * SR / N < 180) lo += d; else if (b * SR / N > 2500) hi += d; }
    const fr = b * SR / N; csum += fr * m; msum += m;
  }
  fluxLo[f] = lo; fluxHi[f] = hi; cent[f] = msum > 0 ? csum / msum : 0;
  prevMag = mag;
}
const frameRate = SR / HOP;         // ≈43.07 fps
const tOf = (f) => (f * HOP + N / 2) / SR;

function smooth(a, w) { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) { let s = 0, c = 0; for (let j = -w; j <= w; j++) { const k = i + j; if (k >= 0 && k < a.length) { s += a[k]; c++; } } o[i] = s / c; } return o; }
const onset = new Float32Array(frames);
const sLo = smooth(fluxLo, 2), sHi = smooth(fluxHi, 2);
for (let i = 0; i < frames; i++) onset[i] = sLo[i] + sHi[i] * 1.6;
// local mean subtraction (adaptive threshold)
const adapt = smooth(onset, Math.round(frameRate * 0.5));
for (let i = 0; i < frames; i++) onset[i] = Math.max(0, onset[i] - adapt[i]);

// ---- tempo: autocorrelation of the onset envelope over a time range, with a prior around 120 bpm ----
function tempoOf(f0, f1) {
  const seg = onset.subarray(f0, f1);
  const m = seg.length;
  let best = 0, bestBpm = 0;
  const scores = [];
  for (let lag = Math.round(frameRate * 60 / 200); lag <= Math.round(frameRate * 60 / 55); lag++) {
    let s = 0, c = 0;
    for (let i = 0; i + lag < m; i++) { s += seg[i] * seg[i + lag]; c++; }
    s /= c;
    scores.push([60 * frameRate / lag, s]);
  }
  // harmonic reinforcement: add 2x and 0.5x lag scores
  const get = (bpm) => { const lagf = 60 * frameRate / bpm; const i = Math.round(lagf) - Math.round(frameRate * 60 / 200); return i >= 0 && i < scores.length ? scores[i][1] : 0; };
  for (const [bpm, s] of scores) { const v = s + 0.5 * get(bpm * 2) + 0.5 * get(bpm / 2) + (bpm > 90 && bpm < 160 ? s * 0.15 : 0); if (v > best) { best = v; bestBpm = bpm; } }
  return bestBpm;
}

const totalSec = n / SR;
const globalBpm = tempoOf(0, frames);
// refine: parabolic interpolation on the autocorrelation peak
console.log('duration s', totalSec.toFixed(2), 'frames', frames, 'fps', frameRate.toFixed(2));

// per-8s tempo windows (using 12 s windows stepped by 8 s)
const tempoTimeline = [];
for (let t = 0; t + 12 <= totalSec + 0.01; t += 8) tempoTimeline.push([t, Math.round(tempoOf(Math.floor(t * frameRate), Math.floor((t + 12) * frameRate)))]);
console.log('global BPM guess', Math.round(globalBpm), 'tempo timeline', JSON.stringify(tempoTimeline));

// ---- energy & brightness per second (to find sections) ----
const sec = [];
for (let s = 0; s < Math.ceil(totalSec); s++) {
  let e = 0, c = 0, dHi = 0, dLo = 0, cnt = 0;
  for (let f = Math.floor(s * frameRate); f < Math.min(frames, Math.floor((s + 1) * frameRate)); f++) { e += rms[f] * rms[f]; c += cent[f]; dHi += fluxHi[f]; dLo += fluxLo[f]; cnt++; }
  sec.push({ t: s, db: +(10 * Math.log10(e / Math.max(1, cnt) + 1e-9)).toFixed(1), hi: +(dHi / Math.max(1, cnt)).toFixed(1), lo: +(dLo / Math.max(1, cnt)).toFixed(1), cen: Math.round(c / Math.max(1, cnt)) });
}
console.log('per-second (t:dB:hi:lo:centroid)');
console.log(sec.map((s) => `${s.t}:${s.db}:${s.hi}:${s.lo}:${s.cen}`).join(' '));

// ---- beat grid: find the phase offset that maximises onset energy on a grid at the given bpm ----
function bestPhase(bpm, t0 = 0, t1 = totalSec) {
  const period = 60 / bpm; let best = -1, bestOff = 0;
  for (let k = 0; k < 64; k++) {
    const off = (k / 64) * period; let s = 0, c = 0;
    for (let t = t0 + off; t < t1; t += period) { const f = Math.round(t * frameRate); let m = 0; for (let j = -2; j <= 2; j++) { const q = f + j; if (q >= 0 && q < frames) m = Math.max(m, onset[q]); } s += m; c++; }
    s /= Math.max(1, c);
    if (s > best) { best = s; bestOff = off; }
  }
  return { off: bestOff, score: best };
}
const bpm = Number(process.argv[4] || Math.round(globalBpm));
const ph = bestPhase(bpm);
console.log('using bpm', bpm, 'phase offset', ph.off.toFixed(3));

// per-beat strength at the grid
const period = 60 / bpm; const beats = []; let bi = 0;
for (let t = ph.off; t < totalSec; t += period, bi++) {
  const f = Math.round(t * frameRate); let m = 0, mh = 0, ml = 0;
  for (let j = -2; j <= 2; j++) { const q = f + j; if (q >= 0 && q < frames) { m = Math.max(m, onset[q]); mh = Math.max(mh, fluxHi[q]); ml = Math.max(ml, fluxLo[q]); } }
  beats.push({ i: bi, t: +t.toFixed(3), s: +m.toFixed(1), h: +mh.toFixed(1), l: +ml.toFixed(1) });
}
writeFileSync('/tmp/song_beats.json', JSON.stringify({ bpm, offset: +ph.off.toFixed(4), period: +period.toFixed(4), duration: +totalSec.toFixed(2), beats, sec }, null, 0));
console.log('wrote /tmp/song_beats.json', beats.length, 'beats');
