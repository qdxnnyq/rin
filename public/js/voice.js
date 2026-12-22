/* =========================================================
   voice.js — Simlish-style gibberish speech for Rin's Cozy Flat
   ---------------------------------------------------------
   Pure WebAudio synthesis, no audio files and no external resources.
   A line of text becomes a little melody of vowel-ish "syllables": each one is
   two band-passed oscillators (the classic source–filter trick for a vowel
   sound) with a short envelope, a pitch contour and a tiny gap before the next.

   Everything for a phrase is scheduled in one go with ctx.currentTime offsets,
   and every node is tracked so voiceStop() can silence it immediately.

   API (ES module):
     VOICE_PROFILES          — character voice table (pitch, formants, rate, …)
     voiceSpeak(text, opts)  — speak a line; opts = { profile, ctx, dest, volume }
                               returns true when a phrase was scheduled
     voiceStop()             — stop + release whatever is speaking right now
     voiceProfileFor(who)    — profile for a speaker key, name or alias

   The same text (and profile) always produces the same phrase: the "random"
   choices come from a small seeded PRNG, so a line sounds like itself each time.
   ========================================================= */

/* Base vowel-ish formant pairs [F1, F2] in Hz:
   "ah" (open), "eh" (front), "ee" (bright front), "oh" (round), "oo" (dark round). */
const VOWELS = [[800, 1200], [400, 2000], [300, 2300], [500, 1000], [350, 800]];

/* Scale the vowel set to a vocal-tract size (small/high voices > 1, big/deep voices < 1). */
function makeVowels(scale = 1, tint = 1) {
  return VOWELS.map(([f1, f2]) => [Math.round(f1 * scale), Math.round(f2 * scale * tint)]);
}

/* Profile fields:
   base      base pitch in Hz
   range     how far the phrase contour may travel (semitones)
   jitter    per-syllable pitch wobble (± semitones)
   rate      syllables per second
   gain      per-syllable peak before the phrase master (kept modest: master ≤ 0.12)
   q         band-pass "sharpness" of the formant filters
   rough     0..1 growl / flutter (low-rate amplitude wobble)
   breath    0..1 breathy air mixed in with each syllable
   wave      oscillator shapes [body, overtone]
   contour   how melodic the phrase moves on ordinary (non ? / !) lines
   mew       true for small animal chirps: every syllable glides up like a "mew"
   vowels    the formant pairs this character can "say" */
