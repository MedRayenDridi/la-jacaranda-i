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
    roof: new THREE.MeshStandardMaterial({ color: 0xe6e0d5, roughness: 1 }),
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
  Object.values(MR).forEach((m) => reveal && reveal(m));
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
    box("roof", x0, x1, y1 - 0.05, y1, z0, z1);
    box("cornice", x0 - 0.35, x1 + 0.35, y1, y1 + 0.28, z0 - 0.35, z1 + 0.35);
    box("cornice", x0 - 0.1, x1 + 0.1, y1 + 0.28, y1 + 0.95, z0 - 0.1, z0 + 0.2); box("cornice", x0 - 0.1, x1 + 0.1, y1 + 0.28, y1 + 0.95, z1 - 0.2, z1 + 0.1);
    box("cornice", x0 - 0.1, x0 + 0.2, y1 + 0.28, y1 + 0.95, z0, z1); box("cornice", x1 - 0.2, x1 + 0.1, y1 + 0.28, y1 + 0.95, z0, z1);
    box("cornice", x0 - 0.45, x1 + 0.45, y1 + 0.95, y1 + 1.07, z0 - 0.45, z0 + 0.3); box("cornice", x0 - 0.45, x1 + 0.45, y1 + 0.95, y1 + 1.07, z1 - 0.3, z1 + 0.45);
    box("cornice", x0 - 0.45, x0 + 0.3, y1 + 0.95, y1 + 1.07, z0, z1); box("cornice", x1 - 0.3, x1 + 0.45, y1 + 0.95, y1 + 1.07, z0, z1);
    // floor band between the two lower levels
    if (y1 - y0 > FLOOR * 1.5) box("cornice", x0 - 0.12, x1 + 0.12, y0 + FLOOR - 0.15, y0 + FLOOR + 0.12, z0 - 0.12, z1 + 0.12);
  };
  const lowY0 = BASE_Y, lowY1 = BASE_Y + 2 * FLOOR, upY1 = lowY1 + FLOOR;
  // two lower levels (the ring and the wings stepping into the garden)
  const low = [[-OX, -IX, -OZ, OZ], [IX, OX, -OZ, OZ], [-IX, IX, -OZ, -IZ], [-IX, IX, IZ, OZ]];
  for (const [z0, z1] of [[-44, -29], [-5, 14]]) { low.push([-IX, -9, z0, z1], [9, IX, z0, z1]); }
  // the second floor, set back from both facades, with roof terraces and pergolas in front of it
  const up = [[-OX + 5, -IX - 3, -OZ + 5, OZ - 5], [IX + 3, OX - 5, -OZ + 5, OZ - 5], [-IX - 3, IX + 3, -OZ + 5, -IZ - 3], [-IX - 3, IX + 3, IZ + 3, OZ - 5]];
  // break the long runs into blocs with a slight gap, as on the renders (pavilions every bloc)
  const split = (rect, alongZ, step) => { const out = []; const [x0, x1, z0, z1] = rect; if (alongZ) { const n = Math.max(1, Math.round((z1 - z0) / step)), d = (z1 - z0) / n; for (let i = 0; i < n; i++) out.push([x0, x1, z0 + i * d + (i ? 0.6 : 0), z0 + (i + 1) * d - (i < n - 1 ? 0.6 : 0)]); } else out.push(rect); return out; };
  low.forEach((q) => cut(q).forEach((c) => block(c[0], c[1], c[2], c[3], lowY0, lowY1)));
  up.forEach((q) => split(q, q[3] - q[2] > 60, 34).forEach((s) => cut(s).forEach((c) => {
    block(c[0], c[1], c[2], c[3], lowY1, upY1);
    // on each roof: solar water heaters and a few AC units, set back from the parapet
    const along = c[3] - c[2] > c[1] - c[0], L = along ? c[3] - c[2] : c[1] - c[0];
    for (let t = 4; t < L - 3; t += 7.5) { const x = along ? c[0] + 2.2 : c[0] + t, z = along ? c[2] + t : c[2] + 2.2; boxC("tank", 1.6, 0.08, 1.1, x, upY1 + 0.55, z); boxC("tank", 1.7, 0.5, 0.55, x, upY1 + 0.1, z + (along ? 0 : 0.6)); if (r() < 0.6) boxC("cornice", 0.9, 0.6, 0.6, along ? c[1] - 2 : x + 2, upY1, along ? z + 2 : c[3] - 2); }
  })));
  // pergolas and planters on the terraces of the outer facades
  const pergola = (x0, x1, z0, z1, y) => {
    for (const [px, pz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) boxC("cornice", 0.2, 2.5, 0.2, px, y, pz);
    box("cornice", x0 - 0.2, x1 + 0.2, y + 2.4, y + 2.6, z0 - 0.1, z0 + 0.1); box("cornice", x0 - 0.2, x1 + 0.2, y + 2.4, y + 2.6, z1 - 0.1, z1 + 0.1);
    const along = (x1 - x0) > (z1 - z0);
    if (along) for (let x = x0; x <= x1; x += 0.45) box("cornice", x - 0.04, x + 0.04, y + 2.6, y + 2.78, z0 - 0.2, z1 + 0.2);
    else for (let z = z0; z <= z1; z += 0.45) box("cornice", x0 - 0.2, x1 + 0.2, y + 2.6, y + 2.78, z - 0.04, z + 0.04);
  };
  for (let z = -OZ + 9; z < OZ - 9; z += 17) {
    if (!inHole(-43, z, 6)) { pergola(-45.2, -42, z, z + 5.5, lowY1); box("soil", -45.6, -44.9, lowY1, lowY1 + 0.7, z + 7, z + 12); }
    pergola(42, 45.2, z, z + 5.5, lowY1); box("soil", 44.9, 45.6, lowY1, lowY1 + 0.7, z + 7, z + 12);
  }
  for (let x = -14; x < 14; x += 14) { pergola(x, x + 5.5, -OZ + 0.8, -OZ + 4, lowY1); pergola(x, x + 5.5, OZ - 4, OZ - 0.8, lowY1); }

  // ——— grounds
  box("lawn", WX0, WX1, BASE_Y + 0.01, BASE_Y + 0.03, WZ0, WZ1);
  box("pave", -3, 3, BASE_Y + 0.03, BASE_Y + 0.07, -IZ, IZ);
  for (const [z0, z1] of [[-72, -49], [28, 60]]) {
    const zc = (z0 + z1) / 2, d = z1 - z0;
    box("pave", -11, 11, BASE_Y + 0.03, BASE_Y + 0.06, z0 - 3, z1 + 3); box("lawn", -8, 8, BASE_Y + 0.06, BASE_Y + 0.1, z0, z1);
    box("lawn", -16.7, -10.3, BASE_Y + 0.06, BASE_Y + 0.1, z0 + 2, z1 - 2); box("lawn", 10.3, 16.7, BASE_Y + 0.06, BASE_Y + 0.1, z0 + 2, z1 - 2);
    box("pave", -1.5, 1.5, BASE_Y + 0.1, BASE_Y + 0.12, z0, z1);
  }
  box("lawn", -17, 17, BASE_Y + 0.06, BASE_Y + 0.1, -27.5, -6.5); box("pave", -3, 3, BASE_Y + 0.1, BASE_Y + 0.12, -27.5, -6.5);
  // plot wall, pools with decks, hedges between the private gardens
  box("cornice", WX1 - 0.15, WX1 + 0.15, BASE_Y, BASE_Y + 1.9, WZ0, WZ1); box("cornice", WX0, WX1, BASE_Y, BASE_Y + 1.9, WZ1 - 0.15, WZ1 + 0.15);
  box("cornice", WX0, WX1, BASE_Y, BASE_Y + 1.9, WZ0 - 0.15, WZ0 + 0.15);
  cut([WX0 - 0.15, WX0 + 0.15, WZ0, WZ1]).forEach((c) => box("cornice", c[0], c[1], BASE_Y, BASE_Y + 1.9, c[2], c[3]));
  const pool = (x, z, w, d) => { if (inHole(x, z, 4)) return; boxC("deck", w + 3, 0.06, d + 3, x, BASE_Y + 0.03, z); boxC("cornice", w + 0.8, 0.14, d + 0.8, x, BASE_Y + 0.05, z); boxC("poolTile", w, 0.12, d, x, BASE_Y + 0.02, z); boxC("water", w, 0.05, d, x, BASE_Y + 0.14, z); };
  [-35, -14, 12, 33].forEach((x) => { pool(x, -113, 8.5, 5.5); pool(x, 111, 8.5, 5.5); });
  [-82, -60, 28, 50].forEach((z) => pool(53, z, 5.5, 9));
  [-60, -20, 20, 62].forEach((z) => pool(-52.5, z, 5, 8.5));
  for (let x = -46; x <= 46; x += 16) { boxC("hedge", 0.6, 1.3, 15, x, BASE_Y, -112); boxC("hedge", 0.6, 1.3, 15, x, BASE_Y, 111); }
  for (let z = -100; z <= 100; z += 18) { boxC("hedge", 11, 1.3, 0.6, 54, BASE_Y, z); if (!inHole(-52, z, 3) && Math.abs(z + 20) > 6 && Math.abs(z + 64) > 6 && Math.abs(z - 42) > 6) boxC("hedge", 11, 1.3, 0.6, -52, BASE_Y, z); }
  // streets around: the road (RUE) to the north with its pavement and parking lines, side streets
  box("asphalt", -260, 260, BASE_Y + 0.0, BASE_Y + 0.04, WZ0 - 14, WZ0 - 4); box("brick", -260, 260, BASE_Y, BASE_Y + 0.12, WZ0 - 4, WZ0 - 0.5); box("brick", -260, 260, BASE_Y, BASE_Y + 0.12, WZ0 - 17, WZ0 - 14);
  for (let x = -240; x < 240; x += 5) box("line", x, x + 2.4, BASE_Y + 0.04, BASE_Y + 0.05, WZ0 - 9.1, WZ0 - 8.9);
  box("asphalt", WX0 - 15, WX0 - 5, BASE_Y, BASE_Y + 0.04, -200, 200); box("brick", WX0 - 5, WX0 - 0.5, BASE_Y, BASE_Y + 0.12, -200, 200);
  box("asphalt", WX1 + 5, WX1 + 15, BASE_Y, BASE_Y + 0.04, -200, 200); box("asphalt", -200, 200, BASE_Y, BASE_Y + 0.04, WZ1 + 5, WZ1 + 15);
  // street and patio lamps (their heads glow with the scene's garden lights)
  const lamps = [];
  for (let x = -150; x < 150; x += 18) lamps.push([x, WZ0 - 3]);
  for (const zc of [-60.5, 44]) for (const sx of [-1, 1]) for (const sz of [-1, 1]) lamps.push([sx * 10.6, zc + sz * 13.5]);
  for (let z = -IZ + 4; z < IZ; z += 12) lamps.push([-3.6, z]);
  lamps.forEach(([x, z]) => { const h = Math.abs(z - (WZ0 - 3)) < 1 ? 4.2 : 1.1; boxC("metal", 0.12, h, 0.12, x, BASE_Y, z); boxC("glow", 0.3, 0.22, 0.3, x, BASE_Y + h, z); });

  // ——— neighbourhood: white houses with windows and a roof cornice on a loose grid, streets between every two rows
  const nb = [], SP = 26;
  for (let gx = -312; gx <= 312; gx += SP) for (let gz = -338; gz <= 338; gz += SP) {
    if (gx > WX0 - 24 && gx < WX1 + 24 && gz > WZ0 - 28 && gz < WZ1 + 24) continue;
    if (Math.hypot(gx, gz / 1.1) > 370 || r() < 0.3) continue;
    nb.push([gx + (r() - 0.5) * 4, gz + (r() - 0.5) * 4, 9 + r() * 5, 9 + r() * 4, r() < 0.3 ? 9.8 : 6.6]);
  }
  for (let k = -12; k <= 12; k++) {
    const c = k * SP * 2 + SP / 2;
    for (const [a0, a1] of [[-330, WX0 - 18], [WX1 + 18, 330]]) box("asphalt", a0, a1, BASE_Y, BASE_Y + 0.03, c - 2.6, c + 2.6);
    if (c < WZ0 - 20 || c > WZ1 + 20) box("asphalt", -330, 330, BASE_Y, BASE_Y + 0.03, c - 2.6, c + 2.6);
    if (Math.abs(c) > 80) box("asphalt", c - 2.6, c + 2.6, BASE_Y, BASE_Y + 0.03, -360, 360);
  }
  // unit box with the facade drawn on its sides (two bays, two floors per face) and a plain roof
  const houseGeo = (() => {
    const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), uv = g.attributes.uv, n = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) { if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, 0.02, 0.5); else uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 1.85); }
    return g;
  })();
  const nbLit = canvasTex(128, 72, (g, w, h) => { g.fillStyle = "#000"; g.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { if ((i + j) % 2 && r() < 0.6) continue; g.fillStyle = "rgba(255,196,120,.85)"; g.fillRect(i * 64 + 64 * (82 / 256), j * 36 + 36 * (34 / 144), 64 * (92 / 256), 36 * (84 / 144)); } });
  const houseMat = new THREE.MeshStandardMaterial({ map: facadeMap, emissiveMap: nbLit, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.9 });
  reveal && reveal(houseMat);
  const houses = new THREE.InstancedMesh(houseGeo, houseMat, nb.length), caps = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), MR.cornice, nb.length);
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
  const tones = [0xd9d3c8, 0xe2dccf, 0xd2c8b6, 0xdcd6cb, 0xcfc5b3];
  nb.forEach(([x, z, w, d, h], i) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (r() - 0.5) * 0.06);
    mtx.compose(p.set(x, BASE_Y, z), q, s.set(w, h, d)); houses.setMatrixAt(i, mtx); houses.setColorAt(i, col.set(tones[i % tones.length]));
    mtx.compose(p.set(x, BASE_Y + h + 0.25, z), q, s.set(w + 0.5, 0.5, d + 0.5)); caps.setMatrixAt(i, mtx);
  });
  houses.castShadow = caps.castShadow = true; houses.receiveShadow = caps.receiveShadow = true; group.add(houses, caps);

  // ——— trees: palms along the plot wall and the street, jacarandas and bushes in the patios, round trees far away
  const palms = [], jacs = [], bushes = [], far = [];
  for (let x = WX0 + 4; x < WX1 - 2; x += 13) { palms.push([x, WZ0 + 3, 0.85 + r() * 0.2]); palms.push([x + 6, WZ1 - 3, 0.85 + r() * 0.2]); }
  for (let z = WZ0 + 12; z < WZ1 - 8; z += 14) { palms.push([WX1 - 3, z, 0.85 + r() * 0.2]); if (!inHole(WX0 + 3, z, 3) && Math.abs(z + 20) > 7 && Math.abs(z + 64) > 7 && Math.abs(z - 42) > 7) palms.push([WX0 + 3, z, 0.85 + r() * 0.2]); }
  for (let x = -150; x < 150; x += 11) (Math.round(x / 11) % 2 ? jacs : palms).push([x, WZ0 - 2.3, 0.85]);
  for (const [z0, z1] of [[-72, -49], [28, 60]]) { const zc = (z0 + z1) / 2, d = z1 - z0; for (const sx of [-1, 1]) for (const sz of [-1, 1]) (sz < 0 ? jacs : palms).push([sx * 13.5, zc + sz * (d / 2 - 4), 0.95]); for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) bushes.push([sx * 5.5, z0 + 4 + k * (d - 8) / 2, 1]); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bushes.push([sx * 9, -17 + sz * 5.5, 1.1]);
  nb.forEach(([x, z, w, d]) => { if (r() < 0.55) far.push([x + w / 2 + 3 + r() * 2, z + (r() - 0.5) * d, 0.55 + r() * 0.35]); if (r() < 0.25) palms.push([x - w / 2 - 2.5, z + (r() - 0.5) * d, 0.8]); });
  for (let i = 0; i < 260; i++) { const a = r() * 6.283, d = 140 + r() * 260, x = Math.cos(a) * d, z = Math.sin(a) * d * 1.1; if (x > WX0 - 20 && x < WX1 + 20 && z > WZ0 - 20 && z < WZ1 + 20) continue; far.push([x, z, 0.8 + r() * 0.8]); }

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
  const inst = (geo, mat, list, shadow = true) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, z, sc], i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.283); mtx.compose(p.set(x, BASE_Y, z), q, s.set(sc, sc, sc)); m.setMatrixAt(i, mtx); }); m.castShadow = shadow; m.receiveShadow = true; group.add(m); return m; };
  inst(palmTrunk, M.palmTrunk, palms); inst(palmCrown, M.frond, palms);
  inst(jacTrunk, M.trunk, jacs); inst(jacCrown, jacV, jacs);
  inst(bushCrown, leafV, bushes); inst(farCrown, leafV, far, false);

  // ——— merge by material
  for (const [k, list] of Object.entries(bins)) {
    const geo = mergeGeometries(list, false); if (!geo) continue; geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, MAT[k]); m.castShadow = !["lawn", "pave", "asphalt", "line", "brick", "water", "deck", "poolTile"].includes(k); m.receiveShadow = true; group.add(m);
  }
  group.traverse((o) => { o.matrixAutoUpdate = false; o.updateMatrix(); });
  group.updateMatrixWorld(true);
  // centre of the plan in scene coordinates, for the camera's last shot
  const centre = new THREE.Vector3(0, 0, 0).applyMatrix4(group.matrixWorld);
  return {
    group, centre,
    setNight(n) { MR.facade.emissiveIntensity = 1.9 * n; houseMat.emissiveIntensity = 0.7 * n; jacV.color.setScalar(1 - 0.35 * n); },
  };
}
