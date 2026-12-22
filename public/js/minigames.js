/* =========================================================
   Rin's Cozy Flat — mini-games (litter scoop, bubble bath, Kuromi memory match)
   Exports: startScoopGame, startBathGame, startKittyMatchGame (Kuromi Match), closeMiniGame
   Self-contained apart from one local import: the game's official Mochi
   illustration, catSvg() from ./art.js, used by the bubble-bath scene.
   No network. Kuromi Match adds optional, very soft WebAudio blips (no files).
   Each game mounts its own overlay on <body> and removes it on close.
   Styles live in css/minigames.css (all classes prefixed mg-).
   ========================================================= */

import { catSvg } from './art.js';

let activeGame = null;
let gameSeq = 0;

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const r3 = (v) => Math.round(v * 1000) / 1000;

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function notify(onFinish, result) {
  if (typeof onFinish === 'function') onFinish(result);
}

/* ---------------- shared overlay plumbing ---------------- */

function buildOverlay({ kind, eyebrow, title, instr }) {
  const id = `mgTitle${++gameSeq}`;
  const root = document.createElement('div');
  root.className = `mg-overlay mg-${kind}`;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', id);
  root.innerHTML = `
    <div class="mg-card" tabindex="-1">
      <div class="mg-head">
        <div class="mg-head-copy">
          <p class="mg-eyebrow">${eyebrow}</p>
          <h2 class="mg-title" id="${id}">${title}</h2>
        </div>
        <button class="mg-close" type="button" aria-label="Close ${title}"><span class="mg-sr">Close</span></button>
      </div>
      <p class="mg-instr">${instr}</p>
      <div class="mg-body"></div>
    </div>`;
  return {
    root,
    card: root.querySelector('.mg-card'),
    body: root.querySelector('.mg-body'),
    closeBtn: root.querySelector('.mg-close'),
  };
}

function mountGame(game) {
  game._prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  game._prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;

  game._onKey = (e) => {
    if (activeGame !== game) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      game.cancel();
      return;
    }
    if (e.key === 'Tab') {
      const focusables = Array.from(
        game.root.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')
      ).filter((el) => el.getClientRects().length > 0);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const cur = document.activeElement;
      if (e.shiftKey) {
        if (!focusables.includes(cur)) { e.preventDefault(); last.focus(); }
      } else if (cur === last) {
        e.preventDefault(); first.focus();
      }
    }
  };
  window.addEventListener('keydown', game._onKey, true);

  document.body.appendChild(game.root);
  activeGame = game;
  requestAnimationFrame(() => {
    if (!game._finished && !game._tornDown && document.contains(game.card)) {
      try { game.card.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    }
  });
}

