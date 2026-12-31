// The street answers: who looks round, steps back, shakes a fist, films or shouts when you ride by. Joins voices, horns and thieves to the game, and tells the points (bus.js) what happened.
import { Garriga } from '../people/garriga.js';
import { Tourists } from '../people/tourists.js';
import { Worksites } from '../worksites/index.js';
import { clamp, hash } from '../data.js'; import { Grid, lightState } from '../streets.js';
import { on, emit } from './bus.js'; import { Voices, voiceOf } from './voices.js'; import { Honk } from './honk.js'; import { Thieves } from './thieves.js'; import { Bodies } from './body.js'; import { cookStreet } from './noise.js';
const ARM = 1.15, FAST = 4.4; // an arm's length; faster than this somebody you hit goes down

export class Street {
  /** o: { scene, sp (the packed streets), streets, traffic, life, sound, bike, camera, ui, props } */
  constructor(o) {
    Object.assign(this, o); this.people = o.traffic.people; this.t = 0; this.k = 1; this.heat = 0; this.zone = false; this.next = 0; this.mark = new WeakMap(); this.ms = 0; this.coo = { n: 0 };
    this.voices = new Voices({ sound: o.sound, streets: o.streets, camera: o.camera, root: o.ui.root }); this.bodies = new Bodies(this.people, o.streets);
    this.people.garriga = new Garriga(this.people, this.voices);
    this.people.tourists = new Tourists(this.people, this.bodies);
    this.people.worksites = this.worksites = new Worksites(this);
    this.honk = new Honk({ scene: o.scene, traffic: o.traffic, voices: this.voices, sound: o.sound }); this.thieves = new Thieves({ scene: o.scene, people: this.people, streets: o.streets, props: o.props, bodies: this.bodies, voices: this.voices, ui: o.ui });
    this.people.inScene = p => {
      if (p.given || p.robbed || p === this.thieves.play?.snatch.target) return true;
      const job = this.thieves.job;
      return job && (job.who === p || job.t === p || job.cop === p || job.crew?.has(p));
    };
    this.flush = o.sp.head.sections.flush ? o.sp.get('flush') : null; this.lanes = new Grid(24); if (o.sp.head.sections['bike.at']) { const L = o.sp.lines('bike'), I = o.sp.get('bikeinfo'); for (let i = 0; i < L.n; i++) { const p = L.of(i), w = I[i * 5 + 3] / 20 + .35; for (let k = 0; k + 3 < p.length; k += 2) this.lanes.add([p[k], p[k + 1], p[k + 2], p[k + 3], w], p[k], p[k + 1], p[k + 2], p[k + 3]); } }
    // a jump to another part of town empties the street: whoever was in the middle of something is gone
    const T = o.traffic, P = this.people, clear = P.clear.bind(P), empty = T.clear.bind(T); P.clear = () => { for (const p of P.p) p.gone = 1; clear(); this.voices.hush(); this.bodies.clear(); this.thieves.drop(); }; T.clear = () => { for (const v of T.v) v.gone = 1; empty(); };
    on('finger', () => this.insulted()); on('trick', () => this.applaud('trick')); on('fall', () => this.applaud('fall')); on('redlight', () => this.jaywalker()); on('pigeons', e => { if (e.kind === 'pigeon' && e.n > 5) this.speak('pigeons', this.near(16), .7); });
    on('thiefdown', () => { const L = this.near(16).filter(p => !p.ctl); L.slice(0, 9).forEach((p, i) => { this.bodies.face(p, 3.6); this.bodies.look(p, 4); this.bodies.gest(p, 'clap', 2.4 + hash(p.n, 3)); }); if (L.length > 1) this.sound.ears?.once('claps', L[0].x, L[0].z, { gain: .5, ref: 6, far: 60, see: false }); });
    on('theft', e => { for (const p of this.people.p) if (!p.ctl && Math.hypot(p.x - e.x, p.z - e.z) < 11 && hash(p.n, 44) < .5) this.bodies.gest(p, 'point', 1.6); });
  }
  async load() { const rest = () => new Promise(r => setTimeout(r)); await Promise.all([this.voices.load(), Promise.resolve(this.sound.cooked).then(() => cookStreet(this.sound.bank, rest))]); return this; }
  dice() { return hash(this.k++, 8123); }
  of(p) { let m = this.mark.get(p); if (!m) this.mark.set(p, m = { again: 0, side: 0, f: 0, by: -99 }); return m; }
  /** Those about you, in the order in which you would notice them: before you first, then near. */
  near(r, wide = true) { const B = this.B, L = []; for (const p of this.people.p) { if (p.gone || p.fallen) continue; const dx = p.x - B.x, dz = p.z - B.z, d = Math.hypot(dx, dz); if (d < r) { const f = (dx * this.bf[0] + dz * this.bf[1]) / (d || 1); if (wide || f > 0) L.push([p, d - f * 9 + this.dice() * 3]); } } return L.sort((a, b) => a[1] - b[1]).map(q => q[0]); }
  /** One of L says something, unless a shout of more weight is waiting. */
  speak(when, L, chance = 1) { const J = this.thieves.job, V = this.voices; if (V.kept || V.hold > this.thieves.t || (J && J.step === 'down') || this.dice() > chance) return null; const p = V.say(when, J ? L.filter(q => q !== J.t && q !== J.who && q !== J.cop && !J.crew?.blockers.has(q)) : L); if (p?.C) this.bodies.look(p, 2.5); return p; }
  /** On paving meant for feet: pavements, squares, streets without a kerb. A bike lane is no such place, whoever else walks on it. */
  walkers(x, z) { for (const [ax, az, bx, bz, w] of this.lanes.near(x, z, 2)) { const dx = bx - ax, dz = bz - az, u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(ax + dx * u - x, az + dz * u - z) < w) return false; } const S = this.streets, k = S.surface(x, z); if (k === 1) return true; if (k !== 0 || !this.flush) return false; const q = S.nearest(x, z, 12, 9); return !!q && !!this.flush[q.e] && q.d < S.w[q.e] / 2 + .3; }

  // ---- moments
  insulted() { const L = this.near(17).filter(p => !p.ctl); L.slice(0, 5).forEach((p, i) => { this.bodies.look(p, 4); if (i < 3) { this.bodies.face(p, 2.6); this.bodies.gest(p, this.dice() < .7 ? 'fist' : 'up', 2.4); } }); this.speak('finger', [...L.slice(0, 6), ...this.honk.close(16).filter(v => v.v < 3).slice(0, 2).map(v => this.honk.driver(v))]); }
  /** A trick or a fall has its public. Out come the phones. */
  applaud(when) { const L = this.near(20).filter(p => !p.ctl); let n = 0; for (const p of L.slice(0, 9)) { this.bodies.look(p, 4.5); if (n < 5 && hash(p.n, 61) < (voiceOf(p) === 'y' || p.C.tags?.includes('tour') ? .85 : .4)) { n++; this.bodies.face(p, 4); this.bodies.gest(p, 'film', 4); } else if (when === 'trick' && this.dice() < .4) this.bodies.gest(p, 'up', 1.6); } this.speak(when, L.slice(0, 8), when === 'fall' ? 1 : .75); }
  jaywalker() { const L = this.near(24); for (const p of L.slice(0, 4)) this.bodies.look(p, 2.5); if (L[0] && this.dice() < .6) this.bodies.gest(L[0], 'fist', 1.8); this.speak('red', L.slice(0, 8), .85); }
  /** Red when you cross the line, going the way the lamp speaks to. */
  lights(clock) { const S = this.streets, B = this.B, q = S.nearest(B.x, B.z, 14, 6); if (!q || q.d > S.w[q.e] / 2 + 1) { this.line = null; return; } const along = this.bf[0] * q.dx + this.bf[1] * q.dz, l = this.line; this.line = { e: q.e, s: q.s }; if (!l || l.e !== q.e || Math.abs(along) < .7 || this.bv < 1.5 || this.t < (this.redAt || 0) || Math.abs(q.s - l.s) > 6) return; for (const o of S.sig.get(q.e) || []) { const end = o.s > S.len[q.e] / 2 ? 1 : -1; if (end * along < 0 || (l.s - o.s) * (q.s - o.s) > 0 || l.s === q.s || lightState(o.g, clock) !== 0) continue; this.redAt = this.t + 6; emit('redlight', { x: B.x, z: B.z }); return; } }
  /** Birds that took off just now; the rest of their flock follows within half a second, so that they go up as one cloud. */
  birds() {
    const L = this.life, B = this.B; for (const [list, kind, r] of [[L.birds, 'pigeon', 11], [L.parrots, 'parakeet', 14]]) { let n = 0, x = 0, z = 0; for (const b of list) { if (b.f) { if (b.up) b.up = 0; if (b.T - b.f < .11 && !b.told) { b.told = 1; const d = Math.hypot(b.x - B.x, b.z - B.z); if (d < 16) { n++; x += b.x; z += b.z; } } } else b.told = 0; } if (!n) continue; x /= n; z /= n; for (const b of list) if (!b.f && !b.up && this.bv > 1.2) { const d = Math.hypot(b.x - x, b.z - z); if (d < r) b.up = this.clock + .04 + d * .045; }
      const c = this.flocks ||= {}, F = c[kind] ||= { n: 0 }; if (!F.n) F.at = this.t + .7; F.n += n; F.x = x; F.z = z; }
    for (const kind in this.flocks) { const F = this.flocks[kind]; if (F.n && this.t > F.at) { emit('pigeons', { n: F.n, x: F.x, z: F.z, kind }); if (kind === 'pigeon' && F.n > 3) this.sound.ears?.once('wings', F.x, F.z, { gain: clamp(F.n / 14, .25, 1) * .55, ref: 5, far: 45, rate: 1.25, see: false }); F.n = 0; } }
  }
  dogs() { for (const [id, k] of [['dog_podenco', 0], ['dog_terrier', 1]]) for (const D of this.life.dogs?.[id] || []) { const d = Math.hypot(D.x - this.B.x, D.z - this.B.z); if (d > 7.5 || this.bv < 2 || this.t < (D.quiet || 0)) continue; D.quiet = this.t + 7 + this.dice() * 9; const n = 2 + Math.floor(this.dice() * 3); for (let i = 0; i < n; i++) this.sound.ears?.once('bark' + k, D.x, D.z, { gain: .5, ref: 5, far: 60, rate: .92 + this.dice() * .16, at: i * (.24 + this.dice() * .12) }); this.barks = (this.barks || 0) + 1; } }

  update(dt, clock, live, walking) {
    const t0 = performance.now(), B = this.B = this.bike.pos, bf = this.bf = this.bike.fwd(), bv = this.bv = Math.abs(this.bike.v); this.t += dt; this.clock = clock; for (const o of [this.honk, this.thieves]) { o.B = B; o.bf = bf; o.bv = bv; } this.voices.update(dt); this.bodies.update(dt, this.t);
    if (live) this.ride(dt, clock, B, bf, bv);
    if (live || walking) { this.people.garriga.greet(B); this.worksites.greet(); }
    this.honk.update(dt, B, bf, bv, live); this.thieves.update(dt, B, bf, bv, live, walking); this.ms = performance.now() - t0;
  }
  ride(dt, clock, B, bf, bv) {
    const Z = this.voices, slow = this.tick = ((this.tick || 0) + 1) % 6;
    if (slow === 0) { const w = this.walkers(B.x, B.z); if (w !== this.zone) { if ((this.turn = (this.turn || 0) + 1) > 2) { this.zone = w; this.turn = 0; emit('walkzone', { on: w }); } } else this.turn = 0; } if (slow === 2) this.lights(clock); if (slow === 4) { this.birds(); this.dogs(); }
    const cross = this.zone && bv > 1.6; this.heat = clamp(this.heat + (cross ? dt * bv / 4 * .055 : -dt * .12), 0, 1); const hot = this.heat; let angry = null;
    for (const p of this.people.p) {
      const dx = p.x - B.x, dz = p.z - B.z, d2 = dx * dx + dz * dz; if (d2 > 260 || p.gone || this.thieves.job?.crew?.has(p)) continue; const f = dx * bf[0] + dz * bf[1], s = dz * bf[0] - dx * bf[1], a = Math.abs(s), m = this.of(p);
      // struck: the bike with its front wheel reaches a metre and a bit ahead
      if (!p.fallen && !p.sit && f > -.4 && f < 1.2 && a < .5 && bv > 2.2) { if (this.thieves.struck(p, bv, bf, this.bike.pitch > .2)) { this.bump(bv); continue; } if (bv > FAST && p.mode !== 'cross' ? this.t > (m.hit || 0) : false) { m.hit = this.t + 20; if (this.bodies.knock(p, ...bf, bv, { lie: .5, sit: 1.1, then: q => this.bodies.gest(q, 'fist', 2.6) })) { this.bump(bv); this.bike.v *= .55; emit('innocent', { x: p.x, z: p.z }); this.heat = Math.min(1, this.heat + .35); this.speak('near', this.near(12)); continue; } } }
      // out of the way! The nearer the wheel, the wider the jump; waiters save the tray
      if (!p.ctl && !p.fallen && !p.sit && bv > 2.4 && f > 0 && a < .95 && p !== this.thieves.play?.snatch.target) { const eta = f / bv; if (eta < (p.id === 'waiter' ? 1.1 : .62) && hash(p.n, 12) < .93) this.bodies.start(p, s < 0 ? -1 : 1, bf); }
      if (m.f > 0 && f <= 0 && a < ARM && a > .3 && bv > 2.6 && this.t - m.by > 10 && !p.fallen) { m.by = this.t; emit('nearmiss', { what: 'person', d: +a.toFixed(2), x: p.x, z: p.z }); this.bodies.look(p, 2); if (this.dice() < .5) this.bodies.gest(p, this.dice() < .5 ? 'up' : 'fist', 1.6); this.speak('near', [p, ...this.near(7)], .55); } m.f = f;
      if (!cross || p.ctl || p.fallen || this.t < m.again || d2 > 190) continue; if (this.dice() > dt * (.1 + 1.5 * hot) * clamp(bv / 4, .5, 2) * (f > 0 ? 1.4 : .6)) continue;
      m.again = this.t + 7 + this.dice() * 8; this.bodies.look(p, 2.6); const r = this.dice(); if (r < .3 + .45 * hot) { this.bodies.gest(p, this.dice() < .62 ? 'fist' : 'up', 1.7 + this.dice()); if (r < .5 * hot) this.bodies.face(p, 2); if (f > -4) angry = p; }
    }
    if (angry && this.t > this.next && Z.open()) { if (this.speak('walk', [angry, ...this.near(14)])) this.next = this.t + 15 - 9.5 * hot + this.dice() * 4; }
    if (this.voices.files && (this.ask = (this.ask || 0) - dt) < 0) { this.ask = 2.5; this.voices.expect(this.guess(cross)); }
  }
  bump(v) { this.sound.m?.shot('thump', { gain: clamp(.18 + v * .05, .2, .6), send: .15 }); }
  /** What may soon be said, and by whom. */
  guess(cross) { const L = this.near(26), J = this.thieves.job, W = []; if (J) W.push(['thief', J.t]); if (J?.who) W.push(['robbed', J.who], ['thanks', J.who]); for (const p of L.slice(0, 3)) { if (cross) W.push(['walk', p]); W.push(['near', p]); } const v = this.honk.close(14)[0]; if (v) W.push(['driver', this.honk.driver(v)]); if (L[0]) W.push(['red', L[0]], ['trick', L[0]], ['fall', L[0]], ['finger', L[0]]); return W; }
  /** Words over heads: after the camera has moved. */
  draw() { this.voices.draw(); this.thieves.draw(); }
}
