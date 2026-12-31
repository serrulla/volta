// Runs beside the game: finds ways (ways.js) and draws the city in square tiles and chooses the names to write on them. The page only copies the finished pictures.
import '../net.js';
import { Ways } from './ways.js';
import { Names } from './map-names.js';
import { search, index } from './map-search.js';

/** Pixels on a side of a tile. A level is a power of two: 2 ** level device pixels to the metre. */
const SIZE = 512;
const DAY = { land: '#efe9dc', yard: '#d9cbb6', roofs: ['#dba283', '#e2c49f', '#cfccc6'], shade: 'rgba(74,58,52,.36)', lit: 'rgba(255,250,236,.75)', rim: 'rgba(110,72,52,.4)', tree: '#7fb062', treeLit: '#9cc87c', green: '#bcd9a2', wood: '#a5c98d', field: '#dde0b8', gravel: '#e6d9b9', sand: '#f4e3ae', sea: '#93c6e2', street: '#ffffff', edge: '#c9c1b1', big: '#ffe08a', bigEdge: '#d9ae4c', ring: '#f5b26b', walk: '#f6eedd', bike: '#1aa35a', arrow: '#8d8677', line: '120,84,40', steps: '#b7a98f' };
const NIGHT = { land: '#202a3c', yard: '#2f3547', roofs: ['#6a5058', '#5d5561', '#4d5a74'], shade: 'rgba(5,8,18,.55)', lit: 'rgba(255,214,160,.34)', rim: 'rgba(10,14,26,.5)', tree: '#2f6b4c', treeLit: '#3f8259', green: '#27503f', wood: '#1f4336', field: '#242f33', gravel: '#2b3340', sand: '#756a4c', sea: '#123a5e', street: '#7382a0', edge: '#141b28', big: '#8a7a4c', bigEdge: '#141b28', ring: '#96683c', walk: '#36425a', bike: '#27b56d', arrow: '#93a2bf', line: '190,200,225', steps: '#55617a' };
let W = null, F = null, L = null, N = null, dpr = 2, known = null;

const load = async (base, n) => { const r = await fetch(base + n + '.json'); if (!r.ok) throw new Error(`${n}: ${r.status}`); return r.json(); };
const bytes = async (s, how) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream(how))).arrayBuffer()); };
const TYPES = { uint16: Uint16Array, uint8: Uint8Array };

/** The file of tools/gps-map.mjs: each kind as { n, at, p, c, h, box }. */
async function drawn(base) {
  const f = await load(base, 'gpsmap'), b = await bytes(f.data, 'deflate'), get = k => { const s = f.sections[k]; return s && new TYPES[s[0]](b.buffer, s[1], s[2]); }, o = { bounds: f.bounds };
  for (const k of ['house', 'land', 'tree', 'water', 'bike', 'walk', 'steps', 'far', 'farroad']) {
    const n = get(k + '.n'); if (!n) { o[k] = { n: 0 }; continue; } const d = get(k + '.d'), north = get(k + '.north'), t = d.length / 2, at = new Uint32Array(n.length + 1), p = new Float32Array(t), box = new Float32Array(n.length * 4); let x = 0, z = 0, q = 0; const step = i => { const u = d[i] | d[t + i] << 8; return u >> 1 ^ -(u & 1); };
    for (let i = 0; i < n.length; i++) { at[i + 1] = at[i] + n[i]; let a = 1e9, c = 1e9, e = -1e9, g = -1e9; for (let j = 0; j < n[i]; j++) { x = x + step(q) << 16 >> 16; z = z + step(q + 1) << 16 >> 16; /* Half-metre steps wrap every 32.768 km. La Garriga is in the next band north. */ const X = x * f.step, Z = (z - (north?.[q / 2] ?? 0) * 65536) * f.step; p[q++] = X; p[q++] = Z; if (X < a) a = X; if (X > e) e = X; if (Z < c) c = Z; if (Z > g) g = Z; } box.set([a, c, e, g], i * 4); }
    o[k] = { n: n.length, at, p, c: get(k + '.c'), h: get(k + '.h'), box };
  } return o;
}

