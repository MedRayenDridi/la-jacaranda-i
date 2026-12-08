import { useEffect } from "react";

/* One scroll-driven loop for the home page:
   - [data-par="0.12"]  parallax: the element's first <img> drifts against the scroll
   - [data-lit]         its .lw words light up one by one as the block crosses the screen
   - [data-count="42"]  counts up from 0 the first time it is seen
   - .marq              the band speeds up and leans with scroll velocity
   Only transform/opacity/class changes, all batched in one requestAnimationFrame. */
export function useMotion(deps = []) {
  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const par = [...document.querySelectorAll("[data-par]")].map((el) => ({ el, img: el.querySelector("img"), k: +el.dataset.par || 0.1 }));
    const lit = [...document.querySelectorAll("[data-lit]")].map((el) => ({ el, words: [...el.querySelectorAll(".lw")], n: -1 }));
    const counts = [...document.querySelectorAll("[data-count]")];
    const marqs = [...document.querySelectorAll(".marq")];
    let raf = 0, lastY = window.scrollY, vel = 0, alive = true;

    const io = "IntersectionObserver" in window ? new IntersectionObserver((list) => list.forEach((en) => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      const el = en.target, to = +el.dataset.count, dec = +(el.dataset.dec || 0), t0 = performance.now(), dur = 1400;
      if (reduce || !isFinite(to)) { el.textContent = el.dataset.fmt || to; return; }
      const step = (now) => {
        const t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 4);
        el.textContent = (to * e).toFixed(dec);
        if (t < 1 && alive) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }), { threshold: 0.6 }) : null;
    counts.forEach((c) => (io ? io.observe(c) : (c.textContent = c.dataset.count)));

    const frame = () => {
      raf = 0;
      const vh = window.innerHeight, y = window.scrollY;
      vel += (y - lastY - vel) * 0.2; lastY = y;
      if (!reduce) for (const p of par) {
        if (!p.img) continue;
        const r = p.el.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) continue;
        const c = (r.top + r.height / 2 - vh / 2) / vh; // -1 … 1 across the screen
        p.img.style.transform = `translate3d(0,${(c * p.k * 100).toFixed(2)}px,0) scale(${1 + p.k * 0.9})`;
      }
      for (const l of lit) {
        const r = l.el.getBoundingClientRect();
        const t = Math.max(0, Math.min(1, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
        const n = reduce ? l.words.length : Math.round(t * l.words.length);
        if (n !== l.n) { l.words.forEach((w, i) => w.classList.toggle("on", i < n)); l.n = n; }
      }
      const v = Math.max(-40, Math.min(40, vel));
      for (const m of marqs) { m.style.setProperty("--skew", (reduce ? 0 : -v * 0.12).toFixed(2) + "deg"); m.style.setProperty("--boost", (1 + Math.min(3, Math.abs(v) / 12)).toFixed(2)); }
      if (Math.abs(vel) > 0.05 && alive) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    kick();
    return () => { alive = false; cancelAnimationFrame(raf); window.removeEventListener("scroll", kick); window.removeEventListener("resize", kick); io && io.disconnect(); };
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}
