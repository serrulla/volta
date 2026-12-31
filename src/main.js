import { ahead, mapHere } from './net.js'; // first: it opens the zipped data for everybody else
import FIRST from './first.js';
import * as THREE from 'three';
import { SIDE } from './city.js';
import { loadPack, U, project, clamp, damp, lerp } from './data.js';
import { makeTextures, makeSigns } from './textures.js';
import { loadBrands } from './facade/brands.js';
import { loadFronts } from './facade/place.js';
import { buildGround } from './ground.js';
import { Roads } from './road/index.js'; import { WaterMirror } from './road/reflection.js';
import { Houses } from './buildings.js';
import { coffeeHouse } from './poblenou/coffice.js';
import { penthouseRoof } from './penthouse/roof.js';
import { markEntrances } from './poblenou/doors.js';
import { spacesHouse } from './poblenou/spaces.js';
import { clubHouse } from './nightclub/site.js';
import { Cells } from './cells.js';
import { COL } from './light/town.js';
import { WALL_H } from './light/chunks.js';
import { Sky, Finish } from './sky.js';
import { Streets, lightState } from './streets.js';
import { Props } from './props.js';
import { Bike } from './bike.js';
import { Traffic } from './traffic.js';
import { Signs } from './signs.js';
import { Sound } from './audio.js';
import { UI } from './ui.js';
import { STARTS, SIGHTS } from './places.js'; import { start as home } from './agency/homes.js';
import { Reader, maker, standing } from './heritage.js';
import { districtsReady } from './district.js'; import { usesReady } from './uses.js';
import { World, forget, early, footprints } from './world.js';
import { Life } from './life.js';
import { Port } from './port/index.js';
import { Quay } from './port/quay/index.js';
import { Terraces } from './port/terraces/index.js';
import { Beaches } from './beach/index.js';
import { Ciutadella } from './ciutadella/index.js';
import { Boats } from './boats/index.js';
import { campNou } from './penalties/gate.js';
import { tibidabo } from './tibidabo/gate.js';
import { harbour, harbourPlan } from './harbour/index.js';
import { Game } from './game.js'; import { Street } from './play/react.js';
import { EntranceQueue } from './inside/queue.js';
import { Gps } from './play/gps.js'; import { Pigeon } from './pigeon/index.js'; import { Play } from './play/index.js'; import { Snatch } from './play/snatch.js'; import { wake } from './play/day.js'; import { furnish } from './facade/homes.js'; import { Foot } from './play/foot.js'; import { Walk } from './play/walk.js'; import { Ghosts } from './play/ghosts.js'; import { Drive } from './drive/index.js'; import { After } from './play/interview/after.js'; import { Door } from './play/interview/door.js';
import { setNoise, materials } from './kit.js';
import { Horizon } from './horizon.js'; import { FarGround } from './far-ground.js';
import { Pace, startingQuality } from './pace.js'; import { Press } from './squeeze.js'; import { rooms } from './facade/shops.js'; import { LOGO } from './facade/brands.js'; import { pic } from './green/forest.js';
import { shopDetail, wallSurface } from './facade/surface.js';
import { settleDown, look as nearGround } from './settle.js';
import { shedAll } from './lean.js'; import { Dots } from './screen.js';
import { loadArt } from './art/library.js';
import { loadLand, asleep, lies, lift, lower, strike } from './land.js';
import { Seen } from './seen.js';
import { graphicsGuide, guideClosed } from './cover/graphics.js';
import { miniature } from './cover/studio.js';
import { Schemes } from './hire/index.js'; import { houseFront } from './norrsken/front.js'; import { forMe, me } from './together/me.js'; import { Wardrobe } from './together/wardrobe.js'; import { riseOf } from './sticky.js'; import { Firsts, brace, through } from './firsts.js';

const canvas = document.getElementById('view'), root = document.getElementById('ui'), wait = () => new Promise(r => setTimeout(r));
const FILM = /[?&]film/.test(location.search), Q = { low: { dpr: 1, out: .8, share: .53, ms: 0, ao: false, sh: 2048, cars: .6, far: 900 }, medium: { dpr: 1, out: 1.5, share: .85, ms: 4, ao: true, sh: 3072, cars: .85, far: 1300 }, high: { dpr: 1.5, out: Infinity, share: .8, ms: 4, ao: true, sh: 4096, cars: 1, far: 2000 } }; /* The world is drawn with share x dpr dots to a CSS pixel. The memory of the pictures before (src/light/steady.js) brings it up to the finished picture: out dots to a CSS pixel, or as many as the screen has. */
const DOTS_BELOW_ULTRA = 3840 * 2160;
let waterMirror, port, firsts, cells, horizon, farGround, workingPort, press, mode = 'load', q = Q.medium, renderer, scene, camera, finish, sky, ground, city, streets, props, bike, traffic, ui, world, life, game, street, play, foot, after, below = null; const sound = new Sound();
const I = { steer: 0, go: false, brake: false, brakeHeld: 0, sprint: false, skid: false, hop: false, back: false, looking: false }, K = {}, analog = { steer: 0 };

const A = {
  map() { mode === 'aloft' ? A.resume() : mode === 'ride' && rise(); }, pause(tab) { if (mode === 'photo') photo(false); if (mode === 'ride' || mode === 'docked') { back = mode; mode = 'pause'; ui.riding(false); ui.receipt(null); root.classList.remove('bare'); ui.open(typeof tab === 'string' ? tab : undefined); } }, resume() { if (mode === 'pause') { mode = back; ui.close(); if (back === 'docked') ui.receipt(game.receipt); else ui.riding(true); canvas.focus(); } else if (mode === 'aloft') descend(); },
  land(x, z, yaw) { const g = (yaw !== undefined && streets.nearest(x, z, 70, 5, yaw * Math.PI / 180)) || streets.nearest(x, z, 260, 6) || streets.nearest(x, z, 600, 7); if (!g) return; put(g, yaw); descend(); window.LDN?.together?.arrive(); }, weather() { sky.change(ui.saved.time, +ui.saved.rain); ui.moment?.show(); }, when(k) { play.day.choose(k); ui.moment?.show(); }, traffic(k) { traffic.density = +k * q.cars; if (!+k) traffic.clear(); },
  quality(k) {
    change = null;
    pace = k === 'auto' && !FILM ? new Pace() : null;
    if (k === 'auto') {
      const mediumPixels = innerWidth * innerHeight * Math.min(devicePixelRatio, Q.medium.out) ** 2;
      k = FILM ? 'high' : startingQuality(ui.saved.pace, navigator, renderer.capabilities.maxTextureSize, mediumPixels);
    }
    quality(k);
  },
  volume(v) { sound.volume(v); }, blur(on) { finish.streaks = !!+on; }, dockCount: () => props.docks.length, photo(on) { photo(on); }, snap() { if (mode === 'photo') want = true; },
  /** quiet: nobody sees that street now; it is built while she is elsewhere. */
  to(x, z, yaw, quiet) { game.release(); ui.receipt(null); if (mode === 'pause') ui.close(); mode = 'ride'; bike.place(x, z, yaw); traffic.clear(); props.last = null; fly = { t: 0, d: 1.2, from: cam0(), down: true }; ui.riding(true); canvas.focus(); return quiet ? null : arrive(x, z); }, arrive, /** The whole world stands still behind a picture. */ sleep(on) { frozen = on; prev = performance.now(); }, tricks(q) { play.page(q); }, rest: () => play.rest,
  hire() { if (mode !== 'docked' && !(mode === 'pause' && game.docked)) return; if (!game.docked.in || play.rest) return; const { q: g, yaw } = game.undock(); ui.receipt(null); mode = 'ride'; let a = yaw * 180 / Math.PI + 90; put(g, a); bike.rider(true); fly = { t: 0, d: 1.1, from: cam0() }; ui.riding(true); canvas.focus(); },
  race() { if (mode === 'docked' && play.rest) return; if (mode === 'docked') A.hire(); const j = game.random(); if (j) { ui.toast('Race to ' + j.dock.name, j.j.go, `Gold: ${Math.floor(j.par / 60)}:${String(j.par % 60).padStart(2, '0')}`, 4000); } return j; },
  job(id) { game.release(); ui.receipt(null); const p = game.start(id); if (!p) return; const g = streets.nearest(p.x, p.z, 90, 6); if (mode === 'pause') { mode = 'ride'; ui.close(); } put(g, p.to ? Math.atan2(p.to[0] - g.x, -(p.to[1] - g.z)) * 180 / Math.PI : undefined); fly = { t: 0, d: 1.6, from: cam0(), down: true }; ui.riding(true); ui.toast(game.job.j.name, game.job.j.go, '', 7000); canvas.focus(); }, key(k) { if (k === 'enter' && drive?.on) drive.races.enter(); else act(k); }, release: releasePointers,
};
let roads, back = 'ride', pace, fly = null, frames = 0, change = null, resized = false;