/** Heights every 8 m from tools/land.py, eased to 32 m, for the shade of the hills and their lines. */
async function heights(base) {
  const f = await load(base, 'land'), b = await bytes(f.h, 'deflate'), q = new Uint16Array(b.buffer), { nx, nz, step, x0, z0 } = f, K = 4, mx = Math.ceil(nx / K), mz = Math.ceil(nz / K), s = new Float32Array(mx * mz), c = new Uint16Array(mx * mz); for (let k = 1; k < q.length; k++) q[k] += q[k % nx ? k - 1 : k - nx];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = (j / K | 0) * mx + (i / K | 0); s[k] += q[j * nx + i] / 64 - 20; c[k]++; } for (let k = 0; k < s.length; k++) s[k] /= c[k];
  const e = s.slice(); for (let j = 1; j < mz - 1; j++) for (let i = 1; i < mx - 1; i++) { const k = j * mx + i; e[k] = (s[k] * 4 + s[k - 1] + s[k + 1] + s[k - mx] + s[k + mx]) / 8; }
  const D = step * K, ox = x0 + D / 2 - step / 2, oz = z0 + D / 2 - step / 2; const f0 = (x, z) => { const u = Math.max(0, Math.min(mx - 1.001, (x - ox) / D)), v = Math.max(0, Math.min(mz - 1.001, (z - oz) / D)), i = u | 0, j = v | 0, p = u - i, r = v - j, k = j * mx + i; return (e[k] * (1 - p) + e[k + 1] * p) * (1 - r) + (e[k + mx] * (1 - p) + e[k + mx + 1] * p) * r; }; /** How much is known of the hills here: 1 inside, 0 beyond the rim. */ f0.sure = (x, z) => Math.max(0, Math.min(1, Math.min(x - ox, z - oz, ox + mx * D - x, oz + mz * D - z) / 700)); return f0;
}

