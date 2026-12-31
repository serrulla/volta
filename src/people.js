import { Frustum, Matrix4, Sphere } from 'three';
import { H, under } from './land.js';
import { approaching } from './together/give-way.js';
import { crowdAt } from './people/tourists.js'; import { city } from './light/rhythm.js';
import { onIsland } from './models/placa_francesc_macia.js';
import { BUILT } from './transit/doors.js'; import { U, hash, clamp, damp, angleTo, project } from './data.js'; import { SIDE } from './city.js';
import { KERB } from './ground.js'; import { L as LIGHT } from './light/chunks.js';
import { Grid, greenGroup } from './streets.js';
import { reachFrom } from './sticky.js';
import { Crowd, loadBody } from './people/crowd.js'; import { solve, stride } from './people/pose.js'; import { things } from './people/things.js'; import { CAST, palette, IDS, AREAS, MIX, looks } from './people/cast.js';
import { OUTFITS, outfitFile } from './people/wardrobe.js';
const MAX = 220, SEE = 95, GONE = 118, TAU = Math.PI * 2;
export const bodies = size => Promise.all(IDS.map(id => loadBody(id, { size }).catch(e => { console.error(e); return null; }))).then(L => L.filter(Boolean));

const view = new Frustum(), projection = new Matrix4(), walker = new Sphere(undefined, 3);
function setView(camera) {
  view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
}
function inView(p, lift, bounds = walker) {
  bounds.center.set(p.x, p.y + H(p.x, p.z) + 1 - lift, p.z);
  return view.intersectsSphere(bounds);
}
function show(C, p, part) {
  C.add(C.main, part, p.row);
  if (p.d < 45) for (const h of p.has) C.add(C.main, C.items[h], p.row);
}

