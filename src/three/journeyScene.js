/* The arrival sequence on the home page: the real 3D model of the residence, with a camera that
   follows the scroll — from the sky, down into the street, up the facade floor by floor, over to the
   park, and back up into the evening when the lights come on. */
import { load3 } from "./viewer.js";
import { asset } from "../lib/format.js";

// [progress, camera position, look-at]. Site model: south row (B C F G) facade at z = 16.2, street axis z = 26.35;
// north row (H E D A) faces -z, Bloc A sits at the west end, its corner duplex A0-1 has the pool garden at x ≈ -74.5, z ≈ -9.2.
export const KEYS = [
  [0.0, [-118, 78, 128], [-4, 0, 6]],
  [0.12, [-88, 19, 50], [-42, 4, 20]],
  [0.2, [-62, 1.75, 25.3], [-30, 2.6, 22.4]],
  [0.29, [-24, 2.0, 27.8], [-23.5, 3.0, 16.2]],
  [0.38, [-23.2, 5.3, 25.8], [-23.2, 5.2, 16.2]],
  [0.47, [-23, 14, 26], [-23, 9.6, 11]],
  [0.55, [-60, 26, 18], [-74, 2, -8]],
  [0.6, [-88, 7.5, 4], [-74.5, 1.5, -9.2]],
  [0.88, [96, 60, 110], [4, 2, 8]],
  [1.0, [92, 58, 112], [4, 2, 8]],
];
// inside A0-1 (its own model, metres around the house centre): garden by the pool, then the living room
export const IN_KEYS = [
  [0.6, [-14, 5, 9.5], [-4, 1.3, -1.5]],
  [0.66, [-8.6, 1.6, 6.6], [-5, 1.3, -3]],
  [0.73, [-1.2, 1.6, -2.6], [-4.6, 1.1, -6.8]],
  [0.8, [-0.8, 1.6, -2.8], [4.5, 1.2, -5.6]],
  [0.86, [0.4, 1.6, -3.2], [4.5, 1.15, -5.8]],
];
export const IN_RANGE = [0.6, 0.86];
export const NIGHT_AT = 0.86;