const dots = new Dots(canvas, () => resized = true);
/** The largest picture of this shape that the graphics card can hold and that has no more than `most` dots. */
function fitted([w, h], most) {
  const gl = renderer.getContext();
  if (!fitted.limits) {
    const side = Math.min(renderer.capabilities.maxTextureSize, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
    fitted.limits = Array.from(gl.getParameter(gl.MAX_VIEWPORT_DIMS), n => Math.min(n, side));
  }
  const k = Math.min(1, fitted.limits[0] / w, fitted.limits[1] / h, Math.sqrt(most / (w * h)));
  return k < 1 ? [w, h].map(n => Math.max(1, Math.floor(n * k))) : [w, h];
}
/** Gives the canvas this size and returns the one it has got: a card that runs out of memory hands over fewer dots. */
function drawInto([w, h]) {
  const gl = renderer.getContext(), at = [w, h].join();
  if (quality.at !== at) {
    quality.at = at; renderer.setDrawingBufferSize(w, h, 1);
    const k = Math.min(gl.drawingBufferWidth / w, gl.drawingBufferHeight / h); if (k > 0 && k < 1) renderer.setDrawingBufferSize(Math.floor(w * k), Math.floor(h * k), 1);
  }
  return [canvas.width, canvas.height];
}
function quality(k, self) {
  const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), level = k === 'ultra' ? 'high' : k, native = k === 'ultra' && !FILM, small = FILM && !native, preset = native ? { ...Q.high, dpr: devicePixelRatio, share: 1 } : Q[level];
  q = self ? { ...preset, ms: q.ms } : preset; quality.dpr = devicePixelRatio;
  const d = Math.min(devicePixelRatio, q.dpr), sharp = Math.max(d, Math.min(devicePixelRatio, Q.high.dpr));
  const [cw, ch] = drawInto(small ? [w, h].map(n => Math.floor(n * sharp)) : fitted(dots.size, native ? Infinity : Math.max(DOTS_BELOW_ULTRA, w * h * sharp ** 2)));
  const out = Math.min(1, (small ? d : q.out) * w / cw), [W, H] = [cw, ch].map(n => Math.max(2, Math.round(n * out))), share = !finish.remembers || native ? 1 : Math.min(Math.SQRT1_2, q.share * d * w / W);
  camera.aspect = w / h; camera.updateProjectionMatrix(); shopDetail.value = level === 'high' && !FILM; finish.ao = q.ao; finish.level = { low: 0, medium: 1, high: 2 }[level];
  finish.resize(Math.max(2, Math.round(W * share)), Math.max(2, Math.round(H * share)), q.ms, W, H);
  const s = sky.sun.shadow, sh = q.sh; if (s.mapSize.x !== sh || !s.map) { if (!s.map || FILM) sky.far.resizeSun(sh); s.needsUpdate = renderer.shadowMap.needsUpdate = true; } sky.res = sh;
  if (traffic) {
    traffic.density = +ui.saved.city * q.cars;
    traffic.detail = !finish.remembers || native ? 1 : clamp(finish.inner.y / 900, .65, 1);
  }
  props?.clutter?.quality(finish.level); furnish(finish.level); quality.k = k;
}
function put(g, yaw) { // join the side of the road that traffic keeps to
  let dx = g.dx, dz = g.dz; const h = Math.atan2(dx, -dz); if (!streets.one[g.e] && yaw !== undefined && Math.cos(h - yaw * Math.PI / 180) < 0) { dx = -dx; dz = -dz; } const off = streets.parking ? streets.parking.lane(g.e, g.s, dx * g.dx + dz * g.dz < 0 ? -1 : 1) : streets.one[g.e] ? 0 : -SIDE * (streets.w[g.e] / 4 + .6); bike.place(g.x + dz * off, g.z - dx * off, Math.atan2(dx, -dz)); traffic.clear(); props.last = null; if (mode !== 'load') arrive(g.x, g.z); }
/** A new place: if the town does not stand there yet, a curtain falls for the moment it takes to build what is close by. */
let hold = false, landing = 0; const curtain = document.createElement('div'); curtain.style.cssText = 'position:fixed;inset:0;background:#0b0d10;opacity:0;pointer-events:none;transition:opacity .22s'; canvas.after(curtain);
async function arrive(x, z) { cells.follow(x, z); if (!cells.missing(1)) return; const n = ++landing; hold = true; curtain.style.opacity = 1; const t = performance.now(); await cells.whole(x, z, 1); if (n !== landing) return; city.relief.fill(x, z); arrive.ms = performance.now() - t; traffic.clear(); props.last = null; prev = performance.now(); hold = false; curtain.style.opacity = 0; }
function rise() { mode = 'aloft'; ui.riding(false); ui.mapOn(true); ui.hint(''); const p = bike.pos; aloft.x = p.x; aloft.z = p.z; aloft.h = 1500; fly = { t: 0, d: 1.5, from: cam0(), to: null }; }
function descend() { game.release(); mode = 'ride'; ui.mapOn(false); fly = { t: 0, d: 2.3, from: cam0(), down: true }; ui.close(); setTimeout(() => mode === 'ride' && ui.riding(true), 1500); canvas.focus(); }
const cam0 = () => ({ p: camera.position.clone(), q: camera.quaternion.clone(), f: camera.fov }), aloft = { x: 0, z: 0, h: 1100, zx: 0, zz: 0 };
function aloftCam(c) { const t = .42; c.position.set(aloft.x, aloft.h, aloft.z + aloft.h * t); c.rotation.set(-Math.atan2(1, t), 0, 0, 'YXZ'); c.fov = 46; c.updateProjectionMatrix(); }
let want = false, gps = null, pigeon = null, walk = null, drive = null, ciutadella, boats;
function act(k) {
  if (play?.snatch?.key(k)) return;
  if (foot.key(k)) return;
  if (mode === 'docked' && k === 'use') return A.hire(); if (mode === 'photo' && (k === 'hop' || k === 'use')) return A.snap(); if (mode !== 'ride') return; if (k === 'finger') return pigeon?.on ? undefined : play.press(k); if (k === 'bell') { sound.bell(); traffic.people.bell(bike.pos.x, bike.pos.z); bike.hero?.bell(); play.rung(); } if (k === 'hop') I.hop = true; if (k === 'view') bike.setView(bike.view ? 0 : 1); if (k === 'recover') { const g = streets.nearest(bike.pos.x, bike.pos.z, 400, 6); if (g) put(g, bike.yaw * 180 / Math.PI); }
  if (k === 'time') { const o = ['now', 'morning', 'noon', 'golden', 'night', 'late'], c = o[(o.indexOf(ui.saved.clock) + 1) % o.length]; A.when(c); ui.save(); ui.toast(`${{ now: 'Now', morning: 'Morning', noon: 'Midday', golden: 'Golden hour', night: 'Night', late: 'Late night' }[c]}, ${play.day.text}`, '', '', 1600); } if (k === 'use' && dock && !fly) { if (!game.dock(dock)) return ui.toast('No free docking point', 'Try the next dock along.', '', 2500); const J = game.job; if (J?.dock === dock) { const f = game.finish(); if (f) game.receipt.done = f; } mode = 'docked'; bike.rider(false); ui.riding(false); ui.hint(''); } if (k === 'drop' && game.job) { game.stop(); ui.toast('Job dropped', '', '', 1600); }
}
let dock = null, W = { street: '', cross: '', hood: '' }, clock = 0, tW = 0, tD = 0, tS = 0;
const bus = (e, v) => { sound.event(e, v); if (e === 'bump' && v > 2.6) play?.struck(v); };

