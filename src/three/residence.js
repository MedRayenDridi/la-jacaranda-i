/* The whole residence around duplex A0-1, for the last shot of the home-page journey.
   Laid out from the promoter's ground plan (same plan as the 3D maquette, site3d.js): eight blocs joined in a
   ring around two planted patios, private gardens and pools outside the ring, palms along the plot wall, the
   street to the north. Plan coordinates are metres, x = east, z = south; the group is turned and moved so that
   A0-1 (north end of the west wing) sits exactly where the live villa of the journey stands.
   Kept light: geometry merged by material, trees instanced, facades drawn by one window texture. */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const OX = 46, OZ = 103, IX = 18, IZ = 75, WX0 = -58, WX1 = 60, WZ0 = -122, WZ1 = 120;
const FLOOR = 3.5, BAY = 6.2, BASE_Y = -0.46;
// A0-1 in plan coordinates and the zone left free for the live villa (house, garden, access court)
const ANCHOR = [-41, -97];
const HOLE = [-60, -30, -108, -86];

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const inHole = (x, z, m = 0) => x > HOLE[0] - m && x < HOLE[1] + m && z > HOLE[2] - m && z < HOLE[3] + m;
// rectangle minus the villa zone, as up to four rectangles [x0,x1,z0,z1]
function cut(r) {
  const [x0, x1, z0, z1] = r, [hx0, hx1, hz0, hz1] = HOLE;
  if (x1 <= hx0 || x0 >= hx1 || z1 <= hz0 || z0 >= hz1) return [r];
  const out = [];
  if (z0 < hz0) out.push([x0, x1, z0, hz0]);
  if (z1 > hz1) out.push([x0, x1, hz1, z1]);
  const a = Math.max(z0, hz0), b = Math.min(z1, hz1);
  if (x0 < hx0) out.push([x0, hx0, a, b]);
  if (x1 > hx1) out.push([hx1, x1, a, b]);
  return out.filter((q) => q[1] - q[0] > 0.5 && q[3] - q[2] > 0.5);
}

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

