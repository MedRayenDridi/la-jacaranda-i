// Instagram reel from the promoter's photoreal renders: slow camera moves, drifting skies behind the cut-out
// buildings, a passing sun flare, film grain; captions in Derja and the end card. Filmed frame by frame.
const FPS = 30, W = 1080, H = 1920;
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const io = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);
const eo = (x) => 1 - Math.pow(1 - x, 3);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// each shot: image (w,h), optional sky plate + cut-out foreground, camera from {x,y,s} to {x,y,s} (x,y = point of the image
// at the frame centre, s = scale), sky drift in image pixels over the shot, flare path, caption
const SHOTS = [
  { d: 3.6, img: "street", iw: 6400, ih: 2712, sky: true, drift: -140, c0: { x: 3150, y: 1880, s: 1.2 }, c1: { x: 3200, y: 1920, s: 1.36 }, flare: [0.82, 0.06, 0.62, 0.1],
    cap: { k: "JACARANDA 1 · SUR PLAN", h: "تحلم بدار بجنينة وبيسين في السكرة؟" } },
  { d: 4.8, img: "corner", iw: 3200, ih: 2400, sky: true, drift: -120, c0: { x: 1980, y: 1250, s: 0.84 }, c1: { x: 2350, y: 1210, s: 0.92 }, flare: [0.95, 0.12, 0.7, 0.05],
    cap: { k: "CHOTRANA 1 · LA SOUKRA", h: "معمار راقي في قلب السكرة" } },
  { d: 3.6, img: "facade", iw: 3200, ih: 2400, c0: { x: 2150, y: 1300, s: 0.86 }, c1: { x: 2380, y: 1330, s: 0.98 },
    cap: { k: "L'ARCHITECTURE", h: "واجهات بيضاء وأشجار جاكاراندا" } },
  { d: 3.6, img: "aerial", iw: 2952, ih: 6400, c0: { x: 1476, y: 2300, s: 0.62 }, c1: { x: 1476, y: 3500, s: 0.7 },
    cap: { k: "LA RÉSIDENCE · 8 BLOCS", h: "8 بلوكات حول جنينة في الوسط" } },
  { d: 3.6, img: "plan", iw: 3000, ih: 2120, white: true, c0: { x: 1450, y: 1000, s: 1.0 }, c1: { x: 1700, y: 1040, s: 1.16 },
    cap: { k: "DUPLEX A0-1 · S+3", h: "236 م² · جنينة وبيسين" } },
  { d: 3.6, img: "night", iw: 6344, ih: 2688, c0: { x: 3170, y: 1860, s: 1.2 }, c1: { x: 3170, y: 1900, s: 1.34 },
    cap: { k: "LE SOIR", h: "وفي الليل، الإقامة تضوّي" } },
  { d: 4.8, img: "facade", iw: 3200, ih: 2400, c0: { x: 1100, y: 1260, s: 0.82 }, c1: { x: 1900, y: 1250, s: 0.82 },
    cap: { k: "APPARTEMENTS & DUPLEX", h: "شقق من S+1 حتى S+3 ودوبلكسات بجنينة" } },
  { d: 4.8, img: "corner", iw: 3200, ih: 2400, sky: true, drift: -100, c0: { x: 2300, y: 1150, s: 0.86 }, c1: { x: 2200, y: 1120, s: 0.8 }, flare: [0.9, 0.1, 0.75, 0.08], end: true },
];
let acc = 0; SHOTS.forEach((s) => { s.t0 = acc; s.n = Math.round(s.d * FPS); acc += s.n; });
const $ = (id) => document.getElementById(id);
// build the layers
SHOTS.forEach((s, i) => {
  const el = document.createElement("div"); el.className = "shot"; el.style.background = s.white ? "#fff" : "#000";
  const sky = s.sky ? `<img class="sky" src="./assets/${s.img}_sky.jpg">` : "";
  const fg = `<img class="fg" src="./assets/${s.img}${s.sky ? "_fg.png" : ".jpg"}" width="${s.iw}" height="${s.ih}">`;
  el.innerHTML = `<div class="cam" style="width:${s.iw}px;height:${s.ih}px">${sky}${fg}</div>`; $("shots").appendChild(el); s.el = el; s.cam = el.querySelector(".cam"); s.skyEl = el.querySelector(".sky");
});
$("bars").innerHTML = SHOTS.map(() => "<i><b></b></i>").join("");
const bars = [...document.querySelectorAll(".bars b")];
const words = (h) => h.split(/(\s+)/).map((w) => (/^\s+$/.test(w) ? w : `<span class="w"${/[A-Za-z]/.test(w) ? ' dir="ltr"' : ""}><i>${w}</i></span>`)).join("");
let capKey = "";
function caption(c, k, out) {
  const key = c ? c.h : ""; if (key !== capKey) { capKey = key; $("ck").textContent = c ? c.k : ""; $("ch").dir = "rtl"; $("ch").innerHTML = c ? words(c.h) : ""; }
  if (!c) { $("cap").style.opacity = 0; return; }
  [...document.querySelectorAll("#ch .w i")].forEach((w, i) => { const t = eo(cl(k * 1.6 - i * 0.12)); w.style.transform = `translateY(${(1 - t) * 110}%)`; });
  $("ck").style.opacity = cl(k * 2.2); $("cap").style.opacity = 1 - out; $("cap").style.transform = `translateY(${-out * 30}px)`;
}
// film grain: a fresh noise field every frame (seeded, so a re-render gives the same film)
const gctx = $("grain").getContext("2d"), gimg = gctx.createImageData(540, 960); let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function grain(i) { seed = 1 + i * 7919; const d = gimg.data; for (let p = 0; p < d.length; p += 4) { const v = 128 + (rnd() - 0.5) * 120; d[p] = d[p + 1] = d[p + 2] = v; d[p + 3] = 255; } gctx.putImageData(gimg, 0, 0); }
// sun flare: a warm bloom with a few ghosts along the line through the frame centre
const fctx = $("flare").getContext("2d");
function flare(s, f) {
  fctx.clearRect(0, 0, 540, 960); if (!s.flare) return;
  const [x0, y0, x1, y1] = s.flare, k = io(f), x = (x0 + (x1 - x0) * k) * 540, y = (y0 + (y1 - y0) * k) * 960, a = 0.75 * Math.sin(Math.PI * cl(f * 1.15)) ** 0.6;
  const g = fctx.createRadialGradient(x, y, 0, x, y, 420); g.addColorStop(0, `rgba(255,236,200,${0.55 * a})`); g.addColorStop(0.25, `rgba(255,196,130,${0.22 * a})`); g.addColorStop(1, "rgba(255,170,90,0)");
  fctx.fillStyle = g; fctx.fillRect(0, 0, 540, 960);
  const cx = 270, cy = 480;
  [[0.55, 26, "255,214,160", 0.18], [0.9, 12, "200,220,255", 0.16], [1.35, 40, "255,190,140", 0.1], [1.7, 18, "180,255,220", 0.1]].forEach(([t, r, c, al]) => {
    const gx = x + (cx - x) * t * 1.4, gy = y + (cy - y) * t * 1.4, gg = fctx.createRadialGradient(gx, gy, 0, gx, gy, r);
    gg.addColorStop(0, `rgba(${c},${al * a})`); gg.addColorStop(0.7, `rgba(${c},${al * a * 0.6})`); gg.addColorStop(1, `rgba(${c},0)`); fctx.fillStyle = gg; fctx.beginPath(); fctx.arc(gx, gy, r, 0, 7); fctx.fill();
  });
}
let shown = -1;
window.R = {
  total: acc, fps: FPS, shots: SHOTS.map((s) => ({ t0: s.t0, n: s.n })),
  async init() { await Promise.all([...document.images].map((im) => (im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; })))); await document.fonts.ready; return [...document.images].map((im) => im.naturalWidth); },
  frame(i) {
    const si = SHOTS.findIndex((s) => i >= s.t0 && i < s.t0 + s.n), s = SHOTS[si], f = (i - s.t0) / (s.n - 1);
    if (si !== shown) { SHOTS.forEach((o, j) => { o.el.style.visibility = j === si ? "visible" : "hidden"; }); shown = si; }
    // smooth gimbal move: mostly linear with eased ends, as a slider or drone shot
    const k = 0.18 * io(f) + 0.82 * f, c = { x: s.c0.x + (s.c1.x - s.c0.x) * k, y: s.c0.y + (s.c1.y - s.c0.y) * k, sc: s.c0.s * Math.pow(s.c1.s / s.c0.s, k) };
    s.cam.style.transform = `translate(${W / 2 - c.x * c.sc}px,${H / 2 - c.y * c.sc}px) scale(${c.sc})`;
    if (s.skyEl) s.skyEl.style.transform = `translateX(${s.drift * f}px) scale(${1 + 0.015 * f})`;
    flare(s, f); grain(i);
    bars.forEach((b, j) => { b.style.transform = `scaleX(${j < si ? 1 : j > si ? 0 : f})`; });
    // a short fade through black between shots (3 frames each side) keeps the cuts soft
    const edge = Math.min(i - s.t0, s.t0 + s.n - 1 - i); $("shots").style.opacity = si === 0 && i - s.t0 < 8 ? (i - s.t0) / 8 : edge < 3 ? 0.55 + 0.15 * edge : 1;
    const sec = f * s.d;
    if (s.end) { caption(null); const kk = eo(cl((sec - 0.35) / 0.9)); $("end").style.opacity = kk; $("end").style.transform = `translateY(${(1 - kk) * 40}px)`; document.querySelector(".brand").style.opacity = 1 - kk; }
    else { $("end").style.opacity = 0; document.querySelector(".brand").style.opacity = 1; caption(s.cap, cl((sec - 0.2) / 0.9), 0); }
    return si;
  },
};