function teardown(game) {
  if (game._tornDown) return;
  game._tornDown = true;
  window.removeEventListener('keydown', game._onKey, true);
  try { if (typeof game._cleanup === 'function') game._cleanup(); } catch (err) { console.error(err); }
  if (game.root && game.root.parentNode) game.root.parentNode.removeChild(game.root);
  if (activeGame === game) activeGame = null;
  document.body.style.overflow = game._prevOverflow || '';
  if (game._prevFocus && document.contains(game._prevFocus)) {
    try { game._prevFocus.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
  }
}

/* ---------------- 1. Scoop the litter tray ---------------- */

const CLUMP_SVG = `<svg viewBox="0 0 64 48" focusable="false" aria-hidden="true">
  <ellipse cx="32" cy="41" rx="22" ry="5.5" fill="rgba(90,47,74,0.22)"/>
  <path d="M10 35 Q5 25 15 20 Q17 10 29 12 Q37 4 46 12 Q58 13 54 25 Q61 33 49 38 Q37 45 24 40 Q14 42 10 35 Z" fill="#c39aa6" stroke="#7a5566" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="M19 25 Q23 19 30 21" fill="none" stroke="#e6c6ce" stroke-width="3" stroke-linecap="round"/>
  <circle cx="38" cy="26" r="4.2" fill="#8f6878"/>
  <circle cx="45" cy="34" r="2.8" fill="#8f6878"/>
  <circle cx="26" cy="34" r="2.2" fill="#8f6878"/>
</svg>`;

// Scoop-the-litter economy: every round starts with 8 scoops; each clump found adds 3 more.
const TRIES_START = 8;
const TRIES_PER_FIND = 3;
// Below this many scoops left the counter switches to its "low" look.
const TRIES_LOW = 2;
// Perfect trays earn a base tip of 3 coins plus up to 2 more for scoops saved.
const TIP_BASE = 3;
const TIP_MAX_EXTRA = 2;

export function startScoopGame({ litter = 80, onFinish } = {}) {
  closeMiniGame();

  const litterNum = Number(litter);
  const litterVal = clamp(Number.isFinite(litterNum) ? litterNum : 80, 0, 100);
  const COLS = 6;
  const ROWS = 4;
  const TILE_COUNT = COLS * ROWS;
  // Dirtier tray (low litter) hides more clumps: 4 at 100 litter up to 9 at 0 litter.
  const totalClumps = clamp(Math.round(4 + (1 - litterVal / 100) * 5), 4, 10);

  const order = shuffle(Array.from({ length: TILE_COUNT }, (_, i) => i));
  const clumpTiles = new Set(order.slice(0, totalClumps));
  const dug = new Set();
  let found = 0;
  let triesLeft = TRIES_START;

  const ui = buildOverlay({
    kind: 'scoop',
    eyebrow: 'Mini-game · Chore day',
    title: 'Scoop the Litter Tray',
    instr: `Mochi buried ${totalClumps} clumps in the tray. You start with ${TRIES_START} scoops — every tile you dig costs 1 scoop, and every clump you find adds +${TRIES_PER_FIND} more. Dig out every clump for a perfectly clean tray and a bigger treat-coin tip!`,
  });

  const game = {
    root: ui.root,
    card: ui.card,
    _finished: false,
    _tornDown: false,
    _cleanup: null,
  };

  ui.body.innerHTML = `
    <div class="mg-scoop-board" role="group" aria-label="Litter tray, ${COLS} by ${ROWS} sand tiles">
      ${Array.from({ length: TILE_COUNT }, (_, i) => `
        <button class="mg-tile" type="button" data-tile="${i}" aria-label="Sand tile ${i + 1}">
          <span class="mg-sand" aria-hidden="true"></span>
          <span class="mg-hole" aria-hidden="true"></span>
          <span class="mg-clump" aria-hidden="true">${CLUMP_SVG}</span>
          <span class="mg-plus" aria-hidden="true">+1</span>
        </button>`).join('')}
    </div>
    <p class="mg-progress" role="status" aria-live="polite"><span class="mg-progress-main">Clumps found: 0 / ${totalClumps}</span><span class="mg-progress-tries">Scoops left: ${TRIES_START}</span></p>
    <div class="mg-actions">
      <button class="mg-btn mg-btn-primary mg-done" type="button" disabled>Done</button>
    </div>
    <p class="mg-hint">Start with ${TRIES_START} scoops; each tap uses 1, and every clump you find adds +${TRIES_PER_FIND} more.</p>`;

  const board = ui.body.querySelector('.mg-scoop-board');
  const tiles = Array.from(ui.body.querySelectorAll('.mg-tile'));
  const progressEl = ui.body.querySelector('.mg-progress');
  const progressMainEl = ui.body.querySelector('.mg-progress-main');
  const progressTriesEl = ui.body.querySelector('.mg-progress-tries');
  const doneBtn = ui.body.querySelector('.mg-done');
  const hintEl = ui.body.querySelector('.mg-hint');

  // Round state is derived from found / triesLeft:
  //   allFound  → every clump is out, tray is perfect.
  //   exhausted → scoops ran out while clumps are still buried.
  // Either way the round is over: the board locks and Done becomes available.
  const isAllFound = () => found >= totalClumps;
  const isExhausted = () => found < totalClumps && triesLeft <= 0;
  const isRoundOver = () => isAllFound() || isExhausted();

  const updateUI = () => {
    const allFound = isAllFound();
    const exhausted = isExhausted();
    const roundOver = allFound || exhausted;
    const low = !roundOver && triesLeft <= TRIES_LOW;

    progressMainEl.textContent = `Clumps found: ${found} / ${totalClumps}`;
    progressTriesEl.textContent = `Scoops left: ${triesLeft}`;
    progressTriesEl.classList.toggle('is-low', low);
    progressEl.classList.toggle('is-low', low);
    progressEl.classList.toggle('is-over', roundOver);

    // Nothing left to dig once every clump is out or the scoops are gone.
    board.classList.toggle('is-over', roundOver);
    tiles.forEach((tile) => { tile.disabled = roundOver; });

    doneBtn.disabled = !roundOver;
    doneBtn.classList.toggle('is-ready', roundOver);
    doneBtn.classList.toggle('is-partial', exhausted);

    if (allFound) {
      doneBtn.textContent = 'Done — all clean!';
      hintEl.textContent = 'Every clump is out — the tray is fresh and clean! Tap Done to collect your treat coins.';
    } else if (exhausted) {
      doneBtn.textContent = 'Done';
      hintEl.textContent = "Out of scoops — the tray isn't perfectly clean yet. Tap Done to finish.";
    } else {
      doneBtn.textContent = 'Done';
      const left = totalClumps - found;
      hintEl.textContent = `Start with ${TRIES_START} scoops; each tap uses 1, and every clump you find adds +${TRIES_PER_FIND} more. ${left} clump${left === 1 ? ' is' : 's are'} still buried — find them all for the full tip!`;
    }
  };

  board.addEventListener('click', (e) => {
    if (game._finished || isRoundOver()) return;
    const target = e.target instanceof Element ? e.target : null;
    const tile = target ? target.closest('.mg-tile') : null;
    if (!tile || !board.contains(tile) || tile.disabled) return;
    const idx = Number(tile.dataset.tile);
    if (!Number.isInteger(idx) || dug.has(idx)) return;

    dug.add(idx);
    triesLeft -= 1;
    const hit = clumpTiles.has(idx);
    if (hit) {
      found += 1;
      triesLeft += TRIES_PER_FIND;
    }

    tile.classList.add('is-dug');
    tile.classList.toggle('is-clump', hit);
    tile.dataset.state = hit ? 'clump' : 'sand';
    tile.setAttribute('aria-label', `Sand tile ${idx + 1}: ${hit ? 'clump found' : 'scooped, just sand'}`);
    updateUI();
  });

  const finish = (cancelled) => {
    if (game._finished) return;
    game._finished = true;
    const isCancelled = Boolean(cancelled);
    const perfect = found === totalClumps;
    const score = totalClumps > 0 ? clamp(found / totalClumps) : 0;
    // Tip only for a perfect tray: 3 coins + up to 2 more for scoops saved (1 per 3 left).
    const bonus = isCancelled
      ? 0
      : (perfect ? TIP_BASE + clamp(Math.floor(triesLeft / TRIES_PER_FIND), 0, TIP_MAX_EXTRA) : 0);
    teardown(game);
    notify(onFinish, {
      score: r3(score),
      bonus,
      cancelled: isCancelled,
      found,
      totalClumps,
      triesLeft,
      perfect,
    });
  };

  game.cancel = () => finish(true);

  doneBtn.addEventListener('click', () => finish(false));
  ui.closeBtn.addEventListener('click', () => game.cancel());

  updateUI();
  mountGame(game);
}

/* ---------------- 2. Bubble bath for Mochi ---------------- */

// Mud patches in % of the 400×320 bath scene (x/y = patch centre, size = % of scene width).
// They are placed on the official Mochi (see bathAshSvg): with the nested cat SVG at
// x=55, y=0, width=290, height=306 that is scene = (55 + catX*1.318, catY*1.319), so
// forehead → cat(110, 52), crowns → cat(88|132, 46), cheeks → cat(64|144, 110), muzzle → cat(110, 124).
// Order is head-first so BATH_PATCHES.slice(0, cfg.patches) (5 for light, 6 otherwise)
// always keeps a symmetrical spread: light drops only the muzzle patch.
const BATH_PATCHES = [
  { id: 'forehead', x: 50, y: 21.4, size: 13.5, rot: -12 },
  { id: 'crown-left', x: 42.8, y: 19, size: 11, rot: 18 },
  { id: 'crown-right', x: 57.2, y: 19, size: 11, rot: -19 },
  { id: 'cheek-left', x: 34.8, y: 45.3, size: 11.5, rot: 24 },
  { id: 'cheek-right', x: 65.2, y: 45.3, size: 11.5, rot: -22 },
  { id: 'muzzle', x: 50, y: 51, size: 11, rot: 9 },
];

const BATH_MODES = {
  light: { patches: 5, rate: 1.25, fastMs: 20000 },
  medium: { patches: 6, rate: 1.0, fastMs: 26000 },
  heavy: { patches: 6, rate: 0.74, fastMs: 32000 },
};

function resolveDirtMode(dirt) {
  if (typeof dirt === 'number' && Number.isFinite(dirt)) {
    // Numbers in 0..1 are dirtiness (0 = clean, 1 = filthy).
    // Numbers above 1 are a 0..100 cleanliness value (0 = filthy, 90 = mostly clean, 100 = spotless).
    const dirtiness = dirt > 1 ? 1 - clamp(dirt / 100, 0, 1) : dirt;
    if (dirtiness <= 0.34) return 'light';
    if (dirtiness >= 0.67) return 'heavy';
    return 'medium';
  }
  const key = String(dirt || '').toLowerCase();
  return BATH_MODES[key] ? key : 'medium';
}

/* Mochi in the tub: the game's official Mochi illustration from art.js (catSvg), nested
   as an <svg> inside the 400×320 bath scene so he is drawn in scene coordinates.
   The nested viewport (x=55, y=0, width=290, height=306 over the 220×232 cat
   viewBox) maps cat → scene as  sceneX = 55 + catX * 290/220 (≈ ×1.318)  and
   sceneY = catY * 306/232 (≈ ×1.319):
     ear tips   → scene y ≈ 10.5
     head       → scene y ≈ 45..187, centred on x = 200
     chin end   → scene y ≈ 187, just above the tub's front rim / water line (≈ 200..204)
   The tub's front rim, blue band and front bubbles are drawn AFTER him, so his
   lower body is hidden and he sits in the water. */
let bathLook = null;     // Mochi's current look { fur, eyes, nose }, set by startBathGame so the bath matches him
function bathAshSvg() {
  const raw = String(catSvg(bathLook || undefined) || '');
  const open = raw.match(/<svg\b[^>]*>/i);
  const closeAt = raw.toLowerCase().lastIndexOf('</svg>');
  const start = open ? open.index + open[0].length : 0;
  const inner = closeAt > start ? raw.slice(start, closeAt) : raw;
  return `<svg class="mg-ash" x="55" y="0" width="290" height="306" viewBox="0 0 220 232" aria-hidden="true" focusable="false">${inner}</svg>`;
}

// Built per game start so catSvg() is called fresh for every bath.
function bathSvg() {
  return `<svg class="mg-bath-art" viewBox="0 0 400 320" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="mgWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff3f8"/><stop offset="1" stop-color="#ffe0ee"/>
    </linearGradient>
    <linearGradient id="mgTubFront" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset="0.62" stop-color="#fff0f7"/><stop offset="1" stop-color="#ffc4dd"/>
    </linearGradient>
    <linearGradient id="mgWater" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#e6f6ff"/><stop offset="1" stop-color="#a9dcff"/>
    </linearGradient>
    <linearGradient id="mgTubBand" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffd1e3"/><stop offset="1" stop-color="#ff8fbd"/>
    </linearGradient>
  </defs>

  <!-- pink-and-white tiled bathroom wall -->
  <rect width="400" height="320" fill="url(#mgWall)"/>
  <g stroke="#ffc4dd" stroke-width="1.4" opacity="0.7" fill="none">
    <path d="M0 44 H400 M0 88 H400 M0 132 H400 M0 176 H400"/>
    <path d="M50 0 V176 M100 0 V176 M150 0 V176 M200 0 V176 M250 0 V176 M300 0 V176 M350 0 V176 M25 44 V88 M75 44 V88 M125 44 V88 M175 44 V88 M225 44 V88 M275 44 V88 M325 44 V88 M375 44 V88"/>
  </g>
  <!-- floor + bath mat -->
  <rect y="284" width="400" height="36" fill="#ffd1e3"/>
  <rect y="284" width="400" height="5" fill="#ff9ecb"/>
  <ellipse cx="200" cy="302" rx="128" ry="10" fill="#ffb3d1" opacity="0.9"/>

  <!-- shampoo bottle on the floor -->
  <g>
    <rect x="346" y="242" width="26" height="44" rx="8" fill="#ff8fbd"/>
    <rect x="354" y="229" width="10" height="17" rx="4" fill="#ff5fa2"/>
    <rect x="350" y="257" width="18" height="14" rx="4" fill="#fff0f7" opacity="0.9"/>
    <circle cx="359" cy="266" r="3.6" fill="#ffe680"/>
  </g>

  <!-- tub feet -->
  <path d="M104 268 Q100 288 116 290 L132 290 Q136 280 134 268 Z" fill="#ffe680" stroke="#e0b84e" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M296 268 Q300 288 284 290 L268 290 Q264 280 266 268 Z" fill="#ffe680" stroke="#e0b84e" stroke-width="2.4" stroke-linejoin="round"/>

  <!-- tub inside (back rim + water) -->
  <ellipse cx="200" cy="200" rx="140" ry="26" fill="#fff0f7" stroke="#ff8fbd" stroke-width="3"/>
  <ellipse cx="200" cy="204" rx="124" ry="17" fill="url(#mgWater)"/>
  <path d="M96 204 Q132 196 168 204 T240 204 T304 204" fill="none" stroke="#ffffff" stroke-width="2.4" opacity="0.65" stroke-linecap="round"/>

  <!-- back bubbles peeking over the water -->
  <g class="mg-bath-bubbles mg-bath-bubbles-back">
    <circle cx="96" cy="196" r="15" fill="#ffffff" opacity="0.9"/>
    <circle cx="118" cy="190" r="11" fill="#ffffff" opacity="0.85"/>
    <circle cx="304" cy="196" r="16" fill="#ffffff" opacity="0.9"/>
    <circle cx="282" cy="189" r="10" fill="#ffffff" opacity="0.85"/>
    <circle cx="326" cy="204" r="8" fill="#ffffff" opacity="0.8"/>
    <circle cx="72" cy="204" r="7" fill="#ffffff" opacity="0.8"/>
  </g>

  <!-- ===== Mochi, the fluffy grey cat from art.js, sitting in the tub ===== -->
  ${bathAshSvg()}

  <!-- front rim of the tub (drawn after Mochi, so it hides his lower half) -->
  <path d="M60 200 A140 26 0 0 0 340 200 L333 252 Q326 276 292 278 L108 278 Q74 276 67 252 Z" fill="url(#mgTubFront)" stroke="#ff8fbd" stroke-width="3" stroke-linejoin="round"/>
  <path d="M60 200 A140 26 0 0 0 340 200" fill="none" stroke="#ffffff" stroke-width="5" opacity="0.85" stroke-linecap="round"/>
  <path d="M62 206 A140 26 0 0 0 338 206" fill="none" stroke="#ff8fbd" stroke-width="2.4"/>
  <!-- painted pink band on the tub -->
  <path d="M72 236 Q200 258 328 236 L326 246 Q200 268 74 246 Z" fill="url(#mgTubBand)" opacity="0.92"/>
  <ellipse cx="200" cy="262" rx="14" ry="5.5" fill="none" stroke="#ff5fa2" stroke-width="2.4"/>
  <g fill="#ffe680" opacity="0.95">
    <circle cx="104" cy="243" r="3"/><circle cx="296" cy="243" r="3"/>
  </g>

  <!-- front bubbles along the rim -->
  <g class="mg-bath-bubbles mg-bath-bubbles-front">
    <circle cx="82" cy="206" r="13" fill="#ffffff" opacity="0.95"/>
    <circle cx="103" cy="214" r="9" fill="#ffffff" opacity="0.9"/>
    <circle cx="112" cy="205" r="6" fill="#ffffff" opacity="0.85"/>
    <circle cx="318" cy="206" r="14" fill="#ffffff" opacity="0.95"/>
    <circle cx="297" cy="214" r="8.5" fill="#ffffff" opacity="0.9"/>
    <circle cx="288" cy="204" r="6" fill="#ffffff" opacity="0.85"/>
    <!-- three bubbles tucked under Mochi's chin, on his chest (chin ends at y≈187) -->
    <circle cx="198" cy="197" r="9" fill="#ffffff" opacity="0.9"/>
    <circle cx="213" cy="193" r="6" fill="#ffffff" opacity="0.85"/>
    <circle cx="184" cy="193" r="5" fill="#ffffff" opacity="0.85"/>
  </g>
  <!-- bubble shine + floating bubbles -->
  <g class="mg-bath-float" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.9">
    <circle cx="66" cy="150" r="8"/><circle cx="340" cy="128" r="10"/><circle cx="352" cy="96" r="5"/>
    <circle cx="52" cy="112" r="5"/><circle cx="118" cy="70" r="6"/><circle cx="292" cy="58" r="4.5"/>
  </g>

  <!-- lather foam: a pile on Mochi's crown, blobs on both cheeks and along his shoulders,
       all on fur above the tub rim (head spans scene x≈122..278, y≈45..187, centre x=200) -->
  <g class="mg-bath-foam" aria-hidden="true">
    <!-- crown pile, heaped between the ears around (200, 50) -->
    <circle cx="200" cy="55" r="15" fill="#ffffff" opacity="0.95"/>
    <circle cx="183" cy="60" r="10.5" fill="#ffffff" opacity="0.9"/>
    <circle cx="217" cy="60" r="10.5" fill="#ffffff" opacity="0.9"/>
    <circle cx="191" cy="45" r="8.5" fill="#ffffff" opacity="0.9"/>
    <circle cx="208" cy="45" r="8" fill="#ffffff" opacity="0.9"/>
    <circle cx="200" cy="40" r="6" fill="#ffffff" opacity="0.9"/>
    <!-- left cheek, around (140, 146) -->
    <circle cx="140" cy="146" r="13.5" fill="#ffffff" opacity="0.95"/>
    <circle cx="129" cy="157" r="8.5" fill="#ffffff" opacity="0.9"/>
    <circle cx="144" cy="136" r="6" fill="#ffffff" opacity="0.9"/>
    <circle cx="154" cy="154" r="7" fill="#ffffff" opacity="0.9"/>
    <!-- right cheek, around (260, 146) -->
    <circle cx="260" cy="146" r="13.5" fill="#ffffff" opacity="0.95"/>
    <circle cx="271" cy="157" r="8.5" fill="#ffffff" opacity="0.9"/>
    <circle cx="256" cy="136" r="6" fill="#ffffff" opacity="0.9"/>
    <circle cx="246" cy="154" r="7" fill="#ffffff" opacity="0.9"/>
    <!-- shoulders, left and right, y≈180..199 (body peeks above the rim on both sides of the head) -->
    <circle cx="152" cy="186" r="11" fill="#ffffff" opacity="0.95"/>
    <circle cx="134" cy="192" r="8" fill="#ffffff" opacity="0.9"/>
    <circle cx="168" cy="191" r="7" fill="#ffffff" opacity="0.9"/>
    <circle cx="248" cy="186" r="11" fill="#ffffff" opacity="0.95"/>
    <circle cx="266" cy="192" r="8" fill="#ffffff" opacity="0.9"/>
    <circle cx="232" cy="191" r="7" fill="#ffffff" opacity="0.9"/>
  </g>

  <!-- rinse sparkles: five stars orbiting the new head (head spans scene x≈122..278, y≈45..187) -->
  <g class="mg-bath-sparkles" fill="#ffd1e3" aria-hidden="true">
    <!-- above-left of the left ear -->
    <path d="M100 31 l5 12 12 5 -12 5 -5 12 -5 -12 -12 -5 12 -5 z"/>
    <!-- right of the head -->
    <path d="M306 72 l4.2 10.2 10.2 4.2 -10.2 4.2 -4.2 10.2 -4.2 -10.2 -10.2 -4.2 10.2 -4.2 z"/>
    <!-- top centre, above the crown -->
    <path d="M200 7 l3.8 9 9 3.8 -9 3.8 -3.8 9 -3.8 -9 -9 -3.8 9 -3.8 z"/>
    <!-- beside the left cheek -->
    <path d="M112 114 l4 9.6 9.6 4 -9.6 4 -4 9.6 -4 -9.6 -9.6 -4 9.6 -4 z"/>
    <!-- beside the right cheek / shoulder -->
    <path d="M290 138 l3.5 8.4 8.4 3.5 -8.4 3.5 -3.5 8.4 -3.5 -8.4 -8.4 -3.5 8.4 -3.5 z"/>
  </g>
</svg>`;
}

/**
 * Bubble-bath mini-game.
 * `dirt` picks the difficulty: 'light' | 'medium' | 'heavy' (anything else → 'medium'),
 * or a finite number: 0..1 is dirtiness (0 = clean → light, 1 = filthy → heavy);
 * a number above 1 is a 0..100 cleanliness value, dirtiness = 1 - clamp(n / 100)
 * (e.g. 90 → mostly clean → light, 0 → heavy, 50 → medium).
 */
export function startBathGame({ dirt = 'medium', look = null, onFinish } = {}) {
  bathLook = look || null;
  closeMiniGame();

  const mode = resolveDirtMode(dirt);
  const cfg = BATH_MODES[mode];
  const patchDefs = BATH_PATCHES.slice(0, cfg.patches).map((p) => ({ ...p, dirt: 1 }));
  const totalDirt = patchDefs.length;
  const FADE_MS = 520;
  const RINSE_MS = 900;

  const ui = buildOverlay({
    kind: 'bath',
    eyebrow: 'Mini-game · Splash time',
    title: 'Bubble Bath for Mochi',
    instr: 'Rub the mud patches on Mochi with your finger or mouse to work up a lather. When Mochi is fully soapy, hit Rinse! Clean faster for a bigger treat-coin tip.',
  });

  const game = {
    root: ui.root,
    card: ui.card,
    _finished: false,
    _tornDown: false,
    _cleanup: null,
  };

  ui.body.innerHTML = `
    <div class="mg-bath-scene">
      ${bathSvg()}
      <div class="mg-dirt-layer" aria-hidden="true">
        ${patchDefs.map((p, i) => `<div class="mg-dirt mg-dirt-${p.id}" data-patch="${i}" style="left:${p.x}%;top:${p.y}%;width:${p.size}%;--mg-rot:${p.rot}deg"></div>`).join('')}
      </div>
      <div class="mg-bubbles" aria-hidden="true"></div>
      <div class="mg-rinse-fx" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
    </div>
    <div class="mg-lather-row">
      <div class="mg-lather-meter" role="progressbar" aria-label="Lather" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
        <div class="mg-lather-fill"></div>
      </div>
      <output class="mg-lather-out" aria-live="off">0%</output>
    </div>
    <div class="mg-actions">
      <button class="mg-btn mg-btn-primary mg-rinse" type="button" disabled>Rinse!</button>
    </div>
    <p class="mg-hint" role="status" aria-live="polite">Rub the mud spots to start making bubbles.</p>`;

  const card = ui.card;
  const scene = ui.body.querySelector('.mg-bath-scene');
  const bubbleLayer = ui.body.querySelector('.mg-bubbles');
  const dirtEls = Array.from(ui.body.querySelectorAll('.mg-dirt'));
  const meter = ui.body.querySelector('.mg-lather-meter');
  const meterFill = ui.body.querySelector('.mg-lather-fill');
  const meterOut = ui.body.querySelector('.mg-lather-out');
  const rinseBtn = ui.body.querySelector('.mg-rinse');
  const hintEl = ui.body.querySelector('.mg-hint');

  const startedAt = performance.now();
  let lather = 0;
  let cleaned = 0;
  let rinsing = false;
  let rafId = 0;
  let lastFrame = startedAt;
  let lastBubbleAt = 0;
  let lastHint = '';
  // Every pending timeout (rinse + bubble cleanup fallbacks) is tracked here so _cleanup can clear them.
  const timers = [];

  // pointer state (one active pointer at a time is plenty for rubbing)
  const pointer = { id: null, x: 0, y: 0, inside: false, touch: false };

  const setHint = (text) => {
    if (text !== lastHint) { lastHint = text; hintEl.textContent = text; }
  };

  const scenePoint = (clientX, clientY) => {
    const rect = scene.getBoundingClientRect();
    if (!rect.width || !rect.height) return { nx: 0, ny: 0, aspect: 0.8 };
    return {
      nx: (clientX - rect.left) / rect.width,
      ny: (clientY - rect.top) / rect.height,
      aspect: rect.height / rect.width,
    };
  };

  const spawnBubble = (nx, ny, opts = {}) => {
    if (!bubbleLayer) return;
    const dot = document.createElement('span');
    dot.className = 'mg-bub';
    // --mg-size is a % of the scene's width; --mg-dx / --mg-dy are % of the bubble's own size.
    const sizePct = opts.size ?? (1.9 + Math.random() * 2.6);
    const dx = opts.dx ?? (Math.random() * 110 - 55);
    const dy = opts.dy ?? -(180 + Math.random() * 160);
    dot.style.left = `${(nx * 100).toFixed(2)}%`;
    dot.style.top = `${(ny * 100).toFixed(2)}%`;
    dot.style.setProperty('--mg-size', `${sizePct.toFixed(2)}%`);
    dot.style.setProperty('--mg-dx', `${dx.toFixed(0)}%`);
    dot.style.setProperty('--mg-dy', `${dy.toFixed(0)}%`);
    dot.style.setProperty('--mg-dur', `${Math.round(opts.dur || 620 + Math.random() * 380)}ms`);
    bubbleLayer.appendChild(dot);
    let fallbackId = 0;
    const untrack = () => {
      if (!fallbackId) return;
      const i = timers.indexOf(fallbackId);
      if (i !== -1) timers.splice(i, 1);
      fallbackId = 0;
    };
    const remove = () => {
      untrack();
      if (dot.parentNode) dot.parentNode.removeChild(dot);
    };
    dot.addEventListener('animationend', remove, { once: true });
    // Safety net in case animationend never fires (reduced motion, hidden tab, etc.)
    fallbackId = setTimeout(remove, 1600);
    timers.push(fallbackId);
  };

  const burstBubbles = (patch, count) => {
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * patch.size * 0.0075; // a little scatter in scene fractions
      spawnBubble(patch.x / 100 + Math.cos(a) * r, patch.y / 100 + Math.sin(a) * r * 0.8, {
        size: 2.2 + Math.random() * 3.2,
        dx: Math.cos(a) * 120,
        dy: -190 - Math.random() * 220,
        dur: 700 + Math.random() * 420,
      });
    }
  };

  const updateLatherUI = () => {
    const pct = Math.round(lather * 100);
    meterFill.style.width = `${(lather * 100).toFixed(1)}%`;
    meter.setAttribute('aria-valuenow', String(pct));
    meterOut.textContent = `${pct}%`;
    scene.style.setProperty('--mg-lather', lather.toFixed(3));
  };

  const refreshPatchEl = (i) => {
    const p = patchDefs[i];
    const el = dirtEls[i];
    if (!el) return;
    const clean = 1 - clamp(p.dirt, 0, 1); // 0 = fully muddy, 1 = clean
    el.style.setProperty('--mg-clean', clean.toFixed(3));
    if (p.dirt <= 0.02 && !el.classList.contains('is-gone')) {
      el.classList.add('is-gone');
    }
  };

  const computeBonus = () => {
    const elapsed = performance.now() - startedAt;
    const extra = elapsed <= cfg.fastMs * 0.5 ? 2 : elapsed <= cfg.fastMs ? 1 : 0;
    return clamp(3 + extra, 3, 5);
  };

  /* ----- rubbing ----- */

  const RUB_RADIUS = 0.085; // scene-width fraction; a touch enlarged below

  const frame = (now) => {
    if (game._finished || game._tornDown || rinsing) { rafId = 0; return; }
    const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;

    if (pointer.id !== null && pointer.inside && lather < 1 && dt > 0) {
      const radius = pointer.touch ? RUB_RADIUS * 1.45 : RUB_RADIUS;
      const pt = scenePoint(pointer.x, pointer.y);
      let rubbed = false;
      for (let i = 0; i < patchDefs.length; i += 1) {
        const p = patchDefs[i];
        if (p.dirt <= 0) continue;
        const dx = pt.nx - p.x / 100;
        const dy = (pt.ny - p.y / 100) * pt.aspect;
        const dist = Math.hypot(dx, dy);
        const reach = radius + (p.size / 100) * 0.35;
        if (dist > reach) continue;
        // closer to the middle of the patch = a bit more scrubbing power
        const falloff = 1 - 0.45 * clamp(dist / reach);
        p.dirt = Math.max(0, p.dirt - cfg.rate * falloff * dt);
        rubbed = true;
        const justCleaned = p.dirt <= 0.02;
        if (justCleaned) {
          p.dirt = 0;
          cleaned += 1;
          burstBubbles(p, 5);
          setHint(cleaned >= totalDirt
            ? 'Squeaky clean and fully lathered — hit Rinse!'
            : `Nice scrubbing! ${totalDirt - cleaned} muddy spot${totalDirt - cleaned === 1 ? '' : 's'} to go.`);
        }
        refreshPatchEl(i);
      }

      if (rubbed) {
        // Lather tracks overall dirt removed, so even a half-scrubbed patch shows progress.
        let remaining = 0;
        for (let i = 0; i < patchDefs.length; i += 1) remaining += patchDefs[i].dirt;
        lather = clamp(1 - remaining / totalDirt, 0, 1);
        updateLatherUI();

        if (now - lastBubbleAt > 55) {
          lastBubbleAt = now;
          const jitterX = (Math.random() - 0.5) * 0.035;
          const jitterY = (Math.random() - 0.5) * 0.03;
          spawnBubble(pt.nx + jitterX, pt.ny + jitterY, { size: 1.5 + Math.random() * 2.2 });
        }

        if (lather >= 1 && rinseBtn.disabled) {
          rinseBtn.disabled = false;
          rinseBtn.classList.add('is-ready');
          setHint('Squeaky clean and fully lathered — hit Rinse!');
        } else if (lather < 1 && !lastHint) {
          setHint('Keep rubbing — bubbles are building up!');
        }
      }
    }

    rafId = requestAnimationFrame(frame);
  };

  const updatePointer = (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  };

  const onPointerDown = (e) => {
    if (game._finished || rinsing) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // only track one pointer; ignore extra fingers
    if (pointer.id !== null && pointer.id !== e.pointerId) return;
    pointer.id = e.pointerId;
    pointer.touch = e.pointerType !== 'mouse';
    pointer.inside = true;
    updatePointer(e);
    try { scene.setPointerCapture(e.pointerId); } catch (err) { /* not fatal */ }
    scene.classList.add('is-rubbing');
    if (e.cancelable) e.preventDefault();
  };

  const onPointerMove = (e) => {
    if (pointer.id !== e.pointerId) return;
    updatePointer(e);
    pointer.inside = true;
    if (e.cancelable) e.preventDefault();
  };

  const releasePointer = (e) => {
    if (e && pointer.id !== e.pointerId) return;
    if (e && pointer.id !== null) {
      try { scene.releasePointerCapture(pointer.id); } catch (err) { /* ignore */ }
    }
    pointer.id = null;
    pointer.inside = false;
    scene.classList.remove('is-rubbing');
  };

  scene.addEventListener('pointerdown', onPointerDown);
  scene.addEventListener('pointermove', onPointerMove);
  scene.addEventListener('pointerup', releasePointer);
  scene.addEventListener('pointercancel', releasePointer);
  scene.addEventListener('lostpointercapture', releasePointer);
  scene.addEventListener('dragstart', (e) => e.preventDefault());
  // keep the page from scrolling/zooming under a rubbing finger
  const blockTouch = (e) => { if (e.cancelable) e.preventDefault(); };
  scene.addEventListener('touchmove', blockTouch, { passive: false });

  /* ----- rinse + finish ----- */

  const finish = (cancelled) => {
    if (game._finished) return;
    game._finished = true;
    const score = cancelled ? r3(clamp(lather)) : 1;
    const bonus = cancelled ? 0 : computeBonus();
    teardown(game);
    notify(onFinish, { score, bonus, cancelled: Boolean(cancelled) });
  };

  game.cancel = () => finish(true);

  rinseBtn.addEventListener('click', () => {
    if (game._finished || rinsing || rinseBtn.disabled) return;
    rinsing = true;
    releasePointer();
    const bonus = computeBonus(); // lock the tip at the moment Rinse is pressed
    card.classList.add('is-rinsing');
    rinseBtn.disabled = true;
    rinseBtn.textContent = 'Rinsing…';
    setHint('Whoosh — rinsing off the bubbles…');
    timers.push(setTimeout(() => {
      if (game._finished) return;
      game._finished = true;
      teardown(game);
      notify(onFinish, { score: 1, bonus: clamp(bonus, 0, 5), cancelled: false });
    }, RINSE_MS));
  });

  ui.closeBtn.addEventListener('click', () => game.cancel());

  game._cleanup = () => {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    timers.forEach(clearTimeout);
    timers.length = 0;
  };

  updateLatherUI();
  rafId = requestAnimationFrame((now) => { lastFrame = now; frame(now); });
  mountGame(game);
}

