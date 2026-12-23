/* =========================================================
   Headless smoke test for public/js/scene3d.js

   Runs the real 3D engine against a stubbed WebGL2 context and
   stubbed 2D canvases. It cannot judge visuals or shaders, but it
   does build every room, run animation frames and call the whole
   public api, so JavaScript errors in scene code surface here.

   Usage: node scripts/smoke3d.mjs
   ========================================================= */

import assert from 'node:assert/strict';

/* ---------------- fake WebGL2 context ---------------- */

const GLC = {
  COMPILE_STATUS: 0x8b81, LINK_STATUS: 0x8b82, ACTIVE_UNIFORMS: 0x8b86, ACTIVE_ATTRIBUTES: 0x8b89,
  MAX_SAMPLES: 0x8d57, VERSION: 0x1f02, VENDOR: 0x1f00, RENDERER: 0x1f01, SHADING_LANGUAGE_VERSION: 0x8b8c,
  SCISSOR_BOX: 0x0c10, VIEWPORT: 0x0ba2, MAX_VIEWPORT_DIMS: 0x0d3a, MAX_TEXTURE_SIZE: 0x0d33,
  MAX_CUBE_MAP_TEXTURE_SIZE: 0x851c, MAX_3D_TEXTURE_SIZE: 0x8073, MAX_RENDERBUFFER_SIZE: 0x84e8,
  FRAMEBUFFER_COMPLETE: 0x8cd5,
};

const glCalls = { draw: 0, texImage: 0, useProgram: 0 };

function makeGL(canvas) {
  const base = {
    canvas,
    getContextAttributes: () => ({ alpha: true, antialias: true, depth: true, stencil: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'default' }),
    isContextLost: () => false,
    getSupportedExtensions: () => ['EXT_texture_filter_anisotropic', 'WEBGL_lose_context'],
    getExtension: (name) => (name === 'EXT_texture_filter_anisotropic' ? { MAX_TEXTURE_MAX_ANISOTROPY_EXT: 0x84ff } : name === 'WEBGL_lose_context' ? { loseContext() {}, restoreContext() {} } : null),
    getParameter: (p) => {
      if (p === GLC.VERSION) return 'WebGL 2.0 (fake)';
      if (p === GLC.VENDOR || p === GLC.RENDERER || p === GLC.SHADING_LANGUAGE_VERSION) return 'fake';
      if (p === GLC.SCISSOR_BOX || p === GLC.VIEWPORT) return new Int32Array([0, 0, canvas.width, canvas.height]);
      if (p === GLC.MAX_VIEWPORT_DIMS) return new Int32Array([4096, 4096]);
      if (p === GLC.MAX_TEXTURE_SIZE || p === GLC.MAX_CUBE_MAP_TEXTURE_SIZE || p === GLC.MAX_3D_TEXTURE_SIZE || p === GLC.MAX_RENDERBUFFER_SIZE) return 4096;
      if (p === GLC.MAX_SAMPLES) return 4;
      return 16;
    },
    getShaderPrecisionFormat: () => ({ rangeMin: 127, rangeMax: 127, precision: 23 }),
    getShaderParameter: (s, p) => (p === GLC.COMPILE_STATUS ? true : 0),
    getProgramParameter: (pr, p) => (p === GLC.LINK_STATUS ? true : 0),
    getShaderInfoLog: () => '',
    getProgramInfoLog: () => '',
    getUniformLocation: () => null,
    getAttribLocation: () => 0,
    checkFramebufferStatus: () => GLC.FRAMEBUFFER_COMPLETE,
    getError: () => 0,
    drawElements: () => { glCalls.draw++; },
    drawArrays: () => { glCalls.draw++; },
    texImage2D: () => { glCalls.texImage++; },
    useProgram: () => { glCalls.useProgram++; },
    createShader: () => ({}), createProgram: () => ({}), createTexture: () => ({}), createBuffer: () => ({}),
    createFramebuffer: () => ({}), createRenderbuffer: () => ({}), createVertexArray: () => ({}), createSampler: () => ({}),
    createQuery: () => ({}), createTransformFeedback: () => ({}),
  };
  return new Proxy(base, {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (prop in GLC) return GLC[prop];
      if (typeof prop === 'string' && /^[A-Z0-9_]+$/.test(prop)) return 0; // unknown GL enum
      return () => undefined; // unknown GL command
    },
  });
}

/* ---------------- fake DOM ---------------- */

const grad = { addColorStop() {} };
function make2D(canvas) {
  const base = {
    canvas,
    measureText: () => ({ width: 10 }),
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    createConicGradient: () => grad,
    createPattern: () => ({}),
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h }),
  };
  return new Proxy(base, {
    get(target, prop) {
      if (prop in target) return target[prop];
      return () => undefined;
    },
    set(target, prop, value) { target[prop] = value; return true; },
  });
}

function makeCanvas(w = 900, h = 500) {
  const canvas = {
    width: 300, height: 150, clientWidth: w, clientHeight: h, style: {},
    addEventListener() {}, removeEventListener() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: w, height: h, right: w, bottom: h }),
    toDataURL: () => 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
    getContext(type) {
      if (type === '2d') return make2D(canvas);
      if (String(type).startsWith('webgl')) return makeGL(canvas);
      return null;
    },
  };
  return canvas;
}

const rafQueue = [];
/* Deterministic clock: the scene schedules steps with performance.now() while frames are driven
   by the rAF timestamp, so both must come from the same fake clock or timed steps never finish. */
let fakeNow = performance.now();
performance.now = () => fakeNow;
globalThis.window = Object.assign(globalThis, {
  devicePixelRatio: 1, innerWidth: 1365, innerHeight: 860,
  addEventListener() {}, removeEventListener() {},
});
globalThis.document = {
  createElement(tag) { return String(tag).toLowerCase() === 'canvas' ? makeCanvas() : { style: {} }; },
  createElementNS() { return makeCanvas(); },
};
globalThis.requestAnimationFrame = (cb) => { rafQueue.push(cb); return rafQueue.length; };
globalThis.cancelAnimationFrame = () => {};

/* ---------------- load the engine ---------------- */

const { createDiorama } = await import('../public/js/scene3d.js');
const { FURNITURE, FOODS, TOYS } = await import('../public/js/data.js');

const flushRaf = (times = 1, step = 16) => {
  for (let i = 0; i < times; i++) {
    const pending = rafQueue.splice(0, rafQueue.length);
    fakeNow += step;
    for (const cb of pending) cb(fakeNow);
  }
};

const errors = [];
const origWarn = console.warn;
console.warn = (...a) => { errors.push(a.join(' ')); };

const canvas = makeCanvas(900, 500);
const d = createDiorama(canvas);
console.log('created diorama, renderer ok');

const ROOMS = ['living', 'kitchen', 'bedroom', 'bathroom'];
const SHOP_FURNITURE = FURNITURE.filter((f) => f.room);
const baseState = () => ({
  needs: { hunger: 80, water: 70, joy: 65, energy: 60, coat: 75, clean: 78, litter: 82 },
  bowls: { food: 0.8, water: 0.5 },
  furniture: [],
  stowed: [],
  bowlFood: 'kibble',
  photos: [],
  catWear: 'none',
  catLook: {},
});
const allFurniture = () => ({ ...baseState(), furniture: SHOP_FURNITURE.map((f) => f.id), bowlFood: 'salmon' });

const phaseOf = (name) => name;
const step = (label, fn) => {
  const before = errors.length;
  fn();
  const added = errors.slice(before);
  console.log(`${added.length ? 'WARN' : 'ok  '} ${label}${added.length ? ' → ' + added.join(' | ') : ''}`);
};

