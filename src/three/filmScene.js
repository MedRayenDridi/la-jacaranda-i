/* The arrival film: frames rendered offline in Blender (Cycles), scrubbed by the scroll.
   Same interface as createJourneyScene ({ render(p), reapply(), dispose() }) so Journey can use either.

   film/manifest.json:
   { "w": 960, "h": 540, "ext": "webp",
     "segments": [ { "dir": "site", "p": [0, 0.0085, …] }, … ] }   // one scroll position per frame, ascending */
import { asset } from "../lib/format.js";

export async function loadFilmManifest() {
  try {
    const r = await fetch(asset("film/manifest.json"), { cache: "no-cache" });
    if (!r.ok) return null;
    const m = await r.json();
    return m && Array.isArray(m.segments) && m.segments.length ? m : null;
  } catch {
    return null;
  }
}

// picks the lightest frame size that still covers the screen in device pixels
function pickSize(manifest) {
  const sizes = (manifest.sizes || [{ dir: "", w: manifest.w }]).slice().sort((a, b) => a.w - b.w);
  const need = Math.min(window.innerWidth * Math.min(window.devicePixelRatio || 1, 2), 2400) * 0.85;
  return (sizes.find((z) => z.w >= need) || sizes[sizes.length - 1]).dir;
}

export function createFilmScene(canvas, manifest, onMsg = () => {}) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const size = pickSize(manifest);
  const frames = []; // { p, src, img, ok }
  manifest.segments.forEach((s, si) =>
    s.p.forEach((p, i) => frames.push({ p, seg: si, src: asset(`film/${s.dir}/${size ? size + "/" : ""}${String(i).padStart(3, "0")}.${manifest.ext || "webp"}`), img: null, ok: false }))
  );
  frames.sort((a, b) => a.p - b.p);
  let alive = true, lastP = 0, loaded = 0;

  // load coarse-to-fine: every 16th frame first so any scroll position has something close, then fill the gaps
  const order = [];
  for (const step of [16, 8, 4, 2, 1]) for (let i = 0; i < frames.length; i += step) if (!order.includes(i)) order.push(i);
  const load = (i) =>
    new Promise((res) => {
      const f = frames[i], img = new Image();
      img.decoding = "async";
      img.onload = () => { f.img = img; f.ok = true; loaded++; res(); };
      img.onerror = () => res();
      img.src = f.src;
    });
  const firstBatch = order.slice(0, Math.ceil(frames.length / 16));
  const ready = (async () => {
    onMsg("Chargement du film…");
    await load(0);
    await Promise.all(firstBatch.slice(1).map(load));
    return true;
  })();
  ready.then(async () => {
    const rest = order.slice(firstBatch.length);
    const lanes = 4;
    for (let k = 0; k < lanes; k++)
      (async () => { for (let j = k; j < rest.length && alive; j += lanes) { await load(rest[j]); if (Math.abs(frames[rest[j]].p - lastP) < 0.05) draw(lastP); } })();
  });

  const fit = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    return [w, h];
  };
  const blit = (img, a, W, H) => {
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    ctx.globalAlpha = a;
    ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
  };
  // nearest loaded frames on either side of p, within the same segment (never blend across a cut)
  const around = (p) => {
    let hi = frames.findIndex((f) => f.p >= p);
    if (hi < 0) hi = frames.length - 1;
    let lo = hi > 0 && frames[hi].p > p ? hi - 1 : hi;
    const seg = frames[lo].seg;
    let a = lo; while (a >= 0 && (!frames[a].ok || frames[a].seg !== seg)) a--;
    let b = Math.max(hi, lo); while (b < frames.length && (!frames[b].ok || frames[b].seg !== seg)) b++;
    return [a >= 0 ? frames[a] : null, b < frames.length ? frames[b] : null];
  };
  function draw(p) {
    if (!alive) return;
    lastP = p;
    const [W, H] = fit();
    const [a, b] = around(p);
    if (!a && !b) return;
    ctx.imageSmoothingQuality = "high";
    if (!a || !b || a === b) { blit((a || b).img, 1, W, H); ctx.globalAlpha = 1; return; }
    // hold each frame and dissolve only around the midpoint: a long 50/50 blend reads as a double image
    const raw = Math.min(1, Math.max(0, (p - a.p) / Math.max(b.p - a.p, 1e-6)));
    const k = Math.min(1, Math.max(0, (raw - 0.3) / 0.4)), t = k * k * (3 - 2 * k);
    blit(a.img, 1, W, H);
    if (t > 0.002) blit(b.img, t, W, H);
    ctx.globalAlpha = 1;
  }

  return ready.then(() => ({
    kind: "film",
    render: draw,
    reapply: () => draw(lastP),
    progress: () => loaded / frames.length,
    dispose() { alive = false; frames.forEach((f) => { if (f.img) f.img.src = ""; }); },
  }));
}
