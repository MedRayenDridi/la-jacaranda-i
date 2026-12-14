/* Jacaranda 1 — street-scene model of the whole residence (three.js r147).
   Two rows of classical white buildings facing each other across a central street, traced from the
   promoter's renders. Geometry is merged by material for speed. window.SITE3D.build(THREE, scene, info). */
(function () {
  // folder this script was served from, to find the facade photos next to it
  const SRC = (document.currentScript && document.currentScript.src) ? new URL(".", document.currentScript.src).href : "";
  let T, BAG, BASE, LAMPS = [], WINGS = [], STREET = [], POOLS = [], PALMS = [], STREETTREES = [];
  const M = {};
  const cv = (w, h, d) => { const c = document.createElement("canvas"); c.width = w; c.height = h; d(c.getContext("2d"), w, h); return c; };
  const tx = (c, rep) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 8; if (rep) t.repeat.set(rep[0], rep[1]); return t; };
  const noise = (g, w, h, n, cols, a, r) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = a * Math.random(); const s = Math.random() * r + 1; g.fillRect(Math.random() * w, Math.random() * h, s, s); } g.globalAlpha = 1; };

  function mats() {
    if (M.ok) return;
    const S = o => new T.MeshStandardMaterial(o);
    // render (enduit) : faint trowel marks and a slight warm/cool mottling, so large white walls don't read as flat CG
    const plasterC = cv(256, 256, (g, w, h) => { g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const x = Math.random() * w, y = Math.random() * h, r = 8 + Math.random() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, r); const c = Math.random() < .5 ? "236,231,221" : "250,248,243"; gr.addColorStop(0, `rgba(${c},.35)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } noise(g, w, h, 6000, ["#e9e4da", "#fbfaf6"], .35, 2); });
    const plasterH = cv(128, 128, (g, w, h) => { g.fillStyle = "#808080"; g.fillRect(0, 0, w, h); noise(g, w, h, 5000, ["#6f6f6f", "#929292"], .7, 2); });
    const nrm = (hc, k) => { const s2 = hc.width, d = hc.getContext("2d").getImageData(0, 0, s2, s2).data, o = document.createElement("canvas"); o.width = o.height = s2; const og = o.getContext("2d"), id = og.createImageData(s2, s2), H = (x, y) => d[(((y + s2) % s2) * s2 + ((x + s2) % s2)) * 4] / 255; for (let y = 0; y < s2; y++) for (let x = 0; x < s2; x++) { const dx = (H(x - 1, y) - H(x + 1, y)) * k, dy = (H(x, y - 1) - H(x, y + 1)) * k, l = Math.hypot(dx, dy, 1), i = (y * s2 + x) * 4; id.data[i] = (dx / l * .5 + .5) * 255; id.data[i + 1] = (dy / l * .5 + .5) * 255; id.data[i + 2] = (1 / l * .5 + .5) * 255; id.data[i + 3] = 255; } og.putImageData(id, 0, 0); const t = new T.CanvasTexture(o); t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
    const pN = nrm(plasterH, 1.2); pN.repeat.set(4, 4);
    M.white = S({ color: 0xffffff, roughness: .86, map: tx(plasterC), normalMap: pN, normalScale: new T.Vector2(.18, .18) });
    M.trim = S({ color: 0xfbfaf6, roughness: .7 });
    M.groove = S({ color: 0xc9c2b5, roughness: .9 });
    M.bronze = S({ color: 0x3d2c1d, roughness: .4, metalness: .6 });
    M.glass = S({ color: 0x2a241d, roughness: .05, metalness: .6, envMapIntensity: 1.2 });
    M.wood = S({ color: 0x5a3a22, roughness: .55 });
    M.gate = S({ color: 0x7d857a, roughness: .7 });
    M.asphalt = S({ roughness: .95, map: tx(cv(512, 512, (g, w, h) => { g.fillStyle = "#56595c"; g.fillRect(0, 0, w, h); noise(g, w, h, 30000, ["#4a4d50", "#6a6d70", "#5f6265"], .7, 2); }), [30, 3]) });
    M.brick = S({ roughness: .9, map: tx(cv(256, 256, (g, w, h) => { g.fillStyle = "#c98f86"; g.fillRect(0, 0, w, h); noise(g, w, h, 5000, ["#b97e75", "#d8a39a"], .5, 3); g.fillStyle = "#b27a72"; for (let y = 0; y < h; y += 32) { g.fillRect(0, y, w, 2); for (let x = (y / 32) % 2 ? 0 : 32; x < w; x += 64) g.fillRect(x, y, 2, 32); } }), [60, 1.5]) });
    M.curb = S({ color: 0xd8d6d0, roughness: .8 });
    M.lawn = S({ roughness: 1, map: tx(cv(256, 256, (g, w, h) => { g.fillStyle = "#6f9a4c"; g.fillRect(0, 0, w, h); noise(g, w, h, 16000, ["#5f8b3f", "#82ad5b", "#4f7a36"], .7, 3); }), [40, 40]) });
    M.hedge = S({ roughness: 1, map: tx(cv(256, 256, (g, w, h) => { g.fillStyle = "#355f2c"; g.fillRect(0, 0, w, h); noise(g, w, h, 14000, ["#26491f", "#4d7c3c", "#3e6d33", "#5f8f48"], .9, 5); }), [12, 1]) });
    M.bush = S({ color: 0x2f5a26, roughness: .95 });
    M.cypress = S({ color: 0x24481f, roughness: 1 });
    M.jac = S({ color: 0x8257c2, roughness: .95 });
    M.jacLeaf = S({ color: 0x3f6330, roughness: .95 });
    M.trunk = S({ color: 0x7b6045, roughness: 1 });
    M.palm = S({ color: 0x4f7d33, roughness: .9, side: T.DoubleSide });
    M.dates = S({ color: 0xc27a1c, roughness: .7 });
    M.line = S({ color: 0xf2f2ee, roughness: .6 });
    M.lampPost = S({ color: 0x2b2c2e, roughness: .5, metalness: .4 });
    M.lampGlow = new T.MeshStandardMaterial({ color: 0xfff4dd, emissive: 0xffe2b0, emissiveIntensity: .6 });
    M.ramp = S({ color: 0x9a9893, roughness: .9 });
    // foliage cards (alpha cut-outs drawn leaf by leaf)
    const leafCv = (cols, flowers, n) => cv(256, 256, (g, w, h) => {
      for (let i = 0; i < n; i++) { const x = 20 + Math.random() * (w - 40), y = 20 + Math.random() * (h - 40), d = Math.hypot(x - w / 2, y - h / 2); if (d > w * .47) continue; g.save(); g.translate(x, y); g.rotate(Math.random() * Math.PI * 2); g.fillStyle = cols[(Math.random() * cols.length) | 0]; g.beginPath(); g.ellipse(0, 0, 3 + Math.random() * 5, 1.5 + Math.random() * 2.2, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
      if (flowers) for (let i = 0; i < flowers; i++) { const x = 25 + Math.random() * (w - 50), y = 25 + Math.random() * (h - 50); if (Math.hypot(x - w / 2, y - h / 2) > w * .44) continue; for (let k = 0; k < 9; k++) { g.fillStyle = ["#7b52c4", "#9068d6", "#a784e3", "#6c45b0"][k % 4]; g.beginPath(); g.arc(x + (Math.random() - .5) * 12, y + (Math.random() - .5) * 12, 1.6 + Math.random() * 2.2, 0, Math.PI * 2); g.fill(); } }
    });
    const card = (c) => { const t = tx(c); return new T.MeshStandardMaterial({ map: t, alphaTest: .45, side: T.DoubleSide, roughness: .9 }); };
    M.jacFlower = card(leafCv(["#4f6f36", "#5d7d3f", "#3f5d2d"], 260, 500));
    M.jacGreen = card(leafCv(["#4a6c33", "#5b7f3e", "#3b5a2a", "#6a8c46"], 0, 1300));
    M.cypressCard = card(leafCv(["#20401b", "#2a4f22", "#355d2b", "#1b3517"], 0, 1700));
    M.bushCard = card(leafCv(["#2e5626", "#3d6a31", "#4e7c3c", "#25481f"], 0, 1500));
    M.frond = card(cv(64, 512, (g, w, h) => { g.strokeStyle = "#5b6b2e"; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); for (let y = 10; y < h - 6; y += 7) { const L = (w / 2 - 2) * Math.sin(Math.PI * (y / h) * .9 + .2); g.strokeStyle = ["#4f7d33", "#5f8c3c", "#6b9a46", "#46722d"][(y / 7) % 4 | 0]; g.lineWidth = 2.4; [-1, 1].forEach(s => { g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w / 2 + s * L, y - 14); g.stroke(); }); } }));
    M.lawn = S({ roughness: 1, map: tx(cv(512, 512, (g, w, h) => { g.fillStyle = "#5f8f3e"; g.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++) { g.strokeStyle = ["#4f7f32", "#6d9e48", "#7fae55", "#456f2b", "#5c8c3b"][i % 5]; g.globalAlpha = .55; g.lineWidth = 1; const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - .5) * 3, y - 3 - Math.random() * 5); g.stroke(); } g.globalAlpha = .08; g.fillStyle = "#fff"; for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 64, h); g.globalAlpha = 1; }), [60, 60]) });
    M.hedge = S({ roughness: 1, map: tx(cv(256, 256, (g, w, h) => { g.fillStyle = "#24461d"; g.fillRect(0, 0, w, h); for (let i = 0; i < 7000; i++) { g.save(); g.translate(Math.random() * w, Math.random() * h); g.rotate(Math.random() * 6.3); g.fillStyle = ["#2c5424", "#3c6b30", "#4d7e3b", "#1d3a17", "#5a8a45"][i % 5]; g.beginPath(); g.ellipse(0, 0, 3.5, 1.8, 0, 0, 6.3); g.fill(); g.restore(); } }), [10, 1]) });
    M.glass = S({ roughness: .05, metalness: .5, envMapIntensity: 1.2, map: tx(cv(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#8d8a82"); gr.addColorStop(.18, "#4a3c2c"); gr.addColorStop(.6, "#2c2219"); gr.addColorStop(1, "#3b2f22"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(240,225,200,.10)"; for (let x = 4; x < w; x += 9) g.fillRect(x, h * .25, 4, h * .75); g.fillStyle = "rgba(255,255,255,.18)"; g.beginPath(); g.moveTo(0, h * .1); g.lineTo(w, 0); g.lineTo(w, h * .08); g.lineTo(0, h * .22); g.fill(); })) });
    M.pave = S({ color: 0xcfc5b4, roughness: .9 });
    M.deck = S({ roughness: .8, map: tx(cv(256, 256, (g, w, h) => { for (let r = 0; r < 8; r++) { g.fillStyle = ["#9a6b46", "#8d603d", "#a5744d", "#94653f"][r % 4]; g.fillRect(0, r * 32, w, 29); } g.fillStyle = "#3b281a"; for (let r = 0; r < 8; r++) g.fillRect(0, r * 32 + 29, w, 3); }), [2, 4]) });
    M.water = new T.MeshStandardMaterial({ color: 0x1f95bf, roughness: .12, metalness: 0, envMapIntensity: .4 });
    M.farLeaf = S({ color: 0x3e5a2f, roughness: 1 }); M.farLeaf2 = S({ color: 0x55683e, roughness: 1 }); M.roof = S({ roughness: 1, map: tx(cv(128, 128, (g, w, h) => { g.fillStyle = "#c9c3b6"; g.fillRect(0, 0, w, h); noise(g, w, h, 4000, ["#b5ae9f", "#d8d2c6", "#a9a293"], .7, 2); }), [8, 8]) }); M.jacFar = S({ color: 0x7c64a8, roughness: 1 });
    M.ground = S({ roughness: 1, map: tx(cv(256, 256, (g, w, h) => { g.fillStyle = "#9a9a7a"; g.fillRect(0, 0, w, h); noise(g, w, h, 9000, ["#8a8c66", "#a7a585", "#7f8a5e", "#b5ad92"], .6, 4); }), [120, 120]) });
    M.bark = new T.MeshStandardMaterial({ color: 0x6b5238, roughness: 1 });
    M.glassRail = new T.MeshStandardMaterial({ color: 0xd8e8ee, roughness: .05, metalness: .1, transparent: true, opacity: .35, depthWrite: false });
    // neighbourhood: rendered walls in the usual Tunisian palette, shutters, ironwork, bougainvillea, olive trees, park
    [["rWhite", 0xf3f0ea], ["rCream", 0xece2cc], ["rSand", 0xdcc7a3], ["rOchre", 0xd9b98a], ["rGrey", 0xd9d8d3], ["rPink", 0xe8d2c4]].forEach(([k, c]) => M[k] = S({ color: c, roughness: .92 }));
    M.shBlue = S({ color: 0x1d5d9b, roughness: .6 }); M.shGreen = S({ color: 0x3b6a52, roughness: .6 }); M.shWood = S({ color: 0x7a4c2c, roughness: .6 }); M.shWhite = S({ color: 0xf6f6f2, roughness: .6 });
    M.iron = S({ color: 0x1f2124, roughness: .45, metalness: .6 });
    M.terra = S({ color: 0xb4623e, roughness: .85 });
    M.tank = S({ color: 0xe9ecee, roughness: .5, metalness: .1 });
    M.solar = S({ color: 0x1b2a44, roughness: .2, metalness: .5 });
    M.drive = S({ color: 0xb9b1a4, roughness: .9 });
    const bougCv = () => { return cv(256, 256, (g, w, h) => { for (let i = 0; i < 600; i++) { const x = 15 + Math.random() * (w - 30), y = 15 + Math.random() * (h - 30); if (Math.hypot(x - w / 2, y - h / 2) > w * .47) continue; g.fillStyle = ["#3f6a2c", "#4d7a35", "#356027"][i % 3]; g.beginPath(); g.ellipse(x, y, 7, 4, Math.random() * 3, 0, 6.3); g.fill(); } for (let i = 0; i < 900; i++) { const x = 15 + Math.random() * (w - 30), y = 15 + Math.random() * (h - 30); if (Math.hypot(x - w / 2, y - h / 2) > w * .45) continue; g.fillStyle = ["#c2185b", "#d81b78", "#e04290", "#ad1457", "#f06292"][i % 5]; g.beginPath(); g.arc(x, y, 3 + Math.random() * 2.5, 0, 6.3); g.fill(); } }); };
    M.bougain = card(bougCv());
    M.olive = card(leafCv(["#6f7f5a", "#808f69", "#5d6d4a", "#95a07c"], 0, 1500));
    M.flowerBed = card(cv(256, 256, (g, w, h) => { for (let i = 0; i < 900; i++) { const x = 10 + Math.random() * (w - 20), y = 10 + Math.random() * (h - 20); g.fillStyle = i % 2 ? ["#3d6b2b", "#4d7c36"][i % 4 > 1 ? 1 : 0] : ["#e94f37", "#f7c548", "#ffffff", "#d64fa0", "#f08a24"][(i >> 1) % 5]; g.beginPath(); g.arc(x, y, i % 2 ? 5 : 3, 0, 6.3); g.fill(); } }));
    M.playRed = S({ color: 0xd2452f, roughness: .5 }); M.playYellow = S({ color: 0xf2b632, roughness: .5 }); M.playBlue = S({ color: 0x2f7fc2, roughness: .5 }); M.steel = S({ color: 0xb9bec4, roughness: .35, metalness: .7 });
    M.rubber = S({ color: 0x9a5a45, roughness: 1 });
    M.gravel = S({ roughness: 1, map: tx(cv(256, 256, (g, w, h) => { g.fillStyle = "#d8ccb4"; g.fillRect(0, 0, w, h); noise(g, w, h, 12000, ["#c8bb9f", "#e6dcc8", "#b9ab8f"], .8, 2); }), [10, 10]) });
    const facadeCv = cv(256, 256, (g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); for (let f = 0; f < 2; f++) for (let i = 0; i < 4; i++) { const x = 18 + i * 60, y = 30 + f * 120; g.fillStyle = "#4a3f36"; g.fillRect(x, y, 34, 58); g.fillStyle = ["#2f6aa3", "#7a5434", "#d9d9d4"][(i + f) % 3]; g.fillRect(x - 9, y, 8, 58); g.fillRect(x + 35, y, 8, 58); } g.fillStyle = "#d8d4cc"; g.fillRect(0, 118, w, 6); });
    const ft = tx(facadeCv); [["fhW", 0xf2efe9], ["fhC", 0xeadfc8], ["fhS", 0xdcc6a2], ["fhG", 0xdddbd5]].forEach(([k, c]) => M[k] = S({ color: c, roughness: .95, map: ft }));
    // jacaranda in bloom: panicles of small lavender-blue trumpet flowers over fine fern-like leaves, a carpet of fallen petals
    const rngJ = rnd(31);
    const panicles = (g, w, h, nPan, leafy) => {
      const inR = (x, y) => { const dx = (x - w / 2) / (w * .47), dy = (y - h / 2) / (h * .47); return dx * dx + dy * dy < 1 - rngJ() * .12; };
      // fern leaves underneath: a rachis with many tiny paired leaflets
      for (let i = 0; i < leafy; i++) { const x = w * (.12 + rngJ() * .76), y = h * (.12 + rngJ() * .76); if (!inR(x, y)) continue; const a = rngJ() * 6.3, L = 26 + rngJ() * 30; g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = "#3e5a2a"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(L, 0); g.stroke();
        for (let t = 3; t < L; t += 3) { g.fillStyle = ["#4b6e31", "#5a7f3a", "#3f6129", "#6b8f44"][(t / 3 | 0) % 4]; [-1, 1].forEach(sd => { g.beginPath(); g.ellipse(t, sd * 2.6, 2.4, 1.1, sd * .5, 0, 6.3); g.fill(); }); } g.restore(); }
      // flower panicles: cone-shaped clusters of bells, darker in the heart, pale at the tips
      for (let i = 0; i < nPan; i++) { const cx = w * (.1 + rngJ() * .8), cy = h * (.1 + rngJ() * .8); if (!inR(cx, cy)) continue; const R = 9 + rngJ() * 13, ang = rngJ() * 6.3, nb = 14 + (rngJ() * 16 | 0);
        g.fillStyle = "rgba(60,40,110,.55)"; g.beginPath(); g.ellipse(cx + 1.5, cy + 2, R * 1.05, R * .8, ang, 0, 6.3); g.fill();
        for (let b = 0; b < nb; b++) { const rr = Math.sqrt(rngJ()) * R, a = rngJ() * 6.3, bx = cx + Math.cos(a) * rr, by = cy + Math.sin(a) * rr * .8; const tone = rr / R;
          const col = tone < .35 ? ["#6650b4", "#7058bf", "#5f4aa8"] : tone < .7 ? ["#8670d4", "#937ddd", "#7f68cc", "#9a86e0"] : ["#ac9ae8", "#bbaaee", "#a593e4", "#cbbdf3"];
          g.save(); g.translate(bx, by); g.rotate(a + Math.PI / 2); g.fillStyle = col[(rngJ() * col.length) | 0]; g.beginPath(); g.moveTo(0, -4.2); g.quadraticCurveTo(3.4, -2.5, 2.8, 2.2); g.lineTo(-2.8, 2.2); g.quadraticCurveTo(-3.4, -2.5, 0, -4.2); g.fill();
          g.fillStyle = "rgba(255,255,255,.28)"; g.beginPath(); g.ellipse(0, 1.2, 1.6, .9, 0, 0, 6.3); g.fill(); g.restore(); } }
    };
    const jcard = (c, tint) => { const t = tx(c); return new T.MeshStandardMaterial({ map: t, alphaTest: .42, side: T.DoubleSide, roughness: .85, color: tint || 0xffffff }); };
    const bloomCv = cv(512, 512, (g, w, h) => panicles(g, w, h, 170, 70)), fernCv = cv(512, 512, (g, w, h) => panicles(g, w, h, 30, 260));
    M.jacBloom = jcard(bloomCv); M.jacBloomIn = jcard(bloomCv, 0xb4aac8); M.jacFern = jcard(fernCv);
    M.jacPetals = new T.MeshStandardMaterial({ map: tx(cv(512, 512, (g, w, h) => { for (let i = 0; i < 2600; i++) { const a = rngJ() * 6.3, r = Math.pow(rngJ(), .7) * w * .48, x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r * .92; if (rngJ() > 1.15 - r / (w * .48)) { g.fillStyle = ["#8a70d6", "#9b83df", "#7a5fc8", "#b3a0ea", "#6e55b8"][i % 5]; g.save(); g.translate(x, y); g.rotate(rngJ() * 6.3); g.beginPath(); g.ellipse(0, 0, 3.4, 2, 0, 0, 6.3); g.fill(); g.restore(); } } })), alphaTest: .4, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 });
    M.jacBark = S({ roughness: .9, map: tx(cv(64, 256, (g, w, h) => { g.fillStyle = "#6d6157"; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = ["#5a4f46", "#7d7268", "#4d433b", "#857a6e"][i % 4]; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 6 + Math.random() * 22); } }), [2, 1]) });
    M.ok = true;
    // ——— realistic lawn (fine blades, soft patches, no mowing stripes) and pool water (tiled basin seen through
    // clear water, caustic light, rippled surface reflecting the sky)
    M.lawn = S({ roughness: .95, map: tx(cv(1024, 1024, (g, w, h) => {
      g.fillStyle = "#5b8a39"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) { const x = Math.random() * w, y = Math.random() * h, r = 60 + Math.random() * 160, gr = g.createRadialGradient(x, y, 0, x, y, r); const c = Math.random() < .5 ? "rgba(120,160,70," : "rgba(60,95,35,"; gr.addColorStop(0, c + ".22)"); gr.addColorStop(1, c + "0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      const cols = ["#4c7a2e", "#679a43", "#7cad52", "#41692a", "#5a8c3a", "#8bb862", "#3d6426"];
      g.lineWidth = 1.2; for (let i = 0; i < 110000; i++) { const x = Math.random() * w, y = Math.random() * h, l = 3 + Math.random() * 5, a = (Math.random() - .5) * 1.1; g.strokeStyle = cols[i % 7]; g.globalAlpha = .5 + Math.random() * .4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l); g.stroke(); }
      g.globalAlpha = 1; }), [30, 30]) });
    const poolMap = tx(cv(512, 512, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#5fcde3"); gr.addColorStop(.12, "#2aa6cc"); gr.addColorStop(.5, "#1a8fbb"); gr.addColorStop(.88, "#2aa6cc"); gr.addColorStop(1, "#5fcde3"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, "rgba(120,220,240,.55)"); gx.addColorStop(.1, "rgba(120,220,240,0)"); gx.addColorStop(.9, "rgba(120,220,240,0)"); gx.addColorStop(1, "rgba(120,220,240,.55)"); g.fillStyle = gx; g.fillRect(0, 0, w, h);
      g.strokeStyle = "rgba(255,255,255,.09)"; g.lineWidth = 1; for (let i = 0; i <= w; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
      g.strokeStyle = "rgba(220,250,255,.22)"; g.lineWidth = 2; for (let i = 0; i < 260; i++) { let x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (Math.random() - .5) * 26; y += (Math.random() - .5) * 26; g.lineTo(x, y); } g.stroke(); }
    }));
    poolMap.wrapS = poolMap.wrapT = T.ClampToEdgeWrapping;
    const ripple = new T.CanvasTexture(cv(256, 256, (g, w, h) => { g.fillStyle = "rgb(128,128,255)"; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const x = Math.random() * w, y = Math.random() * h, r = 4 + Math.random() * 14, gr = g.createRadialGradient(x - r * .3, y - r * .3, 0, x, y, r); gr.addColorStop(0, "rgba(150,150,255,.5)"); gr.addColorStop(1, "rgba(108,108,255,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } }));
    ripple.wrapS = ripple.wrapT = T.RepeatWrapping; ripple.repeat.set(3, 3);
    M.water = new T.MeshStandardMaterial({ map: poolMap, roughness: .04, metalness: .05, envMapIntensity: 1.1, normalMap: ripple, normalScale: new T.Vector2(.35, .35) });

  }

  /* geometry bag: every piece is baked with BASE·local and merged per material at the end */
  function put(key, geo, x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ")), new T.Vector3(sx, sy, sz));
    const g = (geo.index ? geo.toNonIndexed() : geo); g.applyMatrix4(BASE ? new T.Matrix4().multiplyMatrices(BASE, m) : m);
    if (!g.attributes.uv) g.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    (BAG[key] = BAG[key] || []).push(g);
  }
  const box = (k, w, h, d, x, y, z, ry, rx, rz) => put(k, new T.BoxGeometry(w, h, d), x, y, z, ry, rx, rz);
  const cyl = (k, rt, rb, h, x, y, z, seg = 12, rx = 0, rz = 0) => put(k, new T.CylinderGeometry(rt, rb, h, seg), x, y, z, 0, rx, rz);
  const sph = (k, r, x, y, z, sx = 1, sy = 1, sz = 1, seg = 10) => put(k, new T.SphereGeometry(r, seg, Math.max(6, seg - 3)), x, y, z, 0, 0, 0, sx, sy, sz);

  const F1 = 3.3, H2 = 6.6, H3 = 9.9, DEPTH = 14;

  function windowAt(x, y, w, h, z, kind) { // bronze framed window on facade plane z (outward +z)
    box("glass", w, h, .02, x, y + h / 2, z + .015);
    const f = .085, zf = z + .05; box("bronze", w + .02, f, .08, x, y + h - f / 2, zf); box("bronze", w + .02, f, .08, x, y + f / 2, zf); box("bronze", f, h, .08, x - w / 2 + f / 2, y + h / 2, zf); box("bronze", f, h, .08, x + w / 2 - f / 2, y + h / 2, zf);
    box("bronze", .05, h, .07, x, y + h / 2, zf); if (h > 1.6) box("bronze", w, .05, .07, x, y + h * .72, zf);
    if (kind !== "door") { box("trim", w + .3, .08, .22, x, y - .04, z + .06); }
    if (kind === "frame") { const e = .14; box("trim", w + 2 * e, e, .06, x, y + h + e / 2, z + .03); box("trim", e, h + e, .06, x - w / 2 - e / 2, y + h / 2, z + .03); box("trim", e, h + e, .06, x + w / 2 + e / 2, y + h / 2, z + .03); }
  }
  function pilaster(x, y0, y1, z) {
    const w = .55, d = .16; box("trim", w, y1 - y0, d, x, (y0 + y1) / 2, z + d / 2);
    for (let i = -2; i <= 2; i++) box("groove", .035, y1 - y0 - .5, .02, x + i * .09, (y0 + y1) / 2, z + d + .005);
    box("trim", w + .18, .22, d + .12, x, y1 - .11, z + (d + .12) / 2); box("trim", w + .1, .2, d + .06, x, y0 + .1, z + (d + .06) / 2);
    sph("trim", .07, x - w / 2 - .02, y1 - .2, z + d + .02, 1, 1, .6, 8); sph("trim", .07, x + w / 2 + .02, y1 - .2, z + d + .02, 1, 1, .6, 8);
  }
  function cornice(x, y, w, z, big) { // stepped classical cornice
    const s = big ? 1.35 : 1;
    if (big) for (let dx = -w / 2 + .1; dx < w / 2; dx += .22) box("trim", .1, .12, .1, x + dx, y - .02, z + .26); box("trim", w, .18 * s, .22 * s, x, y + .09 * s, z + .11 * s); box("trim", w + .25 * s, .14 * s, .45 * s, x, y + .25 * s, z + .2 * s); box("trim", w + .5 * s, .22 * s, .7 * s, x, y + .43 * s, z + .3 * s); box("trim", w + .62 * s, .08 * s, .78 * s, x, y + .58 * s, z + .33 * s);
  }
  function grooves(x0, x1, y0, y1, z, step = .42) { for (let y = y0; y <= y1; y += step) box("groove", x1 - x0, .035, .02, (x0 + x1) / 2, y, z + .01); }
  function planter(x0, x1, y, z) { box("white", x1 - x0, .55, .5, (x0 + x1) / 2, y + .27, z); box("trim", x1 - x0 + .06, .06, .56, (x0 + x1) / 2, y + .57, z); for (let x = x0 + .4; x < x1 - .2; x += .6 + Math.random() * .4) cards(Math.random() < .3 ? "jacGreen" : "bushCard", x, y + .85 + Math.random() * .2, z, .25, .2 + Math.random() * .25, .2, 3, .75 + Math.random() * .4); }
  function pergola(x0, x1, zFront, zBack, y) {
    const w = x1 - x0; box("trim", .22, .3, zBack - zFront, x0 + .11, y, (zFront + zBack) / 2); box("trim", .22, .3, zBack - zFront, x1 - .11, y, (zFront + zBack) / 2);
    box("trim", w, .3, .22, (x0 + x1) / 2, y, zFront + .11); box("trim", .2, y - H2, .2, x0 + .11, (y + H2) / 2, zFront + .11); box("trim", .2, y - H2, .2, x1 - .11, (y + H2) / 2, zFront + .11);
    const L = Math.abs(zBack - zFront) / Math.cos(.6), mid = (x0 + x1) / 2; for (let x = x0 + .4; x < x1 - .3; x += .42) { const a = x < mid ? .6 : -.6; box("trim", .07, .2, L * .95, x, y + .18, (zFront + zBack) / 2, a); }
  }

  /* modules: facade plane at z=0, building behind (−z), x from x0 */
  function body(x0, w, opt = {}) {
    const xc = x0 + w / 2;
    box("white", w, H2, DEPTH, xc, H2 / 2, -DEPTH / 2); box("trim", w, .38, .08, xc, .19, .04);
    grooves(x0 + .1, x0 + w - .1, 3.45, 3.45, 0); box("trim", w, .14, .12, xc, 3.32, .06);
    if (opt.garage) { box("gate", 4.2, 2.8, .1, xc, 1.4, -.25); box("white", 4.2, .3, .35, xc, 2.95, -.1); box("ramp", 4.2, .1, 4, xc, -.05, 2, 0, .12); }
    else { windowAt(xc, .25, Math.min(2.4, w - 2.4), 2.65, .0, "door"); grooves(x0 + .2, x0 + .9, .5, 2.9, 0); grooves(x0 + w - .9, x0 + w - .2, .5, 2.9, 0); }
    windowAt(xc - w * .2, 3.8, 1.15, 1.75, 0, "frame"); windowAt(xc + w * .2, 3.8, 1.15, 1.75, 0, "frame");
    if (opt.balcony) { box("trim", 1.9, .16, .75, xc + w * .2, 3.72, .37); box("glassRail", 1.8, .95, .03, xc + w * .2, 4.28, .72); box("trim", 1.84, .05, .06, xc + w * .2, 4.78, .72); box("glassRail", .03, .95, .7, xc + w * .2 - .9, 4.28, .38); box("glassRail", .03, .95, .7, xc + w * .2 + .9, 4.28, .38); }
    box("trim", w, .3, .45, xc, H2 + .05, .18); planter(x0 + .2, x0 + w - .2, H2, .05);
    const sb = 3.4; box("white", w, F1, DEPTH - sb, xc, H2 + F1 / 2, -sb - (DEPTH - sb) / 2);
    windowAt(xc - w * .22, H2 + .3, 1.6, 2.3, -sb, "door"); windowAt(xc + w * .22, H2 + .3, 1.6, 2.3, -sb, "door");
    pergola(x0, x0 + w, -.15, -sb, H3 - .3); box("pave", w, .03, sb - .3, xc, H2 + .02, -sb / 2 - .1); box("roof", w - .3, .03, DEPTH - sb - .3, xc, H3 + .26, -sb - (DEPTH - sb) / 2 + .1); box("trim", w, .25, DEPTH - sb + .3, xc, H3 + .12, -sb - (DEPTH - sb) / 2 + .15);
  }
  function pavilion(x0, w) {
    const xc = x0 + w / 2, p = .6;
    box("white", w, H3, DEPTH + p, xc, H3 / 2, -DEPTH / 2 + p / 2); box("trim", w + .06, .4, .1, xc, .2, p + .05);
    grooves(x0 + .3, x0 + w - .3, .45, 3.1, p); grooves(x0 + .9, xc - .75, 3.9, 5.9, p, .5); grooves(xc + .75, x0 + w - .9, 3.9, 5.9, p, .5);
    pilaster(x0 + .35, 0, H2 - .1, p); pilaster(x0 + w - .35, 0, H2 - .1, p);
    [-1, 1].forEach(s => { windowAt(xc + s * w * .2, .35, 1.25, 2.45, p, "frame"); windowAt(xc + s * w * .2, 3.85, 1.2, 1.75, p, "frame"); windowAt(xc + s * w * .17, H2 + .65, 1.15, 1.55, p, "frame"); });
    box("trim", w - 1.1, .12, .06, xc, H2 + 2.55, p + .03); box("trim", w - 1.1, .12, .06, xc, H2 + .35, p + .03); box("trim", .12, 2.2, .06, x0 + .55, H2 + 1.45, p + .03); box("trim", .12, 2.2, .06, x0 + w - .55, H2 + 1.45, p + .03);
    cornice(xc, H2 - .1, w + .1, p, false); cornice(xc, H3 - .05, w + .1, p, true);
    box("trim", w + .2, .5, DEPTH + p, xc, H3 + .9, -DEPTH / 2 + p / 2);
    box("roof", w - .4, .03, DEPTH + p - .6, xc, H3 + 1.16, -DEPTH / 2 + p / 2); box("white", 1.2, .9, 1.2, xc + w * .2, H3 + 1.6, -DEPTH * .6);
  }
  function arch(x0, w) {
    const xc = x0 + w / 2, p = 1.0, ah = 4.6, aw = 2.7;
    box("white", w, H2, DEPTH, xc, H2 / 2, -DEPTH / 2);
    const sh = new T.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, 7.6); sh.lineTo(-w / 2, 7.6); sh.lineTo(-w / 2, 0);
    const hole = new T.Path(); hole.moveTo(-aw / 2, 0); hole.lineTo(aw / 2, 0); hole.lineTo(aw / 2, ah - aw / 2); hole.absarc(0, ah - aw / 2, aw / 2, 0, Math.PI, false); hole.lineTo(-aw / 2, 0); sh.holes.push(hole);
    put("white", new T.ExtrudeGeometry(sh, { depth: p, bevelEnabled: false, curveSegments: 24 }), xc, 0, 0);
    const ring = new T.Shape(); ring.absarc(0, 0, aw / 2 + .22, 0, Math.PI, false); ring.absarc(0, 0, aw / 2, Math.PI, 0, true);
    put("trim", new T.ExtrudeGeometry(ring, { depth: .08, bevelEnabled: false, curveSegments: 24 }), xc, ah - aw / 2, p);
    box("wood", aw, ah, .1, xc, ah / 2, .15); box("bronze", .05, ah - .3, .12, xc, ah / 2, .2);
    pilaster(x0 + .4, 0, 7.0, p); pilaster(x0 + w - .4, 0, 7.0, p); cornice(xc, 7.3, w + .2, p, true);
    for (let i = 0; i < 3; i++) box("curb", aw + 1.4 - i * .3, .16, .9 - i * .3, xc, .08 + i * .16, p + .45 - i * .15);
    box("white", w, F1, DEPTH - 3.4, xc, H2 + F1 / 2, -3.4 - (DEPTH - 3.4) / 2);
  }

  function cards(mat, cx, cy, cz, rx, ry, rz, n, size) {
    for (let i = 0; i < n; i++) { let u, v, w; do { u = Math.random() * 2 - 1; v = Math.random() * 2 - 1; w = Math.random() * 2 - 1; } while (u * u + v * v + w * w > 1); const sz = size * (.7 + Math.random() * .6);
      const ry2 = Math.random() * Math.PI, rx2 = (Math.random() - .5) * .9; put(mat, new T.PlaneGeometry(sz, sz), cx + u * rx, cy + v * ry, cz + w * rz, ry2, rx2); put(mat, new T.PlaneGeometry(sz, sz), cx + u * rx, cy + v * ry, cz + w * rz, ry2 + Math.PI / 2, -rx2); }
  }
  /* tapered, curved limb as a tube following a smooth curve */
  function limb(pts, r0, r1, seg = 8, rad = 7) {
    const c = new T.CatmullRomCurve3(pts), g = new T.TubeGeometry(c, seg, 1, rad, false), p = g.attributes.position;
    for (let i = 0; i <= seg; i++) { const ctr = c.getPointAt(i / seg), r = r0 + (r1 - r0) * Math.pow(i / seg, .9); for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; p.setXYZ(k, ctr.x + (p.getX(k) - ctr.x) * r, ctr.y + (p.getY(k) - ctr.y) * r, ctr.z + (p.getZ(k) - ctr.z) * r); } }
    g.computeVertexNormals(); put("jacBark", g, 0, 0, 0); return c;
  }
  function canopy(cx, cy, cz, rx, ry, rz, n, size, inner) { // mix of near-horizontal and upright cards so the crown reads from the street and from above
    for (let i = 0; i < n; i++) { let u, v, w; do { u = Math.random() * 2 - 1; v = Math.random() * 2 - 1; w = Math.random() * 2 - 1; } while (u * u + v * v + w * w > 1);
      const sz = size * (.75 + Math.random() * .5), ry2 = Math.random() * Math.PI, k = inner && v < 0 ? "jacBloomIn" : (Math.random() < .18 ? "jacFern" : "jacBloom"), X = cx + u * rx, Y = cy + v * ry, Z = cz + w * rz;
      put(k, new T.PlaneGeometry(sz, sz), X, Y, Z, ry2, -Math.PI / 2 + (Math.random() - .5) * 1.1);
      put(k, new T.PlaneGeometry(sz, sz * .8), X, Y, Z, ry2 + Math.PI / 2, (Math.random() - .5) * .5); }
  }
  function jacaranda(x, z, s) {
    // short trunk that forks low into 3–4 sinuous limbs, each splitting again; flowers gather at the branch tips into a wide umbrella crown
    const V3 = (a, b, c) => new T.Vector3(a, b, c), lean = Math.random() * 6.3, lx = Math.cos(lean) * .25 * s, lz = Math.sin(lean) * .25 * s;
    const fork = V3(x + lx, (1.6 + Math.random() * .5) * s, z + lz);
    limb([V3(x, -.05, z), V3(x + lx * .2, .7 * s, z + lz * .3), V3(x + lx * .7, 1.2 * s, z + lz * .6), fork], .19 * s, .13 * s, 6, 8);
    cyl("jacBark", .26 * s, .3 * s, .18 * s, x, .09 * s, z, 8); // root flare
    const n = 3 + (Math.random() < .5 ? 1 : 0), tips = [];
    for (let k = 0; k < n; k++) {
      const a = k / n * 6.3 + Math.random() * .7, dx = Math.cos(a), dz = Math.sin(a), spread = (1.9 + Math.random() * .7) * s, rise = (2.2 + Math.random() * .8) * s;
      const P = t => V3(fork.x + dx * spread * t + (Math.random() - .5) * .25 * s, fork.y + rise * Math.pow(t, .75), fork.z + dz * spread * t + (Math.random() - .5) * .25 * s);
      const pts = [fork.clone(), P(.3), P(.65), P(1)], c = limb(pts, .12 * s, .045 * s, 6, 6); tips.push(pts[3]);
      for (const t of [.45, .7]) { const o = c.getPointAt(t), sd = Math.random() < .5 ? 1 : -1, a2 = a + sd * (.6 + Math.random() * .5), L2 = (1.1 + Math.random() * .6) * s;
        const e = V3(o.x + Math.cos(a2) * L2, o.y + (.6 + Math.random() * .6) * s, o.z + Math.sin(a2) * L2); limb([o, V3((o.x + e.x) / 2, (o.y + e.y) / 2 + .15 * s, (o.z + e.z) / 2), e], .05 * s, .018 * s, 4, 4); tips.push(e); }
    }
    // the crown: clusters at every tip, a few filling the centre, slightly flattened
    tips.forEach(p => canopy(p.x, p.y + .25 * s, p.z, 1.05 * s, .5 * s, 1.05 * s, 6, 1.3 * s, true));
    canopy(fork.x, fork.y + rise0(s), fork.z, 1.6 * s, .5 * s, 1.6 * s, 6, 1.3 * s, true);
    // fallen petals on the ground
    put("jacPetals", new T.PlaneGeometry(7 * s, 7 * s), fork.x, .07, fork.z, Math.random() * 6.3, -Math.PI / 2);
  }
  const rise0 = s => 2.6 * s;
  function tree(kind, x, z, s = 1) {
    if (kind === "jac") { jacaranda(x, z, s); }
    else if (kind === "palm") { // date palm: ringed trunk, crown of feathered fronds, hanging dates
      const h = 6.2 * s; let y = 0; for (let i = 0; i < 14; i++) { cyl("trunk", .23 * s, .27 * s, h / 14 + .01, x, y + h / 28, z, 10); cyl("bark", .28 * s, .26 * s, .06, x, y + h / 14, z, 10); y += h / 14; }
      sph("bark", .4 * s, x, y + .1, z, 1, .8, 1, 10);
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2 + Math.random() * .2, tilt = i % 3 === 0 ? .2 : i % 3 === 1 ? .55 : .9; const g = new T.PlaneGeometry(.75 * s, 3.4 * s, 1, 10), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const t = (p.getY(j) + 1.7 * s) / (3.4 * s); p.setZ(j, -1.3 * s * t * t); } g.translate(0, 1.7 * s, 0); put("frond", g, x, y + .15, z, a, -Math.PI / 2 + tilt); }
      for (let i = 0; i < 5; i++) { const a = i * 1.25; for (let k = 0; k < 6; k++) sph("dates", .065 * s, x + Math.cos(a) * .42 * s + (Math.random() - .5) * .12, y - .35 * s - k * .07, z + Math.sin(a) * .42 * s + (Math.random() - .5) * .12, 1, 1.3, 1, 6); } }
    else if (kind === "cypress") { put("cypress", new T.ConeGeometry(.42 * s, 5 * s, 10), x, 2.7 * s, z); for (let k = 0; k < 10; k++) { const t = k / 9, r = .55 * s * (1 - t * .8); cards("cypressCard", x, (.6 + t * 4.4) * s, z, r * .6, .3 * s, r * .6, 3, (1.1 - t * .55) * s); } }
    else if (kind === "bush") { sph("bush", .5 * s, x, .45 * s, z, 1, .8, 1, 8); cards("bushCard", x, .55 * s, z, .45 * s, .3 * s, .45 * s, 5, .8 * s); }
  }
  // a neighbouring villa: white cube house with cornice, windows, garage, garden wall with gate, trees
  function villa(w, d, h, seed) {
    // a Tunisian family villa: rendered walls, shutters, balcony with ironwork, roof parapet with water tank, walled garden with bougainvillea
    const r = (() => { let x = seed * 7919 + 13; return () => (x = (x * 16807) % 2147483647) / 2147483647; })();
    const wall = ["rWhite", "rCream", "rSand", "rWhite", "rOchre", "rGrey", "rPink", "rCream"][seed % 8], sh = ["shBlue", "shWood", "shGreen", "shWhite", "shBlue"][Math.floor(r() * 5)];
    const fl = r() < .25 ? 3 : 2, F = 3.2, back = d + 1, setback = r() < .5 ? 2.2 : 0;
    box("lawn", w + 6, .05, 7.8, 0, .02, 1.45); box("drive", 3.2, .06, 4.8, -w / 2 + 2, .03, 1.5);
    // storeys
    for (let f = 0; f < fl; f++) {
      const top = f === fl - 1 && f > 0, ww = f === 2 ? w * .55 : w, dz = f >= 1 ? setback : 0, x0 = f === 2 ? w * .2 : 0, zf = -1 - dz;
      box(wall, ww, F, back - 1 - dz, x0, f * F + F / 2, zf - (back - 1 - dz) / 2);
      box("trim", ww + .25, .22, back - 1 - dz + .25, x0, (f + 1) * F + .02, zf - (back - 1 - dz) / 2);
      const n = Math.max(1, Math.floor(ww / 3.1));
      for (let i = 0; i < n; i++) { const x = x0 - ww / 2 + (i + .5) * ww / n; if (f === 0 && i === 0) continue; const wh = f === 0 ? 2.0 : 1.5, wy = f * F + (f === 0 ? .45 : .9), wd = f === 0 && i === n - 1 && n > 2 ? 1.6 : 1.1;
        windowAt(x, wy, wd, wh, zf, "frame"); box(sh, wd * .5, wh, .05, x - wd * .78, wy + wh / 2, zf + .05); box(sh, wd * .5, wh, .05, x + wd * .78, wy + wh / 2, zf + .05); }
      // back and side windows
      BASE_rot(() => { for (let i = 0; i < n; i++) windowAt(-ww / 2 + (i + .5) * ww / n, f * F + .9, 1.0, 1.4, 0, "frame"); }, x0, -back, 2);
      [-1, 1].forEach(sx => BASE_rot(() => windowAt(0, f * F + .9, .9, 1.3, 0, "frame"), x0 + sx * ww / 2, zf - (back - 1 - dz) / 2, sx));
      if (top || fl === 1) { /* roof parapet */ }
    }
    // entrance: arched door with a small canopy on two columns, garage on the left
    const ex = -w / 2 + 2; box("gate", 2.7, 2.4, .08, ex, 1.2, -.95); for (let k = 0; k < 6; k++) box("groove", 2.7, .03, .02, ex, .3 + k * .38, -.9);
    const dx = w * .15; box("wood", 1.1, 2.3, .08, dx, 1.15, -.95); box("trim", 1.5, .2, .12, dx, 2.45, -.93); cyl("trim", .5, .5, .1, dx, 2.35, -.95, 16, Math.PI / 2);
    if (r() < .6) { box("trim", 2.4, .14, 1.7, dx, 2.95, -.15); [-1, 1].forEach(k => cyl("trim", .09, .1, 2.9, dx + k * 1.05, 1.45, .6, 10)); }
    box("terra", .5, .5, .5, dx - 1, .25, -.6); box("terra", .5, .5, .5, dx + 1, .25, -.6); cards("bushCard", dx - 1, .75, -.6, .25, .2, .25, 2, .6); cards("bushCard", dx + 1, .75, -.6, .25, .2, .25, 2, .6);
    // balcony on the first floor with iron railing
    if (r() < .75) { const bw = Math.min(w * .5, 5), bx = w * .1, bz = -1 - setback; box("trim", bw, .18, 1.3, bx, F + .09, bz + .65); box("iron", bw, .05, .05, bx, F + 1.1, bz + 1.28); for (let q = -bw / 2; q <= bw / 2 + .01; q += .16) box("iron", .025, .92, .025, bx + q, F + .64, bz + 1.28); [-1, 1].forEach(k => { box("iron", .05, .05, 1.3, bx + k * bw / 2, F + 1.1, bz + .65); }); }
    // roof: parapet, stair cage, water tank, solar heater, sometimes a dish
    const rh = fl * F, rw = fl === 3 ? w : w, rz = -1 - setback - (back - 1 - setback) / 2, rd = back - 1 - setback, ry = (fl > 1 ? (fl - 1) : 1) * F;
    const top = fl * F; const tw = fl === 3 ? w * .55 : w, tx0 = fl === 3 ? w * .2 : 0;
    [[0, rd / 2], [0, -rd / 2]].forEach(([_, dz2]) => { box(wall, tw, .9, .2, tx0, top + .45, rz + dz2); box("trim", tw + .1, .08, .28, tx0, top + .94, rz + dz2); });
    [-1, 1].forEach(k => { box(wall, .2, .9, rd, tx0 + k * tw / 2, top + .45, rz); box("trim", .28, .08, rd + .1, tx0 + k * tw / 2, top + .94, rz); });
    if (fl === 2) { box(wall, 2.6, 2.4, 3, tx0 + tw / 2 - 2, top + 1.2, rz - rd / 2 + 2); box("trim", 2.9, .15, 3.3, tx0 + tw / 2 - 2, top + 2.45, rz - rd / 2 + 2); }
    cyl("iron", .04, .04, .9, tx0 - tw / 2 + 1.6, top + .45, rz, 6); cyl("tank", .55, .55, 1.4, tx0 - tw / 2 + 1.6, top + 1.5, rz, 14, 0, Math.PI / 2);
    if (r() < .6) { box("solar", 1.9, .06, 1.1, tx0, top + .9, rz + 1, 0, -.6); cyl("tank", .22, .22, 1.9, tx0, top + 1.4, rz + .6, 12, 0, Math.PI / 2); }
    if (r() < .4) sph("tank", .35, tx0 + tw / 2 - .8, top + 1.2, rz + rd / 2 - .8, 1, 1, .3, 10);
    // garden wall: low masonry with railing, or a full rendered wall; gate; bougainvillea spilling over
    const low = r() < .5; box(wall, w + 6, low ? 1 : 1.9, .25, 0, low ? .5 : .95, 3.9); box("trim", w + 6.2, .08, .35, 0, low ? 1.04 : 1.94, 3.9);
    if (low) { box("iron", w + 6, .04, .04, 0, 1.75, 3.9); for (let q = -w / 2 - 3; q <= w / 2 + 3; q += .18) box("iron", .022, .7, .022, q, 1.4, 3.9); }
    box("iron", 3.2, 1.9, .06, ex, .95, 4.05); box("iron", 1.1, 1.9, .06, dx, .95, 4.05);
    [-1, 1].forEach(k => { box(wall, .55, 2.2, .55, k * (w / 2 + 3), 1.1, 3.9); box("trim", .7, .1, .7, k * (w / 2 + 3), 2.22, 3.9); });
    const bq = r() < .7; if (bq) { const bx0 = -w / 2 + 4 + r() * (w - 4); cards("bougain", bx0, low ? 1.6 : 2.3, 3.7, 1.4, .6, .5, 7, 1.0); cards("bougain", bx0 + 1.6, low ? 1.2 : 1.9, 3.9, .9, .6, .4, 4, .9); }
    else for (let q = -w / 2 - 2.5; q < w / 2 + 2.5; q += .9) cards("bushCard", q, low ? 1.3 : 2.05, 3.6, .3, .2, .2, 1, .9);
    const tr = r(); if (tr < .35) oliveTree(w / 2 + 1.2, 2, .9); else if (tr < .6) tree("palm", w / 2 + 1.3, 2, .75); else if (tr < .8) tree("jac", w / 2 + 1, 2, .75); else tree("cypress", w / 2 + 1.6, 2.4, .8);
    if (r() < .5) tree("cypress", -w / 2 - 1.6, -1.5, .7);
  }
  function oliveTree(x, z, s) { // gnarled grey trunk, silvery rounded crown
    cyl("bark", .14 * s, .22 * s, 1.6 * s, x, .8 * s, z, 8); for (let i = 0; i < 3; i++) { const a = i * 2.1; cyl("bark", .06 * s, .1 * s, 1.3 * s, x + Math.cos(a) * .35 * s, 1.9 * s, z + Math.sin(a) * .35 * s, 6, Math.sin(a) * .5, -Math.cos(a) * .5); }
    for (let k = 0; k < 5; k++) cards("olive", x + (Math.random() - .5) * 1.6 * s, 2.7 * s + Math.random() * .8 * s, z + (Math.random() - .5) * 1.6 * s, .9 * s, .45 * s, .9 * s, 7, 1.1 * s);
  }
  /* public garden facing blocs F and G: local frame x along the street, z away from it (front edge at z=0) */
  function park(W, D) {
    box("lawn", W, .05, D, W / 2, .025, D / 2);
    // perimeter: low hedge with a painted iron fence, openings on the axes
    const cx = W / 2, cz = D / 2;
    [[0, W], [D, W]].forEach(([z]) => [[0.4, cx - 2.2], [cx + 2.2, W - .4]].forEach(([a, b]) => { box("hedge", b - a, .7, .6, (a + b) / 2, .35, z + (z ? -.4 : .4)); }));
    [0.4, W - .4].forEach(x => [[0.4, cz - 2], [cz + 2, D - .4]].forEach(([a, b]) => box("hedge", .6, .7, b - a, x, .35, (a + b) / 2)));
    // cross paths and a round plaza with a fountain
    box("gravel", W - 1, .06, 3.2, cx, .04, cz); box("gravel", 3.2, .06, D - 1, cx, .04, cz);
    cyl("gravel", 7.5, 7.5, .07, cx, .045, cz, 40); cyl("pave", 7.7, 7.7, .05, cx, .03, cz, 40);
    cyl("white", 3.4, 3.6, .55, cx, .3, cz, 32); cyl("water", 3.15, 3.15, .5, cx, .32, cz, 32); cyl("white", .55, .7, 1.2, cx, .9, cz, 16); cyl("white", 1.3, .9, .25, cx, 1.55, cz, 24); cyl("water", 1.15, 1.15, .1, cx, 1.65, cz, 24); cyl("white", .2, .3, .8, cx, 2, cz, 12); sph("white", .3, cx, 2.45, cz, 1, 1, 1, 12);
    // diagonal paths toward the corners
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => { const L2 = Math.hypot(cx, cz) - 8; const a = Math.atan2(sz * cz, sx * cx); box("gravel", L2, .055, 2.2, cx + Math.cos(a) * (8 + L2 / 2), .04, cz + Math.sin(a) * (8 + L2 / 2), -a); });
    // benches around the plaza, facing the fountain
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8, bx = cx + Math.cos(a) * 6.3, bz = cz + Math.sin(a) * 6.3, ry = -a + Math.PI / 2;
      const ca = Math.cos(a), sa = Math.sin(a); box("wood", 1.8, .06, .45, bx, .45, bz, ry); box("wood", 1.8, .4, .05, bx + ca * .24, .78, bz + sa * .24, ry, 0, 0);
      [-1, 1].forEach(k => box("iron", .06, .45, .5, bx - sa * k * .75, .22, bz + ca * k * .75, ry)); }
    // flower beds and planters along the main path
    [-1, 1].forEach(k => { for (let x = 3; x < cx - 9; x += 7) { box("curb", 4.4, .25, 1.8, x + 2, .12, cz + k * 3.1); cards("flowerBed", x + 2, .42, cz + k * 3.1, 1.9, .1, .6, 10, .55); } for (let x = cx + 9; x < W - 5; x += 7) { box("curb", 4.4, .25, 1.8, x + 2, .12, cz + k * 3.1); cards("flowerBed", x + 2, .42, cz + k * 3.1, 1.9, .1, .6, 10, .55); } });
    // trees: jacarandas along the front, palms on the axes, olives and cypresses in the quarters
    for (let x = 3; x < W - 2; x += 8) tree("jac", x, 2.6, .95 + Math.random() * .15);
    for (let x = 4; x < W - 2; x += 9) tree(Math.random() < .5 ? "jac" : "palm", x + 2, D - 2.8, .9);
    [-1, 1].forEach(k => { tree("palm", cx + k * 9.5, cz - 4, .95); tree("palm", cx + k * 9.5, cz + 4, .95); });
    [[.22, .3], [.78, .3], [.22, .72], [.78, .72], [.12, .5], [.88, .5]].forEach(([u, v], i) => { const x = W * u, z = D * v; if (i < 4) { oliveTree(x, z, 1.1); oliveTree(x + 3.5, z + 2, .9); } else tree("cypress", x, z, 1); });
    // playground in one quarter: rubber floor, slide, swings, see-saw
    const px = W * .82, pz = D * .27; box("rubber", 10, .06, 7, px, .04, pz); box("curb", 10.3, .12, .2, px, .06, pz - 3.55); box("curb", 10.3, .12, .2, px, .06, pz + 3.55);
    [[-1.5, -1], [-1.5, 1], [.5, -1], [.5, 1]].forEach(([a, b]) => cyl("playBlue", .08, .08, 2.2, px - 3 + a, 1.1, pz + b, 8)); box("playYellow", 2.4, .12, 2.4, px - 3.5, 1.5, pz); box("playRed", 2.6, .1, 2.6, px - 3.5, 2.3, pz, 0, 0, 0); box("playRed", 1.6, .9, .1, px - 3.5, 2.6, pz + 1.3, 0, 0, 0);
    box("steel", .9, .06, 3.2, px - 3.5, .85, pz - 2.4, 0, -.48); box("steel", .06, .3, 3.2, px - 3.9, 1, pz - 2.4, 0, -.48); box("steel", .06, .3, 3.2, px - 3.1, 1, pz - 2.4, 0, -.48);
    [-1.4, 1.4].forEach(a => { cyl("playYellow", .07, .07, 2.6, px + 2.2 + a, 1.25, pz - 1, 8, 0, a > 0 ? -.18 : .18); cyl("playYellow", .07, .07, 2.6, px + 2.2 + a, 1.25, pz + 1, 8, 0, a > 0 ? -.18 : .18); }); box("playYellow", 3.2, .1, .1, px + 2.2, 2.5, pz - 1); box("playYellow", 3.2, .1, .1, px + 2.2, 2.5, pz + 1);
    [-.6, .6].forEach(o => { box("iron", .02, 1.8, .02, px + 2.2 + o - .2, 1.55, pz); box("iron", .02, 1.8, .02, px + 2.2 + o + .2, 1.55, pz); box("playRed", .55, .05, .25, px + 2.2 + o, .62, pz); });
    box("playBlue", 3, .1, .3, px + 2.5, .45, pz + 2.6, 0, 0, .15); cyl("iron", .15, .2, .4, px + 2.5, .2, pz + 2.6, 8);
    // park lamps: tall lanterns along the paths (they light up at night)
    const lamp = (x, z) => { cyl("iron", .07, .1, 3.6, x, 1.8, z, 8); box("iron", .35, .05, .35, x, 3.62, z); cyl("lampGlow", .17, .12, .45, x, 3.88, z, 10); cyl("iron", .05, .24, .2, x, 4.2, z, 10); LAMPS.push(new T.Vector3(x, 3.85, z).applyMatrix4(BASE || new T.Matrix4())); };
    for (let x = 6; x < W - 3; x += 12) { if (Math.abs(x - cx) > 9) { lamp(x, cz - 2.1); lamp(x + 6, cz + 2.1); } }
    [-1, 1].forEach(k => lamp(cx + k * 8.6, cz + k * 8.6)); lamp(cx + 2.1, 6); lamp(cx - 2.1, D - 6);
    // a few rubbish bins and a drinking fountain
    for (let x = 10; x < W - 5; x += 18) cyl("shGreen", .25, .22, .8, x, .4, cz + 2.4, 10);
    cyl("pave", .3, .35, 1, cx + 2.6, .5, 2.4, 10);
  }

  function farTree(x, z, s) { cyl("trunk", .15 * s, .2 * s, 2.2 * s, x, 1.1 * s, z, 6); const k = Math.random() < .2 ? "jacFar" : Math.random() < .5 ? "farLeaf" : "farLeaf2"; for (let i = 0; i < 3; i++) sph(k, (1.5 + Math.random() * .9) * s, x + (Math.random() - .5) * 2 * s, (3.2 + Math.random() * 1.2) * s, z + (Math.random() - .5) * 2 * s, 1, .8, 1, 7); }
  const BLOCK_PARTS = { A: [["P", 7.5], ["B", 6.2, { balcony: true }], ["B", 6.2], ["P", 7.5]], D: [["P", 7.5], ["B", 6.2], ["A", 5.6], ["B", 6.2, { balcony: true }], ["P", 7.5]], E: [["P", 7.5], ["B", 6.2, { balcony: true }], ["G", 5.2], ["B", 6.2], ["P", 7.5]], H: [["P", 7.5], ["B", 6.2], ["B", 6.2, { balcony: true }], ["P", 7.5]],
    B: [["P", 7.5], ["B", 6.2, { balcony: true }], ["B", 6.2], ["P", 7.5]], C: [["P", 7.5], ["B", 6.2], ["A", 5.6], ["B", 6.2, { balcony: true }], ["P", 7.5]], F: [["P", 7.5], ["B", 6.2, { balcony: true }], ["G", 5.2], ["B", 6.2], ["P", 7.5]], G: [["P", 7.5], ["B", 6.2], ["B", 6.2, { balcony: true }], ["P", 7.5]] };
  const GAP = 4.5;
  function row(blocks) {
    // separate buildings (blocks) side by side, facade at z=0 facing +z
    const widths = blocks.map(b => BLOCK_PARTS[b].reduce((a, p) => a + p[1], 0)), L = widths.reduce((a, w) => a + w, 0) + GAP * (blocks.length - 1);
    const spans = [], gaps = []; let x = -L / 2;
    blocks.forEach((b, i) => {
      const x0 = x; BLOCK_PARTS[b].forEach(([t, w, o]) => { if (t === "P") pavilion(x, w); else if (t === "A") { arch(x, w); gaps.push([x + .3, x + w - .3]); } else if (t === "G") { body(x, w, { garage: true }); gaps.push([x + .3, x + w - .3]); } else body(x, w, o || {}); x += w; });
      spans.push({ b, start: x0 + L / 2, end: x + L / 2 });
      // gable ends: windows and corner pilasters on both sides of each block
      [[x0, -1], [x, 1]].forEach(([xe, s]) => { for (const zz of [-3.2, -7, -10.8]) { BASE_rot(() => { windowAt(0, .35, 1.2, 2.4, 0, "frame"); windowAt(0, 3.85, 1.15, 1.7, 0, "frame"); }, xe, zz, s); } });
      // back facade windows toward the inner courtyard
      for (let xx = x0 + 2; xx < x - 1.5; xx += 3.2) { BASE_rot(() => { windowAt(0, .9, 1.0, 1.4, 0); windowAt(0, 4.1, 1.0, 1.4, 0); }, xx, -DEPTH, 2); }
      if (i < blocks.length - 1) { gaps.push([x + .2, x + GAP - .2]); box("curb", GAP, .04, DEPTH, x + GAP / 2, .02, -DEPTH / 2); x += GAP; }
    });
    // front garden, hedge, sidewalk, street, opposite sidewalk
    box("lawn", L + 4, .05, 3.2, 0, .02, 1.6);
    let hx = -L / 2 - 6; [...gaps, [L / 2 + 6, L / 2 + 6]].forEach(([a2, b2]) => { if (a2 - hx > .2) { box("hedge", a2 - hx, 1.25, .65, (hx + a2) / 2, .62, 3.5); for (let q = hx + .4; q < a2 - .3; q += .8) cards("bushCard", q, 1.18, 3.5, .3, .08, .25, 1, .7); } hx = b2; });
    box("brick", L + 40, .12, 2.6, 0, .06, 5.1); box("curb", L + 40, .16, .22, 0, .08, 6.45);
    box("asphalt", L + 40, .05, 7.2, 0, .0, 10.15); for (let xl = -L / 2 - 18; xl < L / 2 + 18; xl += 4) box("line", 2, .06, .14, xl, .005, 10.15);
    box("curb", L + 40, .16, .22, 0, .08, 13.85); box("brick", L + 40, .12, 2.6, 0, .06, 15.2);
    for (let i = 0, xx = -L / 2 + 3; xx < L / 2; i++, xx += 9.2) { tree(i % 2 ? "palm" : "jac", xx, 5.0, .9 + Math.random() * .2); tree(i % 2 ? "jac" : "palm", xx + 4.6, 15.3, .85 + Math.random() * .2); if (i % 2 === 0) { cyl("lampPost", .05, .07, .9, xx + 4.6, .45, 5.9, 8); cyl("lampGlow", .09, .09, .18, xx + 4.6, .95, 5.9, 10); LAMPS.push(new T.Vector3(xx + 4.6, .95, 5.9).applyMatrix4(BASE || new T.Matrix4())); } }
    x = -L / 2; blocks.forEach(b => { BLOCK_PARTS[b].forEach(([t, w], k) => { if (t === "P") tree("cypress", x + (k ? w + .5 : -.5), 1.0, .9); else if (t === "B") { tree("bush", x + 1.2, 2.4, .9); tree("bush", x + w - 1.3, 2.5, 1); } x += w; }); x += GAP; });
    return { L, spans };
  }
  // place a local builder rotated to face ±x at a gable end
  function BASE_rot(fn, xe, z, s) { const keep = BASE; const m = new T.Matrix4().compose(new T.Vector3(xe, 0, z), new T.Quaternion().setFromEuler(new T.Euler(0, s * Math.PI / 2, 0)), new T.Vector3(1, 1, 1)); BASE = keep ? new T.Matrix4().multiplyMatrices(keep, m) : m; fn(); BASE = keep; }

  function car(color, suv) {
    const g = new T.Group(), body = new T.MeshStandardMaterial({ color, roughness: .25, metalness: .6 }), dark = M.glass, tyre = new T.MeshStandardMaterial({ color: 0x1a1a1a, roughness: .8 }), rim = new T.MeshStandardMaterial({ color: 0xcfd2d5, metalness: .9, roughness: .3 });
    const L = suv ? 4.9 : 4.7, W = suv ? 2.05 : 1.85, h = suv ? 1.0 : .7;
    const mk = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
    const RB = (w, hh, d, r) => T.RoundedBoxGeometry ? new T.RoundedBoxGeometry(w, hh, d, 3, r) : new T.BoxGeometry(w, hh, d);
    mk(RB(L, h, W, .18), body, 0, .35 + h / 2, 0);
    mk(RB(suv ? L * .62 : L * .52, suv ? .75 : .6, W - .12, .14), dark, suv ? -.15 : -.1, .35 + h + (suv ? .37 : .28), 0);
    mk(RB(suv ? L * .6 : L * .48, .08, W - .2, .03), body, suv ? -.15 : -.1, .35 + h + (suv ? .75 : .6), 0);
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => { const t = mk(new T.CylinderGeometry(.36, .36, .26, 20), tyre, a * L * .32, .36, b * (W / 2 - .08)); t.rotation.x = Math.PI / 2; const r = mk(new T.CylinderGeometry(.22, .22, .27, 14), rim, a * L * .32, .36, b * (W / 2 - .07)); r.rotation.x = Math.PI / 2; });
    [-1, 1].forEach(b => { mk(new T.BoxGeometry(.05, .12, .35), M.lampGlow, L / 2, .35 + h * .7, b * (W / 2 - .3)); mk(new T.BoxGeometry(.05, .1, .35), new T.MeshStandardMaterial({ color: 0xa01818, emissive: 0x400000 }), -L / 2, .35 + h * .75, b * (W / 2 - .3)); });
    if (suv) { const sp = mk(new T.CylinderGeometry(.4, .4, .25, 20), tyre, -L / 2 - .12, .35 + h * .7, 0); sp.rotation.z = Math.PI / 2; }
    return g;
  }

  /* sky dome: equirect canvas, horizon sits at ~47% of the canvas height (dome centre is 60 m below the camera) */
  const HZ = .47;
  function rnd(seed) { let x = seed; return () => (x = (x * 16807) % 2147483647) / 2147483647; }
  function cloud(g, x, y, s, r, lit, shade) { // a cumulus: many soft puffs, lit tops and shaded bases
    const n = 9 + Math.floor(r() * 10);
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
      const px = x + (r() - .5) * s * 2.2, py = y - Math.pow(r(), 1.6) * s * .55, pr = s * (.25 + r() * .4);
      const gr = g.createRadialGradient(px, py - pr * .25, 0, px, py, pr);
      if (pass === 0) { gr.addColorStop(0, shade(.55)); gr.addColorStop(1, shade(0)); g.fillStyle = gr; g.beginPath(); g.ellipse(px, py + pr * .25, pr * 1.25, pr * .55, 0, 0, 6.3); g.fill(); }
      else { gr.addColorStop(0, lit(.95)); gr.addColorStop(.55, lit(.55)); gr.addColorStop(1, lit(0)); g.fillStyle = gr; g.beginPath(); g.ellipse(px, py, pr * 1.3, pr * .7, 0, 0, 6.3); g.fill(); }
    }
  }
  function daySky() {
    return cv(2048, 1024, (g, w, h) => {
      const hz = h * HZ, gr = g.createLinearGradient(0, 0, 0, hz);
      gr.addColorStop(0, "#6f9fd2"); gr.addColorStop(.35, "#8db5df"); gr.addColorStop(.7, "#b9d2ea"); gr.addColorStop(.9, "#dbe6ee"); gr.addColorStop(1, "#ecefec");
      g.fillStyle = gr; g.fillRect(0, 0, w, hz); g.fillStyle = "#e8eef0"; g.fillRect(0, hz, w, h - hz);
      // warm glow toward the sun's azimuth
      const sx = w * .62, sg = g.createRadialGradient(sx, hz * .55, 0, sx, hz * .55, w * .22); sg.addColorStop(0, "rgba(255,246,226,.55)"); sg.addColorStop(1, "rgba(255,246,226,0)"); g.fillStyle = sg; g.fillRect(0, 0, w, hz);
      const r = rnd(7);
      // thin high cirrus streaks
      g.save(); for (let i = 0; i < 26; i++) { const x = r() * w, y = hz * (.12 + r() * .35), L = 120 + r() * 300; const c = g.createLinearGradient(x - L, y, x + L, y); c.addColorStop(0, "rgba(255,255,255,0)"); c.addColorStop(.5, `rgba(255,255,255,${.18 + r() * .2})`); c.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = c; g.beginPath(); g.ellipse(x, y, L, 3 + r() * 6, (r() - .5) * .08, 0, 6.3); g.fill(); } g.restore();
      // cumulus: big and sparse higher up, small and crowded near the horizon
      for (let i = 0; i < 30; i++) { const t = Math.pow(r(), .45), y = hz * (.42 + t * .52), s = 22 + (1 - t) * 70 + r() * 25; cloud(g, r() * w, y, s, r, a => `rgba(255,255,255,${a})`, a => `rgba(168,182,202,${a})`); }
      // haze band at the horizon
      const hb = g.createLinearGradient(0, hz - 70, 0, hz); hb.addColorStop(0, "rgba(232,238,240,0)"); hb.addColorStop(1, "rgba(232,238,240,.9)"); g.fillStyle = hb; g.fillRect(0, hz - 70, w, 70);
    });
  }
  function nightSky() {
    return cv(2048, 1024, (g, w, h) => {
      const hz = h * HZ, gr = g.createLinearGradient(0, 0, 0, hz);
      gr.addColorStop(0, "#03060f"); gr.addColorStop(.45, "#0a1430"); gr.addColorStop(.8, "#1a2a4e"); gr.addColorStop(.95, "#3a3d5a"); gr.addColorStop(1, "#5a4a52");
      g.fillStyle = gr; g.fillRect(0, 0, w, hz); g.fillStyle = "#1a1d2a"; g.fillRect(0, hz, w, h - hz);
      const r = rnd(11);
      // stars, fewer and fainter near the glowing horizon
      for (let i = 0; i < 2600; i++) { const y = Math.pow(r(), 1.4) * hz * .92, x = r() * w, a = (.25 + r() * .75) * (1 - y / hz) ** .7, rr = r() < .03 ? 1.6 : r() < .25 ? 1 : .6; g.fillStyle = `rgba(${230 + r() * 25},${232 + r() * 23},255,${a})`; g.beginPath(); g.arc(x, y, rr, 0, 6.3); g.fill(); }
      // faint milky band
      g.save(); g.translate(w * .3, hz * .4); g.rotate(-.35); const mb = g.createLinearGradient(0, -90, 0, 90); mb.addColorStop(0, "rgba(150,160,200,0)"); mb.addColorStop(.5, "rgba(150,160,200,.07)"); mb.addColorStop(1, "rgba(150,160,200,0)"); g.fillStyle = mb; g.fillRect(-600, -90, 1200, 180); g.restore();
      // a few dim clouds lit from below by the city
      for (let i = 0; i < 14; i++) cloud(g, r() * w, hz * (.6 + r() * .33), 30 + r() * 50, r, a => `rgba(70,74,104,${a * .55})`, a => `rgba(20,24,44,${a * .6})`);
      // moon with halo
      const mx = w * .3, my = hz * .42; const halo = g.createRadialGradient(mx, my, 0, mx, my, 160); halo.addColorStop(0, "rgba(220,228,255,.5)"); halo.addColorStop(.12, "rgba(200,212,250,.22)"); halo.addColorStop(1, "rgba(200,212,250,0)"); g.fillStyle = halo; g.fillRect(mx - 170, my - 170, 340, 340);
      g.fillStyle = "#f4f2e8"; g.beginPath(); g.arc(mx, my, 15, 0, 6.3); g.fill(); g.fillStyle = "rgba(190,188,176,.45)"; [[-4, -3, 4], [5, 4, 3], [2, -7, 2.4]].forEach(([dx, dy, rr]) => { g.beginPath(); g.arc(mx + dx, my + dy, rr, 0, 6.3); g.fill(); });
      // warm city glow at the horizon
      const cg = g.createLinearGradient(0, hz - 110, 0, hz); cg.addColorStop(0, "rgba(140,100,90,0)"); cg.addColorStop(1, "rgba(150,110,95,.55)"); g.fillStyle = cg; g.fillRect(0, hz - 110, w, 110);
    });
  }
  function sky(scene) {
    const mk = c => { const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
    const day = mk(daySky());
    const s = new T.Mesh(new T.SphereGeometry(600, 64, 32), new T.MeshBasicMaterial({ map: day, side: T.BackSide, fog: false })); s.position.y = -60; scene.add(s);
    let night = null; return { mesh: s, day, set(n) { if (n && !night) night = mk(nightSky()); s.material.map = n ? night : day; s.material.needsUpdate = true; } };
  }
  /* night: lit windows, glowing bollards with light pools, underwater pool light */
  function nightKit(scene) {
    const warm = tx(cv(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#ffd9a0"); gr.addColorStop(.5, "#ffb866"); gr.addColorStop(1, "#c9813e"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(120,70,30,.35)"; g.fillRect(0, 0, w * .16, h); g.fillRect(w * .84, 0, w * .16, h); }));
    const pool = new T.CanvasTexture(cv(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, "rgba(255,200,130,.6)"); gr.addColorStop(.3, "rgba(255,180,110,.22)"); gr.addColorStop(.65, "rgba(255,175,105,.06)"); gr.addColorStop(1, "rgba(255,170,100,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }));
    const halo = new T.CanvasTexture(cv(64, 64, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, "rgba(255,236,200,1)"); gr.addColorStop(.25, "rgba(255,210,150,.45)"); gr.addColorStop(1, "rgba(255,200,140,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }));
    const grp = new T.Group(); grp.visible = false; scene.add(grp);
    const poolMat = new T.MeshBasicMaterial({ map: pool, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const haloMat = new T.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false });
    const lights = [];
    LAMPS.forEach((p, i) => {
      const d = new T.Mesh(new T.PlaneGeometry(6, 6), poolMat); d.rotation.x = -Math.PI / 2; d.position.set(p.x, .09, p.z); grp.add(d);
      const sp = new T.Sprite(haloMat); sp.scale.set(1.3, 1.3, 1); sp.position.copy(p); grp.add(sp);
      if (i % 2 === 0) { const l = new T.PointLight(0xffb468, 0, 13, 2); l.position.set(p.x, p.y + .6, p.z); lights.push(l); }
    });
    // ——— architectural lighting, merged into a few meshes: wall washers up the facades, a warm line under the
    // cornices, a glow along the foot of the walls, uplit palms, glowing pools, street lamps, string lights over the patios
    const add = (mat) => { const list = []; return { list, put(g) { list.push(g.index ? g.toNonIndexed() : g); }, done() { if (!list.length) return; const m = new T.Mesh(T.BufferGeometryUtils.mergeBufferGeometries(list), mat); m.renderOrder = 3; m.frustumCulled = false; grp.add(m); } }; };
    // every glow fades out on all four sides, so a light plane never shows a hard rectangle edge
    const glowTex = (draw, w = 64, h = 128, top = true, sides = true) => { const t = new T.CanvasTexture(cv(w, h, (g, W, H) => { draw(g, W, H); g.globalCompositeOperation = "destination-in"; if (sides) { const gx = g.createLinearGradient(0, 0, W, 0); gx.addColorStop(0, "rgba(0,0,0,0)"); gx.addColorStop(.3, "rgba(0,0,0,1)"); gx.addColorStop(.7, "rgba(0,0,0,1)"); gx.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gx; g.fillRect(0, 0, W, H); } if (top) { const gy = g.createLinearGradient(0, 0, 0, H); gy.addColorStop(0, "rgba(0,0,0,0)"); gy.addColorStop(.45, "rgba(0,0,0,1)"); gy.addColorStop(1, "rgba(0,0,0,1)"); g.fillStyle = gy; g.fillRect(0, 0, W, H); } g.globalCompositeOperation = "source-over"; })); return t; };
    const washT = glowTex((g, w, h) => { const gr = g.createRadialGradient(w / 2, h, 0, w / 2, h, h); gr.addColorStop(0, MODEL ? "rgba(255,200,135,.34)" : "rgba(255,206,140,.5)"); gr.addColorStop(.35, MODEL ? "rgba(255,190,120,.1)" : "rgba(255,190,120,.18)"); gr.addColorStop(1, "rgba(255,180,110,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    const lineT = glowTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(255,210,150,0)"); gr.addColorStop(.5, "rgba(255,214,160,1)"); gr.addColorStop(1, "rgba(255,210,150,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 4, 32, false, false);
    const footT = glowTex((g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, MODEL ? "rgba(255,196,130,.16)" : "rgba(255,196,130,.35)"); gr.addColorStop(1, "rgba(255,190,120,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 4, 64, false, false);
    const palmT = glowTex((g, w, h) => { const gr = g.createRadialGradient(w / 2, h, 0, w / 2, h, h * 1.05); gr.addColorStop(0, "rgba(255,226,170,.45)"); gr.addColorStop(.5, "rgba(255,200,130,.12)"); gr.addColorStop(1, "rgba(255,190,120,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 32, 128);
    const poolT = glowTex((g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, "rgba(90,220,255,.75)"); gr.addColorStop(.6, "rgba(60,190,240,.25)"); gr.addColorStop(1, "rgba(40,170,230,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 64, 64, false);
    const am = (map) => new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
    const wash = add(am(washT)), cornice = add(am(lineT)), foot = add(am(footT)), palms = add(am(palmT)), pools = add(am(poolT)), streetPool = add(poolMat);
    const quad = (w, h, m4) => { const g = new T.PlaneGeometry(w, h); g.applyMatrix4(m4); return g; };
    const mat4 = (x, y, z, rx = 0, ry = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, 0)), new T.Vector3(1, 1, 1));
    WINGS.forEach(([cx, cz, ry, len, parts]) => {
      if (MODEL) parts = layModel(len);
      const W = mat4(cx, 0, cz, 0, ry); let x = -len / 2;
      parts.forEach(([t, w]) => {
        const pav = t === "P", zf = pav ? .66 : .06, H = pav ? 9.9 : 6.6;
        // washers on the piers: two per pavilion, one per bay
        (pav ? [x + .45, x + w - .45] : (MODEL ? [] : [x + .2])).forEach(px => wash.put(quad(MODEL ? 3.2 : 2.4, MODEL ? H * .6 : H * .9, mat4(px, MODEL ? H * .3 : H * .45, zf + (MODEL ? .12 : 0)).premultiply(W))));
        if (!MODEL) cornice.put(quad(w, .16, mat4(x + w / 2, H - .32, zf + .1).premultiply(W)));
        foot.put(quad(w, 2.6, mat4(x + w / 2, .1, zf + 1.3, Math.PI / 2).premultiply(W)));
        x += w;
      });
    });
    // palms along the plot wall and the street: crossed glow planes rising from the foot of the trunk
    PALMS.forEach(([x, z]) => { streetPool.put(quad(2.6, 2.6, mat4(x, .1, z, -Math.PI / 2))); });
    STREETTREES.forEach(([x, z]) => streetPool.put(quad(3.2, 3.2, mat4(x, .1, z, -Math.PI / 2))));
    // pools glowing from inside
    POOLS
      .forEach(([x, z, w, d]) => pools.put(quad(w + 2.5, d + 2.5, mat4(x, .3, z, -Math.PI / 2))));
    // street lamps: light pools on the road and a halo at each head
    STREET.forEach(p => streetPool.put(quad(12, 12, mat4(p.x, .09, p.z, -Math.PI / 2))));
    [wash, cornice, foot, palms, pools, streetPool].forEach(b => b.done());
    // halos (lamp heads) and festoon bulbs over the patios, as one set of points
    const pts = [];
    STREET.forEach(p => pts.push(p.x, p.y - .1, p.z));
    for (const [z0, z1] of [[-33, -20.4], [20.4, 33]]) for (let k = 0; k < 5; k++) {
      const zs = z0 + (k + .5) * (z1 - z0) / 5, za = zs + ((k % 2) ? 1.2 : -1.2);
      for (let i = 0; i <= 40; i++) { const t = i / 40, x = -5.1 + 10.2 * t, y = 3.6 - Math.sin(Math.PI * t) * .6, z = zs + (za - zs) * Math.sin(Math.PI * t); pts.push(x, y, z); }
    }
    const pg = new T.BufferGeometry(); pg.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    const bulbs = new T.Points(pg, new T.PointsMaterial({ map: halo, size: 1.1, sizeAttenuation: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, color: 0xffd9a8 }));
    bulbs.renderOrder = 4; grp.add(bulbs);
    // festoon poles at the corners of the patio lawns
    for (const [z0, z1] of [[-33, -20.4], [20.4, 33]]) for (let k = 0; k < 5; k++) for (const sx of [-1, 1]) { const zs = z0 + (k + .5) * (z1 - z0) / 5; const pole = new T.Mesh(new T.CylinderGeometry(.04, .05, 3.7, 6), M.lampPost); pole.position.set(sx * 5.1, 1.85, zs); grp.add(pole); }
    const keep = { glass: { e: M.glass.emissive.getHex(), m: M.glass.emissiveMap, i: M.glass.emissiveIntensity }, glow: M.lampGlow.emissiveIntensity, water: M.water.emissive.getHex() };
    return {
      set(n) {
        grp.visible = n;
        lights.forEach(l => { if (n && !l.parent) scene.add(l); if (!n && l.parent) scene.remove(l); l.intensity = n ? 2.2 : 0; });
        if (n) { M.glass.emissive.setHex(0xffffff); M.glass.emissiveMap = warm; M.glass.emissiveIntensity = .9; M.lampGlow.emissiveIntensity = 3; M.water.emissive.setHex(0x0f6f96); }
        else { M.glass.emissive.setHex(keep.glass.e); M.glass.emissiveMap = keep.glass.m; M.glass.emissiveIntensity = keep.glass.i; M.lampGlow.emissiveIntensity = keep.glow; M.water.emissive.setHex(keep.water); }
        [M.glass, M.lampGlow, M.water].forEach(m => m.needsUpdate = true);
      }
    };
  }

  /* photographic facades: the promoter's own elevations (street side 444, entrance side 04), cut out of their sky
     and laid over the outer facades of the ring, in tiles for sharpness. The west side follows the plan: the two
     arched entrances and the car-park ramp sit where the plan puts them. At night each facade swaps to a baked
     night version (moonlit plaster, lit window panes, light spilling round them, garden lights at the foot). */
  function photoFacades(scene, OX, OZ) {
    const ld = new T.TextureLoader(), grp = new T.Group(); scene.add(grp);
    const H = 576 / 56, aniso = 16, cache = {};
    const tex = n => { if (cache[n]) return cache[n]; const t = ld.load(SRC + "img/facade/" + n + ".webp"); t.encoding = T.sRGBEncoding; t.anisotropy = aniso; return (cache[n] = t); };
    const mats = [], sides = [];
    const side = (name, n, x, z, ry, len, flip) => {
      const w = new T.Group(); w.position.set(x, 0, z); w.rotation.y = ry; grp.add(w);
      const S = { w, ms: [], c: new T.Vector3(x, 5, z), nrm: new T.Vector3(Math.sin(ry), 0, Math.cos(ry)) }; sides.push(S);
      const tw = len / n;
      for (let i = 0; i < n; i++) {
        const t = flip ? n - 1 - i : i, g = new T.PlaneGeometry(tw + .02, H);
        // the street elevation ends 1.6 m short of its frame on one side: stretch that tile to the corner
        const su = name === "north" && t === 1 ? .964 : 1, uv = g.attributes.uv;
        for (let j = 0; j < uv.count; j++) { const u = uv.getX(j) * su; uv.setX(j, flip ? 1 - u : u); }
        const m = new T.MeshBasicMaterial({ map: tex(name + t), alphaTest: .5, toneMapped: false });
        m.userData.n = name + t; mats.push(m); S.ms.push(m);
        const me = new T.Mesh(g, m); me.position.set(-len / 2 + tw * (i + .5), 1.2 + H / 2, .03); w.add(me);
      }
      // the photo stops at the top of the hedges; a real hedge runs along the foot of the facade
      const hedge = new T.Mesh(new T.BoxGeometry(len, 1.4, .8), M.hedge); hedge.position.set(0, .7, .45); hedge.castShadow = hedge.receiveShadow = true; const wh = new T.Group(); wh.position.copy(w.position); wh.rotation.y = ry; wh.add(hedge); grp.add(wh);
    };
    const PI = Math.PI;
    // the street facades run the full width, corner to corner, so they meet the side facades with no gap
    side("north", 2, 0, -OZ, PI, 2 * OX + .1, false); side("north", 2, 0, OZ, 0, 2 * OX + .1, true);
    side("west", 4, -OX, 0, -PI / 2, 2 * OZ, false); side("east", 4, OX, 0, PI / 2, 2 * OZ, true);
    let night = false; const v = new T.Vector3(), ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    return {
      // a photo facade only reads right seen from the front: whole sides switch, from the camera's heading,
      // between the photo (frontal views) and the 3D model (angled views), so nothing is ever half and half
      update() {},
      set(n) { if (n === night) return; night = n; mats.forEach(m => { const old = m.map; m.map = tex(m.userData.n + (n ? "_night" : "")); m.needsUpdate = true; old.dispose(); }); } };
  }
  /* the residence itself, modelled in Blender from the promoter's renders and plan (pilasters, cornices, attics,
     recessed bronze windows, terraces with pergolas, balconies) and exported as one compressed glTF. Its
     materials are set here so they sit in the site's light; at night the rooms and the LED lines light up. */
  const MODEL = true;
  // the Blender model's rhythm (kit.py facade()): wide end pavilions, pergola bays of 5.4 m between attic pavilions
  function layModel(len) {
    if (len < 16) return [["P", len]];
    const rest = len - 16, n = Math.max(1, Math.round((rest - 5.4) / 12)), pw = 6.6 + (rest - 5.4 * (n + 1) - 6.6 * n) / n, out = [["P", 8]];
    for (let i = 0; i < n; i++) out.push(["B", 5.4], ["P", pw]);
    out.push(["B", 5.4], ["P", 8]); return out;
  }
  function residenceModel(scene) {
    const P = (o) => new T.MeshStandardMaterial(o);
    const MM = {
      plaster: P({ color: 0xc6bfb1, roughness: .92 }), trim: P({ color: 0xd4cdbf, roughness: .8 }), groove: P({ color: 0xa8a399, roughness: .95 }),
      frame: P({ color: 0x1e1b17, roughness: .38, metalness: .55 }), glass: P({ color: 0x12191e, roughness: .04, metalness: .9, transparent: true, opacity: .62, envMapIntensity: 1.3 }),
      interior: P({ color: 0x2c2823, roughness: 1, emissive: 0xff8f33, emissiveIntensity: 0 }), led: P({ color: 0xf3efe6, roughness: .6, emissive: 0xffd6a3, emissiveIntensity: 0 }),
      rail: P({ color: 0xa9c4c4, roughness: .05, metalness: .2, transparent: true, opacity: .28, depthWrite: false }), roof: P({ color: 0xbdb8af, roughness: .95 }),
      deck: P({ color: 0x6e4c33, roughness: .75 }), soil: P({ color: 0x3b2b1d, roughness: 1 }),
      void: P({ color: 0x050505, roughness: 1 }), gate: P({ color: 0x7d8f7c, roughness: .6, metalness: .1 }), door: P({ color: 0x2a1a10, roughness: .45 }),
      plant: P({ color: 0x2f5a1c, roughness: .85, flatShading: true }), leafy: P({ color: 0x4f7d26, roughness: .8, side: T.DoubleSide }),
    };
    let night = false; const grp = new T.Group(); grp.name = "residence"; scene.add(grp);
    // one random number per window (connected piece of the "interior" mesh)
    function roomIds(g) {
      const n = g.attributes.position.count, P = new Int32Array(n).map((_, i) => i), f = (i) => { while (P[i] !== i) { P[i] = P[P[i]]; i = P[i]; } return i; };
      const ix = g.index ? g.index.array : null, tri = ix ? ix.length : n;
      for (let t = 0; t < tri; t += 3) { const a = f(ix ? ix[t] : t), b = f(ix ? ix[t + 1] : t + 1), c = f(ix ? ix[t + 2] : t + 2); P[b] = a; P[f(c)] = a; }
      const r = new Float32Array(n); for (let i = 0; i < n; i++) { const k = f(i); r[i] = (Math.sin(k * 12.9898) * 43758.5453) % 1; if (r[i] < 0) r[i] += 1; }
      g.setAttribute("rnd", new T.BufferAttribute(r, 1));
    }
    MM.interior.onBeforeCompile = (sh) => {
      sh.vertexShader = "attribute float rnd;\nvarying float vRnd;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvRnd = rnd;");
      sh.fragmentShader = "varying float vRnd;\n" + sh.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        float on = step(.32, vRnd); float lv = fract(vRnd * 17.31);
        totalEmissiveRadiance *= on * (.35 + .85 * lv) * mix(vec3(1., .78, .55), vec3(1., .93, .82), fract(vRnd * 5.7));`);
    };
    Object.values(MM).forEach(m => { if (m.metalness < .5) m.envMapIntensity = .35; });
    const apply = () => { MM.glass.opacity = night ? .3 : .62; MM.interior.emissiveIntensity = night ? 1.7 : 0; MM.interior.color.setHex(night ? 0x1d1a17 : 0x2c2823); MM.led.emissiveIntensity = night ? .12 : 0; MM.plaster.color.setHex(night ? 0xb9b2a6 : 0xc6bfb1); };
    try {
      const L = new T.GLTFLoader();
      if (T.DRACOLoader) { const d = new T.DRACOLoader(); d.setDecoderPath(SRC + "lib/draco/"); L.setDRACOLoader(d); }
      L.load(SRC + "models/residence.glb?v=6", (g) => {
        g.scene.traverse((o) => { if (!o.isMesh) return; const k = (o.material && o.material.name) || o.name.replace(/^residence_/, ""); if (MM[k]) o.material = MM[k];
          if (k === "interior") roomIds(o.geometry);
          o.castShadow = !["glass", "rail", "interior", "led"].includes(k); o.receiveShadow = true; });
        grp.add(g.scene); apply();
      });
    } catch (e) { console.warn("residence model", e); }
    return { set(n) { night = n; apply(); }, update() {} };
  }

  function build(THREE, scene, info) {
    T = THREE; mats(); BAG = {}; BASE = null; LAMPS = []; WINGS = []; STREET = []; POOLS = []; PALMS = []; STREETTREES = [];
    const hits = [];
    /* Layout traced from the promoter's ground plan (masse plan): eight blocs joined in a closed ring around a
       central garden spine — two "patio jardin" courts and a middle lawn, with steps between them — private
       gardens with pools all round the outside, palms along the plot wall, the street (RUE) to the north and the
       entrances and car-park ramp on the west side. x = east, z = south, metres. */
    const OX = 21.6, OZ = 51.9, IX = 7.76, IZ = 38.3;   // measured on the PLAN COMMERCIAL GENERAL, scaled from its room dimensions (0.0946 m per plan pixel)
    const lay = (len) => { const parts = []; if (len < 16) { parts.push(["P", len]); return parts; } const n = Math.max(1, Math.round((len - 15) / 6.2)), w = (len - 15) / n; parts.push(["P", 7.5]); for (let i = 0; i < n; i++) parts.push(["B", w, { balcony: i % 3 === 1 }]); parts.push(["P", 7.5]); return parts; };
    // a straight facade run: centre (cx, cz), facing direction ry (0 = faces +z), length len
    const wing = (cx, cz, ry, len) => { WINGS.push([cx, cz, ry, len, lay(len)]); if (MODEL) return; BASE = new T.Matrix4().compose(new T.Vector3(cx, 0, cz), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(1, 1, 1)); let x = -len / 2; lay(len).forEach(([t, w, o]) => { if (t === "P") pavilion(x, w); else body(x, w, o || {}); x += w; }); BASE = null; };
    const PI = Math.PI;
    // outer facades
    if (!MODEL) [[-OX, 0, -PI / 2, 2 * OZ], [OX, 0, PI / 2, 2 * OZ], [0, -OZ, PI, 2 * OX - 4], [0, OZ, 0, 2 * OX - 4]].forEach(([cx, cz, ry, len]) => {
      BASE = new T.Matrix4().compose(new T.Vector3(cx, 0, cz), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(1, 1, 1));
      box("white", len, 10.4, DEPTH, 0, 5.2, -DEPTH / 2); box("trim", len + .1, .3, DEPTH + .1, 0, 10.55, -DEPTH / 2); box("roof", len - .4, .03, DEPTH - .4, 0, 10.71, -DEPTH / 2);
      BASE = null; });
    // facades on the inner courts
    wing(-IX, 0, PI / 2, 2 * IZ); wing(IX, 0, -PI / 2, 2 * IZ);
    wing(0, -IZ, 0, 2 * IX); wing(0, IZ, PI, 2 * IX);
    // the two wings that step into the garden on each side (the narrow passage with steps between them)
    // the four centre blocks standing into the court (D-x-2, E-x-2, C-x-2, F-x-2)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { wing(sx * 4.9, sz * 21.2, -sx * PI / 2, 20.8); wing(sx * 10.45, sz * 31.6, sz > 0 ? 0 : PI, 11.1); wing(sx * 10.45, sz * 10.8, sz > 0 ? PI : 0, 11.1); }
    // grounds: the plot as drawn on the plan, a quadrilateral. West edge straight (entrances), south edge
    // straight, the street (RUE) edge to the north and the east edge both slanted, a cut corner at north-east.
    const NZ = x => -58.55 + .1 * x, EX = z => 26.49 + .039 * z, TN = -Math.atan(.1), TE = Math.atan(.039);
    const WX0 = -25.86, WZ1 = 56.76, WZ0 = NZ(WX0), WX1 = EX(WZ1);
    const LOT = [[WX0, WZ0], [22.8, NZ(22.8)], [EX(-54.6), -54.6], [WX1, WZ1], [WX0, WZ1]];
    const under = (fn, x, z, ry) => { const keep = BASE; BASE = new T.Matrix4().compose(new T.Vector3(x, 0, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(1, 1, 1)); fn(); BASE = keep; };
    const toWorld = (x, z, ox, oz, ry) => [ox + x * Math.cos(ry) + z * Math.sin(ry), oz - x * Math.sin(ry) + z * Math.cos(ry)];
    box("ground", 2400, .02, 2400, 0, -.04, 0);
    { const sh = new T.Shape(); LOT.forEach(([x, z], i) => i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)); const g = new T.ShapeGeometry(sh), uv = g.attributes.uv, ps = g.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (ps.getX(i) - WX0) / 55, (ps.getY(i) + WZ1) / 118);
      put("lawn", g, 0, -.005, 0, 0, -Math.PI / 2); }
    // —— the central garden spine
    box("pave", 2.9, .04, 76, 0, .01, 0);
    for (const [z0, z1] of [[-33, -20.4], [20.4, 33]]) {
      const zc = (z0 + z1) / 2, d = z1 - z0;
      box("pave", 10.7, .04, d + 3, 0, .012, zc); box("lawn", 7.8, .05, d, 0, .03, zc);
      box("lawn", 3.1, .05, d - 2, -6.3, .03, zc); box("lawn", 3.1, .05, d - 2, 6.3, .03, zc);
      box("curb", 7.95, .12, .15, 0, .06, z0); box("curb", 7.95, .12, .15, 0, .06, z1);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { tree(sz < 0 ? "jac" : "palm", sx * 6.3, zc + sz * (d / 2 - 2), .6); cyl("lampPost", .05, .07, .9, sx * 5.1, .45, zc + sz * (d / 2 + .9), 8); cyl("lampGlow", .09, .09, .18, sx * 5.1, .95, zc + sz * (d / 2 + .9), 10); LAMPS.push(new T.Vector3(sx * 5.1, .95, zc + sz * (d / 2 + .9))); }
      for (const sz of [-1, 1]) { box("wood", 1.6, .08, .45, -2.2, .45, zc + sz * 2.4); box("wood", 1.6, .08, .45, 2.2, .45, zc + sz * 2.4); }
    }
    // middle lawn between the centre blocks, with four square planters
    box("lawn", 15.5, .05, 10.2, 0, .03, 0); box("pave", 2.9, .05, 10.2, 0, .035, 0); box("pave", 15.5, .05, .7, 0, .036, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { box("curb", 1.2, .45, 1.2, sx * 4.4, .22, sz * 3.1); tree("bush", sx * 4.4, sz * 3.1, .7); }
    // steps in the two passages between the centre blocks
    for (const zc of [-10.2, 10.2]) for (let k = 0; k < 6; k++) box("pave", 2.9, .16 * (k + 1), .45, 0, .08 * (k + 1), zc - 1.35 + k * .45);
    // —— plot boundary: low white wall with a coping and a clipped hedge on top
    const bound = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ry = -Math.atan2(z1 - z0, x1 - x0);
      box("white", L, .55, .3, cx, .275, cz, ry); box("curb", L + .1, .07, .4, cx, .585, cz, ry); box("hedge", L, 1.1, .6, cx, 1.16, cz, ry); };
    for (let i = 0; i < 4; i++) bound(...LOT[i], ...LOT[i + 1]);
    [[WZ0, -26.9], [-22.9, -3.4], [3.4, 22.9], [26.9, WZ1]].forEach(([a, b]) => bound(WX0, a, WX0, b));
    // private pools, as placed on the plan (the ones along the street and the east edge follow the slant)
    const pool = (x, z, w, d, ry = 0) => { POOLS.push([x, z, w, d, ry]); box("deck", w + 1.2, .06, d + 1.2, x, .02, z, ry); box("curb", w + .45, .14, d + .45, x, .06, z, ry); box("water", w, .15, d, x, .12, z, ry); };
    [[-16.6, -57.43, 8.25], [-5.77, -56.27, 5.14], [5.97, -55.06, 5.14], [17.03, -54.28, 8.15]].forEach(([x, z, w]) => pool(x, z, w, 3, TN));
    [[-16.6, 8.25], [-5.77, 5.14], [5.92, 5.14], [17.03, 8.15]].forEach(([x, w]) => pool(x, 54.48, w, 3));
    [[25.93, 32.53], [25.3, 21], [23.79, -21.27], [23.36, -33.06]].forEach(([x, z]) => pool(x, z, 2.86, 5.1, TE));
    // hedges between the private gardens, at the lines drawn on the plan
    const hedge = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0); box("hedge", L, 1.2, .5, (x0 + x1) / 2, .6, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0)); };
    for (const z of [0, 10.96, -10.96, 26.83, -26.83, 42.25, -42.25]) hedge(OX + .2, z, EX(z) - .3, z);
    for (const x of [-8.5, 0, 8.5]) { hedge(x, OZ + .2, x, WZ1 - .3); hedge(x, -OZ - .2, x, NZ(x) + .3); }
    for (const z of [42.2, -42.2]) hedge(WX0 + .3, z, -OX - .2, z);
    for (const z of [22.6, 27.2, -22.6, -27.2]) hedge(WX0 + .3, z, -OX - 1.2, z);   // the two entrance paths
    // palms along the plot wall, kept clear of the pools
    const clear = (x, z) => POOLS.every(([px, pz, w, d]) => Math.abs(x - px) > w / 2 + 1.1 || Math.abs(z - pz) > d / 2 + 1.1);
    const palm = (x, z) => { if (clear(x, z)) { tree("palm", x, z, .8); PALMS.push([x, z]); } };
    for (let x = WX0 + 2; x < 21; x += 6.2) { palm(x, NZ(x) + 1.3); palm(x + 3, WZ1 - 1.3); }
    for (let z = -50; z < 54; z += 7) { palm(EX(z) - 1.3, z); if (Math.abs(z) > 5.5 && Math.abs(Math.abs(z) - 24.9) > 4) palm(WX0 + 1.3, z); }
    // west side: two pedestrian entrances (paths to the arched passages) and the car-park ramp between them
    for (const z of [-24.9, 24.9]) { box("pave", 4.3, .05, 4.2, -23.73, .02, z); for (let k = 0; k < 4; k++) box("pave", 1, .15 * (k + 1), 4, WX0 - 2 + k, .075 * (k + 1), z); box("gate", .1, 2.2, 3, WX0, 1.1, z); box("trim", .5, 2.6, .5, WX0, 1.3, z - 1.8); box("trim", .5, 2.6, .5, WX0, 1.3, z + 1.8); }
    box("asphalt", 4.6, .05, 6.6, -23.6, .045, 0); box("curb", 4.6, .12, .25, -23.6, .06, -3.3); box("curb", 4.6, .12, .25, -23.6, .06, 3.3); box("white", 4.4, .9, .25, -23.7, .2, -3.45); box("white", 4.4, .9, .25, -23.7, .2, 3.45);
    // street lamps (their light positions are taken in world space, so they also work inside a slanted frame)
    const slamp = (x, z, ax) => { cyl("lampPost", .07, .1, 5.6, x, 2.8, z, 8); box("lampPost", ax ? 1.2 : .1, .08, ax ? .1 : 1.2, x + (ax ? .55 : 0), 5.6, z + (ax ? 0 : .55)); box("lampGlow", ax ? .5 : .22, .08, ax ? .22 : .5, x + (ax ? 1 : 0), 5.52, z + (ax ? 0 : 1)); const v = new T.Vector3(x + (ax ? 1 : 0), 5.45, z + (ax ? 0 : 1)); if (BASE) v.applyMatrix4(BASE); STREET.push(v); };
    // —— the street (RUE) along the slanted north edge: pavement, road, far pavement, trees and lamps
    let seed = 1;
    const V = (cx, cz, rot) => { const w = 12 + (seed * 7 % 5), d = 10 + (seed % 3); BASE_rot(() => villa(w, d, 6.6, seed++), cx, cz, rot); };
    under(() => {
      box("asphalt", 300, .05, 10, 0, 0, -9); box("brick", 300, .12, 3, 0, .06, -2.5); box("curb", 300, .16, .22, 0, .08, -4.1); box("curb", 300, .16, .22, 0, .08, -13.9); box("brick", 300, .12, 3, 0, .06, -15.5);
      for (let xl = -150; xl < 150; xl += 4) box("line", 2, .06, .14, xl, .005, -9);
      for (let x = -121; x < 130; x += 11) { tree(x % 22 ? "jac" : "palm", x, -2.3, .85); const [wx, wz] = toWorld(x, -2.3, 0, NZ(0), TN); STREETTREES.push([wx, wz]); }
      for (let x = -132; x <= 132; x += 24) slamp(x, -15.9, false);
      for (let x = -70; x <= 70; x += 21) V(x, -30, 0);
    }, 0, NZ(0), TN);
    // a side street along the west edge (entrances), and quieter roads east and south
    box("asphalt", 9, .05, 170, WX0 - 10, 0, 0); box("brick", 3, .12, 170, WX0 - 3.5, .06, 0);
    for (let z = -60; z <= 60; z += 20) slamp(WX0 - 15.2, z, true);
    for (let z = -55; z <= 55; z += 21) V(WX0 - 30, z, 1);
    under(() => { box("asphalt", 9, .05, 170, 10, 0, 0); for (let z = -50; z <= 50; z += 21) V(30, z, -1); }, EX(0), 0, TE);
    box("asphalt", 110, .05, 9, 0, 0, WZ1 + 10);
    for (let x = -40; x <= 40; x += 21) V(x, WZ1 + 30, 2);
    for (let gx = -260; gx <= 260; gx += 23) for (let gz = -290; gz <= 290; gz += 23) {
      if (Math.abs(gx) < 62 && Math.abs(gz) < 95) continue; if (Math.hypot(gx / 1.05, gz / 1.15) > 320) continue; if (Math.random() < .2) { for (let q = 0; q < 3; q++) farTree(gx + (Math.random() - .5) * 14, gz + (Math.random() - .5) * 14, .8 + Math.random() * .5); continue; }
      const k = ["fhW", "fhC", "fhW", "fhS", "fhG"][Math.floor(Math.random() * 5)], w = 9 + Math.random() * 6, d = 9 + Math.random() * 4, h = Math.random() < .3 ? 9.6 : 6.4, x = gx + (Math.random() - .5) * 4, z = gz + (Math.random() - .5) * 4;
      box(k, w, h, d, x, h / 2, z); box("roof", w + .1, .12, d + .1, x, h + .06, z); box("trim", w + .3, .5, .2, x, h + .3, z - d / 2); box("trim", w + .3, .5, .2, x, h + .3, z + d / 2); box("trim", .2, .5, d, x - w / 2, h + .3, z); box("trim", .2, .5, d, x + w / 2, h + .3, z);
      if (Math.random() < .6) cyl("tank", .5, .5, 1.3, x - w / 4, h + .9, z, 8, 0, Math.PI / 2);
      if (Math.random() < .55) farTree(x + w / 2 + 3, z + (Math.random() - .5) * 8, .7 + Math.random() * .4);
    }
    for (let i = 0; i < 170; i++) { const a = Math.random() * Math.PI * 2, r = 330 + Math.random() * 60; farTree(Math.cos(a) * r, Math.sin(a) * r * 1.1, .9 + Math.random() * .7); }
    const L = 2 * OZ, FZ = OZ;
    const meshes = []; Object.entries(BAG).forEach(([k, list]) => { const geo = T.BufferGeometryUtils.mergeBufferGeometries(list); geo.computeBoundingSphere(); const m = new T.Mesh(geo, M[k]); m.name = k; if (!M[k].name) M[k].name = k; m.castShadow = !["lawn", "asphalt", "line", "brick", "pave", "water", "glassRail", "jacPetals"].includes(k); m.receiveShadow = true; if (M[k].alphaTest) m.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: M[k].map, alphaTest: .45 }); scene.add(m); meshes.push(m); });
    if (MODEL) [[-OX, 0, -PI / 2, 2 * OZ], [OX, 0, PI / 2, 2 * OZ], [0, -OZ, PI, 2 * OX - 27.7], [0, OZ, 0, 2 * OX - 27.7]].forEach(([cx, cz, ry, len]) => WINGS.push([cx, cz, ry, len, []]));
    const SKY = sky(scene), NK = nightKit(scene), PF = MODEL ? residenceModel(scene) : photoFacades(scene, OX, OZ);
    // parking along the street
    const cars = [[-60, 0xf2f2f0], [-38, 0xb4a796], [-4, 0x8e9092], [21, 0xf2f2f0], [47, 0x3c3e42], [70, 0xb4a796]].map(([x, c], i) => { const [wx, wz] = toWorld(x, -5.6 - (i % 2) * 6.8, 0, NZ(0), TN); return { x: wx, z: wz, c, r: (i % 2 ? Math.PI : 0) + TN }; });
    const fallbackCars = () => cars.forEach((k, i) => { const m = car(k.c, i % 3 === 2); m.position.set(k.x, 0, k.z); m.rotation.y = k.r; scene.add(m); });
    // one invisible box per bloc for picking, as on the plan commercial: west column H E D A (north, by the
    // RUE, to south), east column G F C B
    // RUE, to south), east column G F C B. West blocs meet at the passages (z = +-24.9) and the ramp; east blocs
    // at z = +-26.8 and 0. D, E, C and F also own one small centre block each, standing in the court.
    const BLOCS = [["H", -1, -OZ, -24.9], ["E", -1, -24.9, 0], ["D", -1, 0, 24.9], ["A", -1, 24.9, OZ], ["G", 1, -OZ, -26.8], ["F", 1, -26.8, 0], ["C", 1, 0, 26.8], ["B", 1, 26.8, OZ]];
    const CENTRE = { D: [-1, 1], E: [-1, -1], C: [1, 1], F: [1, -1] };
    BLOCS.forEach(([b, sx, z0, z1]) => { const x0 = sx < 0 ? -OX - .6 : IX - 1, x1 = sx < 0 ? -IX + 1 : OX + .6; const corner = z0 === -OZ || z1 === OZ; const mat = new T.MeshBasicMaterial({ color: 0x7a55c0, transparent: true, opacity: 0, depthWrite: false }); const meshes = [], rects = [];
      const add = (ax0, ax1, az0, az1) => { rects.push([ax0, ax1, az0, az1]); const hb = new T.Mesh(new T.BoxGeometry(ax1 - ax0, H3 + 1.6, az1 - az0), mat); hb.position.set((ax0 + ax1) / 2, (H3 + 1.6) / 2, (az0 + az1) / 2); hb.userData.bloc = b; scene.add(hb); meshes.push(hb); };
      add(x0, x1, z0, z1); if (corner) add(sx < 0 ? -IX : 0, sx < 0 ? 0 : IX, z0 < 0 ? -OZ - .6 : IZ, z0 < 0 ? -IZ : OZ + .6);
      if (CENTRE[b]) { const [cx, cz] = CENTRE[b]; add(cx < 0 ? -IX : 2.38, cx < 0 ? -2.38 : IX, cz > 0 ? 5.1 : -15.3, cz > 0 ? 15.3 : -5.1); }
      hits.push({ b, meshes, rects, side: sx, pos: new T.Vector3((x0 + x1) / 2, H3 + 3.2, (z0 + z1) / 2) }); });
    return { hits, L, cars, plan: { lot: [WX0, WX1, WZ0, WZ1], poly: LOT, ring: [OX, OZ, IX, IZ] }, fallbackCars, skyTexture: SKY.day, setNight(n) { SKY.set(n); NK.set(n); PF.set(n); }, update(cam) { PF.update(cam); },
      views: { street: [[...toWorld(-12, -6, 0, NZ(0), TN)].reduce((a, v, i) => (a.splice(i ? 2 : 0, 0, v), a), [1.7]), [-4, 5, -OZ]], corner: [[WX0 - 8, 2.4, WZ0 - 9], [-14, 5, -46]], air: [[-62, 52, -80], [0, 0, -3]], park: [[0, 6, -35], [0, 1.5, -6]], facade: [[-OX - 20, 6, -14], [-OX, 5.5, -14]] } };
  }
  window.SITE3D = { build };
})();