// 1. every room with an empty house, day and night
for (const room of ROOMS) {
  step(`setRoom(${room}) empty, day`, () => { d.setPhase('day'); d.setRoom(room, baseState()); });
  step(`setRoom(${room}) all furniture, night`, () => { d.setPhase('night'); d.setRoom(room, allFurniture()); });
  step(`render frames in ${room}`, () => { flushRaf(6); d.render(); });
}

// 2. every shop item with a room is furniture; wearables are not room furniture
assert.ok(SHOP_FURNITURE.length >= 12, 'data.js still defines room furniture');
assert.ok(SHOP_FURNITURE.every((f) => ROOMS.includes(f.room)), 'every furniture room exists in the engine');

// 3. bowls and phases
for (const phase of ['dawn', 'day', 'dusk', 'night']) {
  step(`setPhase(${phase})`, () => { d.setPhase(phase); flushRaf(2); });
}
step('syncBowls full', () => { d.syncBowls({ bowls: { food: 1, water: 1 } }); });
step('syncBowls half', () => { d.syncBowls({ bowls: { food: 0.4, water: 0.2 } }); });
step('syncBowls empty', () => { d.syncBowls({ bowls: { food: 0, water: 0 } }); flushRaf(2); });
step('syncLitter clean', () => { d.syncLitter({ needs: { litter: 95 } }); });
step('syncLitter dirty', () => { d.syncLitter({ needs: { litter: 10 } }); flushRaf(2); });

// 4. cat behaviour api
d.setRoom('living', allFurniture());
for (const act of ['cuddle', 'window', 'nook', 'cattree', 'lookself']) step(`goTo(${act}) in living`, () => { d.goTo(act); flushRaf(8, 130); });
d.setRoom('bedroom', allFurniture());
for (const act of ['nap', 'story', 'cuddle']) step(`goTo(${act}) in bedroom`, () => { d.goTo(act); flushRaf(8, 130); });
d.setRoom('bathroom', allFurniture());
for (const act of ['wash', 'toilet']) step(`goTo(${act}) in bathroom`, () => { d.goTo(act); flushRaf(8, 130); });
d.setRoom('living', allFurniture());
step('wake()', () => { d.wake(); flushRaf(3); });
step('petCat()', () => { d.petCat(); flushRaf(3); });
step('danaiWave()', () => { d.danaiWave(); flushRaf(3); });
step('setCatCarried true/false', () => { d.setCatCarried(true); flushRaf(3); d.setCatCarried(false); flushRaf(3); });
d.setRoom('kitchen', allFurniture());
step('eat() in kitchen', () => { d.eat(); flushRaf(8, 130); });
step('drink() in kitchen', () => { d.drink(); flushRaf(8, 130); });
step('moveCat()', () => { d.moveCat(1.5, 1.2, 'walk'); flushRaf(10); });

// 4b. Danai's activities
for (const action of ['serve', 'water', 'pet', 'brush', 'treat', 'cheer', 'story', 'tuck', 'window', 'wave', 'read', 'wash', 'scoop', 'cuddle']) {
  step(`danaiDo(${action})`, () => { d.danaiDo(action); flushRaf(10, 160); });
}

// 5. toy chase + toys
d.setRoom('living', allFurniture());
for (const toy of ['feather', 'paper', 'mouse', 'laser', 'banana', 'puzzle', 'bubbles']) {
  step(`chase with ${toy}`, () => {
    d.chaseStart(toy); flushRaf(12, 60);
    const p = d.toyScreen();
    assert.ok(p && Number.isFinite(p.x) && Number.isFinite(p.y), 'toyScreen returns finite coords');
    d.chaseCaught(); flushRaf(12, 60);
  });
  step('chaseStop', () => { d.chaseStop(); flushRaf(3); });
}

// 6. treat toss
step('tossTreat()', () => { d.tossTreat(1.2, 0.8); flushRaf(20, 80); });
step('tossTreat() far corner', () => { d.tossTreat(-3.5, -3.2); flushRaf(20, 80); });

// 7. projection, picking, anchors
for (const room of ROOMS) {
  d.setRoom(room, allFurniture());
  step(`anchors + project in ${room}`, () => {
    const anchors = d.getAnchors();
    assert.ok(anchors.length >= 1, `${room} has anchors`);
    for (const a of anchors) {
      const p = d.project(a.pos);
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y), 'project returns numbers');
      assert.ok(a.label && a.action, 'anchor has label and action');
    }
    console.log(`     ${room} anchors: ${anchors.map((a) => `${a.action}@${a.label}`).join(', ')}`);
  });
  step(`floorPoint/pointerPick/catScreen in ${room}`, () => {
    const f = d.floorPoint(450, 300);
    assert.ok(f && Number.isFinite(f.x) && Number.isFinite(f.z), 'floorPoint returns x/z');
    const hit = d.pointerPick(450, 300);
    assert.ok(hit === null || ['toy', 'cat', 'danai', 'room'].includes(hit) || /^act:[a-z-]+$/.test(hit), `pointerPick returns a known hit (${hit})`);
    const cs = d.catScreen();
    assert.ok(cs && Number.isFinite(cs.x) && Number.isFinite(cs.y), 'catScreen returns percent coords');
  });
}

// 8. rapid room switching (guards against stale timers)
step('rapid room switching', () => {
  for (let i = 0; i < 8; i++) { d.setRoom(ROOMS[i % ROOMS.length], allFurniture()); flushRaf(20, 130); }
});

// 9. snapshot capture
d.setRoom('living', allFurniture());
step('capture()', () => {
  const img = d.capture(0.72, 720);
  assert.ok(img.startsWith('data:image/'), 'capture returns a data URL');
});

// 10. toy via setToy
for (const toy of ['feather', 'paper', 'mouse', 'laser', 'banana', 'puzzle', 'bubbles']) step(`setToy(${toy})`, () => { d.setToy(toy); flushRaf(4); });
step('setCatLook / setCatWear / setDanaiLook', () => {
  d.setCatLook({ fur: 'cinnamon', eyes: 'olive', nose: 'terracotta' });
  d.setCatWear('wear-bandana'); d.setCatWear('none');
  d.setDanaiLook({ hair: 'long', glasses: false });
  flushRaf(2);
});
// Every shoes x socks customisation renders without errors (all 7 shoe styles with all 5 sock options).
step('Rin shoes & socks: every option applies and renders', () => {
  const shoes = ['maryJanes', 'pinkSneakers', 'bunnySlippers', 'rainBoots', 'balletFlats', 'platforms', 'sandals'];
  const socks = ['whiteKnee', 'pinkFrilly', 'blackTights', 'striped', 'bare'];
  for (const s of shoes) for (const k of socks) {
    d.setDanaiLook({ shoes: s, socks: k, top: s === 'rainBoots' ? 'kitty' : 'pink' });
    flushRaf(1, 16);
  }
  for (const bad of [{ shoes: 'moonBoots' }, { socks: 'chainmail' }, { shoes: null, socks: undefined }]) {
    d.setDanaiLook(bad);
    flushRaf(1, 16);
  }
  d.setDanaiLook({});
  flushRaf(1, 16);
});
step('rotateView actions', () => { for (const v of ['left', 'right', 'up', 'down', 'in', 'out', 'reset']) d.rotateView(v); flushRaf(2); });
step('api surface', () => {
  for (const fn of ['setRoom', 'setPhase', 'setToy', 'goTo', 'danaiDo', 'danaiWave', 'danaiStatus', 'petCat', 'swatTree', 'wake', 'eat', 'drink', 'moveCat', 'tossTreat', 'chaseStart', 'chaseCaught', 'chaseStop', 'toggleLamp', 'toggleFairy', 'toggleFountain', 'spinVinyl', 'syncBowls', 'syncLitter', 'capture', 'render', 'resize', 'getAnchors', 'project', 'floorPoint', 'pointerPick', 'catScreen', 'toyScreen', 'visitorCome', 'visitorLeave', 'visitorTalk', 'visitorHide', 'visitorStatus', 'visitorScreen', 'danaiEat', 'danaiScreen', 'parkSetEncounter', 'parkClearEncounter', 'parkGreet', 'parkPet', 'parkTalk', 'parkState', 'setParkGifts']) {
    assert.equal(typeof d[fn], 'function', `api.${fn} exists`);
  }
});

