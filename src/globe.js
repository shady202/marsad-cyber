// The globe: a darkened Earth so the attacks stand out, terrain, camera, and staying smooth.
import { C, deg, rad, feed, calm } from './util.js'; import { terrain, ahead, elevation } from './terrain.js'; import { poles } from './poles.js';
export const G = { viewer: null }; let S, scene, camera, esri, labels, caps = [];
const css = C.Color.fromCssColorString, FAR = { brightness: .4, saturation: .3, contrast: 1.15 }, NEAR = { brightness: .6, saturation: .55, contrast: 1.08 };
const addTiles = (url, credit, maximumLevel, o) => { const l = new C.ImageryLayer(new C.UrlTemplateImageryProvider({ url, credit, maximumLevel }), o); G.viewer.imageryLayers.add(l); return l; };
export const hint = (t, ms = 6000) => { S.hint = t; clearTimeout(hint.t); hint.t = setTimeout(() => S.hint = '', ms); };
export async function start(el, store) {
  S = store; C.Ion.defaultAccessToken = '';
  const v = G.viewer = new C.Viewer(el, { terrainProvider: terrain(), baseLayer: false, baseLayerPicker: false, geocoder: false, homeButton: false, sceneModePicker: false, navigationHelpButton: false, animation: false, timeline: false, fullscreenButton: false, infoBox: false, selectionIndicator: false, shouldAnimate: true, msaaSamples: 1 });
  scene = v.scene; camera = v.camera; v.creditDisplay.addStaticCredit(new C.Credit('<a href="https://db-ip.com" target="_blank" rel="noopener">IP Geolocation by DB-IP</a>', true)); v.useBrowserRecommendedResolution = false; quality(0);
  for (const t of ['LEFT_DOUBLE_CLICK', 'LEFT_CLICK']) v.screenSpaceEventHandler.removeInputAction(C.ScreenSpaceEventType[t]);
  const g = scene.globe; g.baseColor = css('#081820'); g.enableLighting = false; g.maximumScreenSpaceError = 1.6; g.showGroundAtmosphere = true; scene.skyAtmosphere.brightnessShift = -.15; scene.fog.enabled = true; scene.highDynamicRange = false; scene.postProcessStages.fxaa.enabled = true;
  scene.screenSpaceCameraController.minimumZoomDistance = 200; scene.screenSpaceCameraController.maximumZoomDistance = 5e7; g.preloadAncestors = false; g.tileCacheSize = 400; C.RequestScheduler.maximumRequestsPerServer = 40; C.RequestScheduler.maximumRequests = 100;
  v.imageryLayers.add(C.ImageryLayer.fromProviderAsync(C.TileMapServiceImageryProvider.fromUrl(C.buildModuleUrl('Assets/Textures/NaturalEarthII')), { ...FAR }));
  const arc = 'https://services.arcgisonline.com/ArcGIS/rest/services/'; esri = addTiles(arc + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', 'Imagery: Esri, Maxar, Earthstar Geographics', 19, { ...FAR });
  labels = addTiles(arc + 'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', 'Labels: Esri', 16, { alpha: .8 }); poles(v.imageryLayers, esri, { ...FAR }).then(l => caps = l, () => {});
  camera.setView({ destination: C.Cartesian3.fromDegrees(S.config.home.lon - 70, 8, 3.4e7) }); scene.preRender.addEventListener(tick); touchpad(); for (const n of ['pointerdown', 'pointerup', 'wheel']) scene.canvas.addEventListener(n, touched, { passive: true }); scene.canvas.addEventListener('pointermove', e => e.buttons && touched(), { passive: true });
  try { S.config = await feed('config'); } catch { hint('The Marsad Cyber server is not answering.'); }
}
// If frames stay slow, draw fewer pixels and drop the glass blur. A step that does not help is undone and retried a minute later.
const STEPS = [1, .8, .62]; let level = 0, prev = 0, sum = 0, frames = 0, slowRuns = 0, before = 0, rest = 0;
function quality(l) { level = l; G.viewer.resolutionScale = Math.min(1.5, devicePixelRatio) / devicePixelRatio * STEPS[l]; document.documentElement.classList.toggle('lite', l > 0); }
function pace(now) { const dt = now - prev; prev = now; if (!rest) rest = now + 8000; if (dt > 500 || now < rest) { sum = frames = slowRuns = before = 0; return; } sum += dt; if (++frames < 10 || sum < 2000) return; const mean = sum / frames; sum = frames = 0;
  if (before) { const helped = mean < before * .9; before = 0; if (!helped) { quality(level - 1); rest = now + 60000; return; } } slowRuns = mean > 25 ? slowRuns + 1 : 0; if (slowRuns > 1 && level < STEPS.length - 1) { slowRuns = 0; before = mean; quality(level + 1); } }
let slow = 0, close = null; const win = new C.Cartesian2(); export const ring = { x: 0, y: 0, r: 0, on: 0 };
// A touchpad pinch arrives as a scroll with Ctrl held, which CesiumJS ignores, and its two-finger scroll comes in tiny steps. Both are turned into ordinary scrolling.
function touchpad() {
  scene.canvas.parentElement.addEventListener('wheel', e => {
    if (!e.isTrusted || e.target !== scene.canvas) return; const pinch = e.ctrlKey, small = e.deltaMode === 0 && Math.abs(e.deltaY) < 50; if (!pinch && !small) return;
    e.preventDefault(); e.stopPropagation(); const by = pinch ? (small ? 7 : 1) : 2;
    scene.canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: Math.max(-160, Math.min(160, e.deltaY * by)), deltaMode: e.deltaMode, clientX: e.clientX, clientY: e.clientY, bubbles: true, cancelable: true }));
  }, { capture: true, passive: false });
}
// Seen from far away, the Earth turns by itself, west to east like the real one. It waits while somebody is using it.
let quiet = 0, speed = 0, turned = 0; const touched = () => { quiet = Math.max(quiet, performance.now() + 10000); };
export const still = () => { quiet = Infinity; };
function turn(h, now) {
  const dt = Math.min(100, now - turned) / 1000; turned = now;
  const busy = calm || now < quiet || h < 1.2e7 || S.hover || (S.card && !S.card.layer); if (now < quiet) speed = 0; // stop at once when somebody takes hold of it
  speed += ((busy ? 0 : 2) - speed) * Math.min(1, dt * 2.5); if (speed > .01) camera.rotate(C.Cartesian3.UNIT_Z, rad(speed * dt));
}
function tick() {
  const h = camera.positionCartographic.height, now = performance.now(); pace(now); turn(h, now); labels.alpha = h > 1.4e7 ? .3 : .8;
  const near = h < 1.2e6; if (near !== close) { close = near; for (const l of [esri, ...caps]) Object.assign(l, near ? NEAR : FAR); }
  const d = C.Cartesian3.magnitude(camera.positionWC), a = Math.asin(Math.min(1, 6378137 / d)), w = scene.canvas.clientWidth, hh = scene.canvas.clientHeight, p = C.SceneTransforms.worldToWindowCoordinates(scene, C.Cartesian3.ZERO, win);
  ring.r = Math.tan(a) * hh / 2 / Math.tan(camera.frustum.fovy / 2); if (p) { ring.x = p.x; ring.y = p.y; } ring.on = p ? C.Math.clamp((Math.hypot(w, hh) * .52 - ring.r) / 120, 0, 1) : 0;
  if (now - slow > 150) { slow = now; const c = centre(), o = S.view, heading = (deg(camera.heading) + 360) % 360; if (c.lat !== o.lat || c.lon !== o.lon || h !== o.h || heading !== o.heading) S.view = { lat: c.lat, lon: c.lon, h, heading }; }
}
export function centre() { const c = scene.canvas, hit = camera.pickEllipsoid(new C.Cartesian2(c.clientWidth / 2, c.clientHeight / 2)), p = hit ? C.Cartographic.fromCartesian(hit) : camera.positionCartographic; return { lat: deg(p.latitude), lon: deg(p.longitude), h: camera.positionCartographic.height }; }
let trip = 0;
export async function flyTo(lat, lon, range = 4e5, pitch = -50, s = 1.6) {
  release(); const mine = trip, ground = range < 2e5 && Math.abs(lat) < 85 ? elevation(lat, lon) : 0; if (range < 1e6) ahead([esri, labels].map(l => l.imageryProvider.url), lat, lon, range, scene.canvas.height);
  const go = (up, s) => mine === trip && camera.flyToBoundingSphere(new C.BoundingSphere(C.Cartesian3.fromDegrees(lon, lat, up), 1), { duration: calm ? 0 : s, offset: new C.HeadingPitchRange(range > 1e6 ? 0 : .3, rad(range > 1e6 ? -88 : pitch), range) });
  const up = ground && await Promise.race([ground, new Promise(r => setTimeout(r, 400, null))]); go(up || 0, s); if (up === null) { const late = await ground; if (late > 200) go(late, 1); }
}
export const flyHome = (s = 1.6) => { release(); camera.flyTo({ destination: C.Cartesian3.fromDegrees(S.config.home.lon, S.config.home.lat, 2.05e7), duration: calm ? 0 : s }); };
export function release() { trip++; quiet = performance.now() + 3000; }
export function zoom(k) { const h = camera.positionCartographic.height; k > 0 ? camera.zoomIn(h * .5) : camera.zoomOut(h * .9); }
export function picture() { scene.render(); scene.canvas.toBlob(b => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: 'marsad-cyber.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }); }