export async function createJourneyScene(canvas, onProgress) {
  await load3();
  const T = window.THREE;
  if (!window.SITE3D) throw new Error("site model missing");
  const r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  r.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 0.86;
  let env = null;
  if (T.RoomEnvironment) { try { env = new T.PMREMGenerator(r).fromScene(new T.RoomEnvironment(), 0.04).texture; } catch (e) { env = null; } }
  let skyEnv = null;
  const s = new T.Scene();
  s.fog = new T.Fog(0xe9ece9, 170, 460); s.environment = env;
  const hemi = new T.HemisphereLight(0xdde8f2, 0xa39578, env ? 0.2 : 0.55); s.add(hemi);
  const sun = new T.DirectionalLight(0xfff1da, env ? 2.5 : 2.0); sun.position.set(-72, 62, 58); sun.castShadow = true;
  const sc = sun.shadow.camera; sc.left = -95; sc.right = 95; sc.top = 60; sc.bottom = -60; sc.near = 10; sc.far = 260;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; s.add(sun);
  onProgress && onProgress("Construction de la résidence…");
  await new Promise((res) => setTimeout(res, 20));
  const info = window.SITE3D.build(T, s, {});
  s.traverse((o) => { if (o.isMesh) [].concat(o.material).forEach((m) => { if (m && "envMapIntensity" in m && m.envMapIntensity >= 1 && m.metalness < 0.5) m.envMapIntensity = 0.3; }); });
  info.hits.forEach((h) => h.meshes.forEach((m) => { m.visible = false; }));
  // reflections from the real sky rather than a studio: glass and cars pick up the blue and the clouds
  if (info.skyTexture) { try { const pm = new T.PMREMGenerator(r); const eq = info.skyTexture.clone(); eq.mapping = T.EquirectangularReflectionMapping; eq.needsUpdate = true; skyEnv = pm.fromEquirectangular(eq).texture; s.environment = skyEnv; } catch (e) { skyEnv = null; } }
  loadCars(T, info, s);

  const cam = new T.PerspectiveCamera(48, 1, 0.1, 1500);
  const spline = (keys) => {
    const cp = new T.CatmullRomCurve3(keys.map((k) => new T.Vector3(...k[1])), false, "catmullrom", 0.35), cg = new T.CatmullRomCurve3(keys.map((k) => new T.Vector3(...k[2])), false, "catmullrom", 0.35);
    const u = (p) => { for (let i = 0; i < keys.length - 1; i++) { const a = keys[i][0], b = keys[i + 1][0]; if (p <= b) { const t = Math.max(0, (p - a) / (b - a)); const e = t * t * (3 - 2 * t) * 0.6 + t * 0.4; return (i + e) / (keys.length - 1); } } return 1; };
    return { cp, cg, u };
  };
  const siteCam = spline(KEYS), inCam = spline(IN_KEYS);
  const tmpT = new T.Vector3();

  // the interior of A0-1 is built in the background once the residence is on screen
  let inside = null, insideP = null;
  const buildInside = () => insideP || (insideP = (async () => {
    if (!window.REAL3D) return null;
    const M = await fetch(asset("real/A0-1.json")).then((x) => x.json());
    const s2 = new T.Scene();
    const c = document.createElement("canvas"); c.width = 4; c.height = 256; const g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "#8db5df"); gr.addColorStop(0.55, "#c9dcec"); gr.addColorStop(1, "#eef0ec"); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    const bt = new T.CanvasTexture(c); bt.encoding = T.sRGBEncoding; s2.background = bt;
    s2.fog = new T.Fog(0xe9eeee, 60, 160); s2.environment = skyEnv || env;
    s2.add(new T.HemisphereLight(0xe4eef7, 0x9c8a6e, 0.32));
    const sun2 = new T.DirectionalLight(0xffe6c4, 2.1); sun2.position.set(-10, 13, 9); sun2.castShadow = true;
    const c2 = sun2.shadow.camera; c2.left = c2.bottom = -14; c2.right = c2.top = 14; c2.near = 1; c2.far = 50; sun2.shadow.mapSize.set(2048, 2048); sun2.shadow.bias = -0.0003; sun2.shadow.normalBias = 0.025; s2.add(sun2);
    const fill = new T.DirectionalLight(0xdfe9f5, 0.35); fill.position.set(8, 6, -10); s2.add(fill);
    const info2 = await window.REAL3D.build(T, s2, r, M);
    s2.traverse((o) => { if (o.isMesh) [].concat(o.material).forEach((m) => { if (m && "envMapIntensity" in m) m.envMapIntensity = Math.min(m.envMapIntensity ?? 1, 0.55); }); });
    info2.groups.roof.visible = true;
    (info2.lights || []).forEach((l) => { l.intensity = 0.7; });
    inside = s2; return s2;
  })().catch(() => null));

  let night = null;
  const setNight = (n, force) => {
    if (n === night && !force) return; night = n; info.setNight && info.setNight(n);
    s.fog.color.setHex(n ? 0x0d1424 : 0xe9ece9); s.fog.near = n ? 80 : 170; s.fog.far = n ? 300 : 460;
    s.environment = n ? null : (skyEnv || env);
    sun.color.setHex(n ? 0x9fb4e6 : 0xfff1da); sun.intensity = n ? (env ? 0.38 : 0.3) : (env ? 2.5 : 2.0); sun.position.set(n ? 50 : -72, n ? 70 : 62, n ? -40 : 58);
    hemi.color.setHex(n ? 0x3a4c78 : 0xdde8f2); hemi.groundColor.setHex(n ? 0x1c1a20 : 0xa39578); hemi.intensity = n ? 0.55 : (env ? 0.2 : 0.55);
    r.toneMappingExposure = n ? 1.05 : 0.86;
  };
  setNight(false, true);

  let W = 0, H = 0;
  const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || (w === W && h === H)) return; W = w; H = h; r.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < 0.8 ? 62 : 48; cam.updateProjectionMatrix(); };

  return {
    get insideReady() { return !!inside; },
    preloadInside() { buildInside(); },
    render(p) {
      resize();
      p = Math.min(1, Math.max(0, p));
      const inRoom = p >= IN_RANGE[0] && p < IN_RANGE[1] && inside;
      if (p > 0.4) buildInside();
      if (inRoom) {
        const k = inCam.u(p); inCam.cp.getPoint(k, cam.position); inCam.cg.getPoint(k, tmpT);
        cam.lookAt(tmpT);
        r.toneMappingExposure = 0.8; cam.near = 0.05; cam.updateProjectionMatrix();
        r.render(inside, cam);
        return "in";
      }
      // hold on the garden of A0-1 while the interior is still loading
      const q = p >= IN_RANGE[0] && p < IN_RANGE[1] ? IN_RANGE[0] - 0.0001 : p;
      setNight(q >= NIGHT_AT, false, true);
      const k = siteCam.u(q); siteCam.cp.getPoint(k, cam.position); siteCam.cg.getPoint(k, tmpT);
      if (cam.position.y < 1.5) cam.position.y = 1.5; // the spline must never dip below eye level
      cam.lookAt(tmpT); if (cam.near !== 0.1) { cam.near = 0.1; cam.updateProjectionMatrix(); }
      r.toneMappingExposure = night ? 1.05 : 0.86;
      r.render(s, cam);
      return p >= IN_RANGE[0] && p < IN_RANGE[1] ? "waiting" : "site";
    },
    reapply() { setNight(night, true); },
    dispose() { r.dispose(); },
  };
}