export const VOICE_PROFILES = {
  rin: {
    key: 'rin', name: 'Rin', kind: 'female', base: 330, range: 5.2, jitter: 1.7, rate: 12.4, gain: 0.082, q: 5.4,
    rough: 0, breath: 0.045, wave: ['sawtooth', 'triangle'], contour: 0.9, vowels: makeVowels(1.08, 1.02),
  },
  noya: {
    key: 'noya', name: 'Noya', kind: 'female', base: 290, range: 6.6, jitter: 2.3, rate: 11.8, gain: 0.082, q: 4.6,
    rough: 0.03, breath: 0.07, wave: ['sawtooth', 'triangle'], contour: 1.15, vowels: makeVowels(1.0, 1.0),
  },
  danny: {
    key: 'danny', name: 'Danny', kind: 'male', base: 130, range: 3.8, jitter: 1.2, rate: 10.6, gain: 0.088, q: 4.1,
    rough: 0.07, breath: 0.1, wave: ['sawtooth', 'triangle'], contour: 0.8, vowels: makeVowels(0.86, 0.98),
  },
  harry: {
    key: 'harry', name: 'Harry', kind: 'male', base: 105, range: 2.8, jitter: 1.0, rate: 8.8, gain: 0.094, q: 3.5,
    rough: 0.34, breath: 0.16, wave: ['sawtooth', 'sawtooth'], contour: 0.55, vowels: makeVowels(0.78, 0.95),
  },
  bram: {
    key: 'bram', name: 'Bram', kind: 'male', base: 150, range: 4.2, jitter: 1.4, rate: 10.4, gain: 0.085, q: 4.2,
    rough: 0.1, breath: 0.08, wave: ['sawtooth', 'triangle'], contour: 0.8, vowels: makeVowels(0.9, 1.0),
  },
  greta: {
    key: 'greta', name: 'Greta', kind: 'female', base: 240, range: 4.2, jitter: 1.6, rate: 10.2, gain: 0.084, q: 4.4,
    rough: 0.12, breath: 0.1, wave: ['sawtooth', 'triangle'], contour: 0.75, vowels: makeVowels(0.97, 1.0),
  },
  tank: {
    key: 'tank', name: 'Tank', kind: 'male', base: 90, range: 3.0, jitter: 1.0, rate: 9.0, gain: 0.098, q: 3.1,
    rough: 0.22, breath: 0.12, wave: ['sawtooth', 'sawtooth'], contour: 0.6, vowels: makeVowels(0.72, 0.95),
  },
  callum: {
    key: 'callum', name: 'Callum', kind: 'male', base: 145, range: 4.8, jitter: 2.0, rate: 11.0, gain: 0.084, q: 4.3,
    rough: 0.06, breath: 0.07, wave: ['sawtooth', 'triangle'], contour: 0.95, vowels: makeVowels(0.88, 1.03),
  },
  winnie: {
    key: 'winnie', name: 'Winnie', kind: 'female', base: 370, range: 5.6, jitter: 2.2, rate: 13.0, gain: 0.074, q: 6.0,
    rough: 0.02, breath: 0.06, wave: ['sawtooth', 'triangle'], contour: 1.0, vowels: makeVowels(1.15, 1.06),
  },
  marv: {
    key: 'marv', name: 'Marv', kind: 'male', base: 120, range: 4.8, jitter: 2.5, rate: 10.4, gain: 0.07, q: 7.0,
    rough: 0.14, breath: 0.2, wave: ['sawtooth', 'sawtooth'], contour: 0.9, vowels: makeVowels(0.83, 1.1),
  },
  priya: {
    key: 'priya', name: 'Priya', kind: 'female', base: 320, range: 4.6, jitter: 1.8, rate: 12.0, gain: 0.08, q: 5.3,
    rough: 0.02, breath: 0.05, wave: ['sawtooth', 'triangle'], contour: 0.85, vowels: makeVowels(1.04, 1.04),
  },
  mochi: {
    key: 'mochi', name: 'Mochi', kind: 'pet', base: 620, range: 3.5, jitter: 2.4, rate: 7.6, gain: 0.072, q: 4.8,
    rough: 0.02, breath: 0.035, wave: ['triangle', 'sine'], contour: 0.6, mew: true,
    vowels: [[950, 2500], [1250, 2900], [820, 2200], [1100, 2700], [700, 1900]],
  },
};

/* Speaker keys / names / pet names → profile key. Longest aliases first for substring matching. */
const ALIASES = [
  ['mochi', 'mochi'], ['kitty', 'mochi'], ['kitten', 'mochi'], ['cat', 'mochi'], ['pet', 'mochi'], ['animal', 'mochi'], ['chirp', 'mochi'],
  ['biscuit', 'mochi'], ['zippy', 'mochi'], ['gravy', 'mochi'], ['peggy', 'mochi'], ['bandit', 'mochi'], ['snappy', 'mochi'],
  ['sprout', 'mochi'], ['tornado', 'mochi'], ['mango', 'mochi'], ['boo', 'mochi'],
  ['danai', 'rin'], ['rin', 'rin'],
  ['noya', 'noya'], ['danny', 'danny'], ['daniel', 'danny'],
  ['harry', 'harry'], ['bram', 'bram'], ['greta', 'greta'], ['tank', 'tank'], ['callum', 'callum'],
  ['winnie', 'winnie'], ['marv', 'marv'], ['priya', 'priya'],
  ['robber', 'marv'], ['mugger', 'marv'], ['thief', 'marv'],
];

/** Profile for a speaker key or display name ("Danny", "danny", "Danny (neighbour)", "mochi", "Danai"…). Never null. */
export function voiceProfileFor(nameOrKey) {
  const raw = String(nameOrKey == null ? '' : nameOrKey).toLowerCase().replace(/[^a-z]/g, '');
  if (!raw) return VOICE_PROFILES.rin;
  if (VOICE_PROFILES[raw]) return VOICE_PROFILES[raw];
  for (const [alias, key] of ALIASES) if (raw === alias) return VOICE_PROFILES[key];
  for (const [alias, key] of ALIASES) if (alias.length >= 4 && raw.includes(alias)) return VOICE_PROFILES[key];
  return VOICE_PROFILES.rin;
}

