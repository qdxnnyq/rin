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
  let now = performance.now();
  for (let i = 0; i < times; i++) {
    const pending = rafQueue.splice(0, rafQueue.length);
    now += step;
    for (const cb of pending) cb(now);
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
step('rotateView actions', () => { for (const v of ['left', 'right', 'up', 'down', 'in', 'out', 'reset']) d.rotateView(v); flushRaf(2); });
step('api surface', () => {
  for (const fn of ['setRoom', 'setPhase', 'setToy', 'goTo', 'danaiDo', 'danaiWave', 'danaiStatus', 'petCat', 'swatTree', 'wake', 'eat', 'drink', 'moveCat', 'tossTreat', 'chaseStart', 'chaseCaught', 'chaseStop', 'toggleLamp', 'toggleFairy', 'toggleFountain', 'spinVinyl', 'syncBowls', 'syncLitter', 'capture', 'render', 'resize', 'getAnchors', 'project', 'floorPoint', 'pointerPick', 'catScreen', 'toyScreen']) {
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

console.warn = origWarn;
flushRaf(1);

console.log(`\nGL calls: draw=${glCalls.draw} texImage=${glCalls.texImage} useProgram=${glCalls.useProgram}`);
assert.ok(glCalls.draw > 0, 'the renderer actually issued draw calls');
const realErrors = errors.filter((e) => !/THREE\.WebGLRenderer:/.test(e));
if (realErrors.length) { console.error('\nProblems:\n' + realErrors.join('\n')); process.exit(1); }
console.log('\nSmoke test passed.');
process.exit(0);