// 11. resize
step('resize after canvas growth', () => {
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1280, height: 640, right: 1280, bottom: 640 });
  flushRaf(3);
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  assert.equal(canvas.width, 1280 * ratio, 'renderer resized the backing store');
});

// 12. Danai's own wander between rooms: she walks through the blue door, the app hears about the
// new room through onDanaiRoom and swaps the room in with her stepping in through its door.
d.onDanaiRoom = (room) => { d.arrivedIn = room; d.setRoom(room, allFurniture(), { fromDoor: true, catHere: false }); };
d.arrivedIn = null;
step('own trip: living -> kitchen via onDanaiRoom', () => {
  d.setRoom('living', allFurniture());
  d.walkThroughDoor({ auto: true, to: 'kitchen', onGone: () => { if (typeof d.onDanaiRoom === 'function') d.onDanaiRoom('kitchen'); } });
  flushRaf(140, 60);                       // one monotonic run: walk to the door, open it, step through, step in next door
  assert.equal(d.arrivedIn, 'kitchen', 'Danai arrived in the kitchen');
  flushRaf(30, 90);
  assert.equal(d.isCatHere(), false, 'Ash stays in the room he was left in');
});
step('own trip from every other room', () => {
  for (const room of ROOMS) {
    d.arrivedIn = null;
    d.setRoom(room, allFurniture());
    const to = ROOMS[(ROOMS.indexOf(room) + 1) % ROOMS.length];
    d.walkThroughDoor({ auto: true, to, onGone: () => d.onDanaiRoom(to) });
    flushRaf(140, 60);
    assert.equal(d.arrivedIn, to, `Danai arrived in ${to} from ${room}`);
  }
});
step('player request cancels her own trip', () => {
  d.setRoom('living', allFurniture());
  let gone = false;
  d.walkThroughDoor({ auto: true, to: 'bedroom', onGone: () => { gone = true; } });
  flushRaf(5, 60);
  d.danaiDo('pet'); flushRaf(40, 90);
  assert.equal(gone, false, 'auto trip was called off');
  assert.equal(d.isCatHere(), true, 'Ash is still here');
});

// 13. Visitors: Danny and Noya share one rig and stay independent of each other.
step('visitors: Noya enters, plays, talks and leaves; Danny stays independent', () => {
  // Rin's own wander between rooms is covered above; switch it off here so a random auto-trip
  // can never swap the room out from under a visitor mid-test.
  d.onDanaiRoom = null;
  d.setRoom('living', allFurniture());
  d.visitorHide();
  assert.equal(d.visitorStatus('danny'), 'hidden', 'Danny starts hidden');
  assert.equal(d.visitorStatus('noya'), 'hidden', 'Noya starts hidden');
  assert.equal(d.visitorCome('noya'), true, 'Noya walks in');
  flushRaf(240, 30);
  assert.equal(d.visitorStatus('noya'), 'play', 'Noya is playing with Mochi');
  assert.equal(d.visitorStatus('danny'), 'hidden', 'Danny is still hidden');
  const vAnchors = d.getAnchors();
  assert.ok(vAnchors.some((a) => a.action === 'visitor-talk' && a.label === 'Noya'), 'Noya gets a talk anchor');
  assert.ok(!vAnchors.some((a) => a.action === 'visitor-talk' && a.label === 'Danny'), 'Danny has no anchor yet');
  const sc = d.visitorScreen('noya');
  assert.ok(sc && Number.isFinite(sc.x) && Number.isFinite(sc.y), 'visitorScreen(noya) returns coords');
  assert.equal(d.visitorTalk(5000, 'noya'), true, 'Noya stops to talk');
  assert.equal(d.visitorStatus('noya'), 'talk', 'Noya is talking');
  flushRaf(100, 60);
  assert.equal(d.visitorStatus('noya'), 'play', 'Noya goes back to playing after chatting');
  assert.equal(d.visitorLeave('noya'), true, 'Noya starts leaving');
  flushRaf(300, 60);
  assert.equal(d.visitorStatus('noya'), 'hidden', 'Noya is gone after leaving');
  assert.equal(d.visitorCome('danny'), true, 'Danny walks in');
  flushRaf(240, 30);
  assert.equal(d.visitorStatus('danny'), 'play', 'Danny is playing with Mochi');
  assert.equal(d.visitorStatus('noya'), 'hidden', 'Noya stays hidden');
  d.visitorHide('danny');
  assert.equal(d.visitorStatus('danny'), 'hidden', 'Danny can be hidden on demand');
  d.visitorHide();
  assert.equal(d.visitorStatus('noya'), 'hidden', 'Noya is still hidden after a full clear');
});

// 13b. Visiting animals play with Mochi: Zippy (Noya's fluffy cheetah cub) at home, and park friends' animals in the park.
step('pet play: Zippy plays with Mochi in the living room, and park animals play in the park', () => {
  d.setPhase('day');
  d.setRoom('living', allFurniture());
  d.visitorHide();
  flushRaf(30, 30);
  assert.equal(typeof d.petPlayInfo, 'function', 'api.petPlayInfo exists');
  assert.equal(d.petPlayInfo('noya'), null, 'no Zippy on screen before Noya arrives');
  assert.equal(d.visitorCome('noya'), true, 'Noya walks in');
  // Sample across many short runs: Zippy goes off to play, but pauses beside Noya whenever Noya
  // leans down to fuss Mochi, so a single snapshot can land on a pause.
  let info = null, sawPlay = false, sawHeart = false, closest = 99, inside = true, sawMode = '';
  for (let i = 0; i < 100; i++) {
    flushRaf(4, 30);
    const p = d.petPlayInfo('noya');
    if (!p) continue;
    info = p;
    assert.equal(p.petKind, 'cheetah', 'Noya\'s animal is the cheetah cub');
    if (p.on) {
      sawPlay = true; sawMode = sawMode || p.mode; closest = Math.min(closest, p.dist);
      if (Math.abs(p.pet.x) > p.bound + 0.01 || Math.abs(p.pet.z) > p.bound + 0.01) inside = false;
    }
    if (p.heart) sawHeart = true;
  }
  assert.ok(info, 'Zippy is on screen with Noya');
  assert.ok(sawPlay, 'Zippy goes off to play with Mochi while Noya settles in');
  assert.ok(sawMode === 'greet' || sawMode === 'sniff', `Zippy opens with a play-bow (mode: ${sawMode})`);
  assert.ok(closest < 1.9, `Zippy comes over to Mochi to play (closest ${closest.toFixed(2)})`);
  assert.ok(sawHeart, 'a heart pops up between them while they play');
  assert.ok(inside, 'Zippy stays inside the room bounds while playing');
  d.visitorLeave('noya');
  for (let i = 0; i < 120 && d.petPlayInfo('noya'); i++) flushRaf(4, 30);
  assert.equal(d.visitorStatus('noya'), 'hidden', 'Noya and Zippy head home');
  assert.equal(d.petPlayInfo('noya'), null, 'Zippy is hidden once Noya has gone');

  // In the park, the neighbour's animal plays with Mochi too
  d.setRoom('park', allFurniture());
  flushRaf(6, 30);
  assert.equal(d.parkSetEncounter('harry'), true, 'Harry and Biscuit arrive in the park');
  let pinfo = null, pPlay = false, pClose = 99;
  for (let i = 0; i < 100; i++) {
    flushRaf(4, 30);
    const p = d.petPlayInfo('harry');
    if (!p || p.room !== 'park') continue;
    pinfo = p;
    if (p.on) { pPlay = true; pClose = Math.min(pClose, p.dist); }
  }
  assert.ok(pinfo && pinfo.room === 'park', 'Biscuit is in the park with Mochi');
  assert.ok(pPlay, 'Biscuit plays with Mochi in the park');
  assert.ok(pClose < 2.6, `Biscuit comes over to Mochi in the park (closest ${pClose.toFixed(2)})`);
  d.parkClearEncounter();
  flushRaf(4, 30);
  assert.equal(d.petPlayInfo('harry'), null, 'park play stops when the encounter ends');
  d.setRoom('living', allFurniture());
  flushRaf(4, 30);
});

