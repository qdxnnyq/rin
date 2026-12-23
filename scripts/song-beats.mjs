/* Secret Room band sync — beat grid + per-beat drum/strum accents.
   Usage: node scripts/song-beats.mjs /tmp/song22.pcm 22050 > public/js/bandbeat.js
   (prints a small ES module with the beat grid the game uses to pose Rin, Danny and Noya.) */
import { readFileSync } from 'node:fs';
const SR = Number(process.argv[3] || 22050);
const raw = readFileSync(process.argv[2]);
const n = Math.floor(raw.length / 2);
const x = new Float32Array(n);
for (let i = 0; i < n; i++) x[i] = raw.readInt16LE(i * 2) / 32768;
const dur = n / SR;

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
const binHz = SR / N;
const bandOf = (lo, hi) => [Math.max(1, Math.round(lo / binHz)), Math.min(N / 2 - 1, Math.round(hi / binHz))];
const BANDS = { kick: bandOf(35, 130), snare: bandOf(150, 280), noise: bandOf(2200, 7000), hat: bandOf(7500, 10800), mid: bandOf(250, 2200), all: bandOf(40, 8000) };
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
// local-mean-removed onset envelopes per band
function norm(arr, wsec, k = 1.05) {
  const w = Math.round((SR / HOP) * wsec); const pre = new Float64Array(frames + 1); const out = new Float32Array(frames);
  for (let i = 0; i < frames; i++) pre[i + 1] = pre[i] + arr[i];
  for (let i = 0; i < frames; i++) { const a = Math.max(0, i - w), b = Math.min(frames, i + w + 1); out[i] = Math.max(0, arr[i] - (pre[b] - pre[a]) / (b - a) * k); }
  return out;
}
const on = { all: norm(flux.all, 0.35), mid: norm(flux.mid, 0.35), kick: norm(flux.kick, 0.35), snare: norm(flux.snare, 0.3), noise: norm(flux.noise, 0.3), hat: norm(flux.hat, 0.25) };
// peak-pick strength (max within ±12 ms) — tolerant to phase jitter
function at(arr, t, ms = 14) {
  const p = (t * SR - N / 2) / HOP; const i = Math.round(p); const w = Math.max(1, Math.round(ms / 1000 * SR / HOP)); let m = 0;
  for (let j = -w; j <= w; j++) { const q = i + j; if (q >= 0 && q < frames) m = Math.max(m, arr[q]); }
  return m;
}

// ---------- refine phases & boundary ----------
function comb(arr, bpm, off, t0, t1) {
  const per = 60 / bpm; let s = 0, c = 0;
  for (let t = t0 + (((off - t0) % per) + per) % per; t < t1; t += per) { s += at(arr, t); c++; }
  return s / Math.max(1, c);
}
function refine(bpm0, off0, t0, t1, span = 0.6, steps = 25) {
  let best = -1, bb = bpm0, bo = off0; const per0 = 60 / bpm0;
  for (let i = -steps; i <= steps; i++) {
    const bpm = bpm0 + (i / steps) * span, per = 60 / bpm;
    for (let j = -12; j <= 12; j++) {
      const off = off0 + (j / 12) * 0.05;
      // hold phase at t0 fixed: shift offset to the first beat after t0
      const s = comb(on.all, bpm, off, t0, t1);
      if (s > best) { best = s; bb = bpm; bo = off; }
    }
  }
  return { bpm: bb, off: bo, score: best };
}
// transition scan
const scan = [];
for (let t = 42; t <= 54; t += 0.5) {
  scan.push(`${t}:${comb(on.all, 130, 0.30, t, t + 1).toFixed(1)}/${comb(on.all, 155, 0.125, t, t + 1).toFixed(1)}`);
}
const intro = refine(155, 0.125, 6, 45);
const main = refine(130, 0.30, 49, dur - 1.5, 0.4, 21);
console.error('scan 130/155:', scan.join(' '));
console.error('intro grid', intro, 'main grid', main);

// ---------- helpers to quantise strengths ----------
function q(v, mx) { return Math.max(0, Math.min(9, Math.round((v / mx) * 9))); }
function maxOver(times, arr) { let m = 0; for (const t of times) m = Math.max(m, at(arr, t)); return m; }

