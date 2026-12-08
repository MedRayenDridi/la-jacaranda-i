/* Scroll-scrubbed video for the arrival film (film/film-hd.mp4, film/film-sd.mp4).
   The <video> itself is shown (GPU-decoded, composited by the browser) and seeked to the frame the scroll asks for.
   Only one seek is in flight at a time: when it lands, it chases the latest wanted frame, so fast scrolling never
   queues up a backlog of seeks. Same interface as the image-sequence player: draw(f), resize(), dispose(). */
import { asset } from "../lib/format.js";

export function createVideoPlayer(video, manifest, onFirst = () => {}, onFail = () => {}) {
  const fps = manifest.fps || 24, n = manifest.count;
  const big = window.innerWidth * Math.min(window.devicePixelRatio || 1, 2) > 1300;
  const file = big ? manifest.hd : manifest.sd || manifest.hd;
  let want = 0, alive = true, first = false;

  video.muted = true; video.playsInline = true; video.preload = "auto";
  video.setAttribute("muted", ""); video.setAttribute("playsinline", ""); video.setAttribute("webkit-playsinline", "");
  video.addEventListener("error", () => alive && onFail());
  video.src = asset("film/" + file);
  const ready = () => { if (!first && alive) { first = true; onFirst(); } };
  video.addEventListener("loadeddata", ready);
  // iOS only paints a seeked frame after the video has been "played" once
  video.addEventListener("loadedmetadata", () => { const p = video.play(); if (p && p.then) p.then(() => video.pause()).catch(() => {}); });

  const tOf = (f) => Math.min(video.duration || n / fps, (Math.max(0, Math.min(n - 1, f)) + 0.5) / fps);
  const seek = () => {
    if (!alive || video.readyState < 1) return;
    const t = tOf(want);
    if (Math.abs(video.currentTime - t) < 0.5 / fps) return;
    try { video.currentTime = t; } catch (e) { /* not seekable yet */ }
  };
  video.addEventListener("seeked", () => { ready(); seek(); });
  video.addEventListener("loadedmetadata", seek);

  return {
    draw(f) { want = f; if (!video.seeking) seek(); },
    resize() {},
    dispose() { alive = false; video.removeAttribute("src"); video.load(); },
  };
}