export class People {
  constructor(scene, streets) {
    this.scene = scene; this.s = streets; this.p = []; this.np = MAX; this.k = 1; this.density = 1; this.touch = null; this.walkingOver = []; this.cells = new Map(); this.taken = new Set(); this.cam = null; this.ring = 0; this.t = 0; this.areas = AREAS.map(([a, b, r, k]) => [...project(a, b), r, k]); this.sites = new Grid(48); this.spots = new Grid(48); this.cross = new Grid(24); this.used = new Map(); this.blocks = new Map(); this.free = Array.from({ length: 240 }, (_, i) => 239 - i);
    this.offscreen = new Map();
    const before = scene?.onBeforeRender;
    if (before) scene.onBeforeRender = (renderer, scene, camera, target) => {
      before.call(scene, renderer, scene, camera, target);
      if (this.offscreen.size) this.reveal(camera);
    };
    // the album looks for passers-by by these four names; everyone counts as one of them
    this.walkers = ['ped_man', 'ped_woman', 'ped_city', 'ped_young'].map(id => ({ id, size: 1.75, a: { items: [], meshes: [] }, get list() { return this.a.items; }, place() {}, draw() {} })); this.kind = Object.fromEntries(this.walkers.map(w => [w.id, w]));
  }
  async load(say, size) { this.crowd = new Crowd(await bodies(size), things(), 240, 32); this.B = Object.fromEntries(this.crowd.bodies.map(b => [b.id, b])); this.ids = IDS.filter(i => this.B[i]); this.scene.add(this.crowd); this.walkers[0].a.meshes.push(this.crowd); say?.(); return this; }
  /** Where people stop in a cell: beside its street furniture (c.L) and at its painted crossings (x, z, road direction, road width, 1 for a zebra). */
  *add(c) {
    const L = c.L, S = this.s, cross = c.pack.get('cross').subarray(0, c.pack.head.cross * 5), mine = c.people = []; let nth = 0; const base = (c.cx + 64) * 128 + c.cz + 64, note = (g, o, x, z) => { g.add(o, x, z, x, z); mine.push([g, o, x, z]); }, add = (o, lx, lz, turn, how) => { const f = [Math.sin(o.yaw), -Math.cos(o.yaw)], x = o.x - f[1] * lx - f[0] * lz, z = o.z + f[0] * lx - f[1] * lz; note(this.spots, { x, z, yaw: o.yaw + turn, id: base * 65536 + ++nth, ...how }, x, z); }; yield;
    for (const o of L.bus_stop || []) for (let i = 0; i < 6; i++) add(o, -1.5 + i * .82 + (i > 3 ? .5 : 0), -.35 + hash(o.id, i) * .5, .35 + hash(o.id, i + 9) * .7, { how: 'bus', p: .62 });
    for (const o of L.park_bench || []) for (const x of [-.55, .5]) add(o, x, -.02, 0, { how: 'sit', seat: .42, p: .3 }); for (const o of L.tube_entrance || []) for (let i = 0; i < 4; i++) add(o, (i & 1 ? 1 : -1) * (.69 + (BUILT[o.id]?.[0] ?? 1.06) + hash(o.id, i) * .5), -1.6 + i * .7, (i & 1 ? 1 : -1) * (.5 + hash(o.id, i + 4)), { how: 'meet', p: .55 });
    for (const q of this.guests?.(c.key) ?? []) note(this.spots, { ...q, id: base * 65536 + ++nth, how: 'sit', table: 1 }, q.x, q.z);
    // builders: beside a scaffold, a skip or a hole in the road, and nowhere else
    const lone = new Set(); for (const [k, far, p] of [['road_works', 1.9, .95], ['skip', 1.9, .5], ['scaffold', 1.75, .4]]) for (const o of L[k] || L.things?.[k] || []) { const c = Math.round(o.x / 26) * 7919 + Math.round(o.z / 26); if (lone.has(c)) continue; lone.add(c); note(this.sites, { x: o.x, z: o.z }, o.x, o.z); const q = Math.floor(o.x * 10) & 1023; for (let i = 0; i < 2; i++) add(o, (i ? 1 : -1) * (.55 + hash(q, i) * .7), -far - hash(q, i + 3) * .3, (i ? -1 : 1) * (Math.PI / 2 + .25 - hash(q, i + 5) * .5), { how: 'work', who: 'builder', p: i ? p * .7 : p }); }
    yield; for (let i = 0; i < cross.length; i += 5) { const [x, z, a, w, kind] = cross.subarray(i, i + 5), c = Math.cos(a), s = Math.sin(a); if (w < 3 || w > 24) continue; let g = greenGroup(Math.atan2(c, -s)); if (kind !== 1) { const q = S.nearest(x, z, 8, 6), L = q && S.sig.get(q.e); if (L) { let b = 16; for (const o of L) if (Math.abs(o.s - q.s) < b) { b = Math.abs(o.s - q.s); g = o.g; } } } /* go by the lamp that drivers see */ note(this.cross, { i: base * 4096 + i / 5, x, z, c, s, w, zebra: kind === 1, g, shut: 0 }, x, z); }
  }
  *remove(c) { for (const [g, o, x, z] of c.people || []) g.take(o, x, z, x, z); c.people = null; }
  rnd() { return hash(this.k++, 991); }
  clear() { this.offscreen.clear(); this.queue?.clear(); for (const p of this.p) { p.gone = 1; this.free.push(p.row); } this.p.length = 0; this.used.clear(); this.k = 1; for (const [, L] of this.cross.m) for (const c of L) c.shut = 0; this.free.sort((a, b) => b - a); }
  crowdAt(x, z) { return crowdAt(x, z); }
  /** Neighbourhood weights for the cast, cached per 40 m square. */
  mix(x, z) { const k = Math.round(x / 40) * 7919 + Math.round(z / 40), M = this.mixes ||= new Map(); let m = M.get(k); if (m) return m; if (M.size > 400) M.clear(); m = {}; for (const id of this.ids) m[id] = CAST[id].rare ?? 1; for (const [a, b, r, kind] of this.areas) { const t = Math.min(1, (r - Math.hypot(x - a, z - b)) / (r * .3)); if (t > 0) for (const id in MIX[kind]) if (m[id]) m[id] *= 1 + (MIX[kind][id] - 1) * t; } M.set(k, m); return m; }
  /** Picks somebody who suits the place and does not look like anyone near. want: a tag from the cast. */
  who(x, z, want) {
    const wet = U.uWet.value > .25, late = U.uNight.value > .5, m = this.mix(x, z), near = {}, W = []; let sum = 0; for (const o of this.p) { const d = Math.hypot(o.x - x, o.z - z); if (d < (near[o.id] ?? 60)) near[o.id] = d; } let site = 99; for (const s of this.sites.near(x, z, 30)) site = Math.min(site, Math.hypot(s.x - x, s.z - z));
    for (const id of this.ids) { const C = CAST[id], T = C.tags || [], d = near[id] ?? 60; let w = m[id] * (d < 8 ? .001 : d < 16 ? .012 : d < 28 ? .22 : 1); if (id === 'builder') w = site < 26 ? w * .35 : 0; else if (id === 'sweeper') w = d < 60 ? 0 : .12; if (want && T.includes(want)) w *= want === 'still' ? 1.6 : 6; if (want === 'still' && T.includes('run')) w = 0; if (wet && T.includes('dry')) w *= .5; if (late && (id === 'mum' || id === 'dad' || id.startsWith('old'))) w *= .25; W.push(sum += w); }
    const q = this.rnd() * sum; return this.ids[W.findIndex(w => q < w)] ?? this.ids[0];
  }
  look(id, x, z, field, count) {
    const far = Array(count).fill(80);
    for (const p of this.p) if (p.id === id) far[p[field]] = Math.min(far[p[field]], Math.hypot(p.x - x, p.z - z));
    let best = 0, score = -1;
    for (let i = 0; i < count; i++) {
      const value = far[i] + this.rnd() * 12;
      if (value > score) { score = value; best = i; }
    }
    return best;
  }
  make(o) { const row = this.free.pop(); if (row === undefined) return null; const id = o.id, C = CAST[id], b = this.B[id], wet = U.uWet.value > .25, r = () => this.rnd(), n = this.p.length ? ++this.last : (this.last = 1); let has = null, q = r(); for (const it of C.items || [{ p: 1 }]) { if ((q -= it.p) < 0) { has = it; break; } } has ||= {}; if (o.sit) has = r() < .45 ? { R: 'coffee', L: 'lap', has: ['coffee'] } : r() < .5 ? { R: 'phone', L: 'lap', has: ['phone'] } : { R: 'lap', L: 'lap' }; const p = { v: 0, go: 0, want: 0, ph: r(), seed: r() * 10, look: 0, nod: 0, twist: 0, sip: 0, av: 0, dg: 0, t: r() * 50, y: KERB, tick: Math.floor(r() * 4), scale: .955 + r() * .09, wide: .97 + r() * .07, ...o, n, row, body: b, C, L: has.L, R: has.R, has: has.has || [], state: {} };
    if (wet && !o.sit && !C.tags?.includes('noumb') && r() < .62) { const right = !['phone', 'stick'].includes(p.R) || r() < .4; const drop = right ? p.R : p.L; if (p.R !== 'push') { p.has = p.has.filter(h => (h.endsWith('L') || h === 'pushchair' || h === 'carrier') === right); if (right) p.R = 'umbrella'; else p.L = 'umbrella'; p.has.push(right ? 'umbrella' : 'umbrellaL'); } }
    p.s0 = { ph: 0, v: 0, go: 0, t: 0, seed: p.seed, scale: p.scale, gait: (C.gait || 1) * (.94 + hash(n, 31) * .12), stoop: (C.stoop || 0) + hash(n, 32) ** 2 * .07, sway: 1, L: p.L, R: p.R, lean: 0, look: 0, nod: 0, twist: 0, sip: 0, tilt: 0, run: 0, sit: 0 };
    p.style = o.style ?? this.look(id, p.x, p.z, 'style', OUTFITS);
    p.outfit = outfitFile(id, p.style);
    p.pal = o.pal ?? this.look(id, p.x, p.z, 'pal', looks(id));
    this.crowd.colours(row, palette(id, p.pal, Math.floor(r() * 997))); p.fresh = 1; this.p.push(p); return p; }
  /** How wide the pavement is beside a street, from the kerb to the first wall. */
  room(e, s, sd) { const S = this.s, o = S.at(e, s), h = S.w[e] / 2;
    if (onIsland(o.x - o.dz * h * sd, o.z + o.dx * h * sd)) return 0;
    let w = 0; for (const d of [-.4, 0]) if (S.resolve({ x: o.x - o.dz * (h + d) * sd, z: o.z + o.dx * (h + d) * sd }, .2)) return 0; /* a wall right on the kerb: no pavement here */ for (let d = .5; d < 7; d += .5) { const q = { x: o.x - o.dz * (h + d) * sd, z: o.z + o.dx * (h + d) * sd }; const out = S.surface(q.x, q.z) < 1; if (S.resolve(q, .28)) break; /* what lies behind a wall is a yard, and nobody gets out of it */ if (out) { if (w || d > 1.6) break; continue; } w = d; } return w; }
  spawn(x, z, near) {
    const S = this.s, a = this.rnd() * TAU, r = near + this.rnd() * (SEE - near), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; // sometimes somebody who is waiting or sitting
    if (this.rnd() < .5) { for (const s of this.spots.near(px, pz, 26)) if (!this.taken.has(s.id) && this.rnd() < .5) { this.taken.add(s.id); if (hash(s.id, 77) > s.p || Math.hypot(s.x - x, s.z - z) < Math.min(near, 5) || (s.how === 'sit' && U.uWet.value > .25) || (s.how !== 'sit' && (S.resolve({ x: s.x, z: s.z }, .2) || (s.how !== 'bus' && s.how !== 'work' && S.bumpPosts({ x: s.x, z: s.z }, .16)))) || S.surface(s.x, s.z) < 1) continue; const p = this.make({ ambient: true, id: s.who || this.who(s.x, s.z, 'still'), x: s.x, z: s.z, yaw: s.yaw + (this.rnd() - .5) * .3, mode: s.how === 'sit' ? 'sit' : 'stand', sit: s.seat || 0, spot: s.id, how: s.how, home: [s.x, s.z, s.yaw] }); if (p) { if (p.R === 'push' && s.how !== 'bus') { p.L = p.R = null; p.has = []; p.s0.L = p.s0.R = null; } if (s.how !== 'sit' && !p.has.length && this.rnd() < .5) { p.L = p.R = p.s0.L = p.s0.R = this.rnd() < .45 ? 'folded' : 'pocket'; } } return; } }
    const q = S.nearest(px, pz, 24, 6); if (!q || S.len[q.e] < 8 || S.atCrossing?.(q.x, q.z, 3)) return; const sd = this.rnd() < .5 ? 1 : -1, w = this.room(q.e, q.s, sd); if (!w) return; if (w < 2.2) { const i = S.at(q.e, q.s), h = S.w[q.e] / 2 + w + .9; const y = { x: i.x - i.dz * h * sd, z: i.z + i.dx * h * sd }; if (S.surface(y.x, y.z) === 0 && !S.resolve({ x: y.x - i.dz * -.5 * sd, z: y.z + i.dx * -.5 * sd }, .3) && !S.resolve(y, .3)) return; } /* road again behind it: an island, not a pavement */ if (this.rnd() > .35 + .25 * this.crowdAt(px, pz)) return; const dir = this.rnd() < .5 ? 1 : -1, off = this.lane(w, dir * sd), o = S.at(q.e, q.s), h = S.w[q.e] / 2 + off, X = o.x - o.dz * h * sd, Z = o.z + o.dx * h * sd; if (Math.hypot(X - x, Z - z) < near || S.resolve({ x: X, z: Z }, .3)) return; for (const p of this.p) if (Math.abs(p.x - X) + Math.abs(p.z - Z) < 1) return;
    const id = this.who(X, Z), C = CAST[id], sp = (C.speed || 1.32) * (.84 + this.rnd() * .32), yaw = Math.atan2(o.dx * dir, -o.dz * dir), p = this.make({ ambient: true, id, x: X, z: Z, yaw, mode: 'walk', e: q.e, s: q.s, sd, dir, off, sp, v: sp, go: 1, room: w }); if (!p) return; // friends
    const n = C.tags?.includes('solo') || w < 1.4 ? 0 : (g => g < .56 ? 0 : g < .88 ? 1 : g < .96 ? 2 : 3)(this.rnd()); for (let i = 0; i < n; i++) { const f = this.who(X, Z, C.tags?.[0]), F = CAST[f]; if (F.tags?.includes('solo')) continue; const m = this.make({ ambient: true, id: f, x: X - Math.sin(yaw) * .8 * (i >> 1), z: Z + Math.cos(yaw) * .8 * (i >> 1), yaw, mode: 'walk', lead: p, slot: [(i & 1 ? -1 : 1) * (.66 + this.rnd() * .16), i > 1 ? 1.1 + this.rnd() * .25 : (this.rnd() - .5) * .45], sp, v: sp, go: 1 }); if (m) { p.team ||= [p]; p.team.push(m); m.team = p.team; if (i === 0) { p.off = Math.max(.75, Math.min(p.off, w - .9)); p.sp = m.sp = Math.min(p.sp, 1.28); m.ph = (p.ph + .5 * this.rnd()) % 1; } } }
  }
  lane(w, way = 0) { if (w < 1.2) return w * .7; let r = this.rnd(); if (way && w > 1.7) r = way > 0 ? r * .55 : .45 + r * .55; return clamp(.6 + r * (w - .75), .6, 4.6); } /* those who go one way mostly keep to the kerb and the others to the walls, so that streams pass each other */
  /** Which street a walker takes at the end of this one: straight on over the side road, or round the corner. */
  turn(p) { const S = this.s, node = p.dir > 0 ? S.b[p.e] : S.a[p.e], L = S.len[p.e], o = S.at(p.e, p.dir > 0 ? L - .1 : .1), fx = o.dx * p.dir, fz = o.dz * p.dir, side = p.sd * p.dir; let best = null, bs = -9; for (const e of S.adj[node]) { if (e === p.e || S.rank[e] > 6 || S.len[e] < 6) continue; const d = S.a[e] === node ? 1 : -1, q = S.at(e, d > 0 ? .1 : S.len[e] - .1), c = q.dx * d * fx + q.dz * d * fz, s = (fx * q.dz * d - fz * q.dx * d) * side; if (c < -.5) continue; const sc = (c > .75 ? 1.1 : s > 0 ? .85 : .1) + this.rnd() * .55; if (sc > bs) { bs = sc; best = [e, d]; } } if (!best) { p.dir = -p.dir; p.s = clamp(p.s, .5, L - .5); return; } p.e = best[0]; p.dir = best[1]; p.sd = side * p.dir; p.s = p.dir > 0 ? .1 : S.len[p.e] - .1; const m = Math.min(S.len[p.e] / 2, 12), w = this.room(p.e, p.dir > 0 ? m : S.len[p.e] - m, p.sd); if (!w) { p.sd = -p.sd; } p.off = w ? this.lane(w, p.dir * p.sd) : 1.1; p.room = w; p.hop = 1; }
  /** A house that stands on the pavement: the first who bumps into it notes the place, and from then on people cross the road before they get there, or turn back if the other side is no better. */
  blocked(e, s, sd, dir) { const L = this.blocks.get(e * 2 + (sd > 0 ? 1 : 0)); if (L) for (const b of L) { const a = (b - s) * dir; if (a > -1.2 && a < 3) return true; } return false; }
  aside(p) { const w = this.blocked(p.e, p.s, -p.sd, p.dir) ? 0 : this.room(p.e, p.s, -p.sd); p.jam = 0; if (w) { p.sd = -p.sd; p.off = this.lane(w, p.dir * p.sd); p.room = w; p.hop = 1; p.no = 9; } else { p.dir = -p.dir; p.s += p.dir * 3; } }
  /** Is anything about to drive over this spot? */
  danger(x, z, r = 15) { if (this.riders?.length && approaching(this.riders, x, z, true)) return true; for (const v of this.cars || []) { const dx = x - v.x, dz = z - v.z; if (v.v > .5 && dx * dx + dz * dz < r * r && dx * Math.sin(v.yaw) - dz * Math.cos(v.yaw) > -2) return true; } const B = this.B0; if (B && this.bv > 1) { const dx = x - B.x, dz = z - B.z, f = dx * this.bf[0] + dz * this.bf[1]; if (f > -1 && f < 4 + this.bv * 1.6 && Math.abs(dx * -this.bf[1] + dz * this.bf[0]) < 3) return true; } return false; }
  /** Moves one person on. Speed is what the feet do, so nobody slides. */
  walk(p, dt, d) { if (p.ctl) return p.ctl(p, dt); // led by src/play
    const S = this.s; let tx = p.x, tz = p.z, want = p.sp, face = null;
    if (p.mode === 'cross') { const c = p.at; if (!p.over) { tx = p.a[0]; tz = p.a[1]; const g = Math.hypot(tx - p.x, tz - p.z); if (g < .5) { want = 0; face = p.a[2]; p.hold += dt; const ph = (this.clock + c.g * 17) % 34, free = c.zebra ? p.hold > .7 + hash(p.n, 3) * .8 && this.clock > c.shut && !this.danger(c.x, c.z, 9) : ph > 16.4 && ph < 33 - c.w / 1.35; if (free) { p.over = 1; if (c.zebra && c.open === undefined) c.open = this.clock; if (c.zebra && this.clock - (c.open ?? this.clock) > 6) { c.shut = this.clock + 11; c.open = undefined; } } else if (p.hold > 26) { p.mode = 'walk'; p.at = null; p.no = 12; } } else want = Math.min(want, .25 + g * 1.1); } else { tx = p.b[0]; tz = p.b[1]; want = Math.max(want, 1.4); if (Math.hypot(tx - p.x, tz - p.z) < .5) { p.mode = 'walk'; p.at = null; p.over = 0; p.sd = -p.sd; p.off = p.b[2]; p.no = 14; const o = S.at(p.e, p.s); p.s = S.along(p.e, p.x, p.z); } } }
    else if (p.mode === 'stand' || p.mode === 'sit') { want = 0; face = p.home[2]; tx = p.home[0]; tz = p.home[1]; const g = Math.hypot(tx - p.x, tz - p.z); if (p.mode === 'stand' && g > .35 && !p.dg) { want = Math.min(.9, .3 + g); face = null; } if (p.until && this.clock > p.until) { p.mode = 'walk'; p.until = 0; p.no = 20; } }
    else if (p.lead && !p.lead.gone) { const l = p.lead, wait = l.mode === 'cross' && !l.over, ly = wait ? l.a[2] : l.yaw, c = Math.cos(ly), s = Math.sin(ly); let [a, b] = p.slot; p.fold = damp(p.fold || 0, !wait && (l.room < 2.5 || l.meet > this.t || p.meet > this.t) ? 1 : 0, 1.6, dt); a *= 1 - .7 * p.fold; b += p.fold * (.85 * l.team?.indexOf(p) || .85); /* where it is narrow, or somebody comes the other way, friends fall in behind one another */ if (wait) b = Math.max(.05, b); tx = l.x + c * a - s * b; tz = l.z + s * a + c * b; const q = { x: tx, z: tz }; if ((wait || l.mode !== 'cross') && (S.surface(tx, tz) === 0 || S.resolve(q, .3))) { tx = l.x + s * -.9 - c * a * .2; tz = l.z + c * .9 - s * a * .2; } if (wait) { const g = Math.hypot(tx - p.x, tz - p.z); want = g > .3 && !(g < .7 && p.v < .1) ? Math.min(1.35, .35 + g) : 0; if (!want) face = ly + (p.slot[0] > 0 ? -.35 : .35); } else { const f = (tx - p.x) * s - (tz - p.z) * c, g = Math.hypot(tx - p.x, tz - p.z); want = l.v > .15 ? clamp(l.v + f * .9, 0, l.v + .8) : g > .5 ? Math.min(1, g) : 0; if (g > .9 && f > 0) want = Math.max(want, .7); if (!want) face = l.stare ?? l.yaw + (p.slot[0] > 0 ? -.9 : .9); tx += s * 1.6; tz -= c * 1.6; } }
    else { // follow the pavement: a carrot a step and a half ahead
      if (p.lead) { p.lead = null; const q = S.nearest(p.x, p.z, 30, 6); if (!q) { p.gone = 1; return; } p.e = q.e; p.s = q.s; p.sd = (p.x - q.x) * -q.dz + (p.z - q.z) * q.dx > 0 ? 1 : -1; p.dir = Math.sin(p.yaw) * q.dx - Math.cos(p.yaw) * q.dz > 0 ? 1 : -1; p.off = clamp(q.d - S.w[q.e] / 2, .6, 4); }
      if (!p.hop && this.blocks.size && this.blocked(p.e, p.s, p.sd, p.dir)) this.aside(p);
      for (let i = 0; i < 4; i++) { const o = S.at(p.e, p.s), h = S.w[p.e] / 2 + p.off; tx = o.x - o.dz * h * p.sd; tz = o.z + o.dx * h * p.sd; const g = Math.hypot(tx - p.x, tz - p.z), al = ((tx - p.x) * o.dx + (tz - p.z) * o.dz) * p.dir; if (g > 1.5 && (p.hop || al > .9)) break; p.s += p.dir * (g > 1.5 ? 1.1 - Math.max(al, -2) : 1.7 - g); /* always some way ahead along the street: a point straight to the side can lie behind a wall */ if (p.s < 0 || p.s > S.len[p.e]) { this.turn(p); break; } }
      if (p.hop) { const g = Math.hypot(tx - p.x, tz - p.z), m = Math.min(1, 2.2 / (g || 1)); if (g < 1.7) p.hop = 0; else if (S.surface(p.x + (tx - p.x) * m, p.z + (tz - p.z) * m) === 0 && S.surface(p.x, p.z) > 0) { if ((p.hold = (p.hold || 0) + dt) < 9 && this.danger(p.x + (tx - p.x) / g * 3, p.z + (tz - p.z) / g * 3, 13)) { want = 0; face = Math.atan2(tx - p.x, p.z - tz); } } else p.hold = 0; }
      p.no = Math.max(0, (p.no || 0) - dt); if (!p.no && !p.hop && want) { p.no = .8; const cr = this.crossing(p), W = cr && (cr.wait || 0) + (p.team?.length || 1) <= 5 && this.kerbside(cr, p); if (W) { p.mode = 'cross'; p.at = cr; p.over = 0; p.hold = 0; p.a = W.a; p.b = W.b; p.no = 9; } else if (cr) { p.no = 9; } else if (this.rnd() < .012 && d < 60 && !p.C.tags?.includes('run')) { const o = S.at(p.e, p.s), y = Math.atan2(-o.dz * p.sd, -o.dx * p.sd), q = { x: p.x + Math.sin(y) * 1.1, z: p.z - Math.cos(y) * 1.1 }; if (S.resolve(q, .55)) { p.mode = 'stand'; p.home = [q.x, q.z, y]; p.until = this.clock + 5 + this.rnd() * 9; p.stare = y; } } }
    }
    if (Math.abs(p.dg) > .3 && !p.over) want = Math.min(want, .5); if (p.mode !== 'stand') p.stare = undefined;
    // keep clear of one another
    let push = 0; if (want > .2) { const fx = Math.sin(p.yaw), fz = -Math.cos(p.yaw), k = Math.floor(p.x / 2) * 7919 + Math.floor(p.z / 2); for (const j of [k, k + 7919, k - 7919, k + 1, k - 1]) { const L = this.cells.get(j); if (L) for (const o of L) { if (o === p || (o.team && o.team === p.team)) continue; const dx = o.x - p.x, dz = o.z - p.z, f = dx * fx + dz * fz, s = dx * -fz + dz * fx; if (f > 0 && f < 3.4 && Math.abs(s) < 1 && o.v > .2 && fx * (o.fx ?? Math.sin(o.yaw)) + fz * (o.fz ?? -Math.cos(o.yaw)) < -.5) p.meet = this.t + .7; if (f > -.2 && f < 2 && Math.abs(s) < .62) { const w = (1 - f / 2) * (1 - Math.abs(s) / .62); push += (Math.abs(s) < .05 ? (p.n & 1 ? 1 : -1) : -Math.sign(s)) * w * 1.3; if (f < .8 && f > 0 && o.v < p.v && !(p.thin > this.t) && fx * (o.fx ?? Math.sin(o.yaw)) + fz * (o.fz ?? -Math.cos(o.yaw)) > -.2) want = Math.min(want, Math.max(.35, o.v)); } } } if (d < 3.6 && this.bv < 1.2 && this.B0) { const dx = this.B0.x - p.x, dz = this.B0.z - p.z, f = dx * fx + dz * fz, s = dx * -fz + dz * fx; if (f > -.4 && f < 3.2 && Math.abs(s) < 1.15) push += (Math.abs(s) < .12 ? (p.n & 1 ? 1 : -1) : -Math.sign(s)) * (1 - f / 3.6) * 2.4; /* round a bike that stands in the way */ } } p.av = damp(p.av, clamp(push, -.9, .9), 6, dt);
    const gx = tx - p.x, gz = tz - p.z, g = Math.hypot(gx, gz); const y = face ?? (g > .05 ? Math.atan2(gx, -gz) : p.yaw); const turn = clamp(angleTo(p.yaw, y), -1, 1); if (Math.abs(turn) > .9 && want > 0 && p.v < .3) want = Math.min(want, .3); p.yaw += clamp(turn * (want ? 3.6 : 3), -2.1, 2.1) * dt; p.v = damp(p.v, want, want > p.v ? 2.6 : 5, dt); if (p.v < .02) p.v = 0;
    const along = want && Math.abs(turn) < 1.2 ? y : p.yaw, m = p.v * dt, fx = Math.sin(p.yaw) * .4 + Math.sin(along) * .6, fz = -Math.cos(p.yaw) * .4 - Math.cos(along) * .6; const q = { x: p.x + fx * m - fz * p.av * dt * Math.min(1, p.v), z: p.z + fz * m + fx * p.av * dt * Math.min(1, p.v) }; if (p.mode !== 'sit' && (p.v || p.dg)) { if (S.resolve(q, .27) && p.mode === 'walk' && !p.lead) { p.off = Math.max(.5, p.off - dt * .6); } if (d < 50) S.bumpPosts(q, .22); if (p.mode === 'walk' && !p.hop && p.av && d < 60 && S.surface(q.x, q.z) === 0 && S.surface(p.x, p.z) > 0) { q.x = p.x + fx * m; q.z = p.z + fz * m; } } if (d < 40 && p.mode !== 'sit' && p.mode !== 'stand') { const k = Math.floor(q.x / 2) * 7919 + Math.floor(q.z / 2); for (const j of [k, k + 7919, k - 7919, k + 1, k - 1]) for (const o of this.cells.get(j) || []) { if (o === p) continue; const dx = q.x - o.x, dz = q.z - o.z, g = Math.hypot(dx, dz), R = p.thin > this.t ? .3 : o.team && o.team === p.team ? .5 : Math.sin(p.yaw) * (o.fx ?? Math.sin(o.yaw)) - Math.cos(p.yaw) * (o.fz ?? -Math.cos(o.yaw)) < -.3 ? .44 : .58; /* people who meet turn a shoulder and pass close */ if (g < R) { const m = Math.min(R - g, dt * .6), a = g < .02 ? p.n : Math.atan2(dx, dz); q.x += Math.sin(a) * m; q.z += Math.cos(a) * m; } } } if (d < .85 && d > .01 && this.B0 && !this.left && this.bv < 1.2 && p.mode !== 'sit') { const k = (.85 - d) / d * Math.min(1, dt * 5); q.x += (q.x - this.B0.x) * k; q.z += (q.z - this.B0.z) * k; } const real = Math.hypot(q.x - p.x, q.z - p.z) / (dt || 1); if (Math.abs(turn) > .7) { /* turning round is not being stuck */ } else if ((p.v > .3 && real < p.v * .55) || (want > .32 && p.v < .4 && real < .22)) { p.v = Math.max(real, p.v - 6 * dt); p.jam = (p.jam || 0) + dt; if (p.jam > 1.1) { p.jam = 0; const t = { x: q.x + fx * .3, z: q.z + fz * .3 }, a = t.x, b = t.z; if (p.mode === 'walk' && !p.lead && !p.hop && S.resolve(t, .3) && (t.x - a) * fx + (t.z - b) * fz < -.12) { const k = p.e * 2 + (p.sd > 0 ? 1 : 0), L = this.blocks.get(k); if (L) L.push(p.s); else this.blocks.set(k, [p.s]); this.aside(p); } else if (!(p.thin > this.t - 6)) p.thin = this.t + 2.5; /* in a knot of people: squeeze through first */ else if (p.lead) p.lead = { gone: 1 }; else if (p.mode === 'walk') { p.dir = -p.dir; p.hop = 0; p.off = clamp(p.off + (this.rnd() - .5) * 1.4, .6, 4); } else if (p.mode === 'cross' && !p.over) { p.mode = 'walk'; p.at.wait = 0; p.at = null; p.no = 9; } } } /* walked into something: slow down, then try another way */ else if (p.jam) p.jam = Math.max(0, p.jam - dt); p.x = q.x; p.z = q.z;
  }
  /** Where to wait at crossing c: a step back from the kerb, clear of those already there and of the bike. Null when there is no room. */
  kerbside(c, p) {
    const S = this.s, side = Math.sign((p.x - c.x) * -c.s + (p.z - c.z) * c.c) || 1, own = (p.x - c.x) * c.c + (p.z - c.z) * c.s, B = this.B0, at = (al, k) => [c.x + c.c * al - c.s * k * side, c.z + c.s * al + c.c * k * side]; let best = null, bs = .68;
    for (const row of [0, 1]) for (const l of [-1.35, -.45, .45, 1.35]) { const al = l + (hash(p.n, 21) - .5) * .3, k = c.w / 2 + .75 + row * .85 + hash(p.n, 22) * .25, [x, z] = at(al, k), far = at(al, k + .9); if (S.surface(x, z) === 0 || S.surface(...far) === 0 || S.resolve({ x, z }, .3)) continue; let d = 2; for (const o of this.p) if (o !== p && (!o.team || o.team !== p.team)) { const t = o.mode === 'cross' && !o.over ? o.a : null; d = Math.min(d, Math.hypot(o.x - x, o.z - z), t ? Math.hypot(t[0] - x, t[1] - z) : 9); } if (B && Math.hypot(B.x - x, B.z - z) < 2) d -= 2; const q = d - row * .3 - Math.abs(al - own) * .1; if (q > bs) { const e = at(al, -(c.w / 2 + .9)); if (!(S.surface(...e) > 0) || S.resolve({ x: e[0], z: e[1] }, .25)) continue; bs = q; best = { a: [x, z, Math.atan2(e[0] - x, z - e[1])], b: [...e, .9] }; } } return best;
  }
  crossing(p) { for (const c of this.cross.near(p.x, p.z, 5)) { const dx = c.x - p.x, dz = c.z - p.z, al = dx * c.c + dz * c.s; if (Math.abs(al) > 2.2 || Math.hypot(dx, dz) > c.w / 2 + 5 || p.last === c.i) continue; p.last = c.i; if (Math.abs(this.s.w[p.e] - c.w) > 3.5) continue; if (hash(p.n, c.i) < (c.zebra ? .5 : .42)) return c; } return null; }
  /** The bell: everyone close by looks round, and whoever is in the way steps aside. */
  bell(x, z) { for (const p of this.p) { const d = Math.hypot(p.x - x, p.z - z); if (d < 22) { p.heed = this.t + .12 + d * .02 + hash(p.n, 5) * .25; p.stop = p.heed + 1.4 + hash(p.n, 6) * 1.4; } } }
  outOfSight(B, near, radius) {
    setView(this.cam);
    const lift = under(this.cam), bounds = new Sphere(undefined, radius);
    const keep = [B, this.cam.position, ...this.riders];
    if (this.left) keep.push(this.left);
    return p => {
      if (inView(p, lift, bounds)) return false;
      for (const r of keep) if (Math.hypot(p.x - r.x, p.z - r.z) < near) return false;
      return true;
    };
  }
  /** Sends idle passers-by away until only `want` are left: a few at a time and only where nobody looks; with atOnce everybody too many, for the clock has jumped and the light changes with it. */
  trimCrowd(B, want, atOnce = false) {
    const away = atOnce ? () => true : this.outOfSight(B, 22, 3);
    const idle = p => (p.ambient || p.how === 'sight') && !p.gone && !p.ctl && !p.g && !p.fallen &&
      !p.road && !p.hop && !p.over && p.mode !== 'cross' && !this.inScene?.(p) && away(p);
    let left = Math.min(atOnce ? Infinity : 6, this.p.length - want);
    for (let i = this.p.length - 1; i >= 0 && left; i--) {
      const p = this.p[i];
      if (p.team) {
        if (p.team[0] !== p || p.team.length > left || !p.team.every(idle)) continue;
        for (const q of p.team) q.gone = 1;
        left -= p.team.length;
      } else if (idle(p)) {
        p.gone = 1;
        left--;
      }
    }
    this.trimIn = left ? .5 : .1;
  }
  update(dt, B, t, on, cars) {
    const C = this.crowd; if (!C) return; this.t += dt; this.clock = t; this.cars = cars; this.B0 = this.left || B; const L = this.p, S = this.s; if (!on || this.hush) { C.visible = false; for (const w of this.walkers) w.a.items.length = 0; this.touch = null; return; }
    const want = Math.round(Math.min(MAX, 128 * this.crowdAt(B.x, B.z) * Math.min(1, this.density) * city.walkers * (U.uWet.value > .25 ? .8 : 1))), cold = L.length < Math.min(24, want * .3) && !(this.soft > this.t);
    if (this.leaps !== city.leaps) { this.leaps = city.leaps; if (L.length > want) this.trimCrowd(B, want, true); }
    if (L.length > want + 6) this.trimIn ??= 1; // the pavements empty late in the evening
    if (this.trimIn != null) {
      if (L.length <= want) this.trimIn = null;
      else if (this.cam?.isPerspectiveCamera && (this.trimIn -= dt) <= 0) this.trimCrowd(B, want);
    }
    this.worksites?.staff(B, want);
    this.garriga?.update(B, want);
    this.queue?.update(B, want);
    this.tourists?.update(B, want, cold);
    const street = want - (this.tourists?.reserve || 0);
    this.taken = new Set(); for (const p of L) if (p.spot) this.taken.add(p.spot); for (let i = 0; i < (cold ? 900 : 4) && L.length < street; i++) this.spawn(B.x, B.z, cold ? 5 : 58);
    const cells = this.cells = new Map(); for (const p of L) { const k = Math.floor(p.x / 2) * 7919 + Math.floor(p.z / 2); let a = cells.get(k); if (!a) cells.set(k, a = []); a.push(p); }
    for (const p of L) if (p.at) p.at.wait = 0; for (const p of L) if (p.mode === 'cross' && !p.over) p.at.wait += 1 + (p.team ? p.team.filter(q => q !== p && !q.gone && q.lead === p).length : 0);
    if (this.riders) for (const r of this.riders) {
      const key = Math.floor(r.x / 2) * 7919 + Math.floor(r.z / 2), row = cells.get(key);
      if (row) row.push(r);
      else cells.set(key, [r]);
    }
    this.touch = null; this.walkingOver = []; const bf = this.bf, bv = this.bv || 0, cam = C.eye || (C.eye = { x: B.x, y: 1.6, z: B.z, ok: 0 }); this.ring++;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i], rx = p.x - B.x, rz = p.z - B.z, d = Math.hypot(rx, rz); if (d > GONE || p.gone) { p.gone = 1; L.splice(i, 1); this.free.push(p.row); continue; }
      let f = bf ? rx * bf[0] + rz * bf[1] : 0, side = bf ? rx * -bf[1] + rz * bf[0] : 0, heard = this.t > p.heed && this.t < p.stop, soon = bf && (bv > .4 || heard) && f > -.3 && f < (heard ? 7 + bv * 1.7 : 2.5 + bv * 1.3) && Math.abs(side) < (heard ? 1.7 : 1.3) && p.mode !== 'sit';
      let forward = bf;
      if (!soon && this.riders?.length && p.mode !== 'sit') {
        const q = approaching(this.riders, p.x, p.z);
        if (q) {
          forward = [q.fx, q.fz];
          side = (p.z - q.z) * q.fx - (p.x - q.x) * q.fz;
          soon = true;
        }
      }
      if (soon) p.avoid = forward;
      else if (p.dg) forward = p.avoid;
      if (soon && !p.way) { p.way = side < 0 ? -1 : 1; if (Math.abs(side) < .6 && S.surface(p.x, p.z) > 0) { const w = k => S.surface(p.x - forward[1] * k * 1.5, p.z + forward[0] * k * 1.5) > 0 && !S.resolve({ x: p.x - forward[1] * k * 1.1, z: p.z + forward[0] * k * 1.1 }, .25); if (!w(p.way) && w(-p.way)) p.way = -p.way; } } /* not into the road or a wall, if the other side is free */ else if (!soon && !p.dg) p.way = 0;
      p.dg = damp(p.dg, soon ? p.way : 0, soon ? 7 : 3.5, dt); if (Math.abs(p.dg) < .04 && !soon) p.dg = 0;
      // those far off move every third frame
      p.debt = (p.debt || 0) + dt; p.each = d < 30; if (d < 30 || (p.tick + this.ring) % 3 === 0) { this.walk(p, Math.min(.1, p.debt), d); p.step = p.debt; p.debt = 0; } if (p.gone) continue; if (p.dg && forward) { const q = { x: p.x - forward[1] * p.dg * 2.3 * dt, z: p.z + forward[0] * p.dg * 2.3 * dt }; S.resolve(q, .3); p.x = q.x; p.z = q.z; } if (d < .62) this.touch = p;
      if (d >= 45 || p.mode === 'sit') p.road = false; else if ((p.tick + this.ring) % 4 === 0) p.road = S.surface(p.x, p.z) === 0; const road = p.road; p.y = p.deck ?? S.deck?.(p.x, p.z) ?? (d < 45 ? damp(p.y, road ? .004 : KERB, 14, dt) : KERB); /* deck: the floor of a bus */ if ((p.mode === 'cross' ? p.over : p.lead?.mode === 'cross' && p.lead.over) && S.surface(p.x, p.z) === 0) this.walkingOver.push(p);
    }
  }
  reveal(camera) {
    const C = this.crowd, skipped = this.offscreen;
    if (!C.visible || C.turn !== this.offscreenTurn || this.lent) return;
    setView(camera);
    const n = skipped.size;
    for (const [p, part] of skipped) if (inView(p, 0)) {
      show(C, p, part);
      skipped.delete(p);
    }
    if (skipped.size !== n) C.end();
  }
  draw(dt, B, t, rise = 0, detail = 1) {
    const C = this.crowd; if (!C) return; const L = this.p, eye = C.eye, cam = this.cam, e = cam?.matrixWorld.elements; if (e) { eye.x = e[12]; eye.y = e[13]; eye.z = e[14]; } for (const w of this.walkers) w.a.items.length = 0; const bf = this.bf || [0, -1], bv = this.bv || 0; C.begin(); const fx = e ? -e[8] : 0, fz = e ? -e[10] : -1, fl = Math.hypot(fx, fz) || Number.EPSILON, half = cam ? Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) : 1.6, ca = Math.cos(half), sa = Math.sin(half), flat = fl > .55 && eye.y < 30;
    for (const p of L) { p.d = Math.hypot(p.x - eye.x, p.z - eye.z); } L.sort((a, b) => a.d - b.d); let near = 0; const plain = LIGHT.lQ.value.z < .5; // low quality: fewer people in full detail
    if (this.offscreen.size) this.offscreen.clear();
    const steep = !flat && !this.lent && cam?.isPerspectiveCamera, lift = steep ? under(cam) : 0;
    if (steep) setView(cam);
    const fine = (plain ? 8 : 9) * detail, mid = 30 * detail;
    const fineIn = reachFrom(fine, rise), fineOut = reachFrom(fine + .9, rise);
    const midIn = reachFrom(mid, rise), midOut = reachFrom(mid + 2, rise);
    for (const p of L) {
      const d = p.d, rx = p.x - eye.x, rz = p.z - eye.z, f = (rx * fx + rz * fz) / fl, s = Math.abs(rx * -fz + rz * fx) / fl, seen = !flat || (f > -1.2 && s * ca - f * sa < 1.2);
      const visible = steep ? inView(p, lift) : seen;
      const b = visible ? C.wardrobe.wear(p, p.body) : steep ? C.wardrobe.ready.get(p.outfit)?.body ?? p.body : p.body, q = p.s0; const size = p.scale * p.wide; let v = p.v, way = 1, m = v * dt; if (p.each && p.ox !== undefined && dt > 0) { const mx = p.x - p.ox, mz = p.z - p.oz, g = Math.hypot(mx, mz); if (g < 7 * dt) { let a = g > .08 * dt ? angleTo(p.yaw, Math.atan2(mx, -mz)) : 0; if (Math.abs(a) > 1.9) { a -= Math.sign(a) * Math.PI; way = -1; } p.gv = damp(p.gv ?? v, g / dt, 16, dt); p.skew = damp(p.skew || 0, a, 16, dt); v = p.gv < .03 ? 0 : p.gv; m = g; } } else { p.gv = v; p.skew = 0; } p.ox = p.x; p.oz = p.z;
      const go = p.go = damp(p.go, v > .12 ? 1 : 0, v > .12 ? 11 : 6, dt); if (v > .02) p.ph = (p.ph + way * m / size / stride(v / p.scale, b.H, q.gait) + 1) % 1; p.t += dt; if (d < 60) this.kind[p.C.as].a.items.push(p);
      if (!seen && d > 14) continue; const casts = d < 42; // heads: the bell, the bike going past, a friend, the phone
      if (d < 34) { let to = null, nod = 0, bias = 0; const bx = B.x - p.x, bz = B.z - p.z, bd = Math.hypot(bx, bz); const heard = this.t > p.heed && this.t < p.stop, gk = this.t / 3.4 + p.seed, gi = Math.floor(gk), glance = !heard && bd < 15 && gk - gi < .5 && hash(p.n, 8 + gi) < (bd < 6 ? .55 : .24); let part = 1, up = 1, gest = 0; /* a rider who comes near is worth a glance: often only the eyes go, and the head a little */ if (heard || glance) { to = Math.atan2(bx, -bz); if (glance && hash(p.n, gi + 50) < .5) part = .3; } else if ((p.R === 'phone' || p.L === 'phone') && (p.sit || hash(p.n, 60 + Math.floor(this.t / 8 + p.seed)) < .75)) { nod = .42; bias = p.R === 'phone' ? -.1 : .1; } /* now and then the phone comes down and they watch where they go */ else if (p.team && hash(p.n, Math.floor(this.t / 3.1)) < .55) { const o = p.team[p.team[0] === p ? 1 : 0]; if (o && !o.gone) to = Math.atan2(o.x - p.x, p.z - o.z); } else if (p.how === 'bus') bias = SIDE * (.5 + .5 * Math.sin(this.t * .21 + p.seed * 2)); if (p.mode === 'cross' && !p.over) bias = SIDE * .3 + Math.sin(this.t * 1.2 + p.seed) * .75; /* first and longest to where the near lane comes from */ if (nod === 0 && !glance && !heard) up = p.sit ? 1 : 0; const T = p.team, turn = Math.floor(this.t / 4.1); if (T) gest = T[Math.floor(hash(T[0].n, turn) * T.length)] === p && hash(p.n, turn + 9) < .75 ? .95 : 0; let a = to === null ? bias : angleTo(p.yaw, to) * -1; if (Math.abs(a) > 2.2 && !(this.t > p.heed && this.t < p.stop)) a = 0; p.look = damp(p.look, clamp(a, -1.3, 1.3) * part, 5, dt); p.eye = damp(p.eye || 0, to === null ? (hash(p.n, Math.floor(this.t * .9 + p.seed)) - .5) * .4 * (nod ? .3 : 1) : clamp(a - p.look, -.5, .5), 18, dt); p.eyeUp = damp(p.eyeUp || 0, nod ? -.3 : 0, 9, dt); p.up = damp(p.up ?? 1, up, 3.2, dt); p.gest = damp(p.gest || 0, gest, 3, dt); p.nod = damp(p.nod, p.gaze ?? (to === null ? nod : 0), 5, dt); /* gaze: they look up at something, below nought */ p.twist = damp(p.twist, clamp(a, -1.3, 1.3) * .22 * (to === null ? 0 : part), 4, dt); const c = p.R === 'coffee' || p.L === 'coffee' ? Math.sin(this.t * .45 + p.seed * 3) : 0; p.sip = damp(p.sip, c > .82 ? 1 : 0, 4, dt); }
      const close = d < (p.lod === 0 ? fineOut : fineIn) && near < (plain ? 9 : 10) + (p.lod === 0 ? 2 : 0);
      const lod = close ? 0 : d < (p.lod === 1 ? midOut : midIn) ? 1 : 2; p.lod = lod; /* whoever is drawn finely stays so a little longer, or people at the limit would flicker */ if (!lod) near++; const every = lod === 0 ? 1 : d < 16 ? 1 : d < 34 ? 2 : 4; if (p.fresh || (p.tick + this.ring) % every === 0) { q.ph = p.ph; q.v = v; q.go = go; q.t = p.t; q.look = p.look; q.nod = p.nod; q.eye = p.eye || 0; q.eyeUp = p.eyeUp || 0; q.up = p.up ?? 1; q.gest = p.gest || 0; q.twist = p.twist; q.sip = p.sip; q.run = p.v > 2.1 ? 1 : 0; q.skew = p.skew || 0; q.sit = p.sit || 0; q.lean = (p.C.lean || 0) + (p.R === 'push' ? .05 : 0); solve(b, q, C.bonesOf(p.row)); p.fresh = 0; }
      C.place(p.row, p.x, p.y - (p.sit ? KERB * 0 : 0), p.z, p.yaw, p.scale, p.wide, b.layer);
      if (visible) show(C, p, b.lods[lod]);
      else if (steep) this.offscreen.set(p, b.lods[lod]);
      if (seen && d < (plain ? 18 : 34)) C.stand(p.row, b, Math.min(1, ((plain ? 18 : 34) - d) / 10), p.sit, p.has.includes('pushchair')); if (casts) { C.add(C.dark, b.lods[b.portrait && d < 5 ? 0 : lod ? 2 : 1], p.row); if (d < 24) for (const h of p.has) C.add(C.dark, C.items[h], p.row); }
    } C.end();
    if (this.offscreen.size) { this.offscreenTurn = C.turn; C.visible = C.material.visible; }
  }
}