export function buildResidence(M, reveal) {
  const r = rng(7);
  const group = new THREE.Group();
  group.rotation.y = Math.PI / 2;
  group.position.set(-ANCHOR[1], 0, ANCHOR[0]); // plan (x,z) -> scene (z - az, -(x - ax))
  const palms = [], jacs = [], bushes = [], far = [];
  const bins = {}, put = (k, g) => (bins[k] = bins[k] || []).push(g.index ? g.toNonIndexed() : g);
  const box = (k, x0, x1, y0, y1, z0, z1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); put(k, g); };
  const boxC = (k, w, h, d, x, y, z) => box(k, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2);

  // ——— facade: one bay (6.2 m) by one floor (3.5 m), classical: rusticated render, pilaster, tall window with surround
  const bayW = 256, bayH = 144;
  const facadeMap = canvasTex(bayW, bayH, (g, w, h) => {
    g.fillStyle = "#f1ece3"; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(170,158,140,.35)"; for (let y = 10; y < h; y += 12) g.fillRect(0, y, w, 1);
    g.fillStyle = "#f8f5ef"; g.fillRect(0, 0, 14, h); g.fillRect(w - 14, 0, 14, h);
    g.fillStyle = "rgba(120,110,95,.25)"; g.fillRect(14, 0, 2, h); g.fillRect(w - 16, 0, 2, h);
    const wx = 78, ww = 100, wy = 30, wh = 92;
    g.fillStyle = "#faf8f3"; g.fillRect(wx - 9, wy - 14, ww + 18, wh + 22);
    g.fillStyle = "rgba(120,110,95,.35)"; g.fillRect(wx - 9, wy - 14, ww + 18, 3); g.fillRect(wx - 9, wy + wh + 5, ww + 18, 3);
    const gl = g.createLinearGradient(0, wy, 0, wy + wh); gl.addColorStop(0, "#8fa3b3"); gl.addColorStop(0.45, "#55626c"); gl.addColorStop(1, "#3c444b");
    g.fillStyle = "#2f2822"; g.fillRect(wx, wy, ww, wh); g.fillStyle = gl; g.fillRect(wx + 4, wy + 4, ww - 8, wh - 8);
    g.fillStyle = "#2f2822"; g.fillRect(wx + ww / 2 - 2, wy, 4, wh); g.fillRect(wx, wy + 26, ww, 3);
    g.fillStyle = "#e9e3d8"; g.fillRect(wx - 12, wy + wh + 6, ww + 24, 5);
  });
  // lit windows at night: 8 bays x 3 floors, about half the windows on, warm and a little uneven
  const litMap = canvasTex(bayW * 8 / 2, bayH * 3 / 2, (g, w, h) => {
    g.fillStyle = "#000"; g.fillRect(0, 0, w, h); const bw = w / 8, bh = h / 3;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) {
      if (r() < 0.42) continue; const x = i * bw + bw * (82 / 256), y = j * bh + bh * (34 / 144), ww = bw * (92 / 256), wh = bh * (84 / 144);
      const k = 0.55 + r() * 0.45, gr = g.createLinearGradient(0, y, 0, y + wh); gr.addColorStop(0, `rgba(255,${190 + r() * 30 | 0},120,${k})`); gr.addColorStop(1, `rgba(255,${150 + r() * 30 | 0},80,${k * 0.8})`);
      g.fillStyle = gr; g.fillRect(x, y, ww, wh);
    }
  });
  litMap.repeat.set(1 / 8, 1 / 3);
  const MR = {
    facade: new THREE.MeshStandardMaterial({ map: facadeMap, emissiveMap: litMap, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.85 }),
    roof: new THREE.MeshStandardMaterial({ roughness: 0.95, map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = "#efe8dc"; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const v = 236 + (r() * 14 | 0); g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; g.fillRect(i * w / 6 + 1, j * h / 6 + 1, w / 6 - 2, h / 6 - 2); } }) }),
    ao: new THREE.MeshBasicMaterial({ color: 0x1d1a16, transparent: true, depthWrite: false, alphaMap: canvasTex(4, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#9a9a9a"); gr.addColorStop(0.35, "#3a3a3a"); gr.addColorStop(1, "#000"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, false), polygonOffset: true, polygonOffsetFactor: -2 }),
    tank: new THREE.MeshStandardMaterial({ color: 0xd9dcdf, roughness: 0.45, metalness: 0.4 }),
    cornice: new THREE.MeshStandardMaterial({ color: 0xf6f2ea, roughness: 0.7 }),
    pave: new THREE.MeshStandardMaterial({ color: 0xd9cfbf, roughness: 0.9 }),
    asphalt: new THREE.MeshStandardMaterial({ color: 0x4b4b4d, roughness: 0.95 }),
    line: new THREE.MeshStandardMaterial({ color: 0xe9e6dc, roughness: 0.8 }),
    brick: new THREE.MeshStandardMaterial({ color: 0xb7806a, roughness: 0.95 }),
    deck: new THREE.MeshStandardMaterial({ color: 0x9b7556, roughness: 0.8 }),
    soil: new THREE.MeshStandardMaterial({ color: 0x4f6a35, roughness: 1 }),
    house: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }),
    farLeaf: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }),
  };
  Object.values(MR).forEach((m) => reveal && m !== MR.ao && reveal(m));
  const MAT = { ...MR, lawn: M.lawn, hedge: M.hedge, water: M.water, poolTile: M.poolTile, glow: M.glow, trim: M.trim, metal: M.metal };

  // a block of building: walls with the facade texture (u in bays, v in floors), flat roof, cornice and parapet
  const block = (x0, x1, z0, z1, y0, y1) => {
    const pos = [], uv = [], nrm = [];
    const quad = (a, b, n, len) => { // a,b: [x,z] along the face; n: normal
      const v0 = 0, v1 = (y1 - y0) / FLOOR, u1 = len / BAY;
      const P = [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], T = [[0, v0], [u1, v0], [u1, v1], [0, v1]];
      for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...P[i]); uv.push(...T[i]); nrm.push(...n); }
    };
    quad([x0, z1], [x1, z1], [0, 0, 1], x1 - x0); quad([x1, z0], [x0, z0], [0, 0, -1], x1 - x0);
    quad([x1, z1], [x1, z0], [1, 0, 0], z1 - z0); quad([x0, z0], [x0, z1], [-1, 0, 0], z1 - z0);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    put("facade", g);
    { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), uv = g.attributes.uv, P = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (P.getX(i) + (x0 + x1) / 2) / 2.4, (P.getZ(i) + (z0 + z1) / 2) / 2.4); g.translate((x0 + x1) / 2, y1 + 0.01, (z0 + z1) / 2); put("roof", g); }
    // soft contact shadow on the ground round the foot of the walls
    if (y0 <= BASE_Y + 0.01) aoSkirt(x0, x1, z0, z1);
    box("cornice", x0 - 0.35, x1 + 0.35, y1, y1 + 0.28, z0 - 0.35, z1 + 0.35);
    box("cornice", x0 - 0.1, x1 + 0.1, y1 + 0.28, y1 + 0.95, z0 - 0.1, z0 + 0.2); box("cornice", x0 - 0.1, x1 + 0.1, y1 + 0.28, y1 + 0.95, z1 - 0.2, z1 + 0.1);
    box("cornice", x0 - 0.1, x0 + 0.2, y1 + 0.28, y1 + 0.95, z0, z1); box("cornice", x1 - 0.2, x1 + 0.1, y1 + 0.28, y1 + 0.95, z0, z1);
    box("cornice", x0 - 0.45, x1 + 0.45, y1 + 0.95, y1 + 1.07, z0 - 0.45, z0 + 0.3); box("cornice", x0 - 0.45, x1 + 0.45, y1 + 0.95, y1 + 1.07, z1 - 0.3, z1 + 0.45);
    box("cornice", x0 - 0.45, x0 + 0.3, y1 + 0.95, y1 + 1.07, z0, z1); box("cornice", x1 - 0.3, x1 + 0.45, y1 + 0.95, y1 + 1.07, z0, z1);
    // floor band between the two lower levels
    if (y1 - y0 > FLOOR * 1.5) box("cornice", x0 - 0.12, x1 + 0.12, y0 + FLOOR - 0.15, y0 + FLOOR + 0.12, z0 - 0.12, z1 + 0.12);
  };
  const aoSkirt = (x0, x1, z0, z1) => {
    const W = 2.6, y = BASE_Y + 0.118, pos = [], uv = [];
    const quad = (ax, az, bx, bz, nx, nz) => { const P = [[ax, az, 0], [bx, bz, 0], [bx + nx * W, bz + nz * W, 1], [ax + nx * W, az + nz * W, 1]]; for (const i of [0, 2, 1, 0, 3, 2]) { pos.push(P[i][0], y, P[i][1]); uv.push(0.5, P[i][2]); } };
    quad(x0, z0, x1, z0, 0, -1); quad(x1, z1, x0, z1, 0, 1); quad(x0, z1, x0, z0, -1, 0); quad(x1, z0, x1, z1, 1, 0);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); put("ao", g);
  };
  const lowY0 = BASE_Y, lowY1 = BASE_Y + 2 * FLOOR, upY1 = lowY1 + FLOOR;
  // two lower levels (the ring and the wings stepping into the garden)
  const low = [[-OX, -IX, -OZ, OZ], [IX, OX, -OZ, OZ], [-IX, IX, -OZ, -IZ], [-IX, IX, IZ, OZ]];
  for (const [z0, z1] of [[-44, -29], [-5, 14]]) { low.push([-IX, -9, z0, z1], [9, IX, z0, z1]); }
  // the second floor, set back from both facades, with roof terraces and pergolas in front of it
  const up = [[-OX + 5, -IX - 3, -OZ + 5, OZ - 5], [IX + 3, OX - 5, -OZ + 5, OZ - 5], [-IX - 3, IX + 3, -OZ + 5, -IZ - 3], [-IX - 3, IX + 3, IZ + 3, OZ - 5]];
  // break the long runs into blocs with a slight gap, as on the renders (pavilions every bloc)
  const split = (rect, alongZ, step) => { const out = []; const [x0, x1, z0, z1] = rect; if (alongZ) { const n = Math.max(1, Math.round((z1 - z0) / step)), d = (z1 - z0) / n; for (let i = 0; i < n; i++) out.push([x0, x1, z0 + i * d + (i ? 0.6 : 0), z0 + (i + 1) * d - (i < n - 1 ? 0.6 : 0)]); } else out.push(rect); return out; };
  const pergola = (x0, x1, z0, z1, y) => {
    for (const [px, pz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) boxC("cornice", 0.2, 2.5, 0.2, px, y, pz);
    box("cornice", x0 - 0.2, x1 + 0.2, y + 2.4, y + 2.6, z0 - 0.1, z0 + 0.1); box("cornice", x0 - 0.2, x1 + 0.2, y + 2.4, y + 2.6, z1 - 0.1, z1 + 0.1);
    const along = (x1 - x0) > (z1 - z0);
    if (along) for (let x = x0; x <= x1; x += 0.45) box("cornice", x - 0.04, x + 0.04, y + 2.6, y + 2.78, z0 - 0.2, z1 + 0.2);
    else for (let z = z0; z <= z1; z += 0.45) box("cornice", x0 - 0.2, x1 + 0.2, y + 2.6, y + 2.78, z - 0.04, z + 0.04);
  };
  const units = (q) => { // the run cut into units of two bays; every other unit steps 0.5 m forward on both faces
    const [x0, x1, z0, z1] = q, alongZ = z1 - z0 > x1 - x0, L = alongZ ? z1 - z0 : x1 - x0;
    if (L < 30) return [q]; const n = Math.round(L / 12.4), d = L / n, out = [];
    for (let i = 0; i < n; i++) { const a = (alongZ ? z0 : x0) + i * d, b = a + d, e = i % 2 ? 0.5 : 0; out.push(alongZ ? [x0 - e, x1 + e, a, b] : [a, b, z0 - e, z1 + e]); }
    return out;
  };
  low.forEach((q) => units(q).forEach((u) => cut(u).forEach((c) => block(c[0], c[1], c[2], c[3], lowY0, lowY1))));
  // pavilions: three full storeys and an attic, standing forward of the outer facades at the ends of each bloc
  const pav = [];
  for (const z of [-103, -60, -17, 40, 103]) for (const sx of [-1, 1]) { const za = Math.max(-OZ - 0.8, Math.min(OZ + 0.8 - 9.5, z - 4.75)); pav.push(sx < 0 ? [-OX - 0.8, -OX + 11, za, za + 9.5] : [OX - 11, OX + 0.8, za, za + 9.5]); }
  for (const x of [-IX, IX]) { pav.push([x - 4.75, x + 4.75, -OZ - 0.8, -OZ + 11], [x - 4.75, x + 4.75, OZ - 11, OZ + 0.8]); }
  pav.forEach((q) => { if (cut(q).length !== 1 || cut(q)[0] !== q) return; block(q[0], q[1], q[2], q[3], lowY0, upY1 + 1.3); box("cornice", q[0] - 0.6, q[1] + 0.6, upY1 + 2.37, upY1 + 2.55, q[2] - 0.6, q[3] + 0.6); });
  up.forEach((q) => split(q, q[3] - q[2] > 60, 34).forEach((s) => cut(s).forEach((c) => {
    block(c[0], c[1], c[2], c[3], lowY1, upY1);
    // on each roof: solar water heaters and a few AC units, set back from the parapet
    const along = c[3] - c[2] > c[1] - c[0], L = along ? c[3] - c[2] : c[1] - c[0];
    if (L > 14) { const m = along ? (c[2] + c[3]) / 2 : (c[0] + c[1]) / 2; if (along) pergola(c[1] - 6, c[1] - 1.2, m - 3, m + 3, upY1); else pergola(m - 3, m + 3, c[3] - 6, c[3] - 1.2, upY1);
      for (let t = 2; t < L - 2; t += 3.2) { const x = along ? c[1] - 0.7 : c[0] + t, z = along ? c[2] + t : c[3] - 0.7; boxC("soil", 0.8, 0.55, 0.8, x, upY1, z); bushes.push([x, z, 0.55, upY1 + 0.35]); } }
    for (let t = 4; t < L - 3; t += 7.5) { const x = along ? c[0] + 2.2 : c[0] + t, z = along ? c[2] + t : c[2] + 2.2; boxC("tank", 1.6, 0.08, 1.1, x, upY1 + 0.55, z); boxC("tank", 1.7, 0.5, 0.55, x, upY1 + 0.1, z + (along ? 0 : 0.6)); if (r() < 0.6) boxC("cornice", 0.9, 0.6, 0.6, along ? c[1] - 2 : x + 2, upY1, along ? z + 2 : c[3] - 2); }
  })));
  // pergolas and planters on the terraces of the outer facades
  for (let z = -OZ + 9; z < OZ - 9; z += 17) {
    if (!inHole(-43, z, 6)) { pergola(-45.2, -42, z, z + 5.5, lowY1); box("soil", -45.6, -44.9, lowY1, lowY1 + 0.7, z + 7, z + 12); for (let t = 7.5; t < 12; t += 1.6) bushes.push([-45.25, z + t, 0.5, lowY1 + 0.5]); }
    pergola(42, 45.2, z, z + 5.5, lowY1); box("soil", 44.9, 45.6, lowY1, lowY1 + 0.7, z + 7, z + 12); for (let t = 7.5; t < 12; t += 1.6) bushes.push([45.25, z + t, 0.5, lowY1 + 0.5]);
  }
  for (let x = -14; x < 14; x += 14) { pergola(x, x + 5.5, -OZ + 0.8, -OZ + 4, lowY1); pergola(x, x + 5.5, OZ - 4, OZ - 0.8, lowY1); }

  // ——— grounds
  box("lawn", WX0, WX1, BASE_Y + 0.04, BASE_Y + 0.1, WZ0, WZ1);
  box("pave", -3, 3, BASE_Y + 0.1, BASE_Y + 0.22, -IZ, IZ);
  for (const [z0, z1] of [[-72, -49], [28, 60]]) {
    const zc = (z0 + z1) / 2, d = z1 - z0;
    box("pave", -11, 11, BASE_Y + 0.1, BASE_Y + 0.15, z0 - 3, z1 + 3); box("lawn", -8, 8, BASE_Y + 0.15, BASE_Y + 0.19, z0, z1);
    box("lawn", -16.7, -10.3, BASE_Y + 0.15, BASE_Y + 0.19, z0 + 2, z1 - 2); box("lawn", 10.3, 16.7, BASE_Y + 0.15, BASE_Y + 0.19, z0 + 2, z1 - 2);
    box("pave", -1.5, 1.5, BASE_Y + 0.22, BASE_Y + 0.25, z0, z1);
  }
  box("lawn", -17, 17, BASE_Y + 0.1, BASE_Y + 0.16, -27.5, -6.5);
  // plot wall, pools with decks, hedges between the private gardens
  box("cornice", WX1 - 0.15, WX1 + 0.15, BASE_Y, BASE_Y + 1.9, WZ0, WZ1); box("cornice", WX0, WX1, BASE_Y, BASE_Y + 1.9, WZ1 - 0.15, WZ1 + 0.15);
  box("cornice", WX0, WX1, BASE_Y, BASE_Y + 1.9, WZ0 - 0.15, WZ0 + 0.15);
  cut([WX0 - 0.15, WX0 + 0.15, WZ0, WZ1]).forEach((c) => box("cornice", c[0], c[1], BASE_Y, BASE_Y + 1.9, c[2], c[3]));
  const pool = (x, z, w, d) => { if (inHole(x, z, 4)) return; boxC("deck", w + 3, 0.06, d + 3, x, BASE_Y + 0.1, z); const e = 0.4, y = BASE_Y + 0.1, hh = 0.11; boxC("cornice", w + 2 * e, hh, e, x, y, z - d / 2 - e / 2); boxC("cornice", w + 2 * e, hh, e, x, y, z + d / 2 + e / 2); boxC("cornice", e, hh, d, x - w / 2 - e / 2, y, z); boxC("cornice", e, hh, d, x + w / 2 + e / 2, y, z); boxC("poolTile", w, 0.04, d, x, BASE_Y + 0.11, z); boxC("water", w, 0.03, d, x, BASE_Y + 0.15, z); };
  [-35, -14, 12, 33].forEach((x) => { pool(x, -113, 8.5, 5.5); pool(x, 111, 8.5, 5.5); });
  [-82, -60, 28, 50].forEach((z) => pool(53, z, 5.5, 9));
  [-60, -20, 20, 62].forEach((z) => pool(-52.5, z, 5, 8.5));
  for (let x = -46; x <= 46; x += 16) { boxC("hedge", 0.6, 1.3, 15, x, BASE_Y, -112); boxC("hedge", 0.6, 1.3, 15, x, BASE_Y, 111); }
  for (let z = -100; z <= 100; z += 18) { boxC("hedge", 11, 1.3, 0.6, 54, BASE_Y, z); if (!inHole(-52, z, 3) && Math.abs(z + 20) > 6 && Math.abs(z + 64) > 6 && Math.abs(z - 42) > 6) boxC("hedge", 11, 1.3, 0.6, -52, BASE_Y, z); }
  // street and patio lamps (their heads glow with the scene's garden lights)
  const lamps = [];
  for (let x = -150; x < 150; x += 18) lamps.push([x, WZ0 - 3]);
  for (const zc of [-60.5, 44]) for (const sx of [-1, 1]) for (const sz of [-1, 1]) lamps.push([sx * 10.6, zc + sz * 13.5]);
  for (let z = -IZ + 4; z < IZ; z += 12) lamps.push([-3.6, z]);
  lamps.forEach(([x, z]) => { const h = Math.abs(z - (WZ0 - 3)) < 1 ? 4.2 : 1.1; boxC("metal", 0.12, h, 0.12, x, BASE_Y, z); boxC("glow", 0.3, 0.22, 0.3, x, BASE_Y + h, z); });

  // ——— the land around: one ground texture carries every street, pavement and garden (nothing coplanar to flicker),
  // with plots of one- and two-storey white villas behind garden walls, as in La Soukra
  const LAND = 860, SP = 26, ROAD = 52;
  const roadsX = [], roadsZ = []; // centre lines of the neighbourhood streets
  for (let k = -9; k <= 9; k++) { const c = k * ROAD + SP / 2; roadsX.push(c); roadsZ.push(c); }
  const plots = [];
  for (let gx = -SP * 15; gx <= SP * 15; gx += SP) for (let gz = -SP * 15; gz <= SP * 15; gz += SP) {
    if (gx > WX0 - 30 && gx < WX1 + 30 && gz > WZ0 - 32 && gz < WZ1 + 28) continue;
    if (Math.hypot(gx, gz / 1.1) > 390) continue;
    plots.push([gx, gz]);
  }
  const landTex = canvasTex(2048, 2048, (g, w, h) => {
    const S = w / LAND, X = (x) => (x + LAND / 2) * S, Z = (z) => (z + LAND / 2) * S, R = (x0, z0, x1, z1, c) => { g.fillStyle = c; g.fillRect(X(x0), Z(z0), (x1 - x0) * S, (z1 - z0) * S); };
    g.fillStyle = "#a59c7f"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { g.fillStyle = ["rgba(120,128,84,.35)", "rgba(190,178,146,.35)", "rgba(96,104,70,.3)", "rgba(170,160,128,.3)"][i % 4]; const rr = 2 + r() * 14; g.beginPath(); g.arc(r() * w, r() * h, rr, 0, 6.283); g.fill(); }
    // gardens of the plots: green, sandy or paved
    plots.forEach(([x, z]) => { const c = ["#7d8a58", "#8b9461", "#b9ae92", "#6f7f4c", "#c7bea7"][(r() * 5) | 0]; R(x - 10.5, z - 10.5, x + 10.5, z + 10.5, c); g.fillStyle = "rgba(255,255,255,.08)"; g.fillRect(X(x - 10.5), Z(z - 10.5), 21 * S, 21 * S); });
    // streets with pale pavements
    const road = (x0, z0, x1, z1) => { R(x0 - 1.6, z0 - 1.6, x1 + 1.6, z1 + 1.6, "#c9c0ae"); R(x0, z0, x1, z1, "#47484b"); };
    roadsZ.forEach((c) => road(-LAND / 2, c - 3, LAND / 2, c + 3));
    roadsX.forEach((c) => road(c - 3, -LAND / 2, c + 3, LAND / 2));
    // the residence's own streets: the main road (RUE) to the north, with its brick pavement and centre line
    road(-LAND / 2, WZ0 - 14, LAND / 2, WZ0 - 4); R(-LAND / 2, WZ0 - 4, LAND / 2, WZ0 - 0.5, "#a7765f"); R(-LAND / 2, WZ0 - 17.5, LAND / 2, WZ0 - 14, "#a7765f");
    g.fillStyle = "#e6e2d6"; for (let x = -LAND / 2; x < LAND / 2; x += 5) g.fillRect(X(x), Z(WZ0 - 9.15), 2.4 * S, 0.3 * S);
    road(WX0 - 15, WZ0 - 14, WX0 - 5, LAND / 2); road(WX1 + 5, WZ0 - 14, WX1 + 15, LAND / 2); road(WX0 - 15, WZ1 + 5, WX1 + 15, WZ1 + 15);
    R(WX0 - 5, WZ0, WX0 - 0.5, WZ1, "#a7765f");
    // the plot of the residence itself (lawn drawn by the residence; here a clean edge)
    R(WX0, WZ0, WX1, WZ1, "#6a7d45");
  }); landTex.wrapS = landTex.wrapT = THREE.ClampToEdgeWrapping; landTex.anisotropy = 16;
  const landMat = new THREE.MeshStandardMaterial({ map: landTex, roughness: 1 }); reveal && reveal(landMat);
  { const g = new THREE.PlaneGeometry(LAND, LAND).rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, landMat); m.position.y = BASE_Y + 0.015; m.receiveShadow = true; group.add(m); }

  // villas: a box per house with small windows on its sides, a parapet, a water tank on the roof; low wall round the plot
  const nb = [];
  plots.forEach(([gx, gz]) => {
    if (r() < 0.08) return; // an empty plot here and there
    const two = r() < 0.45, w = 8.5 + r() * 4, d = 8 + r() * 4, h = two ? 6.9 : 3.7;
    const ox = (r() - 0.5) * (19 - w) * 0.8, oz = (r() - 0.5) * (19 - d) * 0.8;
    nb.push({ x: gx + ox, z: gz + oz, w, d, h, two, gx, gz });
  });
  const facadeSmall = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = "#f2ede4"; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(150,140,125,.18)"; g.fillRect(0, h - 10, w, 10);
    for (let i = 0; i < 2; i++) { const x = i * w / 2 + w / 4 - 22; g.fillStyle = "#3a3632"; g.fillRect(x, 34, 44, 54); g.fillStyle = "#57636b"; g.fillRect(x + 4, 38, 36, 46); g.fillStyle = "#e3ddd2"; g.fillRect(x - 5, 88, 54, 5); }
  });
  const smallLit = canvasTex(256, 128, (g, w, h) => { g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,190,115,.9)"; g.fillRect(w / 4 - 18, 38, 36, 46); });
  const mkGeo = (floors) => { const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), uv = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < uv.count; i++) { if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, 0.02, 0.05); else uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * floors); } return g; };
  const houseMat = new THREE.MeshStandardMaterial({ map: facadeSmall, emissiveMap: smallLit, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.9 });
  reveal && reveal(houseMat);
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
  const tones = [0xffffff, 0xfbf7ef, 0xf3ebde, 0xf7f3ec, 0xefe6d6];
  for (const two of [false, true]) {
    const list = nb.filter((h) => h.two === two), m = new THREE.InstancedMesh(mkGeo(two ? 2 : 1), houseMat, list.length);
    list.forEach((h, i) => { mtx.compose(p.set(h.x, BASE_Y, h.z), q.identity(), s.set(h.w, h.h, h.d)); m.setMatrixAt(i, mtx); m.setColorAt(i, col.set(tones[(i * 7) % tones.length])); });
    m.castShadow = m.receiveShadow = true; group.add(m);
  }
  { // soft shadow on the ground under each villa
    const aoRect = canvasTex(64, 64, (g, w, h) => { g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.filter = "blur(5px)"; g.fillStyle = "#6a6a6a"; g.fillRect(12, 12, w - 24, h - 24); }, false);
    const am = new THREE.MeshBasicMaterial({ color: 0x1d1a16, transparent: true, depthWrite: false, alphaMap: aoRect, polygonOffset: true, polygonOffsetFactor: -2 });
    const pg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m = new THREE.InstancedMesh(pg, am, nb.length);
    nb.forEach((h, i) => { mtx.compose(p.set(h.x, BASE_Y + 0.03, h.z), q.identity(), s.set(h.w + 5, 1, h.d + 5)); m.setMatrixAt(i, mtx); }); m.renderOrder = 2; group.add(m);
  }
  const ring = (name, geo, mat, fill) => { const items = []; nb.forEach((h) => fill(h, items)); const m = new THREE.InstancedMesh(geo, mat, items.length); items.forEach((t, i) => { mtx.compose(p.set(t[0], t[1], t[2]), q.identity(), s.set(t[3], t[4], t[5])); m.setMatrixAt(i, mtx); }); m.castShadow = true; m.receiveShadow = true; group.add(m); return m; };
  const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  // parapets: four thin walls round the roof
  ring("parapet", unit, MR.cornice, (h, it) => { const y = BASE_Y + h.h, t = 0.25, hh = 0.75; it.push([h.x, y, h.z - h.d / 2 + t / 2, h.w + 0.2, hh, t], [h.x, y, h.z + h.d / 2 - t / 2, h.w + 0.2, hh, t], [h.x - h.w / 2 + t / 2, y, h.z, t, hh, h.d], [h.x + h.w / 2 - t / 2, y, h.z, t, hh, h.d]); });
  // garden walls round each plot, white, with a gap for the gate on the street side
  ring("wall", unit, MR.cornice, (h, it) => { const e = 10.5, y = BASE_Y, hh = 1.7, t = 0.25; it.push([h.gx, y, h.gz - e, 21, hh, t], [h.gx - 6, y, h.gz + e, 9, hh, t], [h.gx + 6, y, h.gz + e, 9, hh, t], [h.gx - e, y, h.gz, t, hh, 21], [h.gx + e, y, h.gz, t, hh, 21]); });
  // rooftop water tanks and a small stair head on the taller houses
  const tankGeo = new THREE.CylinderGeometry(0.55, 0.55, 1.4, 12).rotateZ(Math.PI / 2).translate(0, 0.75, 0);
  ring("tank", tankGeo, MR.tank, (h, it) => { if (r() < 0.75) it.push([h.x - h.w / 4, BASE_Y + h.h, h.z + h.d / 4, 1, 1, 1]); });
  ring("stair", unit, houseMat, (h, it) => { if (h.two && r() < 0.6) it.push([h.x + h.w / 4, BASE_Y + h.h, h.z - h.d / 4, 2.6, 2.4, 2.6]); });

  // ——— trees: palms along the plot wall and the street, jacarandas and bushes in the patios, round trees far away
  for (let x = WX0 + 4; x < WX1 - 2; x += 13) { palms.push([x, WZ0 + 3, 0.85 + r() * 0.2]); palms.push([x + 6, WZ1 - 3, 0.85 + r() * 0.2]); }
  for (let z = WZ0 + 12; z < WZ1 - 8; z += 14) { palms.push([WX1 - 3, z, 0.85 + r() * 0.2]); if (!inHole(WX0 + 3, z, 3) && Math.abs(z + 20) > 7 && Math.abs(z + 64) > 7 && Math.abs(z - 42) > 7) palms.push([WX0 + 3, z, 0.85 + r() * 0.2]); }
  for (let x = -150; x < 150; x += 11) (Math.round(x / 11) % 2 ? jacs : palms).push([x, WZ0 - 2.3, 0.85]);
  for (const [z0, z1] of [[-72, -49], [28, 60]]) { const zc = (z0 + z1) / 2, d = z1 - z0; for (const sx of [-1, 1]) for (const sz of [-1, 1]) (sz < 0 ? jacs : palms).push([sx * 13.5, zc + sz * (d / 2 - 4), 0.95]); for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) bushes.push([sx * 5.5, z0 + 4 + k * (d - 8) / 2, 1]); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bushes.push([sx * 9, -17 + sz * 5.5, 1.1]);
  nb.forEach((h) => { const n = 1 + (r() * 2.4 | 0); for (let k = 0; k < n; k++) { const a = r() * 6.283, tx = h.gx + Math.cos(a) * 8.4, tz = h.gz + Math.sin(a) * 8.4; if (r() < 0.22) palms.push([tx, tz, 0.75 + r() * 0.2]); else if (r() < 0.12) jacs.push([tx, tz, 0.7]); else far.push([tx, tz, 0.4 + r() * 0.3]); } });
  for (let i = 0; i < 220; i++) { const a = r() * 6.283, d = 380 + r() * 60, x = Math.cos(a) * d, z = Math.sin(a) * d * 1.1; if (x > WX0 - 20 && x < WX1 + 20 && z > WZ0 - 20 && z < WZ1 + 20) continue; far.push([x, z, 0.8 + r() * 0.8]); }

  // palm: curved trunk + arching fronds (uses the journey's own frond texture)
  const palmTrunk = (() => { const h = 7, g = new THREE.CylinderGeometry(0.17, 0.25, h, 8, 6, true).translate(0, h / 2, 0), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setX(i, P.getX(i) + 0.25 * y * y / h); } g.computeVertexNormals(); return g; })();
  const palmCrown = (() => { const list = [], tx = 0.25 * 7, h = 7; for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.283 + r() * 0.2, L = 2.6 + r() * 0.5, dr = 0.35 + r() * 0.45; const g = new THREE.PlaneGeometry(1.0, L, 1, 6).translate(0, L / 2, 0); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i) / L; P.setZ(i, -dr * L * y * y + Math.abs(P.getX(i)) * 0.35); } g.rotateX(-Math.PI / 2 + 0.6 + r() * 0.3); g.rotateY(a); g.translate(tx, h, 0); list.push(g.toNonIndexed()); } return mergeGeometries(list); })();
  const blobCrown = (n, rx, ry, c1, c2) => { const list = []; for (let k = 0; k < n; k++) { const g = new THREE.IcosahedronGeometry(1, 1); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const f = 0.85 + r() * 0.3; P.setXYZ(i, P.getX(i) * f, P.getY(i) * f, P.getZ(i) * f); } const sc = 0.7 + r() * 0.5, a = r() * 6.283, d = r() * rx * 0.6; g.scale(sc * rx * 0.6, sc * ry * 0.6, sc * rx * 0.6); g.translate(Math.cos(a) * d, (r() - 0.3) * ry * 0.5, Math.sin(a) * d); const c = new THREE.Color(c1).lerp(new THREE.Color(c2), r()); const cs = []; for (let i = 0; i < g.attributes.position.count; i++) cs.push(c.r, c.g, c.b); g.setAttribute("color", new THREE.Float32BufferAttribute(cs, 3)); list.push(g.index ? g.toNonIndexed() : g); } const m = mergeGeometries(list); m.computeVertexNormals(); return m; };
  const leafV = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }); reveal && reveal(leafV);
  const jacV = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const jacCrown = blobCrown(9, 3.2, 2.2, 0x7a5bc0, 0xae92e2).translate(0, 4.2, 0);
  const jacTrunk = new THREE.CylinderGeometry(0.14, 0.22, 4, 7).translate(0, 2, 0);
  const bushCrown = blobCrown(5, 1.2, 1.0, 0x3d5a2c, 0x6b8a45).translate(0, 0.9, 0);
  const farCrown = blobCrown(5, 3.6, 3.0, 0x3a5230, 0x6a7f48).translate(0, 4, 0);
  const inst = (geo, mat, list, shadow = true) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, z, sc, y], i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.283); mtx.compose(p.set(x, y ?? BASE_Y, z), q, s.set(sc, sc, sc)); m.setMatrixAt(i, mtx); }); m.castShadow = shadow; m.receiveShadow = true; group.add(m); return m; };
  inst(palmTrunk, M.palmTrunk, palms); inst(palmCrown, M.frond, palms);
  inst(jacTrunk, M.trunk, jacs); inst(jacCrown, jacV, jacs);
  inst(bushCrown, leafV, bushes); inst(farCrown, leafV, far, false);

  // ——— merge by material
  for (const [k, list] of Object.entries(bins)) {
    const geo = mergeGeometries(list, false); if (!geo) continue; geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, MAT[k]); m.castShadow = !["lawn", "pave", "asphalt", "line", "brick", "water", "deck", "poolTile", "ao", "roof"].includes(k); if (k === "ao") m.renderOrder = 2; m.receiveShadow = true; group.add(m);
  }
  group.traverse((o) => { o.matrixAutoUpdate = false; o.updateMatrix(); });
  group.updateMatrixWorld(true);
  // centre of the plan in scene coordinates, for the camera's last shot
  const centre = new THREE.Vector3(0, 0, 0).applyMatrix4(group.matrixWorld);
  return {
    group, centre, groundMats: [landMat],
    setNight(n) { MR.facade.emissiveIntensity = 1.9 * n; houseMat.emissiveIntensity = 0.9 * n; jacV.color.setScalar(1 - 0.35 * n); },
  };
}
