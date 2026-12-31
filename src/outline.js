// Which cells of 512 m stand built round the rider. The horizon hides what it has there, and draws everything else. No three.js and no page here.
import { project, SOUTH, WEST, NORTH, EAST } from './city.js';
import { CELL, cellOf } from './pack.js';
/** x0, z0, x1, z1 of the city. */
export const RIDE = [...project(NORTH, WEST), ...project(SOUTH, EAST)];
/** The part of the horizon that is drawn in detail, x0, z0, x1, z1, and how many dots its map is wide. FINE in tools/horizon.py must say the same. */
export const FINE = [-10400, -35700, 12600, 8300], FINE_W = 4096;
export const HORIZON = [-14000, -39000, 15000, 11000];
/** How many rows a map of that box has when it is w dots wide: by fours, as packed pictures want it (squeeze.js), so the last rows reach a little past the box. */
export const rowsOf = (box, w) => Math.ceil((box[3] - box[1]) * w / (box[2] - box[0]) / 4) * 4;
export const SPAN = 144, PATCH = 16;
const squares = (SPAN * PATCH) ** 2;
export const COVER_AND_READY = new Uint8Array(squares + SPAN * SPAN);
/** One byte for each cell centred on the city origin: 255 where it stands. The shaders of the horizon read the same bytes. */
export const READY = COVER_AND_READY.subarray(squares), slot = (cx, cz) => (cz + SPAN / 2) * SPAN + cx + SPAN / 2;
export const isReady = (x, z) => { const cx = cellOf(x), cz = cellOf(z); return cx >= -SPAN / 2 && cz >= -SPAN / 2 && cx < SPAN / 2 && cz < SPAN / 2 && READY[slot(cx, cz)] > 0; };
/** The same in squares of 32 m, for the ground alone: 255 where the game's own ground or water fills the whole square. Where it does not, at the edge of the city, the horizon's ground goes on below it. */
export const COVER = COVER_AND_READY.subarray(0, squares);
export function cover(cx, cz, a) { const w = SPAN * PATCH, x = (cx + SPAN / 2) * PATCH, y = (cz + SPAN / 2) * PATCH; for (let j = 0; j < PATCH; j++) if (a) COVER.set(a.subarray(j * PATCH, (j + 1) * PATCH), (y + j) * w + x); else COVER.fill(0, (y + j) * w + x, (y + j) * w + x + PATCH); }
/** Metres to the nearest ground that does not stand, up to 1100; below 0 outside. */
export const rimAt = (x, z) => { if (!isReady(x, z)) return -1; let d = 1100; const a = cellOf(x), b = cellOf(z); for (let i = a - 2; i <= a + 2; i++) for (let j = b - 2; j <= b + 2; j++) if (!READY[slot(i, j)]) d = Math.min(d, Math.hypot(Math.max(i * CELL - x, 0, x - (i + 1) * CELL), Math.max(j * CELL - z, 0, z - (j + 1) * CELL))); return d; };
