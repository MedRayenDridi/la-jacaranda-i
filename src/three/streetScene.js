/* The opening scene of the home page, drawn live: a light model made only for this sequence (not the full
   site model). One street of Jacaranda 1 — white blocks with pilasters, cornices and pergola terraces, jacarandas
   and date palms along the pavements — under a real sky. Scroll moves the camera and the time of day, from
   afternoon to golden hour to night with the windows and street lamps lit. Rendered at the screen's own
   resolution, so nothing is ever an upscaled picture. */
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// —— little random helper with a seed, so the street is the same every visit
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// —— canvas textures
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
function noiseFill(g, w, h, base, amp, n, r) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { const v = (r() - 0.5) * amp; g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; const s = 1 + r() * 3; g.fillRect(r() * w, r() * h, s, s); }
}

export function createStreetScene(canvas, opts = {}) {
  const r = rng(7);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", alpha: false });
  const dpr = Math.min(window.devicePixelRatio || 1, opts.maxDpr || 2);
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.3, 2600);

  // ——— materials
  const plasterTex = canvasTex(256, 256, (g, w, h) => noiseFill(g, w, h, "#f1eee7", 0.05, 6000, r), [6, 3]);
  const M = {
    plaster: new THREE.MeshStandardMaterial({ color: 0xffffff, map: plasterTex, roughness: 0.92 }),
    trim: new THREE.MeshStandardMaterial({ color: 0xfbf9f4, roughness: 0.8 }),
    stone: new THREE.MeshStandardMaterial({ color: 0xe4ddcf, roughness: 0.9 }),
    bronze: new THREE.MeshStandardMaterial({ color: 0x3a2a1f, roughness: 0.42, metalness: 0.35 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x0d141c, roughness: 0.05, metalness: 0.9, envMapIntensity: 1.2 }),
    rail: new THREE.MeshStandardMaterial({ color: 0x9fb3bd, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.28 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x8a6a4c, roughness: 0.7 }),
    asphalt: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, map: canvasTex(256, 256, (g, w, h) => noiseFill(g, w, h, "#3d3e40", 0.16, 9000, r), [40, 2]) }),
    paver: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, map: canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = "#c79a87"; g.fillRect(0, 0, w, h);
      for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) {
        const v = 0.9 + r() * 0.2; g.fillStyle = `rgb(${200 * v | 0},${156 * v | 0},${138 * v | 0})`;
        g.fillRect(x * 64 + (y % 2) * 32 + 1, y * 32 + 1, 62, 30);
      }
    }, [60, 2]) }),
    curb: new THREE.MeshStandardMaterial({ color: 0xd8d5ce, roughness: 0.85 }),
    lawn: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, map: canvasTex(256, 256, (g, w, h) => noiseFill(g, w, h, "#5f7340", 0.22, 14000, r), [30, 3]) }),
    hedge: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, map: canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = "#34502a"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { const v = r(); g.fillStyle = `rgba(${40 + v * 60 | 0},${70 + v * 70 | 0},${30 + v * 30 | 0},0.9)`; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 3, 1.5 + r() * 2, r() * 3, 0, 6.3); g.fill(); }
    }, [12, 1]) }),
    ground: new THREE.MeshStandardMaterial({ color: 0xb8ad94, roughness: 1 }),
    villa: new THREE.MeshStandardMaterial({ color: 0xe9e3d6, roughness: 0.95 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x5b4636, roughness: 0.95 }),
    palmTrunk: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, map: canvasTex(64, 256, (g, w, h) => {
      for (let y = 0; y < h; y += 8) { g.fillStyle = y % 16 ? "#7a6247" : "#5c4935"; g.fillRect(0, y, w, 8); g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, y + 6, w, 2); }
    }) }),
    bloom: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
    frond: null, petals: null, dates: new THREE.MeshStandardMaterial({ color: 0xc8862a, roughness: 0.6 }),
    post: new THREE.MeshStandardMaterial({ color: 0x2b2a2a, roughness: 0.5, metalness: 0.6 }),
    lampHead: new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffc98a, emissiveIntensity: 0, roughness: 0.3 }),
    lit: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
    line: new THREE.MeshStandardMaterial({ color: 0xe9e6dc, roughness: 0.7 }),
    water: new THREE.MeshStandardMaterial({ color: 0x2a7f9e, roughness: 0.05, metalness: 0.3 }),
  };
  const frondTex = canvasTex(128, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.strokeStyle = "#4c5f2a"; g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 0); g.stroke();
    for (let y = h - 20; y > 8; y -= 7) {
      const t = 1 - y / h, len = (w / 2 - 4) * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.05));
      for (const sgn of [-1, 1]) { const gcol = 70 + r() * 40 | 0; g.strokeStyle = `rgb(${40 + r() * 20 | 0},${gcol},${28 + r() * 10 | 0})`; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w / 2 + sgn * len, y - 22 - r() * 8); g.stroke(); }
    }
  });
  frondTex.colorSpace = THREE.SRGBColorSpace;
  M.frond = new THREE.MeshStandardMaterial({ map: frondTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 });
  M.petals = new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (g, w, h) => {
    for (let i = 0; i < 900; i++) { const a = r() * 6.28, d = Math.pow(r(), 0.7) * w * 0.48; g.fillStyle = `rgba(${120 + r() * 40 | 0},${95 + r() * 30 | 0},${200 + r() * 40 | 0},${0.55 * (1 - d / (w * 0.5))})`; g.beginPath(); g.arc(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, 1.5 + r() * 2, 0, 6.3); g.fill(); }
  }), transparent: true, depthWrite: false, opacity: 0.9 });
  const glowTex = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, "rgba(255,220,170,1)"); gr.addColorStop(0.25, "rgba(255,190,120,.45)"); gr.addColorStop(1, "rgba(255,170,90,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });

  // ——— geometry collectors: everything static is merged per material (a handful of draw calls)
  const bins = {};
  const add = (mat, geo, x = 0, y = 0, z = 0, ry = 0, sx = 1, sy = 1, sz = 1) => {
    const g = geo.clone(); const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(sx, sy, sz));
    g.applyMatrix4(m); (bins[mat] = bins[mat] || []).push(g.index ? g.toNonIndexed() : g);
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
  const B = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const litGeos = [];

  // ——— the blocks: facade faces the street (front = towards z = 0). side = +1 for the north row (z > 0), -1 south.
  const FLOOR = [0, 3.4, 6.6, 9.8];
  // windows, pilasters and cornice heads of one long facade. o = outward direction (z sign) of that facade.
  function facade(cx, fz, o, len, front) {
    const bays = Math.floor(len / 3.6), bw = len / bays, ry = o < 0 ? 0 : Math.PI;
    for (let b = 0; b <= bays; b++) {
      const x = cx - len / 2 + b * bw;
      add("trim", B, x, 0.7, fz + o * 0.09, 0, 0.5, FLOOR[2] - 1.0, 0.18);
      add("trim", B, x, FLOOR[2] - 0.6, fz + o * 0.12, 0, 0.66, 0.28, 0.24);
    }
    if (!front) { add("stone", B, cx, 0, fz + o * 0.06, 0, len + 0.12, 0.7, 0.14); add("trim", B, cx, FLOOR[1] - 0.12, fz + o * 0.12, 0, len + 0.24, 0.26, 0.26); add("trim", B, cx, FLOOR[2] - 0.34, fz + o * 0.2, 0, len + 0.4, 0.22, 0.42); }
    for (let b = 0; b < bays; b++) {
      const x = cx - len / 2 + (b + 0.5) * bw, arch = front && b % 4 === 1;
      for (let f = 0; f < 3; f++) {
        if (f === 2 && !front) continue;
        const y0 = FLOOR[f] + (f === 0 ? 0.45 : 0.85), h = f === 0 ? 2.5 : 1.75, w = f === 0 ? 1.5 : 1.25;
        const zf = f === 2 ? fz - o * 2.6 : fz;
        if (f === 0 && arch) {
          const sh = new THREE.Shape(); sh.moveTo(-0.85, 0); sh.lineTo(0.85, 0); sh.lineTo(0.85, 2.3); sh.absarc(0, 2.3, 0.85, 0, Math.PI, false); sh.lineTo(-0.85, 0);
          const dg = new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false, curveSegments: 20 });
          dg.translate(0, 0, -0.1); add("bronze", dg, x, 0.05, fz + o * 0.02, ry);
          add("trim", new THREE.TorusGeometry(1.02, 0.14, 8, 28, Math.PI), x, 2.35, fz + o * 0.06, 0);
          add("trim", B, x - 1.02, 0.05, fz + o * 0.06, 0, 0.28, 2.3, 0.2); add("trim", B, x + 1.02, 0.05, fz + o * 0.06, 0, 0.28, 2.3, 0.2);
          continue;
        }
        add("bronze", B, x, y0, zf + o * 0.03, 0, w + 0.1, h + 0.1, 0.06);
        add("glass", B, x, y0 + 0.04, zf + o * 0.065, 0, w - 0.08, h - 0.08, 0.02);
        add("bronze", B, x, y0 + h * 0.55, zf + o * 0.08, 0, w - 0.06, 0.05, 0.03);
        add("bronze", B, x, y0, zf + o * 0.08, 0, 0.05, h, 0.03);
        add("trim", B, x, y0 - 0.12, zf + o * 0.1, 0, w + 0.36, 0.1, 0.22);
        if (f < 2) add("trim", B, x, y0 + h + 0.12, zf + o * 0.08, 0, w + 0.3, 0.14, 0.16);
        if (r() < 0.62) {
          const g = new THREE.PlaneGeometry(w - 0.12, h - 0.12); g.rotateY(o < 0 ? Math.PI : 0); g.translate(x, y0 + h / 2 + 0.04, zf + o * 0.08);
          const k = 0.55 + r() * 0.45, warm = r();
          const col = new THREE.Color().setRGB(1.0 * k, (0.72 + warm * 0.12) * k, (0.42 + warm * 0.12) * k);
          const cols = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < cols.length; i += 3) { cols[i] = col.r; cols[i + 1] = col.g; cols[i + 2] = col.b; }
          g.setAttribute("color", new THREE.BufferAttribute(cols, 3)); litGeos.push(g.toNonIndexed());
        }
      }
    }
  }
  function block(cx, side, len) {
    const fz = side * 14, depth = 13, back = fz + side * depth, zc = (fz + back) / 2;
    const s = side; // outward normal of the facade is -s along z
    // body (two full floors) and the set-back top floor
    add("plaster", B, cx, 0, zc, 0, len, FLOOR[2], depth);
    add("plaster", B, cx, FLOOR[2], zc + s * 1.3, 0, len - 0.6, FLOOR[3] - FLOOR[2], depth - 2.6);
    // plinth, floor cornices, top cornice and parapet
    add("stone", B, cx, 0, fz - s * 0.06, 0, len + 0.12, 0.7, 0.14);
    add("trim", B, cx, FLOOR[1] - 0.12, fz - s * 0.12, 0, len + 0.24, 0.26, 0.26);
    add("trim", B, cx, FLOOR[2] - 0.34, fz - s * 0.2, 0, len + 0.4, 0.22, 0.42);
    add("trim", B, cx, FLOOR[2] - 0.12, fz - s * 0.28, 0, len + 0.56, 0.14, 0.58);
    add("trim", B, cx, FLOOR[3] - 0.3, zc + s * 1.3 - s * (depth - 2.6) / 2 - s * 0.16, 0, len - 0.3, 0.3, 0.34);
    add("trim", B, cx, FLOOR[3], zc + s * 1.3, 0, len - 0.6, 0.55, depth - 2.6);
    // terrace: floor, glass railing and pergola over it
    const tz = fz + s * 1.3;
    add("wood", B, cx, FLOOR[2] + 0.02, tz, 0, len - 0.4, 0.04, 2.5);
    add("rail", B, cx, FLOOR[2] + 0.05, fz + s * 0.05, 0, len - 0.4, 1.05, 0.03);
    add("bronze", B, cx, FLOOR[2] + 1.08, fz + s * 0.05, 0, len - 0.4, 0.05, 0.06);
    for (let x = cx - len / 2 + 0.6; x <= cx + len / 2 - 0.6; x += 0.55) add("trim", B, x, FLOOR[3] - 0.55, tz, 0, 0.09, 0.14, 2.6);
    for (let x = cx - len / 2 + 0.4; x <= cx + len / 2 - 0.3; x += 6) add("trim", B, x, FLOOR[2], fz + s * 0.15, 0, 0.18, FLOOR[3] - FLOOR[2] - 0.55, 0.18);
    facade(cx, fz, -s, len, true);
    facade(cx, back, s, len, false);
    // front garden: lawn, hedge, a few clipped shrubs; roof clutter
    add("lawn", B, cx, 0, side * 11.4, 0, len, 0.06, 5);
    add("hedge", B, cx, 0, side * 9.45, 0, len, 1.15, 0.7);
    for (let x = cx - len / 2 + 2; x < cx + len / 2; x += 4.5) {
      const sg = new THREE.IcosahedronGeometry(0.55, 1); add("hedge", sg, x + r(), 0.5, side * (12.8 + r() * 0.4), 0, 1, 0.9, 1);
    }
    add("trim", B, cx - len / 3, FLOOR[3] + 0.55, back - side * 3, 0, 3, 1.1, 2.4);
    add("trim", B, cx + len / 4, FLOOR[3] + 0.55, back - side * 4, 0, 2, 0.8, 2);
  }
  const BLOCKS = [-95, -35, 25, 85];
  for (const cx of BLOCKS) { block(cx, 1, 46); block(cx + 6, -1, 46); }

  // ——— street: road, lane marks, curbs, pavements, petals
  add("asphalt", B, 0, -0.02, 0, 0, 420, 0.02, 10);
  for (let x = -205; x < 205; x += 6) add("line", B, x, 0.005, 0, 0, 2.6, 0.01, 0.14);
  for (const s of [-1, 1]) {
    add("curb", B, 0, 0, s * 5.1, 0, 420, 0.14, 0.22);
    add("paver", B, 0, 0, s * 7.1, 0, 420, 0.1, 3.8);
  }
  add("ground", B, 0, -0.1, 0, 0, 3000, 0.05, 3000);

  // ——— trees along the pavements: jacarandas and date palms, alternating
  const canopyColor = (g, c1, c2) => {
    const n = g.attributes.position.count, cols = new Float32Array(n * 3), a = new THREE.Color(c1), b = new THREE.Color(c2), t = new THREE.Color();
    const pos = g.attributes.position, seed = r() * 50; for (let i = 0; i < n; i++) { const X = pos.getX(i), Y = pos.getY(i), Z = pos.getZ(i); const nz = 0.5 + 0.5 * Math.sin(X * 5.3 + seed) * Math.sin(Z * 4.7 + seed * 1.3) * Math.cos(Y * 3.9); const sh = 0.6 + 0.4 * clamp(Y * 0.5 + 0.5); t.copy(a).lerp(b, nz * 0.6 + clamp(Y) * 0.4).multiplyScalar(sh); cols[i * 3] = t.r; cols[i * 3 + 1] = t.g; cols[i * 3 + 2] = t.b; }
    g.setAttribute("color", new THREE.BufferAttribute(cols, 3)); return g;
  };
  function blob() {
    let g = new THREE.IcosahedronGeometry(1, 3); g.deleteAttribute("normal"); g.deleteAttribute("uv"); g = mergeVertices(g);
    const p = g.attributes.position, o = r() * 10;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + 0.16 * Math.sin(x * 4.1 + o) * Math.sin(y * 3.7 + o) * Math.sin(z * 4.3) + 0.07 * Math.sin(x * 11 + y * 9 + o); p.setXYZ(i, x * k, y * k, z * k); }
    g.computeVertexNormals(); g = g.toNonIndexed(); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g;
  }
  function clump() {
    let g = new THREE.IcosahedronGeometry(1, 3); g.deleteAttribute("normal"); g.deleteAttribute("uv"); g = mergeVertices(g);
    const p = g.attributes.position, o = r() * 10;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + 0.12 * Math.sin(x * 3.1 + o) * Math.sin(z * 2.9 + o) - (y < -0.3 ? 0.25 * (-0.3 - y) : 0); p.setXYZ(i, x * k, y * k, z * k); }
    g.computeVertexNormals(); g = g.toNonIndexed(); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g;
  }
  function jacaranda(x, z) {
    const h = 3.2 + r() * 0.6;
    add("trunk", new THREE.CylinderGeometry(0.14, 0.22, h, 8).translate(0, h / 2, 0), x, 0, z);
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + r(), bl = 1.6 + r() * 0.5, br = new THREE.CylinderGeometry(0.06, 0.11, bl, 6).translate(0, bl / 2, 0);
      br.rotateZ(0.7); br.rotateY(a); add("trunk", br, x, h - 0.6, z);
    }
    for (let k = 0; k < 26; k++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * 2.6, yy = h + 0.7 + (1 - d / 2.6) * 1.1 + r() * 0.5, sz = 0.6 + r() * 0.45;
      const g = canopyColor(clump(), k % 3 ? 0x7a64c4 : 0x5e4aa6, 0xa996e6);
      add("bloom", g, x + Math.cos(a) * d, yy, z + Math.sin(a) * d, r() * 6, sz * 1.25, sz * 0.8, sz * 1.25);
    }
    const pg = new THREE.PlaneGeometry(6, 6); pg.rotateX(-Math.PI / 2); add("petals", pg, x, 0.12, z);
  }
  function palm(x, z) {
    const h = 6 + r() * 1.5, lean = (r() - 0.5) * 0.12;
    const tg = new THREE.CylinderGeometry(0.2, 0.27, h, 12, 10, true).translate(0, h / 2, 0);
    const p = tg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + lean * y * y / h); }
    tg.computeVertexNormals(); add("palmTrunk", tg, x, 0, z);
    const top = new THREE.Vector3(x + lean * h, h, z);
    for (let k = 0; k < 15; k++) {
      const a = (k / 15) * 6.28 + r() * 0.2, L = 2.6 + r() * 0.6, droop = 0.35 + r() * 0.5;
      const g = new THREE.PlaneGeometry(1.15, L, 1, 10).translate(0, L / 2, 0);
      const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i) / L; q.setZ(i, -droop * L * y * y + Math.abs(q.getX(i)) * 0.35); }
      g.rotateX(-Math.PI / 2 + 0.55 + r() * 0.25); g.rotateY(a); g.computeVertexNormals();
      add("frond", g, top.x, top.y, top.z);
    }
    for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4; add("dates", new THREE.IcosahedronGeometry(0.18, 1), top.x + Math.cos(a) * 0.3, top.y - 0.45, top.z + Math.sin(a) * 0.3, 0, 1, 1.5, 1); }
  }
  const lamps = [];
  for (let x = -200, k = 0; x <= 200; x += 11, k++) {
    for (const s of [-1, 1]) {
      const tx = x + (s > 0 ? 0 : 5.5);
      if ((k + (s > 0 ? 0 : 1)) % 2) palm(tx, s * 7.4); else jacaranda(tx, s * 7.4);
    }
    if (k % 2 === 0) for (const s of [-1, 1]) {
      const lx = x + 5.5 * (s > 0 ? 1 : 0) + 2.7;
      add("post", new THREE.CylinderGeometry(0.06, 0.09, 4.4, 8).translate(0, 2.2, 0), lx, 0, s * 5.6);
      add("post", B, lx, 4.35, s * 5.6 - s * 0.45, 0, 0.12, 0.08, 0.9);
      add("lampHead", B, lx, 4.25, s * 5.6 - s * 0.85, 0, 0.42, 0.12, 0.3);
      lamps.push(new THREE.Vector3(lx, 4.2, s * 5.6 - s * 0.85));
    }
  }

  // ——— a neighbourhood of low villas around, thinning out into the haze; two garden pools behind the rows
  for (let i = 0; i < 380; i++) {
    const x = (r() - 0.5) * 1600, z = (r() > 0.5 ? 1 : -1) * (40 + Math.pow(r(), 0.8) * 700);
    if (Math.abs(z) < 44 && Math.abs(x) < 160) continue;
    const w = 9 + r() * 8, d = 9 + r() * 7, h = 3.2 * (1 + (r() > 0.55 ? 1 : 0)) + 0.4;
    add("villa", B, x, 0, z, r() * 0.3 - 0.15, w, h, d);
    add("trim", B, x, h, z, 0, w + 0.3, 0.3, d + 0.3);
    if (r() < 0.45) { const g = canopyColor(blob(), r() < 0.5 ? 0x4f6634 : 0x7059b3, 0x6d7f45); add("bloom", g, x + w / 2 + 2, 1.8, z, 0, 2.2, 1.8, 2.2); }
  }
  for (const [x, z] of [[-74, 33], [10, -35]]) { add("water", B, x, 0.02, z, 0, 9, 0.05, 4); add("stone", B, x, 0, z, 0, 10.2, 0.04, 5.2); }

  // ——— merge and add
  for (const [k, list] of Object.entries(bins)) {
    const geo = mergeGeometries(list, false); list.forEach((g) => g.dispose());
    const mesh = new THREE.Mesh(geo, M[k]);
    mesh.castShadow = !["asphalt", "paver", "lawn", "ground", "petals", "line", "rail", "water", "villa"].includes(k);
    mesh.receiveShadow = !["petals", "rail", "lampHead"].includes(k);
    if (k === "petals") mesh.renderOrder = 1;
    scene.add(mesh);
  }
  const litMesh = new THREE.Mesh(mergeGeometries(litGeos, false), M.lit); litMesh.renderOrder = 2; scene.add(litMesh);
  // street-lamp halos and pools of light (cheap sprites instead of real lights)
  const haloMat = new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const poolMat = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const pools = [];
  for (const p of lamps) {
    const s = new THREE.Sprite(haloMat); s.position.copy(p); s.scale.set(2.4, 2.4, 1); scene.add(s);
    const pg = new THREE.PlaneGeometry(9, 9); pg.rotateX(-Math.PI / 2); pg.translate(p.x, 0.13, p.z); pools.push(pg);
  }
  const poolMesh = new THREE.Mesh(mergeGeometries(pools, false), poolMat); poolMesh.renderOrder = 3; scene.add(poolMesh);

  // ——— sky dome: gradient + sun glow + drifting cloud layer + stars, matched by the fog at the horizon
  const skyU = {
    top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() },
    cloudLit: { value: new THREE.Color() }, cloudDark: { value: new THREE.Color() }, cover: { value: 0.5 }, stars: { value: 0 }, sunGlow: { value: 1 },
  };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2000, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w; }",
    fragmentShader: `
      uniform vec3 top, hor, sunDir, sunCol, cloudLit, cloudDark; uniform float cover, stars, sunGlow; varying vec3 vD;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<6;i++){ v+=a*n(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return v; }
      void main(){
        vec3 d = normalize(vD); float y = max(d.y, 0.);
        vec3 col = mix(hor, top, pow(y, .55));
        float s = max(dot(d, sunDir), 0.);
        col += sunCol * (pow(s, 6.) * .35 + pow(s, 64.) * .6) * sunGlow + sunCol * smoothstep(.9994,.9997,s) * 6. * sunGlow;
        vec2 uv = d.xz / (d.y + .12) * 1.6;
        float c = fbm(uv + vec2(3.,1.)); float dens = smoothstep(1.-cover-.1, 1.-cover+.18, c) * smoothstep(0.,.25,d.y);
        vec3 cc = mix(cloudDark, cloudLit, smoothstep(.3,.9, fbm(uv*1.7+4.)) * .6 + pow(s, 3.)*.5);
        col = mix(col, cc, dens * .9);
        float st = step(.9985, h(floor(d.xz/(d.y+.3)*260.))) * stars * smoothstep(.05,.3,d.y) * (1.-dens);
        col += vec3(st);
        col = mix(col, hor, smoothstep(.08, 0., d.y) * .85);
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sky.frustumCulled = false; scene.add(sky);
  scene.fog = new THREE.Fog(0xffffff, 70, 650);

  // ——— lights
  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.04;
  const sc = sun.shadow.camera; sc.left = -90; sc.right = 90; sc.top = 70; sc.bottom = -70; sc.near = 1; sc.far = 500;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe0f0, 0x8a7d66, 0.9); scene.add(hemi);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35;

  // ——— time of day: 0 afternoon, 1 golden hour, 2 dusk, 3 night
  const C = (h) => new THREE.Color(h);
  const TOD = [
    { el: 34, az: -40, top: C(0x3f78c4), hor: C(0xc9dbe8), sun: C(0xfff3e0), si: 3.2, hemi: 0.95, hs: C(0xcfe0f0), hg: C(0x8a7d66), cl: C(0xffffff), cd: C(0x9fb0c4), cover: 0.5, exp: 1.0, fog: C(0xcddbe5), night: 0, glow: 1, stars: 0 },
    { el: 9, az: -62, top: C(0x4a73b0), hor: C(0xf3c79a), sun: C(0xffb066), si: 2.6, hemi: 0.6, hs: C(0xd9c3b0), hg: C(0x6f5f4c), cl: C(0xffd2a0), cd: C(0x8d7f90), cover: 0.52, exp: 1.05, fog: C(0xe8c6a4), night: 0.05, glow: 1.3, stars: 0 },
    { el: -2, az: -70, top: C(0x273a68), hor: C(0xd98f78), sun: C(0xff7a4a), si: 0.15, hemi: 0.35, hs: C(0x6a6f95), hg: C(0x3a3440), cl: C(0xe79a86), cd: C(0x4a4462), cover: 0.5, exp: 1.25, fog: C(0x8f7b8e), night: 0.65, glow: 0.8, stars: 0.2 },
    { el: -10, az: -70, top: C(0x0a1226), hor: C(0x2c3a5c), sun: C(0x6a80b0), si: 0.0, hemi: 0.22, hs: C(0x41507a), hg: C(0x1a1a22), cl: C(0x3c4766), cd: C(0x141a2c), cover: 0.45, exp: 1.45, fog: C(0x25304a), night: 1, glow: 0, stars: 1 },
  ];
  // the glass reflects the actual sky of the moment (re-baked when the light changes)
  const envScene = new THREE.Scene(); const skyCopy = new THREE.Mesh(sky.geometry, sky.material); skyCopy.frustumCulled = false; envScene.add(skyCopy);
  let skyEnv = null, envAt = -9;
  const bakeEnv = (x) => {
    if (Math.abs(x - envAt) < 0.12) return; envAt = x;
    const rt = pm.fromScene(envScene, 0, 0.1, 3000); if (skyEnv) skyEnv.dispose(); skyEnv = rt;
    M.glass.envMap = rt.texture; M.glass.needsUpdate = true; M.water.envMap = rt.texture; M.water.needsUpdate = true;
  };
  const moon = new THREE.DirectionalLight(0x8fa6d8, 0); moon.position.set(80, 120, 60); scene.add(moon);
  const tmp = new THREE.Color();
  const mixC = (k, a, b, t) => tmp.copy(a[k]).lerp(b[k], t).clone();
  function setTime(x) { // x in 0..3
    const i = Math.min(2, Math.floor(x)), t = smooth(0, 1, x - i), a = TOD[i], b = TOD[i + 1];
    const el = THREE.MathUtils.degToRad(lerp(a.el, b.el, t)), az = THREE.MathUtils.degToRad(lerp(a.az, b.az, t));
    const dir = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    skyU.sunDir.value.copy(dir); skyU.top.value.copy(mixC("top", a, b, t)); skyU.hor.value.copy(mixC("hor", a, b, t));
    skyU.sunCol.value.copy(mixC("sun", a, b, t)); skyU.cloudLit.value.copy(mixC("cl", a, b, t)); skyU.cloudDark.value.copy(mixC("cd", a, b, t));
    skyU.cover.value = lerp(a.cover, b.cover, t); skyU.stars.value = lerp(a.stars, b.stars, t); skyU.sunGlow.value = lerp(a.glow, b.glow, t);
    scene.fog.color.copy(mixC("fog", a, b, t));
    sun.color.copy(mixC("sun", a, b, t)); sun.intensity = lerp(a.si, b.si, t) * smooth(-0.06, 0.05, Math.sin(el));
    hemi.intensity = lerp(a.hemi, b.hemi, t); hemi.color.copy(mixC("hs", a, b, t)); hemi.groundColor.copy(mixC("hg", a, b, t));
    renderer.toneMappingExposure = lerp(a.exp, b.exp, t);
    const night = lerp(a.night, b.night, t);
    M.lit.opacity = smooth(0.0, 0.7, night); M.lampHead.emissiveIntensity = 4 * smooth(0.3, 0.8, night);
    haloMat.opacity = smooth(0.35, 0.9, night) * 0.9; poolMat.opacity = smooth(0.35, 0.9, night) * 0.35;
    moon.intensity = 0.35 * smooth(0.5, 1, night);
    scene.environmentIntensity = lerp(0.35, 0.08, night);
    sun.userData.dir = dir;
    bakeEnv(x);
  }

  // ——— the camera path: [progress, position, look-at]
  const KEYS = [
    [0.0, [-205, 82, 120], [-40, 0, 0]],
    [0.1, [-170, 34, 62], [-80, 4, 4]],
    [0.2, [-128, 3.2, -1.5], [-90, 3.4, 1]],
    [0.32, [-78, 2.0, -2.0], [-55, 3.6, 4]],
    [0.43, [-46, 2.3, 1.8], [-40, 4.4, 14]],
    [0.52, [-32, 4.2, 1.0], [-24, 6.2, 14]],
    [0.62, [-8, 13.5, -1.5], [4, 9.2, 15]],
    [0.72, [30, 20, -6], [-20, 6, 4]],
    [0.84, [80, 30, -52], [10, 3, 2]],
    [1.0, [112, 44, -86], [0, 2, 4]],
  ];
  const cp = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k[1])), false, "centripetal");
  const ct = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k[2])), false, "centripetal");
  const at = (p) => { // map scroll progress to the curve parameter through the key progress marks
    let k = 0; while (k < KEYS.length - 2 && p > KEYS[k + 1][0]) k++;
    const t = clamp((p - KEYS[k][0]) / (KEYS[k + 1][0] - KEYS[k][0]));
    return (k + t) / (KEYS.length - 1);
  };
  const todOf = (p) => (p < 0.55 ? 0 : p < 0.74 ? (p - 0.55) / 0.19 : p < 0.86 ? 1 + (p - 0.74) / 0.12 : 2 + clamp((p - 0.86) / 0.12));

  let w = 0, h = 0, lastP = -1;
  function resize() {
    const cw = canvas.clientWidth || window.innerWidth, ch = canvas.clientHeight || window.innerHeight;
    if (cw === w && ch === h) return; w = cw; h = ch;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1 ? 62 : 42; camera.updateProjectionMatrix(); lastP = -1;
  }
  const v = new THREE.Vector3();
  function draw(p) {
    resize();
    if (Math.abs(p - lastP) < 1e-5) return; lastP = p;
    const u = at(p);
    camera.position.copy(cp.getPoint(u)); camera.lookAt(ct.getPoint(u));
    setTime(todOf(p));
    // the sun's shadow frustum follows the camera's look-at area
    const look = ct.getPoint(u); v.copy(sun.userData.dir).multiplyScalar(220);
    sun.position.copy(look).add(v); sun.target.position.copy(look); sun.target.updateMatrixWorld();
    sky.position.copy(camera.position);
    renderer.render(scene, camera);
  }
  setTime(0);
  return {
    draw, resize,
    dispose() { renderer.dispose(); scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); Object.values(M).forEach((m) => m && m.dispose && m.dispose()); },
  };
}
