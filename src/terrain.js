// Hills and mountains for the whole Earth, poles included.
// Esri's heights are a square web map that ends at 85 degrees, which left a hole at each pole. This lays them on a map that reaches 90,
// and asks for no heights at all from far away, where they cannot be seen.
import Lerc from 'lerc'; import { C } from './util.js';
const URL = 'https://elevation3d.arcgis.com/arcgis/rest/services/WorldElevation3D/Terrain3D/ImageServer/tile/', N = 64, FLAT = 7, DEEPEST = 15, TOP = 85.0511;
const held = new Map();
function load(z, y, x) { // one Esri tile, or null where there is none
  const key = `${z}/${y}/${x}`; let t = held.get(key);
  if (t) { held.delete(key); held.set(key, t); return t; }
  t = fetch(URL + key).then(async r => { if (r.status === 404) return null; if (!r.ok) throw new Error(r.status); const d = Lerc.decode(await r.arrayBuffer()); return { w: d.width, h: d.height, px: d.pixels[0] }; });
  held.set(key, t); t.catch(() => held.delete(key)); if (held.size > 200) held.delete(held.keys().next().value);
  return t;
}
async function best(z, y, x) { // where the detailed tile is missing, a coarser one covers the same ground
  for (let up = 0; z - up >= 0 && up < 6; up++) { const t = await load(z - up, y >> up, x >> up); if (t) return { ...t, z: z - up, y: y >> up, x: x >> up }; }
  return null;
}
const row = (lat, z) => { const s = Math.sin(Math.max(-TOP, Math.min(TOP, lat)) * Math.PI / 180); return (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 2 ** z; };
const sane = v => v > -1000 && v < 9000 ? v : 0;
// Every second level is enough detail for this grid, and means half the round trips.
const zoom = level => Math.min(DEEPEST, level - (level + 1) % 2);
export async function heights(x, y, level) { const out = new Float32Array(N * N); if (level >= FLAT) try { await fill(out, x, y, level); } catch { out.fill(0); } return out; } // flat ground beats no ground
async function fill(out, x, y, level) {
  const size = 180 / 2 ** level, west = -180 + x * size, north = 90 - y * size; if (north - size >= TOP || north <= -TOP) return;
  const z = zoom(level), all = 2 ** z, last = all - 1, col = (west + 180) / 360 * all, wide = size / 360 * all, tx = Math.min(last, Math.floor(col + 1e-9));
  const from = Math.max(0, Math.min(last, Math.floor(row(north, z) + 1e-9))), to = Math.max(0, Math.min(last, Math.floor(row(north - size, z) - 1e-9))), got = [];
  got.push(...await Promise.all(Array.from({ length: to - from + 1 }, (_, i) => best(z, from + i, tx))));
  for (let j = 0; j < N; j++) {
    const r = row(north - size * j / (N - 1), z), t = got[Math.max(0, Math.min(got.length - 1, Math.floor(r) - from))]; if (!t) continue;
    const k = 2 ** (t.z - z), fy = Math.max(0, Math.min(1, r * k - t.y)) * (t.h - 1), y0 = Math.min(t.h - 2, Math.floor(fy)), v = fy - y0;
    for (let i = 0; i < N; i++) {
      const fx = Math.max(0, Math.min(1, (col + wide * i / (N - 1)) * k - t.x)) * (t.w - 1), x0 = Math.min(t.w - 2, Math.floor(fx)), u = fx - x0, a = y0 * t.w + x0, b = a + t.w;
      out[j * N + i] = (sane(t.px[a]) * (1 - u) + sane(t.px[a + 1]) * u) * (1 - v) + (sane(t.px[b]) * (1 - u) + sane(t.px[b + 1]) * u) * v;
    }
  }
}
export const terrain = () => new C.CustomHeightmapTerrainProvider({ width: N, height: N, callback: heights, credit: 'Heights: Esri' });

// Height of the ground at one place, never below sea level.
export async function elevation(lat, lon) {
  const n = 2 ** 11, fx = (lon + 180) / 360 * n, fy = row(lat, 11), t = await best(11, Math.min(n - 1, Math.floor(fy)), Math.min(n - 1, Math.floor(fx))).catch(() => null); if (!t) return 0;
  const k = 2 ** (t.z - 11); return Math.max(0, sane(t.px[Math.round((fy * k - t.y) * (t.h - 1)) * t.w + Math.round((fx * k - t.x) * (t.w - 1))]));
}

// Fetch the destination's tiles while the camera is still on its way.
export function ahead(urls, lat, lon, range, pixels) {
  if (Math.abs(lat) > 84) return; const cos = Math.cos(lat * Math.PI / 180), z = Math.max(2, Math.min(18, Math.floor(Math.log2(156543 * cos * pixels / (1.155 * range))))), all = 2 ** z, x = Math.floor((lon + 180) / 360 * all), y = Math.floor(row(lat, z));
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const ty = y + dy, tx = (x + dx + all) % all; if (ty >= 0 && ty < all) for (const u of urls) fetch(u.replace('{z}', z).replace('{y}', ty).replace('{x}', tx)).then(r => r.arrayBuffer()).catch(() => {}); }
  for (let k = zoom(FLAT); k <= Math.min(DEEPEST, z); k += 2) { const n = 2 ** k; best(k, Math.max(0, Math.min(n - 1, Math.floor(row(lat, k)))), Math.min(n - 1, Math.floor((lon + 180) / 360 * n))).catch(() => {}); }
}