/** Metres of shadow to a metre of height, no house counting as taller than TALL; it falls between south and south-east, so that it shows on both kinds of Eixample street. */
const SHADE = .5, TALL = 60, FALL = [.42, .9];
/** The houses with what makes a city of them: the shadow of each on the ground and on the lower ones, its roof in the colour of its age, a bright edge towards the light. Low roofs, mostly the yards inside the blocks, come first and lie in the shadow of the others. */
function houses(g, k, C, level, over, trace) {
  const S = F.house, low = [], high = []; for (let i = 0; i < S.n;) { let e = i + 1; while (e < S.n && S.c[e] & 1) e++; if (over(S, i)) (S.h[i] < 7 ? low : high).push([i, e]); i = e; } high.sort((a, b) => S.h[a[0]] - S.h[b[0]]);
  const roofs = L => { g.beginPath(); for (const [i, e] of L) for (let r = i; r < e; r++) trace(S, r); }, edges = (L, f) => { for (const [i, e] of L) for (let r = i; r < e; r++) { const P = S.p, a = S.at[r], n = S.at[r + 1] - a; let turn = 0; for (let j = 0; j < n; j++) { const p = (a + j) * 2, q = (a + (j + 1) % n) * 2; turn += P[p] * P[q + 1] - P[q] * P[p + 1]; } const way = (turn > 0 ? 1 : -1) * (r > i ? -1 : 1); for (let j = 0; j < n; j++) { const p = (a + j) * 2, q = (a + (j + 1) % n) * 2; f(P[p], P[p + 1], P[q], P[q + 1], way, S.h[i]); } } };
  const shade = (L, from) => { g.beginPath(); edges(L, (ax, az, bx, bz, way, h) => { const l = Math.max(0, Math.min(TALL, h) - from) * SHADE, x = FALL[0] * l, z = FALL[1] * l; if ((bx - ax) * z - (bz - az) * x > 0) { g.moveTo(ax, az); g.lineTo(bx, bz); g.lineTo(bx + x, bz + z); g.lineTo(ax + x, az + z); } else { g.moveTo(bx, bz); g.lineTo(ax, az); g.lineTo(ax + x, az + z); g.lineTo(bx + x, bz + z); } }); g.fillStyle = C.shade; g.fill(); };
  const far = () => { const P = S.p; g.beginPath(); for (const [i] of high) { const l = Math.min(TALL, S.h[i]) * SHADE, x = FALL[0] * l, z = FALL[1] * l; let j = S.at[i]; g.moveTo(P[j * 2] + x, P[j * 2 + 1] + z); for (j++; j < S.at[i + 1]; j++) g.lineTo(P[j * 2] + x, P[j * 2 + 1] + z); } g.fillStyle = C.shade; g.fill(); }; // at a distance the roof itself, moved, will do
  if (level >= 0) shade(low.concat(high), 0); else if (level === -1) far(); roofs(low); g.fillStyle = C.yard; g.fill('evenodd'); if (level >= 0) { g.save(); g.clip('evenodd'); shade(high, 4); g.restore(); }
  for (const [from, to] of [[0, 26], [26, 999]]) { const L = high.filter(([i]) => S.h[i] >= from && S.h[i] < to); if (!L.length) continue; if (from && level >= 0) shade(L, 20); for (let t = 0; t < 3; t++) { roofs(L.filter(([i]) => S.c[i] >> 1 === t)); g.fillStyle = C.roofs[t]; g.fill('evenodd'); } if (level < 0) continue; for (const [col, lit] of [[C.rim, false], [C.lit, true]]) { g.beginPath(); edges(L, (ax, az, bx, bz, way) => { if (((bz - az) * FALL[0] - (bx - ax) * FALL[1]) * way < 0 === lit) { g.moveTo(ax, az); g.lineTo(bx, bz); } }); g.strokeStyle = col; g.lineWidth = .8 * dpr / 2 / k; g.stroke(); } }
}
/** Crowns of trees with a lit side; at a distance one dab for each. */
function trees(g, k, C, level, over) {
  const S = F.tree; for (const [col, r, o] of [[C.shade, 2.7, 1.5], [C.tree, 2.7, 0], [C.treeLit, 1.6, -.6]]) { if (level < 1 && col !== C.tree) continue; g.beginPath(); for (let i = 0; i < S.n; i++) { if (!over(S, i)) continue; for (let j = S.at[i]; j < S.at[i + 1]; j++) { const x = S.p[j * 2] + o * FALL[0], z = S.p[j * 2 + 1] + o * FALL[1], q = r * (.8 + (j * 7 % 5) * .1); if (level < 0) g.rect(x - q, z - q, q * 2, q * 2); else { g.moveTo(x + q, z); g.arc(x, z, q, 0, 7); } } } g.fillStyle = col; g.fill(); }
}

const HOW = { 9: 'sea', 8: 'sea', 10: 'sand', 7: 'wood', 6: 'green', 5: 'field', 4: 'field', 3: 'green', 2: 'field' };
const NAV_DAY = { ...DAY, land: '#e7ecf1', yard: '#e6e9ed', green: '#c4e6cc', wood: '#a5d6b3', field: '#e1ecdc', gravel: '#ebece6', sea: '#90cdeb', street: '#ffffff', edge: '#cdd5de', big: '#fff3c1', bigEdge: '#e6c482', ring: '#ffd68a', walk: '#fafafa', bike: '#46a58c', steps: '#b6bec7', arrow: '#748395', tree: '#a4cead', building: '#d3dce6' };
const NAV_NIGHT = { ...NIGHT, land: '#1e2939', green: '#1c403c', wood: '#194438', field: '#253935', gravel: '#273545', sea: '#0d233e', street: '#475a70', edge: '#182432', big: '#7d796e', bigEdge: '#273647', ring: '#a7875b', walk: '#394e62', bike: '#4aa494', arrow: '#9eafc4', tree: '#315b4c', building: '#2d3c51' };