const CODE = { KeyW: 'go', ArrowUp: 'go', KeyS: 'brake', ArrowDown: 'brake', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyC: 'skid', KeyQ: 'back', KeyL: 'gaze' }, TAP = { Space: 'hop', KeyB: 'bell', KeyV: 'view', KeyR: 'recover', KeyE: 'use', KeyT: 'time', KeyX: 'drop' };
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || mode === 'load') return; if (e.target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) return; if (e.target.tagName === 'INPUT') return; sound.start(); const c = CODE[e.code]; if (c) { K[c] = true; if (e.code.startsWith('Arrow')) e.preventDefault(); } else if (!e.repeat && TAP[e.code]) { act(TAP[e.code]); e.preventDefault(); } else if (!e.repeat) { if (e.code === 'KeyM') A.map(); if (e.code === 'Escape') mode === 'ride' || mode === 'docked' ? A.pause() : mode === 'photo' ? photo(false) : A.resume(); if (e.code === 'KeyH') root.classList.toggle('bare'); if (e.code === 'KeyP') photo(mode === 'ride'); } });
addEventListener('keyup', e => { const c = CODE[e.code]; if (c) K[c] = false; }); addEventListener('blur', () => { for (const k in K) K[k] = false; });
function photo(on) { if (on && mode === 'ride' && !fly?.intro && !foot?.act?.private) { fly = null; mode = 'photo'; ui.toastEl.classList.add('off'); ui.riding(false); ui.hint(''); ui.finder(true); game.lens = 1; canvas.focus(); } else if (!on && mode === 'photo') { mode = 'ride'; ui.finder(false); ui.riding(true); canvas.focus(); } }
const ptr = new Map(); let moved = 0;
function releasePointers() { ptr.clear(); I.looking = false; }
addEventListener('blur', releasePointers);
document.addEventListener('visibilitychange', () => { fpsSample = null; if (document.hidden) releasePointers(); });
canvas.addEventListener('pointerdown', e => {
  sound.start(); canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0;
});
canvas.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (mode === 'aloft' && ptr.size === 2) { const o = [...ptr.entries()].find(([i]) => i !== e.pointerId)[1], a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); aloft.h = clamp(aloft.h * a / (b || 1), 160, 3200); } p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (mode === 'aloft') { const k = aloft.h * 1.1 / innerHeight; aloft.x = clamp(aloft.x - dx * k, ground.bounds[0], ground.bounds[2]); aloft.z = clamp(aloft.z - dy * k * 1.1, ground.bounds[1], ground.bounds[3]); } else if (mode === 'ride' || mode === 'photo') { p.looking = I.looking = true; bike.look += dx * .0042; bike.camPitch = clamp(bike.camPitch - dy * .0034, -1, 1.1); } });
const up = e => {
  if (!ptr.delete(e.pointerId)) return;
  I.looking = [...ptr.values()].some(p => p.looking);
  if (mode === 'aloft' && moved < 6 && e.type === 'pointerup') { const r = new THREE.Raycaster(), h = lift(camera); r.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); lower(camera, h); const q = strike(r.ray.origin, r.ray.direction); if (q) A.land(...q); } }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('lostpointercapture', up);
canvas.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'aloft') aloft.h = clamp(aloft.h * Math.exp(e.deltaY * .0012), 160, 3200); if (mode === 'photo') game.lens = clamp(game.lens * Math.exp(-e.deltaY * .0012), .8, 5); }, { passive: false }); addEventListener('contextmenu', e => { if (e.target === canvas) e.preventDefault(); });