// intro (155 bpm): acoustic guitar — eighth-note strum energy + loudness
const introBeats = []; {
  const per = 60 / intro.bpm; const t0 = intro.off; const t1 = 47.2;
  const first = t0 + Math.ceil((5.0 - t0) / per) * per;
  const starts = []; for (let t = first; t < t1; t += per) starts.push(t);
  const strums = starts.map((t) => at(on.all, t));
  const eighths = starts.map((t) => at(on.all, t + per / 2));
  const mxs = Math.max(...strums), mxe = Math.max(...eighths);
  // loudness: RMS energy in the 'all' band, normalised against the loudest section
  starts.forEach((t, i) => {
    let en = 0, c = 0; for (let p = t; p < t + per; p += 0.05) { const f = Math.round((p * SR - N / 2) / HOP); if (f >= 0 && f < frames) { en += energy.all[f]; c++; } }
    introBeats.push([q(strums[i], mxs), q(eighths[i], mxe), Math.round((en / Math.max(1, c)))]);
  });
  intro.first = +starts[0].toFixed(3); intro.period = +(per).toFixed(4);
}
// main (130 bpm): kick / snare / hat / strum-eighth / loudness per beat
const mainBeats = []; {
  const per = 60 / main.bpm; const t0 = main.off; const t1 = dur - 1.2;
  const first = t0 + Math.ceil((48.0 - t0) / per) * per;
  const starts = []; for (let t = first; t < t1; t += per) starts.push(t);
  const kick = [], snare = [], hat = [], strum = [], e8 = [], rms = [];
  for (const t of starts) {
    kick.push(Math.max(at(on.kick, t), at(on.kick, t + per / 2) * 0.35));
    snare.push(Math.max(at(on.snare, t), at(on.noise, t) * 0.85));
    hat.push(Math.max(at(on.hat, t), at(on.hat, t + per / 2) * 0.9));
    strum.push(at(on.mid, t));
    e8.push(Math.max(at(on.mid, t + per / 2), at(on.all, t + per / 2)));
    let en = 0, c = 0; for (let p = t; p < t + per; p += 0.05) { const f = Math.round((p * SR - N / 2) / HOP); if (f >= 0 && f < frames) { en += energy.all[f]; c++; } }
    rms.push(en / Math.max(1, c));
  }
  const med = (a) => { const s = [...a].sort((p, q2) => p - q2); return s[Math.floor(s.length * 0.92)]; };
  const mk = med(kick), msn = med(snare), mh = med(hat), mst = med(strum), me = med(e8), mr = med(rms);
  starts.forEach((t, i) => mainBeats.push([q(kick[i], mk), q(snare[i], msn), q(hat[i], mh), q(strum[i], mst), q(e8[i], me), Math.round((rms[i] / mr) * 9)]));
  main.first = +starts[0].toFixed(3); main.period = +(per).toFixed(4);
}

// intro loudness → 0..9 (main loudness already 0..9)
{ const mx = Math.max(1, ...introBeats.map((b) => b[2])); for (const b of introBeats) b[2] = Math.round((b[2] / mx) * 9); }
const out = {
  duration: +dur.toFixed(2),
  intro: { bpm: +intro.bpm.toFixed(2), first: intro.first, period: intro.period, beats: introBeats },
  main: { bpm: +main.bpm.toFixed(2), first: main.first, period: main.period, beats: mainBeats },
};
console.error('intro beats', introBeats.length, 'main beats', mainBeats.length);
console.error('intro sample', JSON.stringify(introBeats.slice(0, 14)));
console.error('main sample', JSON.stringify(mainBeats.slice(0, 20)));
console.error('main tail', JSON.stringify(mainBeats.slice(-12)));
if (process.argv[4] === '--module') {
  const line = (arr) => arr.map((b) => '[' + b.join(',') + ']').join(',');
  process.stdout.write(`/* =========================================================
   Rin's Cozy Flat — beat map for the Secret Room band song.
   GENERATED by scripts/song-beats.mjs from the bundled mp3; do not hand-edit.
     node scripts/song-beats.mjs /tmp/song22.pcm 22050 --module > public/js/bandbeat.js
   (decode first: ffmpeg -i "uploads/Hello Kitty Acoustic Metal (mp3cut.net).mp3" -ac 1 -ar 22050 -f s16le /tmp/song22.pcm)

   The track has two feels:
     intro — acoustic guitar at ~${out.intro.bpm} BPM (starts at ${out.intro.first}s)
        each beat: [strum, off-beat strum, loudness 0-9]
     main  — the band at exactly ${out.main.bpm} BPM (${out.main.first}s onward, first heavy downbeat at beat 7)
        each beat: [kick, snare, hi-hat, strum, off-beat eighth, loudness 0-9]  (all 0-9)
   ========================================================= */

export const BAND_SONG = {
  src: 'audio/secret-room.mp3',
  duration: ${out.duration},
  intro: { bpm: ${out.intro.bpm}, first: ${out.intro.first}, period: ${out.intro.period}, beats: [${line(out.intro.beats)}] },
  main: { bpm: ${out.main.bpm}, first: ${out.main.first}, period: ${out.main.period}, beats: [${line(out.main.beats)}] },
};

/* Where are we in the song at song time t (seconds)? Returns the current beat, its data and how far
   through the beat we are (0..1), so poses can be driven from audio.currentTime with no drift. */
export function bandAt(t) {
  const M = BAND_SONG.main, I = BAND_SONG.intro;
  if (t >= I.first && t < M.first) {
    const i = Math.min(I.beats.length - 1, Math.max(0, Math.floor((t - I.first) / I.period)));
    const ph = Math.min(1, Math.max(0, (t - I.first - i * I.period) / I.period));
    const b = I.beats[i];
    return { part: 'intro', i, ph, strum: b[0] / 9, off: b[1] / 9, loud: b[2] / 9, kick: 0, snare: 0, hat: 0, bpm: I.bpm };
  }
  if (t < M.first) return { part: 'lull', i: 0, ph: 0, strum: 0, off: 0, loud: 0.15, kick: 0, snare: 0, hat: 0, bpm: M.bpm };
  const i = Math.min(M.beats.length - 1, Math.max(0, Math.floor((t - M.first) / M.period)));
  const ph = Math.min(1, Math.max(0, (t - M.first - i * M.period) / M.period));
  const b = M.beats[i];
  return { part: 'main', i, ph, kick: b[0] / 9, snare: b[1] / 9, hat: b[2] / 9, strum: b[3] / 9, off: b[4] / 9, loud: b[5] / 9, bpm: M.bpm };
}
`);
} else {
  process.stdout.write(JSON.stringify(out));
}
