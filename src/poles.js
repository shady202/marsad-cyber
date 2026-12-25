// Web maps stop at 85 degrees. Carry the picture's own colours on from that edge to the pole, so no seam or disc shows.
import { C } from './util.js';
const W = 1024, H = 64, EDGE = 85;
async function cap(url, north) {
  const bits = await Promise.all(Array.from({ length: 8 }, async (_, x) => { const r = await fetch(url.replace('{z}', 3).replace('{y}', north ? 0 : 7).replace('{x}', x)); if (!r.ok) throw new Error(r.status); return createImageBitmap(await r.blob()); }));
  const strip = Object.assign(document.createElement('canvas'), { width: W, height: 1 }), s = strip.getContext('2d', { willReadFrequently: true });
  bits.forEach((b, i) => s.drawImage(b, 0, north ? 0 : b.height - 2, b.width, 2, i * W / 8, 0, W / 8, 1));
  const edge = s.getImageData(0, 0, W, 1).data, out = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = out.getContext('2d'), img = g.createImageData(W, H);
  const sums = [0, 1, 2].map(c => { const a = new Float64Array(3 * W + 1); for (let i = 0; i < 3 * W; i++) a[i + 1] = a[i] + edge[(i % W) * 4 + c]; return a; });
  for (let k = 0; k < H; k++) { // k = 0 at the edge; the colours blend over a wider and wider arc until they are all one at the pole
    const half = Math.min(W / 2, Math.round((k / (H - 1)) ** 1.5 * W / 2)), y = north ? H - 1 - k : k;
    for (let x = 0; x < W; x++) { const p = (y * W + x) * 4, a = W + x - half, b = W + x + half + (half < W / 2 ? 1 : 0); for (let c = 0; c < 3; c++) img.data[p + c] = (sums[c][b] - sums[c][a]) / (b - a); img.data[p + 3] = 255; }
  }
  g.putImageData(img, 0, 0); return C.SingleTileImageryProvider.fromUrl(out.toDataURL('image/png'), { rectangle: C.Rectangle.fromDegrees(-180, north ? EDGE : -90, 180, north ? 90 : -EDGE) });
}
export async function poles(layers, over, look) { // adds both caps right above one map layer, drawn the same way
  const got = await Promise.all([true, false].map(n => cap(over.imageryProvider.url, n)));
  return got.map(p => { const l = new C.ImageryLayer(p, look); layers.add(l, layers.indexOf(over) + 1); return l; });
}
