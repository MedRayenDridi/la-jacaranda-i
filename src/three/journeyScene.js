/* The arrival sequence on the home page: the real 3D model of the residence, with a camera that
   follows the scroll — from the sky, down into the street, up the facade floor by floor, over to the
   park, and back up into the evening when the lights come on. */
import { load3 } from "./viewer.js";
import { asset } from "../lib/format.js";

// [progress, camera position, look-at]; L = 133.9 m (south row B C F G), facade at z = 16.2, street axis z = 26.35
export const KEYS = [
  [0.0, [-118, 78, 128], [-4, 0, 6]],
  [0.15, [-88, 19, 50], [-42, 4, 20]],
  [0.3, [-62, 1.75, 25.3], [-30, 2.6, 22.4]],
  [0.44, [-24, 2.0, 27.8], [-23.5, 3.0, 16.2]],
  [0.56, [-23.2, 5.3, 25.8], [-23.2, 5.2, 16.2]],
  [0.68, [-23, 14, 26], [-23, 9.6, 11]],
  [0.8, [4, 25, 17], [42, 1, 44]],
  [1.0, [92, 58, 112], [4, 2, 8]],
];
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
  const s = new T.Scene();
  s.fog = new T.Fog(0xe9ece9, 170, 460); s.environment = env;
  const hemi = new T.HemisphereLight(0xdde8f2, 0xa39578, env ? 0.2 : 0.55); s.add(hemi);
  const sun = new T.DirectionalLight(0xfff1da, env ? 2.5 : 2.0); sun.position.set(-60, 85, 55); sun.castShadow = true;
  const sc = sun.shadow.camera; sc.left = -95; sc.right = 95; sc.top = 60; sc.bottom = -60; sc.near = 10; sc.far = 260;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; s.add(sun);
  onProgress && onProgress("Construction de la résidence…");
  await new Promise((res) => setTimeout(res, 20));
  const info = window.SITE3D.build(T, s, {});
  s.traverse((o) => { if (o.isMesh) [].concat(o.material).forEach((m) => { if (m && "envMapIntensity" in m && m.envMapIntensity >= 1 && m.metalness < 0.5) m.envMapIntensity = 0.3; }); });
  info.hits.forEach((h) => h.meshes.forEach((m) => { m.visible = false; }));
  loadCars(T, info, s);

  const cam = new T.PerspectiveCamera(48, 1, 0.1, 1500);
  const P = KEYS.map((k) => new T.Vector3(...k[1])), G = KEYS.map((k) => new T.Vector3(...k[2]));
  const cp = new T.CatmullRomCurve3(P, false, "catmullrom", 0.35), cg = new T.CatmullRomCurve3(G, false, "catmullrom", 0.35);
  const tmpT = new T.Vector3();
  // progress → curve parameter, so each key is reached exactly at its progress value
  const u = (p) => { for (let i = 0; i < KEYS.length - 1; i++) { const a = KEYS[i][0], b = KEYS[i + 1][0]; if (p <= b) { const t = (p - a) / (b - a); const e = t * t * (3 - 2 * t) * 0.6 + t * 0.4; return (i + e) / (KEYS.length - 1); } } return 1; };

  let night = null;
  const setNight = (n, force) => {
    if (n === night && !force) return; night = n; info.setNight && info.setNight(n);
    s.fog.color.setHex(n ? 0x0d1424 : 0xe9ece9); s.fog.near = n ? 80 : 170; s.fog.far = n ? 300 : 460;
    s.environment = n ? null : env;
    sun.color.setHex(n ? 0x9fb4e6 : 0xfff1da); sun.intensity = n ? (env ? 0.38 : 0.3) : (env ? 2.5 : 2.0); sun.position.set(n ? 50 : -60, n ? 70 : 85, n ? -40 : 55);
    hemi.color.setHex(n ? 0x3a4c78 : 0xdde8f2); hemi.groundColor.setHex(n ? 0x1c1a20 : 0xa39578); hemi.intensity = n ? 0.55 : (env ? 0.2 : 0.55);
    r.toneMappingExposure = n ? 1.05 : 0.86;
  };
  setNight(false, true);

  let W = 0, H = 0;
  const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || (w === W && h === H)) return; W = w; H = h; r.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < 0.8 ? 62 : 48; cam.updateProjectionMatrix(); };

  return {
    render(p) {
      resize();
      setNight(p >= NIGHT_AT);
      const k = u(Math.min(1, Math.max(0, p)));
      cp.getPoint(k, cam.position); cg.getPoint(k, tmpT);
      if (cam.position.y < 1.5) cam.position.y = 1.5; // the spline must never dip below eye level
      cam.lookAt(tmpT);
      r.render(s, cam);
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