function paint(level, tx, tz, night, navigation) {
  const k = 2 ** level, m = SIZE / k, x0 = tx * m, z0 = tz * m, C = navigation ? (night ? NAV_NIGHT : NAV_DAY) : (night ? NIGHT : DAY), cv = new OffscreenCanvas(SIZE, SIZE), g = cv.getContext('2d'), pad = Math.max(14 * dpr / k, TALL * SHADE), a = x0 - pad, b = z0 - pad, c = x0 + m + pad, d = z0 + m + pad;
  g.fillStyle = C.land; g.fillRect(0, 0, SIZE, SIZE); g.setTransform(k, 0, 0, k, -x0 * k, -z0 * k); g.lineJoin = 'round'; g.lineCap = 'round';
  const over = (S, i) => { const o = i * 4, q = S.box; return q[o] < c && q[o + 2] > a && q[o + 1] < d && q[o + 3] > b; }, trace = (S, i, shut) => { const p = S.p, e = S.at[i + 1] * 2; let j = S.at[i] * 2; g.moveTo(p[j], p[j + 1]); for (j += 2; j < e; j += 2) g.lineTo(p[j], p[j + 1]); if (shut) g.closePath(); };
  const seam = col => { g.fill(); g.strokeStyle = col; g.lineWidth = .8 / k; g.stroke(); }; // tiles of ground meet without a hair of light between them
  if (F) {
    const S = F.far; for (const h of [2, 3, 4, 5, 6, 7, 8, 9, 10]) for (let i = 0; i < S.n;) { if ((S.c[i] & 15) !== h) { i++; continue; } const from = i; let any = over(S, i); i++; while (i < S.n && S.c[i] & 16) i++; if (!any) continue; g.beginPath(); for (let q = from; q < i; q++) trace(S, q, true); g.fillStyle = C[HOW[h]]; g.fill('evenodd'); }
    for (const [h, col] of [[2, C.gravel], [1, C.green], [3, C.sand]]) { if (level < -4 && h === 2) continue; g.beginPath(); for (let i = 0; i < F.land.n; i++) if (F.land.c[i] === h && over(F.land, i)) trace(F.land, i, true); g.fillStyle = col; seam(col); }
    g.beginPath(); for (let i = 0; i < F.water.n; i++) if (over(F.water, i)) trace(F.water, i, true); g.fillStyle = C.sea; seam(C.sea);
  }
  if (!navigation && L) hills(g, k, x0, z0, m, C, night, level);
  if (navigation && F && k >= dpr * .8) {
    g.beginPath();
    for (let i = 0; i < F.house.n; i++) if (over(F.house, i)) trace(F.house, i, true);
    g.fillStyle = C.building;
    g.fill('evenodd');
  }
  if (!navigation && F && level >= -2 && level < 0) houses(g, k, C, level, over, trace);
  if (F && level >= -1) { g.strokeStyle = C.steps; g.lineWidth = Math.max(1.6, 1.1 * dpr / k); if (level >= 0) g.setLineDash([.7, .9]); g.lineCap = 'butt'; g.beginPath(); for (let i = 0; i < F.steps.n; i++) if (over(F.steps, i)) trace(F.steps, i); g.stroke(); g.setLineDash([]); g.lineCap = 'round'; g.strokeStyle = C.walk; g.lineWidth = Math.max(1.5, dpr / k); g.beginPath(); for (let i = 0; i < F.walk.n; i++) if (over(F.walk, i)) trace(F.walk, i); g.stroke(); }
  if (F) { const S = F.farroad; for (const h of [3, 2, 1, 0]) { if (h > 2 && level < -4) continue; g.beginPath(); for (let i = 0; i < S.n; i++) if (S.c[i] === h && over(S, i)) { const o = S.at[i] * 2, u = S.p[o], v = S.p[o + 1], B = F.bounds; if (u > B[0] && u < B[2] && v > B[1] && v < B[3] && W.nearest(u, v, 30)?.d < 30) continue; trace(S, i); } g.strokeStyle = h ? C.street : C.ring; g.lineWidth = Math.max([16, 12, 9, 8][h], [2.4, 1.7, 1.1, .8][h] * dpr / k); g.stroke(); } }
  // streets: small ones first, each kind with its rim, so that crossings stay open
  const sets = new Map(), X = W.xy; for (let e = 0; e < W.n; e++) { const o = e * 4, q = N.box; if (!(q[o] < c && q[o + 2] > a && q[o + 1] < d && q[o + 3] > b)) continue; const r = W.rank[e]; if (navigation && ((k < dpr * .2 && r > 5) || (k < dpr * .55 && r > 7))) continue; if (level < -3 && r > 5 || level < -4 && r > 3 || level < -5 && r > 2) continue; const h = r === 0 ? 5 : r === 1 ? 4 : r <= 3 ? 3 : r <= 5 ? 2 : r === 6 || r === 7 ? 1 : 0, w = Math.max(W.w[e] * (r > 9 ? .8 : 1), (navigation ? [1.1, 1.7, 2.6, 4.2, 5.6, 6.4] : [1.1, .9, 1, 1.7, 2.4, 2.6])[h] * (level < -3 ? .7 : 1) * dpr / k), key = h * 1000 + Math.round(w * k * 2) / 2; let L = sets.get(key); if (!L) sets.set(key, L = { h, w, E: [] }); L.E.push(e); }
  const all = [...sets.values()].sort((p, q) => p.h - q.h), run = S => { g.beginPath(); for (const e of S.E) { let j = W.at[e] * 2; const t = W.at[e + 1] * 2; g.moveTo(X[j], X[j + 1]); for (j += 2; j < t; j += 2) g.lineTo(X[j], X[j + 1]); } };
  if (level >= -3) for (const S of all) { if (!S.h && level < 0) continue; g.strokeStyle = S.h > 3 ? C.bigEdge : C.edge; g.lineWidth = S.w + (night ? 1.4 : 1.1) * dpr / k; run(S); g.stroke(); } for (const S of all) { g.strokeStyle = [C.walk, C.street, C.street, C.street, C.big, C.ring][S.h]; g.lineWidth = S.w; run(S); g.stroke(); }
  if (!navigation && F && level >= 0) houses(g, k, C, level, over, trace); // near by they stand on the drawn streets, which are seldom as wide as the real ones
  if (F && (navigation ? k >= dpr * 2 : level >= -1)) trees(g, k, C, navigation ? 0 : level, over);
  if (F && (navigation ? k >= dpr * .4 : level >= -3)) { const S = F.bike; g.strokeStyle = C.bike; g.lineWidth = Math.max(level >= 1 ? 1.5 : 0, (level > -2 ? 1.3 : .9) * dpr / k); g.globalAlpha = level > -2 ? .9 : .7; g.beginPath(); for (let i = 0; i < S.n; i++) if (over(S, i)) trace(S, i); g.stroke(); g.globalAlpha = 1; }
  if (level >= 1) { g.strokeStyle = C.arrow; g.lineWidth = 1.1 * dpr / k; const o = {}, u = 3.1 * dpr / k; g.beginPath(); for (const S of all) for (const e of S.E) { if (!W.one[e] || W.rank[e] > 7 || W.len[e] < 18) continue; const n = Math.max(1, Math.round(W.len[e] * k / (105 * dpr))); for (let i = 0; i < n; i++) { const s = W.len[e] * (i + .5) / n; W.point(e, s, o); const x = o.x, z = o.z; W.point(e, s + 2, o); const l = Math.hypot(o.x - x, o.z - z) || 1, p = (o.x - x) / l * u, q = (o.z - z) / l * u; g.moveTo(x - p, z - q); g.lineTo(x + p, z + q); g.moveTo(x + p * .1 - q * .7, z + q * .1 + p * .7); g.lineTo(x + p, z + q); g.lineTo(x + p * .1 + q * .7, z + q * .1 - p * .7); } } g.stroke(); }
  return cv.transferToImageBitmap();
}