// 14. Eating one of Noya's heart chocolates: Rin lifts it to her lips, takes bites and chews, then finishes.
step('chocolate: Rin lifts a heart chocolate, chews and finishes', () => {
  d.setRoom('living', allFurniture());
  flushRaf(2, 200);
  d.danaiEat();
  flushRaf(3, 50);
  assert.match(d.danaiSpot().act, /^eat:/, 'Rin is in her eating pose');
  const es = d.danaiScreen();
  assert.ok(es && Number.isFinite(es.x) && Number.isFinite(es.y), 'danaiScreen returns coords');
  // she may first finish whatever little idle task she was on, so give her up to 20 s of frames
  for (let i = 0; i < 100 && d.danaiSpot().act; i++) flushRaf(2, 100);
  assert.equal(d.danaiSpot().act, '', 'she finishes the chocolate and goes back to idling');
});

step('park: encounter animations and keepsake gifts', () => {
  d.setPhase('day');
  d.setRoom('park', allFurniture());
  flushRaf(4);
  assert.equal(d.parkSetEncounter('harry'), true, 'parkSetEncounter(harry) works');
  assert.equal(d.parkGreet(), true, 'parkGreet waves in the park');
  assert.equal(d.parkPet(), true, 'parkPet pets the animal in the park');
  flushRaf(6);
  let ps = d.parkState();
  assert.ok(ps && typeof ps.talk === 'boolean' && typeof ps.greet === 'boolean' && typeof ps.pet === 'boolean', 'parkState returns the animation flags');
  assert.equal(d.parkTalk(2400), true, 'parkTalk starts a chat with the neighbour');
  flushRaf(2, 16);
  assert.equal(d.parkState().talk, true, 'parkState reports talking while active');
  flushRaf(40, 100);
  assert.equal(d.parkState().talk, false, 'talking finishes after its duration');
  assert.equal(d.parkSetEncounter('priya'), true, 'parkSetEncounter switches neighbour');
  flushRaf(4);
  d.parkClearEncounter();
  d.setRoom('living', allFurniture());
  flushRaf(2, 16);
  assert.equal(d.parkTalk(2000), false, 'parkTalk is ignored outside the park');
  assert.equal(d.parkState().talk, false, 'parkState is quiet outside the park');
  assert.equal(d.setParkGifts(['clover', 'tote', 'crocplush', 'bows', 'posy']), 5, 'all five keepsakes shown');
  flushRaf(4);
  assert.equal(d.setParkGifts([]), 0, 'keepsakes can be hidden again');
  flushRaf(2);
});

// 15. The little home comforts are idle-only props: none of them is a hotspot, and none carries a
//     hover/click action on its meshes — yet each routine still plays in its room when Rin is asked
//     to do it (diorama.danaiDo) and on her own idle schedule.
step('home comforts: idle props have no hotspot or click action, and each routine still plays in its room', () => {
  const comforts = [['living', 'read'], ['living', 'tea'], ['kitchen', 'cuppa'], ['kitchen', 'bake'], ['bedroom', 'journal'], ['bedroom', 'yoga'], ['bathroom', 'teeth'], ['bathroom', 'skincare']];
  for (const [room, act] of comforts) {
    d.setRoom(room, allFurniture());
    flushRaf(2, 20);
    const anchors = d.getAnchors().map((a) => a.action);
    assert.ok(!anchors.includes(act), `the ${room} has no hotspot for the idle prop ${act}`);
    assert.ok(!d.roomActions().includes(act), `nothing in the ${room} is hoverable/clickable for ${act}`);
    d.danaiDo(act);
    const seen = new Set();
    for (let i = 0; i < 160 && !seen.has(act); i++) {
      flushRaf(1, 80);
      const a = d.danaiSpot().act;
      if (a) seen.add(a.split(':')[0]);
    }
    assert.ok(seen.has(act), `danaiDo(${act}) plays in the ${room} (saw: ${[...seen].join(', ') || 'nothing'})`);
  }
  d.setRoom('living', allFurniture());
  flushRaf(3, 20);
});

// 15b. Where the moved props and their routines sit now.
step('prop placement: yoga mat at the window, desk beside the bed, toilet seated at the seat', () => {
  const untilPerform = (name, max = 300) => {
    for (let i = 0; i < max; i++) {
      flushRaf(1, 80);
      const sp = d.danaiSpot();
      if ((sp.act || '').startsWith(name + ':perform')) return sp;
    }
    return null;
  };
  d.setRoom('bedroom', allFurniture());
  flushRaf(3, 20);
  d.danaiDo('yoga');
  let sp = untilPerform('yoga');
  assert.ok(sp, 'yoga reaches its performance');
  assert.ok(Math.abs(sp.x + 1.0) < 0.06 && Math.abs(sp.z + 3.82) < 0.06, `yoga happens on the mat by the window (at ${sp.x.toFixed(2)}, ${sp.z.toFixed(2)})`);
  for (let i = 0; i < 240 && d.danaiSpot().act; i++) flushRaf(1, 80);
  d.danaiDo('journal');
  sp = untilPerform('journal');
  assert.ok(sp, 'journal reaches its performance');
  assert.ok(Math.abs(sp.x - 3.71) < 0.06 && Math.abs(sp.z + 2.7) < 0.06, `journal happens on the cushion beside the bed (at ${sp.x.toFixed(2)}, ${sp.z.toFixed(2)})`);
  for (let i = 0; i < 260 && d.danaiSpot().act; i++) flushRaf(1, 80);
  d.setRoom('bathroom', allFurniture());
  flushRaf(3, 20);
  d.danaiDo('pop');
  sp = untilPerform('pop');
  assert.ok(sp, 'pop reaches its performance');
  assert.ok(sp.x > 4.08 && sp.x < 4.3 && Math.abs(sp.z + 0.95) < 0.08, `she sits on the close-stool seat itself (at ${sp.x.toFixed(2)}, ${sp.z.toFixed(2)})`);
  for (let i = 0; i < 300 && d.danaiSpot().act; i++) flushRaf(1, 80);
  d.setRoom('living', allFurniture());
  flushRaf(3, 20);
});

