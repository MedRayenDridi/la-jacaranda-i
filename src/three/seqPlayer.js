/* Scroll-scrubbed image sequence for the arrival film.
   Frames are single 1280×720 WebP files (film/000.webp …). They are fetched once, in an order that puts the
   opening shot first, then a coarse pass over the rest, then the gaps. Only the frames around the playhead are
   decoded (createImageBitmap, off the main thread) and kept; the others are released, so memory stays small and
   drawing a frame never stalls on a decode. */
import { asset } from "../lib/format.js";

export function createSeqPlayer(canvas, manifest, onFirst = () => {}) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const n = manifest.count, ext = manifest.ext || "webp";
  const url = (i) => asset(`film/${String(i).padStart(3, "0")}.${ext}`);
  // frames are kept as compressed blobs (≈95 KB each); only bitmaps near the playhead are ever decoded
  const blobs = new Array(n).fill(null), ok = new Uint8Array(n), bmp = new Map(), pend = new Set();
  const shotOf = new Int16Array(n);
  manifest.shots.forEach(([a, b], s) => { for (let i = a; i <= b; i++) shotOf[i] = s; });
  let alive = true, want = 0, lastDrawn = -1, firstDone = false, raf = 0;

  // fetch order: opening shot, then every 8th frame, then every 4th, 2nd, all
  const order = [], seen = new Uint8Array(n);
  const push = (i) => { if (i >= 0 && i < n && !seen[i]) { seen[i] = 1; order.push(i); } };
  const [o0, o1] = manifest.shots[0];
  for (let i = o0; i <= o1; i++) push(i);
  for (const step of [8, 4, 2, 1]) for (let i = 0; i < n; i += step) push(i);
  let next = 0;
  const pump = () => {
    while (alive && next < order.length) {
      const i = order[next++];
      return fetch(url(i)).then((r) => (r.ok ? r.blob() : null)).then((b) => {
        if (!b || !alive) return;
        blobs[i] = b; ok[i] = 1;
        if (Math.abs(i - want) < 12) { keep(); }
      }).catch(() => {}).then(pump);
    }
  };
  for (let k = 0; k < 6; k++) pump();

  // keep decoded bitmaps only near the playhead
  let dirn = 1, lastWant = 0;
  const keep = () => {
    if (want !== lastWant) { dirn = want > lastWant ? 1 : -1; lastWant = want; }
    const lo = Math.max(0, want - (dirn > 0 ? 3 : 9)), hi = Math.min(n - 1, want + (dirn > 0 ? 9 : 3));
    // nearest first, so the frame on screen is decoded before the ones ahead of it
    const idx = []; for (let i = lo; i <= hi; i++) idx.push(i); idx.sort((a, b) => Math.abs(a - want) - Math.abs(b - want));
    for (const i of idx) {
      if (ok[i] && !bmp.has(i) && !pend.has(i) && pend.size < 4) {
        pend.add(i);
        createImageBitmap(blobs[i]).then((b) => {
          pend.delete(i);
          if (!alive || i < want - 12 || i > want + 14) { b.close(); return; }
          bmp.set(i, b);
          if (!firstDone) { firstDone = true; onFirst(); }
          if (Math.abs(i - want) <= 2) schedule();
          keep();
        }).catch(() => pend.delete(i));
      }
    }
    for (const [i, b] of bmp) if (i < want - 12 || i > want + 14) { b.close(); bmp.delete(i); }
  };

  const fit = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    const k = Math.min(1, 3200 / Math.max(w, 1)); w = Math.round(w * k); h = Math.round(h * k);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; lastDrawn = -1; }
    return [w, h];
  };
  // nearest frame we can draw without a synchronous decode: a bitmap if possible, else a loaded image
  const src = (i, s) => {
    for (let d = 0; d < 14; d++) for (const j of d ? [i - d, i + d] : [i]) if (j >= 0 && j < n && shotOf[j] === s && bmp.has(j)) return bmp.get(j);
    return null;
  };
  const blit = (im, a, W, H) => {
    const iw = im.width, ih = im.height, s = Math.max(W / iw, H / ih), w = iw * s, h = ih * s;
    ctx.globalAlpha = a; ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
  };
  let pendingF = 0;
  function paint(f) {
    const [W, H] = fit(), i = Math.max(0, Math.min(n - 1, Math.floor(f))), s = shotOf[i];
    want = i; keep();
    const A = src(i, s); if (!A) return;
    const j = Math.min(n - 1, i + 1), B = shotOf[j] === s && bmp.has(j) ? bmp.get(j) : null;
    const raw = f - i, k = Math.min(1, Math.max(0, (raw - 0.3) / 0.4)), t = k * k * (3 - 2 * k);
    const key = i * 1000 + Math.round(t * 999) + (bmp.get(i) === A ? 0 : 0.5);
    if (key === lastDrawn) return;
    lastDrawn = key;
    ctx.imageSmoothingQuality = "high";
    blit(A, 1, W, H);
    if (B && t > 0.01) blit(B, t, W, H);
    ctx.globalAlpha = 1;
  }
  function schedule() { if (raf || !alive) return; raf = requestAnimationFrame(() => { raf = 0; lastDrawn = -1; paint(pendingF); }); }

  return {
    draw(f) { pendingF = f; paint(f); },
    resize() { lastDrawn = -1; paint(pendingF); },
    dispose() { alive = false; cancelAnimationFrame(raf); for (const b of bmp.values()) b.close(); bmp.clear(); blobs.fill(null); },
  };
}