/** Light from the north-west on the slopes, and a thin line for every so many metres of height. */
function hills(g, k, x0, z0, m, C, night, level) {
  const n = 64, h = new Float32Array((n + 3) * (n + 3)), s = m / n, w = n + 3; let lo = 1e9, hi = -1e9; for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const v = h[j * w + i] = L(x0 + (i - 1) * s, z0 + (j - 1) * s); if (v < lo) lo = v; if (v > hi) hi = v; } if (hi - lo < 3) return;
  const c = new OffscreenCanvas(n + 2, n + 2), q = c.getContext('2d'), I = q.createImageData(n + 2, n + 2); for (let j = 0; j < n + 2; j++) for (let i = 0; i < n + 2; i++) { const o = j * w + i, dx = (h[o + 1] - h[o]) / s, dz = (h[o + w] - h[o]) / s, v = Math.max(-1, Math.min(1, (dx + dz) * 1.9)), p = (j * (n + 2) + i) * 4, t = v > 0 ? 255 : 0; I.data[p] = I.data[p + 1] = t; I.data[p + 2] = t ? 235 : 30; I.data[p + 3] = L.sure(x0 + (i - .5) * s, z0 + (j - .5) * s) * Math.abs(v) * (v > 0 ? night ? 34 : 105 : night ? 120 : 74); } // slopes that fall towards the light rise to the south-east
  q.putImageData(I, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(c, x0 - s / 2, z0 - s / 2, (n + 2) * s, (n + 2) * s);
  const by = level >= 0 ? 10 : level >= -2 ? 20 : level >= -4 ? 50 : 100; for (let y = Math.ceil(lo / by) * by; y <= hi; y += by) { if (y < 10) continue; const five = y % (by * 5) === 0; g.beginPath(); for (let j = 1; j <= n; j++) for (let i = 1; i <= n; i++) { const o = j * w + i, A = h[o], B = h[o + 1], D = h[o + w], E = h[o + w + 1], P = [], X = x0 + (i - 1) * s, Z = z0 + (j - 1) * s; if (Math.min(A, B, D, E) > y || Math.max(A, B, D, E) <= y || !L.sure(X, Z) || !L.sure(X + s, Z + s)) continue; if (A > y !== B > y) P.push(X + (y - A) / (B - A) * s, Z); if (B > y !== E > y) P.push(X + s, Z + (y - B) / (E - B) * s); if (D > y !== E > y) P.push(X + (y - D) / (E - D) * s, Z + s); if (A > y !== D > y) P.push(X, Z + (y - A) / (D - A) * s); for (let t = 0; t + 3 < P.length; t += 4) { g.moveTo(P[t], P[t + 1]); g.lineTo(P[t + 2], P[t + 3]); } } g.strokeStyle = `rgba(${C.line},${five ? .42 : .22})`; g.lineWidth = (five ? .9 : .6) * dpr / k; g.stroke(); }
}

