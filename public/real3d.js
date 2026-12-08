/* Furnished 3D house builder for Jacaranda 1 (three.js r147, classic scripts).
   Reads a hand-traced model (real/<id>.json) and builds a furnished scene:
   real glTF furniture where available (models/*.glb, CC0 / CC-BY 4.0, see credits), soft procedural
   upholstery elsewhere, PBR materials, curtains, contact shadows.  window.REAL3D.build() is async. */
(function () {
  let T, C, OX, OZ;
  const MAT = {}, GLB = {};
  const wx = x => (x - OX) * C, wz = y => (y - OZ) * C;

  /* ---------- procedural textures ---------- */
  function cv(size, draw) { const c = document.createElement("canvas"); c.width = c.height = size; draw(c.getContext("2d"), size); return c; }
  function tex(c, srgb = true) { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; if (srgb) t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; }
  function noise(g, s, n, cols, a, r) { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = a * Math.random(); const rr = Math.random() * r + 1; g.fillRect(Math.random() * s, Math.random() * s, rr, rr); } g.globalAlpha = 1; }
  function vein(g, s, col, n, w) { g.strokeStyle = col; for (let i = 0; i < n; i++) { g.globalAlpha = .1 + Math.random() * .2; g.lineWidth = w * Math.random() + .5; g.beginPath(); let x = Math.random() * s, y = 0; g.moveTo(x, y); while (y < s) { x += (Math.random() - .5) * 46; y += 18 + Math.random() * 30; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; }
  // height canvas -> normal map
  function normalFrom(hc, k = 2) {
    const s = hc.width, src = hc.getContext("2d").getImageData(0, 0, s, s).data, out = document.createElement("canvas"); out.width = out.height = s;
    const og = out.getContext("2d"), id = og.createImageData(s, s), h = (x, y) => src[(((y + s) % s) * s + ((x + s) % s)) * 4] / 255;
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const dx = (h(x - 1, y) - h(x + 1, y)) * k, dy = (h(x, y - 1) - h(x, y + 1)) * k, l = Math.hypot(dx, dy, 1), i = (y * s + x) * 4; id.data[i] = (dx / l * .5 + .5) * 255; id.data[i + 1] = (dy / l * .5 + .5) * 255; id.data[i + 2] = (1 / l * .5 + .5) * 255; id.data[i + 3] = 255; }
    og.putImageData(id, 0, 0); return tex(out, false);
  }
  function materials() {
    if (MAT.ok) return MAT;
    const S = o => new T.MeshStandardMaterial(o);
    // weave (fabric) height map
    const weave = cv(128, (g, s) => { g.fillStyle = "#808080"; g.fillRect(0, 0, s, s); for (let i = 0; i < s; i += 4) { g.fillStyle = i % 8 ? "#9a9a9a" : "#6a6a6a"; g.fillRect(i, 0, 2, s); g.fillStyle = i % 8 ? "#6e6e6e" : "#a2a2a2"; g.fillRect(0, i, s, 2); } noise(g, s, 900, ["#555", "#bbb"], .5, 2); });
    MAT.weaveN = normalFrom(weave, 1.4); MAT.weaveN.repeat.set(10, 10);
    const plaster = cv(256, (g, s) => { g.fillStyle = "#808080"; g.fillRect(0, 0, s, s); noise(g, s, 9000, ["#707070", "#909090", "#7a7a7a"], .6, 4); });
    MAT.plasterN = normalFrom(plaster, .6); MAT.plasterN.repeat.set(3, 3);
    // tiles 60 cm, 2x2 in 1.2 m
    const tileC = cv(1024, (g, s) => { g.fillStyle = "#ece6db"; g.fillRect(0, 0, s, s); noise(g, s, 7000, ["#ddd5c6", "#f7f3ec", "#e4dccf"], .5, 4); vein(g, s, "#b8ac98", 10, 2.5); g.fillStyle = "#cbc2b2"; [0, s / 2].forEach(p => { g.fillRect(0, p, s, 4); g.fillRect(p, 0, 4, s); }); });
    const tileH = cv(512, (g, s) => { g.fillStyle = "#fff"; g.fillRect(0, 0, s, s); g.fillStyle = "#000"; [0, s / 2].forEach(p => { g.fillRect(0, p, s, 3); g.fillRect(p, 0, 3, s); }); });
    MAT.tile = S({ map: tex(tileC), normalMap: normalFrom(tileH, 3), roughness: .22, metalness: 0, envMapIntensity: .9 });
    const park = cv(1024, (g, s) => { const cs = ["#b08559", "#a27650", "#bd9166", "#9b6f47", "#b4895d"]; for (let r = 0; r < 8; r++) { let x = -Math.random() * 300; while (x < s) { const L = 260 + Math.random() * 300; g.fillStyle = cs[(Math.random() * cs.length) | 0]; g.fillRect(x, r * 128, L - 3, 125); g.strokeStyle = "rgba(70,45,25,.18)"; for (let k = 0; k < 9; k++) { g.beginPath(); const yy = r * 128 + Math.random() * 125; g.moveTo(x, yy); g.bezierCurveTo(x + L / 3, yy + 6, x + 2 * L / 3, yy - 6, x + L, yy); g.stroke(); } x += L; } } g.fillStyle = "rgba(50,32,20,.55)"; for (let r = 0; r < 8; r++) g.fillRect(0, r * 128 + 125, s, 3); });
    MAT.parquet = S({ map: tex(park), roughness: .38, envMapIntensity: .8 });
    MAT.deck = S({ roughness: .75, map: tex(cv(512, (g, s) => { const cs = ["#8f6141", "#9a6a47", "#86593a", "#a3714c"]; for (let r = 0; r < 10; r++) { g.fillStyle = cs[r % 4]; g.fillRect(0, r * 51.2, s, 47); } noise(g, s, 6000, ["#5e3d24", "#b98a62"], .3, 2); g.fillStyle = "#2f2016"; for (let r = 0; r < 10; r++) g.fillRect(0, r * 51.2 + 47, s, 4); })) });
    MAT.grass = S({ roughness: 1, map: tex(cv(512, (g, s) => { g.fillStyle = "#6a9548"; g.fillRect(0, 0, s, s); noise(g, s, 40000, ["#5a873b", "#7fab57", "#4c7632", "#8fb862", "#6d9a49"], .7, 3); })) });
    MAT.pave = S({ roughness: .85, map: tex(cv(512, (g, s) => { g.fillStyle = "#ddd4c6"; g.fillRect(0, 0, s, s); noise(g, s, 8000, ["#c8bdab", "#eee8de"], .5, 3); g.fillStyle = "#b8ad9b"; for (let i = 0; i < 4; i++) { g.fillRect(0, i * 128, s, 3); g.fillRect(i * 128, 0, 3, s); } })) });
    MAT.hedge = S({ roughness: 1, map: tex(cv(256, (g, s) => { g.fillStyle = "#3d6a31"; g.fillRect(0, 0, s, s); noise(g, s, 12000, ["#2c5124", "#5a8a45", "#477a37", "#6c9a52"], .85, 5); })) });
    MAT.marble = S({ roughness: .12, envMapIntensity: 1.1, map: tex(cv(512, (g, s) => { g.fillStyle = "#f3f0eb"; g.fillRect(0, 0, s, s); noise(g, s, 2000, ["#e2ddd4"], .5, 3); vein(g, s, "#9a9185", 11, 3); })) });
    MAT.travertine = S({ roughness: .45, map: tex(cv(256, (g, s) => { g.fillStyle = "#d8c3a2"; g.fillRect(0, 0, s, s); for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(150,120,85,${Math.random() * .3})`; g.fillRect(0, Math.random() * s, s, 1 + Math.random() * 3); } noise(g, s, 900, ["#bfa880"], .5, 3); })) });
    const woodC = (base, dark) => cv(512, (g, s) => { g.fillStyle = base; g.fillRect(0, 0, s, s); g.strokeStyle = dark; for (let i = 0; i < 110; i++) { g.globalAlpha = .1 + Math.random() * .25; g.lineWidth = Math.random() * 2.4; g.beginPath(); const y = Math.random() * s; g.moveTo(0, y); g.bezierCurveTo(s / 3, y + Math.random() * 14 - 7, 2 * s / 3, y + Math.random() * 14 - 7, s, y); g.stroke(); } g.globalAlpha = 1; });
    MAT.walnut = S({ roughness: .42, map: tex(woodC("#6a432a", "#3a2214")) });
    MAT.oak = S({ roughness: .5, map: tex(woodC("#c39a6b", "#87623f")) });
    MAT.wall = S({ color: 0xf2e9dc, roughness: .93, normalMap: MAT.plasterN, normalScale: new T.Vector2(.25, .25) });
    MAT.cap = S({ color: 0xbab3a7, roughness: .9 });
    MAT.ceiling = S({ color: 0xfbfaf7, roughness: 1, side: T.DoubleSide });
    MAT.lacq = S({ color: 0xefebe3, roughness: .32 });
    MAT.greige = S({ color: 0xcdc4b6, roughness: .85, normalMap: MAT.weaveN });
    MAT.black = S({ color: 0x1d1e20, roughness: .4 });
    MAT.screen = S({ color: 0x07080a, roughness: .08, metalness: .4 });
    MAT.steel = S({ color: 0xcfd1d3, roughness: .22, metalness: .9 });
    MAT.brass = S({ color: 0xc9a25b, roughness: .28, metalness: .95 });
    MAT.alu = S({ color: 0x2b241e, roughness: .42, metalness: .6 });
    MAT.glass = new T.MeshPhysicalMaterial({ color: 0xdfeef3, roughness: .02, metalness: 0, transmission: 0, transparent: true, opacity: .16, depthWrite: false, envMapIntensity: 1.5 });
    MAT.mirror = S({ color: 0xe8eef0, roughness: .02, metalness: 1 });
    MAT.porcelain = S({ color: 0xffffff, roughness: .08, envMapIntensity: 1.2 });
    MAT.linen = S({ color: 0xf7f4ee, roughness: .95, normalMap: MAT.weaveN, normalScale: new T.Vector2(.5, .5) });
    MAT.sheer = new T.MeshStandardMaterial({ color: 0xfbf8f2, roughness: 1, transparent: true, opacity: .55, side: T.DoubleSide, depthWrite: false });
    MAT.water = new T.MeshPhysicalMaterial({ color: 0x2aa9d2, roughness: .03, metalness: 0, transparent: true, opacity: .72, envMapIntensity: 1.5, clearcoat: 1 });
    MAT.pooltile = S({ color: 0x6cc9e4, roughness: .3 });
    MAT.coping = S({ color: 0xf1ece2, roughness: .6 });
    MAT.leaf = S({ color: 0x35612a, roughness: .85, side: T.DoubleSide });
    MAT.trunk = S({ color: 0x8b6b4b, roughness: 1 });
    MAT.pot = S({ color: 0xcfc2b1, roughness: .8 });
    MAT.canvas = S({ color: 0xebdfca, roughness: .95, side: T.DoubleSide, normalMap: MAT.weaveN });
    MAT.glow = new T.MeshStandardMaterial({ color: 0xfff3dd, emissive: 0xffe1b0, emissiveIntensity: 1.6, roughness: 1 });
    MAT.blob = new T.MeshBasicMaterial({ map: tex(cv(128, (g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2); gr.addColorStop(0, "rgba(0,0,0,.42)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, s, s); }), false), transparent: true, depthWrite: false });
    MAT.ok = true; return MAT;
  }
  const fab = (c, rough = .92) => { const k = "f" + c + rough; if (!MAT[k]) MAT[k] = new T.MeshStandardMaterial({ color: new T.Color(c).convertSRGBToLinear(), roughness: rough, normalMap: MAT.weaveN, normalScale: new T.Vector2(.6, .6) }); return MAT[k]; };
  const leather = c => { const k = "l" + c; if (!MAT[k]) MAT[k] = new T.MeshStandardMaterial({ color: new T.Color(c).convertSRGBToLinear(), roughness: .45, normalMap: MAT.plasterN, normalScale: new T.Vector2(.35, .35) }); return MAT[k]; };

  /* ---------- primitives ---------- */
  function add(g, geo, m, x, y, z, shadow = true) { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; g.add(o); return o; }
  const B = (g, w, h, d, m, x, y, z, sh) => add(g, new T.BoxGeometry(w, h, d), m, x, y, z, sh);
  const R = (g, w, h, d, r, m, x, y, z, sh) => add(g, T.RoundedBoxGeometry ? new T.RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001)) : new T.BoxGeometry(w, h, d), m, x, y, z, sh);
  const Cy = (g, rt, rb, h, m, x, y, z, seg = 32) => add(g, new T.CylinderGeometry(rt, rb, h, seg), m, x, y, z);
  const Sp = (g, r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = add(g, new T.SphereGeometry(r, 28, 18), m, x, y, z); o.scale.set(sx, sy, sz); return o; };
  function blob(g, w, d) { const p = new T.Mesh(new T.PlaneGeometry(w * 1.25, d * 1.25), MAT.blob); p.rotation.x = -Math.PI / 2; p.position.y = .004; p.renderOrder = 1; g.add(p); }
  function shade(hex, amt) { const c = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, v + amt)); return "#" + ((f(c >> 16) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255)).toString(16).padStart(6, "0"); }

  /* ---------- real models ---------- */
  const LIB = {
    velvetSofa: { b: "/_blob/c75027c5384b10a34576c3ef76719ec8", f: "models/GlamVelvetSofa.glb" }, leatherSofa: { b: "/_blob/6341295ef1a43d8729eaba33c9495028", f: "models/SheenWoodLeatherSofa.glb" },
    chair: { b: "/_blob/7ae231933e2b682a3f837b544c9b3aeb", f: "models/SheenChair.glb" }, plant: { b: "/_blob/fb38b2ce2df0983aebdd2facc9cc8596", f: "models/DiffuseTransmissionPlant.glb" },
    flowers: { b: "/_blob/f299b95c9f59bf3782c9a6f9e7c9e83b", f: "models/GlassVaseFlowers.glb" }, floorlamp: { b: "/_blob/178a1fbc33c8b71286c4b4a85819cd63", f: "models/LightsPunctualLamp.glb" },
  };
  async function loadModels(names) {
    if (!T.GLTFLoader) return;
    const ld = new T.GLTFLoader();
    const done = (n, res) => gl => {
      const s = gl.scene; const kill = []; s.traverse(o => { if (o.isLight) kill.push(o); if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material) o.material.envMapIntensity = 1; } }); kill.forEach(o => o.parent.remove(o));
      s.updateMatrixWorld(true); const bb = new T.Box3().setFromObject(s); GLB[n] = { s, bb }; res();
    };
    // inside Claude the models are served as uploaded blobs; elsewhere (GitHub Pages, local) from /models
    const order = n => window.claude ? [LIB[n].b, LIB[n].f] : [LIB[n].f, LIB[n].b];
    await Promise.all(names.filter(n => LIB[n] && !GLB[n]).map(n => new Promise(res => { const [p1, p2] = order(n); ld.load(p1, done(n, res), undefined, () => ld.load(p2, done(n, res), undefined, () => res())); })));
  }
  // place a glb so that its footprint centre sits at the origin, base on the floor, scaled to a target size
  function model(g, name, o) {
    const m = GLB[name]; if (!m) return null; const s = m.s.clone(true), sz = new T.Vector3(), c = new T.Vector3(); m.bb.getSize(sz); m.bb.getCenter(c);
    let k = 1; if (o.w) k = o.w / sz.x; else if (o.h) k = o.h / sz.y; else if (o.k) k = o.k;
    const wrap = new T.Group(); wrap.rotation.y = (o.face || 0) * Math.PI / 180; g.add(wrap);
    s.scale.setScalar(k); s.position.set(-c.x * k, -m.bb.min.y * k + (o.y0 || 0), -c.z * k); wrap.add(s);
    return [sz.x * k, sz.z * k];
  }

  /* ---------- furniture: local frame, front faces +z, centre on the floor ---------- */
  /* ---------- exterior: neoclassical facade, roof terrace and real-looking trees ---------- */
  // merges many small pieces into one mesh per material (one draw call each)
  function batcher() {
    const L = new Map();
    const put = (m, g) => { if (!L.has(m)) L.set(m, []); L.get(m).push(g); };
    return {
      put,
      box(m, w, h, d, x, y, z) { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); put(m, g); },
      flush(parent, cast = true) {
        L.forEach((gs, m) => {
          const all = gs.some(g => !g.index) ? gs.map(g => g.index ? g.toNonIndexed() : g) : gs;
          const mg = T.BufferGeometryUtils.mergeBufferGeometries(all); gs.forEach(g => g.dispose());
          if (!mg) return; const o = new T.Mesh(mg, m); o.castShadow = cast && !m.noCast; o.receiveShadow = true; parent.add(o);
        });
        L.clear();
      }
    };
  }
  const rnd = (a, b) => a + Math.random() * (b - a);
  // foliage cards: lit as part of a rounded crown, not as flat planes (no back-face flip)
  function foliageMat(map) {
    const m = new T.MeshStandardMaterial({ map, alphaTest: .5, side: T.DoubleSide, roughness: .88 });
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", T.ShaderChunk.normal_fragment_begin.replace("normal = normal * faceDirection;", "")); };
    m.customProgramCacheKey = () => "foliage";
    return m;
  }
  function foliageTex(kind) {
    const k = "ft" + kind; if (MAT[k]) return MAT[k];
    const c = cv(256, (g, s) => {
      g.clearRect(0, 0, s, s);
      const leaf = (x, y, a, l, w, col) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.ellipse(l / 2, 0, l / 2, w / 2, 0, 0, Math.PI * 2); g.fill(); g.restore(); };
      const inC = (x, y) => Math.hypot(x - s / 2, y - s / 2) < s * .45;
      const blob = (n, f) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), r = s * .43 * Math.sqrt(Math.random()); f(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r, i); } };
      if (kind === "cypress") { blob(1500, (x, y, i) => leaf(x, y, rnd(0, 6.283), rnd(7, 15), rnd(3, 6), ["#1f3a1c", "#2b4a22", "#365a2a", "#1a3018", "#41662f", "#2f5226"][i % 6])); return; }
      const greens = kind === "jac" ? ["#5d7a3a", "#6c8a42", "#4d6a31", "#7d9a4c"] : ["#3f6a2c", "#4f7d35", "#5e8c3d", "#355d26", "#6c9a45"];
      const twigs = kind === "jac" ? 8 : 16;
      for (let t = 0; t < twigs; t++) {
        let x = rnd(s * .25, s * .75), y = rnd(s * .25, s * .75), a = rnd(0, 6.283);
        for (let j = 0; j < 10; j++) { x += Math.cos(a) * 9; y += Math.sin(a) * 9; a += rnd(-.3, .3); if (!inC(x, y)) break; [-1, 1].forEach(sd => leaf(x, y, a + sd * 1.05, kind === "jac" ? rnd(9, 14) : rnd(14, 22), kind === "jac" ? rnd(3, 4.5) : rnd(6, 9), greens[(t + j) % greens.length])); }
      }
      if (kind === "jac") {
        const lil = ["#8e6cc8", "#9d7ed6", "#7c5bb8", "#b096e0", "#6e4fa8", "#a585dc", "#c2acea"];
        blob(78, (cx, cy, i) => { for (let j = 0; j < 10; j++) { const x = cx + rnd(-11, 11), y = cy + rnd(-11, 11); if (!inC(x, y)) continue; g.fillStyle = lil[(i + j) % lil.length]; g.beginPath(); g.ellipse(x, y, rnd(3, 6), rnd(2.5, 5), rnd(0, 3), 0, 6.283); g.fill(); g.fillStyle = "rgba(70,35,110,.35)"; g.beginPath(); g.arc(x + 1.2, y + 1.2, 1.4, 0, 6.283); g.fill(); } });
      }
    });
    const t = tex(c); t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
    return (MAT[k] = foliageMat(t));
  }
  function card(bt, m, x, y, z, sz, c, bias = .35) {
    const g = new T.PlaneGeometry(sz, sz); g.rotateX(rnd(0, 6.283)); g.rotateY(rnd(0, 6.283)); g.rotateZ(rnd(0, 6.283)); g.translate(x, y, z);
    const p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3();
    for (let i = 0; i < p.count; i++) { v.set(p.getX(i) - c.x, p.getY(i) - c.y + bias, p.getZ(i) - c.z).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    bt.put(m, g);
  }
  // tapered tube along a curve
  function tube(bt, m, pts, r0, r1, seg = 10, rad = 8) {
    const cu = new T.CatmullRomCurve3(pts), g = new T.TubeGeometry(cu, seg, 1, rad, false), p = g.attributes.position, uv = g.attributes.uv, c = new T.Vector3(), L = cu.getLength();
    for (let i = 0; i < p.count; i++) { const ring = Math.floor(i / (rad + 1)), t = ring / seg; cu.getPointAt(t, c); const r = r0 + (r1 - r0) * t; p.setXYZ(i, c.x + (p.getX(i) - c.x) * r, c.y + (p.getY(i) - c.y) * r, c.z + (p.getZ(i) - c.z) * r); uv.setXY(i, uv.getX(i) * L * 1.5, uv.getY(i)); }
    g.computeVertexNormals(); bt.put(m, g);
  }
  function barkMat() {
    if (MAT.bark) return MAT.bark;
    const draw = (g, s, h) => { g.fillStyle = h ? "#808080" : "#5f544b"; g.fillRect(0, 0, s, s); for (let i = 0; i < 160; i++) { const x = rnd(0, s), w = rnd(1, 4); g.fillStyle = h ? (Math.random() < .5 ? "#3a3a3a" : "#c8c8c8") : ["#4c423a", "#71655a", "#3f3730", "#867868"][i % 4]; g.globalAlpha = rnd(.25, .7); g.fillRect(x, rnd(-s, s), w, rnd(s * .3, s)); } g.globalAlpha = 1; };
    const c = cv(128, (g, s) => draw(g, s, false)), h = cv(128, (g, s) => draw(g, s, true));
    return (MAT.bark = new T.MeshStandardMaterial({ map: tex(c), normalMap: normalFrom(h, 1.5), roughness: 1 }));
  }
  function palmMats() {
    if (MAT.palmTrunk) return;
    // trunk: the stacked diamond leaf-bases of a date palm
    const diamonds = (g, s, colour) => {
      g.fillStyle = colour ? "#4e3d2d" : "#000"; g.fillRect(0, 0, s, s);
      for (let r = 0; r < 9; r++) for (let c = -1; c <= 6; c++) {
        const x = (c + (r % 2) * .5) * s / 6, y = r * s / 8, w = s / 12 - 1;
        const gr = g.createLinearGradient(x, y - 18, x, y + 18);
        if (colour) { const b = ["#8a7154", "#9b8261", "#7a6247", "#a38b69"][(r * 7 + c * 3 + 64) % 4]; gr.addColorStop(0, "#5a4632"); gr.addColorStop(.45, b); gr.addColorStop(1, "#6a553e"); }
        else { gr.addColorStop(0, "#202020"); gr.addColorStop(.45, "#ffffff"); gr.addColorStop(1, "#606060"); }
        g.fillStyle = gr; g.beginPath(); g.moveTo(x, y - 19); g.lineTo(x + w, y); g.lineTo(x, y + 19); g.lineTo(x - w, y); g.closePath(); g.fill();
      }
      if (colour) { g.globalAlpha = .18; for (let i = 0; i < 400; i++) { g.fillStyle = i % 2 ? "#2d2218" : "#b9a27e"; g.fillRect(rnd(0, s), rnd(0, s), rnd(1, 3), rnd(2, 8)); } g.globalAlpha = 1; }
    };
    MAT.palmTrunk = new T.MeshStandardMaterial({ map: tex(cv(256, (g, s) => diamonds(g, s, true))), normalMap: normalFrom(cv(256, (g, s) => diamonds(g, s, false)), 3), roughness: .95 });
    const frond = dry => {
      const c = document.createElement("canvas"); c.width = 128; c.height = 512; const g = c.getContext("2d"); g.lineCap = "round";
      const cols = dry ? ["#8d8f52", "#9a9a5c", "#7f8446", "#a7a066", "#857b45"] : ["#4e7a35", "#5c8a3c", "#456d2f", "#6a9545", "#3d6229", "#729c4c"];
      for (let y = 476; y > 6; y -= 4.5) {
        const t = 1 - y / 512, L = 58 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.04)), .55) + 3;
        [-1, 1].forEach(sd => { g.strokeStyle = cols[(Math.random() * cols.length) | 0]; g.lineWidth = rnd(2.2, 3.6); const a = rnd(.5, .75); g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + sd * L * .5 * Math.cos(a), y - L * .5 * Math.sin(a) + 4, 64 + sd * L * Math.cos(a), y - L * Math.sin(a)); g.stroke(); });
      }
      g.strokeStyle = dry ? "#9b8f58" : "#6f7d40"; g.lineWidth = 5; g.beginPath(); g.moveTo(64, 512); g.lineTo(64, 4); g.stroke();
      const t = tex(c); t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
      return new T.MeshStandardMaterial({ map: t, alphaTest: .5, side: T.DoubleSide, roughness: .72 });
    };
    MAT.frond = frond(false); MAT.frondDry = frond(true);
    MAT.dates = new T.MeshStandardMaterial({ color: 0xe0962c, roughness: .45 });
    MAT.stalk = new T.MeshStandardMaterial({ color: 0xd0a24a, roughness: .7 });
  }
  // one arching, V-folded frond as a ribbon textured with its leaflets
  function frondGeo(o, a, e, L, dr, W) {
    const n = 16, pos = [], uv = [], idx = [];
    const d = new T.Vector3(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)), side = new T.Vector3(-Math.sin(a), 0, Math.cos(a));
    const at = (t, out) => out.copy(o).addScaledVector(d, L * t).add(new T.Vector3(0, -dr * L * t * t, 0));
    const P = new T.Vector3(), Q = new T.Vector3(), tg = new T.Vector3(), up = new T.Vector3();
    for (let i = 0; i <= n; i++) {
      const t = i / n; at(t, P); if (i < n) { at(t + .02, Q); tg.subVectors(Q, P); } else { at(t - .02, Q); tg.subVectors(P, Q); } tg.normalize();
      up.crossVectors(side, tg).normalize();
      const w = W * .5 * Math.pow(Math.sin(Math.PI * (.06 + .9 * t)), .7), sd = side.clone().applyAxisAngle(tg, t * .4);
      [[-1, 0], [0, .5], [1, 1]].forEach(([k, u]) => { const q = P.clone(); if (k) q.addScaledVector(sd, k * w).addScaledVector(up, w * .42); pos.push(q.x, q.y, q.z); uv.push(u, t); });
    }
    for (let i = 0; i < n; i++) { const r = i * 3, s2 = r + 3; idx.push(r, s2, r + 1, r + 1, s2, s2 + 1, r + 1, s2 + 1, r + 2, r + 2, s2 + 1, s2 + 2); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function makePalm(g, s) {
    palmMats(); const bt = batcher(), H = rnd(5.4, 6.6) * s, bend = rnd(-.35, .35) * s, bz = rnd(-.2, .2) * s;
    const tr = new T.CylinderGeometry(.19 * s, .26 * s, H, 18, 30, true); tr.translate(0, H / 2, 0);
    const p = tr.attributes.position, uv = tr.attributes.uv;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = y / H, sw = 1 + .38 * Math.exp(-y * 2.4); p.setXYZ(i, p.getX(i) * sw + bend * t * t, y, p.getZ(i) * sw + bz * t * t); uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * H / .4); }
    tr.computeVertexNormals(); bt.put(MAT.palmTrunk, tr);
    const top = new T.Vector3(bend, H, bz);
    const boot = new T.CylinderGeometry(.36 * s, .21 * s, .8 * s, 16, 3); boot.translate(top.x, H - .05 * s, top.z); bt.put(MAT.palmTrunk, boot);
    const N = 32, crown = top.clone().add(new T.Vector3(0, .3 * s, 0));
    for (let i = 0; i < N; i++) {
      const tier = i < 8 ? 0 : i < 21 ? 1 : 2;
      const e = [1.05, .45, -.1][tier] + rnd(-.15, .15), a = i * 2.39996 + rnd(-.15, .15), L = rnd(2.7, 3.4) * s * (tier === 0 ? .8 : 1), dr = [.22, .5, .75][tier];
      bt.put(tier === 2 && i % 2 ? MAT.frondDry : MAT.frond, frondGeo(crown, a, e, L, dr, rnd(.85, 1.05) * s));
    }
    // dates hanging in four bunches under the crown
    for (let c = 0; c < 4; c++) {
      const a = c * 1.5708 + rnd(0, .8), r0 = .32 * s, cx = top.x + Math.cos(a) * r0, cz = top.z + Math.sin(a) * r0;
      tube(bt, MAT.stalk, [new T.Vector3(top.x + Math.cos(a) * .15 * s, H + .15 * s, top.z + Math.sin(a) * .15 * s), new T.Vector3(cx, H - .05 * s, cz), new T.Vector3(cx + Math.cos(a) * .12 * s, H - .45 * s, cz + Math.sin(a) * .12 * s)], .025 * s, .015 * s, 6, 5);
      for (let j = 0; j < 26; j++) { const sp = new T.SphereGeometry(.038 * s, 7, 5); sp.scale(1, 1.35, 1); const rr = rnd(.02, .2) * s; const b = rnd(0, 6.283); sp.translate(cx + Math.cos(a) * .1 * s + Math.cos(b) * rr, H - rnd(.15, .7) * s, cz + Math.sin(a) * .1 * s + Math.sin(b) * rr); bt.put(MAT.dates, sp); }
    }
    bt.flush(g);
    return [.7, .7];
  }
  function makeJacaranda(g, s) {
    const bt = batcher(), mB = barkMat(), mJ = foliageTex("jac"), mL = foliageTex("leaf"), tips = [];
    const tt = new T.Vector3(rnd(-.15, .15) * s, 2.1 * s, rnd(-.15, .15) * s);
    tube(bt, mB, [new T.Vector3(0, -.05, 0), new T.Vector3(tt.x * .3, 1 * s, tt.z * .3), tt], .19 * s, .12 * s, 8, 9);
    const nb = 5;
    for (let i = 0; i < nb; i++) {
      const a = i / nb * 6.283 + rnd(0, .7), sp = rnd(1.5, 2.3) * s, h = rnd(3.3, 4.3) * s;
      const mid = new T.Vector3(tt.x + Math.cos(a) * sp * .45, h * .74, tt.z + Math.sin(a) * sp * .45), end = new T.Vector3(tt.x + Math.cos(a) * sp, h, tt.z + Math.sin(a) * sp);
      tube(bt, mB, [tt.clone().add(new T.Vector3(0, -.2 * s, 0)), mid, end], .1 * s, .035 * s, 8, 7);
      tips.push(end, mid.clone().lerp(end, .45).add(new T.Vector3(0, .3 * s, 0)));
      for (let j = 0; j < 2; j++) { const b = a + rnd(-.8, .8), e2 = mid.clone().add(new T.Vector3(Math.cos(b) * .9 * s, rnd(.8, 1.3) * s, Math.sin(b) * .9 * s)); tube(bt, mB, [mid, mid.clone().lerp(e2, .5).add(new T.Vector3(0, .15 * s, 0)), e2], .05 * s, .02 * s, 6, 6); tips.push(e2); }
    }
    const cc = { x: tt.x, y: 3.2 * s, z: tt.z };
    tips.forEach(t => { for (let i = 0; i < 22; i++) { const v = new T.Vector3(rnd(-1, 1), rnd(-.6, .8), rnd(-1, 1)).normalize().multiplyScalar(rnd(.1, .8) * s); card(bt, Math.random() < .76 ? mJ : mL, t.x + v.x, t.y + v.y * .6, t.z + v.z, rnd(.6, .95) * s, cc, .9 * s); } });
    bt.flush(g);
    // fallen blossoms on the ground under the crown
    if (!MAT.petals) { const t = tex(cv(256, (gg, S) => { gg.clearRect(0, 0, S, S); const lil = ["#9d7ed6", "#8e6cc8", "#b096e0", "#7c5bb8"]; for (let i = 0; i < 420; i++) { const a = rnd(0, 6.283), r = S * .48 * Math.pow(Math.random(), .7); gg.globalAlpha = rnd(.5, 1) * (1 - r / (S * .5)); gg.fillStyle = lil[i % 4]; gg.beginPath(); gg.ellipse(S / 2 + Math.cos(a) * r, S / 2 + Math.sin(a) * r, rnd(1.5, 3.5), rnd(1, 2.5), rnd(0, 3), 0, 6.283); gg.fill(); } })); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; MAT.petals = new T.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }); }
    const pt = new T.Mesh(new T.PlaneGeometry(5 * s, 5 * s), MAT.petals); pt.rotation.x = -Math.PI / 2; pt.position.y = .015; pt.receiveShadow = true; g.add(pt);
    return [.6, .6];
  }
  function makeCypress(g, s) {
    const bt = batcher(), m = foliageTex("cypress"), H = rnd(5.8, 6.8) * s, Rr = .55 * s;
    const prof = y => Rr * Math.pow(Math.sin(Math.PI * Math.min(1, .1 + .9 * y / H)), .75) * (1 - .3 * y / H);
    if (!MAT.cypCore) MAT.cypCore = new T.MeshStandardMaterial({ color: 0x14260f, roughness: 1 });
    const pts = []; for (let i = 0; i <= 14; i++) { const y = .35 + i / 14 * (H - .35); pts.push(new T.Vector2(Math.max(.02, prof(y) * .7), y)); }
    bt.put(MAT.cypCore, new T.LatheGeometry(pts, 14));
    tube(bt, barkMat(), [new T.Vector3(0, -.05, 0), new T.Vector3(0, .25, 0), new T.Vector3(0, .6, 0)], .09 * s, .07 * s, 2, 7);
    for (let i = 0; i < 300; i++) { const y = rnd(.45, H - .05), a = rnd(0, 6.283), r = prof(y) * rnd(.78, 1.04); card(bt, m, Math.cos(a) * r, y, Math.sin(a) * r, rnd(.36, .58) * s * (.6 + .4 * prof(y) / Rr), { x: 0, y, z: 0 }, .1); }
    bt.flush(g);
    return [.5, .5];
  }
  function makeShrub(bt, x, y, z, s) { const m = foliageTex("leaf"); for (let i = 0; i < 12; i++) { const v = new T.Vector3(rnd(-1, 1), rnd(0, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(.05, .32) * s); card(bt, m, x + v.x, y + .25 * s + v.y, z + v.z, rnd(.45, .65) * s, { x, y, z }, .2); } }

  // facade dressing taken from the promoter's renders: rusticated courses, fluted pilasters with capitals,
  // a floor entablature, deep stepped cornice, moulded window surrounds, lanterns at the doors
  function facade(M, groups, inside, rt) {
    if (!MAT.fac) {
      MAT.fac = new T.MeshStandardMaterial({ color: 0xf5f0e8, roughness: .8, normalMap: MAT.plasterN, normalScale: new T.Vector2(.15, .15) });
      MAT.joint = new T.MeshStandardMaterial({ color: 0xcfc6b8, roughness: 1 });
      MAT.bronze = new T.MeshStandardMaterial({ color: 0x2a231d, roughness: .45, metalness: .6 });
      MAT.lampGlow = new T.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffbe6b, emissiveIntensity: 1.6, roughness: .3 });
    }
    const y1L = M.levels[1] ? M.levels[1].y0 : rt, cutY = [y1L - .3, rt - .12];
    const b0 = batcher(), b1 = groups.L[1] ? batcher() : b0, bR = batcher(), pick = y => y < cutY[0] ? b0 : y < cutY[1] ? b1 : bR;
    const opens = []; M.levels.forEach(lv => lv.open.forEach(o => opens.push({ o, lv })));
    const ov = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
    const free = (u0, u1, cuts) => { let iv = [[u0, u1]]; cuts.forEach(([a, b]) => { const nx = []; iv.forEach(([p, q]) => { if (b <= p || a >= q) nx.push([p, q]); else { if (a > p) nx.push([p, a]); if (b < q) nx.push([b, q]); } }); iv = nx; }); return iv.filter(([p, q]) => q - p > .06); };
    const segs = [];
    (M.shell || []).forEach(r => {
      const [x, z, w, h] = r, along = w >= h, mx = x + w / 2, mz = z + h / 2;
      const pP = along ? inside(mx, z + h + 4) : inside(x + w + 4, mz), pM = along ? inside(mx, z - 4) : inside(x - 4, mz);
      if (pP === pM) return;
      const n = pP ? -1 : 1, f = along ? (n < 0 ? wz(z) : wz(z + h)) : (n < 0 ? wx(x) : wx(x + w));
      const u0 = along ? wx(x) : wz(z), u1 = along ? wx(x + w) : wz(z + h);
      const holes = opens.filter(({ o }) => ov(o.r, r)).map(({ o, lv }) => ({ o, a: along ? wx(o.r[0]) : wz(o.r[1]), b: along ? wx(o.r[0] + o.r[2]) : wz(o.r[1] + o.r[3]), y0: lv.y0 + (o.sill || 0), y1: lv.y0 + o.head }));
      segs.push({ along, n, f, u0, u1, holes });
    });
    // a box against a face: along [a,b], height [y0,y1], from p0 to p1 in front of the wall; split at the level cuts
    const fb = (s, a, b, y0, y1, p0, p1, m = MAT.fac) => {
      const ys = [y0, ...cutY.filter(c => c > y0 + 1e-3 && c < y1 - 1e-3), y1];
      for (let i = 0; i < ys.length - 1; i++) { const ya = ys[i], yb = ys[i + 1], c = (a + b) / 2, o = s.f + s.n * (p0 + p1) / 2, bt = pick((ya + yb) / 2); if (s.along) bt.box(m, b - a, yb - ya, p1 - p0, c, (ya + yb) / 2, o); else bt.box(m, p1 - p0, yb - ya, b - a, o, (ya + yb) / 2, c); }
    };
    segs.forEach(s => {
      const len = s.u1 - s.u0;
      // rusticated courses (proud blocks with a thin shadow joint between them)
      const rows = []; for (let y = .2; y + .25 < y1L - .3; y += .465) rows.push([y, Math.min(y + .42, y1L - .3)]);
      if (M.levels[1]) for (let y = y1L + .16; y + .25 < rt - .1; y += .465) rows.push([y, Math.min(y + .42, rt - .1)]);
      rows.forEach(([ya, yb]) => { const cuts = s.holes.filter(h => h.y0 - .12 < yb && h.y1 + .26 > ya).map(h => [h.a - .19, h.b + .19]); free(s.u0, s.u1, cuts).forEach(([a, b]) => { fb(s, a, b, ya, yb, 0, .03); fb(s, a, b, ya - .045, ya, 0, .008, MAT.joint); }); });
      fb(s, s.u0 - .06, s.u1 + .06, 0, .16, 0, .06); // plinth
      if (M.levels[1]) { fb(s, s.u0 - .1, s.u1 + .1, y1L - .3, y1L + .04, 0, .09); fb(s, s.u0 - .15, s.u1 + .15, y1L + .04, y1L + .11, 0, .14); }
      fb(s, s.u0 - .08, s.u1 + .08, rt - .1, rt + .16, 0, .07); // frieze
      fb(s, s.u0 - .17, s.u1 + .17, rt + .84, rt + .92, 0, .16); // stepped crowning cornice
      fb(s, s.u0 - .25, s.u1 + .25, rt + .92, rt + 1.0, 0, .24);
      fb(s, s.u0 - .32, s.u1 + .32, rt + 1.0, rt + 1.08, 0, .31);
      // fluted pilasters near the ends of each long face, with base and capital
      if (len > 2) [s.u0 + .34, s.u1 - .34].forEach(u => {
        if (s.holes.some(h => u > h.a - .5 && u < h.b + .5)) return;
        const top = rt - .12;
        fb(s, u - .29, u + .29, 0, .42, 0, .16); fb(s, u - .25, u + .25, .42, .5, 0, .13);
        fb(s, u - .21, u + .21, .5, top - .3, 0, .1);
        for (let i = -2; i <= 2; i++) fb(s, u + i * .075 - .018, u + i * .075 + .018, .58, top - .38, .1, .124);
        fb(s, u - .25, u + .25, top - .3, top - .16, 0, .15); fb(s, u - .31, u + .31, top - .16, top - .1, 0, .18);
        [-1, 1].forEach(sd => { const g = new T.CylinderGeometry(.066, .066, .07, 18); g.rotateX(Math.PI / 2); if (!s.along) g.rotateY(Math.PI / 2); const o = s.f + s.n * .165, c = u + sd * .23; g.translate(s.along ? c : o, top - .24, s.along ? o : c); pick(top - .24).put(MAT.fac, g); });
      });
      // window and door surrounds, lanterns either side of the doors
      s.holes.forEach(h => {
        const t = h.o.t, j = .15, low = t === "window" && h.o.sill > 0 ? h.y0 - .02 : h.y0;
        fb(s, h.a - j, h.a, low, h.y1, 0, .075); fb(s, h.b, h.b + j, low, h.y1, 0, .075);
        fb(s, h.a - j - .06, h.b + j + .06, h.y1, h.y1 + .15, 0, .1); fb(s, h.a - j - .13, h.b + j + .13, h.y1 + .15, h.y1 + .21, 0, .16);
        if (t === "window" && h.o.sill > 0) fb(s, h.a - j - .06, h.b + j + .06, h.y0 - .09, h.y0 - .02, 0, .13);
        if (t === "door") [h.a - .45, h.b + .45].forEach(u => {
          fb(s, u - .05, u + .05, 1.82, 2.08, 0, .06, MAT.bronze); fb(s, u - .02, u + .02, 2.04, 2.08, .06, .2, MAT.bronze);
          fb(s, u - .075, u + .075, 1.72, 1.98, .14, .29, MAT.lampGlow); fb(s, u - .1, u + .1, 1.98, 2.03, .12, .31, MAT.bronze); fb(s, u - .085, u + .085, 1.69, 1.72, .13, .3, MAT.bronze);
        });
      });
    });
    b0.flush(groups.L[0]); if (b1 !== b0) b1.flush(groups.L[1]); bR.flush(groups.roof);
    // the second floor: apartment A2-1 (S+3, 155 m2) stands on the duplex, set back behind its pergola terraces along the
    // north and west edges, as on the promoter's plan (level 2); kept as an exterior volume (not visited)
    const foot = M.foot || []; if (!foot.length) return;
    const bx0 = Math.min(...foot.map(r => r[0])), bz0 = Math.min(...foot.map(r => r[1]));
    const TW = Math.round(1.6 / C), TN = Math.round(1.55 / C), ins = .03 / C;
    const vol = foot.map(([x, z, w, h]) => { const x0 = Math.max(x, bx0 + TW) + ins, z0 = Math.max(z, bz0 + TN) + ins, x1 = x + w - ins, z1 = z + h - ins; return x1 - x0 > 8 && z1 - z0 > 8 ? [x0, z0, x1 - x0, z1 - z0] : null; }).filter(Boolean);
    const inVol = (cx, cz) => vol.some(([x, z, w, h]) => cx > x && cx < x + w && cz > z && cz < z + h);
    const y0 = rt + .285, H2 = 3.0, y1 = y0 + H2, bt = batcher(), mW = MAT.fac;
    if (!MAT.glass2) MAT.glass2 = new T.MeshStandardMaterial({ color: 0x3d4850, roughness: .12, metalness: .55, envMapIntensity: 1 });
    vol.forEach(([x, z, w, h]) => { bt.box(mW, w * C, H2, h * C, wx(x + w / 2), y0 + H2 / 2, wz(z + h / 2)); bt.box(MAT.fac, w * C, .22, h * C, wx(x + w / 2), y1 + .11, wz(z + h / 2)); });
    // outer faces of the volume: windows (french windows on the terrace sides), rustication, parapet and cornice
    const faces = [];
    vol.forEach(([x, z, w, h]) => {
      const e = 3; // cells: test just outside each face
      [[x, z, x + w, z, 0, -1], [x, z + h, x + w, z + h, 0, 1], [x, z, x, z + h, -1, 0], [x + w, z, x + w, z + h, 1, 0]].forEach(([ax, az, bx, bz, nx, nz]) => {
        const mx = (ax + bx) / 2 + nx * e, mz = (az + bz) / 2 + nz * e; if (inVol(mx, mz)) return;
        const along = nz !== 0; faces.push({ along, n: along ? nz : nx, f: along ? wz(az) : wx(ax), u0: along ? wx(ax) : wz(az), u1: along ? wx(bx) : wz(bz), terr: (nz < 0 && Math.abs(az - (bz0 + TN + ins)) < 2) || (nx < 0 && Math.abs(ax - (bx0 + TW + ins)) < 2) });
      });
    });
    const fb2 = (s, a, b, ya, yb, p0, p1, m = mW) => { const c = (a + b) / 2, o = s.f + s.n * (p0 + p1) / 2; if (s.along) bt.box(m, b - a, yb - ya, p1 - p0, c, (ya + yb) / 2, o); else bt.box(m, p1 - p0, yb - ya, b - a, o, (ya + yb) / 2, c); };
    faces.forEach(s => {
      const L = s.u1 - s.u0, n = Math.max(1, Math.floor(L / 3.3)), holes = [];
      for (let k = 0; k < n; k++) { const c = s.u0 + (k + .5) * L / n, ww = s.terr ? 1.9 : 1.3; if (c - ww / 2 > s.u0 + .45 && c + ww / 2 < s.u1 - .45) holes.push([c - ww / 2, c + ww / 2, s.terr ? y0 + .05 : y0 + .9, y0 + 2.35]); }
      for (let y = y0 + .14; y + .3 < y1 - .1; y += .465) { const yb = Math.min(y + .42, y1 - .1); let iv = [[s.u0, s.u1]]; holes.filter(h => h[2] - .12 < yb && h[3] + .26 > y).forEach(([a, b]) => { const nx = []; iv.forEach(([p, q]) => { if (b + .19 <= p || a - .19 >= q) nx.push([p, q]); else { if (a - .19 > p) nx.push([p, a - .19]); if (b + .19 < q) nx.push([b + .19, q]); } }); iv = nx; }); iv.filter(([p, q]) => q - p > .06).forEach(([p, q]) => fb2(s, p, q, y, yb, 0, .03)); }
      holes.forEach(([a, b, ya, yb]) => {
        fb2(s, a, b, ya, yb, -.06, .005, MAT.glass2); fb2(s, a, b, yb - .62, yb - .58, .005, .03, MAT.alu); fb2(s, (a + b) / 2 - .02, (a + b) / 2 + .02, ya, yb, .005, .03, MAT.alu);
        fb2(s, a - .15, a, ya, yb, 0, .075); fb2(s, b, b + .15, ya, yb, 0, .075); fb2(s, a - .21, b + .21, yb, yb + .15, 0, .1); fb2(s, a - .28, b + .28, yb + .15, yb + .21, 0, .16);
        if (ya > y0 + .5) fb2(s, a - .2, b + .2, ya - .09, ya - .02, 0, .13);
      });
      fb2(s, s.u0 - .1, s.u1 + .1, y1 - .1, y1 + .15, 0, .07);
      fb2(s, s.u0, s.u1, y1 + .22, y1 + .85, -.15, 0); // parapet
      fb2(s, s.u0 - .16, s.u1 + .16, y1 + .85, y1 + .93, 0, .16); fb2(s, s.u0 - .24, s.u1 + .24, y1 + .93, y1 + 1.01, 0, .24); fb2(s, s.u0 - .3, s.u1 + .3, y1 + 1.01, y1 + 1.08, 0, .3);
    });
    // the terraces: tiled floor, a pergola over each strip, planters and two chairs
    const tz0 = wz(bz0), tz1 = wz(bz0 + TN), tx0 = wx(bx0), tx1 = wx(bx0 + TW), fx1 = Math.max(...foot.map(r => wx(r[0] + r[2]))), fz1 = Math.max(...foot.map(r => wz(r[1] + r[3])));
    groups.roof.add(planeRects([[bx0 + 1, bz0 + 1, Math.round((fx1 - tx0) / C) - 2, TN - 1], [bx0 + 1, bz0 + TN, TW - 1, Math.round((fz1 - tz1) / C) - 1]], y0 + .006, MAT.deck, 2));
    const PH = 2.55, post = (px, pz) => { bt.box(mW, .16, PH, .16, px, y0 + PH / 2, pz); bt.box(mW, .24, .08, .24, px, y0 + PH - .04, pz); };
    for (let x = tx0 + .25; x < fx1 - .2; x += 3) post(x, tz0 + .25);
    for (let z = tz1 + 2.6; z < fz1 - .2; z += 3) post(tx0 + .25, z);
    bt.box(mW, fx1 - tx0 - .2, .22, .14, (tx0 + fx1) / 2, y0 + PH + .11, tz0 + .25); bt.box(mW, .14, .22, fz1 - tz0 - .2, tx0 + .25, y0 + PH + .11, (tz0 + fz1) / 2);
    for (let x = tx0 + .2; x < fx1 - .1; x += .3) bt.box(mW, .045, .18, tz1 - tz0 + .1, x, y0 + PH + .3, (tz0 + tz1) / 2);
    for (let z = tz1 + .1; z < fz1 - .1; z += .3) bt.box(mW, tx1 - tx0 + .1, .18, .045, (tx0 + tx1) / 2, y0 + PH + .3, z);
    for (const [px, pz] of [[tx0 + .45, tz0 + .45], [fx1 - .5, tz0 + .45], [tx0 + .45, fz1 - .5]]) { bt.box(mW, .55, .5, .55, px, y0 + .25, pz); makeShrub(bt, px, y0 + .5, pz, 1.1); }
    bt.flush(groups.roof);
    [[tx0 + .8, tz1 + 1.5], [tx0 + .8, tz1 + 2.5]].forEach(([lx, lz]) => { const k = new T.Group(); k.position.set(lx, y0, lz); k.rotation.y = Math.PI / 2; groups.roof.add(k); F.lounge(k); });
  }

  /* ---------- interior finishing and sunset lighting fixtures ---------- */
  function interiorDetails(M, groups) {
    if (!MAT.skirt) {
      MAT.skirt = new T.MeshStandardMaterial({ color: 0xf6f1e8, roughness: .38 });
      MAT.bezel = new T.MeshStandardMaterial({ color: 0xece6db, roughness: .4, metalness: .2 });
      MAT.glowWarm = new T.MeshStandardMaterial({ color: 0xfff3df, emissive: 0xffc27a, emissiveIntensity: 2.2, roughness: .3 });
      MAT.glowSoft = new T.MeshStandardMaterial({ color: 0xffe9cc, emissive: 0xffb062, emissiveIntensity: 1.1, roughness: .5, transparent: true, opacity: .95 });
    }
    M.levels.forEach((lv, i) => {
      const bt = batcher(), g = groups.L[i], e1 = .012 / C, e2 = .028 / C;
      lv.walls.forEach(([x, z, w, h]) => {
        // skirting at the floor, a small crown moulding under the ceiling
        bt.box(MAT.skirt, (w + 2 * e1) * C, .11, (h + 2 * e1) * C, wx(x + w / 2), lv.y0 + .055, wz(z + h / 2));
        bt.box(MAT.skirt, (w + 2 * e2) * C, .07, (h + 2 * e2) * C, wx(x + w / 2), lv.y0 + lv.hgt - .035, wz(z + h / 2));
        bt.box(MAT.skirt, (w + 2 * e1) * C, .025, (h + 2 * e1) * C, wx(x + w / 2), lv.y0 + lv.hgt - .085, wz(z + h / 2));
      });
      // recessed downlights round each ceiling light, a warm glowing lens in a bezel
      (M.lights || []).filter(l => l[2] === i).forEach(([x, z]) => {
        [[0, 0], [.9, 0], [-.9, 0], [0, .9], [0, -.9]].forEach(([dx, dz], k) => {
          const px = wx(x) + dx, pz = wz(z) + dz, y = lv.y0 + lv.hgt - .004;
          const r = new T.CylinderGeometry(.075, .075, .012, 24); r.translate(px, y, pz); bt.put(MAT.bezel, r);
          const l = new T.CylinderGeometry(.05, .05, .014, 20); l.translate(px, y - .002, pz); bt.put(k ? MAT.glowSoft : MAT.glowWarm, l);
        });
      });
      bt.flush(g, false);
    });
    // garden at dusk: bollards along the paved paths, lights in the pool walls
    const bt = batcher(), G = groups.ground, gr = M.ground;
    (gr.pave || []).forEach(([x, z, w, h]) => {
      const along = w >= h, L = (along ? w : h) * C, n = Math.max(1, Math.floor(L / 3.2));
      for (let k = 0; k < n; k++) {
        const t = (k + .5) / n, px = along ? wx(x) + t * w * C : wx(x) + .25, pz = along ? wz(z) + .25 : wz(z) + t * h * C;
        const post = new T.CylinderGeometry(.055, .065, .55, 14); post.translate(px, .275, pz); bt.put(MAT.bronze || MAT.alu, post);
        const lens = new T.CylinderGeometry(.05, .05, .07, 14); lens.translate(px, .48, pz); bt.put(MAT.glowWarm, lens);
        const cap = new T.CylinderGeometry(.075, .06, .03, 14); cap.translate(px, .56, pz); bt.put(MAT.bronze || MAT.alu, cap);
      }
    });
    if (gr.pool) {
      const [qx, qz, qw, qh] = gr.pool, glowPool = new T.MeshStandardMaterial({ color: 0xe8fbff, emissive: 0x8fe6ff, emissiveIntensity: 2, roughness: .2 });
      [.25, .5, .75].forEach(t => [wx(qx) + .03, wx(qx + qw) - .03].forEach(px => { const d = new T.CylinderGeometry(.09, .09, .02, 20); d.rotateZ(Math.PI / 2); d.translate(px, -.55, wz(qz) + t * qh * C); bt.put(glowPool, d); }));
      MAT.pooltile.emissive = new T.Color(0x1f8fb0); MAT.pooltile.emissiveIntensity = .18;
    }
    bt.flush(G, false);
  }

  const F = {};
  F.rug = (g, o) => { const c = o.c || "#d8ccb9"; R(g, o.w, .014, o.d, .006, fab(c, 1), 0, .007, 0, false); return [0, 0]; };
  F.sofa = (g, o) => {
    if (o.glb && GLB[o.glb]) { const s = model(g, o.glb, { w: o.w, face: o.face || 0 }); blob(g, s[0], s[1]); return s; }
    const W = o.w || 2.4, D = .95, m = leather(o.c || "#a5683b"), m2 = leather(shade(o.c || "#a5683b", 10));
    B(g, W - .1, .08, D - .1, MAT.black, 0, .04, 0);
    R(g, W, .3, D, .05, m, 0, .25, 0); R(g, W, .5, .26, .08, m, 0, .63, -D / 2 + .13);
    const arms = o.arm === "end" ? [1] : [-1, 1]; arms.forEach(s => R(g, .22, .62, D, .08, m, s * (W / 2 - .11), .32, 0));
    const inner = W - .22 * arms.length, n = Math.max(1, Math.round(inner / .85)), cw = inner / n, x0 = (o.arm === "end" ? -W / 2 : -W / 2 + .22) + cw / 2;
    for (let i = 0; i < n; i++) { R(g, cw - .02, .16, D - .3, .07, m2, x0 + i * cw, .47, .1); R(g, cw - .04, .44, .2, .09, m2, x0 + i * cw, .72, -D / 2 + .32); }
    R(g, .42, .4, .14, .1, fab("#efe6d6"), x0, .72, -D / 2 + .48).rotation.z = .2; R(g, .42, .4, .14, .1, fab("#6f7d63"), x0 + (n - 1) * cw, .72, -D / 2 + .48).rotation.z = -.2;
    blob(g, W, D); return [W, D];
  };
  F.armchair = (g, o) => { if (GLB.chair) { const s = model(g, "chair", { w: .85 }); blob(g, s[0], s[1]); return s; } const m = leather(o.c || "#6b4a35"); R(g, .92, .3, .9, .06, m, 0, .27, 0); R(g, .92, .5, .2, .08, m, 0, .65, -.35); R(g, .18, .55, .9, .07, m, -.37, .4, 0); R(g, .18, .55, .9, .07, m, .37, .4, 0); blob(g, .9, .9); return [.92, .9]; };
  F.ctround = (g, o) => { const r = o.r || .45; Cy(g, r, r, .06, MAT.travertine, 0, .4, 0, 48); Cy(g, r * .55, r * .62, .37, MAT.travertine, 0, .185, 0, 40); blob(g, r * 2, r * 2); if (o.deco) model(g, "flowers", { h: .38, }); return [r * 2, r * 2]; };
  F.ctrect = (g, o) => { const w = o.w || 1.2, d = o.d || .7, m = o.out ? MAT.oak : MAT.walnut; R(g, w, .05, d, .015, m, 0, .42, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => B(g, .04, .4, .04, MAT.black, a * (w / 2 - .06), .2, b * (d / 2 - .06))); if (!o.out) { R(g, .32, .05, .24, .01, MAT.lacq, -.25, .47, 0); const v = new T.Group(); v.position.set(.25, .445, 0); g.add(v); model(v, "flowers", { h: .32 }); } blob(g, w, d); return [w, d]; };
  F.tvunit = (g, o) => { const W = o.w || 1.8; R(g, W, .42, .42, .02, MAT.walnut, 0, .3, -.05); B(g, W - .04, .02, .4, MAT.black, 0, .09, -.05); R(g, 1.45, .83, .04, .01, MAT.screen, 0, 1.3, -.2); const p = new T.Group(); p.position.set(-W / 2 + .22, .51, -.05); g.add(p); model(p, "plant", { h: .5 }); return [W, .45]; };
  F.plant = (g, o) => { if (GLB.plant) { model(g, "plant", { h: o.h || 1.1 }); blob(g, .6, .6); return [.5, .5]; } const h = o.h || 1.2; Cy(g, .2, .16, .42, MAT.pot, 0, .21, 0); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; Sp(g, .22, MAT.leaf, Math.cos(a) * .16, .42 + h * .55 + Math.random() * h * .35, Math.sin(a) * .16, 1, .8, 1); } return [.45, .45]; };
  F.lamp = (g) => { if (GLB.floorlamp) { model(g, "floorlamp", { h: 1.7 }); return [.5, .5]; } Cy(g, .15, .17, .03, MAT.black, 0, .015, 0); Cy(g, .012, .012, 1.5, MAT.brass, 0, .78, 0, 8); Cy(g, .17, .24, .3, MAT.canvas, 0, 1.55, 0); return [.4, .4]; };
  F.pendant = (g, o, lv) => { const top = lv.hgt; Cy(g, .004, .004, .9, MAT.black, 0, top - .45, 0, 6); const s = add(g, new T.SphereGeometry(.17, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), MAT.brass, 0, top - 1.05, 0, false); s.material = MAT.brass; Sp(g, .07, MAT.glow, 0, top - 1.07, 0); return [0, 0]; };
  F.bed = (g, o) => {
    const W = o.w || 1.8, L = o.l || 2.1, c = o.c || "#8f9a8a";
    R(g, W + .12, .3, L + .04, .04, MAT.greige, 0, .17, 0);
    R(g, W, .26, L - .06, .09, MAT.linen, 0, .44, .01);
    const duv = R(g, W + .08, .1, L * .7, .05, fab("#f4f1eb", 1), 0, .6, L * .15); duv.scale.y = 1;
    R(g, W + .14, .09, .55, .045, fab(c, 1), 0, .64, L / 2 - .36);
    R(g, W + .4, 1.2, .14, .06, MAT.greige, 0, .62, -L / 2 - .05);
    for (const s of [-1, 1]) { R(g, W / 2 - .08, .18, .5, .09, MAT.linen, s * W / 4, .66, -L / 2 + .32).rotation.x = -.35; R(g, W / 2 - .24, .2, .16, .08, fab(c, 1), s * W / 4.3, .7, -L / 2 + .55).rotation.x = -.3; }
    for (const s of [-1, 1]) { const x = s * (W / 2 + .4); R(g, .52, .48, .42, .02, MAT.walnut, x, .24, -L / 2 + .26); B(g, .46, .01, .01, MAT.black, x, .3, -L / 2 + .47, false); Cy(g, .07, .09, .26, MAT.lacq, x, .61, -L / 2 + .26); Cy(g, .11, .16, .22, MAT.canvas, x, .84, -L / 2 + .26); Sp(g, .045, MAT.glow, x, .8, -L / 2 + .26); }
    blob(g, W + 1.2, L + .3); return [W + 1.3, L + .2];
  };
  F.wardrobe = (g, o) => { const W = o.w || 2, Hh = o.h || 2.45, D = .6; R(g, W, Hh, D, .015, MAT.lacq, 0, Hh / 2, 0); const n = Math.max(2, Math.round(W / .55)); for (let i = 1; i < n; i++) B(g, .006, Hh - .08, .006, MAT.greige, -W / 2 + i * W / n, Hh / 2, D / 2 + .002, false); for (let i = 0; i < n; i++) B(g, .018, .55, .02, MAT.brass, -W / 2 + (i + .5) * W / n + (i % 2 ? -1 : 1) * (W / n / 2 - .06), 1.1, D / 2 + .016, false); return [W, D]; };
  F.kitchen = (g, o) => {
    const L = o.l || 3, D = .62; let x0 = -L / 2, run = L;
    if (o.fridge === "start") { R(g, .72, 2.15, .66, .02, MAT.steel, -L / 2 + .36, 1.075, -.02); B(g, .02, 1.3, .03, MAT.black, -L / 2 + .66, 1.2, .32, false); x0 += .72; run -= .72; }
    B(g, run, .1, D - .08, MAT.black, x0 + run / 2, .05, -.04);
    R(g, run, .78, D, .01, MAT.walnut, x0 + run / 2, .49, 0);
    const n = Math.max(1, Math.round(run / .6)); for (let i = 1; i < n; i++) B(g, .006, .74, .006, MAT.black, x0 + i * run / n, .49, D / 2 + .002, false);
    B(g, run - .04, .012, .012, MAT.brass, x0 + run / 2, .84, D / 2 + .01, false);
    R(g, run + .02, .04, D + .03, .008, MAT.marble, x0 + run / 2, .9, .01);
    if (o.sink !== undefined) { const sx = o.sink * L; B(g, .62, .02, .44, MAT.steel, sx, .915, .02, false); Cy(g, .015, .015, .32, MAT.steel, sx, 1.08, -.2, 12); R(g, .03, .03, .22, .01, MAT.steel, sx, 1.23, -.11); }
    if (o.hob !== undefined) { const hx = o.hob * L; R(g, .6, .012, .5, .004, MAT.screen, hx, .925, .0, false); if (o.upper) R(g, .7, .3, .46, .01, MAT.steel, hx, 1.78, -.08); }
    if (o.upper) { B(g, run, .5, .02, MAT.marble, x0 + run / 2, 1.18, -D / 2 + .01, false); R(g, run, .65, .35, .01, MAT.lacq, x0 + run / 2, 2.02, -D / 2 + .175); for (let i = 1; i < n; i++) B(g, .006, .6, .006, MAT.greige, x0 + i * run / n, 2.02, -D / 2 + .352, false); B(g, run - .04, .02, .3, MAT.glow, x0 + run / 2, 1.685, -D / 2 + .17, false); }
    if (!o.upper && !o.small) { const v = new T.Group(); v.position.set(L / 4, .92, 0); g.add(v); model(v, "flowers", { h: .3 }); }
    return [L, D + .1];
  };
  F.island = (g, o) => { const L = o.l || 2.2; R(g, L, .86, .9, .01, MAT.walnut, 0, .43, -.05); R(g, L + .1, .05, 1.15, .01, MAT.marble, 0, .905, .05); R(g, .05, .88, 1.15, .005, MAT.marble, -L / 2 - .03, .44, .05); R(g, .05, .88, 1.15, .005, MAT.marble, L / 2 + .03, .44, .05); const v = new T.Group(); v.position.set(-L / 4, .93, -.1); g.add(v); model(v, "flowers", { h: .34 }); blob(g, L, 1.2); return [L, 1.15]; };
  F.stool = (g) => { Cy(g, .19, .19, .08, leather("#a86a33"), 0, .72, 0); R(g, .36, .24, .05, .02, leather("#a86a33"), 0, .88, -.16); Cy(g, .016, .016, .68, MAT.brass, 0, .36, 0, 10); add(g, new T.TorusGeometry(.15, .008, 8, 32), MAT.brass, 0, .28, 0).rotation.x = Math.PI / 2; Cy(g, .2, .22, .02, MAT.brass, 0, .01, 0); return [.45, .45]; };
  const chair = (g, x, z, rot, c) => { const k = new T.Group(); k.position.set(x, 0, z); k.rotation.y = rot; g.add(k); R(k, .47, .09, .47, .035, fab(c || "#d8cebf"), 0, .48, 0); R(k, .47, .52, .07, .03, fab(c || "#d8cebf"), 0, .78, -.21).rotation.x = -.1; [[-.2, -.19], [.2, -.19], [-.2, .2], [.2, .2]].forEach(([a, b]) => Cy(k, .016, .012, .45, MAT.walnut, a, .22, b, 8)); };
  F.dining = (g, o) => { const L = o.l || 2, D = o.d || 1, n = o.n || 3; const top = add(g, new T.CylinderGeometry(.5, .5, .05, 64), MAT.walnut, 0, .76, 0); top.scale.set(L, 1, D); B(g, .1, .72, .5, MAT.walnut, -L / 4, .37, 0); B(g, .1, .72, .5, MAT.walnut, L / 4, .37, 0); for (let i = 0; i < n; i++) { const x = -L / 2 + (i + .5) * L / n; chair(g, x, D / 2 + .25, Math.PI); chair(g, x, -D / 2 - .25, 0); } chair(g, L / 2 + .35, 0, -Math.PI / 2); chair(g, -L / 2 - .35, 0, Math.PI / 2); const v = new T.Group(); v.position.set(0, .785, 0); g.add(v); model(v, "flowers", { h: .4 }); blob(g, L + .8, D + .8); return [L + 1, D + 1]; };
  F.roundtable = (g, o) => { const r = o.r || .55, n = o.n || 4; Cy(g, r, r, .04, MAT.marble, 0, .75, 0, 64); Cy(g, .05, .05, .72, MAT.brass, 0, .37, 0, 16); Cy(g, .26, .28, .03, MAT.brass, 0, .02, 0); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + Math.PI / 4; chair(g, Math.sin(a) * (r + .3), Math.cos(a) * (r + .3), a + Math.PI, "#c9b79f"); } blob(g, r * 2 + .8, r * 2 + .8); return [r * 2 + .8, r * 2 + .8]; };
  F.toilet = (g) => { const b = add(g, new T.CylinderGeometry(.19, .15, .38, 32), MAT.porcelain, 0, .2, .06); b.scale.set(1, 1, 1.35); R(g, .4, .035, .52, .015, MAT.porcelain, 0, .41, .05); R(g, .42, .4, .16, .03, MAT.porcelain, 0, .58, -.25); return [.45, .7]; };
  F.vanity = (g, o) => { const W = o.w || .8; R(g, W, .45, .48, .01, MAT.walnut, 0, .62, -.02); R(g, W + .02, .04, .5, .005, MAT.marble, 0, .865, -.02); const s = add(g, new T.SphereGeometry(.2, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), MAT.porcelain, 0, .93, 0); s.rotation.x = Math.PI; s.scale.set(1, .4, .8); Cy(g, .012, .012, .24, MAT.brass, 0, 1.0, -.2, 10); const mr = add(g, new T.CylinderGeometry(Math.min(W, .8) / 2, Math.min(W, .8) / 2, .02, 48), MAT.mirror, 0, 1.6, -.25); mr.rotation.x = Math.PI / 2; add(g, new T.TorusGeometry(Math.min(W, .8) / 2, .012, 8, 48), MAT.brass, 0, 1.6, -.24); return [W, .5]; };
  F.shower = (g, o) => { const w = o.w || 1.2, d = o.d || .8; R(g, w, .05, d, .01, MAT.lacq, 0, .025, 0); B(g, w, 2.0, .012, MAT.glass, 0, 1.05, d / 2, false); B(g, .02, 2.0, .02, MAT.black, -w / 2, 1.05, d / 2); B(g, .02, 2.0, .02, MAT.black, w / 2, 1.05, d / 2); Cy(g, .13, .13, .015, MAT.black, 0, 2.05, -d / 2 + .25); B(g, .02, .02, .25, MAT.black, 0, 2.08, -d / 2 + .12); return [w, d]; };
  F.railing = (g, o, lv, ctx) => { const x1 = wx(o.x), z1 = wz(o.y), x2 = wx(o.x2), z2 = wz(o.y2), L = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(x2 - x1, z2 - z1); const k = new T.Group(); k.position.set((x1 + x2) / 2 - ctx.x, 0, (z1 + z2) / 2 - ctx.z); k.rotation.y = a; g.add(k); B(k, .015, 1.0, L, MAT.glass, 0, .55, 0, false); R(k, .05, .045, L, .02, MAT.steel, 0, 1.06, 0); return [0, 0]; };
  F.lounge = (g) => { const m = fab("#f4f1ea"); R(g, .8, .32, .8, .08, m, 0, .24, 0); R(g, .8, .42, .16, .07, m, 0, .5, -.32); R(g, .14, .34, .8, .06, m, -.33, .4, 0); R(g, .14, .34, .8, .06, m, .33, .4, 0); R(g, .38, .34, .12, .08, fab("#c9a77a"), 0, .58, -.18); blob(g, .8, .8); return [.8, .8]; };
  F.sunbed = (g) => { R(g, .7, .08, 1.95, .02, MAT.oak, 0, .3, 0); R(g, .66, .09, 1.3, .04, fab("#f4f1ea"), 0, .39, .3); const b = R(g, .66, .09, .7, .04, fab("#f4f1ea"), 0, .6, -.62); b.rotation.x = -.6; [[-.3, -.85], [.3, -.85], [-.3, .85], [.3, .85]].forEach(([x, z]) => B(g, .05, .26, .05, MAT.oak, x, .13, z)); blob(g, .7, 2); return [.7, 2]; };
  F.parasol = (g) => { Cy(g, .3, .32, .06, MAT.black, 0, .03, 0); Cy(g, .025, .025, 2.5, MAT.oak, 0, 1.25, 0, 10); const c = add(g, new T.ConeGeometry(1.5, .55, 16, 1, true), MAT.canvas, 0, 2.45, 0); for (let i = 0; i < 8; i++) { const r = add(g, new T.BoxGeometry(.015, .015, 1.55), MAT.oak, 0, 2.43, 0); r.rotation.set(-.33, i * Math.PI / 4, 0, "YXZ"); r.translateZ(.75); } return [.6, .6]; };
  F.palm = (g, o) => makePalm(g, o.s || 1);
  F.jacaranda = (g, o) => makeJacaranda(g, o.s || 1);
  F.cypress = (g, o) => makeCypress(g, o.s || 1);

  /* ---------- building ---------- */
  function planeRects(rs, y, m, uvScale, down) {
    const pos = [], uv = [], idx = []; let n = 0;
    rs.forEach(([x, z, w, h]) => { const x0 = wx(x), x1 = wx(x + w), z0 = wz(z), z1 = wz(z + h); pos.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1); uv.push(x0 / uvScale, -z0 / uvScale, x1 / uvScale, -z0 / uvScale, x1 / uvScale, -z1 / uvScale, x0 / uvScale, -z1 / uvScale); if (down) idx.push(n, n + 1, n + 2, n, n + 2, n + 3); else idx.push(n, n + 2, n + 1, n, n + 3, n + 2); n += 4; });
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const mesh = new T.Mesh(g, m); mesh.receiveShadow = true; return mesh;
  }
  // textured boxes (hedges, decks) get one texture tile per metre instead of one stretched tile per face
  function metricUV(geo, W, H, D) { const uv = geo.attributes.uv, dims = [[D, H], [D, H], [W, D], [W, D], [W, H], [W, H]]; for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]); } uv.needsUpdate = true; return geo; }
  function wallBox(g, r, y0, y1, m) { const [x, z, w, h] = r; if (y1 - y0 < .01) return; const geo = new T.BoxGeometry(w * C, y1 - y0, h * C); if (m === MAT.hedge || m === MAT.deck) metricUV(geo, w * C, y1 - y0, h * C); const o = new T.Mesh(geo, m === MAT.hedge ? [m, m, m, m, m, m] : [m, m, MAT.cap, m, m, m]); o.position.set(wx(x + w / 2), (y0 + y1) / 2, wz(z + h / 2)); o.castShadow = o.receiveShadow = true; g.add(o); return o; }
  function curtain(g, len, hgt) { const segs = Math.max(8, Math.round(len * 14)), geo = new T.PlaneGeometry(len, hgt, segs, 1), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 22) * .035); geo.computeVertexNormals(); const m = new T.Mesh(geo, MAT.sheer); m.castShadow = false; g.add(m); return m; }

  function opening(g, o, lv, inside) {
    const [x, z, w, h] = o.r, y0 = lv.y0, along = w >= h;
    if (o.sill > 0) wallBox(g, o.r, y0, y0 + o.sill, MAT.wall);
    wallBox(g, o.r, y0 + o.head, y0 + lv.hgt, MAT.wall);
    const cx = wx(x + w / 2), cz = wz(z + h / 2), len = (along ? w : h) * C, hh = o.head - o.sill, cy = y0 + o.sill + hh / 2;
    const k = new T.Group(); k.position.set(cx, cy, cz); if (!along) k.rotation.y = Math.PI / 2; g.add(k);
    // which side is the room: +1 means local +z
    const s = inside ? (inside(x + w / 2 + (along ? 0 : 8), z + h / 2 + (along ? 8 : 0)) ? 1 : -1) : 1;
    const side = along ? s : -s;
    if (o.t === "door") {
      const leaf = new T.Group(); leaf.position.set(-len / 2 + .03, 0, side * .05); leaf.rotation.y = -1.1 * side; k.add(leaf);
      R(leaf, len - .06, hh - .04, .05, .01, MAT.walnut, (len - .06) / 2, 0, 0); R(leaf, .03, .32, .05, .01, MAT.brass, len - .16, 0, .05 * side);
    } else {
      B(k, len, hh, .02, MAT.glass, 0, 0, 0, false);
      const f = .05; B(k, len, f, .08, MAT.alu, 0, hh / 2 - f / 2, 0); B(k, len, f, .08, MAT.alu, 0, -hh / 2 + f / 2, 0); B(k, f, hh, .08, MAT.alu, -len / 2 + f / 2, 0, 0); B(k, f, hh, .08, MAT.alu, len / 2 - f / 2, 0, 0);
      const parts = Math.max(1, Math.round(len / .8)); for (let i = 1; i < parts; i++) B(k, .04, hh, .07, MAT.alu, -len / 2 + i * len / parts, 0, 0); if (hh > 1.1) B(k, len, .04, .07, MAT.alu, 0, hh / 2 - .42, 0);
      if (o.t === "window" && o.sill > 0) R(k, len + .06, .03, .25, .01, MAT.marble, 0, -hh / 2 - .015, .08 * side);
      // sheer curtains, drawn to both sides
      const ch = lv.hgt - o.sill - .08, cg = new T.Group(); cg.position.set(0, (lv.hgt - .08) - (cy - y0) - ch / 2, side * .22); k.add(cg);
      const cw = Math.min(.9, len * .35); [-1, 1].forEach(sd => { const c = curtain(cg, cw, ch); c.position.x = sd * (len / 2 - cw / 2 + .12); });
      R(k, len + .4, .03, .03, .012, MAT.brass, 0, (lv.hgt - .06) - (cy - y0), side * .22);
    }
  }

  function placeFurn(g, list, lv, blocks) {
    list.forEach(o => {
      const k = new T.Group(); k.position.set(wx(o.x), lv.y0, wz(o.y)); k.rotation.y = (o.rot || 0) * Math.PI / 180; g.add(k);
      const fn = F[o.t]; if (!fn) return; const sz = fn(k, o, lv, { x: wx(o.x), z: wz(o.y) }) || [0, 0];
      const solid = !["rug", "pendant", "railing"].includes(o.t);
      if (o.t === "railing") blocks.push({ lv, line: [o.x, o.y, o.x2, o.y2] });
      else if (solid && sz[0] > 0) { const sw = Math.abs(Math.sin(k.rotation.y)) > .5; const w = (sw ? sz[1] : sz[0]) / C, d = (sw ? sz[0] : sz[1]) / C; blocks.push({ lv, r: [o.x - w / 2, o.y - d / 2, w, d] }); }
    });
  }
  function stairs(g, s, lv1) {
    const n = 18, run = s.len * C / n, rise = lv1.y0 / n, xL = wx(s.x), xR = wx(s.x + s.w), zb = wz(s.y);
    for (let i = 0; i < n; i++) { const z = zb - (i + .5) * run, y = (i + 1) * rise; B(g, xR - xL, rise, run + .02, MAT.lacq, (xL + xR) / 2, y - rise / 2, z); R(g, xR - xL, .03, run + .04, .01, MAT.oak, (xL + xR) / 2, y + .015, z + .01); }
    const L = Math.hypot(s.len * C, lv1.y0), a = Math.atan2(lv1.y0, s.len * C);
    const rail = new T.Mesh(new T.BoxGeometry(.045, .045, L), MAT.steel); rail.position.set(xL + .02, lv1.y0 / 2 + .95, zb - s.len * C / 2); rail.rotation.x = a; g.add(rail);
    const gl = new T.Mesh(new T.BoxGeometry(.012, .9, L), MAT.glass); gl.position.set(xL + .02, lv1.y0 / 2 + .5, zb - s.len * C / 2); gl.rotation.x = a; g.add(gl);
  }

  async function build(THREE, scene, renderer, M) {
    T = THREE; C = M.cell; materials(); OX = M.origin ? M.origin[0] : 183; OZ = M.origin ? M.origin[1] : 198;
    const want = new Set(["flowers", "plant", "floorlamp", "chair"]); [].concat(...M.furn, M.outdoor || []).forEach(o => { if (o.glb) want.add(o.glb); });
    await loadModels([...want]);
    const root = new T.Group(); scene.add(root);
    const groups = { ground: new T.Group(), L: [new T.Group(), new T.Group()], roof: new T.Group() };
    root.add(groups.ground, groups.L[0], groups.L[1], groups.roof);
    const gr = M.ground, G = groups.ground;
    const [lx, lz, lw, lh] = gr.lot, [qx, qz, qw, qh] = gr.pool, m6 = 6;
    G.add(planeRects([[lx, lz, lw, qz - m6 - lz], [lx, qz + qh + m6, lw, lz + lh - (qz + qh + m6)], [lx, qz - m6, qx - m6 - lx, qh + 2 * m6], [qx + qw + m6, qz - m6, lx + lw - (qx + qw + m6), qh + 2 * m6]], -.06, MAT.grass, 2.5));
    const big = new T.Mesh(new T.PlaneGeometry(300, 300), new T.MeshStandardMaterial({ color: 0x8f9a6c, roughness: 1 })); big.rotation.x = -Math.PI / 2; big.position.y = -.1; big.receiveShadow = true; G.add(big);
    G.add(planeRects(gr.pave, -.03, MAT.pave, 1.6));
    G.add(planeRects(gr.deck, .0, MAT.deck, 2)); gr.deck.forEach(r => wallBox(G, r, -.06, -.005, MAT.deck));
    gr.hedge.forEach(r => wallBox(G, r, -.06, 1.5, MAT.hedge));
    [[qx - m6, qz - m6, qw + 2 * m6, m6], [qx - m6, qz + qh, qw + 2 * m6, m6], [qx - m6, qz, m6, qh], [qx + qw, qz, m6, qh]].forEach(r => wallBox(G, r, -.06, .04, MAT.coping));
    B(G, qw * C, .05, qh * C, MAT.pooltile, wx(qx + qw / 2), -1.45, wz(qz + qh / 2), false);
    [wz(qz), wz(qz + qh)].forEach(z => B(G, qw * C, 1.45, .02, MAT.pooltile, wx(qx + qw / 2), -.72, z, false));
    [wx(qx), wx(qx + qw)].forEach(x => B(G, .02, 1.45, qh * C, MAT.pooltile, x, -.72, wz(qz + qh / 2), false));
    const water = new T.Mesh(new T.PlaneGeometry(qw * C, qh * C), MAT.water); water.rotation.x = -Math.PI / 2; water.position.set(wx(qx + qw / 2), -.1, wz(qz + qh / 2)); G.add(water);
    if (gr.balcony) { const b = gr.balcony, y1 = M.levels[1].y0; groups.L[1].add(planeRects([b], y1 + .002, MAT.deck, 2)); wallBox(groups.L[1], b, y1 - .22, y1, MAT.wall); const bg = new T.Group(); bg.position.y = y1; groups.L[1].add(bg); [[b[0], b[1], b[0], b[1] + b[3]], [b[0], b[1], b[0] + b[2], b[1]], [b[0], b[1] + b[3], b[0] + b[2], b[1] + b[3]]].forEach(([x, y, x2, y2]) => F.railing(bg, { x, y, x2, y2 }, M.levels[1], { x: 0, z: 0 })); }

    const foot = (M.foot || []);
    const inside = (x, y) => foot.some(r => x >= r[0] && x < r[0] + r[2] && y >= r[1] && y < r[1] + r[3]);
    const blocks = [];
    M.levels.forEach((lv, i) => {
      const g = groups.L[i];
      g.add(planeRects(lv.floor, lv.y0 + .002, i === 0 ? MAT.tile : MAT.parquet, i === 0 ? 1.2 : 2.4));
      if (i > 0) lv.floor.forEach(r => wallBox(g, r, lv.y0 - .23, lv.y0, MAT.wall));
      lv.walls.forEach(r => wallBox(g, r, lv.y0, lv.y0 + lv.hgt, MAT.wall));
      lv.open.forEach(o => opening(g, o, lv, foot.length ? inside : null));
      placeFurn(g, M.furn[i] || [], lv, blocks);
    });
    stairs(groups.L[0], M.stairs, M.levels[1]);
    placeFurn(G, M.outdoor || [], M.levels[0], blocks);
    const top = M.levels[M.levels.length - 1];
    // roof: ceiling, slab, parapet with a cornice, like the residence's facades
    const rt = top.y0 + top.hgt, roofR = top.floor.concat(top.walls, [M.void || [0, 0, 0, 0], [M.stairs.x, M.stairs.y - M.stairs.len, M.stairs.w, M.stairs.len]]);
    groups.roof.add(planeRects(roofR, rt, MAT.ceiling, 1, true));
    roofR.forEach(r => wallBox(groups.roof, r, rt, rt + .28, MAT.wall));
    const roofTop = new T.MeshStandardMaterial({ color: 0xd9d3c7, roughness: 1 }); groups.roof.add(planeRects(roofR, rt + .282, roofTop, 2));
    (M.shell || []).forEach(r => { wallBox(groups.roof, r, rt + .28, rt + .9, MAT.wall); const [x, y, w, h] = r, e = 2; wallBox(groups.roof, [x - e, y - e, w + 2 * e, h + 2 * e], rt + .9, rt + 1.02, MAT.lacq); wallBox(groups.roof, [x - 1, y - 1, w + 2, h + 2], rt - .05, rt + .12, MAT.lacq); });
    (M.shell || []).forEach(r => { const [x, y, w, h] = r, e = 1; wallBox(groups.L[0], [x - e, y - e, w + 2 * e, h + 2 * e], M.levels[1].y0 - .2, M.levels[1].y0 - .04, MAT.lacq); });
    try { facade(M, groups, inside, rt); } catch (e) { console.warn("facade", e); }
    try { interiorDetails(M, groups); } catch (e) { console.warn("interior", e); }
    const lights = [];
    (M.lights || []).forEach(([x, y, l]) => { const p = new T.PointLight(0xffa056, 1.25, 7.5, 2); p.position.set(wx(x), M.levels[l].y0 + M.levels[l].hgt - .35, wz(y)); groups.L[l].add(p); lights.push(p); });

    const grids = M.levels.map((lv, i) => {
      const gw = M.w, gh = M.h, g = new Uint8Array(gw * gh);
      const fill = (x, y, w, h) => { for (let yy = Math.max(0, Math.floor(y)); yy < Math.min(gh, Math.ceil(y + h)); yy++) for (let xx = Math.max(0, Math.floor(x)); xx < Math.min(gw, Math.ceil(x + w)); xx++) g[yy * gw + xx] = 1; };
      const clear = r => { for (let yy = r[1]; yy < r[1] + r[3]; yy++) for (let xx = r[0]; xx < r[0] + r[2]; xx++) g[yy * gw + xx] = 0; };
      if (i > 0) { g.fill(1); lv.floor.forEach(clear); if (M.ground.balcony) clear(M.ground.balcony); lv.open.forEach(o => clear(o.r)); }
      else fill(qx, qz, qw, qh);
      lv.walls.forEach(r => fill(...r));
      lv.open.forEach(o => { if (o.t !== "door") fill(...o.r); });
      blocks.filter(b => b.lv === lv && b.r).forEach(b => fill(b.r[0] + 3, b.r[1] + 3, b.r[2] - 6, b.r[3] - 6));
      blocks.filter(b => b.lv === lv && b.line).forEach(b => { const [x1, y1, x2, y2] = b.line; fill(Math.min(x1, x2) - 1, Math.min(y1, y2) - 1, Math.abs(x2 - x1) + 3, Math.abs(y2 - y1) + 3); });
      if (i === 0) fill(M.stairs.x, M.stairs.y - M.stairs.len, M.stairs.w, M.stairs.len);
      return g;
    });
    return { groups, grids, cell: C, ox: OX, oz: OZ, gw: M.w, gh: M.h, starts: M.start.map(([x, y, h]) => ({ x: wx(x), z: wz(y), y: h })), lights };
  }
  window.REAL3D = { build };
})();