/* ---------------- 4. Kuromi Match (memory pairs on Rin's PC) ---------------- */

// Goth-cute card faces from Kuromi's set (inline SVG, 64×64, flat sticker style).
// The first six are the original faces; three extras + a random draw keep rounds fresh.
const MATCH_KINDS_CORE = [
  { id: 'kuromi', label: 'Kuromi', svg: `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <path d="M21 19 C14 15 10 10 9.5 6 C14.5 6.5 21 10.5 28 15.5 Z" fill="#2a2230" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M43 19 C50 15 54 10 54.5 6 C49.5 6.5 43 10.5 36 15.5 Z" fill="#2a2230" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="9.8" cy="7.4" r="4.7" fill="#ff5fa2" stroke="#fff" stroke-width="2"/>
    <circle cx="54.2" cy="7.4" r="4.7" fill="#ff5fa2" stroke="#fff" stroke-width="2"/>
    <path d="M32 12.5 C46 12.5 57 24.5 54 41 C52 51 44 57 32 57 C20 57 12 51 10 41 C7 24.5 18 12.5 32 12.5 Z" fill="#2a2230" stroke="#fff" stroke-width="2.6"/>
    <ellipse cx="32" cy="39.5" rx="16.5" ry="14" fill="#fbf8fb" stroke="#2a2230" stroke-width="2.4"/>
    <ellipse cx="25.2" cy="39" rx="2.9" ry="3.9" fill="#2a2230"/>
    <ellipse cx="38.8" cy="39" rx="2.9" ry="3.9" fill="#2a2230"/>
    <ellipse cx="32" cy="43.2" rx="2.7" ry="2" fill="#ff5fa2"/>
    <path d="M25.6 45.4 C28 47.6 36 47.6 38.4 45.4 C37.6 51.2 26.4 51.2 25.6 45.4 Z" fill="#2a2230" stroke="#2a2230" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M28.6 46.7 L31 46.9 L29.4 49.7 Z" fill="#fff"/>
    <circle cx="32" cy="21.6" r="4.9" fill="#ff5fa2" stroke="#fff" stroke-width="1.4"/>
    <path d="M28.7 24 L28.7 27.4 L35.3 27.4 L35.3 24 Z" fill="#ff5fa2" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/>
    <circle cx="30.1" cy="21.2" r="1.35" fill="#2a2230"/><circle cx="33.9" cy="21.2" r="1.35" fill="#2a2230"/>
    <path d="M32 22.6 L33.1 24.4 L30.9 24.4 Z" fill="#2a2230" stroke="#2a2230" stroke-width="0.6" stroke-linejoin="round"/>
  </svg>` },
  { id: 'bow', label: 'Purple bow', svg: `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <g fill="#9d6c9d" stroke="#fff" stroke-width="2.4" stroke-linejoin="round">
      <path d="M30 32 C19 14 3 15 5 30 C6 44 21 46 30 37 Z"/>
      <path d="M34 32 C45 14 61 15 59 30 C58 44 43 46 34 37 Z"/>
      <path d="M28 37 L19 56 L27 51 L31 58 Z"/>
      <path d="M36 37 L45 56 L37 51 L33 58 Z"/>
    </g>
    <path d="M27 29 C20 21 12 20 8 24 C10 27 12 29 15 30 C19 31 23 31 27 29 Z" fill="#b98ad0"/>
    <path d="M37 29 C44 21 52 20 56 24 C54 27 52 29 49 30 C45 31 41 31 37 29 Z" fill="#b98ad0"/>
    <circle cx="32" cy="34" r="6.8" fill="#ff5fa2" stroke="#fff" stroke-width="2.4"/>
    <path d="M12.6 25.4 C16 22.6 21 23 24 26" fill="none" stroke="rgba(255,255,255,.8)" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M51.4 25.4 C48 22.6 43 23 40 26" fill="none" stroke="rgba(255,255,255,.8)" stroke-width="2.4" stroke-linecap="round"/>
  </svg>` },
  { id: 'skull', label: 'Pink skull', svg: `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <path d="M32 7 C44.5 7 53 16.5 53 28 C53 35 49 40 43 42 L43 50 C43 54.5 39.5 57.5 35.5 57.5 L28.5 57.5 C24.5 57.5 21 54.5 21 50 L21 42 C15 40 11 35 11 28 C11 16.5 19.5 7 32 7 Z" fill="#ff5fa2" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/>
    <ellipse cx="23.6" cy="28" rx="4.9" ry="6.2" transform="rotate(-12 23.6 28)" fill="#2a2230"/>
    <ellipse cx="40.4" cy="28" rx="4.9" ry="6.2" transform="rotate(12 40.4 28)" fill="#2a2230"/>
    <path d="M32 34 L35.1 38.8 L28.9 38.8 Z" fill="#2a2230" stroke="#2a2230" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M26.6 51.6 L26.6 55.6 M32 51.6 L32 55.6 M37.4 51.6 L37.4 55.6" stroke="#2a2230" stroke-width="2.6" stroke-linecap="round" fill="none"/>
    <ellipse cx="21" cy="16.6" rx="3.9" ry="2.6" transform="rotate(-35 21 16.6)" fill="rgba(255,255,255,.8)"/>
  </svg>` },
  { id: 'hood', label: 'Jester hood', svg: `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <path d="M22 30 C14 26 8 20 6 9 C14 9 24 14 30 22 Z" fill="#2a2230" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M42 30 C50 26 56 20 58 9 C50 9 40 14 34 22 Z" fill="#2a2230" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="8.4" cy="10.6" r="4.7" fill="#ff5fa2" stroke="#fff" stroke-width="2"/>
    <circle cx="55.6" cy="10.6" r="4.7" fill="#ff5fa2" stroke="#fff" stroke-width="2"/>
    <path d="M16 47 C14 31 22 21 32 21 C42 21 50 31 48 47 Z" fill="#2a2230" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M15.6 43 C21 38.6 43 38.6 48.4 43 L46.8 52.6 C40.4 47.8 23.6 47.8 17.2 52.6 Z" fill="#d5a5d5" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="32" cy="44.4" r="4.2" fill="#ff5fa2" stroke="#fff" stroke-width="1.3"/>
    <path d="M28.9 46.6 L28.9 49.8 L35.1 49.8 L35.1 46.6 Z" fill="#ff5fa2" stroke="#fff" stroke-width="1.3" stroke-linejoin="round"/>
    <circle cx="30.3" cy="44.1" r="1.2" fill="#2a2230"/><circle cx="33.7" cy="44.1" r="1.2" fill="#2a2230"/>
    <path d="M32 45.3 L32.9 46.8 L31.1 46.8 Z" fill="#2a2230" stroke="#2a2230" stroke-width="0.6" stroke-linejoin="round"/>
  </svg>` },
  { id: 'tail', label: 'Devil tail', svg: `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <path d="M10 55 C24 55 34 49 30 41 C26 33 14 34 15 25 C16 17 27 15 37 19 C45 22 50 22 52 17" fill="none" stroke="#d5a5d5" stroke-width="10" stroke-linecap="round"/>
    <path d="M10 55 C24 55 34 49 30 41 C26 33 14 34 15 25 C16 17 27 15 37 19 C45 22 50 22 52 17" fill="none" stroke="#2a2230" stroke-width="4.8" stroke-linecap="round"/>
    <path d="M52 6 C57 10 60 14 61 20 C55 19 50 19 45 15 C47 12 49 9 52 6 Z" fill="#2a2230" stroke="#d5a5d5" stroke-width="3" stroke-linejoin="round"/>
    <path d="M52 9.4 C55.2 11.8 57.4 14.4 58.4 17.6 C54.8 17 51.8 16.8 48.6 15 C49.6 12.8 50.8 10.8 52 9.4 Z" fill="#2a2230"/>
    <path d="M19 48 C12.5 43.4 11.2 39.4 13.8 37.2 C16 35.6 18.4 36.8 19 39 C19.6 36.8 22 35.6 24.2 37.2 C26.8 39.4 25.5 43.4 19 48 Z" fill="#ff5fa2" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>
  </svg>` },
  { id: 'bat', label: 'Bat', svg: `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <path d="M27 28 C19 20 10 18 4 21 C6 25 6 28 4 31 C9 31 12 33 14 36 C17 34 20 34 23 36 C23 33 25 31 27 32 Z" fill="#2a2230" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M37 28 C45 20 54 18 60 21 C58 25 58 28 60 31 C55 31 52 33 50 36 C47 34 44 34 41 36 C41 33 39 31 37 32 Z" fill="#2a2230" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M22 22 L19 8 L29 16 Z" fill="#2a2230" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M42 22 L45 8 L35 16 Z" fill="#2a2230" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M19.6 13.6 L21.4 19.6 L25.6 17 Z" fill="#ff8fc0"/>
    <path d="M44.4 13.6 L42.6 19.6 L38.4 17 Z" fill="#ff8fc0"/>
    <ellipse cx="32" cy="32" rx="12.5" ry="13.5" fill="#2a2230" stroke="#fff" stroke-width="2.4"/>
    <ellipse cx="27.2" cy="30.6" rx="2.5" ry="3.3" fill="#ff5fa2"/>
    <ellipse cx="36.8" cy="30.6" rx="2.5" ry="3.3" fill="#ff5fa2"/>
    <path d="M29.4 36.4 L34.6 36.4 L32 41.6 Z" fill="#2a2230" stroke="#2a2230" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M30.9 37.4 L33.1 37.4 L32 40 Z" fill="#fff"/>
    <path d="M9 11 L10.4 13.8 L13.2 15.2 L10.4 16.6 L9 19.4 L7.6 16.6 L4.8 15.2 L7.6 13.8 Z" fill="#d5a5d5"/>
    <path d="M55 42 L56.2 44.3 L58.5 45.5 L56.2 46.7 L55 49 L53.8 46.7 L51.5 45.5 L53.8 44.3 Z" fill="#d5a5d5"/>
    <circle cx="58" cy="12" r="1.8" fill="#eadcf7"/><circle cx="7" cy="44" r="1.8" fill="#eadcf7"/>
  </svg>` },
];