// 16. The shower: an idle prop (no hotspot) that only starts in the bathroom; danaiDo('shower') drives it on
//     demand (this is what the ?shower=1 demo hook calls).
step('shower: idle prop with no hotspot drives Rin\u2019s shower in the bathroom; ignored in other rooms', () => {
  d.setRoom('living', allFurniture());
  flushRaf(2, 20);
  assert.ok(!d.getAnchors().some((a) => a.action === 'shower'), 'no shower hotspot in the living room');
  d.danaiDo('shower');
  for (let i = 0; i < 8; i++) {
    flushRaf(1, 60);
    assert.notEqual((d.danaiSpot().act || '').split(':')[0], 'shower', 'the shower does not start outside the bathroom');
  }
  d.setRoom('bathroom', allFurniture());
  flushRaf(3, 20);
  assert.ok(!d.getAnchors().some((a) => a.action === 'shower'), 'the bathroom shower is an idle prop (no hotspot)');
  assert.ok(!d.roomActions().includes('shower'), 'nothing in the bathroom is hoverable/clickable for the shower');
  d.danaiDo('shower');
  const seen = new Set();
  for (let i = 0; i < 220 && !seen.has('shower:perform'); i++) {
    flushRaf(1, 80);
    const a = d.danaiSpot().act; if (a) seen.add(a);
  }
  assert.ok(seen.has('shower:perform'), `danaiDo('shower') reaches the shower performance (saw: ${[...seen].join(', ') || 'nothing'})`);
  // let the whole shower play out (spray, lather, towel wrap) and return to idling
  for (let i = 0; i < 220 && d.danaiSpot().act; i++) flushRaf(1, 80);
  assert.equal(d.danaiSpot().act, '', 'the shower finishes and she goes back to idling');
  d.setRoom('living', allFurniture());
  flushRaf(3, 20);
});

// 20. new api surface
step('new api: handheld phone view, cat mood readout and cat position', () => {
  for (const fn of ['setPhoneView', 'phoneView', 'catMood', 'catSpot']) assert.equal(typeof d[fn], 'function', `api.${fn} exists`);
});

// 21. furniture moves: bowls on the kitchen rug, side table on the bedroom rug, litter tray flush to the edge
step('moved props: bowls in the middle of the kitchen rug, side table on the bedroom rug, litter tray against the right-hand edge', () => {
  // --- kitchen: feeding mat + bowls centred on the rug at (0.6, 1.7) ---
  d.setRoom('kitchen', allFurniture());
  flushRaf(3, 20);
  const anchors = d.getAnchors();
  const feed = anchors.find((a) => a.action === 'feed'), water = anchors.find((a) => a.action === 'water');
  assert.ok(feed && water, 'feed and water anchors exist');
  assert.ok(Math.abs(feed.pos.x - 0.15) < 0.01 && Math.abs(feed.pos.z - 1.7) < 0.01, `food bowl anchor on the rug at (0.15, 1.7), got (${feed.pos.x}, ${feed.pos.z})`);
  assert.ok(Math.abs(water.pos.x - 1.0) < 0.01 && Math.abs(water.pos.z - 1.7) < 0.01, 'water bowl anchor on the rug at (1.0, 1.7)');
  // Mochi walks up to the bowls from the front (z = 2.5) and eats / drinks there
  // (Rin sometimes reaches down to fuss Mochi as he trots past, which pauses him; calling the bowl again
  //  gets him going, so the helper allows one retry before judging where he ended up)
  const untilCatAt = (tx, tz, max = 140, retry = null) => {
    for (let i = 0; i < max; i++) { flushRaf(1, 40); const p = d.catSpot(); if (Math.abs(p.x - tx) < 0.06 && Math.abs(p.z - tz) < 0.06) return p; }
    if (retry) { retry(); return untilCatAt(tx, tz, max, null); }
    return d.catSpot();
  };
  d.eat();
  let cp = untilCatAt(0.15, 2.5, 140, () => d.eat());
  assert.ok(Math.abs(cp.x - 0.15) < 0.08 && Math.abs(cp.z - 2.5) < 0.08, `eat() walks Mochi to the food bowl on the rug (at ${cp.x.toFixed(2)}, ${cp.z.toFixed(2)})`);
  d.drink();
  cp = untilCatAt(1.0, 2.5, 140, () => d.drink());
  assert.ok(Math.abs(cp.x - 1.0) < 0.08 && Math.abs(cp.z - 2.5) < 0.08, `drink() walks Mochi to the water bowl on the rug (at ${cp.x.toFixed(2)}, ${cp.z.toFixed(2)})`);
  // Rin serves dinner / pours water from in front of the mat
  for (const act of ['serve', 'water']) {
    d.danaiDo(act);
    let seen = null;
    for (let i = 0; i < 260 && !seen; i++) {
      flushRaf(1, 80);
      const sp = d.danaiSpot();
      if ((sp.act || '').startsWith(act + ':perform')) seen = sp;
    }
    assert.ok(seen, `danaiDo('${act}') reaches its performance`);
    const tx = act === 'serve' ? 0.15 : 1.0, tz = act === 'serve' ? 0.9 : 0.95;
    assert.ok(Math.abs(seen.x - tx) < 0.08 && Math.abs(seen.z - tz) < 0.08, `${act} moved with the bowls (at ${seen.x.toFixed(2)}, ${seen.z.toFixed(2)})`);
    for (let i = 0; i < 200 && d.danaiSpot().act; i++) flushRaf(1, 80);
  }
  assert.ok(!d.roomActions().includes('side'), 'sanity: unknown actions are absent');

  // --- bedroom: the side table is scenery on the rug at (-0.3, 1.7) — nothing clickable, nothing to collide with ---
  d.setRoom('bedroom', allFurniture());
  flushRaf(3, 20);
  assert.ok(d.danaiDo('journal') !== false, 'bedroom routines still start');
  for (let i = 0; i < 200 && d.danaiSpot().act; i++) flushRaf(1, 80);

  // --- bathroom: litter tray turned to sit flush against the right-hand edge (entrance facing -x) ---
  d.setRoom('bathroom', allFurniture());
  flushRaf(3, 20);
  const scoop = d.getAnchors().find((a) => a.action === 'scoop');
  assert.ok(scoop, 'scoop anchor exists');
  assert.ok(Math.abs(scoop.pos.x - 3.95) < 0.01 && Math.abs(scoop.pos.z - 1.75) < 0.01, `scoop anchor at (3.95, 1.75), got (${scoop.pos.x}, ${scoop.pos.z})`);
  d.danaiDo('scoop');
  let sp2 = null;
  for (let i = 0; i < 200 && !sp2; i++) { flushRaf(1, 80); const s2 = d.danaiSpot(); if ((s2.act || '').startsWith('scoop:perform')) sp2 = s2; }
  assert.ok(sp2, "danaiDo('scoop') reaches its performance");
  assert.ok(Math.abs(sp2.x - 3.05) < 0.08 && Math.abs(sp2.z - 1.85) < 0.08, `scoop spot stands in front of the tray entrance (at ${sp2.x.toFixed(2)}, ${sp2.z.toFixed(2)})`);
  for (let i = 0; i < 200 && d.danaiSpot().act; i++) flushRaf(1, 80);
  // Mochi's own wandering keeps clear of the tray, while the stand spot in front of its entrance is free floor
  let closest = 99;
  for (let i = 0; i < 260; i++) {
    flushRaf(1, 40);
    const p = d.catSpot();
    closest = Math.min(closest, Math.hypot(p.x - 4.05, p.z - 1.75));
  }
  assert.ok(closest > 0.95, `Mochi keeps off the litter tray while wandering (closest ${closest.toFixed(2)} m)`);
  d.setRoom('living', allFurniture());
  flushRaf(3, 20);
});