/* ---------------- helpers ---------------- */

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const semi = (hz, n) => hz * Math.pow(2, n / 12);
const r2 = (v) => Math.round(v * 100) / 100;            // tidy filter / frequency values

/* Small deterministic string hash + PRNG (mulberry32), so the same line sounds the same every time. */
function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rngFrom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ldquo: '\u201c', rdquo: '\u201d', lsquo: '\u2018',
  rsquo: '\u2019', hellip: '\u2026', mdash: '\u2014', ndash: '\u2013', hearts: '\u2665', copy: '\u00a9',
};

/** Markup / entities → plain words (so "<b>Danny:</b> &ldquo;Hi!&rdquo;" becomes "Danny: “Hi!”"). */
function plainText(input) {
  return String(input == null ? '' : input)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
      if (e[0] === '#') {
        const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : ' ';
      }
      const named = ENTITIES[e.toLowerCase()];
      return named === undefined ? ' ' : named;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

/* ---------------- active phrase bookkeeping ---------------- */

const active = new Set();      // every node of the current phrase, so voiceStop() can release it
let ownCtx = null;             // fallback AudioContext when the caller does not pass one

function track(node) { active.add(node); return node; }

/** Stop and release everything that is speaking right now, and any delayed phrase queued by the caller. */
export function voiceStop() {
  for (const node of active) {
    try { if (typeof node.stop === 'function') node.stop(0); } catch (e) { /* already stopped */ }
    try { node.disconnect(); } catch (e) { /* already gone */ }
  }
  active.clear();
}

function resolveCtx(ctx, dest) {
  if (ctx && typeof ctx.createOscillator === 'function') return ctx;
  if (dest && dest.context && typeof dest.context.createOscillator === 'function') return dest.context;
  try {
    if (!ownCtx) {
      const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
      if (AC) ownCtx = new AC();
    }
    return ownCtx;
  } catch (e) { ownCtx = null; return null; }
}

function resolveProfile(profile) {
  if (profile && typeof profile === 'object' && profile.base) {
    const base = VOICE_PROFILES[profile.key] || VOICE_PROFILES.rin;
    return { ...base, ...profile, key: profile.key || base.key };
  }
  return voiceProfileFor(profile);
}

/* ---------------- the synthesizer ---------------- */

/**
 * Speak a line of gibberish.
 * @param {string} text  the dialogue line (HTML is stripped; only the first ~90 characters shape a phrase)
 * @param {object} [opts]
 * @param {string|object} [opts.profile]  profile key, speaker name/key, or a profile object
 * @param {AudioContext}  [opts.ctx]      an existing AudioContext (the game passes its own)
 * @param {AudioNode}     [opts.dest]     where to connect (the game passes its `sfx` gain bus)
 * @param {number}        [opts.volume]   0..2 extra multiplier on top of the profile gain (default 1)
 * @returns {boolean} true when a phrase was scheduled
 */
export function voiceSpeak(text, opts = {}) {
  try {
    if (active.size) voiceStop();

    const plain = plainText(text);
    if (!plain) return false;
    const profile = resolveProfile(opts.profile);
    const ctx = resolveCtx(opts.ctx, opts.dest);
    if (!ctx) return false;
    const dest = (opts.dest && typeof opts.dest.connect === 'function') ? opts.dest : ctx.destination;
    if (!dest) return false;
    if (ctx.state === 'suspended') {
      try { const p = ctx.resume(); if (p && typeof p.catch === 'function') p.catch(() => {}); } catch (e) { /* stays silent */ }
    }

    const rawVol = Number(opts.volume);
    const vol = clamp(Number.isFinite(rawVol) ? rawVol : 1, 0, 2);
    if (vol <= 0.01) return false;

    /* ---- phrase shape: deterministic from the line + profile ---- */
    const rnd = rngFrom(hashStr(profile.key + '|' + plain));
    const line = plain.slice(0, 90);
    const tail = /([?!])[\s"'”’)\]]*$/.exec(plain);
    const punct = tail ? tail[1] : '';

    const base = clamp(Number(profile.base) || 200, 60, 900);
    const rate = clamp(Number(profile.rate) || 11, 6, 14);
    const step = 1 / rate;
    const maxTotal = 2.2;
    const letters = line.replace(/[^A-Za-z0-9\u00C0-\u024F]/g, '').length || line.length;
    let count = Math.round(clamp(letters / 2.7, 2, 12));
    count = Math.max(1, Math.min(count, Math.floor(maxTotal / step)));

    const contour = Number.isFinite(profile.contour) ? profile.contour : 0.85;
    let startSemi, endSemi, arc;
    if (profile.mew) { startSemi = -2; endSemi = 4; arc = 2.5; }
    else if (punct === '?') { startSemi = -1 + rnd() * 1.5; endSemi = 4 + rnd() * 3.2; arc = -1.2; }   // rising question
    else if (punct === '!') { startSemi = 1.5 + rnd() * 2.2; endSemi = -4.2 - rnd() * 1.6; arc = 1.4; }   // emphatic fall
    else { startSemi = (rnd() * 3 - 1.2) * contour; endSemi = (rnd() * 4 - 2.6) * contour; arc = (rnd() * 2 - 1) * 0.8; }

    const vowels = Array.isArray(profile.vowels) && profile.vowels.length ? profile.vowels : VOWELS;
    const jitter = Math.max(0, Number(profile.jitter) || 0);
    const q = Math.max(0.6, Number(profile.q) || 4);
    const rough = clamp(Number(profile.rough) || 0, 0, 1);
    const breath = clamp(Number(profile.breath) || 0, 0, 1);
    const waves = Array.isArray(profile.wave) ? profile.wave : ['sawtooth', 'triangle'];
    const syllGain = clamp(Number(profile.gain) || 0.08, 0.01, 0.12);

    /* ---- one master gain for the phrase: this is what keeps the voice under the music ---- */
    const master = track(ctx.createGain());
    const peak = Math.min(0.12, syllGain * 1.2 * vol);         // the phrase master: hard ceiling 0.12 before the sfx bus
    const t0 = ctx.currentTime + 0.03;
    const total = count * step + 0.06;
    master.gain.setValueAtTime(0.0001, t0);
    master.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t0 + 0.02);
    master.gain.setValueAtTime(Math.max(0.0002, peak), t0 + Math.max(0.03, total - 0.07));
    master.gain.exponentialRampToValueAtTime(0.0001, t0 + total);
    master.connect(dest);

    /* Shared breath-noise buffer for this phrase (only built when the profile is breathy). */
    let noiseBuf = null;
    if (breath > 0.01) {
      try {
        const n = Math.max(64, Math.floor(ctx.sampleRate * 0.35));
        noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        const nr = rngFrom(hashStr('breath|' + plain));
        for (let i = 0; i < n; i++) d[i] = nr() * 2 - 1;
      } catch (e) { noiseBuf = null; }
    }

    /* ---- schedule every syllable at once ---- */
    let prevF = base;
    for (let i = 0; i < count; i++) {
      const u = count === 1 ? 0 : i / (count - 1);
      const at = t0 + i * step + (rnd() * 0.22 - 0.14) * step;            // tiny, human-ish timing slack
      const syllDur = step * (0.74 + rnd() * 0.16) * (profile.mew ? 0.9 : 1);

      // pitch: phrase contour + per-syllable wobble + a small lift on every third syllable (word-ish stress)
      const wobble = (rnd() * 2 - 1) * jitter;
      const stress = (i % 3 === 0 ? 0.5 + rnd() * 0.9 : 0) * (profile.mew ? 0 : 1);
      const target = base * Math.pow(2, (startSemi + (endSemi - startSemi) * u + Math.sin(Math.PI * u) * arc + wobble + stress) / 12);
      const f0 = clamp(i === 0 ? target : prevF * 0.45 + target * 0.55, 45, 1400);
      prevF = target;
      // glide: questions scoop up at the end, "mew" chirps rise through each syllable, otherwise a soft fall
      let glide;
      if (profile.mew) glide = semi(f0, 6 + rnd() * 5);
      else if (punct === '?' && u > 0.55) glide = semi(f0, 1.5 + rnd() * 2.2);
      else glide = semi(f0, -(0.6 + rnd() * 1.4));
      const fPeak = f0 + (glide - f0) * 0.7;

      // vowel: deterministic pick, with a little size variation per syllable (same vowel never sounds stamped)
      const v = vowels[Math.floor(rnd() * vowels.length) % vowels.length];
      const size = 0.94 + rnd() * 0.12;
      const f1 = clamp(v[0] * size, 130, 1600);
      const f2 = clamp(Math.max(v[1] * size, f1 * 1.8), 600, 4200);

      // envelope — the syllable's own peak stays around 0.6–0.86; the phrase master sets the real level
      const env = track(ctx.createGain());
      const amp = 0.62 + rnd() * 0.22;
      const attack = Math.min(0.024, syllDur * 0.28);
      env.gain.setValueAtTime(0.0001, at);
      env.gain.exponentialRampToValueAtTime(amp, at + attack);
      env.gain.setValueAtTime(amp, at + Math.max(attack + 0.01, syllDur * 0.42));
      env.gain.exponentialRampToValueAtTime(0.0001, at + syllDur);
      env.connect(master);

      // two "formant" band-passes → env: [F1 body, F2 overtone]. A band-pass throws most of a sawtooth's
      // energy away, so the gains after the filters make the vowel up to a useful level again.
      const mkFormant = (freq, qv, gainVal) => {
        const bp = track(ctx.createBiquadFilter());
        bp.type = 'bandpass'; bp.frequency.setValueAtTime(r2(freq), at); bp.Q.setValueAtTime(qv, at);
        const gg = track(ctx.createGain()); gg.gain.setValueAtTime(gainVal, at);
        bp.connect(gg).connect(env);
        return bp;
      };
      const f1p = mkFormant(f1, q * 0.85, 3.2);
      const f2p = mkFormant(f2, (q * 1.25) + (profile.mew ? 1.5 : 0), profile.mew ? 2.2 : 1.7);

      // body oscillator → F1, overtone oscillator → F2 (a hair sharp, like a real second resonance)
      const mkOsc = (type, freq, glideTo, detune, out) => {
        const o = track(ctx.createOscillator());
        o.type = type;
        try { o.detune.setValueAtTime(detune, at); } catch (e) { /* older engines: ignore */ }
        o.frequency.setValueAtTime(r2(freq), at);
        o.frequency.exponentialRampToValueAtTime(r2(Math.max(30, glideTo)), at + syllDur * 0.9);
        o.connect(out);
        o.start(at); o.stop(at + syllDur + 0.03);
        return o;
      };
      mkOsc(waves[0] || 'sawtooth', f0, glide, 0, f1p);
      mkOsc(waves[1] || 'triangle', f0 * 2.0, glide * 2.0, 6, f2p);
      if (!profile.mew) mkOsc('triangle', f0 * 0.5, glide * 0.5, -5, f1p);   // quiet sub-octave for chest/warmth (f1p gain is modest, so this stays subtle)

      // breathy air on the upper formant
      if (noiseBuf) {
        try {
          const src = track(ctx.createBufferSource());
          src.buffer = noiseBuf; src.loop = true;
          const nb = track(ctx.createBiquadFilter());
          nb.type = 'bandpass'; nb.frequency.setValueAtTime(r2(f2 * 1.25), at); nb.Q.setValueAtTime(1.4, at);
          const ng = track(ctx.createGain());
          ng.gain.setValueAtTime(breath * amp * 0.9, at);
          src.connect(nb).connect(ng).connect(env);
          src.start(at, rnd() * 0.2); src.stop(at + syllDur + 0.03);
        } catch (e) { /* breath is optional */ }
      }

      // gruff flutter: a low-rate wobble on the syllable envelope
      if (rough > 0.04 && !profile.mew) {
        try {
          const lfo = track(ctx.createOscillator());
          lfo.type = 'sine';
          lfo.frequency.setValueAtTime(24 + rough * 26 + rnd() * 5, at);
          const lg = track(ctx.createGain());
          lg.gain.setValueAtTime(amp * rough * 0.42, at);
          lfo.connect(lg).connect(env.gain);
          lfo.start(at); lfo.stop(at + syllDur + 0.03);
        } catch (e) { /* roughness is optional */ }
      }
    }
    return true;
  } catch (e) {
    // Audio is a nice-to-have: never let a missing / grumpy AudioContext break the game.
    try { voiceStop(); } catch (e2) { /* ignore */ }
    return false;
  }
}

export default { VOICE_PROFILES, voiceSpeak, voiceStop, voiceProfileFor };