const MATCH_KINDS = [
  ...MATCH_KINDS_CORE,
  { id: 'star', label: 'Lucky star', svg: `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <path d="M32 5 L39.8 20.8 L57.2 23.4 L44.6 35.6 L47.6 53 L32 44.8 L16.4 53 L19.4 35.6 L6.8 23.4 L24.2 20.8 Z" fill="#ffd166" stroke="#fff" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M32 14 L36.6 23.4 L46.6 24.9 L39.3 32 L41.1 42.2 L32 37.4 L22.9 42.2 L24.7 32 L17.4 24.9 L27.4 23.4 Z" fill="#ff8fc0" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="27.6" cy="30.8" r="2.1" fill="#2a2230"/><circle cx="36.4" cy="30.8" r="2.1" fill="#2a2230"/>
    <path d="M29.2 34.8 Q32 37.4 34.8 34.8" fill="none" stroke="#2a2230" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M8 9 L9.4 11.8 L12.2 13.2 L9.4 14.6 L8 17.4 L6.6 14.6 L3.8 13.2 L6.6 11.8 Z" fill="#fff3b8" stroke="#fff" stroke-width="1"/>
    <path d="M56 43 L57.1 45.4 L59.5 46.5 L57.1 47.6 L56 50 L54.9 47.6 L52.5 46.5 L54.9 45.4 Z" fill="#d5a5d5" stroke="#fff" stroke-width="1"/>
  </svg>` },
  { id: 'heart', label: 'Goth heart', svg: `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <path d="M32 56 C15 45 6 36 6 25.5 C6 16.5 13 10 21.5 10 C26.5 10 30.3 12.6 32 16.6 C33.7 12.6 37.5 10 42.5 10 C51 10 58 16.5 58 25.5 C58 36 49 45 32 56 Z" fill="#ff5fa2" stroke="#fff" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M32 49 C19 40 12 33 12 25.5 C12 19.5 16.6 15 22 15 C26 15 29.4 17.4 32 21.8 C34.6 17.4 38 15 42 15 C47.4 15 52 19.5 52 25.5 C52 33 45 40 32 49 Z" fill="#9d6c9d" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M19.6 25.2 L23.4 22 L27 25.4 M45.4 25.2 L41.6 22 L38 25.4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="26.4" cy="31.4" rx="2.2" ry="3" fill="#2a2230"/><ellipse cx="37.6" cy="31.4" rx="2.2" ry="3" fill="#2a2230"/>
    <path d="M29.2 36.2 Q32 38.6 34.8 36.2" fill="none" stroke="#2a2230" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M52 7 L53.4 9.8 L56.2 11.2 L53.4 12.6 L52 15.4 L50.6 12.6 L47.8 11.2 L50.6 9.8 Z" fill="#eadcf7" stroke="#fff" stroke-width="1"/>
  </svg>` },
  { id: 'treat', label: 'Berry cupcake', svg: `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <path d="M15 34 L20 57 L44 57 L49 34 Z" fill="#ffb3d1" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M20.6 41 L43.4 41 M19 48 L45 48 M24.6 36 L27 57 M39.4 36 L37 57" fill="none" stroke="#d2387a" stroke-width="2" stroke-linecap="round" opacity=".6"/>
    <path d="M12 35 C9 27 15 21 21 23 C22 14 33 11 37 19 C44 14 54 19 52 28 C56 32 52 38 47 38 L17 38 C13 38 11 37 12 35 Z" fill="#9d6c9d" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M19 27 C22 23 27 23 30 26 M36 23 C40 21 44 22 46 26" fill="none" stroke="#d5a5d5" stroke-width="2.8" stroke-linecap="round"/>
    <circle cx="32" cy="12.4" r="5.2" fill="#ff5fa2" stroke="#fff" stroke-width="2"/>
    <circle cx="30.2" cy="10.8" r="1.5" fill="rgba(255,255,255,.85)"/>
    <circle cx="24" cy="33" r="1.7" fill="#ff5fa2"/><circle cx="32" cy="32" r="1.7" fill="#ffd166"/><circle cx="40" cy="33" r="1.7" fill="#ff5fa2"/>
    <path d="M50 7 L51.2 9.4 L53.6 10.6 L51.2 11.8 L50 14.2 L48.8 11.8 L46.4 10.6 L48.8 9.4 Z" fill="#eadcf7" stroke="#fff" stroke-width="1"/>
  </svg>` },
];