// 22. Mochi's mood: face, ears, tail and thought bubble follow whichever need is most urgent
step('Mochi signals his needs: catMood() maps hunger/water/energy/clean/joy to mood + thought bubble', () => {
  const withNeeds = (patch) => ({ ...baseState(), needs: { ...baseState().needs, ...patch } });
  const check = (patch, mood, need) => {
    d.setRoom('bathroom', withNeeds(patch));      // a quiet room: no bowl to wander off to
    flushRaf(14, 40);
    const m = d.catMood();
    assert.equal(m.mood, mood, `needs ${JSON.stringify(patch)} → mood ${mood} (got ${JSON.stringify(m)})`);
    assert.equal(m.need, need, 'top need reported');
    assert.equal(m.bubble, mood, 'his thought bubble shows the matching icon');
    assert.ok(m.level > 0 && m.level <= 1, 'urgency level is between 0 and 1');
  };
  check({ hunger: 10 }, 'hungry', 'hunger');
  check({ water: 8 }, 'thirsty', 'water');
  check({ energy: 10 }, 'sleepy', 'energy');
  check({ clean: 12 }, 'scruffy', 'clean');
  check({ joy: 10 }, 'bored', 'joy');
  // the most urgent need (lowest relative to its comfort line) wins when several are low
  d.setRoom('bathroom', withNeeds({ hunger: 28, water: 4, joy: 10 }));
  flushRaf(14, 40);
  assert.equal(d.catMood().mood, 'thirsty', 'the most urgent need wins');
  assert.ok(d.catMood().level > 0.6, 'urgent level reported');
  // all needs comfortable → content, no thought bubble
  d.setRoom('bathroom', withNeeds({}));
  flushRaf(18, 40);
  const m = d.catMood();
  assert.equal(m.mood, 'content', 'content when every need is comfortable');
  assert.equal(m.bubble, null, 'no need bubble when content');
  assert.equal(m.level, 0);
  // needs already under their comfort line in the base state stay content (sanity on the thresholds)
  assert.ok(baseState().needs.joy === 65 && baseState().needs.energy === 60, 'base needs are comfortable');
});

// 23. handheld phone + camera: first-person move-in, messages on the phone, selfie vs rear camera, put away
step('handheld phone + camera: first-person move-in, selfie vs rear camera, capture, put away', () => {
  d.setRoom('living', allFurniture());
  flushRaf(26, 40);
  const idle = d.phoneView();
  assert.equal(idle.kind, null, 'phone starts put away');
  assert.ok(idle.open < 0.01 && !idle.rigVisible, 'camera starts in the orbit view with no phone in hand');
  assert.ok(idle.camera.y > 3, `orbit camera is high above the room (y=${idle.camera.y.toFixed(2)})`);

  // messages: camera eases into Rin's eyes and the phone comes up in view
  d.setPhoneView('messages');
  assert.equal(d.phoneView().kind, 'messages');
  flushRaf(8, 40);
  let v = d.phoneView();
  assert.ok(v.open > 0.05 && v.open < 0.98, `the move-in eases rather than snapping (open=${v.open.toFixed(2)})`);
  flushRaf(100, 40);
  v = d.phoneView();
  assert.ok(v.open > 0.96, `messages view settles fully in first person (open=${v.open.toFixed(3)})`);
  assert.ok(v.active && v.firstPerson && v.rigVisible, 'messages in first person: camera in Rin’s eyes with the phone held up in her hand');
  let follow = d.danaiSpot();
  assert.ok(Math.hypot(v.camera.x - follow.x, v.camera.z - follow.z) < 0.8, 'camera sits at Rin, not at the orbit spot');
  assert.ok(Math.abs(v.camera.y - 1.47) < 0.3, `camera is at eye height (y=${v.camera.y.toFixed(2)})`);
  assert.ok(idle.camera.y - v.camera.y > 2, `camera really moved down from the orbit view (dropped ${(idle.camera.y - v.camera.y).toFixed(2)} m)`);
  assert.equal(v.preview, '', 'messages mode: no live camera on the phone’s glass (the phone app is mapped onto it)');
  // the held phone's glass projects to four corners: a big upright phone on the right of the stage, fully inside it
  const quad = (s) => ({
    cx: (s[0].x + s[1].x + s[2].x + s[3].x) / 4, cy: (s[0].y + s[1].y + s[2].y + s[3].y) / 4,
    w: (Math.hypot(s[1].x - s[0].x, s[1].y - s[0].y) + Math.hypot(s[2].x - s[3].x, s[2].y - s[3].y)) / 2,
    h: (Math.hypot(s[3].x - s[0].x, s[3].y - s[0].y) + Math.hypot(s[2].x - s[1].x, s[2].y - s[1].y)) / 2,
  });
  assert.ok(v.screen && v.screen.length === 4, 'the held phone projects to four glass corners for the phone app to sit on');
  let g = quad(v.screen);
  assert.ok(g.cx > 760 && g.cx < 1100, `held phone sits in the right half of the stage (centre x=${g.cx.toFixed(0)})`);
  assert.ok(Math.abs(g.cy - 320) < 60, `held phone is centred vertically (centre y=${g.cy.toFixed(0)})`);
  assert.ok(g.h > 420 && g.h < 630 && g.w > 180, `held phone fills most of the stage height (${g.w.toFixed(0)}×${g.h.toFixed(0)} px glass)`);
  for (const p of v.screen) assert.ok(p.x > -2 && p.x < 1282 && p.y > -2 && p.y < 642, `projected glass corner (${p.x.toFixed(0)},${p.y.toFixed(0)}) stays inside the stage`);
  // Rin and Mochi hold still for as long as the phone is up
  const rinAt = d.danaiSpot(), catAt = d.catSpot();
  flushRaf(90, 40);
  const rinNow = d.danaiSpot(), catNow = d.catSpot();
  assert.ok(Math.hypot(rinNow.x - rinAt.x, rinNow.z - rinAt.z) < 0.02, `Rin stands still while the phone is up (moved ${Math.hypot(rinNow.x - rinAt.x, rinNow.z - rinAt.z).toFixed(3)} m)`);
  assert.ok(Math.hypot(catNow.x - catAt.x, catNow.z - catAt.z) < 0.02, `Mochi holds still too (moved ${Math.hypot(catNow.x - catAt.x, catNow.z - catAt.z).toFixed(3)} m)`);
  assert.equal(d.pointerPick(450, 250), null, 'room picking is off while the phone is held up');
  const shot = d.capture(0.7, 360);
  assert.ok(typeof shot === 'string' && shot.startsWith('data:image/'), 'capture() returns a snapshot data URL');
  assert.equal(d.phoneView().shot.mode, 'room', 'with no camera open the snapshot is the room view');

  // rear camera: the phone is held sideways, almost filling the stage, its glass showing the live rear-camera view
  d.setPhoneView('camera');
  flushRaf(36, 40);
  v = d.phoneView();
  assert.equal(v.kind, 'camera');
  assert.ok(v.open > 0.96 && v.selfie < 0.02 && v.rigVisible && v.active, 'rear camera holds the phone in first person');
  assert.equal(v.preview, 'rear', 'the phone’s glass is showing the live rear-camera preview');
  assert.ok(v.screen && v.screen.length === 4, 'the sideways phone projects to four glass corners');
  g = quad(v.screen);
  // (the quad's "w"/"h" follow the phone's own axes: sideways, its tall axis runs across the screen)
  const landW = g.h, landH = g.w;
  assert.ok(landW > landH * 1.5, `the phone is held sideways (glass ${landW.toFixed(0)} wide × ${landH.toFixed(0)} tall)`);
  assert.ok(g.cx > 560 && g.cx < 720 && Math.abs(g.cy - 320) < 40, `the sideways phone sits centred in the stage (centre ${g.cx.toFixed(0)},${g.cy.toFixed(0)})`);
  assert.ok(landW > 700 && landW < 1100 && landH > 380, `the sideways phone is nearly as big as the stage (glass ${landW.toFixed(0)}×${landH.toFixed(0)} px of 1280×640)`);
  for (const p of v.screen) assert.ok(p.x > -2 && p.x < 1282 && p.y > -2 && p.y < 642, `projected glass corner (${p.x.toFixed(0)},${p.y.toFixed(0)}) stays inside the stage`);
  assert.equal(d.pointerPick(450, 250), null, 'room picking is off while the camera is held up');
  const shot2 = d.capture(0.7, 360);
  assert.ok(typeof shot2 === 'string' && shot2.startsWith('data:image/'), 'rear camera capture returns a snapshot data URL');
  let sh = d.phoneView().shot;
  assert.ok(sh && sh.mode === 'rear' && sh.w > sh.h, `the rear snapshot is the phone camera's own widescreen view (${sh && sh.mode} ${sh && sh.w}×${sh && sh.h})`);
  assert.ok(d.phoneView().rigVisible, 'the held phone is shown again after the snapshot');

  // selfie: camera swings round in front of Rin; the first-person rig gives way to Rin's own raised phone
  d.setPhoneView('camera-selfie');
  flushRaf(100, 40);
  v = d.phoneView();
  follow = d.danaiSpot();
  assert.equal(v.kind, 'camera-selfie');
  assert.ok(v.selfie > 0.96, `selfie camera swings fully round (selfie=${v.selfie.toFixed(3)})`);
  assert.ok(!v.rigVisible, 'the first-person phone rig is hidden in selfie mode');
  const dSelf = Math.hypot(v.camera.x - follow.x, v.camera.z - follow.z);
  assert.ok(dSelf > 1.3 && dSelf < 2.0, `selfie camera sits in front of Rin (distance ${dSelf.toFixed(2)} m)`);
  assert.ok(Math.abs(v.camera.y - 1.42) < 0.3, 'selfie camera is at face height');
  assert.equal(v.preview, 'selfie', 'the risen phone’s glass shows the live selfie preview');
  const selfieShot = d.capture(0.7, 360);
  assert.ok(typeof selfieShot === 'string' && selfieShot.startsWith('data:image/'), 'selfie capture returns a snapshot data URL');
  sh = d.phoneView().shot;
  assert.ok(sh && sh.mode === 'selfie' && sh.h > sh.w, `the selfie snapshot is the phone camera's own portrait view (${sh && sh.mode} ${sh && sh.w}×${sh && sh.h})`);

  // back to the rear camera, then put the phone away: the camera eases back out to the orbit view
  d.setPhoneView('camera'); flushRaf(70, 40);
  v = d.phoneView();
  assert.ok(v.selfie < 0.03 && v.rigVisible && v.camera.y < 2.2, 'switching back to the rear camera brings the first-person phone back');
  d.setPhoneView(null);
  flushRaf(130, 40);
  v = d.phoneView();
  assert.ok(v.open < 0.02 && v.kind === null && !v.rigVisible, 'putting the phone away eases the camera back out');
  assert.ok(v.camera.y > 3.2, `camera returns to the raised orbit framing (y=${v.camera.y.toFixed(2)})`);

  // changing rooms also puts the phone away
  d.setPhoneView('messages'); flushRaf(40, 40);
  assert.ok(d.phoneView().open > 0.9, 'phone is up again before the room switch');
  d.setRoom('bedroom', allFurniture()); flushRaf(70, 40);
  assert.equal(d.phoneView().kind, null, 'changing rooms puts the phone away');
  assert.ok(d.phoneView().open < 0.03, 'and the camera eases back out');
  d.setRoom('living', allFurniture()); flushRaf(10, 40);
});

