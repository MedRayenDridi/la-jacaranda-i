import { useEffect } from "react";

// Adds .in to every .rv element as it enters the viewport (once).
export function useReveal(deps = []) {
  useEffect(() => {
    const els = [...document.querySelectorAll(".rv:not(.in), .split .ph:not(.in)")];
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((list) => list.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}