const MATCH_PAIRS = 6;
// Kuromi Match tuning. A complete round pays 3 coins plus up to 12 more for
// speed, combos and tidy play; every incomplete or cancelled round pays nothing.
const MATCH_TIME_START = 75;    // seconds on the clock once play begins
const MATCH_TIME_GAIN = 2;      // seconds back for an ordinary pair
const MATCH_STAR_TIME_GAIN = 5; // seconds back for the golden star pair
const MATCH_PEEK_AT_COMBO = 3;  // three matches in a row unlocks the one-time Peek
const MATCH_HINTS = 2;
const MATCH_SHUFFLES = 1;
const MATCH_STAR_ID = 'star';
const MATCH_FLIP_BACK_MS = 860;
const MATCH_HINT_MS = 1350;
const MATCH_PEEK_MS = 1650;
const MATCH_SHUFFLE_MS = 230;
const MATCH_POINTS_REF = 2400;  // best possible match points (five normal pairs + star at combo x6)

// Card back: a little pale skull wearing tiny jester points with lavender pom-poms.
const MATCH_BACK_EMBLEM = `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <path d="M23 25 C19 21 15 18 11 16 C12 21 15 25 19 28 Z" fill="rgba(255,255,255,.88)"/>
  <path d="M41 25 C45 21 49 18 53 16 C52 21 49 25 45 28 Z" fill="rgba(255,255,255,.88)"/>
  <circle cx="11.4" cy="16.4" r="3.6" fill="rgba(213,165,213,.95)"/>
  <circle cx="52.6" cy="16.4" r="3.6" fill="rgba(213,165,213,.95)"/>
  <path d="M32 21 C40.5 21 46.5 27 46.5 35 C46.5 40 43.6 43.4 40 44.8 L40 51 C40 54 37.6 56 34.6 56 L29.4 56 C26.4 56 24 54 24 51 L24 44.8 C20.4 43.4 17.5 40 17.5 35 C17.5 27 23.5 21 32 21 Z" fill="rgba(255,255,255,.9)"/>
  <path d="M22.4 28.4 C26.4 25.8 37.6 25.8 41.6 28.4" fill="none" stroke="rgba(213,165,213,.95)" stroke-width="2.4" stroke-linecap="round"/>
  <ellipse cx="26.6" cy="35" rx="3.1" ry="3.9" fill="rgba(58,36,80,.8)"/>
  <ellipse cx="37.4" cy="35" rx="3.1" ry="3.9" fill="rgba(58,36,80,.8)"/>
  <path d="M32 38.4 L34 41.6 L30 41.6 Z" fill="rgba(58,36,80,.8)" stroke="rgba(58,36,80,.8)" stroke-width="0.8" stroke-linejoin="round"/>
  <path d="M29 50 L29 54.6 M32 50 L32 54.6 M35 50 L35 54.6" stroke="rgba(58,36,80,.7)" stroke-width="2" stroke-linecap="round" fill="none"/>
</svg>`;

