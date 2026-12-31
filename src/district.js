// Which quarter of Barcelona a place is in, for the whole municipality: styles, crowds and clutter go by it. The names are explained in docs/BARCELONA.md.
// The answer comes from a grid of 16 m, public/data/districts.json, made by tools/districts.py from the city's official neighbourhoods. The file is asked for as soon as this module is
// loaded; whoever places things for good waits for districtsReady. Until then, and without the file, a few points in the middle of town must do: a place belongs to the nearest.
import { project } from './city.js';
const AT = {
  eixample_dreta: [[41.3935, 2.1690], [41.3955, 2.1720], [41.3975, 2.1680], [41.3925, 2.1755], [41.3990, 2.1660], [41.3900, 2.1725]], eixample_esquerra: [[41.3870, 2.1600], [41.3890, 2.1560], [41.3850, 2.1550], [41.3905, 2.1520], [41.3895, 2.1625], [41.3830, 2.1510], [41.3870, 2.1480]],
  passeig: [[41.3890, 2.1680], [41.3915, 2.1650], [41.3940, 2.1615], [41.3960, 2.1590], [41.3905, 2.1637], [41.3930, 2.1600]], santantoni: [[41.3800, 2.1620], [41.3780, 2.1600], [41.3815, 2.1590], [41.3770, 2.1640], [41.3835, 2.1625]],
  sagrada: [[41.4035, 2.1745], [41.4060, 2.1720], [41.4020, 2.1780], [41.4070, 2.1780], [41.4040, 2.1700], [41.4090, 2.1750]], fortpienc: [[41.3960, 2.1810], [41.3985, 2.1830], [41.3940, 2.1790], [41.4000, 2.1800]], gracia: [[41.4020, 2.1570], [41.4000, 2.1590], [41.4045, 2.1550], [41.4060, 2.1600], [41.4030, 2.1620], [41.4100, 2.1560], [41.3985, 2.1560]],
  gotic: [[41.3830, 2.1765], [41.3845, 2.1750], [41.3810, 2.1775], [41.3850, 2.1725]], raval: [[41.3800, 2.1700], [41.3820, 2.1680], [41.3780, 2.1720], [41.3830, 2.1700], [41.3770, 2.1690], [41.3845, 2.1670]], born: [[41.3850, 2.1810], [41.3870, 2.1790], [41.3835, 2.1820], [41.3885, 2.1775]],
  barceloneta: [[41.3800, 2.1890], [41.3785, 2.1900], [41.3815, 2.1900], [41.3770, 2.1890]], portvell: [[41.3760, 2.1800], [41.3780, 2.1830], [41.3690, 2.1860], [41.3730, 2.1870]], vilaolimpica: [[41.3895, 2.1960], [41.3910, 2.1990], [41.3870, 2.1960]], ciutadella: [[41.3880, 2.1870], [41.3895, 2.1840], [41.3860, 2.1880]],
  poblenou: [[41.4010, 2.2010], [41.3985, 2.2040], [41.4030, 2.2050], [41.3970, 2.1990]], glories: [[41.4035, 2.1890], [41.4030, 2.1930], [41.4000, 2.1920], [41.3990, 2.1880]], poblesec: [[41.3740, 2.1640], [41.3725, 2.1670], [41.3755, 2.1610], [41.3745, 2.1700]],
  montjuic: [[41.3690, 2.1600], [41.3670, 2.1530], [41.3700, 2.1500], [41.3660, 2.1660], [41.3690, 2.1700]], hostafrancs: [[41.3750, 2.1440], [41.3740, 2.1400], [41.3760, 2.1420]], sants: [[41.3770, 2.1370], [41.3790, 2.1390], [41.3800, 2.1420], [41.3760, 2.1355]],
};
const PTS = Object.entries(AT).flatMap(([id, L]) => L.map(([a, b]) => [...project(a, b), id]));
const HERE = import.meta.url; // on a line of its own, or the build takes the file along a second time
let G = null;
function open(f) {
  const g = new Uint8Array(f.w * f.h); let at = 0; for (const [, c, n] of f.runs.matchAll(/([A-Za-z])(\d*)/g)) { const k = c.charCodeAt(0), e = at + (+n || 1); g.fill(k < 91 ? k - 65 : k - 71, at, e); at = e; }
  if (at !== g.length) throw new Error(`districts.json: ${at} cells, not ${g.length}`); G = { ...f, g };
}
export function district(x, z) {
  // The old thermal town and the garden villas along El Passeig. The Congost industrial estates lie to the south.
  if (z < -31232) {
    if (z > -32200 && x < 9550) return 'zonafranca';
    if (x < 9230 || x > 10400) return 'collserola';
    return z > -32960 && x > 9740 ? 'pedralbes' : 'sarria';
  }
  if (z < -9750) return z < -18100 && z > -24100 ? 'zonafranca' : 'santandreu';
  if (G) { const i = Math.floor((x - G.x0) / G.cell), j = Math.floor((z - G.z0) / G.cell); return G.names[G.g[Math.max(0, Math.min(G.h - 1, j)) * G.w + Math.max(0, Math.min(G.w - 1, i))]]; }
  let b = '', bd = 1e12; for (const q of PTS) { const d = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (d < bd) { bd = d; b = q[2]; } } return b;
}
/** Resolves to true when the grid is there, to false when the stand-in stays. Never fails. */
export const districtsReady = (async () => {
  try {
    if (typeof window === 'undefined' && typeof process !== 'undefined') open(JSON.parse(process.getBuiltinModule('node:fs').readFileSync(new URL('../public/data/districts.json', HERE), 'utf8'))); // the node tools
    else { const r = await fetch('./data/districts.json'); if (!r.ok) throw new Error(r.status); open(await r.json()); }
    return true;
  } catch (e) { console.warn('no districts.json, the stand-in is used:', String(e.message ?? e)); return false; }
})();
