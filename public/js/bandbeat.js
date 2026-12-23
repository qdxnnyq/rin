/* =========================================================
   Rin's Cozy Flat — Secret Room song timing.
   The track has two feels, measured offline from the mp3 (scripts/song-beats.mjs):
     intro — acoustic guitar at ~154.95 BPM, first beat 5.15 s, 109 beats (to ~47 s)
     main  — the full band at exactly 130.0 BPM, first grid beat 48.30 s, 173 beats (to ~128.1 s);
             the first heavy full-band downbeat is main beat 7 (51.53 s)
   When the song starts the game also analyses the decoded audio in the browser (analyzeBand) to get
   the real accent of every kick, snare, hi-hat and guitar strum, so poses land on the actual hits.
   ========================================================= */

export const BAND_SONG = {
  src: 'audio/secret-room.mp3',
  title: 'Hello Kitty Acoustic Metal',
  duration: 129.2,
  intro: { bpm: 154.95, first: 5.15, period: 60 / 154.95, count: 109 },
  main: { bpm: 130, first: 48.296, period: 60 / 130, count: 173 },
  heavyBeat: 7,          // first full-band downbeat inside main.beats
};

function q9(v, mx) { return Math.max(0, Math.min(9, Math.round((v / (mx || 1)) * 9))); }
function percentile(arr, p) {
  if (!arr.length) return 1;
  const a = Array.from(arr).sort((x, y) => x - y);
  return a[Math.min(a.length - 1, Math.floor(a.length * p))] || 1;
}

/* Analyses a decoded AudioBuffer (any sample rate, mono or stereo).
   Returns { intro: [[strum, off, loud] …], main: [[kick, snare, hat, strum, off, loud] …] } with 0–9 values.
   Returns null when the audio is too short or anything goes wrong (the band still plays, just evenly). */