// Kuromi's little reaction avatar beside the clock.
const MATCH_MASCOT_SVG = MATCH_KINDS_CORE[0].svg;

// Optional, very soft WebAudio blips. No files, no network, never throws.
let matchAudio = null;
function matchSound(kind, combo = 1) {
  try {
    if (typeof window === 'undefined') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!matchAudio) matchAudio = new AC();
    if (matchAudio.state === 'suspended') { matchAudio.resume().catch(() => {}); }
    const t = matchAudio.currentTime;
    const seqs = {
      flip: [[620, 0.06, 0]],
      miss: [[247, 0.08, 0], [185, 0.13, 0.085]],
      match: [[523, 0.08, 0], [659 + Math.min(combo, 5) * 38, 0.13, 0.07]],
      star: [[784, 0.08, 0], [988, 0.08, 0.07], [1319, 0.17, 0.14]],
      power: [[660, 0.07, 0], [880, 0.1, 0.065]],
      win: [[523, 0.12, 0], [659, 0.12, 0.1], [784, 0.12, 0.2], [1047, 0.3, 0.3]],
      timeup: [[392, 0.14, 0], [330, 0.14, 0.13], [262, 0.26, 0.26]],
    };
    const notes = seqs[kind] || seqs.flip;
    for (const [freq, dur, delay] of notes) {
      const osc = matchAudio.createOscillator();
      const gain = matchAudio.createGain();
      osc.type = kind === 'miss' || kind === 'timeup' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t + delay);
      gain.gain.setValueAtTime(0.0001, t + delay);
      gain.gain.exponentialRampToValueAtTime(0.042, t + delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + dur);
      osc.connect(gain);
      gain.connect(matchAudio.destination);
      osc.start(t + delay);
      osc.stop(t + delay + dur + 0.02);
    }
  } catch (err) { /* sound is a nice-to-have, never a blocker */ }
}

// One deal = the golden star pair + five different faces drawn from the other eight.
function matchRoundKinds() {
  const star = MATCH_KINDS.find((k) => k.id === MATCH_STAR_ID);
  const others = shuffle(MATCH_KINDS.filter((k) => k.id !== MATCH_STAR_ID)).slice(0, MATCH_PAIRS - 1);
  return [star, ...others];
}

// Score for a cleared board, 0..1:
//   65% match points (combos and star pair), 25% time left, 10% tidy moves (full marks at 6 moves).
function matchBoardScore({ points, moves, remaining }) {
  const tidyMoves = Math.max(0, 16 - moves) * 20; // 200 at 6 moves, 0 at 16+
  return r3(clamp(
    0.65 * clamp(points / MATCH_POINTS_REF)
    + 0.25 * clamp(remaining / MATCH_TIME_START)
    + 0.10 * clamp(tidyMoves / 200)
  ));
}

// 3-coin base tip + up to 9 coins for the score + an excellence bonus (0-3) = 3..15 coins.
function matchCoins(score) {
  if (!(score > 0)) return 0;
  const merit = Math.round(score * 9) + (score >= 0.85 ? 3 : score >= 0.65 ? 2 : score >= 0.45 ? 1 : 0);
  return 3 + Math.min(12, Math.max(0, merit));
}

function matchMascotLine({ started, pairs, combo, completed }) {
  if (completed) return 'All six pairs! Not bad… okay, fine, I’m impressed. Collect your coins!';
  if (!started) return 'Flip two cards, cutie. The clock starts when you do.';
  if (combo >= MATCH_PEEK_AT_COMBO) return `Combo x${combo}! You’re on fire — not that I’m impressed or anything.`;
  if (combo === 2) return 'Two in a row! One more unlocks Peek.';
  if (pairs >= MATCH_PAIRS - 1) return 'One pair left. Don’t make me wait, slowpoke~';
  if (pairs >= 3) return 'Halfway there. The clock’s still on your side.';
  if (combo === 1) return 'Nice pair! Keep it going for a combo.';
  return 'Take your time… actually, don’t. The clock is ticking~';
}

/**
 * Kuromi Match — a goth-cute, timed memory-pairs mini-game on Rin's PC.
 * 12 cards (6 pairs: the golden star pair + 5 random faces from 8 others). Flip two at a time;
 * matches add time and build a combo, three in a row unlocks Peek, plus 2 Hints and 1 Shuffle.
 * Reports onFinish({ score, bonus, cancelled, pairs, moves, seconds, timedOut, timeLeft, maxCombo }).
 *   - cleared board: bonus = 3..15 coins, score = weighted performance (0..1)
 *   - clock runs out: cancelled=false, timedOut=true, bonus=0, partial pairs/score
 *   - closed early: cancelled=true, bonus=0, partial pairs/score
 */