// 24. Secret Room: the hidden band room — song-driven performance, no idles in the room, clean after-show + stop
step('Secret Room band: cast on stage, poses follow the song clock, no idle chores, after-show and stop', () => {
  d.setRoom('music', allFurniture());
  flushRaf(4, 20);
  const an = d.getAnchors();
  assert.ok(an.some((a) => a.action === 'band'), 'the Secret Room offers a Start-the-song hotspot');
  assert.ok(an.some((a) => a.action === 'pet'), 'the Secret Room offers a pet-the-animals hotspot');
  for (const fn of ['bandStart', 'bandEnd', 'bandStop', 'bandStatus']) assert.equal(typeof d[fn], 'function', `api.${fn} exists`);
  let st = d.bandStatus();
  assert.equal(st.on, false, 'the band is off before the song starts');
  assert.equal(st.ended, false);

  // the Secret Room is band-only: no idle chores and no wandering off even on a long quiet wait
  for (let i = 0; i < 140; i++) flushRaf(1, 100);
  assert.equal(d.danaiSpot().act, '', 'Rin never starts an idle chore in the Secret Room');
  { const p = d.danaiSpot(); assert.ok(Math.abs(p.x) < 4.7 && Math.abs(p.z) < 4.7, `Rin stays put in the Secret Room on her own (${p.x.toFixed(2)}, ${p.z.toFixed(2)})`); }
  d.setRoom('music', allFurniture()); flushRaf(4, 20);

  // start the song against a clock we control (the app passes the audio clock; here it is just a number)
  let songT = 6.2;                   // just past the first acoustic beat of the intro (5.15 s)
  const map = {
    intro: Array.from({ length: 109 }, (_, i) => [i % 3 ? 4 : 2, i % 2 ? 5 : 1, 3 + (i % 4)]),
    main: Array.from({ length: 173 }, (_, i) => [i % 2 ? 2 : 8, i % 2 ? 8 : 1, 8, 6, 3, 6 + (i % 3)]),
  };
  d.bandStart({ time: () => songT, map });
  st = d.bandStatus();
  assert.equal(st.on, true, 'bandStart puts the band on stage');
  flushRaf(24, 33);
  assert.equal(d.bandStatus().part, 'intro', 'first the acoustic intro (Rin strumming on her own)');
  assert.equal(d.visitorStatus('danny'), 'hidden', 'Danny is in band mode, not visiting with Mochi');
  assert.equal(d.visitorStatus('noya'), 'hidden', 'Noya is in band mode, not visiting with Mochi');
  assert.equal(d.phoneView().kind, null);

  songT = 52.2;                      // inside the full-band section, just after the big downbeat
  flushRaf(36, 33);
  st = d.bandStatus();
  assert.equal(st.part, 'main', 'the song clock reaches the full-band section');
  assert.ok(st.beat >= 8 && st.beat < 14, `the beat index follows the song clock (beat ${st.beat})`);
  { const p = d.danaiSpot(); assert.ok(Math.abs(p.x) < 4.7 && Math.abs(p.z) < 4.7, `Rin stays in the Secret Room while she plays (${p.x.toFixed(2)}, ${p.z.toFixed(2)})`); }
  assert.equal(d.danaiSpot().act, '', 'no chore takes over while the band plays');
  const cs = d.catSpot();
  assert.ok(Math.abs(cs.x - 3.70) < 0.2 && Math.abs(cs.z - 0.46) < 0.2, `Mochi is bopping on his own corner of the animal rug (${cs.x.toFixed(2)}, ${cs.z.toFixed(2)})`);

  // IK: Rin's hands stay on the guitar through a few beats, and the strumming hand swings across the strings
  {
    let sMin = 9, sMax = -9, worstRinGap = 0, worstRinSolved = 0, worstRinWorld = 0;
    for (let i = 0; i < 60; i++) {
      songT += 0.02; flushRaf(1, 40);
      const q = d.bandStatus();
      sMin = Math.min(sMin, q.strum); sMax = Math.max(sMax, q.strum);
      for (const k of ['rinL', 'rinR']) {
        worstRinGap = Math.max(worstRinGap, q.reach[k].gap); worstRinSolved = Math.max(worstRinSolved, q.reach[k].solved);
        worstRinWorld = Math.max(worstRinWorld, q.reach[k].world);   // measured through the real scene graph
      }
    }
    assert.ok(sMax - sMin > 0.06, `the strumming hand swings down on the beat and up between beats (${sMin.toFixed(3)} … ${sMax.toFixed(3)})`);
    assert.ok(worstRinSolved < 0.01, `Rin's arm IK solves exactly for both hand targets on the guitar (worst solve error ${worstRinSolved.toFixed(4)} m)`);
    assert.ok(worstRinGap < 0.025, `Rin's hands stay on the guitar all the way through the beats (worst gap ${worstRinGap.toFixed(4)} m)`);
    assert.ok(worstRinWorld < 0.025, `the rendered hands really reach the guitar in world space (worst ${worstRinWorld.toFixed(4)} m)`);
    // her left hand frets on the upper neck, her right hand strums the middle of the body
    const gq = d.bandStatus(), gl = gq.reach.rinR.t, gr = gq.reach.rinL.t;
    assert.ok(gr[1] > 1.22 && gr[0] > 0.4, `the fretting hand sits up on the top half of the neck (${gr.map((v) => v.toFixed(2)).join(', ')})`);
    assert.ok(gl[1] < 1.12 && gl[2] > 0.33, `the strumming hand sits over the strings in the middle of the guitar (${gl.map((v) => v.toFixed(2)).join(', ')})`);
  }

  // Noya: a new move for every 8-beat bar, and the twirl bar actually spins her round
  songT = 55.8; flushRaf(30, 33);
  st = d.bandStatus();
  const barA = st.noya.bar, moveA = st.noya.move;
  assert.ok(barA >= 1 && moveA === ((barA % 6) + 6) % 6, `Noya is dancing bar ${barA}'s move (#${moveA})`);
  songT = 63.0; flushRaf(4, 33);                 // bar 3 = move 3, the twirl
  st = d.bandStatus();
  const spin0 = st.noya.spin;
  flushRaf(40, 33);
  st = d.bandStatus();
  assert.equal(st.noya.bar, 3, 'the song clock reaches bar 3 of the full band');
  assert.equal(st.noya.move, 3, 'bar 3 is the twirl move');
  assert.notEqual(st.noya.move, moveA, 'Noya changes move from one bar to the next');
  assert.ok(st.noya.spin - spin0 > 0.15, `Noya spins during the twirl bar (${spin0.toFixed(2)} → ${st.noya.spin.toFixed(2)} rad)`);
  { const p = d.catSpot(); assert.ok(Math.abs(p.x - 3.70) < 0.2 && Math.abs(p.z - 0.46) < 0.2, `Mochi keeps to his corner while he twirls (${p.x.toFixed(2)}, ${p.z.toFixed(2)})`); }

  // the pets: each stays on its own spot (never wandering into a neighbour), all of them bouncing
  {
    const pets = st.pets;
    assert.equal(pets.length, 3, 'Biscuit, Zippy and Peggy are all on the rug');
    const spots = { husky: [2.70, 0.42], cheetah: [2.80, 1.60], calico: [3.62, 1.50] };
    for (const p of pets) {
      const s = spots[p.kind]; assert.ok(s, `known pet on stage: ${p.kind}`);
      const off = Math.hypot(p.x - s[0], p.z - s[1]);
      assert.ok(off < 0.08, `${p.kind} stays on its own spot (${off.toFixed(3)} m from it)`);
    }
    for (let i = 0; i < pets.length; i++) for (let j = i + 1; j < pets.length; j++) {
      const dd = Math.hypot(pets[i].x - pets[j].x, pets[i].z - pets[j].z);
      assert.ok(dd > 0.55, `${pets[i].kind} and ${pets[j].kind} never clip into each other (${dd.toFixed(2)} m apart)`);
    }
    const mc = d.catSpot();
    for (const p of pets) {
      const dd = Math.hypot(p.x - mc.x, p.z - mc.z);
      assert.ok(dd > 0.55, `Mochi keeps clear of the ${p.kind} (${dd.toFixed(2)} m apart)`);
    }
  }

  // trying to send Rin off to do something mid-show must not pull her away from the guitar
  if (typeof d.danaiDo === 'function') { try { d.danaiDo('tidy'); } catch (e) { /* signature differs: ignore */ } }
  flushRaf(60, 50);
  assert.equal(d.danaiSpot().act, '', 'an errand never interrupts the performance');
  assert.ok(Math.abs(d.danaiSpot().x + 1.55) < 0.25 && Math.abs(d.danaiSpot().z + 0.45) < 0.25, `Rin holds her mark on stage (${d.danaiSpot().x.toFixed(2)}, ${d.danaiSpot().z.toFixed(2)})`);

  // the song plays out: the cast holds a relaxed after-show pose and the room stays quiet until Exit
  d.bandEnd();
  flushRaf(50, 40);
  st = d.bandStatus();
  assert.equal(st.ended, true, 'bandEnd marks the after-show state');
  assert.equal(st.on, true, 'the cast stays on stage after the song');
  assert.equal(st.part, 'outro');
  assert.equal(d.danaiSpot().act, '', 'still no chores after the show');
  d.render();

  // Exit / leaving the room: everything packs up cleanly and the room goes back to its pre-show state
  d.bandStop();
  flushRaf(6, 30);
  st = d.bandStatus();
  assert.equal(st.on, false, 'bandStop sends the cast off stage');
  assert.equal(st.ended, false, 'and clears the after-show state');
  assert.equal(d.visitorStatus('danny'), 'hidden', 'Danny goes home after the show');
  assert.equal(d.visitorStatus('noya'), 'hidden', 'Noya goes home after the show');
  // the room still builds and runs normally afterwards, and a second song can start from scratch
  d.setRoom('music', allFurniture()); flushRaf(4, 20);
  d.bandStart({ time: () => 50.0 });           // no accent map: the band falls back to an even groove
  flushRaf(20, 33);
  assert.equal(d.bandStatus().on, true, 'the band can go on again without an accent map');
  assert.equal(d.bandStatus().part, 'main');
  d.bandStop();
  d.setRoom('living', allFurniture()); flushRaf(6, 30);
  assert.equal(d.bandStatus().on, false, 'leaving the room leaves the band off');
});

console.warn = origWarn;
flushRaf(1);

console.log(`\nGL calls: draw=${glCalls.draw} texImage=${glCalls.texImage} useProgram=${glCalls.useProgram}`);
assert.ok(glCalls.draw > 0, 'the renderer actually issued draw calls');
const realErrors = errors.filter((e) => !/THREE\.WebGLRenderer:/.test(e));
if (realErrors.length) { console.error('\nProblems:\n' + realErrors.join('\n')); process.exit(1); }
console.log('\nSmoke test passed.');
process.exit(0);