export function analyzeBand(buffer) {
  try {
    if (!buffer || !buffer.length || buffer.duration < 60) return null;
    const srcRate = buffer.sampleRate;
    const SR = 11025, ratio = srcRate / SR;
    const n = Math.floor(buffer.length / ratio);
    if (n < SR * 60) return null;
    const ch0 = buffer.getChannelData(0);
    const ch1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : null;
    const x = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = Math.floor(i * ratio), b = Math.min(buffer.length, Math.floor((i + 1) * ratio));
      let s = 0, c = 0;
      for (let j = a; j < b; j += 2) { s += ch1 ? (ch0[j] + ch1[j]) * 0.5 : ch0[j]; c++; }
      x[i] = c ? s / c : 0;
    }
    // ---- framing + FFT ----
    const N = 512, HOP = 128, HB = 9;
    const win = new Float32Array(N);
    for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1));
    const rev = new Uint16Array(N);
    for (let i = 0; i < N; i++) { let r = 0, v = i; for (let b = 0; b < HB; b++) { r = (r << 1) | (v & 1); v >>= 1; } rev[i] = r; }
    const half = N >> 1;
    const re = new Float32Array(N), im = new Float32Array(N);
    function fft() {
      for (let i = 0; i < N; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
      for (let len = 2; len <= N; len <<= 1) {
        const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang), h = len >> 1;
        for (let i = 0; i < N; i += len) {
          let cr = 1, ci = 0;
          for (let k = 0; k < h; k++) {
            const a = i + k, b = a + h;
            const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
            re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
            const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
          }
        }
      }
    }
    const frames = Math.floor((n - N) / HOP);
    if (frames < 1000) return null;
    const binHz = SR / N;
    const band = (lo, hi) => [Math.max(1, Math.round(lo / binHz)), Math.min(half - 1, Math.round(hi / binHz))];
    const B = { kick: band(35, 130), snare: band(165, 300), noise: band(1700, 4200), hat: band(4200, 5400), mid: band(250, 2200), all: band(40, 5400) };
    const keys = Object.keys(B);
    const flux = {}; for (const k of keys) flux[k] = new Float32Array(frames);
    let prev = new Float32Array(half), cur = new Float32Array(half);
    const rms = new Float32Array(frames);
    for (let f = 0; f < frames; f++) {
      const off = f * HOP; let e = 0;
      for (let i = 0; i < N; i++) { const s = (x[off + i] || 0) * win[i]; re[i] = s; im[i] = 0; e += s * s; }
      rms[f] = Math.sqrt(e / N); fft();
      cur[0] = 0;
      for (let b = 1; b < half; b++) cur[b] = Math.sqrt(re[b] * re[b] + im[b] * im[b]);
      for (const k of keys) {
        const rg = B[k]; let fl = 0;
        for (let b = rg[0]; b <= rg[1]; b++) { const d = cur[b] - prev[b]; if (d > 0) fl += d; }
        flux[k][f] = fl;
      }
      const tmp = prev; prev = cur; cur = tmp;      // this frame's magnitudes become "prev" for the next one
    }
    // local-mean removed onset envelopes (so quiet verses still register their hits)
    function norm(arr, wsec, k) {
      const w = Math.max(2, Math.round((SR / HOP) * wsec));
      const pre = new Float64Array(frames + 1); const out = new Float32Array(frames);
      for (let i = 0; i < frames; i++) pre[i + 1] = pre[i] + arr[i];
      for (let i = 0; i < frames; i++) {
        const a = Math.max(0, i - w), b = Math.min(frames, i + w + 1);
        out[i] = Math.max(0, arr[i] - ((pre[b] - pre[a]) / (b - a)) * k);
      }
      return out;
    }
    const on = {
      all: norm(flux.all, 0.35, 1.0), mid: norm(flux.mid, 0.35, 1.0), kick: norm(flux.kick, 0.35, 1.0),
      snare: norm(flux.snare, 0.3, 1.0), noise: norm(flux.noise, 0.3, 1.0), hat: norm(flux.hat, 0.25, 1.0),
    };
    const at = (arr, t, ms = 14) => {
      const i = Math.round((t * SR - N / 2) / HOP), w = Math.max(1, Math.round((ms / 1000 * SR) / HOP));
      let m = 0;
      for (let j = -w; j <= w; j++) { const p = i + j; if (p >= 0 && p < frames && arr[p] > m) m = arr[p]; }
      return m;
    };
    const loudAt = (t, dur) => {
      const a = Math.max(0, Math.round((t * SR - N / 2) / HOP)), b = Math.min(frames, Math.round(((t + dur) * SR - N / 2) / HOP));
      let s = 0, c = 0; for (let i = a; i < b; i++) { s += rms[i] * rms[i]; c++; }
      return Math.sqrt(s / Math.max(1, c));
    };
    // ---- intro (acoustic): [strum, off-beat strum, loudness] ----
    const I = BAND_SONG.intro, M = BAND_SONG.main;
    const iStrum = [], iOff = [], iLoud = [];
    for (let i = 0; i < I.count; i++) {
      const t = I.first + i * I.period;
      iStrum.push(at(on.all, t)); iOff.push(at(on.all, t + I.period / 2)); iLoud.push(loudAt(t, I.period));
    }
    const ms = percentile(iStrum, 0.94), mo = percentile(iOff, 0.94), ml = percentile(iLoud, 0.94);
    const intro = iStrum.map((v, i) => [q9(v, ms), q9(iOff[i], mo), Math.max(1, q9(iLoud[i], ml))]);
    // ---- main (band): [kick, snare, hat, strum, off-beat eighth, loudness] ----
    const kK = [], kS = [], kH = [], kT = [], kE = [], kL = [];
    for (let i = 0; i < M.count; i++) {
      const t = M.first + i * M.period;
      kK.push(Math.max(at(on.kick, t), at(on.kick, t + M.period / 2) * 0.35));
      kS.push(Math.max(at(on.snare, t), at(on.noise, t) * 0.85));
      kH.push(Math.max(at(on.hat, t), at(on.hat, t + M.period / 2) * 0.9));
      kT.push(at(on.mid, t));
      kE.push(Math.max(at(on.mid, t + M.period / 2), at(on.all, t + M.period / 2)));
      kL.push(loudAt(t, M.period));
    }
    const mK = percentile(kK, 0.93), mS = percentile(kS, 0.93), mH = percentile(kH, 0.93), mT = percentile(kT, 0.93), mE = percentile(kE, 0.93), mL = percentile(kL, 0.93);
    const main = kK.map((v, i) => [q9(v, mK), q9(kS[i], mS), q9(kH[i], mH), q9(kT[i], mT), q9(kE[i], mE), Math.max(1, q9(kL[i], mL))]);
    return { intro, main };
  } catch (e) {
    return null;
  }
}

/* Where are we in the song at song time t (seconds)?
   Returns the beat index, how far through the beat we are (0..1) and the beat's strengths (0..1). */
export function bandAt(t, map) {
  const I = BAND_SONG.intro, M = BAND_SONG.main;
  if (t >= I.first && t < M.first - 0.25) {
    const i = Math.min(I.count - 1, Math.max(0, Math.floor((t - I.first) / I.period)));
    const ph = Math.min(1, Math.max(0, (t - I.first - i * I.period) / I.period));
    const d = (map && map.intro && map.intro[i]) || [3, 1, 3];
    return { part: 'intro', i, ph, strum: d[0] / 9, off: d[1] / 9, loud: d[2] / 9, kick: 0, snare: 0, hat: 0, bpm: I.bpm };
  }
  const endT = M.first + M.count * M.period;
  if (t >= endT) {
    return { part: 'outro', i: M.count - 1, ph: 1, strum: 0, off: 0, loud: 0.06, kick: 0, snare: 0, hat: 0, bpm: M.bpm };
  }
  if (t < M.first) return { part: 'lull', i: 0, ph: 0, strum: 0.1, off: 0, loud: 0.2, kick: 0, snare: 0, hat: 0, bpm: M.bpm };
  const i = Math.min(M.count - 1, Math.max(0, Math.floor((t - M.first) / M.period)));
  const ph = Math.min(1, Math.max(0, (t - M.first - i * M.period) / M.period));
  const d = (map && map.main && map.main[i]) || [0, 0, 0, 2, 1, 4];
  return { part: 'main', i, ph, kick: d[0] / 9, snare: d[1] / 9, hat: d[2] / 9, strum: d[3] / 9, off: d[4] / 9, loud: d[5] / 9, bpm: M.bpm };
}