export function startKittyMatchGame({ onFinish } = {}) {
  closeMiniGame();

  const timers = { flip: 0, hint: 0, peek: 0, pop: 0, shuffle: 0 };
  const clearVisualTimers = () => {
    for (const key of Object.keys(timers)) {
      if (timers[key]) { clearTimeout(timers[key]); timers[key] = 0; }
    }
  };

  let deck = [];
  let cards = [];
  let flipped = [];
  let matched = new Set();
  let moves = 0;
  let combo = 0;
  let maxCombo = 0;
  let points = 0;
  let lock = false;
  let startedAt = 0;
  let deadline = 0;
  let clockTimer = 0;
  let hintsLeft = MATCH_HINTS;
  let shufflesLeft = MATCH_SHUFFLES;
  let peekReady = false;
  let peekUsed = false;
  let frozen = null; // { score, bonus, moves, seconds, remaining } once the board is cleared
  let warned = new Set();

  const ui = buildOverlay({
    kind: 'match',
    eyebrow: 'Mini-game · Kuromi’s goth-cute card set',
    title: 'Kuromi Match',
    instr: `Match all ${MATCH_PAIRS} pairs before the ${MATCH_TIME_START}s clock runs out. Every match adds +${MATCH_TIME_GAIN}s (+${MATCH_STAR_TIME_GAIN}s for the golden star pair) and builds a combo — three in a row unlocks Peek! You also get ${MATCH_HINTS} Hints and ${MATCH_SHUFFLES} Shuffle.`,
  });

  const game = {
    root: ui.root,
    card: ui.card,
    _finished: false,
    _tornDown: false,
    _cleanup: () => {
      clearInterval(clockTimer);
      clockTimer = 0;
      clearVisualTimers();
    },
  };

  ui.body.innerHTML = `
    <div class="mg-match-hud">
      <div class="mg-mascot" aria-hidden="true">${MATCH_MASCOT_SVG}</div>
      <div class="mg-hud-main">
        <div class="mg-time-row">
          <span class="mg-time-label">Time</span>
          <div class="mg-time-meter" role="progressbar" aria-label="Time remaining" aria-valuemin="0" aria-valuemax="${MATCH_TIME_START}" aria-valuenow="${MATCH_TIME_START}">
            <span class="mg-time-fill"></span>
          </div>
          <span class="mg-time-num">${MATCH_TIME_START}s</span>
        </div>
        <div class="mg-stats">
          <span class="mg-stat mg-stat-pairs">Pairs <b>0/${MATCH_PAIRS}</b></span>
          <span class="mg-stat mg-stat-moves">Moves <b>0</b></span>
          <span class="mg-stat mg-stat-combo">Combo <b>x1</b></span>
          <span class="mg-stat mg-stat-points">Points <b>0</b></span>
        </div>
      </div>
    </div>
    <div class="mg-board-wrap">
      <div class="mg-match-board" role="group" aria-label="Kuromi memory card board, ${MATCH_PAIRS * 2} cards"></div>
      <div class="mg-combo-pop" aria-hidden="true"></div>
    </div>
    <div class="mg-powers" role="group" aria-label="Power-ups">
      <button class="mg-power mg-power-peek" type="button" disabled>
        <span class="mg-power-name">Peek</span>
        <span class="mg-power-meta">Combo x${MATCH_PEEK_AT_COMBO}</span>
      </button>
      <button class="mg-power mg-power-hint" type="button">
        <span class="mg-power-name">Hint</span>
        <span class="mg-power-meta">${MATCH_HINTS} left</span>
      </button>
      <button class="mg-power mg-power-shuffle" type="button">
        <span class="mg-power-name">Shuffle</span>
        <span class="mg-power-meta">${MATCH_SHUFFLES} left</span>
      </button>
    </div>
    <div class="mg-actions mg-match-actions">
      <button class="mg-btn mg-btn-primary mg-done" type="button" disabled>Done</button>
    </div>
    <p class="mg-mascot-line"><span class="mg-mascot-name">Kuromi</span><span class="mg-mascot-say"></span></p>
    <p class="mg-hint"></p>
    <p class="mg-sr" role="status" aria-live="polite" aria-atomic="true"></p>`;

  const hudEl = ui.body.querySelector('.mg-match-hud');
  const board = ui.body.querySelector('.mg-match-board');
  const popEl = ui.body.querySelector('.mg-combo-pop');
  const timeMeter = ui.body.querySelector('.mg-time-meter');
  const timeFill = ui.body.querySelector('.mg-time-fill');
  const timeNum = ui.body.querySelector('.mg-time-num');
  const pairsEl = ui.body.querySelector('.mg-stat-pairs b');
  const movesEl = ui.body.querySelector('.mg-stat-moves b');
  const comboEl = ui.body.querySelector('.mg-stat-combo b');
  const comboStatEl = ui.body.querySelector('.mg-stat-combo');
  const pointsEl = ui.body.querySelector('.mg-stat-points b');
  const peekBtn = ui.body.querySelector('.mg-power-peek');
  const peekMeta = peekBtn.querySelector('.mg-power-meta');
  const hintBtn = ui.body.querySelector('.mg-power-hint');
  const hintMeta = hintBtn.querySelector('.mg-power-meta');
  const shuffleBtn = ui.body.querySelector('.mg-power-shuffle');
  const shuffleMeta = shuffleBtn.querySelector('.mg-power-meta');
  const doneBtn = ui.body.querySelector('.mg-done');
  const mascotSayEl = ui.body.querySelector('.mg-mascot-say');
  const hintEl = ui.body.querySelector('.mg-hint');
  const liveEl = ui.body.querySelector('[role="status"]');

  const isComplete = () => matched.size >= MATCH_PAIRS * 2;
  const remainingMs = () => (deadline ? Math.max(0, deadline - Date.now()) : MATCH_TIME_START * 1000);

  const announce = (message) => { liveEl.textContent = message; };

  const updateTimerUI = (ms, secs) => {
    const safeMs = Math.max(0, ms);
    const ratio = clamp(safeMs / (MATCH_TIME_START * 1000));
    timeFill.style.width = `${(ratio * 100).toFixed(2)}%`;
    timeNum.textContent = `${Math.max(0, secs)}s`;
    timeMeter.setAttribute('aria-valuenow', String(Math.max(0, secs)));
    hudEl.classList.toggle('is-low', safeMs > 0 && safeMs <= 20000);
    hudEl.classList.toggle('is-critical', safeMs > 0 && safeMs <= 8000);
  };

  const showPop = (text, tones = '') => {
    if (timers.pop) { clearTimeout(timers.pop); timers.pop = 0; }
    popEl.className = 'mg-combo-pop';
    popEl.textContent = text;
    // Restart the CSS animation even when two matches land back-to-back.
    void popEl.offsetWidth;
    popEl.classList.add('is-show', 'is-pop');
    for (const tone of tones.split(' ')) if (tone) popEl.classList.add(tone);
    timers.pop = setTimeout(() => {
      timers.pop = 0;
      if (!game._tornDown) popEl.className = 'mg-combo-pop';
    }, 1000);
  };

  const updatePowers = () => {
    const canUse = !lock && flipped.length === 0 && !frozen && !game._finished;
    const cardsLeft = MATCH_PAIRS * 2 - matched.size;

    peekBtn.disabled = !canUse || !peekReady || peekUsed;
    peekBtn.classList.toggle('is-ready', canUse && peekReady && !peekUsed);
    peekMeta.textContent = peekUsed ? 'Used' : peekReady ? 'Ready!' : `Combo x${MATCH_PEEK_AT_COMBO}`;
    peekBtn.setAttribute('aria-label', peekUsed
      ? 'Peek, already used'
      : peekReady
        ? 'Peek, ready — reveal all cards for a moment'
        : `Peek, locked until a combo of ${MATCH_PEEK_AT_COMBO}`);

    hintBtn.disabled = !canUse || hintsLeft <= 0;
    hintMeta.textContent = hintsLeft > 0 ? `${hintsLeft} left` : 'Used';
    hintBtn.setAttribute('aria-label', `Hint, reveal one matching pair, ${hintsLeft} ${hintsLeft === 1 ? 'use' : 'uses'} left`);

    shuffleBtn.disabled = !canUse || shufflesLeft <= 0 || cardsLeft <= 2;
    shuffleMeta.textContent = shufflesLeft > 0 ? `${shufflesLeft} left` : 'Used';
    shuffleBtn.setAttribute('aria-label', `Shuffle the remaining cards, ${shufflesLeft} ${shufflesLeft === 1 ? 'use' : 'uses'} left`);

    doneBtn.disabled = !frozen;
    doneBtn.classList.toggle('is-ready', Boolean(frozen));
    doneBtn.textContent = frozen ? `Collect ${frozen.bonus} coins` : 'Done';
    doneBtn.setAttribute('aria-label', frozen ? `Collect ${frozen.bonus} treat coins and finish` : 'Done, match all pairs first');
  };

  const updateUI = () => {
    const pairs = matched.size / 2;
    const complete = isComplete();

    pairsEl.textContent = `${pairs}/${MATCH_PAIRS}`;
    movesEl.textContent = String(moves);
    comboEl.textContent = `x${Math.max(1, combo)}`;
    comboStatEl.classList.toggle('is-hot', combo >= 2);
    pointsEl.textContent = String(points);

    if (frozen) {
      mascotSayEl.textContent = matchMascotLine({ started: true, pairs, combo, completed: true });
      hintEl.textContent = `Cleared in ${frozen.moves} ${frozen.moves === 1 ? 'move' : 'moves'} with ${frozen.remaining}s to spare — tap Collect for ${frozen.bonus} treat coins!`;
    } else {
      mascotSayEl.textContent = matchMascotLine({ started: Boolean(startedAt), pairs, combo, completed: complete });
      if (!startedAt) {
        hintEl.textContent = 'The clock starts on your first flip. Fewer moves, faster clears and combos mean a bigger tip — up to 15 coins!';
      } else if (combo > 0) {
        hintEl.textContent = `Combo x${combo} alive — the next match is worth ${100 * (combo + 1)} points (${150 * (combo + 1)} for the golden star).`;
      } else {
        hintEl.textContent = 'A miss resets the combo, not your pairs. Next match is worth 100 points (150 for the golden star).';
      }
    }
    updatePowers();
  };

  const drawFace = (kind) => `${kind.svg}${kind.id === MATCH_STAR_ID ? '<span class="mg-mcard-gem">★</span>' : ''}`;

  // Deal a fresh board: the golden star pair + five random faces, all face down.
  const deal = () => {
    clearVisualTimers();
    if (clockTimer) { clearInterval(clockTimer); clockTimer = 0; }
    const kinds = matchRoundKinds();
    deck = shuffle(kinds.flatMap((k) => [k, k]));
    flipped = [];
    matched = new Set();
    moves = 0;
    combo = 0;
    maxCombo = 0;
    points = 0;
    lock = false;
    startedAt = 0;
    deadline = 0;
    hintsLeft = MATCH_HINTS;
    shufflesLeft = MATCH_SHUFFLES;
    peekReady = false;
    peekUsed = false;
    frozen = null;
    warned = new Set();

    board.innerHTML = deck.map((k, i) => {
      const lucky = k.id === MATCH_STAR_ID;
      return `
      <button class="mg-mcard${lucky ? ' is-lucky' : ''}" type="button" data-card="${i}" aria-label="Card ${i + 1}, face down">
        <span class="mg-mcard-inner">
          <span class="mg-mcard-face mg-mcard-back" aria-hidden="true">${MATCH_BACK_EMBLEM}</span>
          <span class="mg-mcard-face mg-mcard-front" aria-hidden="true">${drawFace(k)}</span>
        </span>
      </button>`;
    }).join('');
    cards = Array.from(board.querySelectorAll('.mg-mcard'));
    board.classList.remove('is-over');
    hudEl.classList.remove('is-low', 'is-critical');
    popEl.className = 'mg-combo-pop';
    popEl.textContent = '';
    liveEl.textContent = '';
    updateTimerUI(MATCH_TIME_START * 1000, MATCH_TIME_START);
    updateUI();
  };

  const tick = () => {
    if (game._finished || game._tornDown) return;
    const ms = remainingMs();
    const secs = Math.ceil(ms / 1000);
    updateTimerUI(ms, secs);
    if (ms <= 0) {
      if (!frozen) finish(false, { timedOut: true });
      return;
    }
    const mark = secs <= 10 ? 10 : secs <= 20 ? 20 : 30;
    if (mark < 30 && !warned.has(mark)) {
      warned.add(mark);
      announce(mark === 10 ? 'Ten seconds left!' : mark === 20 ? 'Twenty seconds left.' : 'Thirty seconds left.');
    }
  };

  const startClock = () => {
    if (startedAt || frozen || game._finished) return;
    startedAt = Date.now();
    deadline = startedAt + MATCH_TIME_START * 1000;
    warned = new Set();
    tick();
    announce(`Go! ${MATCH_TIME_START} seconds on the clock.`);
    clockTimer = setInterval(tick, 100);
  };

  const extendTime = (seconds) => {
    if (!startedAt || frozen) return;
    deadline += seconds * 1000;
    const ms = remainingMs();
    updateTimerUI(ms, Math.ceil(ms / 1000));
  };

  const setCardAria = (i, faceUp) => {
    const c = cards[i];
    if (!c) return;
    if (matched.has(i)) c.setAttribute('aria-label', `${deck[i].label}, matched`);
    else c.setAttribute('aria-label', faceUp ? `Card ${i + 1}, ${deck[i].label}` : `Card ${i + 1}, face down`);
  };

  const flipBack = (a, b) => {
    for (const i of [a, b]) {
      const c = cards[i];
      if (!c || matched.has(i)) continue;
      c.classList.remove('is-flipped', 'is-mismatch');
      setCardAria(i, false);
    }
  };

  const freezeWin = () => {
    const remaining = Math.max(0, remainingMs() / 1000);
    const score = matchBoardScore({ points, moves, remaining });
    frozen = {
      score,
      bonus: matchCoins(score),
      moves,
      seconds: startedAt ? Math.round((Date.now() - startedAt) / 1000) : 0,
      remaining: Math.round(remaining),
    };
    if (clockTimer) { clearInterval(clockTimer); clockTimer = 0; }
    board.classList.add('is-over');
    if (timers.pop) { clearTimeout(timers.pop); timers.pop = 0; }
  };

  const playCard = (idx) => {
    if (game._finished || lock || frozen) return;
    if (!Number.isInteger(idx) || !deck[idx] || flipped.includes(idx) || matched.has(idx)) return;
    const btn = cards[idx];
    if (!btn || btn.disabled) return;

    startClock();
    btn.classList.remove('is-mismatch');
    btn.classList.add('is-flipped');
    setCardAria(idx, true);
    flipped.push(idx);
    matchSound('flip');

    if (flipped.length < 2) {
      updateUI();
      return;
    }

    moves += 1;
    const [a, b] = flipped;
    if (deck[a].id === deck[b].id) {
      matched.add(a);
      matched.add(b);
      flipped = [];
      combo += 1;
      maxCombo = Math.max(maxCombo, combo);
      const lucky = deck[a].id === MATCH_STAR_ID;
      const gained = (lucky ? 150 : 100) * combo;
      const timeGain = lucky ? MATCH_STAR_TIME_GAIN : MATCH_TIME_GAIN;
      points += gained;
      extendTime(timeGain);

      let unlockedPeek = false;
      if (combo >= MATCH_PEEK_AT_COMBO && !peekReady && !peekUsed) {
        peekReady = true;
        unlockedPeek = true;
      }

      for (const i of [a, b]) {
        cards[i].classList.add('is-matched');
        cards[i].disabled = true;
        setCardAria(i, true);
      }

      const complete = isComplete();
      if (complete) freezeWin();
      updateUI();

      const secondsLeft = Math.ceil(remainingMs() / 1000);
      if (complete) {
        matchSound('star', Math.max(combo, 3));
        showPop(`All 6 pairs! ${frozen.bonus} coins`, 'is-win is-star');
        announce(`Board cleared in ${moves} moves! Score ${Math.round(frozen.score * 100)} percent, ${frozen.bonus} treat coins earned. Press Collect to finish.`);
        requestAnimationFrame(() => {
          if (!game._finished && !game._tornDown && !doneBtn.disabled) {
            try { doneBtn.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
          }
        });
      } else {
        const popBits = [];
        if (combo >= 2) popBits.push(`Combo x${combo}!`);
        if (combo === 1) popBits.push(lucky ? `Lucky pair! +${gained}` : `+${gained}`);
        else popBits.push(`+${gained}`);
        if (lucky) popBits.push(`★ +${timeGain}s`);
        showPop(popBits.join(' '), lucky ? 'is-star' : '');
        matchSound(lucky ? 'star' : 'match', combo);
        const extra = unlockedPeek ? ' Peek unlocked — press Peek to reveal every card for a moment!' : '';
        announce(`Match! ${deck[a].label}. Combo x${combo}. ${timeGain} seconds added, ${secondsLeft} seconds left.${extra}`);
      }
      return;
    }

    // Mismatch: reset the combo, wiggle both cards, then turn them back over.
    lock = true;
    combo = 0;
    for (const i of [a, b]) cards[i].classList.add('is-mismatch');
    matchSound('miss');
    updateUI();
    mascotSayEl.textContent = 'Oof, no match. Combo reset — shake it off!';
    announce(`No match. Combo reset. ${moves} moves so far.`);
    timers.flip = setTimeout(() => {
      timers.flip = 0;
      if (game._finished || game._tornDown || frozen) return;
      flipBack(a, b);
      flipped = [];
      lock = false;
      updateUI();
    }, MATCH_FLIP_BACK_MS);
  };

  board.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    const btn = target ? target.closest('.mg-mcard') : null;
    if (!btn || !board.contains(btn)) return;
    playCard(Number(btn.dataset.card));
  });

  const revealHint = () => {
    if (game._finished || lock || frozen || flipped.length > 0 || hintsLeft <= 0) return;
    startClock();
    hintsLeft -= 1;
    const pool = [];
    for (let i = 0; i < deck.length; i += 1) if (!matched.has(i)) pool.push(i);
    shuffle(pool);
    const a = pool[0];
    const b = pool.find((i) => i !== a && deck[i].id === deck[a].id);
    if (a === undefined || b === undefined) return;

    lock = true;
    for (const i of [a, b]) {
      cards[i].classList.add('is-flipped', 'is-hint');
      setCardAria(i, true);
    }
    matchSound('power');
    showPop('Hint!', 'is-power');
    updateUI();
    mascotSayEl.textContent = `Psst — cards ${a + 1} and ${b + 1} are a pair. You didn’t hear it from me.`;
    announce(`Hint: cards ${a + 1} and ${b + 1} match — ${deck[a].label}.`);
    timers.hint = setTimeout(() => {
      timers.hint = 0;
      if (game._finished || game._tornDown || frozen) return;
      flipBack(a, b);
      for (const i of [a, b]) cards[i].classList.remove('is-hint');
      lock = false;
      updateUI();
      announce('Hint hidden. Back to the hunt.');
    }, MATCH_HINT_MS);
  };

  const revealAll = () => {
    if (game._finished || lock || frozen || flipped.length > 0 || !peekReady || peekUsed) return;
    startClock();
    peekUsed = true;
    lock = true;
    const hidden = [];
    for (let i = 0; i < deck.length; i += 1) {
      if (matched.has(i)) continue;
      hidden.push(i);
      cards[i].classList.add('is-flipped', 'is-peek');
      setCardAria(i, true);
    }
    matchSound('power');
    showPop('Peek!', 'is-power');
    updateUI();
    mascotSayEl.textContent = 'Peek! Memorise fast — they hide again in a moment.';
    announce('Peek! All remaining cards are revealed for a moment.');
    timers.peek = setTimeout(() => {
      timers.peek = 0;
      if (game._finished || game._tornDown || frozen) return;
      for (const i of hidden) {
        if (matched.has(i)) continue;
        cards[i].classList.remove('is-flipped', 'is-peek');
        setCardAria(i, false);
      }
      lock = false;
      updateUI();
      announce('Peek over. Back to the hunt.');
    }, MATCH_PEEK_MS);
  };

  const shuffleRemaining = () => {
    if (game._finished || lock || frozen || flipped.length > 0 || shufflesLeft <= 0) return;
    const slots = [];
    for (let i = 0; i < deck.length; i += 1) if (!matched.has(i)) slots.push(i);
    if (slots.length <= 2) return;
    startClock();
    shufflesLeft -= 1;
    lock = true;
    if (timers.flip) { clearTimeout(timers.flip); timers.flip = 0; }
    for (const i of slots) {
      cards[i].classList.remove('is-flipped', 'is-mismatch');
      cards[i].classList.add('is-shuffling');
      setCardAria(i, false);
    }
    matchSound('power');
    showPop('Shuffle!', 'is-power');
    updateUI();
    announce('Shuffling the remaining cards.');
    timers.shuffle = setTimeout(() => {
      timers.shuffle = 0;
      if (game._finished || game._tornDown || frozen) return;
      const kinds = shuffle(slots.map((i) => deck[i]));
      slots.forEach((slot, n) => {
        deck[slot] = kinds[n];
        const lucky = deck[slot].id === MATCH_STAR_ID;
        cards[slot].classList.toggle('is-lucky', lucky);
        cards[slot].classList.remove('is-shuffling');
        const front = cards[slot].querySelector('.mg-mcard-front');
        if (front) front.innerHTML = drawFace(deck[slot]);
        setCardAria(slot, false);
      });
      lock = false;
      updateUI();
      mascotSayEl.textContent = 'Fresh positions, same cute faces. Go get ’em!';
      announce('Cards shuffled. Same faces, new places.');
    }, MATCH_SHUFFLE_MS);
  };

  const finish = (cancelled = false, opts = {}) => {
    if (game._finished) return;
    game._finished = true;
    const isCancelled = Boolean(cancelled);
    const timedOut = Boolean(opts.timedOut) && !isCancelled;
    const pairs = matched.size / 2;
    const complete = !isCancelled && !timedOut && pairs >= MATCH_PAIRS && Boolean(frozen);
    const seconds = startedAt ? Math.round((Date.now() - startedAt) / 1000) : 0;
    const timeLeft = complete ? frozen.remaining : Math.max(0, Math.ceil(remainingMs() / 1000));
    const score = complete ? frozen.score : r3(pairs / MATCH_PAIRS);
    const bonus = complete ? frozen.bonus : 0;
    const wasTimedOut = timedOut && !complete;
    if (wasTimedOut) matchSound('timeup');
    teardown(game); // cleanup clears the flip-back timer, hint/peek/shuffle timers and the clock
    notify(onFinish, {
      score,
      bonus,
      cancelled: isCancelled,
      pairs,
      moves,
      seconds,
      timedOut: wasTimedOut,
      timeLeft: wasTimedOut ? 0 : timeLeft,
      maxCombo,
    });
  };

  game.cancel = () => finish(true);
  hintBtn.addEventListener('click', revealHint);
  peekBtn.addEventListener('click', revealAll);
  shuffleBtn.addEventListener('click', shuffleRemaining);
  doneBtn.addEventListener('click', () => {
    if (game._finished || !frozen) return;
    matchSound('win');
    finish(false);
  });
  ui.closeBtn.addEventListener('click', () => game.cancel());

  deal();
  mountGame(game);
}

/* ---------------- force close ---------------- */

/**
 * Force-closes whichever mini-game is currently open (safe to call when none is).
 * Closing early reports onFinish({ ..., bonus: 0, cancelled: true }) exactly once.
 */
export function closeMiniGame() {
  // Loop: a finish callback may open another game (its start* calls closeMiniGame()
  // re-entrantly, which already closes it); loop so nothing is left open either way.
  while (activeGame) {
    const g = activeGame;
    try {
      if (typeof g.cancel === 'function') g.cancel();
    } finally {
      if (!g._tornDown) teardown(g);
      // Safety: never spin forever if a cancel() failed to clear activeGame.
      if (activeGame === g) activeGame = null;
    }
  }
}
