// Instagram reel (1080x1920, 30 fps) filmed from the live 3D scene of the site, frame by frame on a virtual clock.
let T = 0; const realNow = performance.now.bind(performance);
performance.now = () => T * 1000;
Object.defineProperty(window, "devicePixelRatio", { get: () => (window.__PR || 0.8) });
const FPS = 30;
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eo = (x) => 1 - Math.pow(1 - x, 3);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// shots: seconds, scroll position of the journey at start and end, caption(s)
const SHOTS = [
  { d: 3.6, p: [0.945, 0.905], cap: [{ k: "JACARANDA 1 · SUR PLAN", h: "تحلم بدار بجنينة وبيسين في السكرة؟" }] },
  { d: 4.8, p: [0.0, 0.17], cap: [{ k: "LA MAQUETTE", h: "من البلان…", to: 0.45 }, { k: "LA RÉALITÉ", h: "…للحقيقة", from: 0.52 }] },
  { d: 3.6, p: [0.17, 0.25], cap: [{ k: "01 · LE SÉJOUR", h: "صالون واسع وضو طبيعي" }] },
  { d: 3.6, p: [0.275, 0.36], cap: [{ k: "02 · LA CUISINE", h: "كوجينة مفتوحة على السفرة" }] },
  { d: 3.6, p: [0.425, 0.468], cap: [{ k: "03 · LE JARDIN", h: "جنينة 118 م² وبيسين متاعك" }] },
  { d: 3.6, p: [0.592, 0.619], cap: [{ k: "04 · LE SOIR", h: "وفي الليل، جو آخر" }] },
  { d: 4.8, p: [0.855, 0.95], cap: [{ k: "LA RÉSIDENCE", h: "8 بلوكات · 68 مسكن حول جنينة" }] },
  { d: 4.8, p: [0.95, 0.985], end: true },
];
let acc = 0; SHOTS.forEach((s) => { s.t0 = acc; s.n = Math.round(s.d * FPS); acc += s.n; });
const TOTAL = acc;
const $ = (id) => document.getElementById(id);
$("bars").innerHTML = SHOTS.map(() => "<i><b></b></i>").join("");
const bars = [...document.querySelectorAll(".bars b")];
const words = (h) => h.split(/(\s+)/).map((w) => (/^\s+$/.test(w) ? w : `<span class="w"><i>${w}</i></span>`)).join("");
let capKey = "";
function caption(c, k, out) { // k: 0..1 entrance, out: 0..1 exit
  const key = c ? c.h : "";
  if (key !== capKey) { capKey = key; $("ck").textContent = c ? c.k : ""; $("ch").innerHTML = c ? words(c.h) : ""; }
  if (!c) { $("cap").style.opacity = 0; return; }
  const ws = [...document.querySelectorAll("#ch .w i")];
  ws.forEach((w, i) => { const t = eo(cl(k * 1.6 - i * 0.12)); w.style.transform = `translateY(${(1 - t) * 110}%)`; });
  $("ck").style.opacity = cl(k * 2.2); $("ck").style.transform = `translateY(${(1 - eo(cl(k * 2))) * 18}px)`;
  $("cap").style.opacity = 1 - out; $("cap").style.transform = `translateY(${-out * 30}px)`;
}
let scene;
window.R = {
  total: TOTAL, fps: FPS, shots: SHOTS.map((s) => ({ t0: s.t0, n: s.n })),
  async init() { const { createVillaScene } = await import("../src/three/villaScene.js"); scene = createVillaScene($("c"), { reel: true }); return true; },
  frame(i) {
    const si = SHOTS.findIndex((s) => i >= s.t0 && i < s.t0 + s.n), s = SHOTS[si], f = (i - s.t0) / (s.n - 1);
    T = 20 + i / FPS;
    const p = s.p[0] + (s.p[1] - s.p[0]) * (s.end ? eo(f) : ease(f) * 0.15 + f * 0.85);
    scene.draw(p);
    bars.forEach((b, j) => { b.style.transform = `scaleX(${j < si ? 1 : j > si ? 0 : f})`; });
    const sec = f * s.d;
    if (s.end) {
      caption(null); const k = eo(cl((sec - 0.35) / 0.9)); $("end").style.opacity = k; $("end").style.transform = `translateY(${(1 - k) * 40}px)`;
      document.querySelector(".brand").style.opacity = 1 - k;
    } else {
      $("end").style.opacity = 0; document.querySelector(".brand").style.opacity = 1;
      const cs = s.cap, c = cs.find((c) => f >= (c.from || 0) && f <= (c.to || 1)) || null;
      if (c) { const a = (c.from || 0) * s.d, b = (c.to || 1) * s.d; caption(c, cl((sec - a - 0.15) / 0.9), cl((sec - (b - 0.35)) / 0.35) * (c.to ? 1 : 0)); } else caption(null);
    }
    return true;
  },
};