function loadCars(T, info, s) {
  if (!T.GLTFLoader) { info.fallbackCars(); return; }
  const ld = new T.GLTFLoader(), blob = "/_blob/d68195a515b3c99b75605232e2ac1bb8", local = asset("models/CarConcept.glb");
  const [a, b] = window.claude ? [blob, local] : [local, blob];
  ld.load(a, place, undefined, () => ld.load(b, place, undefined, () => info.fallbackCars()));
  function place(gl) {
    const car = gl.scene, kill = [];
    car.traverse((o) => { if (o.isLight) kill.push(o); if (o.isMesh) { o.castShadow = o.receiveShadow = true; const m = o.material; if (m && m.transmission > 0) { m.transmission = 0; m.transparent = true; m.opacity = 0.5; m.color.setHex(0x1b2126); m.roughness = 0.04; m.metalness = 0.3; } } });
    kill.forEach((o) => o.parent.remove(o));
    car.updateMatrixWorld(true);
    const bb = new T.Box3().setFromObject(car), sz = bb.getSize(new T.Vector3()), c = bb.getCenter(new T.Vector3()), along = sz.x > sz.z, k = 4.7 / Math.max(sz.x, sz.z);
    const paints = {}, paint = (m, col) => { const key = m.uuid + col; if (!paints[key]) { const p = m.clone(); p.color.setHex(col); p.map = null; paints[key] = p; } return paints[key]; };
    info.cars.forEach((slot) => { const w = new T.Group(), k2 = car.clone(true); k2.scale.setScalar(k); k2.position.set(-c.x * k, -bb.min.y * k, -c.z * k); w.add(k2); w.rotation.y = slot.r + (along ? 0 : Math.PI / 2); w.position.set(slot.x, 0, slot.z); k2.traverse((o) => { if (o.isMesh && o.material && /^Paint/i.test(o.material.name)) o.material = paint(o.material, slot.c); }); s.add(w); });
  }
}

export function webglAvailable() {
  try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { return false; }
}
