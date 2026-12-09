/* The home-page journey around duplex A0-1, drawn live and modelled only for this sequence:
   a white maquette on its blueprint with a gold line drawn to the door → inside, the living room in warm light →
   out to the pool at golden hour → the house lit at night → a cut-away of both floors.
   Everything is built here from simple, clean geometry; it renders at the screen's own resolution. */
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { buildResidence } from "./residence.js";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function tex(w, h, draw, rep) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
function speckle(g, w, h, base, amp, n, r) { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = (r() - 0.5) * amp; g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; const s = 1 + r() * 2.5; g.fillRect(r() * w, r() * h, s, s); } }

export function createVillaScene(canvas, opts = {}) {
  const Q = new URLSearchParams(location.search);
  const r = rng(11);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); renderer.localClippingEnabled = true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.05, 3000);
  const pm = new THREE.PMREMGenerator(renderer);
  const roomEnv = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = roomEnv;

  // ——— materials (each remembers its real look; the maquette phase swaps everything to white clay)
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    plaster: std({ color: 0xf4f1ea, roughness: 0.9, map: tex(256, 256, (g, w, h) => speckle(g, w, h, "#f3f0e9", 0.05, 5000, r), [4, 2]) }),
    trim: std({ color: 0xfbfaf6, roughness: 0.75 }),
    stoneFloor: std({ color: 0xffffff, roughness: 0.35, map: tex(512, 512, (g, w, h) => {
      g.fillStyle = "#e6e0d6"; g.fillRect(0, 0, w, h);
      for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const v = 0.96 + r() * 0.06; g.fillStyle = `rgb(${232 * v | 0},${226 * v | 0},${216 * v | 0})`; g.fillRect(x * 256 + 2, y * 256 + 2, 252, 252); }
      for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(160,150,140,${0.05 + r() * 0.06})`; g.lineWidth = 1; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 80; y += (r() - 0.3) * 60; g.lineTo(x, y); } g.stroke(); }
    }, [6, 5]) }),
    oak: std({ color: 0xffffff, roughness: 0.55, map: tex(512, 128, (g, w, h) => {
      g.fillStyle = "#b08c66"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(${90 + r() * 40 | 0},${62 + r() * 30 | 0},${40 + r() * 20 | 0},${0.15 + r() * 0.2})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const y = r() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 10, w * 0.7, y + (r() - 0.5) * 10, w, y + (r() - 0.5) * 6); g.stroke(); }
    }, [1, 1]) }),
    deck: std({ color: 0xffffff, roughness: 0.7, map: tex(256, 256, (g, w, h) => {
      for (let y = 0; y < 8; y++) { const v = 0.85 + r() * 0.25; g.fillStyle = `rgb(${150 * v | 0},${112 * v | 0},${80 * v | 0})`; g.fillRect(0, y * 32, w, 30); g.fillStyle = "rgba(40,25,15,.6)"; g.fillRect(0, y * 32 + 30, w, 2); }
    }, [6, 6]) }),
    coping: std({ color: 0xe9e4da, roughness: 0.7 }),
    bronze: std({ color: 0x33261c, roughness: 0.4, metalness: 0.4 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, metalness: 0, transmission: 0, transparent: true, opacity: 0.16, envMapIntensity: 1.6, depthWrite: false }),
    fabric: std({ color: 0xe4dccd, roughness: 0.95 }),
    cushion: std({ color: 0xcfc3ae, roughness: 0.95 }),
    rug: std({ color: 0xd9d0bf, roughness: 1, map: tex(256, 256, (g, w, h) => speckle(g, w, h, "#d6ccba", 0.12, 9000, r), [2, 2]) }),
    marble: std({ color: 0xffffff, roughness: 0.18, map: tex(512, 512, (g, w, h) => {
      g.fillStyle = "#f1efea"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(120,115,110,${0.08 + r() * 0.14})`; g.lineWidth = 0.5 + r() * 1.5; g.beginPath(); let x = r() * w, y = 0; g.moveTo(x, y); while (y < h) { x += (r() - 0.5) * 40; y += 10 + r() * 30; g.lineTo(x, y); } g.stroke(); }
    }) }),
    stoneWall: std({ color: 0xffffff, roughness: 0.85, map: tex(256, 512, (g, w, h) => {
      for (let y = 0; y < 8; y++) for (let x = 0; x < 2; x++) { const v = 0.9 + r() * 0.15; g.fillStyle = `rgb(${196 * v | 0},${184 * v | 0},${166 * v | 0})`; g.fillRect(x * 128 + (y % 2) * 64 - 64, y * 64, 127, 63); g.fillRect(x * 128 + (y % 2) * 64 + 64, y * 64, 127, 63); }
    }) }),
    cabinet: std({ color: 0x6d5644, roughness: 0.6 }),
    white: std({ color: 0xf6f5f1, roughness: 0.5 }),
    metal: std({ color: 0x2a2a2a, roughness: 0.35, metalness: 0.8 }),
    brass: std({ color: 0xc9a46a, roughness: 0.3, metalness: 1 }),
    linen: std({ color: 0xf1ece2, roughness: 0.95 }),
    leaf: std({ vertexColors: true, roughness: 0.8 }),
    trunk: std({ color: 0x5d4a3a, roughness: 0.95 }),
    pot: std({ color: 0xcdbfa9, roughness: 0.9 }),
    lawn: std({ color: 0xffffff, roughness: 1, map: tex(256, 256, (g, w, h) => speckle(g, w, h, "#5b7140", 0.25, 16000, r), [8, 8]) }),
    hedge: std({ color: 0xffffff, roughness: 1, map: tex(256, 256, (g, w, h) => { g.fillStyle = "#30492a"; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = r(); g.fillStyle = `rgba(${36 + v * 50 | 0},${64 + v * 64 | 0},${28 + v * 28 | 0},.9)`; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 3, 1.5 + r() * 2, r() * 3, 0, 6.3); g.fill(); } }, [6, 1]) }),
    water: new THREE.MeshPhysicalMaterial({ normalScale: new THREE.Vector2(0.22, 0.22), color: 0x0f8ea6, roughness: 0.02, metalness: 0, transparent: true, opacity: 1, envMapIntensity: 0.75, ior: 1.33, specularIntensity: 1, depthWrite: false }),
    poolTile: std({ color: 0xffffff, roughness: 0.35, emissive: 0x3fd0ff, emissiveIntensity: 0 }),
    fire: new THREE.MeshBasicMaterial({ color: 0xffa040, toneMapped: false }),
    glow: new THREE.MeshStandardMaterial({ color: 0xfff1dc, emissive: 0xffd7a0, emissiveIntensity: 2.2, roughness: 0.4 }),
    cove: new THREE.MeshBasicMaterial({ color: 0xffe2b8, toneMapped: false }),
    lineGold: new THREE.MeshBasicMaterial({ color: 0xffd27a, toneMapped: false }),
    paper: std({ color: 0xf1f0ec, roughness: 1 }),
    base: std({ color: 0xf6f5f2, roughness: 0.85 }),
    ground: std({ color: 0xb9ae96, roughness: 1 }),
    plantPot: std({ color: 0x8a7a68, roughness: 0.9 }),
    bedding: std({ color: 0xf5f2ec, roughness: 1 }),
    throwM: std({ color: 0xa88f73, roughness: 1 }),
    book: std({ color: 0x6c7a6a, roughness: 0.8 }),
  };
  // wind: a gentle sway for leaves and fronds, stronger with height
  const U = { uTime: { value: 0 } };
  const windy = (m, amp = 0.05) => { m.onBeforeCompile = (sh) => { sh.uniforms.uTime = U.uTime; sh.vertexShader = "uniform float uTime;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      { vec4 wp = modelMatrix * vec4(transformed, 1.); float hgt = max(wp.y - 0.8, 0.);
        transformed.x += sin(uTime * 1.3 + wp.x * 0.7 + wp.z * 0.4) * ${amp.toFixed(3)} * hgt;
        transformed.z += cos(uTime * 1.1 + wp.x * 0.5) * ${(amp * 0.7).toFixed(3)} * hgt; }`); }; return m; };
  M.jac = windy(std({ vertexColors: true, roughness: 0.8 }), 0.025);
  M.jacTrunk = std({ color: 0x4d3b2e, roughness: 0.95 });
  windy(M.leaf, 0.02);
  M.lavender = windy(std({ vertexColors: true, roughness: 0.9 }), 0.04);
  M.art = std({ roughness: 0.8, map: tex(256, 320, (g, w, h) => { g.fillStyle = "#efe9de"; g.fillRect(0, 0, w, h); g.fillStyle = "#c7a98a"; g.beginPath(); g.arc(w * 0.42, h * 0.45, w * 0.3, 0, 6.3); g.fill(); g.fillStyle = "#5c6b55"; g.fillRect(w * 0.15, h * 0.62, w * 0.7, h * 0.05); g.strokeStyle = "#2f2a26"; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.62, h * 0.12); g.bezierCurveTo(w * 0.8, h * 0.4, w * 0.5, h * 0.6, w * 0.75, h * 0.88); g.stroke(); }) });
  M.sheer = new THREE.MeshStandardMaterial({ color: 0xf6f1e8, roughness: 1, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  M.canvas = std({ color: 0xf0e9dc, roughness: 0.95, side: THREE.DoubleSide });
  M.stone2 = std({ color: 0xd6cfc2, roughness: 0.9 });
  M.black = std({ color: 0x151515, roughness: 0.3 });
  M.glassDark = std({ color: 0x34414a, roughness: 0.1, metalness: 0.55 });
  const CLAY = std({ color: 0xe9e6df, roughness: 0.9 });
  // ——— pool: the water is clear (more reflective at grazing angles, Fresnel), the basin under it is a mosaic that
  // turns deeper blue with depth, has a darker waterline band and catches moving caustics from the sun
  const POOL = { uTime: U.uTime, uCaus: { value: 1 } };
  {
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"), n = 8, w = 256 / n;
    g.fillStyle = "#e6f3f5"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = Math.random(); g.fillStyle = v < 0.6 ? "#bfe3ea" : v < 0.85 ? "#acd9e3" : "#d3ecf0"; g.fillRect(i * w + 1.5, j * w + 1.5, w - 3, w - 3); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; M.poolTile.map = t;
    M.poolTile.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = POOL.uTime; sh.uniforms.uCaus = POOL.uCaus;
      sh.vertexShader = "varying vec3 vPW; varying vec3 vPN;\n" + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n vPW = (modelMatrix * vec4(transformed, 1.)).xyz; vPN = normalize(mat3(modelMatrix) * objectNormal);");
      sh.fragmentShader = "varying vec3 vPW; varying vec3 vPN; uniform float uTime; uniform float uCaus;\n" +
        "float cau(vec2 p, float t) { float c = 0.; for (int i = 0; i < 3; i++) { float fi = float(i); vec2 q = p * (1.3 + fi * 0.55) + vec2(sin(t * 0.6 + fi * 1.7), cos(t * 0.5 + fi * 2.3)); c += pow(1. - abs(sin(q.x * 2.7 + sin(q.y * 1.9 + t * 1.1)) * sin(q.y * 2.4 + sin(q.x * 2.1 - t * 0.9))), 7.); } return c; }\n" +
        sh.fragmentShader
          .replace("#include <map_fragment>", `#include <map_fragment>
            float dep = clamp((-vPW.y - 0.06) / 1.5, 0., 1.);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.36, 0.52), step(-0.24, vPW.y) * step(vPW.y, -0.06));
            diffuseColor.rgb *= vec3(0.78, 0.96, 1.0) * mix(vec3(1.), vec3(0.2, 0.62, 0.78), smoothstep(0.0, 0.85, dep));`)
          .replace("#include <opaque_fragment>", `{ float onFloor = smoothstep(0.5, 0.9, abs(vPN.y)); vec2 cp = onFloor > 0.5 ? vPW.xz : (abs(vPN.x) > 0.5 ? vec2(vPW.z, vPW.y * 1.6) : vec2(vPW.x, vPW.y * 1.6));
              outgoingLight += vec3(0.85, 1.0, 1.0) * cau(cp * 1.15, uTime) * 0.32 * uCaus * step(vPW.y, -0.1) * mix(0.35, 0.6 + 0.4 * dep, onFloor); }
            #include <opaque_fragment>`);
    };
    M.poolTile.customProgramCacheKey = () => "poolTile";
    M.water.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", `#include <opaque_fragment>
        { float fr = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 3.);
          // light scattered in the water: turquoise; the sky reflection takes over only near grazing angles
          gl_FragColor.rgb = mix(gl_FragColor.rgb * vec3(0.55, 0.92, 1.0), gl_FragColor.rgb, fr);
          gl_FragColor.a = mix(0.42, 0.9, fr); }`);
    };
    M.water.customProgramCacheKey = () => "water";
  }
  {
    const n = 256, c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d"), img = g.createImageData(n, n);
    const hgt = (x, y) => Math.sin(x * 0.098) * Math.cos(y * 0.073) + 0.6 * Math.sin((x + y) * 0.21) + 0.35 * Math.cos((x - 2 * y) * 0.17) + 0.25 * Math.sin(x * 0.4 + Math.cos(y * 0.3) * 2);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = hgt(x + 1, y) - hgt(x - 1, y), dy = hgt(x, y + 1) - hgt(x, y - 1); const i = (y * n + x) * 4; img.data[i] = 128 + dx * 60; img.data[i + 1] = 128 + dy * 60; img.data[i + 2] = 255; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1.3); M.water.normalMap = t;
  }
  const RV = { uRev: { value: 1000 }, uRevDir: { value: new THREE.Vector2(0.62, 0.78) } };
  const reveal = (m) => {
    const prior = m.onBeforeCompile;
    m.onBeforeCompile = (sh, rr) => {
      if (prior) prior.call(m, sh, rr);
      sh.uniforms.uRev = RV.uRev; sh.uniforms.uRevDir = RV.uRevDir;
      sh.vertexShader = "varying vec3 vRW;\n" + sh.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
        #ifdef USE_INSTANCING
          vRW = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;
        #else
          vRW = (modelMatrix * vec4(transformed, 1.)).xyz;
        #endif`);
      let fs = "uniform float uRev; uniform vec2 uRevDir; varying vec3 vRW;\n" + sh.fragmentShader;
      fs = fs.replace("#include <alphatest_fragment>", `#include <alphatest_fragment>
        float rvD = dot(vRW.xz, uRevDir) - uRev; float rvM = 1. - smoothstep(-0.08, 0.08, rvD);
        diffuseColor.rgb = mix(vec3(0.905, 0.895, 0.87), diffuseColor.rgb, rvM);`);
      if (fs.includes("#include <roughnessmap_fragment>")) fs = fs.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(0.9, roughnessFactor, rvM);");
      if (fs.includes("#include <metalnessmap_fragment>")) fs = fs.replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n metalnessFactor = mix(0., metalnessFactor, rvM);");
      if (fs.includes("#include <emissivemap_fragment>")) fs = fs.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance *= rvM; totalEmissiveRadiance += vec3(1.0, 0.76, 0.4) * 2.6 * (1. - smoothstep(0., 0.45, abs(rvD)));");
      sh.fragmentShader = fs;
    };
    m.customProgramCacheKey = () => "rv" + (m.onBeforeCompile ? m.uuid.slice(0, 4) : "");
    return m;
  };
  const CLAY_FROND = new THREE.MeshStandardMaterial({ color: 0xf2f1ed, roughness: 0.9, alphaTest: 0.12, side: THREE.DoubleSide });
  const CLAY_GLASS = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, roughness: 0.2, depthWrite: false });

  // ——— building helpers (merged per material for few draw calls)
  const bins = {}; const groups = { roof: {}, upperFront: {}, upperSlabFront: {} };
  const B = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5); // min corner at origin
  const put = (mat, geo, m4, group) => {
    const g = geo.clone().applyMatrix4(m4); const target = group ? groups[group] : bins;
    (target[mat] = target[mat] || []).push(g.index ? g.toNonIndexed() : g);
  };
  // axis-aligned box by min corner + size
  const box = (mat, x, y, z, sx, sy, sz, group) => put(mat, B, new THREE.Matrix4().makeScale(sx, sy, sz).premultiply(new THREE.Matrix4().makeTranslation(x, y, z)), group);
  const at = (mat, geo, x, y, z, ry = 0, s = [1, 1, 1], group) => put(mat, geo, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(...s)), group);
  const rbox = (w, h, d, rad = 0.04, seg = 3) => { const g = new RoundedBoxGeometry(w, h, d, seg, rad); g.translate(0, h / 2, 0); return g; };

  // dimensions (metres). House x∈[-6,6], z∈[-5,5]; garden towards +z.
  const T = 0.25, H0 = 3.2, H1 = 3.0, SL = 0.25;
  const Y1 = H0 + SL, ROOF = Y1 + H1;
  // ——— lot on its plinth (the maquette base) and the blueprint around
  box("base", -9, -0.45, -8, 19, 0.45, 23);
  // ground floor slab and floor finish
  box("stoneFloor", -6, 0, -5, 12, 0.04, 10);
  // ——— ground floor walls with openings
  // garden side (z = +5): glass from x -4.6 to 4.6
  box("plaster", -6, 0, 5 - T, 1.4, H0, T); box("plaster", 4.6, 0, 5 - T, 1.4, H0, T);
  box("plaster", -4.6, 2.75, 5 - T, 9.2, H0 - 2.75, T);
  for (const x of [-4.6, -1.55, 1.55, 4.6]) box("bronze", x - 0.04, 0, 5 - T * 0.6, 0.08, 2.75, 0.1);
  box("bronze", -4.6, 2.7, 5 - T * 0.6, 9.2, 0.06, 0.1); box("bronze", -4.6, 0, 5 - T * 0.6, 9.2, 0.04, 0.1);
  box("glass", -4.56, 0.04, 5 - T * 0.55, 9.12, 2.66, 0.02);
  // street side (z = -5): kitchen window and the arched entrance door
  box("plaster", -6, 0, -5, 3.8, H0, T); box("plaster", 2.2, 0, -5, 1.2, H0, T); box("plaster", 5.0, 0, -5, 1.0, H0, T);
  box("plaster", -2.2, 0, -5, 4.4, 1.0, T); box("plaster", -2.2, 2.4, -5, 4.4, H0 - 2.4, T);
  box("glass", -2.2, 1.0, -5 + 0.1, 4.4, 1.4, 0.02); box("bronze", -2.24, 0.96, -5 + 0.05, 4.48, 0.06, 0.12); box("bronze", -2.24, 2.38, -5 + 0.05, 4.48, 0.06, 0.12);
  box("bronze", -0.04, 1.0, -5 + 0.05, 0.08, 1.4, 0.1);
  // arched door
  const archShape = new THREE.Shape(); archShape.moveTo(-0.8, 0); archShape.lineTo(0.8, 0); archShape.lineTo(0.8, 2.2); archShape.absarc(0, 2.2, 0.8, 0, Math.PI, false); archShape.lineTo(-0.8, 0);
  const holeWall = new THREE.Shape(); holeWall.moveTo(-0.8, 0); holeWall.lineTo(-0.8, H0); holeWall.lineTo(0.8, H0); holeWall.lineTo(0.8, 0);
  box("plaster", 3.4, 3.0, -5, 1.6, 0.2, T);
  const archTop = new THREE.Shape(); archTop.moveTo(-0.8, 2.2); archTop.absarc(0, 2.2, 0.8, Math.PI, 0, true); archTop.lineTo(0.8, 3.0); archTop.lineTo(-0.8, 3.0); archTop.lineTo(-0.8, 2.2);
  at("plaster", new THREE.ExtrudeGeometry(archTop, { depth: T, bevelEnabled: false, curveSegments: 24 }), 4.2, 0, -5);
  at("bronze", new THREE.ExtrudeGeometry(archShape, { depth: 0.06, bevelEnabled: false, curveSegments: 24 }), 4.2, 0, -5 + 0.09);
  at("trim", new THREE.TorusGeometry(0.92, 0.1, 8, 30, Math.PI), 4.2, 2.2, -5 - 0.03);
  // side walls
  box("plaster", -6, 0, -5, T, H0, 10); box("plaster", 6 - T, 0, -5, T, H0, 10);
  // interior: stone feature wall with a linear fireplace (east), kitchen back wall
  box("stoneWall", 6 - T - 0.12, 0, -1.2, 0.12, H0, 5.4);
  box("metal", 6 - T - 0.16, 0.55, -0.2, 0.06, 0.5, 3.4); box("fire", 6 - T - 0.17, 0.62, 0.0, 0.02, 0.1, 3.0);
  box("white", 6 - T - 0.5, 1.35, 0.3, 0.06, 1.0, 2.2); // TV panel (plain)
  // ——— first floor slab (ceiling) with a cove of light, then first floor walls (set back at the garden side)
  box("trim", -6, H0, -5, 12, SL, 10);
  box("cove", -5.6, H0 - 0.06, -4.6, 11.2, 0.02, 0.05); box("cove", -5.6, H0 - 0.06, 4.5, 11.2, 0.02, 0.05);
  const FZ = 3.4; // first-floor garden facade
  box("plaster", -6, Y1, -5, T, H1, FZ + 5); box("plaster", 6 - T, Y1, -5, T, H1, FZ + 5);
  box("plaster", -6, Y1, -5, 12, H1, T);
  // garden facade of the first floor: two french windows
  box("plaster", -6, Y1, FZ - T, 1.2, H1, T, "upperFront"); box("plaster", -2.4, Y1, FZ - T, 4.8, H1, T, "upperFront"); box("plaster", 4.8, Y1, FZ - T, 1.2, H1, T, "upperFront");
  for (const x0 of [-4.8, 2.4]) {
    box("plaster", x0, Y1 + 2.4, FZ - T, 2.4, H1 - 2.4, T, "upperFront");
    box("glass", x0, Y1, FZ - T * 0.5, 2.4, 2.4, 0.02, "upperFront");
    box("bronze", x0, Y1 + 2.36, FZ - T * 0.6, 2.4, 0.06, 0.1, "upperFront"); box("bronze", x0 + 1.17, Y1, FZ - T * 0.6, 0.06, 2.4, 0.1, "upperFront");
  }
  // balcony / terrace over the living room: deck, glass rail, pergola
  box("deck", -6, Y1, FZ, 12, 0.03, 5 - FZ + 0.1, "upperSlabFront");
  box("glass", -6, Y1, 5 - 0.06, 12, 1.05, 0.03, "upperSlabFront"); box("bronze", -6, Y1 + 1.05, 5 - 0.08, 12, 0.05, 0.06, "upperSlabFront");
  // cornices, pilasters, plinth — the Jacaranda look
  box("trim", -6.18, H0 - 0.05, -5.18, 12.36, 0.3, 10.36);
  box("trim", -6.25, ROOF - 0.1, -5.25, 12.5, 0.36, FZ + 5.5, "roof");
  for (const [x, z, w, d] of [[-6.12, 4.6, 0.5, 0.5], [5.62, 4.6, 0.5, 0.5], [-6.12, -5.12, 0.5, 0.5], [5.62, -5.12, 0.5, 0.5]]) box("trim", x, 0.4, z, w, H0 - 0.45, d);
  box("coping", -6.1, 0, -5.1, 12.2, 0.4, 0.12); box("coping", -6.1, 0, -5.1, 0.12, 0.4, 10.2); box("coping", 5.98, 0, -5.1, 0.12, 0.4, 10.2);
  // classical dressing as on the promoter's renders: rusticated courses (cut round the openings), moulded
  // window surrounds with caps and sills, fluted pilasters on both floors, a stepped crowning cornice
  {
    const FACES = { // plane, outward normal, extent along, which floors, group
      S: { ax: "x", c: -5, n: -1, u: [-6, 6], fl: [0, 1] }, W: { ax: "z", c: -6, n: -1, u: [-5, 5], u1: [-5, FZ], fl: [0, 1] }, E: { ax: "z", c: 6, n: 1, u: [-5, 5], u1: [-5, FZ], fl: [0, 1] },
      G: { ax: "x", c: 5, n: 1, u: [-6, 6], fl: [0] }, U: { ax: "x", c: FZ, n: 1, u: [-6, 6], fl: [1], g: "upperFront" },
    };
    const holes = { S: [[-2.2, 2.2, 0.95, 2.45], [3.3, 5.1, 0, 3.05]], G: [[-4.6, 4.6, 0, 2.8]], U: [[-4.8, -2.4, Y1, Y1 + 2.4], [2.4, 4.8, Y1, Y1 + 2.4]], W: [], E: [] };
    const fbox = (F, a, b, y0, y1, p0, p1, mat = "trim") => { const o = F.c + F.n * p0, d = p1 - p0; if (F.ax === "x") box(mat, a, y0, F.n > 0 ? o : o - d, b - a, y1 - y0, d, F.g); else box(mat, F.n > 0 ? o : o - d, y0, a, d, y1 - y0, b - a, F.g); };
    const free = (u0, u1, cuts) => { let iv = [[u0, u1]]; for (const [a, b] of cuts) { const nx = []; for (const [p, q] of iv) { if (b <= p || a >= q) nx.push([p, q]); else { if (a > p) nx.push([p, a]); if (b < q) nx.push([b, q]); } } iv = nx; } return iv.filter(([p, q]) => q - p > 0.08); };
    for (const [k, F] of Object.entries(FACES)) {
      for (const fl of F.fl) {
        const y0 = fl ? Y1 + 0.12 : 0.46, y1 = fl ? ROOF - 0.12 : H0 - 0.08, u = fl && F.u1 ? F.u1 : F.u;
        for (let y = y0; y + 0.3 < y1; y += 0.465) { const yb = Math.min(y + 0.42, y1); const cuts = holes[k].filter((h) => h[2] - 0.1 < yb && h[3] + 0.28 > y).map((h) => [h[0] - 0.2, h[1] + 0.2]); for (const [a, b] of free(u[0], u[1], cuts)) fbox(F, a, b, y, yb, 0, 0.025, "plaster"); }
      }
      for (const [a, b, y0, y1] of holes[k]) { // surrounds
        const low = y0 > 0.5;
        fbox(F, a - 0.15, a, y0 - (low ? 0.05 : 0), y1, 0, 0.07); fbox(F, b, b + 0.15, y0 - (low ? 0.05 : 0), y1, 0, 0.07);
        fbox(F, a - 0.22, b + 0.22, y1, y1 + 0.16, 0, 0.1); fbox(F, a - 0.3, b + 0.3, y1 + 0.16, y1 + 0.22, 0, 0.15);
        if (low) fbox(F, a - 0.22, b + 0.22, y0 - 0.12, y0 - 0.04, 0, 0.13);
      }
    }
    // fluted pilasters: ribs on the ground-floor corner pilasters, new pilasters on the first floor
    for (const [x, z, nx, nz] of [[-6, -5, 0, -1], [6, -5, 0, -1], [-6, -5, -1, 0], [6, -5, 1, 0], [-6, 5, -1, 0], [6, 5, 1, 0], [-6, 5, 0, 1], [6, 5, 0, 1]]) {
      const u = nz ? x - Math.sign(x) * 0.13 : z - Math.sign(z) * 0.13, F = nz ? { ax: "x", c: z, n: nz } : { ax: "z", c: x, n: nx };
      for (let i = -1; i <= 1; i++) fbox(F, u + i * 0.09 - 0.02, u + i * 0.09 + 0.02, 0.55, H0 - 0.2, 0.12, 0.15);
    }
    for (const [x, nx] of [[-6, -1], [6, 1]]) {
      const FS = { ax: "x", c: -5, n: -1 }, FX = { ax: "z", c: x, n: nx }, us = x - Math.sign(x) * 0.3;
      fbox(FS, us - 0.24, us + 0.24, Y1, ROOF - 0.45, 0, 0.1); for (let i = -1; i <= 1; i++) fbox(FS, us + i * 0.09 - 0.02, us + i * 0.09 + 0.02, Y1 + 0.1, ROOF - 0.55, 0.1, 0.125);
      fbox(FS, us - 0.3, us + 0.3, ROOF - 0.45, ROOF - 0.3, 0, 0.15);
      for (const zc of [-4.7, FZ - 0.35]) { fbox(FX, zc - 0.24, zc + 0.24, Y1, ROOF - 0.45, 0, 0.1); for (let i = -1; i <= 1; i++) fbox(FX, zc + i * 0.09 - 0.02, zc + i * 0.09 + 0.02, Y1 + 0.1, ROOF - 0.55, 0.1, 0.125); fbox(FX, zc - 0.3, zc + 0.3, ROOF - 0.45, ROOF - 0.3, 0, 0.15); }
    }
    // stepped crowning cornice on the parapet (edge strips, the roof terrace stays open)
    const L = FZ + 5;
    for (const [d, h, y] of [[0.18, 0.1, ROOF + 0.75], [0.32, 0.09, ROOF + 0.85]]) {
      box("trim", -6 - d, y, -5 - d, 12 + 2 * d, h, 0.15 + d, "roof"); box("trim", -6 - d, y, FZ - 0.15, 12 + 2 * d, h, 0.15 + d, "roof");
      box("trim", -6 - d, y, -5, 0.15 + d, h, L, "roof"); box("trim", 5.85, y, -5, 0.15 + d, h, L, "roof");
    }
  }
  // roof slab and parapet, pergola on the roof terrace
  box("trim", -6, ROOF, -5, 12, 0.25, FZ + 5, "roof"); box("trim", -6, ROOF + 0.25, -5, 12, 0.5, 0.15, "roof"); box("trim", -6, ROOF + 0.25, FZ - 0.15, 12, 0.5, 0.15, "roof");
  box("trim", -6, ROOF + 0.25, -5, 0.15, 0.5, FZ + 5, "roof"); box("trim", 5.85, ROOF + 0.25, -5, 0.15, 0.5, FZ + 5, "roof");
  // apartment A2-1 on the second floor, above the duplex: set back behind pergola terraces on the garden side (+z, west on
  // the plan) and on the north side (-x), as on the promoter's level-2 plan; an exterior volume only
  {
    const y0 = ROOF + 0.25, H2 = 3.0, y1 = y0 + H2, vx0 = -6 + 1.6, vx1 = 6 - 0.03, vz0 = -5 + 0.03, vz1 = FZ - 1.55;
    box("plaster", vx0, y0, vz0, vx1 - vx0, H2, vz1 - vz0, "roof"); box("trim", vx0, y1, vz0, vx1 - vx0, 0.22, vz1 - vz0, "roof");
    const faces = [ // plane, outward normal, extent, terrace side
      { ax: "x", c: vz0, n: -1, u: [vx0, vx1], terr: false }, { ax: "x", c: vz1, n: 1, u: [vx0, vx1], terr: true },
      { ax: "z", c: vx0, n: -1, u: [vz0, vz1], terr: true }, { ax: "z", c: vx1, n: 1, u: [vz0, vz1], terr: false },
    ];
    const fb = (F, a, b, ya, yb, p0, p1, mat = "trim") => { const o = F.c + F.n * p0, d = p1 - p0; if (F.ax === "x") box(mat, a, ya, F.n > 0 ? o : o - d, b - a, yb - ya, d, "roof"); else box(mat, F.n > 0 ? o : o - d, ya, a, d, yb - ya, b - a, "roof"); };
    for (const F of faces) {
      const L = F.u[1] - F.u[0], n = Math.max(1, Math.floor(L / 3.3)), holes = [];
      for (let k = 0; k < n; k++) { const c = F.u[0] + (k + 0.5) * L / n, w = F.terr ? 1.9 : 1.3; holes.push([c - w / 2, c + w / 2, F.terr ? y0 + 0.05 : y0 + 0.9, y0 + 2.35]); }
      for (let y = y0 + 0.14; y + 0.3 < y1 - 0.1; y += 0.465) {
        const yb = Math.min(y + 0.42, y1 - 0.1); let iv = [[F.u[0], F.u[1]]];
        for (const [a, b] of holes.filter((h) => h[2] - 0.12 < yb && h[3] + 0.26 > y).map((h) => [h[0] - 0.19, h[1] + 0.19])) { const nx = []; for (const [p, q] of iv) { if (b <= p || a >= q) nx.push([p, q]); else { if (a > p) nx.push([p, a]); if (b < q) nx.push([b, q]); } } iv = nx; }
        for (const [p, q] of iv) if (q - p > 0.06) fb(F, p, q, y, yb, 0, 0.03, "plaster");
      }
      for (const [a, b, ya, yb] of holes) {
        fb(F, a, b, ya, yb, -0.06, 0.005, "glassDark"); fb(F, a, b, yb - 0.62, yb - 0.58, 0.005, 0.03, "bronze"); fb(F, (a + b) / 2 - 0.02, (a + b) / 2 + 0.02, ya, yb, 0.005, 0.03, "bronze");
        fb(F, a - 0.15, a, ya, yb, 0, 0.075); fb(F, b, b + 0.15, ya, yb, 0, 0.075); fb(F, a - 0.21, b + 0.21, yb, yb + 0.15, 0, 0.1); fb(F, a - 0.28, b + 0.28, yb + 0.15, yb + 0.21, 0, 0.16);
        if (ya > y0 + 0.5) fb(F, a - 0.2, b + 0.2, ya - 0.09, ya - 0.02, 0, 0.13);
      }
      fb(F, F.u[0] - 0.1, F.u[1] + 0.1, y1 - 0.1, y1 + 0.15, 0, 0.07);
      fb(F, F.u[0], F.u[1], y1 + 0.22, y1 + 0.85, -0.15, 0);
      fb(F, F.u[0] - 0.16, F.u[1] + 0.16, y1 + 0.85, y1 + 0.93, 0, 0.16); fb(F, F.u[0] - 0.24, F.u[1] + 0.24, y1 + 0.93, y1 + 1.01, 0, 0.24); fb(F, F.u[0] - 0.3, F.u[1] + 0.3, y1 + 1.01, y1 + 1.08, 0, 0.3);
    }
    // terraces: tiled floor, pergola posts along the parapet, beams and slats over the strips, planters
    box("stone2", -5.85, y0, -4.85, 11.7, 0.02, 0.01 + (FZ - 0.15) + 4.85 - (FZ - 0.15 - (FZ - 0.15)), "roof");
    const PH = 2.55, gz = FZ - 0.4, nx0 = -5.6;
    for (let x = -5.6; x <= 5.7; x += 2.8) { box("trim", x - 0.08, y0, gz - 0.08, 0.16, PH, 0.16, "roof"); }
    for (let z = -4.6; z < gz - 1; z += 2.8) { box("trim", nx0 - 0.08, y0, z - 0.08, 0.16, PH, 0.16, "roof"); }
    box("trim", -5.8, y0 + PH, gz - 0.07, 11.6, 0.22, 0.14, "roof"); box("trim", nx0 - 0.07, y0 + PH, -4.8, 0.14, 0.22, gz + 4.8, "roof");
    for (let x = -5.7; x < 5.8; x += 0.3) box("trim", x - 0.022, y0 + PH + 0.2, vz1 - 0.05, 0.045, 0.18, gz - vz1 + 0.3, "roof");
    for (let z = -4.8; z < vz1; z += 0.3) box("trim", nx0 - 0.15, y0 + PH + 0.2, z - 0.022, vx0 - nx0 + 0.2, 0.18, 0.045, "roof");
    for (const [x, z] of [[-5.5, gz - 0.3], [5.4, gz - 0.3], [-5.5, -4.5]]) { box("plaster", x - 0.28, y0, z - 0.28, 0.56, 0.5, 0.56, "roof"); box("hedge", x - 0.24, y0 + 0.5, z - 0.24, 0.48, 0.35, 0.48, "roof"); }
    for (const x of [-2.2, -1.2]) { at("white", rbox(0.7, 0.3, 1.9, 0.04), x, y0, vz1 + 1.05, Math.PI / 2, undefined, "roof"); }
  }
  for (let x = -5.8; x <= 5.8; x += 0.5) box("trim", x, Y1 + H1 - 0.2, FZ, 0.08, 0.14, 5 - FZ, "upperSlabFront");
  // first-floor interior: bedroom (bed facing the garden), a partition, a desk
  box("plaster", -6, Y1, -0.5, 12, H1, 0.12);
  box("oak", -1.2, Y1, -0.38, 2.4, 1.1, 0.08); // headboard panel
  at("bedding", rbox(1.9, 0.5, 2.1, 0.08), 0, Y1, 0.75); at("linen", rbox(1.95, 0.08, 1.2, 0.03), 0, Y1 + 0.48, 1.2); at("throwM", rbox(2.0, 0.05, 0.5, 0.02), 0, Y1 + 0.53, 1.55);
  for (const x of [-0.5, 0.5]) at("linen", rbox(0.7, 0.18, 0.4, 0.08), x, Y1 + 0.5, -0.1);
  for (const x of [-1.3, 1.3]) { at("oak", rbox(0.5, 0.5, 0.4, 0.02), x, Y1, -0.2); at("brass", new THREE.CylinderGeometry(0.06, 0.08, 0.02, 20), x, Y1 + 0.51, -0.2); at("brass", new THREE.CylinderGeometry(0.008, 0.008, 0.28, 8).translate(0, 0.14, 0), x, Y1 + 0.52, -0.2); at("linen", new THREE.CylinderGeometry(0.11, 0.14, 0.18, 28, 1, true).translate(0, 0.86, 0), x, Y1, -0.2); at("glow", new THREE.SphereGeometry(0.04, 12, 8), x, Y1 + 0.82, -0.2); }
  at("oak", rbox(1.4, 0.04, 0.6, 0.01), -4.3, Y1 + 0.74, 2.6); at("metal", rbox(0.04, 0.74, 0.5, 0.01), -4.95, Y1, 2.6); at("metal", rbox(0.04, 0.74, 0.5, 0.01), -3.65, Y1, 2.6);
  box("plaster", 3.0, Y1, -0.5, 0.12, H1, FZ + 0.5);
  at("fabric", rbox(1.2, 0.45, 0.9, 0.1), 4.4, Y1, 1.4, -0.4); // reading chair
  // ——— ground floor furniture
  // living: L-shaped sofa facing the fireplace wall, rug, round coffee table, floor lamp, plants
  const sx = 1.4, sz0 = -0.4;
  box("rug", 1.0, 0.04, -1.3, 4.2, 0.012, 3.6);
  at("fabric", rbox(0.95, 0.42, 3.2, 0.08), sx, 0.04, sz0 + 1.6 - 1.6 + 1.6, 0); // seat run along z
  at("fabric", rbox(0.25, 0.78, 3.2, 0.1), sx - 0.48, 0.04, sz0 + 1.6, 0);
  at("fabric", rbox(1.9, 0.42, 0.95, 0.08), sx + 0.5, 0.04, sz0 + 3.0, 0);
  at("fabric", rbox(1.9, 0.78, 0.25, 0.1), sx + 0.5, 0.04, sz0 + 3.46, 0);
  for (let k = 0; k < 3; k++) at("cushion", rbox(0.75, 0.16, 0.95, 0.08), sx + 0.05, 0.46, sz0 + 0.55 + k * 1.0);
  at("cushion", rbox(0.5, 0.42, 0.14, 0.07), sx - 0.25, 0.6, sz0 + 0.3, 1.2); at("throwM", rbox(0.45, 0.4, 0.13, 0.07), sx - 0.25, 0.6, sz0 + 2.6, 1.4);
  at("oak", new THREE.CylinderGeometry(0.62, 0.62, 0.06, 48).translate(0, 0.38, 0), 3.2, 0.04, 0.6);
  at("oak", new THREE.CylinderGeometry(0.5, 0.42, 0.34, 48).translate(0, 0.17, 0), 3.2, 0.04, 0.6);
  at("book", rbox(0.32, 0.05, 0.24, 0.01), 3.05, 0.45, 0.55, 0.3); at("white", new THREE.CylinderGeometry(0.1, 0.07, 0.14, 24).translate(0, 0.07, 0), 3.4, 0.45, 0.75);
  at("brass", new THREE.CylinderGeometry(0.15, 0.15, 0.02, 32), 1.0, 0.05, -1.4); at("brass", new THREE.CylinderGeometry(0.012, 0.012, 1.55, 8).translate(0, 0.78, 0), 1.0, 0.05, -1.4);
  at("linen", new THREE.CylinderGeometry(0.2, 0.24, 0.3, 32, 1, true).translate(0, 1.6, 0), 1.0, 0.05, -1.4);
  // dining: oak table, six chairs, linear pendant
  const dx = -3.1, dz = 2.3;
  at("oak", rbox(2.2, 0.05, 1.0, 0.02), dx, 0.72, dz); for (const [ox, oz] of [[-0.95, -0.4], [0.95, -0.4], [-0.95, 0.4], [0.95, 0.4]]) at("metal", rbox(0.05, 0.72, 0.05, 0.01), dx + ox, 0.04, dz + oz);
  for (const ox of [-0.7, 0, 0.7]) for (const s of [-1, 1]) { at("cushion", rbox(0.46, 0.06, 0.46, 0.03), dx + ox, 0.46, dz + s * 0.78); at("cushion", rbox(0.46, 0.45, 0.06, 0.03), dx + ox, 0.5, dz + s * 1.0); for (const [lx, lz] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) box("metal", dx + ox + lx - 0.015, 0.04, dz + s * 0.78 + lz - 0.015, 0.03, 0.43, 0.03); }
  at("brass", rbox(1.6, 0.04, 0.08, 0.02), dx, 2.1, dz); box("metal", dx - 0.6, 2.14, dz, 0.01, H0 - 2.14, 0.01); box("metal", dx + 0.6, 2.14, dz, 0.01, H0 - 2.14, 0.01);
  box("cove", dx - 0.78, 2.08, dz - 0.02, 1.56, 0.01, 0.04);
  // kitchen: marble island, back run of oak cabinets with white uppers, pendants
  at("cabinet", rbox(2.8, 0.9, 1.0, 0.02), -1.0, 0.04, -2.2); at("marble", rbox(2.9, 0.05, 1.1, 0.01), -1.0, 0.94, -2.2);
  for (const ox of [-0.8, 0, 0.8]) { at("cushion", rbox(0.4, 0.06, 0.4, 0.03), -1.0 + ox, 0.72, -1.45); box("metal", -1.0 + ox - 0.02, 0.04, -1.47, 0.04, 0.68, 0.04); at("metal", new THREE.CylinderGeometry(0.17, 0.17, 0.015, 24), -1.0 + ox, 0.05, -1.45); }
  box("cabinet", -5.7, 0.04, -4.75, 5.0, 0.9, 0.6); box("marble", -5.7, 0.94, -4.78, 5.0, 0.04, 0.64);
  box("white", -5.7, 1.6, -4.75, 3.2, 0.8, 0.38); box("cabinet", -0.7, 0.04, -4.75, 0.7, 2.4, 0.6);
  for (const ox of [-1.8, -1.0, -0.2]) { box("metal", ox, 2.2, -2.21, 0.01, H0 - 2.2, 0.01); at("brass", new THREE.SphereGeometry(0.2, 32, 12, 0, 6.3, 0, 1.5).translate(0, -0.02, 0), ox, 2.2, -2.2); at("glow", new THREE.SphereGeometry(0.06, 16, 10), ox, 2.12, -2.2); }
  // stairs along the west wall
  for (let k = 0; k < 14; k++) box("oak", -5.75, 0.2 + k * 0.23, -4.6 + k * 0.27, 1.0, 0.05, 0.3);
  // indoor plants
  const blob = (det = 2) => { let g = new THREE.IcosahedronGeometry(1, det); g.deleteAttribute("normal"); g.deleteAttribute("uv"); g = mergeVertices(g); const p = g.attributes.position, o = r() * 9; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.14 * Math.sin(x * 3.3 + o) * Math.sin(z * 3.1 + o) - (y < -0.3 ? 0.25 * (-0.3 - y) : 0); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); g = g.toNonIndexed(); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };
  const colorize = (g, c1, c2) => { const n = g.attributes.position.count, cols = new Float32Array(n * 3), a = new THREE.Color(c1), b = new THREE.Color(c2), t = new THREE.Color(), p = g.attributes.position, sd = r() * 40; for (let i = 0; i < n; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), nz = 0.5 + 0.5 * Math.sin(X * 5 + sd) * Math.sin(Z * 4.6 + sd) * Math.cos(Y * 3.7); t.copy(a).lerp(b, nz * 0.6 + clamp(Y) * 0.4).multiplyScalar(0.62 + 0.38 * clamp(Y * 0.5 + 0.5)); cols.set([t.r, t.g, t.b], i * 3); } g.setAttribute("color", new THREE.BufferAttribute(cols, 3)); return g; };
  // ——— foliage made of leaf and flower cards (normals pointing out of the crown, for soft volumetric light)
  const leafTex = (kind) => tex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const leaf = (x, y, a, L, W, col) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(W, L * 0.45, 0, L); g.quadraticCurveTo(-W, L * 0.45, 0, 0); g.fill(); g.strokeStyle = "rgba(0,0,0,.18)"; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 2); g.lineTo(0, L - 2); g.stroke(); g.restore(); };
    const bell = (x, y, a, R, col) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, R * 0.55, R, 0, 0, 6.3); g.fill(); g.fillStyle = "rgba(255,255,255,.25)"; g.beginPath(); g.ellipse(-R * 0.15, -R * 0.3, R * 0.18, R * 0.4, 0, 0, 6.3); g.fill(); g.restore(); };
    if (kind === "jac") {
      for (let i = 0; i < 26; i++) leaf(w / 2 + (r() - 0.5) * w * 0.8, h / 2 + (r() - 0.5) * h * 0.8, r() * 6.3, 22 + r() * 16, 5 + r() * 3, `rgb(${50 + r() * 30 | 0},${80 + r() * 40 | 0},${40 + r() * 20 | 0})`);
      for (let c = 0; c < 9; c++) { const cx = w * (0.15 + r() * 0.7), cy = h * (0.15 + r() * 0.7); for (let i = 0; i < 16; i++) { const v = r(); bell(cx + (r() - 0.5) * 50, cy + (r() - 0.5) * 50, r() * 6.3, 8 + r() * 6, `rgb(${110 + v * 50 | 0},${88 + v * 40 | 0},${190 + v * 50 | 0})`); } }
    } else if (kind === "lav") {
      for (let i = 0; i < 18; i++) { const x = 20 + r() * (w - 40); g.strokeStyle = "#6f7d55"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, h); g.lineTo(x + (r() - 0.5) * 30, 40 + r() * 60); g.stroke(); }
      for (let i = 0; i < 18; i++) { const x = 20 + r() * (w - 40), y0 = 30 + r() * 70; for (let k = 0; k < 9; k++) bell(x + (r() - 0.5) * 6, y0 + k * 8, 0, 4 + r() * 2, `rgb(${105 + r() * 30 | 0},${95 + r() * 25 | 0},${175 + r() * 40 | 0})`); }
    } else {
      const base = kind === "olive" ? [92, 108, 78] : kind === "hedge" ? [44, 74, 36] : [52, 86, 40];
      for (let i = 0; i < (kind === "hedge" ? 70 : 46); i++) { const v = 0.75 + r() * 0.5; leaf(w / 2 + (r() - 0.5) * w * 0.86, h / 2 + (r() - 0.5) * h * 0.86, r() * 6.3, kind === "olive" ? 34 + r() * 10 : 22 + r() * 14, kind === "olive" ? 4 : 8 + r() * 4, `rgb(${base[0] * v | 0},${base[1] * v | 0},${base[2] * v | 0})`); }
    }
  });
  const foliageMat = (kind) => windy(new THREE.MeshStandardMaterial({ map: leafTex(kind), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75 }), kind === "hedge" ? 0.004 : 0.02);
  M.fJac = foliageMat("jac"); M.fJacOut = foliageMat("jac"); M.fGreen = foliageMat("green"); M.fOlive = foliageMat("olive"); M.fHedge = foliageMat("hedge"); M.fLav = foliageMat("lav");
  const card = (bin, cx, cy, cz, size, nrm) => {
    const g = new THREE.PlaneGeometry(size, size); const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6.3, r() * 6.3, r() * 6.3)); g.applyQuaternion(q);
    const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, nrm.x, nrm.y, nrm.z);
    g.translate(cx, cy, cz); (bins[bin] = bins[bin] || []).push(g.toNonIndexed());
  };
  const crown = (bin, x, y, z, rx, ry, rz, n, size) => { const c = new THREE.Vector3(x, y, z), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { const u = r() * 2 - 1, th = r() * 6.28, rr = Math.cbrt(r()); v.set(Math.sqrt(1 - u * u) * Math.cos(th), u, Math.sqrt(1 - u * u) * Math.sin(th)); const p = new THREE.Vector3(v.x * rx * rr, v.y * ry * rr, v.z * rz * rr).add(c); const nrm = new THREE.Vector3(v.x, v.y * 1.3 + 0.25, v.z).normalize(); card(bin, p.x, p.y, p.z, size * (0.8 + r() * 0.4), nrm); } };
  const branches = (x, z, h, spread, k, mat) => { at(mat, new THREE.CylinderGeometry(0.06 * h / 2, 0.1 * h / 2, h, 9).translate(0, h / 2, 0), x, 0, z); for (let i = 0; i < k; i++) { const a = i * 2.4 + r(), bl = spread * (0.7 + r() * 0.4); const g = new THREE.CylinderGeometry(0.025, 0.06, bl, 6).translate(0, bl / 2, 0); g.rotateZ(0.6 + r() * 0.35); g.rotateY(a); at(mat, g, x, h * (0.55 + r() * 0.25), z); } };
  const tree = (x, z, h, crownR, c1, c2, n = 10, potted = false) => {
    if (potted) at("pot", new THREE.CylinderGeometry(0.32, 0.25, 0.6, 24).translate(0, 0.3, 0), x, 0.04, z);
    at("trunk", new THREE.CylinderGeometry(0.04 * h, 0.07 * h, h, 8).translate(0, h / 2, 0), x, potted ? 0.6 : 0, z);
    const crownSz = crownR; for (let k = 0; k < n; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * crownSz; const s = crownSz * (0.35 + r() * 0.25); at("leaf", colorize(blob(), c1, c2), x + Math.cos(a) * d, (potted ? 0.6 : 0) + h + (1 - d / crownSz) * crownSz * 0.5 + r() * 0.3, z + Math.sin(a) * d, r() * 6, [s * 1.2, s * 0.85, s * 1.2]); }
  };
  for (const [x, z] of [[5.2, 3.9], [-5.3, 4.3]]) { at("pot", new THREE.CylinderGeometry(0.3, 0.22, 0.55, 28).translate(0, 0.275, 0), x, 0.04, z); branches(x, z, 1.3, 0.35, 3, "trunk"); crown("fGreen", x, 1.55, z, 0.45, 0.5, 0.45, 90, 0.34); }
  // ——— garden: deck, lawn, pool, loungers, hedges, palms and an olive tree
  box("deck", -9, 0, 5, 19, 0.06, 3.2);
  const px0 = -1.5, pz0 = 9.2, pw = 8, pd = 3.4;
  { const x0 = px0 - 0.35, x1 = px0 + pw + 0.35, z0 = pz0 - 0.35, z1 = pz0 + pd + 0.35; box("lawn", -9, 0, 8.2, 19, 0.05, z0 - 8.2); box("lawn", -9, 0, z1, 19, 0.05, 15 - z1); box("lawn", -9, 0, z0, x0 + 9, 0.05, z1 - z0); box("lawn", x1, 0, z0, 10 - x1, 0.05, z1 - z0); }
  box("coping", px0 - 0.35, 0.02, pz0 - 0.35, pw + 0.7, 0.07, 0.35); box("coping", px0 - 0.35, 0.02, pz0 + pd, pw + 0.7, 0.07, 0.35); box("coping", px0 - 0.35, 0.02, pz0, 0.35, 0.07, pd); box("coping", px0 + pw, 0.02, pz0, 0.35, 0.07, pd);
  { // the basin, open at the top: floor 1.2 m deep at the steps end, 1.6 m at the far end
    const x0 = px0, x1 = px0 + pw, z0 = pz0, z1 = pz0 + pd, top = 0.02, d0 = -1.2, d1 = -1.6, P = [], UV = [];
    const quad = (a, b, c, d, uva, uvb, uvc, uvd) => { P.push(...a, ...b, ...c, ...a, ...c, ...d); UV.push(...uva, ...uvb, ...uvc, ...uva, ...uvc, ...uvd); };
    quad([x0, d0, z1], [x1, d1, z1], [x1, d1, z0], [x0, d0, z0], [x0, z1], [x1, z1], [x1, z0], [x0, z0]); // floor
    quad([x0, d0, z0], [x1, d1, z0], [x1, top, z0], [x0, top, z0], [x0, d0], [x1, d1], [x1, top], [x0, top]); // north wall (faces +z)
    quad([x1, d1, z1], [x0, d0, z1], [x0, top, z1], [x1, top, z1], [x1, d1], [x0, d0], [x0, top], [x1, top]); // south wall
    quad([x0, d0, z1], [x0, d0, z0], [x0, top, z0], [x0, top, z1], [z1, d0], [z0, d0], [z0, top], [z1, top]); // west wall
    quad([x1, d1, z0], [x1, d1, z1], [x1, top, z1], [x1, top, z0], [z0, d1], [z1, d1], [z1, top], [z0, top]); // east wall
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.computeVertexNormals();
    at("poolTile", g, 0, 0, 0);
    if (Q.get("water") !== "0") at("water", new THREE.PlaneGeometry(pw, pd).rotateX(-Math.PI / 2), px0 + pw / 2, -0.06, pz0 + pd / 2);
  }
  for (const x of [-6.2, -4.4]) { at("white", rbox(0.7, 0.3, 1.9, 0.04), x, 0.06, 10.6); at("linen", rbox(0.66, 0.08, 1.4, 0.04).rotateX(-0.5).translate(0, 0.25, -0.45), x, 0.25, 10.0); at("linen", rbox(0.68, 0.08, 1.2, 0.04), x, 0.36, 11.0); }
  at("oak", rbox(0.5, 0.4, 0.5, 0.03), -5.3, 0.06, 10.4);
  box("hedge", -9, 0, 14.6, 19, 1.4, 0.5); box("hedge", -9, 0, 5, 0.5, 1.4, 10.1); box("hedge", 9.5, 0, 5, 0.5, 1.4, 10.1);
  const hedgeCards = (x0, z0, sx, sz) => { const area = (sx + sz) * 2 * 1.4 + sx * sz; const n = Math.round(area * 26); for (let i = 0; i < n; i++) { const side = r(); let x, y, z, nr; if (side < 0.2) { x = x0 + r() * sx; z = z0 + r() * sz; y = 1.42; nr = new THREE.Vector3(0, 1, 0); } else { const f = Math.floor(r() * 4); y = 0.1 + r() * 1.3; if (f === 0) { x = x0 + r() * sx; z = z0 - 0.02; nr = new THREE.Vector3(0, 0, -1); } else if (f === 1) { x = x0 + r() * sx; z = z0 + sz + 0.02; nr = new THREE.Vector3(0, 0, 1); } else if (f === 2) { x = x0 - 0.02; z = z0 + r() * sz; nr = new THREE.Vector3(-1, 0, 0); } else { x = x0 + sx + 0.02; z = z0 + r() * sz; nr = new THREE.Vector3(1, 0, 0); } } card("fHedge", x + nr.x * r() * 0.08, y, z + nr.z * r() * 0.08, 0.32, nr.clone().add(new THREE.Vector3(0, 0.3, 0)).normalize()); } };
  hedgeCards(-9, 14.6, 19, 0.5); hedgeCards(-9, 5, 0.5, 10.1); hedgeCards(9.5, 5, 0.5, 10.1);
  box("plaster", -9.1, 0, 15.05, 19.2, 1.9, 0.2); box("plaster", -9.25, 0, 5, 0.2, 1.9, 10.25); box("plaster", 9.95, 0, 5, 0.2, 1.9, 10.25);
  const jacaranda = (x, z, h, cr) => {
    branches(x, z, h, cr * 0.9, 6, "jacTrunk");
    crown("fJac", x, h + cr * 0.45, z, cr * 1.05, cr * 0.5, cr * 1.05, Math.round(260 * cr), 0.62);
    crown("fJac", x, h + cr * 0.75, z, cr * 0.7, cr * 0.32, cr * 0.7, Math.round(90 * cr), 0.55);
    const pg = new THREE.PlaneGeometry(cr * 2.6, cr * 2.6); pg.rotateX(-Math.PI / 2); at("petalsDecal", pg, x, 0.07, z);
  };
  M.petalsDecal = new THREE.MeshBasicMaterial({ map: tex(256, 256, (g, w, h) => { for (let i = 0; i < 1100; i++) { const a = r() * 6.28, d = Math.pow(r(), 0.7) * w * 0.48; g.fillStyle = `rgba(${115 + r() * 40 | 0},${92 + r() * 30 | 0},${200 + r() * 40 | 0},${0.6 * (1 - d / (w * 0.5))})`; g.beginPath(); g.arc(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, 1.4 + r() * 2, 0, 6.3); g.fill(); } }), transparent: true, depthWrite: false });
  jacaranda(-6.4, 12.6, 2.6, 2.3);
  jacaranda(8.7, 9.8, 2.3, 1.7);
  // lavender along the hedge, a parasol and lanterns on the deck, stepping stones, outdoor sofa
  for (let x = -8.4; x < 9.2; x += 0.32) { if (x > -7.5 && x < -5.2) continue; for (let k = 0; k < 2; k++) { const g = new THREE.PlaneGeometry(0.55, 0.55); g.rotateY(r() * 3.1); g.translate(x + (r() - 0.5) * 0.2, 0.3, 14.15 + (r() - 0.5) * 0.3); (bins.fLav = bins.fLav || []).push(g.toNonIndexed()); } }
  at("oak", new THREE.CylinderGeometry(0.03, 0.03, 2.4, 10).translate(0, 1.2, 0), -3.2, 0.06, 11.2);
  at("canvas", new THREE.ConeGeometry(1.55, 0.45, 8, 1, true).translate(0, 2.35, 0), -3.2, 0.06, 11.2);
  for (const [x, z] of [[-8.2, 5.6], [-7.6, 5.6], [8.8, 5.7]]) { at("black", new THREE.BoxGeometry(0.26, 0.4, 0.26).translate(0, 0.2, 0), x, 0.06, z); at("glow", new THREE.CylinderGeometry(0.07, 0.07, 0.18, 12).translate(0, 0.2, 0), x, 0.06, z); }
  for (let k = 0; k < 5; k++) at("stone2", rbox(0.6, 0.04, 0.4, 0.02), 7.6 + (k % 2) * 0.25, 0.04, 8.4 + k * 0.9, 0.2);
  at("fabric", rbox(2.4, 0.38, 0.85, 0.08), 3.6, 0.06, 7.2); at("fabric", rbox(2.4, 0.55, 0.2, 0.08), 3.6, 0.06, 7.55); at("cushion", rbox(0.55, 0.4, 0.14, 0.06), 2.8, 0.44, 7.38, 0.1); at("cushion", rbox(0.55, 0.4, 0.14, 0.06), 4.4, 0.44, 7.38, -0.1);
  at("stone2", new THREE.CylinderGeometry(0.4, 0.4, 0.35, 32).translate(0, 0.175, 0), 3.6, 0.06, 6.3);
  // interior details: sheer curtains, art, kitchen hob and tap, vase, books, a bowl
  for (const x of [-4.4, 3.95]) { const g = new THREE.PlaneGeometry(0.75, 2.6, 24, 1); const q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin(q.getX(i) * 22) * 0.04); g.computeVertexNormals(); g.translate(0, 1.36, 0); at("sheer", g, x, 0.04, 4.62); }
  box("bronze", -5.76, 1.25, 1.55, 0.03, 1.3, 1.05); box("art", -5.73, 1.3, 1.6, 0.01, 1.2, 0.95);
  box("black", -4.4, 0.98, -4.72, 0.7, 0.01, 0.5); box("metal", -2.9, 0.98, -4.6, 0.03, 0.32, 0.03); box("metal", -2.9, 1.27, -4.6, 0.03, 0.03, 0.2);
  at("white", new THREE.CylinderGeometry(0.09, 0.12, 0.32, 24).translate(0, 0.16, 0), -0.4, 0.99, -2.2);
  for (let k = 0; k < 5; k++) { const g = new THREE.CylinderGeometry(0.006, 0.008, 0.6, 5).translate(0, 0.3, 0); g.rotateZ((r() - 0.5) * 0.6); g.rotateY(r() * 6); at("jacTrunk", g, -0.4, 1.25, -2.2); }
  crown("fJac", -0.4, 1.8, -2.2, 0.26, 0.2, 0.26, 26, 0.16);
  at("oak", new THREE.SphereGeometry(0.22, 24, 12, 0, 6.3, Math.PI / 2, Math.PI / 2).translate(0, 0.2, 0), -1.7, 0.99, -2.25);
  for (let k = 0; k < 4; k++) box(["book", "throwM", "white", "cushion"][k], 5.3, 0.04 + k * 0.05, 3.1, 0.3, 0.05, 0.22);
  // palms (trunk + feathered fronds)
  const frondTex = tex(128, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = "#4b5c2a"; g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 0); g.stroke(); for (let y = h - 20; y > 8; y -= 6) { const t = 1 - y / h, len = (w / 2 - 4) * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.05)); for (const s of [-1, 1]) { g.strokeStyle = `rgb(${40 + r() * 20 | 0},${70 + r() * 40 | 0},${28 + r() * 10 | 0})`; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w / 2 + s * len, y - 22 - r() * 8); g.stroke(); } } });
  CLAY_FROND.alphaMap = frondTex;
  M.frond = new THREE.MeshStandardMaterial({ map: frondTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 });
  windy(M.frond, 0.03);
  M.palmTrunk = std({ color: 0xffffff, roughness: 0.95, map: tex(64, 256, (g, w, h) => { for (let y = 0; y < h; y += 8) { g.fillStyle = y % 16 ? "#7a6247" : "#5c4935"; g.fillRect(0, y, w, 8); } }) });
  const palm = (x, z, h, lean) => {
    const tg = new THREE.CylinderGeometry(0.16, 0.24, h, 14, 12, true).translate(0, h / 2, 0); const p = tg.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + lean * y * y / h); } tg.computeVertexNormals(); at("palmTrunk", tg, x, 0, z);
    const tx = x + lean * h;
    for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.28 + r() * 0.2, L = 2.3 + r() * 0.5, dr = 0.3 + r() * 0.5; const g = new THREE.PlaneGeometry(1.0, L, 1, 10).translate(0, L / 2, 0); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i) / L; q.setZ(i, -dr * L * y * y + Math.abs(q.getX(i)) * 0.35); } g.rotateX(-Math.PI / 2 + 0.6 + r() * 0.25); g.rotateY(a); g.computeVertexNormals(); at("frond", g, tx, h, z); }
  };
  palm(9.0, 14.0, 6.2, 0.18); palm(-8.4, 7.6, 5.4, -0.15);
  // garden lights (bollards) and pool steps
  const bollards = [[-8.4, 8.4], [-8.4, 12.4], [8.9, 8.4], [8.9, 11.0], [-1.8, 13.9], [5.8, 13.9]];
  for (const [x, z] of bollards) { at("metal", new THREE.CylinderGeometry(0.06, 0.06, 0.6, 12).translate(0, 0.3, 0), x, 0, z); at("glow", new THREE.CylinderGeometry(0.055, 0.055, 0.1, 12).translate(0, 0.55, 0), x, 0, z); }

  // ——— blueprint floor, studio backdrop, and the real ground for the realistic part
  const blue = tex(2048, 2048, (g, w, h) => {
    g.fillStyle = "#efeeea"; g.fillRect(0, 0, w, h);
    const S = w / 120; // 120 m across
    g.strokeStyle = "rgba(100,110,125,.18)"; g.lineWidth = 1;
    for (let i = 0; i <= 120; i++) { g.beginPath(); g.moveTo(i * S, 0); g.lineTo(i * S, h); g.stroke(); g.beginPath(); g.moveTo(0, i * S); g.lineTo(w, i * S); g.stroke(); }
    g.strokeStyle = "rgba(60,70,85,.55)"; g.lineWidth = 3; const X = (x) => (x + 60) * S, Z = (z) => (z + 60) * S;
    const rect = (x0, z0, x1, z1) => g.strokeRect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0));
    rect(-9.3, -8.3, 10.2, 15.3); rect(-6.2, -5.2, 6.2, 5.2); rect(-1.9, 8.8, 6.9, 13.0);
    for (let k = 0; k < 9; k++) rect(-30 + k * 13.5 - 6, -30, -30 + k * 13.5 + 6, -20);
    for (let k = 0; k < 6; k++) rect(16 + (k % 2) * 14, -6 + (k >> 1) * 13, 27 + (k % 2) * 14, 4 + (k >> 1) * 13);
    g.setLineDash([12, 10]); g.strokeStyle = "rgba(90,100,110,.3)";
    g.beginPath(); g.moveTo(X(-60), Z(-13)); g.lineTo(X(60), Z(-13)); g.stroke(); g.beginPath(); g.moveTo(X(-60), Z(-17)); g.lineTo(X(60), Z(-17)); g.stroke();
    g.setLineDash([]); g.fillStyle = "rgba(90,100,110,.45)"; g.font = `${S * 0.9}px monospace`;
    g.fillText("A0-1 — DUPLEX S+3", X(-6), Z(-6.2)); g.fillText("12.00", X(-1), Z(-5.6)); g.fillText("JARDIN 118 m²", X(-1), Z(14.2));
  });
  const blueprintU = { uRev: { value: 1000 } };
  const bpMat = std({ map: blue, roughness: 1, color: 0xffffff });
  bpMat.onBeforeCompile = (sh) => { sh.uniforms.uRev = blueprintU.uRev; sh.vertexShader = "varying vec3 vBW;\n" + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n vBW = (modelMatrix * vec4(transformed,1.)).xyz;"); sh.fragmentShader = "uniform float uRev; varying vec3 vBW;\n" + sh.fragmentShader.replace("#include <alphatest_fragment>", "#include <alphatest_fragment>\n float bd = dot(vBW.xz, vec2(0.62, 0.78)) - uRev; if (bd < -0.05) discard;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.0,0.76,0.4) * 2.6 * (1. - smoothstep(0., 0.45, abs(bd)));"); };
  const blueprint = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), bpMat);
  blueprint.rotation.x = -Math.PI / 2; blueprint.position.y = -0.452; blueprint.receiveShadow = true; scene.add(blueprint);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), std({ color: 0x8e8a68, roughness: 1 }));
  // the ground surfaces (outer ground, blueprint, lawns, the residence's land) are cut open over the pool basin
  const poolHole = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), px0), new THREE.Plane(new THREE.Vector3(1, 0, 0), -(px0 + pw)), new THREE.Plane(new THREE.Vector3(0, 0, -1), pz0), new THREE.Plane(new THREE.Vector3(0, 0, 1), -(pz0 + pd))];
  for (const m of [ground.material, bpMat, M.lawn, M.base]) { m.clippingPlanes = poolHole; m.clipIntersection = true; }
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.46; ground.receiveShadow = true; scene.add(ground);
  // surroundings for the realistic part: low hedges, a few neighbour villas and trees beyond the garden walls
  const out = new THREE.Group(); scene.add(out);
  const villa = std({ color: 0xece6da, roughness: 0.95 });
  for (let i = 0; i < 60; i++) {
    const a = r() * 6.28, d = 30 + r() * 220, x = Math.cos(a) * d, z = Math.sin(a) * d; if (z > -2 && z < 40 && Math.abs(x) < 25) continue;
    const w = 9 + r() * 7, h = 3.4 * (1 + (r() > 0.5 ? 1 : 0)), dd = 9 + r() * 6;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), villa); m.position.set(x, h / 2 - 0.45, z); m.rotation.y = r() * 0.4; m.castShadow = m.receiveShadow = true; out.add(m);
  }
  const treeBin = [];
  for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 20 + r() * 70, x = Math.cos(a) * d, z = Math.sin(a) * d; if (z > -9 && z < 16 && x > -10 && x < 11) continue; const jac = r() < 0.3, hh = 2.4 + r() * 1.5, cr = 1.6 + r() * 1.2; branches(x, z, hh, cr * 0.8, 4, "trunk"); crown(jac ? "fJacOut" : r() < 0.5 ? "fOlive" : "fGreen", x, hh + cr * 0.4, z, cr, cr * 0.6, cr, Math.round(150 * cr), 0.7); }
  for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = 95 + r() * 160, x = Math.cos(a) * d, z = Math.sin(a) * d; const g = colorize(blob(), r() < 0.25 ? 0x6a55b5 : 0x3f5530, r() < 0.25 ? 0xa08be0 : 0x7d8f55); const sc = 2 + r() * 2.2; g.scale(sc, sc * 0.8, sc); g.translate(x, sc * 0.9 + 1, z); treeBin.push(g); }
  const treesOut = new THREE.Mesh(mergeGeometries(treeBin), M.leaf); treesOut.castShadow = true; out.add(treesOut);

  // ——— grass: instanced blades over the lawn, swaying
  const bladeGeo = new THREE.BufferGeometry();
  bladeGeo.setAttribute("position", new THREE.Float32BufferAttribute([-0.02, 0, 0, 0.02, 0, 0, -0.012, 0.09, 0.01, 0.012, 0.09, 0.01, 0, 0.18, 0.03], 3));
  bladeGeo.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0.4, 1, 0, 0.4, 1, 0, 0.5, 1, 0, 0.5, 1, 0, 0.6, 1], 3));
  bladeGeo.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  const grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide });
  grassMat.onBeforeCompile = (sh) => { sh.uniforms.uTime = U.uTime; sh.vertexShader = "uniform float uTime;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
    { vec4 ip = instanceMatrix * vec4(0.,0.,0.,1.); float k = position.y / 0.18; transformed.x += sin(uTime * 1.8 + ip.x * 0.9 + ip.z * 0.6) * 0.035 * k * k; transformed.z += cos(uTime * 1.4 + ip.x * 0.5) * 0.025 * k * k; }`); grassMat.userData.sh = sh; };
  const lawnRects = []; { const x0 = px0 - 0.35, x1 = px0 + pw + 0.35, z0 = pz0 - 0.35, z1 = pz0 + pd + 0.35; lawnRects.push([-8.6, 8.3, 18.2, z0 - 8.35], [-8.6, z1, 18.2, 14.45 - z1], [-8.6, z0, x0 + 8.6, z1 - z0], [x1, z0, 9.4 - x1, z1 - z0]); }
  const GN = 26000, grass = new THREE.InstancedMesh(bladeGeo, grassMat, GN); const gm = new THREE.Matrix4(), gq = new THREE.Quaternion(), gc = new THREE.Color();
  const tot = lawnRects.reduce((a, q) => a + q[2] * q[3], 0);
  for (let i = 0; i < GN; i++) { let t = r() * tot, q = lawnRects[0]; for (const rr of lawnRects) { if (t < rr[2] * rr[3]) { q = rr; break; } t -= rr[2] * rr[3]; } const x = q[0] + r() * q[2], z = q[1] + r() * q[3]; gq.setFromEuler(new THREE.Euler((r() - 0.5) * 0.4, r() * 6.3, (r() - 0.5) * 0.4)); const sc = 0.7 + r() * 0.8; gm.compose(new THREE.Vector3(x, 0.04, z), gq, new THREE.Vector3(sc, sc * (0.8 + r() * 0.6), sc)); grass.setMatrixAt(i, gm); gc.setRGB(0.18 + r() * 0.08, 0.3 + r() * 0.12, 0.1 + r() * 0.05); grass.setColorAt(i, gc); }
  grass.receiveShadow = true; if (Q.get("grass") !== "0") scene.add(grass);

  // ——— merge
  const real = new Map(); const meshes = [];
  const mk = (bin, parent) => { for (const [k, list] of Object.entries(bin)) { const geo = mergeGeometries(list, false); const m = new THREE.Mesh(geo, M[k]); m.castShadow = !["glass", "water", "cove", "fire", "lineGold", "rug", "stoneFloor", "deck", "lawn", "petalsDecal", "sheer"].includes(k); if (k === "petalsDecal") m.renderOrder = 1; m.receiveShadow = !["cove", "fire", "lineGold"].includes(k); if (k === "glass" || k === "water") m.renderOrder = 2; real.set(m, M[k]); meshes.push(m); parent.add(m); } };
  const house = new THREE.Group(); scene.add(house); mk(bins, house);
  const roofG = new THREE.Group(), upperFrontG = new THREE.Group(), upperSlabG = new THREE.Group(); house.add(roofG, upperFrontG, upperSlabG);
  mk(groups.roof, roofG); mk(groups.upperFront, upperFrontG); mk(groups.upperSlabFront, upperSlabG);

  // ——— the gold line, drawn across the blueprint to the door in the opening shot
  const pathPts = [new THREE.Vector3(-34, -0.44, 30), new THREE.Vector3(-20, -0.44, 22), new THREE.Vector3(-10.5, -0.44, 17.5), new THREE.Vector3(-9.6, -0.2, 12), new THREE.Vector3(-3, 0.08, 6.2), new THREE.Vector3(0, 0.08, 5.6)];
  const lineCurve = new THREE.CatmullRomCurve3(pathPts, false, "centripetal");
  const lineGeo = new THREE.TubeGeometry(lineCurve, 400, 0.035, 8, false);
  const goldLine = new THREE.Mesh(lineGeo, M.lineGold); goldLine.renderOrder = 3; scene.add(goldLine);
  const glowTex = tex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, "rgba(255,226,160,1)"); gr.addColorStop(0.3, "rgba(255,200,120,.4)"); gr.addColorStop(1, "rgba(255,190,110,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); spark.scale.set(1.6, 1.6, 1); scene.add(spark);

  // ——— jacaranda petals drifting down
  const PN = 260, pPos = new Float32Array(PN * 3), pSeed = new Float32Array(PN);
  const trees = [[-6.4, 12.6, 2.3, 5.2], [8.7, 9.8, 1.7, 4.4]];
  for (let i = 0; i < PN; i++) { const t = trees[i % 2]; pSeed[i] = r(); pPos[i * 3] = t[0] + (r() - 0.5) * t[2] * 2; pPos[i * 3 + 1] = r() * t[3]; pPos[i * 3 + 2] = t[1] + (r() - 0.5) * t[2] * 2; }
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  const petalTex = tex(32, 32, (g) => { g.fillStyle = "#9a83e0"; g.beginPath(); g.ellipse(16, 16, 12, 7, 0.6, 0, 6.3); g.fill(); });
  const petals = new THREE.Points(pGeo, new THREE.PointsMaterial({ map: petalTex, size: 0.09, transparent: true, alphaTest: 0.3, sizeAttenuation: true, color: 0xffffff }));
  scene.add(petals);
  const stepPetals = (dt, t) => { for (let i = 0; i < PN; i++) { const tr = trees[i % 2]; let y = pPos[i * 3 + 1] - dt * (0.25 + pSeed[i] * 0.3); pPos[i * 3] += Math.sin(t * 1.7 + pSeed[i] * 20) * dt * 0.25; pPos[i * 3 + 2] += Math.cos(t * 1.3 + pSeed[i] * 15) * dt * 0.18; if (y < 0.08) { y = tr[3] - r() * 0.8; pPos[i * 3] = tr[0] + (r() - 0.5) * tr[2] * 2; pPos[i * 3 + 2] = tr[1] + (r() - 0.5) * tr[2] * 2; } pPos[i * 3 + 1] = y; } pGeo.attributes.position.needsUpdate = true; };

  // ——— sky dome (gradient, sun glow, clouds, stars) for the realistic part
  const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() }, cl: { value: new THREE.Color() }, cd: { value: new THREE.Color() }, cover: { value: 0.45 }, stars: { value: 0 }, glow: { value: 1 }, mixReal: { value: 0 }, studio: { value: new THREE.Color(0xe8e6e1) } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2500, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: skyU,
    vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z = gl_Position.w; }",
    fragmentShader: `uniform vec3 top, hor, sunDir, sunCol, cl, cd, studio; uniform float cover, stars, glow, mixReal; varying vec3 vD;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<6;i++){ v+=a*n(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return v; }
      void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); vec3 c=mix(hor, top, pow(y,.5)); float s=max(dot(d,sunDir),0.);
        c += sunCol*(pow(s,8.)*.4 + pow(s,90.)*.8)*glow + sunCol*smoothstep(.9993,.9996,s)*5.*glow;
        vec2 uv=d.xz/(d.y+.12)*1.5; float f=fbm(uv+3.); float dens=smoothstep(1.-cover-.1,1.-cover+.18,f)*smoothstep(0.,.25,d.y);
        vec3 cc=mix(cd, cl, smoothstep(.3,.9,fbm(uv*1.7+4.))*.6 + pow(s,3.)*.5); c=mix(c, cc, dens*.88);
        c += vec3(step(.9986, h(floor(d.xz/(d.y+.3)*260.))))*stars*smoothstep(.05,.3,d.y)*(1.-dens);
        c = mix(c, hor, smoothstep(.08,0.,d.y)*.85);
        c = mix(studio, c, mixReal);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sky.frustumCulled = false; scene.add(sky);
  scene.fog = new THREE.Fog(0xffffff, 40, 400);

  // ——— lights
  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 140 });
  sun.target.position.set(0, 0, 3); scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xdfe8f0, 0x9a8c74, 0.8); scene.add(hemi);
  // warm interior lights (no shadows: cheap) and pool light
  const warm = [];
  for (const [x, y, z, i] of [[2.6, 2.8, 0.8, 6], [-3.1, 2.4, 2.3, 5], [-1.0, 2.4, -2.2, 5], [0, Y1 + 2.4, 1.0, 5], [5.4, 0.8, 0.2, 3]]) { const l = new THREE.PointLight(0xffc690, 0, 9, 1.6); l.position.set(x, y, z); l.userData.i = i; scene.add(l); warm.push(l); }
  const poolLight = new THREE.PointLight(0x5fd8ff, 0, 10, 1.5); poolLight.position.set(px0 + pw / 2, -0.6, pz0 + pd / 2); scene.add(poolLight);
  const gardenLights = bollards.map(([x, z]) => { const l = new THREE.PointLight(0xffc48a, 0, 5, 2); l.position.set(x, 0.7, z); scene.add(l); return l; });

  // ——— post: a soft bloom on lamps, fire, pool light and the gold line
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, 512, 512); ao.blendIntensity = 0.85; try { ao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.4, thickness: 1.2, scale: 1, samples: 8 }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 4, rings: 2, samples: 8 }); } catch (e) {} composer.addPass(ao); ao.enabled = Q.get("ao") === "1";
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.35, 0.55, 1.0); composer.addPass(bloom); const bloomOK = Q.get("bloom") !== "0";
  composer.addPass(new OutputPass());

  // ——— looks along the scroll
  const C = (h) => new THREE.Color(h);
  // 0 studio (maquette) · 1 day · 2 golden · 3 dusk · 4 night
  const LOOKS = [
    { el: 30, az: -50, sun: C(0xfff6ea), si: 3.6, hemi: 0.55, hs: C(0xffffff), hg: C(0xb9b4aa), top: C(0xe8e6e1), hor: C(0xe8e6e1), fog: C(0xe8e6e1), cl: C(0xffffff), cd: C(0xffffff), cover: 0, stars: 0, glow: 0, exp: 0.82, warm: 0, night: 0, env: 0.4 },
    { el: 36, az: -30, sun: C(0xfff2df), si: 3.2, hemi: 0.5, hs: C(0xd6e4f0), hg: C(0x8f8269), top: C(0x3e76c2), hor: C(0xcfdde8), fog: C(0xd2dee8), cl: C(0xffffff), cd: C(0xa4b4c6), cover: 0.45, stars: 0, glow: 1, exp: 0.9, warm: 0.5, night: 0, env: 0.3 },
    { el: 8, az: -62, sun: C(0xffad62), si: 2.6, hemi: 0.5, hs: C(0xdcc2ad), hg: C(0x6f5f4c), top: C(0x4b70ad), hor: C(0xf5c597), fog: C(0xebc7a3), cl: C(0xffd1a0), cd: C(0x907f90), cover: 0.5, stars: 0, glow: 1.4, exp: 1.08, warm: 0.7, night: 0.15, env: 0.35 },
    { el: -3, az: -70, sun: C(0xff7a4a), si: 0.08, hemi: 0.3, hs: C(0x6d6f98), hg: C(0x3a3440), top: C(0x26386a), hor: C(0xd88f78), fog: C(0x8a7790), cl: C(0xe49a88), cd: C(0x4a4462), cover: 0.5, stars: 0.25, glow: 0.8, exp: 1.3, warm: 1, night: 0.7, env: 0.15 },
    { el: -12, az: -70, sun: C(0x6a80b0), si: 0, hemi: 0.18, hs: C(0x40507c), hg: C(0x191922), top: C(0x091126), hor: C(0x26324f), fog: C(0x1f2840), cl: C(0x37425f), cd: C(0x121829), cover: 0.42, stars: 1, glow: 0, exp: 1.5, warm: 1.25, night: 1, env: 0.08 },
  ];
  const tc = new THREE.Color();
  const mixL = (a, b, t, k) => tc.copy(a[k]).lerp(b[k], t);
  // apply the reveal to every lit material of the scene once
  { const seen = new Set(); scene.traverse((o) => { if (!o.isMesh && !o.isInstancedMesh) return; for (const m of [].concat(o.material)) { if (!m || seen.has(m) || !m.isMeshStandardMaterial) continue; if (m === M.jac || m === M.fJac || m === M.jacTrunk || m === bpMat) continue; seen.add(m); reveal(m); } }); }
  // the whole residence around the duplex, for the zoom-out that ends the journey (replaces the generic neighbours)
  let RES = null;
  try { if (Q.get("res") !== "0") { RES = buildResidence(M, reveal); scene.add(RES.group); out.visible = false; ground.position.y = -0.62; for (const m of RES.groundMats) { m.clippingPlanes = poolHole; m.clipIntersection = true; } } } catch (e) { console.warn("residence", e); RES = null; }
  let resNight = 0;
  let clayOn = null;
  function setClay(on) {
    if (on === clayOn) return; clayOn = on;
    out.visible = true; ground.visible = true; blueprint.visible = true; sky.visible = true;
  }
  function setSweep(k) { // 0 = all maquette, 1 = all real
    RV.uRev.value = k <= 0 ? -1e4 : k >= 1 ? 1e4 : lerp(-24, 24, k);
    out.visible = !RES && k > 0.25; if (RES) RES.group.visible = k > 0.25; ground.visible = k > 0;
    skyU.mixReal.value = smooth(0.35, 0.95, k);
    goldLine.visible = spark.visible = k < 0.6; M.lineGold.color.setRGB(1, 0.82, 0.48).multiplyScalar(1 - smooth(0.2, 0.6, k));
    blueprintU.uRev.value = RV.uRev.value;
    scene.fog.near = lerp(90, 40, k); scene.fog.far = lerp(700, 400, k);
  }
  const envScene = new THREE.Scene(); const skyCopy = new THREE.Mesh(sky.geometry, sky.material); skyCopy.frustumCulled = false; envScene.add(skyCopy);
  let skyEnv = null, envAt = -9;
  const bakeEnv = (x) => { if (Math.abs(x - envAt) < 0.15) return; envAt = x; const rt = pm.fromScene(envScene, 0, 0.1, 4000); if (skyEnv) skyEnv.dispose(); skyEnv = rt; for (const m of [M.glass, M.water, M.metal, M.brass, M.bronze]) { m.envMap = rt.texture; m.needsUpdate = true; } };
  function setLook(x) {
    const i = Math.min(LOOKS.length - 2, Math.floor(x)), t = smooth(0, 1, x - i), a = LOOKS[i], b = LOOKS[i + 1];
    const el = THREE.MathUtils.degToRad(lerp(a.el, b.el, t)), az = THREE.MathUtils.degToRad(lerp(a.az, b.az, t));
    const dir = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    sun.position.copy(dir).multiplyScalar(60).add(sun.target.position);
    sun.color.copy(mixL(a, b, t, "sun")); sun.intensity = lerp(a.si, b.si, t) * smooth(-0.05, 0.06, Math.sin(el));
    hemi.color.copy(mixL(a, b, t, "hs")); hemi.groundColor.copy(mixL(a, b, t, "hg")); hemi.intensity = lerp(a.hemi, b.hemi, t);
    skyU.top.value.copy(mixL(a, b, t, "top")); skyU.hor.value.copy(mixL(a, b, t, "hor")); skyU.sunDir.value.copy(dir); skyU.sunCol.value.copy(mixL(a, b, t, "sun"));
    skyU.cl.value.copy(mixL(a, b, t, "cl")); skyU.cd.value.copy(mixL(a, b, t, "cd")); skyU.cover.value = lerp(a.cover, b.cover, t); skyU.stars.value = lerp(a.stars, b.stars, t); skyU.glow.value = lerp(a.glow, b.glow, t);
    scene.fog.color.copy(mixL(a, b, t, "fog")); renderer.setClearColor(scene.fog.color);
    renderer.toneMappingExposure = lerp(a.exp, b.exp, t); scene.environmentIntensity = lerp(a.env, b.env, t);
    const w = lerp(a.warm, b.warm, t), night = lerp(a.night, b.night, t);
    warm.forEach((l) => (l.intensity = l.userData.i * w));
    M.cove.color.setRGB(1, 0.88, 0.72).multiplyScalar(0.4 + 1.2 * w); M.glow.emissiveIntensity = 0.6 + 3 * w; M.fire.color.setRGB(1, 0.6, 0.25).multiplyScalar(0.6 + w);
    M.poolTile.emissiveIntensity = 1.4 * smooth(0.3, 1, night); poolLight.intensity = 14 * smooth(0.3, 1, night);
    POOL.uCaus.value = Math.min(1, sun.intensity / 2.2) * (1 - smooth(0.2, 0.7, night));
    gardenLights.forEach((l) => (l.intensity = 3 * smooth(0.4, 1, night)));
    M.glass.opacity = lerp(0.14, 0.06, night);
    resNight = Math.max(smooth(0.25, 0.85, night), 0.8 * smooth(0.55, 1, w)); if (RES) RES.setNight(resNight);
    if (x >= 1) bakeEnv(x);
  }

  // ——— camera path [progress, position, look-at]
  const KEYS = [
    [0.0, [30, 13, 36], [-1.5, 5.5, 2.5]],
    [0.09, [15, 7.5, 21], [0.5, 1.6, 3.5]],
    [0.17, [3.2, 1.75, 11.5], [1.0, 1.55, 4.0]],
    [0.25, [1.8, 1.6, 4.0], [5.6, 1.25, 0.2]],
    [0.34, [3.6, 1.65, 3.2], [-3.0, 1.2, 1.6]],
    [0.43, [1.8, 1.6, 0.2], [-2.0, 1.05, -3.6]],
    [0.52, [-1.0, 1.6, 3.2], [2.5, 1.1, 10.5]],
    [0.6, [-5.8, 1.45, 7.6], [3.5, 0.5, 11.2]],
    [0.68, [6.2, 1.1, 13.9], [-1.5, 1.7, 4.0]],
    [0.77, [16, 4.5, 20], [0, 2.4, 3]],
    [0.88, [14, 15, 15], [0, 1.4, 0.5]],
    [1.0, [10.5, 17.5, 9.5], [0.2, 0.8, 0.0]],
  ];
  const cp = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k[1])), false, "centripetal");
  const ctg = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k[2])), false, "centripetal");
  const uOf = (p) => { let k = 0; while (k < KEYS.length - 2 && p > KEYS[k + 1][0]) k++; return (k + clamp((p - KEYS[k][0]) / (KEYS[k + 1][0] - KEYS[k][0]))) / (KEYS.length - 1); };
  // look index along the scroll
  const lookOf = (p) => p < 0.14 ? 0 : p < 0.2 ? smooth(0.14, 0.2, p) * 1 : p < 0.5 ? 1 : p < 0.62 ? 1 + smooth(0.5, 0.62, p) : p < 0.7 ? 2 + smooth(0.62, 0.7, p) : p < 0.8 ? 3 + smooth(0.7, 0.8, p) : 4;

  // ——— finale: the roof settles back and the camera rises away until the whole residence is in view
  let sunWide = false; let lastF = 0;
  const SPLIT = 0.78; // the story above plays over [0, SPLIT] of the scroll, the zoom-out over the rest
  const RC = RES ? RES.centre : new THREE.Vector3(97, 0, -41);
  const FIN = [
    [[10.5, 17.5, 9.5], [0.2, 0.8, 0.0]],
    [[2, 30, 28], [6, 0.5, -4]],
    [[-26, 70, 66], [RC.x * 0.45, 0, RC.z * 0.45]],
    [[RC.x - 305, 237, RC.z + 196], [RC.x - 71, 0, RC.z - 64]],
  ];
  const fcp = new THREE.CatmullRomCurve3(FIN.map((k) => new THREE.Vector3(...k[0])), false, "centripetal");
  const fct = new THREE.CatmullRomCurve3(FIN.map((k) => new THREE.Vector3(...k[1])), false, "centripetal");
  const easeIO = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  let W = 0, Hh = 0, lastP = -1;
  function resize() { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; if (w === W && h === Hh) return; W = w; Hh = h; renderer.setSize(w, h, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); bloom.resolution.set(w / 2, h / 2); ao.setSize(w, h); camera.aspect = w / h; camera.fov = w / h < 1 ? 58 : 38; camera.updateProjectionMatrix(); lastP = -1; }
  let pCur = 0, tPrev = performance.now() / 1000; const perf = { acc: 0, n: 0 };
  const maxPR = Math.min(window.devicePixelRatio || 1, opts.maxDpr || 2);
  const setPR = (pr) => { renderer.setPixelRatio(pr); composer.setPixelRatio(pr); W = 0; resize(); };
  const look = new THREE.Vector3();
  function frame(p) {
    resize();
    const t = performance.now() / 1000, rawDt = t - tPrev, dt = Math.min(0.05, rawDt); tPrev = t; U.uTime.value = t;
    if (rawDt < 0.2) { perf.acc += rawDt; perf.n++; if (perf.n >= 45) { const avg = perf.acc / perf.n; perf.acc = 0; perf.n = 0; const pr = renderer.getPixelRatio();
      if (avg > 0.0205 && pr > 1.01) { setPR(Math.max(1, pr - 0.25)); } else if (avg < 0.0135 && pr < maxPR - 0.01) { setPR(Math.min(maxPR, pr + 0.25)); } } }
    pCur = p;
    const pAll = p, f = lastF = RES ? clamp((pAll - SPLIT) / (1 - SPLIT)) : 0; p = RES ? Math.min(1, pAll / SPLIT) : pAll;
    const u = uOf(p); camera.position.copy(cp.getPoint(u)); look.copy(ctg.getPoint(u));
    { const nr = f > 0 ? lerp(0.05, 4, smooth(0.08, 0.45, f)) : 0.05; if (Math.abs(camera.near - nr) > 1e-4) { camera.near = nr; camera.updateProjectionMatrix(); } }
    if (f > 0) {
      const e = easeIO(f); camera.position.copy(fcp.getPoint(e)); look.copy(fct.getPoint(e));
      if (camera.aspect < 1) { // portrait: stand further back and lift the residence into the top half, above the card
        const back = new THREE.Vector3(71, 0, 64).multiplyScalar(smooth(0.5, 1, f)); camera.position.add(back); look.add(back);
        camera.position.sub(look).multiplyScalar(opts.reel ? 1 - 0.3 * e : 1 + 0.22 * e).add(look);
        const d = look.clone().sub(camera.position), right = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(right, d).normalize();
        const sh = up.multiplyScalar(-0.15 * d.length() * smooth(0.5, 1, f)); camera.position.add(sh); look.add(sh);
      }
    }
    // a slow breathing drift so the frame is never frozen
    camera.position.x += Math.sin(t * 0.31) * 0.06; camera.position.y += Math.sin(t * 0.43) * 0.035; look.x += Math.sin(t * 0.27 + 1) * 0.05;
    camera.lookAt(look);
    const sweep = smooth(0.115, 0.205, p); setSweep(sweep); const clay = sweep < 0.02;
    setLook(sweep < 1 ? sweep : Math.max(1, lookOf(p)) - 1.65 * smooth(0.12, 0.7, f));
    // golden hour over the residence: the sun's shadow frustum widens from the house to the whole plot
    const wide = f > 0.3;
    if (wide !== sunWide) { sunWide = wide; const sc = sun.shadow.camera, h = wide ? 190 : 22; Object.assign(sc, { left: -h, right: h, top: h, bottom: -h, far: wide ? 1000 : 140 }); sc.updateProjectionMatrix(); sun.shadow.normalBias = wide ? 0.25 : 0.03; sun.shadow.bias = wide ? -0.0006 : -0.0002; sun.target.position.copy(wide ? RC : new THREE.Vector3(0, 0, 3)); }
    if (wide) { // light from the left of the last shot, low, so long shadows run across the streets and patios
      const d = sun.position.clone().sub(sun.target.position).normalize(), side = new THREE.Vector3(-0.79, 0.19, -0.58).normalize(); d.lerp(side, smooth(0.3, 0.8, f)).normalize(); sun.position.copy(RC).addScaledVector(d, 450);
      const k = smooth(0.3, 0.85, f); sun.intensity *= lerp(1, 1.7, k); hemi.intensity *= lerp(1, 0.5, k); scene.environmentIntensity *= lerp(1, 0.55, k); }
    if (f > 0) { scene.fog.near = lerp(40, opts.reel ? 480 : 300, smooth(0, 0.7, f)); scene.fog.far = lerp(400, opts.reel ? 1500 : 880, smooth(0, 0.7, f)); }
    const g = 0.08 + 0.92 * smooth(0.0, 0.12, p); const n = Math.floor(lineGeo.index.count * g / 6) * 6; lineGeo.setDrawRange(0, n);
    spark.position.copy(lineCurve.getPoint(Math.max(0.001, g))); const sp = 1.3 + Math.sin(t * 4) * 0.25; spark.scale.set(sp, sp, 1);
    // cut-away: the roof lifts and the upper garden facade and terrace slide away
    const cut = smooth(0.8, 0.93, p) * (1 - smooth(0.0, 0.32, f));
    roofG.position.y = cut * 9; roofG.visible = cut < 0.99;
    upperFrontG.position.set(0, cut * 1.5, cut * 9); upperFrontG.visible = cut < 0.98;
    upperSlabG.position.set(0, cut * 0.8, cut * 6); upperSlabG.visible = cut < 0.98;
    // life: fire flicker, water ripples, petals
    M.fire.color.multiplyScalar(0.88 + 0.12 * Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1));
    if (M.water.normalMap) { M.water.normalMap.offset.x = t * 0.02; M.water.normalMap.offset.y = t * 0.013; }
    stepPetals(dt, t);
    bloom.strength = lerp(0.2, 0.6, clamp((lookOf(p) - 1) / 3)) * smooth(0.95, 1, sweep); bloom.enabled = bloomOK && sweep > 0.95;
    sky.position.copy(camera.position);
    composer.render();
  }
  // screen positions of the bloc letters and of A0-1, for the labels drawn over the last shot
  const BLOC_C = [["A", -32, -81.5], ["D", -32, -38.5], ["E", -32, 11.5], ["H", -32, 71.5], ["B", 32, -81.5], ["C", 32, -38.5], ["F", 32, 11.5], ["G", 32, 71.5]];
  const lv = new THREE.Vector3();
  function labels() {
    if (!RES || lastF < 0.5) return null;
    const out = [], Wc = canvas.clientWidth, Hc = canvas.clientHeight;
    const push = (id, v) => { v.project(camera); out.push({ id, x: (v.x + 1) / 2 * Wc, y: (1 - v.y) / 2 * Hc, vis: v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 }); };
    for (const [id, x, z] of BLOC_C) push(id, lv.set(x, 12.5, z).applyMatrix4(RES.group.matrixWorld));
    push("A0-1", lv.set(0, 8.2, 0));
    return out;
  }
  const draw = (p) => frame(p);
  // compile every shader up front so the switch from maquette to real scene never stutters
  setClay(true); setSweep(0.5); setLook(1); try { renderer.compile(scene, camera); } catch (e) {}
  setSweep(0); setLook(0);
  return { draw, labels, animates: true, resize, isClay: () => clayOn, dispose() { renderer.dispose(); scene.traverse((o) => o.geometry && o.geometry.dispose()); } };
}