const DO = {
  async start({ base, graph, density, hoods }) {
    dpr = density; W = new Ways(graph); N = new Names(W, hoods); postMessage({ is: 'ways' });
    const [f, l] = await Promise.allSettled([drawn(base), heights(base)]); if (f.status === 'fulfilled') F = f.value; else console.warn('map: no drawing of the city', f.reason); if (l.status === 'fulfilled') { L = l.value; W.climbs(L); } postMessage({ is: 'ready', map: !!F, land: !!L });
  },
  tile({ key, level, x, z, night, navigation }) { const t = performance.now(), picture = paint(level, x, z, night, navigation); postMessage({ is: 'tile', key, picture, density: dpr, ms: performance.now() - t }, [picture]); },
  density({ density }) { dpr = density; },
  way({ id, from, to, mode, heading }) { postMessage({ is: 'way', id, way: W.find(from, to, mode, heading) }); },
  names({ id, box, k, most, big }) { postMessage({ is: 'names', id, list: N.choose(box, k, dpr, most, big) }); },
  places({ base, list }) { known = this.learn(base, list); },
  async learn(base, list) { let shops = null; try { shops = await load(base, 'shopnames'); } catch { /* the streets and sights are still found */ } index(W, list, shops); },
  async search({ id, text, x, z }) { await known; postMessage({ is: 'search', id, list: search(text, x, z) }); },
};
onmessage = e => { const d = e.data; Promise.resolve().then(() => DO[d.do](d)).catch(err => { console.error('map worker', d.do, err); if (d.id !== undefined) postMessage({ is: d.do, id: d.id, list: [], way: null }); if (d.do === 'tile') postMessage({ is: 'tile', key: d.key, picture: null }); }); };
