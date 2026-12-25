export const C = window.Cesium;
export const feed = async (name, params = {}) => { const r = await fetch(`/api/${name}?${new URLSearchParams(params)}`), j = await r.json(); if (!r.ok) throw new Error(j.error); return j.data; };
export const send = async (name, body = {}) => { const r = await fetch('/api/' + name, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), j = await r.json(); if (!r.ok) throw new Error(j.error); return j; };
export const ago = t => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
export const n0 = v => Math.round(v).toLocaleString('en');
export const deg = C.Math.toDegrees, rad = C.Math.toRadians;
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
