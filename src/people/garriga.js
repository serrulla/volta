// Local encounters use the street crowd's wardrobe, joint solver, captions and spatial sound.
const lines = [
  { id: 'yulia', lang: 'es', who: 'y', when: 'blancafort', show: '¡Yo creo que no es normal!', en: 'Yulia · I don’t think that’s normal!' },
  { id: 'iryna', lang: 'ca', who: 'f', when: 'blancafort', show: 'Mare meva...', en: 'Iryna · My goodness…' },
];
const still = () => {};
const silent = () => false;

function local(people, id, x, z, yaw, pal, style = 0) {
  const p = people.make({ id, x, z, yaw, style, pal, mode: 'stand', ctl: still, fits: silent, scale: 1, wide: 1 });
  if (!p) return;
  p.has = [];
  p.L = p.s0.L = null;
  p.R = p.s0.R = 'talk';
  return p;
}

// Six short hops and a turn on the last stone. The flight time sets the height of each jump.
function hop(p, dt) {
  p.gameTime += dt;
  const half = p.gameTime / 4.2, back = Math.floor(half) % 2, t = (half % 1) * 7;
  const step = Math.floor(t), f = t - step, flight = step < 6 ? Math.min(1, f * 1.5) : 0;
  const d = (back ? -1 : 1) * (3 - step - flight);
  p.yaw = Math.PI * (back + (step === 6 ? f : 0));
  p.z = -34053 + d * .54;
  p.deck = .245 + .7848 * flight * (1 - flight);
  p.s0.drop = .064 * Math.sin(Math.max(0, f * 3 - 2) * Math.PI);
  p.s0.own[0] = p.s0.own[1] = .45 + .5 * Math.sin(flight * Math.PI);
}

export class Garriga {
  constructor(people, voices) { this.people = people; this.voices = voices; this.friends = []; }

  update(B, want) {
    if (!want || B.z > -32600) return;
    const P = this.people;
    if (Math.hypot(B.x - 9575, B.z + 34053) < 70 && (!this.girl || this.girl.gone)) {
      const p = this.girl = local(P, 'student_f', 9575, -34051.38, 0,
        { hair: 0xffdf8f, jacket: 0xf56c39, top: 0xe94c52, bottom: 0x366298, shoes: 0xf6e6a3, acc: 0x247582 }, 3);
      if (p) {
        p.scale = p.s0.scale = 1.16 / p.body.H;
        p.wide = 1.09;
        p.s0.headScale = 1.25;
        p.s0.L = p.s0.R = 'ring';
        p.s0.own = [0,0];
        p.gaze = .28;
        p.gameTime = 0;
        p.ctl = hop;
      }
    }
    const distance = Math.hypot(B.x - 9723.7, B.z + 32761.5);
    if (distance > 68) { this.answer = false; return; }
    const pair = this.friends, V = this.voices;
    if (!pair[0] || pair[0].gone) pair[0] = local(P, 'student_f', 9723.92, -32760.72, -.97,
      { hair: 0xffde90, top: 0x95c6e4, bottom: 0x3e6081, shoes: 0xf2eee3, acc: 0xa05141 });
    if (!pair[1] || pair[1].gone) pair[1] = local(P, 'office_woman', 9723.36, -32762.26, -2.54,
      { hair: 0x913f30, top: 0xffead5, bottom: 0x25736e, shoes: 0x674432, acc2: 0x995135 });
    if (!pair[0] || !pair[1]) return;
    pair[0].team = pair[1].team = pair;
    if (distance < 45 && V.files) for (const l of lines) if (!V.bufs.has(l.id)) V.fetch(l.id);
  }

  greet(B) {
    const V = this.voices;
    if (!this.friends.length || this.friends.some(p => !p || p.gone)) return;
    const d = Math.hypot(B.x - 9723.7, B.z + 32761.5);
    if (d > 25) { this.answer = false; return; }
    // A direct start at the hotel may arrive before the first key unlocks audio.
    if (V.sound.vol && !V.sound.c && (window.AudioContext || window.webkitAudioContext)) return;
    if (!V.open() || V.kept || d > (this.answer ? 23 : 12)) return;
    const i = this.answer ? 1 : 0, l = lines[i];
    if (!V.rested(l) || V.sound.c && V.files?.has(l.id) && !V.bufs.get(l.id)?.a) return;
    V.start(l, this.friends[i]);
    this.answer = !i;
  }
}
