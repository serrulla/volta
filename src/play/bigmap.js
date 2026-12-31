// The big map (M): the whole city down to one block. A click sets the goal, a click on a sign shows its card, the search finds streets, shops and companies.
import { HORIZON } from '../outline.js';
import { ICONS } from './blips.js';
import { SANS } from '../type.js';
import { road, riderDot } from './minimap.js';
import { metres, minutes } from './gps.js'; import { Layers } from './layers.js'; import { Work } from './map-work.js';
const NEAREST = 3.4, el = (t, c, h, p) => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; p?.append(e); return e; }, svg = (k, s = 22) => `<svg width="${s}" height="${s}" viewBox="-17 -17 34 34" aria-hidden="true"><circle r="16" fill="#fff"/><circle r="14.5" fill="${ICONS[k].c}"/><path d="${ICONS[k].d}" fill="none" stroke="${ICONS[k].ink || '#fff'}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const KIND = { door: 'Entrance', dispatch: 'Secret pigeon mission', street: 'Street', shop: 'Shop', company: 'Company', dock: 'Bicing station', share: 'Shared bikes', stands: 'Bike stands', sight: 'Sight', house: 'Modernista house', police: 'Police station', metro: 'Metro station', fgc: 'FGC station', bus: 'Bus stop', heritage: 'Heritage', monument: 'Public art' };

export class BigMap {
  constructor(gps) {
    this.gps = gps; this.on = false; this.x = 0; this.z = 0; this.k = .6; this.to = null; this.names = []; this.hits = []; this.v = [0, 0]; this.ptr = new Map(); this.query = 0;
    const e = this.el = el('div', 'gps-map keep off', '<canvas tabindex="0" aria-label="Map of Barcelona"></canvas><div class="gps-find"><input type="search" placeholder="Street, shop, station, building, statue" aria-label="Search the map" autocomplete="off" spellcheck="false"><ul role="listbox"></ul></div><div class="gps-card off"></div><div class="gps-foot"><button class="gps-out" aria-label="Zoom out">−</button><button class="gps-in" aria-label="Zoom in">+</button><button class="gps-me" aria-label="Where am I?" title="Where am I?"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M1 9 19 1 11 19 9 11Z"/></svg><span>Where am I?</span></button><button class="gps-line"></button><button class="gps-mode"></button><p>Click sets your goal. Drag to move, scroll to come closer. <kbd>G</kbd> clears the goal, <kbd>M</kbd> goes back.</p></div><button class="gps-back">Ride on</button>', gps.root);
    el('p', 'gps-tip', 'Click anywhere on the map to set a goal', e);
    this.c = e.querySelector('canvas'); this.g = this.c.getContext('2d', { alpha: false }); this.input = e.querySelector('input'); this.list = e.querySelector('ul'); this.card = e.querySelector('.gps-card');
    e.querySelector('.gps-back').onclick = () => this.leave(); e.querySelector('.gps-me').onclick = () => { this.glide(gps.p.x, gps.p.z, Math.max(this.k, 1.2)); }; e.querySelector('.gps-in').onclick = () => this.zoom(1.7); e.querySelector('.gps-out').onclick = () => this.zoom(1 / 1.7);
    const mode = e.querySelector('.gps-mode'), line = e.querySelector('.gps-line'), say = () => { mode.textContent = gps.saved.mode === 'obey' ? 'Way: bike lanes, one-way kept' : 'Way: shortest'; line.textContent = gps.saved.line ? 'Line on the road: on' : 'Line on the road: off'; }; say(); mode.onclick = () => { gps.saved.mode = gps.saved.mode === 'obey' ? 'shortest' : 'obey'; gps.save(); say(); gps.route(); }; line.onclick = () => { gps.saved.line = !gps.saved.line; gps.save(); say(); };
    this.work = new Work(this);
    this.mapMenus();
    this.mapStyle();
    this.hear(); addEventListener('keydown', k => this.key(k));
  }

  mapMenus() {
    const map = this.el, menus = el('div', 'gps-menus', '', map);
    const legend = el('button', 'gps-legend', '<svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="3" cy="4" r="2"/><circle cx="3" cy="10" r="2"/><circle cx="3" cy="16" r="2"/><path d="M8 3h11v2H8zm0 6h11v2H8zm0 6h8v2H8z"/></svg>Legend', menus);
    const layers = el('button', 'gps-3d', '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M1 6 10 2 19 6 10 10Z M1 10 10 14 19 10 M1 14 10 18 19 14"/></svg>3D layers', menus);
    this.kinds = el('div', 'gps-layer-panel gps-kinds', '', menus);
    const panel = el('div', 'gps-layer-panel', `
      <button class="gps-making" aria-haspopup="dialog">
        <svg width="54" height="54" viewBox="0 0 54 54" stroke="#172432" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">
          <path fill="#d2a35a" d="M2 39 27 28 52 39 27 51Z"/><path fill="#87c895" d="M2 28 27 17 52 28 27 40Z"/>
          <path fill="#f7f5ee" d="M2 17 27 6 52 17 27 29Z"/><path fill="#8bb8d1" d="M15 16V9l7-3 7 3v7l-7 3zM31 19v-7l5-2 5 2v7l-5 2z"/><path fill="none" d="m15 9 7 3 7-3m-7 3v7m9-7 5 2 5-2m-5 2v7"/>
        </svg><span>City model<small>Pull apart the layers of this block</small></span>
      </button>
      <h3>Citywide maps</h3><div class="gps-topics" role="group" aria-label="Citywide maps"></div>`, menus);
    const topics = panel.querySelector('.gps-topics');
    let active;
    const close = () => {
      if (!active) return;
      active.panel.hidden = true;
      active.button.setAttribute('aria-expanded', 'false');
      active = null;
    };
    this.closeLayers = close;
    const attach = (button, panel, id) => {
      panel.id = id; panel.hidden = true;
      panel.setAttribute('role', 'group'); panel.setAttribute('aria-label', button.textContent);
      button.setAttribute('aria-controls', id); button.setAttribute('aria-expanded', 'false');
      button.onclick = () => {
        const opening = panel.hidden;
        close();
        if (!opening) return;
        active = { button, panel };
        panel.hidden = false; panel.scrollTop = 0;
        button.setAttribute('aria-expanded', 'true');
        if (button === layers) loadTopics();
      };
    };
    attach(legend, this.kinds, 'city-legend');
    attach(layers, panel, 'city-layers');
    const loadTopics = async () => {
      if (topics.childElementCount) return;
      topics.textContent = 'Loading…';
      try {
        const { topicButtons, showAtlas } = await import('./atlas.js');
        if (topics.childElementCount) return;
        topics.replaceChildren();
        topicButtons(topics, key => {
          close(); layers.focus();
          this.making = showAtlas(this, key);
        });
      } catch {
        topics.textContent = '3D views unavailable. Reopen 3D layers to retry.';
      }
    };
    panel.querySelector('.gps-making').onclick = async () => {
      const { showMaking } = await import('./map-making.js');
      if (active?.button !== layers || this.making) return;
      close(); layers.focus();
      this.making = showMaking(this);
    };
    map.addEventListener('pointerdown', event => {
      if (!active || menus.contains(event.target)) return;
      close();
      if (event.target === this.c) event.stopPropagation();
    }, true);
    map.addEventListener('keydown', event => {
      if (!active || event.key !== 'Escape') return;
      event.stopPropagation(); active.button.focus(); close();
    });
  }

  mapStyle() {
    const { gps } = this;
    const label = el('label', 'gps-style', 'Map style<svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1 6 6 11 1" stroke="currentColor" stroke-width="2" fill="none"/></svg><select aria-label="Map style"><option value="navigation">Navigation</option><option value="classic">Classic</option></select>');
    this.el.querySelector('.gps-me').after(label);
    const style = label.querySelector('select');
    style.value = gps.saved.style === 'classic' ? 'classic' : 'navigation';
    gps.tiles.navigation = style.value === 'navigation';
    style.onkeydown = event => { if (event.key !== 'Escape') event.stopPropagation(); };
    style.onchange = () => {
      gps.saved.style = style.value;
      gps.tiles.navigation = style.value === 'navigation';
      gps.tiles.version++;
      this.nameKey = null;
      gps.save();
      this.dirty = true;
    };
  }
  show() { if (this.on) return; this.on = true; this.living ??= import('../transit/live.js').then(m => { this.live = new m.Live(this); }).catch(e => console.error('live map', e)); const G = this.gps; G.tiles.keep = 170; G.learn(); this.layers ??= new Layers(this); this.el.classList.remove('off'); this.x = G.p.x; this.z = G.p.z; this.k = 1.1; this.to = { x: this.x, z: this.z, k: G.goal ? .32 : .55 }; if (G.goal) { this.to.x = (this.x + G.goal.x) / 2; this.to.z = (this.z + G.goal.z) / 2; this.to.k = Math.min(1.2, Math.max(this.least(), .62 * Math.min(innerWidth / (Math.abs(this.x - G.goal.x) + 200), innerHeight / (Math.abs(this.z - G.goal.z) + 200)))); } this.legend(); this.pick(G.goal ? { goal: true } : null); this.c.focus({ preventScroll: true }); this.t0 = performance.now(); this.dirty = true; const loop = t => { if (!this.on) return; this.frame(Math.max(0, Math.min(.05, (t - this.t0) / 1000))); /* the first picture may carry a time from before the opening */ this.t0 = t; requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  hide() { if (!this.on) return; this.making?.close(); this.closeLayers(); this.on = false; this.el.classList.add('off'); this.gps.tiles.keep = 60; this.input.blur(); this.input.value = ''; this.list.innerHTML = ''; }
  leave() { this.hide(); this.gps.A?.resume?.(); }
  /** The zoom at which the whole city is in view. */
  least() { const b = this.bounds ??= this.gps.bounds || [-9900, -9100, 5200, 8100]; const L = BigMap.LAND; return Math.max(innerWidth / (L[2] - L[0]), innerHeight / (L[3] - L[1]), Math.min(innerWidth / (b[2] - b[0]), innerHeight / (b[3] - b[1])) * .95); }
  /** The land that is drawn; the picture stays inside it. */
  static LAND = HORIZON;
  glide(x, z, k = this.k) { this.to = { x, z, k }; this.v = [0, 0]; }
  zoom(f, px = innerWidth / 2, py = innerHeight / 2) { const k0 = this.to?.k ?? this.k, k = Math.max(this.least(), Math.min(NEAREST, k0 * f)); this.pin = [this.x + (px - innerWidth / 2) / this.k, this.z + (py - innerHeight / 2) / this.k, px, py]; this.to = { k }; this.dirty = true; }
  world(px, py) { return [this.x + (px - innerWidth / 2) / this.k, this.z + (py - innerHeight / 2) / this.k]; }

  hear() {
    const c = this.c; let down = null, hold = 0; const stop = () => { clearTimeout(hold); hold = 0; };
    c.addEventListener('pointerdown', e => { this.live?.loose(); c.setPointerCapture(e.pointerId); this.ptr.set(e.pointerId, [e.clientX, e.clientY]); this.to = null; this.v = [0, 0]; down = { x: e.clientX, y: e.clientY, far: false, b: e.button, t: performance.now() }; stop(); if (e.button === 1) e.preventDefault(); if (this.ptr.size === 1 && !e.button) hold = setTimeout(() => { if (down && !down.far) { down.far = true; this.aim(...this.world(down.x, down.y)); navigator.vibrate?.(20); } }, 520); });
    c.addEventListener('pointermove', e => { const p = this.ptr.get(e.pointerId); if (!p) { this.over(e.clientX, e.clientY); return; } const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (this.ptr.size === 2) { const o = [...this.ptr].find(([i]) => i !== e.pointerId)[1], a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]), mx = (e.clientX + o[0]) / 2, my = (e.clientY + o[1]) / 2, [x, z] = this.world(mx, my); this.k = Math.max(this.least(), Math.min(NEAREST, this.k * b / (a || 1))); this.x = x - (mx - innerWidth / 2) / this.k; this.z = z - (my - innerHeight / 2) / this.k; } p[0] = e.clientX; p[1] = e.clientY; if (down && !down.far && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) { down.far = true; stop(); } if (down?.far) { this.x -= dx / this.k / this.ptr.size; this.z -= dy / this.k / this.ptr.size; const now = performance.now(), dt = Math.max(8, now - down.t) / 1000; down.t = now; this.v = [this.v[0] * .6 - dx / this.k / dt * .4, this.v[1] * .6 - dy / this.k / dt * .4]; this.dirty = true; c.style.cursor = 'grabbing'; } });
    const up = e => { stop(); this.ptr.delete(e.pointerId); c.style.cursor = ''; if (!down) return; const d = down; down = this.ptr.size ? { ...d, far: true } : null; if (performance.now() - d.t > 90) this.v = [0, 0]; if (d.far || e.type !== 'pointerup') return; const w = this.world(e.clientX, e.clientY); if (d.b === 1) return this.aim(...w); if (d.b) return; const b = this.hit(e.clientX, e.clientY); b ? this.pick(b) : this.aim(...w); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('auxclick', e => e.preventDefault()); c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('wheel', e => { e.preventDefault(); this.v = [0, 0]; this.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .012 : .0022) * (e.deltaMode ? 18 : 1)), e.clientX, e.clientY); }, { passive: false });
    this.input.addEventListener('input', () => this.seek()); this.input.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { if (this.input.value) { this.input.value = ''; this.seek(); } else this.c.focus(); } if (e.key === 'Enter') this.list.querySelector('[aria-selected=true]')?.click(); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const L = [...this.list.children], i = L.findIndex(q => q.getAttribute('aria-selected') === 'true'); L.forEach((q, j) => q.setAttribute('aria-selected', j === (i + (e.key === 'ArrowDown' ? 1 : -1) + L.length) % L.length)); } });
  }
  key(e) { const typing = e.target.tagName === 'INPUT'; if (typing || e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'KeyG') return this.gps.goal && (this.gps.clear(), this.on && this.pick(null)); if (!this.on) return; const s = 160 / this.k, m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.code]; if (m) { e.preventDefault(); e.stopImmediatePropagation(); this.glide((this.to?.x ?? this.x) + m[0], (this.to?.z ?? this.z) + m[1], this.to?.k ?? this.k); } if (e.key === '+' || e.key === '=') this.zoom(1.6); if (e.key === '-') this.zoom(1 / 1.6); if (e.key === '/') { e.preventDefault(); this.input.focus(); } }
  /** A game pad while the map is open: stick or cross moves, triggers zoom, A sets the goal in the middle of the picture, B goes back. */
  pad(dt) { const p = [...(navigator.getGamepads?.() || [])].find(Boolean); if (!p) return; const b = i => p.buttons[i]?.value || 0, dead = v => Math.abs(v) < .18 ? 0 : v, x = dead(p.axes[0] || 0) + b(15) - b(14), y = dead(p.axes[1] || 0) + b(13) - b(12), q = b(7) - b(6); this.padded ||= !!(x || y || q); if (x || y) { this.to = null; this.x += x * 620 / this.k * dt; this.z += y * 620 / this.k * dt; this.dirty = true; } if (q) { this.to = null; this.k = Math.max(this.least(), Math.min(NEAREST, this.k * Math.exp(q * 1.8 * dt))); this.dirty = true; } const a = b(0) > .5, o = b(1) > .5; if (a && !this.wasA) { const s = this.hit(innerWidth / 2, innerHeight / 2); s ? this.pick(s) : this.aim(this.x, this.z); } if (o && !this.wasB) this.leave(); this.wasA = a; this.wasB = o; }

  /** A goal on this spot, called after its street. */
  aim(x, z) { const S = this.gps.streets, w = S.where(x, z, 0, -1), near = S.nearest(x, z, 400, 8); const name = near && S.name[near.e] ? S.names[S.name[near.e] - 1] : w.street || w.hood || 'Your goal'; this.gps.set({ x, z, name }); this.pick({ goal: true }); this.dirty = true; }
  hit(px, py) { const q = this.live?.hit(px, py); if (q) return q; let b = null, bd = 17; for (const [q, x, y] of this.hits) { const d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; b = q; } } return b; }
  over(px, py) { const b = this.hit(px, py); if (b !== this.hover) { this.hover = b; this.c.style.cursor = b ? 'pointer' : ''; this.dirty = true; } }

  legend() {
    const G = this.gps, n = {}, V = this.live; for (const b of G.blips.all.values()) n[b.kind] = (n[b.kind] || 0) + 1; this.kinds.innerHTML = ''; if (V) for (const [k, t] of [['on', 'Metro and trains'], ['buses', 'Buses']]) { const b = el('button', 'live', `<svg width="22" height="22" viewBox="-17 -17 34 34" aria-hidden="true"><rect x="-14" y="-14" width="28" height="28" rx="${k === 'on' ? 8 : 14}" fill="${k === 'on' ? '#1eb53a' : '#dc241f'}"/></svg><span>${t}</span><i></i>`, this.kinds), say = () => b.setAttribute('aria-pressed', V[k]); say(); b.onclick = () => { V[k] = !V[k]; say(); this.dirty = true; }; } for (const k in ICONS) { if (!n[k] || k === 'goal') continue; const b = el('button', '', `${svg(k)}<span>${ICONS[k].name}</span><i>${n[k]}</i>`, this.kinds), say = () => b.setAttribute('aria-pressed', !G.saved.hide.includes(k)); say(); b.onclick = () => { const H = G.saved.hide; H.includes(k) ? H.splice(H.indexOf(k), 1) : H.push(k); G.save(); say(); this.dirty = true; }; }
    this.layers?.legend(this.kinds, svg);
    el('p', '', '<s class="lane"></s>bike lane <s class="way"></s>your way <s class="barred"></s>no bikes', this.kinds);
  }
  async seek() {
    const q = this.input.value, no = ++this.query; if (!q.trim()) { this.list.innerHTML = ''; return; } const L = await this.gps.tiles.ask('search', { text: q, x: this.gps.p.x, z: this.gps.p.z }); if (no !== this.query) return; this.list.innerHTML = ''; if (!L.length) { el('li', 'none', '', this.list).textContent = 'Nothing of that name'; return; }
    L.forEach((r, i) => { const li = el('li', '', ICONS[r.kind] ? svg(r.kind, 20) : svg('place', 20), this.list); li.setAttribute('role', 'option'); li.setAttribute('aria-selected', i === 0); const t = el('span', '', '', li); t.textContent = r.name; const s = el('i', '', '', li); s.textContent = `${KIND[r.kind] || 'Place'}, ${metres(Math.hypot(r.x - this.gps.p.x, r.z - this.gps.p.z))}`; li.onclick = () => { this.list.innerHTML = ''; this.input.value = r.name; this.glide(r.x, r.z, r.kind === 'street' ? 1.1 : 2); this.pick(this.gps.blips.get(r.id) || { label: r.name, x: r.x, z: r.z, kind: r.kind === 'shop' ? 'shop' : 'place', note: r.kind === 'shop' ? r.note : r.kind === 'street' ? 'Street' : 'Sight', found: true }); this.c.focus({ preventScroll: true }); }; });
  }

  /** The card of a sign, of a place found, or of the goal ({ goal: true }); null closes it. */
  pick(b) {
    this.chosen = b; this.dirty = true; const c = this.card, G = this.gps; c.classList.toggle('off', !b); this.live?.pick(b, c); if (!b || b.live) return; c.innerHTML = ''; const add = (t, k, x) => { if (!x) return null; const e = el(t, k, '', c); e.textContent = x; return e; }, go = el('div', 'go', ''), but = (t, f, main) => { const q = el('button', main ? 'main' : '', '', go); q.textContent = t; q.onclick = f; return q; };
    const shut = el('button', 'shut', '×', c); shut.setAttribute('aria-label', 'Close the card'); shut.onclick = () => this.pick(null);
    const auto = (aim, active = false) => {
      if (!G.selfDrive?.available) return;
      const button = but(active ? 'Take over' : 'Self-drive', () => { aim?.(); this.leave(); G.selfDrive.toggle(); });
      button.className = 'self-drive';
    };
    if (b.goal) { const g = G.goal; if (!g) return this.pick(null); add('h3', '', g.name); this.sum = add('p', 'sum', 'Looking for the way'); this.sumOf = undefined; but(G.car ? G.selfDrive?.active ? 'Resume' : 'Drive there' : G.foot ? 'Walk there' : 'Ride there', () => this.leave(), true); auto(null, G.selfDrive?.active); but('Start here', () => this.land(g.x, g.z)); but('Clear goal', () => { G.clear(); this.pick(null); }); c.append(go); G.trip?.offer(c, go, g); return; }
    const q = G.blips.at(b) || b, d = b.data || {}, firm = b.kind === 'company' && !!d.id, name = b.label || ICONS[b.icon]?.name; if (b.logo) { const i = el('img', 'logo', '', c); i.src = b.logo; i.alt = ''; } add('h3', '', name); add('p', 'kind', firm ? [].concat(d.industry || []).join(', ') || 'Company' : b.note || KIND[b.kind] || ICONS[b.kind]?.name); add('p', '', d.what || d.about || d.text); add('p', 'small', d.address ? d.address + (d.near ? ' (roughly)' : d.floor ? `, ${d.floor}` : '') : ''); if (b.kind === 'dock') { const n = G.tally(b); add('p', '', n === undefined ? 'Too far off to count the bikes.' : G.foot ? `${n} bikes to hire` : `${n} free places`); }
    G.trip?.lines(b, c);
    if (d.track) {
      but('Track secret mission', () => { this.leave(); d.track(); }, true);
      c.append(go);
      return;
    }
    if (d.race && G.race) but('Start this race', () => { this.leave(); G.race(d.race); }, true);
    if (d.visit) but('Go inside', () => { this.leave(); d.visit(true); }, true);
    if (d.inside && G.inside) but('Go inside', () => { this.leave(); G.inside.visit(d.inside); }, true);
    if (firm && !d.roles?.length) add('p', 'small', 'Nothing advertised today. You can ring anyway.'); if (firm && d.roles?.length) { add('h4', '', d.roles.length === 1 ? 'One open role' : `${d.roles.length} open roles`); const u = el('ul', '', '', c); for (const r of d.roles.slice(0, 8)) { const li = el('li', '', '', u), a = r.url && /^https?:/.test(r.url) ? el('a', '', '', li) : li; a.textContent = r.title || r; if (a !== li) { a.href = r.url; a.target = '_blank'; a.rel = 'noopener'; } } if (d.roles.length > 8) el('li', 'more', `and ${d.roles.length - 8} more`, u); }
    const aim = kind => { G.set({ x: q.x, z: q.z, name, icon: b.icon, kind, id: d.id ?? b.id, r: firm ? 22 : undefined }); }; if (firm) { but('To the bell', () => { this.leave(); G.A.door?.jump(d.id); }, true); but(G.car ? 'Drive there' : G.foot ? 'Walk there' : 'Ride there', () => { if (Math.hypot(q.x - G.p.x, q.z - G.p.z) < 60) G.interview(d); else aim('interview'); this.leave(); }); } else { but(G.car ? 'Drive there' : G.foot ? 'Walk there' : 'Ride there', () => { aim(b.kind); this.pick({ goal: true }); }, !d.race && !d.visit); but('Start here', () => { if (!d.visit) return this.land(q.x, q.z); this.leave(); d.visit(false); }); }
    auto(() => aim(firm ? 'interview' : b.kind)); c.append(go);
  }
  land(x, z) { const G = this.gps, C = G.camera; this.hide(); if (C) { C.position.set(x, 520, z + 240); C.rotation.set(-1.1, 0, 0, 'YXZ'); } G.A?.land?.(x, z); }

  frame(dt) {
    if (this.making) return;
    const G = this.gps, d = G.tiles.fit(), w = innerWidth, h = innerHeight, c = this.c; this.pad(dt); if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); this.dirty = true; }
    const T = this.to; if (T) { const s = 1 - Math.exp(-dt * 11), done = Math.abs(Math.log(T.k / this.k)) < .002; this.k *= (T.k / this.k) ** s; if (T.x === undefined) { const [x, z, px, py] = this.pin; this.x = x - (px - w / 2) / this.k; this.z = z - (py - h / 2) / this.k; if (done) this.to = null; } else { this.x += (T.x - this.x) * s; this.z += (T.z - this.z) * s; if (done && Math.hypot(T.x - this.x, T.z - this.z) * this.k < .3) this.to = null; } this.dirty = true; }
    else if (!this.ptr.size && Math.hypot(...this.v) * this.k > 8) { this.x += this.v[0] * dt; this.z += this.v[1] * dt; const q = Math.exp(-dt * 5); this.v = [this.v[0] * q, this.v[1] * q]; this.dirty = true; } const b = BigMap.LAND, mx = w / 2 / this.k, mz = h / 2 / this.k; this.x = Math.max(b[0] + mx, Math.min(b[2] - mx, this.x)); this.z = Math.max(b[1] + mz, Math.min(b[3] - mz, this.z));
    if (this.sum && this.chosen?.goal && this.sumOf !== G.way) { const y = this.sumOf = G.way; if (y) this.sum.textContent = `${metres(y.len)}, ${minutes(y.seconds)} ${G.car ? 'by car' : G.foot ? 'on foot' : 'by bike'}. ${Math.round(y.climb)} m of climb${G.foot || G.car ? '' : `, ${Math.round(y.lane / y.len * 100)} % on bike lanes`}.`; }
    this.live?.frame(dt); this.t = (this.t || 0) + dt; const lively = G.riders?.length || G.cars?.length || [...G.blips.all.values()].some(q => q.live || ICONS[q.icon].pulse); if (!this.dirty && this.seen === G.tiles.version && this.wayOf === G.way && this.signs === G.blips.version && !lively && this.night === G.night) return;
    this.dirty = false; this.seen = G.tiles.version; this.wayOf = G.way; this.signs = G.blips.version; this.night = G.night; this.draw(this.g, w, h, d);
  }
  draw(g, w, h, d) {
    const G = this.gps, k = this.k, K = k * d, night = G.night, X = x => ((x - this.x) * k + w / 2) * d, Y = z => ((z - this.z) * k + h / 2) * d; g.setTransform(1, 0, 0, 1, 0, 0); G.tiles.draw(g, this.x, this.z, K, w * d / 2, h * d / 2, w * d, h * d, night);
    if (!this.work.on && !(this.live?.going && this.live.whole)) this.layers?.drawTerraceOverview(g, X, Y, d, night);
    this.live?.under(g, w, h, d, night);
    if (G.way) { g.setTransform(K, 0, 0, K, X(0), Y(0)); road(g, G.way, 0, (G.tiles.navigation ? 7 : 5.5) * d / K, G.color); g.setTransform(1, 0, 0, 1, 0, 0); }
    G.trip?.draw(g, X, Y, d);
    // landmarks as pictures, under the names and the lines of the metro; where they crowd the better known stays
    const tall = k < .12 ? 22 : k < .4 ? 30 : 40, pics = []; for (const b of this.work.on ? [] : [...G.blips.all.values()].filter(b => b.mark && (G.shown(b) || b === this.chosen)).sort((p, q) => p.mark.rank - q.mark.rank)) { const s = [b, X(b.x) / d, Y(b.z) / d]; if (s[1] < -60 || s[2] < -20 || s[1] > w + 60 || s[2] > h + 80) continue; if (!pics.some(q => Math.abs(q[1] - s[1]) < tall * 1.1 && Math.abs(q[2] - s[2]) < tall * 1.2)) pics.push(s); }
    for (const [b, x, y] of pics.sort((p, q) => p[2] - q[2])) G.blips.stand(g, b, x * d, y * d, Math.round((b === this.chosen || b === this.hover ? tall * 1.25 : tall) * d), night);
    // names: chosen anew by the worker when the picture has moved
    const key = `${G.tiles.navigation}/${Math.round(Math.log2(k) * 5)}/${Math.round(this.x * k / 160)}/${Math.round(this.z * k / 160)}`; if (key !== this.nameKey && !this.asking) { this.nameKey = key; this.asking = true; const mx = w / 2 / k * 1.25, mz = h / 2 / k * 1.25; G.tiles.ask('names', { box: [this.x - mx, this.z - mz, this.x + mx, this.z + mz], k: K, most: this.live?.going ? 26 : this.work.on ? 40 : G.tiles.navigation ? 48 : 90 }).then(L => { this.names = L; this.nameK = k; this.asking = false; this.dirty = true; }); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const grown = this.nameK ? k / this.nameK : 1; const live = this.live?.going, line = live && this.live.whole, only = this.work.on; if (grown > .55 && grown < 1.9) for (const n of this.names) { if (line && k < .5) break; const x = X(n.x), y = Y(n.z); if (x < -200 || y < -200 || x > w * d + 200 || y > h * d + 200) continue; g.setTransform(Math.cos(n.turn), Math.sin(n.turn), -Math.sin(n.turn), Math.cos(n.turn), x, y); g.font = `${n.area || n.big ? 700 : 600} ${n.size * d}px ${SANS}`; g.letterSpacing = n.area ? `${1.2 * d}px` : '0px'; g.strokeStyle = night ? 'rgba(16,22,34,.85)' : 'rgba(255,253,246,.88)'; g.lineWidth = 3.2 * d; g.strokeText(n.text, 0, 0); g.fillStyle = n.area ? night ? '#aebddb' : '#6a6252' : night ? '#dfe6f4' : '#37342d'; g.fillText(n.text, 0, 0); } g.letterSpacing = '0px'; g.setTransform(1, 0, 0, 1, 0, 0);
    this.live?.over(g, w, h, d, night);
    // signs, the weightier ones first so that the others make room as dots
    this.hits = []; const L = []; for (const b of G.blips.all.values()) { if (only ? !this.work.shows(b) : !G.shown(b) && b !== this.chosen) continue; if (!only && (b.kind === 'dock' && k < (live ? .9 : .22) || k < b.least || live && b.kind === 'bus') && b !== this.chosen) continue; const q = G.blips.at(b); if (!q) continue; const x = (q.x - this.x) * k + w / 2, y = (q.z - this.z) * k + h / 2; if (x < -20 || y < -20 || x > w + 20 || y > h + 20) continue; L.push([b, x, y]); } L.sort((p, q) => (q[0] === this.chosen) - (p[0] === this.chosen) || G.top(q[0]) - G.top(p[0]));
    const R = only ? k < .25 ? 13 : 17 : k < .12 ? 8 : k < .4 ? 10 : 12, cell = new Set(), big = [], shown = [], S = R * (G.tiles.navigation ? 3 : k < .12 ? 2.3 : 1.55); for (const s of L) { if (pics.some(q => q[0] === s[0])) { this.hits.push([s[0], s[1], s[2] - tall * .35]); if (s[0] === this.chosen || s[0] === this.hover || k > 1.5) shown.push(s); continue; } const i = Math.round(s[1] / S), j = Math.round(s[2] / S), q = i * 4096 + j; const main = s[0] === this.chosen || s[0] === this.hover || s[0].id === 'goal' || s[0].icon === 'race' || s[0].icon === 'dispatch', work = (s[0].icon === 'hiring' && k >= .2 || s[0].kind === 'company' && s[0].logo && k >= .4) && !cell.has(q); if (G.tiles.navigation && !only && !main && cell.has(q)) continue; if (live && !main && !work && (k < .3 || line)) continue; const small = (live ? k < .95 && !work : s[0].kind === 'dock' && k < .6) && !main; if (small || cell.has(q)) { const I = ICONS[s[0].icon]; g.fillStyle = live && night ? '#2c364b' : '#fff'; g.beginPath(); g.arc(s[1] * d, s[2] * d, (live ? 3.4 : 4) * d, 0, 7); g.fill(); g.fillStyle = I.c; g.beginPath(); g.arc(s[1] * d, s[2] * d, (live ? 2.4 : 3) * d, 0, 7); g.globalAlpha = live ? .55 : 1; g.fill(); g.globalAlpha = 1; } else { cell.add(q); big.push(s); } this.hits.push(s); }
    if (!only && !line) this.layers?.draw(g, w, h, d, night, L);
    for (const [b, x, y] of big.reverse()) G.blips.draw(g, b, x * d, y * d, Math.round((b === this.chosen || b === this.hover ? R * 1.3 : R) * d), { night, t: this.t });
    const p = this.chosen; if (this.hover?.live && !this.hover.run) L.push([this.hover, (this.hover.x - this.x) * k + w / 2, (this.hover.z - this.z) * k + h / 2]); if (p?.found) G.blips.draw(g, { ...p, icon: p.kind }, X(p.x), Y(p.z), Math.round(R * 1.3 * d), { night });
    const tag = (b, x, y) => { g.font = `700 ${13 * d}px ${SANS}`; const t = b.label, n = g.measureText(t).width + 14 * d; g.fillStyle = '#14161aee'; g.beginPath(); g.roundRect(x - n / 2, y - (R + 27) * d, n, 21 * d, 5 * d); g.fill(); g.fillStyle = '#fff'; g.fillText(t, x, y - (R + 16) * d); }; if (this.hover?.label) { const q = L.find(s => s[0] === this.hover); if (q) tag(this.hover, q[1] * d, q[2] * d); } if (k > (only ? .62 : 1.5)) { g.font = `600 ${11 * d}px ${SANS}`; g.lineWidth = 3 * d; const said = []; for (const [b, x, y] of [...big, ...shown]) if (b.label && b.kind !== 'dock' && !(b.kind === 'bus' && k < 2.6) && b !== this.hover && b.id !== 'goal') { if (b.lines && said.some(q => q[0] === b.label && Math.hypot(q[1] - x, q[2] - y) < 190)) continue; /* a station has many doors and one name */ said.push([b.label, x, y]); g.strokeStyle = night ? '#101622' : '#fffdf6'; g.strokeText(b.label, x * d, (y + R + 9) * d); g.fillStyle = night ? '#fff' : '#14161a'; g.fillText(b.label, x * d, (y + R + 9) * d); } }
    for (const q of [...G.riders || [], ...G.cars || []]) riderDot(g, X(q.x), Y(q.z), d, q.alpha);
    g.setTransform(d, 0, 0, d, X(G.p.x), Y(G.p.z)); g.fillStyle = '#c8102e33'; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.fill(); g.rotate(G.yaw || 0); g.fillStyle = G.foot ? '#1a6fd6' : '#c8102e'; g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 9); g.lineTo(0, 4.5); g.lineTo(-9, 9); g.closePath(); g.stroke(); g.fill(); g.setTransform(1, 0, 0, 1, 0, 0);
    if (this.padded) { g.strokeStyle = '#c8102e'; g.lineWidth = 2 * d; g.beginPath(); g.arc(w * d / 2, h * d / 2, 9 * d, 0, 7); g.moveTo(w * d / 2, h * d / 2 - 16 * d); g.lineTo(w * d / 2, h * d / 2 + 16 * d); g.moveTo(w * d / 2 - 16 * d, h * d / 2); g.lineTo(w * d / 2 + 16 * d, h * d / 2); g.stroke(); }
    // the scale
    const scaleWidth = w < 360 ? 18 : w < 470 || w > 760 && w <= 980 ? 30 : 60;
    const m = [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find(v => v * k > scaleWidth) || 5000; g.fillStyle = night ? '#fff' : '#14161a'; g.fillRect((w - 24 - m * k) * d, (h - 26) * d, m * k * d, 3 * d); g.font = `700 ${12 * d}px ${SANS}`; g.textAlign = 'right'; g.fillText(m < 1000 ? `${m} m` : `${m / 1000} km`, (w - 24) * d, (h - 36) * d);
  }
}
