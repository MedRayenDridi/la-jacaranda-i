/* Furnished 3D house builder for La Jacaranda I (three.js r147, classic scripts).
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
    MAT.wall = S({ color: 0xf3efe7, roughness: .93, normalMap: MAT.plasterN, normalScale: new T.Vector2(.25, .25) });
    MAT.cap = S({ color: 0xbab3a7, roughness: .9 });
    MAT.ceiling = S({ color: 0xfbfaf7, roughness: 1, side: T.DoubleSide });
    MAT.lacq = S({ color: 0xefebe3, roughness: .32 });
    MAT.greige = S({ color: 0xcdc4b6, roughness: .85, normalMap: MAT.weaveN });
    MAT.black = S({ color: 0x1d1e20, roughness: .4 });
    MAT.screen = S({ color: 0x07080a, roughness: .08, metalness: .4 });
    MAT.steel = S({ color: 0xcfd1d3, roughness: .22, metalness: .9 });
    MAT.brass = S({ color: 0xc9a25b, roughness: .28, metalness: .95 });
    MAT.alu = S({ color: 0x2f3133, roughness: .4, metalness: .7 });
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
  F.palm = (g, o) => { const s = o.s || 1, h = 6 * s; let y = 0, x = 0; for (let i = 0; i < 10; i++) { Cy(g, .17 * s - i * .006, .2 * s - i * .006, h / 10 + .02, MAT.trunk, x, y + h / 20, 0, 12); y += h / 10; x += .03 * i * s; } for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, k = new T.Group(); k.position.set(x, y, 0); k.rotation.y = a; g.add(k); const lf = new T.Mesh(new T.PlaneGeometry(.6 * s, 2.8 * s, 2, 8), MAT.leaf); const p = lf.geometry.attributes.position; for (let j = 0; j < p.count; j++) { const yy = p.getY(j) + 1.4 * s, xx = p.getX(j); p.setZ(j, -0.17 * yy * yy / s + Math.abs(xx) * .5); p.setX(j, xx * (1 - yy / (3 * s))); } lf.geometry.computeVertexNormals(); lf.rotation.x = -Math.PI / 2 + .3 + (i % 2) * .25; lf.position.z = 1.3 * s; lf.position.y = .12; lf.castShadow = true; k.add(lf); } return [.5, .5]; };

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
      const parts = Math.max(1, Math.round(len / 1.2)); for (let i = 1; i < parts; i++) B(k, .04, hh, .07, MAT.alu, -len / 2 + i * len / parts, 0, 0);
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
    const lights = [];
    (M.lights || []).forEach(([x, y, l]) => { const p = new T.PointLight(0xffdcae, .5, 7, 2); p.position.set(wx(x), M.levels[l].y0 + M.levels[l].hgt - .35, wz(y)); groups.L[l].add(p); lights.push(p); });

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