async function boot() {
  ahead('./data/', forMe(FIRST));
  canvas.addEventListener('webglcontextlost', () => {
    if (!FILM && ui?.saved.quality === 'ultra') { ui.saved.quality = 'auto'; ui.save(); }
    if (document.hidden) addEventListener('visibilitychange', () => location.reload(), { once: true });
    else location.reload();
  }, { once: true });
  ui = new UI(root, A); wake(ui.saved); { const L = ui.loadEl, q = v => L.querySelector(`input[value=${v}]`); if (ui.saved.way && L.querySelector('input:checked')?.defaultChecked) { const way = q(ui.saved.way) || q('bike'); way.checked = true; way.dispatchEvent(new Event('change')); } } if (window.MARK) { const f = ui.progress.bind(ui); let l; ui.progress = (k, n) => { f(k, n); if (n !== l || !n) MARK((l = n) + ' ' + k.toFixed(2)); }; } if (/[?&]cut=making\b/.test(location.search)) await import('./film/making/clay.js'); renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const guide = graphicsGuide(ui.loadEl, renderer.getContext());
  await guideClosed(guide);
  const preview = miniature(ui.loadEl);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.autoClear = false; renderer.info.autoReset = false; renderer.debug.checkShaderErrors = !import.meta.env?.PROD; // asking every program for its errors makes the graphics card finish it first
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, .08, 9000); finish = new Finish(renderer); finish.remembers = !FILM; let got = 0; const total = 1.5e6, on = n => { got += n; ui.progress(Math.min(.6, got / total * .6), 'Unfolding the map'); };
  const fronts = Promise.all([loadBrands(), loadFronts()]); /* on their way beside the map */ const T = makeTextures(); T.wall = wallSurface(); /* brick and stone are unpacked beside all the rest */ setNoise(T.noise); early(); // work that needs no map is done while the map is on its way
  await Promise.all([districtsReady, usesReady]); const berths = FILM ? null : harbourPlan(); const land = loadLand(), [sp, parked, zones] = await Promise.all([loadPack('./data/streets.json', on), fetch('./data/parked.json').then(r => r.json()), fetch('./data/zones.json').then(r => r.json()), loadArt()]); await land; mapHere(); ui.progress(.62, 'Mixing brick, stone and tarmac'); await wait(); sky = new Sky(renderer, scene, T.noise); await document.fonts?.ready; await fronts;
  scene.userData.berths = await berths;
  ground = buildGround(sp.head, T, scene); streets = new Streets(sp, ground); city = new Houses(streets, T, { tex: makeSigns() }, scene, renderer); cells = new Cells(scene, streets, sp.head, parked.cells, { top: WALL_H, col: COL }); cells.seen = new Seen(scene, camera, renderer);
  const start = new URLSearchParams(location.search).get('start');
  const s = STARTS.find(([name]) => name === start) || home(ui.saved.play) || STARTS[0], [x, z] = project(s[1], s[2]);
  cells.follow(x, z);
  ui.progress(.66, 'Raising the landmarks'); await wait();
  bike = new Bike(scene, streets); world = new World(scene, streets); world.lean = lean; await world.build(f => ui.progress(.66 + f * .04)); for (const m of world.marks) for (const [outline, high] of m.meta.hides || []) cells.seen.hide(outline.map(([x, z]) => [x + m.x, z + m.z]), high); horizon = new Horizon(scene, sky, { renderer, ground, holes: footprints() }); horizon.hurry = true; horizon.start(); /* its worker lays out the far city while the near one is built */ let nn = 0; const step = name => () => { nn++; ui.progress(.7 + .16 * Math.min(1, nn / 70), name); };
  props = new Props(sp, scene, T, streets, world); props.parked = parked.rows; props.zones = zones; if (!/[?&]film/.test(location.search)) props.live().catch(e => console.info('Bicing now: ' + e.message)); await props.build(step('Setting out the docks'), parked.used, renderer); const dress = new Roads(ground, { renderer, camera, finish, streets, props, sp, T, scene }); traffic = new Traffic(scene, streets);
  // The crowd keeps one texture size for the session, including outfits that arrive later.
  const compactCrowd = !FILM && ['auto', 'low'].includes(ui.saved.quality);
  await traffic.load(step('Starting the buses'), compactCrowd ? 512 : undefined); traffic.people.cam = camera; const quay = await new Quay({ scene, streets, world, props }).load(); const terraces = await new Terraces({ scene, streets, world, props }).load(); traffic.people.guests = key => terraces.seats(key); const signs = await new Signs(scene, streets).load(); if (signs) { world.fleets.push(signs); props.stills.push(signs); } life = await new Life(scene, streets, world, props).build(step('Feeding the pigeons')); await bike.load(); game = new Game({ scene, ui, bike, streets, props, traffic, world, life, sound, bounds: ground.bounds }); await game.build(); play = new Play({ scene, ui, bike, streets, props, traffic, world, life, game, sound, sky, camera, I, K, analog, A, mode: () => fly ? 'fly' : pigeon?.on ? 'pigeon' : drive?.on ? 'drive' : mode === 'ride' && (foot?.active || foot?.ask.open) ? 'foot' : mode, act: k => act(k), pause: () => mode === 'ride' ? A.pause() : A.resume() }); ui.build(streets, props); street = await new Street({ scene, sp, streets, traffic, life, sound, bike, camera, ui, props }).load();
  foot = new Foot({ scene, bike, streets, game, ui, sound, traffic, people: traffic.people, props, street, camera, I, arrive, mode: m => m ? mode = m : mode }); /* after Street, whose bodies she needs, and after Play, so that she can take the bike's own update over */
  { const p = new Path2D(); for (const k of ['river', 'pond']) { const v = sp.get(k + '.v'), ix = sp.get(k + '.i'); for (let i = 0; i < ix.length; i += 3) { p.moveTo(v[ix[i] * 2], v[ix[i] * 2 + 1]); p.lineTo(v[ix[i + 1] * 2], v[ix[i + 1] * 2 + 1]); p.lineTo(v[ix[i + 2] * 2], v[ix[i + 2] * 2 + 1]); p.closePath(); } } ui.water = p; }
  A.interview = async (id, o) => { const [E, { face }] = await Promise.all([import('./play/interview/engine.js'), import('./people/face.js')]); E.setStage({ renderer, face, you: { person: me.person, name: me.name }, volume: () => ui.saved.vol, pause() { frozen = true; asleep(true); root.classList.add('off'); sound.volume(0); }, resume() { root.classList.remove('off'); sound.volume(ui.saved.vol); quality(quality.k); asleep(false); frozen = false; } }); return E.play(id, o); }; // a job interview; the city sleeps meanwhile
  A.door = foot.door = new Door({ entries: (x, z, r) => [...cells.live.values()].flatMap(c => (c.doors || []).filter(d => Math.hypot(d.x - x, d.z - z) < r)), foot, bike, streets, scene, ui, sound, firsts, gps: () => gps, night: () => ui.saved.time === 'night' || ui.saved.time === 'golden', jumpTo: (x, z, yaw) => walk.set(x, z, yaw), play: (id, o) => A.interview(id, o) });
  scene.add(houseFront(streets).group);
  cells.use('Pujades 94', spacesHouse(streets, city));
  cells.use('Pujades 100', coffeeHouse(streets, city));
  cells.use('Passeig de Gràcia 111', penthouseRoof(streets, city));
  cells.use('Almogàvers 122', clubHouse(streets, city));
  after = new After({ bike, people: traffic.people, toast: (a, b) => ui.toast(a, b, '', 3200) });
  gps = new Gps({ within: (x, z) => { const p = { x, z }; ground.keepIn(p); return Math.hypot(p.x - x, p.z - z) < 1; }, root, streets, sp, props, ui, sound, scene, game, A, camera });
  markEntrances(gps);
  port = await new Port(scene, finish, props.lampGrid).load();
  const beaches = await new Beaches(scene, streets, foot).load();
  ciutadella = new Ciutadella(scene, ground, foot);
  boats = new Boats({ scene, foot, streets, port, life, river: { v: sp.get('river.v'), i: sp.get('river.i') } });
  tibidabo(foot, world);
  campNou(foot, renderer, play.keys, on => {
    frozen = on; asleep(on); root.classList.toggle('off', on);
    if (on) {
      walk.unlock(); releasePointers(); foot.v = 0;
      for (const k in K) K[k] = false;
      for (const k in play.keys.held) play.keys.held[k] = false;
    } else canvas.focus();
  });
  sky.raise(props, streets, cells, !/[?&]film/.test(location.search) && { houses: city, world, traffic }); sky.cars = traffic; sound.attach({ port, traffic, life, props, streets, sky, camera, bounds: ground.bounds }); for (const [n, p] of Object.entries({ ground, streets, houses: city, props, halts: { *add(c) { traffic.stops(c.L.bus_stop || []); }, *remove(c) { traffic.stops(c.L?.bus_stop || [], 1); } }, ...(signs && { signs }), roads: dress, worksites: street.worksites, people: traffic.people, life, quay, terraces, beaches, port, plates: game.houses, sky, sound })) cells.use(n, p); horizon.cells = cells; farGround = new FarGround(cells, () => horizon.stir()); cells.onchange = (c, on) => horizon.roofs(c, on);
  pigeon = await new Pigeon({ scene, renderer, camera, canvas, streets, ground, city, world, props, traffic, life, bike, ui, sound, game, gps, gp: sp, street, sky, clock: () => clock, mode: () => foot?.active || foot?.ask.open ? 'foot' : mode, busy: () => !!fly || !!frozen, put, arrive }).load();
  walk = play.walk = new Walk({ foot, pigeon, bike, game, streets, people: traffic.people, traffic, street, sound, ui, canvas, I, K, A, ground, gps: () => gps, play, put, glide: d => { fly = d ? { t: 0, d, from: cam0() } : null; }, mode: () => mode, busy: () => !!fly || !!frozen || !!pigeon.fly });
  drive = play.drive = new Drive({ scene, bike, foot, walk, pigeon, traffic, streets, street, cells, ground, ui, sound, I, K, keys: play.keys, fx: play.fx, gps: () => gps, hour: () => play.day.text, glide: walk.glide, mode: () => mode, busy: () => !!fly || !!frozen || !!pigeon.fly, prepare: o => world.prepare(o), arrive: (x, z) => arrive(x, z), saved: () => play.saved, save: () => ui.save(), now: () => clock });
  ui.ghosts = new Ghosts({ A, ui, bike, foot, walk, streets, gps: () => gps });
  const car = drive.load();
  play.snatch = new Snatch(play, street);
  waterMirror = new WaterMirror({ renderer, scene, camera, finish, waters: ground.waters, seen: cells.seen, skip: [ground.water, ground.sea, ground.pond, horizon.mSea, horizon.mRoof, horizon.mWall, horizon.mTree, horizon.mCrown, horizon.mAuto, sky.rain, ...ground.flat], bike });
  roads = roadMap(); A.quality(ui.saved.quality); A.blur(ui.saved.blur); A.weather(); sound.volume(ui.saved.vol); traffic.density = +ui.saved.city * q.cars; addEventListener('resize', () => resized = true); put(streets.nearest(x, z, 80, 5), s[3]);
  bike.traffic = traffic;
  new Schemes({ bike, game, foot, walk, ui, props, A, gps: () => gps, again: () => { const D = game.docked; if (!D) return; const { q: g, yaw } = game.undock(); ui.receipt(null); mode = 'ride'; put(g, yaw * 180 / Math.PI + 90); bike.rider(true); ui.riding(true); } });
  press = new Press(renderer); firsts = new Firsts({ renderer, camera, finish }); firsts.scenes.add(scene); bike.ready = m => firsts.ready(m, scene); const wardrobe = new Wardrobe({ hero: bike.hero, ready: L => firsts.make(L.map(o => [o, o.material]), scene, true) }); world.prepare = async o => { await firsts.ready(o, scene); o.traverse(q => { for (const m of matsOf(q)) if (waiting.delete(m)) m.visible = true; }); };
  city.relief.stores.ready = async g => { if (hold) return; await world.prepare(g); await world.ship(Object.assign(g, { meshes: g.children.slice() })); g.visible = false; };
  ui.progress(.86, 'Laying bricks'); await cells.whole(bike.pos.x, bike.pos.z, cells.reach, k => ui.progress(.86 + .12 * k)); window.MARK?.('cells'); ui.progress(.98, 'Polishing the brass'); await world.preload(bike.pos.x, bike.pos.z); window.MARK?.('preloaded'); city.relief.fill(bike.pos.x, bike.pos.z); window.MARK?.('horizon'); for (const t = performance.now(); !city.surface.real && performance.now() - t < 3000;) await new Promise(r => setTimeout(r, 30)); window.MARK?.('walls ' + city.surface.real); await horizon.whole(); window.MARK?.('far city ' + horizon.done); await Promise.all([wardrobe.done, houseFront(streets).ready, car]); const warmed = await warm(); settleDown(scene, new THREE.Group(), [horizon.air]);
  // These four large pictures are final well before the last background shader is ready.
  if (lean) {
    press.add(pic.tC.value, pic.tN.value);
    horizon.loaded.then(done => { if (done) press.add(horizon.tex.fine, horizon.tex.coarse); });
  }
  if (!FILM) workingPort = harbour({ scene, streets, traffic, sound, life, bike });
  window.LDN = { waterMirror, port, boats, harbour: workingPort, press, farGround, firsts, play, walk, drive, warm: allWarm, waiting, cells, sound, light: lightState, get clock() { return clock; }, set clock(v) { clock = v; }, Props, world, life, game, act, set fly(v) { fly = v; }, get dock() { return dock; }, step: advance, see, hold(v) { frozen = v; }, A, bike, sky, streets, props, traffic, street, foot, city, ui, gps, pigeon, camera, scene, renderer, finish, I, K, ground, get mode() { return mode; }, set change(v) { change = v; }, go(lat, lon, yaw) { const [a, b] = project(lat, lon); A.land(a, b, yaw); fly = null; ui.riding(true); }, /** Resolves when everything round the rider stands. */ async there() { while (hold) await new Promise(r => setTimeout(r, 20)); const p = mode === 'still' ? camera.position : bike.pos; hold = true; await cells.whole(p.x, p.z, 2); hold = false; city.relief.fill(p.x, p.z); }, shot(lat, lon, y, yaw, pitch = 0, fov = 60) { const [a, b] = project(lat, lon); mode = 'still'; camera.position.set(a, y, b); camera.rotation.set(pitch, -yaw * Math.PI / 180, 0, 'YXZ'); camera.fov = fov; camera.updateProjectionMatrix(); }, ride() { mode = 'ride'; } };
  traffic.people.queue = new EntranceQueue(window.LDN);
  await guideClosed(guide);
  await self.FLOOR?.chosen?.();
  preview?.dispose();
  drive.choose(self.FLOOR?.carModel, self.FLOOR?.carColour, self.FLOOR?.drift);
  if (ui.loadEl.querySelector('input:checked')?.value === 'car') await drive.tesla?.equip(drive.prepare);
  await wardrobe.done; ui.progress(1, 'Ready'); firsts.on = sky.open = !/[?&]film/.test(location.search); mode = 'ride'; fly = intro(); prev = performance.now(); tick(prev + SHORTEST); walk.first(ui.loadEl.querySelector('input:checked')?.value); requestAnimationFrame(() => { ui.ready(); self.COUNT?.('ride'); }); warmed(); if (document.querySelector('meta[name=rooms]')) import('./together/index.js').then(m => m.start(window.LDN)).catch(e => console.warn('together', e)); allWarm.then(() => { sky.prepare(); if (horizon.done) press.add(horizon.tex.fine, horizon.tex.coarse); press.add(rooms(), LOGO.tLogo.value, pic.tC.value, pic.tN.value); press.scan(scene); }); allWarm.then(() => import('./transit/index.js')).then(m => m.start(window.LDN)).then(b => { below = b; }).catch(e => console.error('transit', e)); setTimeout(() => ui.riding(mode === 'ride'), 6200);
  if (/[?&]film/.test(location.search)) (await import('./film.js')).start(window.LDN);
}
/** Shaders are most of the wait on a first visit. So the loading screen only waits for what the opening flight can see; the rest is compiled in the background during the ride, and each thing appears once the graphics card is ready for it. Rosie does not wait: all of her is ready before the start, as she may be seen from outside at any moment. */
const lean = !/[?&](film|keep)/.test(location.search), waiting = new Set(); let release; const allWarm = new Promise(r => release = r);
const kindOf = o => { const a = o.geometry?.attributes || {}; return [o.isInstancedMesh, o.isBatchedMesh, o.isSkinnedMesh, !!o.instanceColor, !!o._colorsTexture, o.receiveShadow, a.color?.itemSize, !!a.uv, !!a.uv1, !!a.tangent, !!a.normal, o.type].join(); }, few = L => ({ traverse: f => L.forEach(f), traverseVisible() {} }), matsOf = o => o.material ? [].concat(o.material) : [];
/** If the graphics card is still busy with the opening's materials after this long, the ride starts with plain stand-ins, and each real one appears as soon as it is ready. Rosie gets no stand-in: if any part of her is late, all of her comes a moment later. */
const PATIENCE = 3500, made = m => { if (window.UNMADE?.(m)) return false; const P = renderer.properties.get(m).programs; return !P || [...P.values()].every(q => q.isReady()); };
function standIn(L, hers) {
  if (!L.length) return null; const late = L.some(m => hers.has(m)); if (late) L = [...new Set([...L, ...hers])]; const back = new Map(); for (const m of L) { back.set(m, []); m.visible = false; waiting.add(m); } const lands = new Set(); ground.group.traverse(o => o.material && lands.add(o.material)); const air = scene.background; scene.background = new THREE.Color(0xa9c4dd);
  scene.traverse(o => { const m = o.material, L = o.isMesh && back.get(m); if (!L || hers.has(m) || m.userData.noStandIn || m.transparent || !m.isMeshStandardMaterial || m.colorWrite === false) return; const tint = (o.geometry.attributes.color?.itemSize || 0) > 2, k = tint ? 'tint' : 'plain'; (m.userData.stand ??= {})[k] ??= new THREE.MeshLambertMaterial({ color: tint ? 0xffffff : m === ground.water ? 0x4d5a58 : lands.has(m) ? 0x6f6f6e : m.color.getHex() === 0xffffff ? 0xa59a88 : m.color.getHex(), vertexColors: tint, side: m.side }); if (m.defines && 'LAND_EACH' in m.defines) lies(m.userData.stand[k]); o.material = m.userData.stand[k]; L.push(o); });
  return (async () => {
    while (back.size) {
      await new Promise(r => setTimeout(r, 120));
      if (late && [...hers].every(made) && [...hers].some(m => back.has(m))) {
        const parts = []; bike.hero.root.traverse(o => { if (o.material) parts.push([o, o.material]); });
        await firsts.make(parts, scene, true);
        for (const m of hers) { m.visible = true; waiting.delete(m); back.delete(m); }
      }
      for (const [m, meshes] of back) {
        if (hers.has(m) || !made(m)) continue;
        const sample = meshes.find(o => o.parent === scene) ?? meshes.find(o => o.parent);
        if (sample) await firsts.make([[sample, m]], scene);
        for (const o of meshes) o.material = m;
        m.visible = true; waiting.delete(m); back.delete(m);
        for (const k in m.userData.stand) m.userData.stand[k].dispose();
        delete m.userData.stand;
        await wait();
      }
    }
    scene.background = air;
  })();
}
async function compileOpening(objects) {
  const parallel = renderer.extensions.has('KHR_parallel_shader_compile'), batch = parallel ? objects.length : 6;
  for (let i = 0; i < objects.length; i += batch) {
    const target = renderer.getRenderTarget();
    renderer.setRenderTarget(finish.rt);
    try { renderer.compile(few(objects.slice(i, i + batch)), camera, scene); }
    finally { renderer.setRenderTarget(target); }
    if (!parallel) {
      await through(renderer.getContext());
      ui.progress(.98 + .015 * Math.min(i + batch, objects.length) / objects.length);
    }
  }
}
async function warm() {
  const M = materials(), g = new THREE.BoxGeometry(.01, .01, .01).toNonIndexed(), n = g.attributes.position.count, extra = new THREE.Group(), shown = [], culled = []; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); for (const k in M) { const m = new THREE.Mesh(g, M[k]); m.castShadow = m.receiveShadow = true; extra.add(m); }
  // fly the opening once without drawing, and note every material that comes into the picture
  const first = new Set(), P = new THREE.Vector3(), F = new THREE.Frustum(), V = new THREE.Matrix4(), look = () => { const h = lift(camera); F.setFromProjectionMatrix(V.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); scene.traverseVisible(o => { if (!o.material || o.count === 0) return; if (o.frustumCulled && o.geometry && !o.crowd && !o.isBatchedMesh) { if (!F.intersectsObject(o)) return; const b = o.geometry.boundingSphere, d = b && P.copy(b.center).applyMatrix4(o.matrixWorld).distanceTo(camera.position) - b.radius; if (b && d > 60 && b.radius / d < .045) return; } /* a few pixels on the skyline can wait */ for (const m of matsOf(o)) { first.add(m); } }); lower(camera, h); }, hers = bike.hero?.worn || new Set();
  mode = 'ride'; dry = true; for (let i = 0; i < 60; i++) sim(1 / 30); for (const t of [0, 1.6, 3.2, 4.8, 6, 6.4, 9]) { fly = t < 6.5 ? { ...intro(), t } : null; props.last = null; render(.001, .001); look(); } dry = false; fly = null; mode = 'load'; for (const m of hers) first.add(m);
  // The dry flight sees the High bike. The first draw can switch to the other one on Medium or Low.
  for (const root of [...(bike.both || []), houseFront(streets).group, drive.tesla?.root]) root?.traverse(o => { for (const m of matsOf(o)) first.add(m); }); bike.hero?.face.paint(renderer);
  window.MARK?.('looked'); const by = new Map(); scene.add(extra); scene.traverse(o => { if (o.isLight || !(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return; for (const m of matsOf(o)) { if (!by.has(m)) by.set(m, new Map()); const L = by.get(m), k = kindOf(o); if (!L.has(k)) L.set(k, o); } });
  const now = [], late = []; for (const [m, L] of by) { if (first.has(m) || !m.visible) now.push(...L.values()); else { late.push([m, [...L.values()]]); m.visible = false; waiting.add(m); } }
  const bird = ([m]) => m.name.startsWith('pigeon-') ? 0 : 1; late.sort((a, b) => bird(a) - bird(b));
  const opening = [...new Set(now)], mine = [...by.keys()].filter(m => !waiting.has(m));
  window.MARK?.(`compiling ${mine.length} of ${by.size} materials, ${opening.length} objects`);
  await compileOpening(opening);
  for (const t = performance.now(); mine.some(m => !made(m)) && performance.now() - t < PATIENCE;) await new Promise(r => setTimeout(r, 10)); const behind = standIn(mine.filter(m => !made(m)), hers); window.MARK?.('compiled' + (behind ? ', some still to come' : ''));
  scene.traverse(o => { if (o.isLight) return; if (!o.visible) { shown.push(o); o.visible = true; } if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; } }); camera.position.set(bike.pos.x, 2, bike.pos.z); camera.updateMatrixWorld();
  if (lean) shedAll(scene); finish.render(scene, camera, sky.exposure); waterMirror.warm(); if (lean) forget(); streets.tight(); window.MARK?.('drawn'); for (const o of shown) o.visible = false; for (const o of culled) o.frustumCulled = true; scene.remove(extra); await wait();
  return async () => { let i = 0, gate = Promise.resolve(); const turn = () => gate = gate.then(() => new Promise(r => document.hidden ? setTimeout(r) : requestAnimationFrame(() => r()))), one = async () => { while (i < late.length) { const [m, L] = late[i++]; if (waiting.has(m)) { await turn(); /* one a frame, so that riding stays smooth */ await firsts.make(L.map(o => [o, m]), scene); m.visible = true; waiting.delete(m); } await wait(); } }; await Promise.all([one(), one(), one(), behind]); g.dispose(); release(late.length); };
}
/** The opening: a dive from over the start. It looks down first, at the squares that already stand; what is far away arrives while the view rises. */
const intro = () => { const { x, z } = bike.pos; return { t: 0, d: matchMedia('(prefers-reduced-motion: reduce)').matches ? .01 : 6.5, down: true, intro: true, from: { p: new THREE.Vector3(x - 70, 250, z + 85), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-.98, Math.PI / 2 + .45, 0, 'YXZ')), f: 50 } }; };
function roadMap() { // pale street lines, only seen from the city map
  const S = streets, p = []; for (const [e, x1, z1, x2, z2, L] of S.segs) { if (S.rank[e] > 6) continue; const w = S.w[e] / 2 + 1, dx = (x2 - x1) / L, dz = (z2 - z1) / L, a = -dz * w, b = dx * w, ex = dx * w * .5, ez = dz * w * .5, q = [[x1 - ex + a, z1 - ez + b], [x2 + ex + a, z2 + ez + b], [x2 + ex - a, z2 + ez - b], [x1 - ex - a, z1 - ez - b]]; for (const i of [0, 1, 2, 0, 2, 3]) p.push(q[i][0], 1, q[i][1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = new THREE.Mesh(g, lies(new THREE.MeshBasicMaterial({ color: 0xf2ead6, side: THREE.DoubleSide, fog: false, depthTest: false }))); m.renderOrder = 15; m.visible = false; m.frustumCulled = false; scene.add(m); return m; }
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
let prev = 0, fpsSample, awake = 0;
const SHORTEST = 9.5, REST = 250, SETTLE = 4000; // milliseconds. A screen of 120 pictures a second gets every second one; up to 100 a second, all are drawn
for (const e of ['keydown', 'pointerdown', 'input']) addEventListener(e, () => { awake = performance.now() + SETTLE; }, true);
/** Behind the menu the town stands still: once it is built and nobody has touched a setting for a while, a few pictures a second are enough. */
const resting = now => mode === 'pause' && now > awake && now - prev < REST && !resized && !change && !cells.busy && !world.busy && !waiting.size && !press.busy;
function updateFps(now) {
  if (fpsSample) {
    const elapsed = now - fpsSample.time;
    if (elapsed < 1000) return;
    play.hud.frameRate(Math.round((frames - fpsSample.frames) * 1000 / elapsed));
  }
  fpsSample = { time: now, frames };
}
function tick(now) {
  if (now - prev < SHORTEST || resting(now)) return requestAnimationFrame(tick);
  const raw = Math.min(.1, (now - prev) / 1000 || .016), dt = Math.min(.05, raw) * (drive?.boost.pace ?? 1); prev = now;
  const before = frames;
  if (!frozen && !hold) { sim(dt); render(raw, dt); }
  if (frames === before) fpsSample = null;
  else if (!FILM) {
    if (pace && fpsSample && !fly) {
      const calm = !waiting.size && !world.busy && !cells.busy && !press.busy;
      const step = pace.frame(raw * 1000, finish.level, calm);
      if (step) change = ['low', 'medium', 'high'][finish.level + step];
    } else pace?.reset();
    updateFps(now);
  }
  requestAnimationFrame(tick);
}
let frozen = false, dry = false;
/** Tests run the world quickly through this: same rules, no pictures. */
function advance(sec, dt = 1 / 30, each) { dry = true; try { for (let i = Math.round(sec / dt); i > 0; i--) { each?.(); sim(dt); render(dt, dt); } } finally { dry = false; } }
/** One step of the world, without drawing it. */
function sim(dt) {
  const live = mode !== 'pause' && mode !== 'load' && mode !== 'photo'; if (live) clock += dt; U.uTime.value = clock; const p = bike.pos; play?.before();
  I.go = !!K.go; I.brake = !!K.brake; I.brakeHeld = I.brake ? I.brakeHeld + dt : 0; I.sprint = !!K.sprint; I.skid = !!K.skid; I.back = !!K.back; I.steer = clamp((K.right ? 1 : 0) - (K.left ? 1 : 0) + analog.steer, -1, 1); if (fly && mode === 'ride') { I.go = I.hop = false; I.steer = 0; }
  if (mode === 'ride') { bike.update(dt, I, bus); if (play?.tricks?.busy || bike.air > 0) brace(); firsts.rest = fly || Math.abs(bike.v) < .6 && !pigeon?.on ? .4 : 2; I.hop = false; if (!foot?.away && traffic.hit(p, bike.v)) { if (bike.v > 2) { sound.thud(.35); play?.struck(bike.v); } if (bike.v > 0) bike.v *= .3; } const [x0, z0, x1, z1] = ground.bounds; if (!foot?.away) { p.x = clamp(p.x, x0 + 6, x1 - 6); p.z = clamp(p.z, z0 + 6, z1 - 6); ground.keepIn(p); } if (traffic.touch && bike.v > 1) bike.v *= Math.exp(-dt * 7); ui.saved.metres += Math.abs(bike.v) * dt; const n = game.update(dt, clock, !fly && !pigeon?.on); if (n) ui.toast(n.title, n.text, n.note); ui.trip(game.trip); ui.route = game.route; } else if (mode === 'docked') game.update(dt, clock, false);
  window.LDN?.together?.step(dt);
  play?.step(dt, clock); if (mode === 'ride') after?.update(dt, { x: p.x, z: p.z, yaw: bike.yaw }, bike.v); pigeon?.update(dt, live && mode !== 'aloft'); walk?.step(dt); const at = pigeon?.on ? pigeon.at : p; if (mode === 'ride') foot?.door?.step(dt, at); traffic.left = traffic.people.left = pigeon?.on ? p : null; traffic.bf = bike.fwd(); traffic.bv = Math.abs(bike.v); const buried = below?.on && !below.overlook; if (live && !buried) traffic.update(dt, mode === 'still' ? camera.position : at, clock, mode !== 'aloft'); ground.update(live ? dt : 0); if (buried); else if (live && mode !== 'still') life.update(dt, at.x, at.z, clock, mode === 'aloft', Math.abs(bike.v)); else if (mode === 'still') life.update(dt, camera.position.x, camera.position.z, clock, false, 0); if (!buried) { const eye = live && mode !== 'still' ? at : camera.position; port.update(dt, eye.x, eye.z, clock); } if (live && !below?.on) street.update(dt, clock, mode === 'ride' && !fly && !foot?.active && !pigeon?.on, mode === 'ride' && !fly && foot?.on && !pigeon?.on);
}
function render(raw, dt) {
  if (resized || (!FILM && quality.dpr !== devicePixelRatio)) { resized = false; pace?.reset(); quality(quality.k, true); }
  if (change) { quality(change, true); ui.saved.pace = change; ui.save(); change = null; } // before the picture, never after it: a change of size wipes the canvas
  const p = pigeon?.on ? pigeon.at : bike.pos, live = mode !== 'pause';
  // camera
  props.shared?.step(dt); if (props.racks?.due?.size) props.racks.settle(p.x, p.z, (x, z) => { const e = camera.matrixWorld.elements; return (x - e[12]) * -e[8] + (z - e[14]) * -e[10] > 0; });
  const high0 = camera.position.y; if (mode === 'aloft') aloftCam(camera); else if (mode === 'docked') game.dockTick(dt, camera); else if (mode === 'ride' || mode === 'photo') { bike.camera(camera, dt, I); (bike.eye ??= new THREE.Vector3()).copy(camera.position); } if (mode !== 'ride' && mode !== 'photo') bike.eye = null; if (mode === 'photo') { camera.fov = clamp(60 / game.lens, 10, 74); camera.updateProjectionMatrix(); }
  if (fly) { fly.t += dt / fly.d; const k = ease(clamp(fly.t, 0, 1)), to = cam0(); if (fly.down) window.LDN?.together?.starts.aim(fly, to); if (fly.t >= 1) fly = null; else { const P = new THREE.Vector3().lerpVectors(fly.from.p, to.p, k); if (fly.intro) { P.y = lerp(fly.from.p.y, to.p.y, 1 - (1 - k) ** 1.6); const a = (1 - k) * 1.1; P.x += Math.sin(a) * 260 * (1 - k); P.z += (1 - k) * -120 * Math.sin(k * 3.1); fly.from.q ??= new THREE.Quaternion().setFromEuler(new THREE.Euler(-.42, Math.PI / 2 + .45, 0, 'YXZ')); } camera.position.copy(P); camera.quaternion.slerpQuaternions(fly.from.q, to.q, fly.intro ? clamp(k * 1.15, 0, 1) : k); camera.fov = lerp(fly.from.f, to.f, k); camera.updateProjectionMatrix(); } }
  pigeon?.draw(dt); const high = camera.position.y; const own = pigeon?.nearest || foot?.nearest || foot?.car?.nearest, nr = own || (high > 30 ? camera.userData.near || clamp(high * .03, 1, 30) : .08); if (Math.abs(camera.near - nr) > nr * .1) { camera.near = nr; camera.updateProjectionMatrix(); } const f = camera.getWorldDirection(new THREE.Vector3()), l = Math.hypot(f.x, f.z) || 1; sky.follow(high > 14 && mode === 'aloft' ? { x: aloft.x, z: aloft.z } : camera.position, f.x / l, f.z / l, high); farGround?.update(camera); horizon?.update(camera); nearGround(camera.position.x, high, camera.position.z, !finish.level); const far = q.far * (1 + Math.max(0, high - 6) / 4); for (const m of city.meshes) { if (m.parent === cells.stage) continue; const s = m.geometry.boundingSphere, d = Math.hypot(s.center.x - camera.position.x, s.center.z - camera.position.z) - s.radius; m.visible = d < far || m.geometry.boundingBox.max.y > 70; }
  { const rise = riseOf(high), cx = mode === 'aloft' ? aloft.x : camera.position.x, cz = mode === 'aloft' ? aloft.z : camera.position.z; props.update(cx, cz, clock, rise); city.relief.samples = finish.remembers ? 1 : q.ms; city.relief.dots = innerHeight * Math.min(devicePixelRatio, q.dpr) / (2 * Math.tan(camera.fov * Math.PI / 360)); city.update(cx, cz, rise); world.update(cx, cz, clock, rise); for (const m of world.marks) horizon.marks.leave(m.id, !!m.near?.visible || m.on && (m.ids.length > 0 || !!m.far)); horizon.marks.leave('fabra', cells.live.get('-8_-7')?.state === 'ready'); } if (sky.rain.visible) { sky.rain.follow(camera.position, dt); sky.rain.visible = high < 60 && sky.wet > .1; } else if (sky.wet > .1 && high < 60) sky.rain.visible = true;
  if (!below?.on || below.overlook) traffic.draw(clock, FILM ? null : camera, sky.sun, waterMirror);
  streets.beaches?.update(camera, sky, clock);
  ciutadella.update(camera.position, clock);
  boats.update(camera.position, dt);
  if (!below?.on || below.overlook) workingPort?.update(camera, dt, mode === 'ride' && !fly);
  if (mode !== 'pause') gps?.update(dt, p, pigeon?.on ? pigeon.bird.yaw : bike.yaw, { speed: pigeon?.on ? pigeon.pace : bike.v, on: mode === 'ride' && !fly });
  if (mode === 'aloft') { ui.mapEl.style.opacity = fly ? 0 : 1; ui.mapEl.style.pointerEvents = fly ? 'none' : ''; if (!fly) ui.layout(camera); } roads.visible = mode === 'aloft' && !fly; if (mode === 'ride') { tW += dt; if (tW > .3) { tW = 0; const [fx, fz] = pigeon?.on ? pigeon.fwd() : bike.fwd(); W = below?.place || streets.where(p.x, p.z, fx, fz); } ui.tick(pigeon?.on ? { v: pigeon.pace } : boats.aboard ?? bike, W); tD += dt; if (tD > .066 && !fly) { tD = 0; ui.dial(bike); } tS += dt; if (tS > .4 && !fly && !pigeon?.on) { see(tS); tS = 0; } } sound.update(dt, bike, traffic.near ?? 99, mode === 'ride' || mode === 'docked', traffic.siren, life.flap, mode); if (mode === 'photo') { tS += dt; if (tS > .15) { tS = 0; game.seen = game.subjects(camera); } ui.tags(game.seen || [], camera, ui.saved.album); } play?.frame(dt, mode === 'ride' && !fly);
  street.draw(); if (dry || gps?.big?.on) return; finish.camera = mode === 'photo'; { const a = mode === 'still' ? camera.position : p; if (!below?.temple?.hushed) cells.follow(a.x, a.z), cells.tick(fly?.intro ? 11 : fly || mode === 'pause' || mode === 'docked' || mode === 'still' ? 6 : 2); } if (bike.hero?.riding !== false && !bike.hero?.film) bike.hero?.inside(bike); /* after the last move of the camera */ if (below?.on) waterMirror.rest(); else waterMirror.step(raw); renderer.info.reset(); below ? below.render(finish, scene, camera, sky.exposure * (horizon?.lift || 1), dt) : finish.render(scene, camera, sky.exposure * (horizon?.lift || 1)); if (press?.busy && !world.busy && !cells.busy && (!waiting.size || mode === 'ride' && !fly && frames % 4 === 0)) press.step(); if (want) { want = false; ui.snapped(game.snap(camera, canvas)); }
  if (mode === 'ride' && !document.hidden) frames++;
}
const reader = new Reader(); setTimeout(() => reader.load().catch(e => console.error('heritage', e)), 12000);
function see(dt = 0) {
  const p = bike.pos, busy = drive.races.on || !!drive.chase.state; if (!busy) for (const s of SIGHTS) if (!ui.saved.found.includes(s[0])) { const [x, z] = project(s[1], s[2]); if (Math.hypot(x - p.x, z - p.z) < s[3]) { ui.saved.found.push(s[0]); ui.save(); ui.marks(); sound.found(); if (s[0] === 'Barcelona Cathedral') setTimeout(() => sound.chime(), 700); ui.toast(s[0], s[4], `${ui.saved.found.length} of ${SIGHTS.length} sights`); break; } }
  const site = !busy && !below?.place && ui.toastEl.classList.contains('off') && reader.near(p.x, p.z, bike.v, dt); if (site) { ui.toast(site.name, maker(site), standing(site), 5200); const at = `${site.x},${site.z}`; if (!ui.saved.plaques.includes(at)) { ui.saved.plaques.push(at); ui.save(); } }
  dock = game.near(p.x, p.z); if (dock && Math.abs(bike.v) < 6) ui.hint(`<kbd class="tap">E</kbd> ${dock.kind === 'rack' ? 'Lock it at the b' + dock.name.slice(1).replace(/[<&]/g, '') : 'Dock at ' + dock.name.replace(/[<&]/g, '')}`); else if (bike.stuck > .8) ui.hint('<kbd class="tap">R</kbd> Back to the street'); else if (/Dock at|Lock it at/.test(ui.h0) || /Back to the street/.test(ui.h0) && !bike.walk) ui.hint(''); if ((frames & 31) === 0) ui.save();
}
/** Volta is played with a keyboard, a mouse or a gamepad. A device whose main pointer is a finger gets a word instead of the game: a phone runs out of memory before the city stands (docs/MEMORY.md#phones). A build stops sooner, before the game is fetched (tools/hold.mjs); this is for the game run from its source. */
function desktopOnly() { const notice = document.createElement('div'); notice.className = 'err'; notice.innerHTML = '<h1>Volta is only available on desktop</h1><p>Open tourbarcelona.live on a laptop or a desktop computer.</p>'; document.body.append(notice); }
if (matchMedia('(pointer: coarse)').matches) desktopOnly();
else boot().catch(e => {
  console.error(e);
  if (ui && !renderer && /webgl/i.test(e.message)) return graphicsGuide(ui.loadEl, null);
  root.innerHTML = '<div class="err"><h1>Barcelona could not load</h1><p></p></div>';
  root.querySelector('p').textContent = /webgl/i.test(e.message) ? 'This needs a browser with WebGL 2 turned on.' : 'Check your connection, then reload the page.';
});
