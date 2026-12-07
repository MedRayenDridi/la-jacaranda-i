import { useEffect, useRef, useState } from "react";
import { asset } from "../lib/format.js";

/* Scroll-driven arrival: the page is a tall track, the stage stays pinned, and scrolling moves a camera
   over the promoter's renders — up the street, then up the facade floor by floor, then out to the residence
   and into the evening. Each track is one image with camera keyframes [progress, zoom, focusX, focusY]. */
const TRACKS = [
  { src: "img/ext/ext4.jpg", w: 1600, h: 678, keys: [[0, 1.0, 0.52, 0.6], [0.2, 1.6, 0.52, 0.62]] },
  { src: "img/ext/ext5.jpg", w: 1600, h: 1200, keys: [[0.14, 2.0, 0.6, 0.76], [0.3, 1.75, 0.6, 0.67], [0.46, 1.75, 0.6, 0.49], [0.6, 1.7, 0.62, 0.3], [0.68, 1.55, 0.6, 0.3]] },
  { src: "img/ext/ext2.jpg", w: 1600, h: 1200, keys: [[0.62, 1.55, 0.42, 0.52], [0.82, 1.0, 0.5, 0.5]] },
  { src: "img/ext/ext3.jpg", w: 1586, h: 672, keys: [[0.78, 1.3, 0.5, 0.62], [1, 1.0, 0.5, 0.55]] },
];
const FADES = [[0.14, 0.19], [0.62, 0.67], [0.78, 0.83]]; // cross-dissolves between tracks i and i+1

const CHAPTERS = [
  { at: [0, 0.15], small: "Niveau", big: "Rue", rail: 0 },
  { at: [0.17, 0.33], small: "Niveau", big: "RDC", rail: 0.25, lb: "Rez-de-chaussée", title: "Duplex & jardins", text: "Le séjour s'ouvre de plain-pied sur un jardin privé, jusqu'à 165 m², avec piscine pour les plus grands duplex." },
  { at: [0.35, 0.49], small: "Niveau", big: "01", rail: 0.5, lb: "Premier étage", title: "La lumière", text: "Des appartements du S+1 au S+3, de 50 à 155 m², derrière des façades blanches à pilastres et corniches." },
  { at: [0.51, 0.63], small: "Niveau", big: "02", rail: 0.75, lb: "Deuxième étage", title: "Les terrasses", text: "Au dernier niveau, les logements s'ouvrent sur des terrasses abritées par des pergolas." },
  { at: [0.66, 0.79], small: "8 blocs", big: "A – H", rail: 1, lb: "La résidence", title: "Huit blocs", text: "68 logements le long de rues plantées de haies, de palmiers et de jacarandas, à Chotrana 1." },
  { at: [0.82, 1], small: "Le soir", big: "Nuit", rail: 1 },
];
const RAIL = [["Toit", 1], ["2e", 0.75], ["1er", 0.5], ["RDC", 0.25], ["Rue", 0]];

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => t * t * (3 - 2 * t);
const win = (p, a, b, f = 0.025) => clamp(Math.min((p - a) / f + 1, (b - p) / f + 1)); // 1 inside [a,b], ramps over f outside

function camera(keys, p) {
  if (p <= keys[0][0]) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (p <= b[0]) { const t = ease((p - a[0]) / (b[0] - a[0])); return a.map((v, k) => v + (b[k] - v) * t); }
  }
  return keys[keys.length - 1];
}

export default function Journey({ onUnits, onSite, available, from }) {
  const root = useRef(null), imgs = useRef([]), scenes = useRef([]), caps = useRef([]), hero = useRef(null), outro = useRef(null), dot = useRef(null), fill = useRef(null), prog = useRef(null), hint = useRef(null);
  const [chapter, setChapter] = useState(0);
  const chRef = useRef(0);

  useEffect(() => {
    let raf = 0, W = 0, H = 0;
    const size = () => { W = window.innerWidth; H = root.current ? root.current.querySelector(".jr-stage").clientHeight : window.innerHeight; };
    const frame = () => {
      raf = 0;
      const el = root.current; if (!el) return;
      const r = el.getBoundingClientRect(), total = el.offsetHeight - H, p = clamp(-r.top / Math.max(total, 1));
      // images: camera + cross-dissolve
      TRACKS.forEach((tr, i) => {
        const img = imgs.current[i], sc = scenes.current[i]; if (!img || !sc) return;
        let o = 1;
        if (i > 0) { const [a, b] = FADES[i - 1]; o = ease(clamp((p - a) / (b - a))); }
        if (i < TRACKS.length - 1) { const [a, b] = FADES[i]; o *= 1 - ease(clamp((p - a) / (b - a))); }
        sc.style.opacity = o;
        if (o <= 0) return;
        const [, s, fx, fy] = camera(tr.keys, p), c = Math.max(W / tr.w, H / tr.h), k = c * s, dw = tr.w * k, dh = tr.h * k;
        const x = clamp(W / 2 - fx * dw, W - dw, 0), y = clamp(H / 2 - fy * dh, H - dh, 0);
        img.style.width = tr.w * c + "px"; img.style.height = tr.h * c + "px";
        img.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(4)})`;
      });
      // texts
      const h = 1 - ease(clamp(p / 0.07));
      if (hero.current) { hero.current.style.opacity = h; hero.current.style.transform = `translateY(calc(-42% - ${(1 - h) * 40}px))`; hero.current.style.visibility = h > 0 ? "visible" : "hidden"; }
      if (hint.current) hint.current.style.opacity = 1 - clamp(p / 0.03);
      const oo = ease(clamp((p - 0.86) / 0.06));
      if (outro.current) { outro.current.style.opacity = oo; outro.current.style.transform = `translateY(calc(-42% + ${(1 - oo) * 40}px))`; outro.current.style.visibility = oo > 0 ? "visible" : "hidden"; }
      CHAPTERS.forEach((ch, i) => {
        const el2 = caps.current[i]; if (!el2) return;
        const o = ease(win(p, ch.at[0] + 0.02, ch.at[1] - 0.02, 0.03));
        el2.style.opacity = o; el2.style.transform = `translateY(${(1 - o) * 24}px)`; el2.style.visibility = o > 0 ? "visible" : "hidden";
      });
      // altitude rail: follows the chapter it is in, gliding between them
      const centers = CHAPTERS.map((c) => (c.at[0] + c.at[1]) / 2);
      let alt = CHAPTERS[0].rail;
      for (let i = 0; i < centers.length; i++) {
        if (p >= centers[i]) alt = CHAPTERS[i].rail;
        if (i < centers.length - 1 && p >= centers[i] && p < centers[i + 1]) { const t = ease(clamp((p - centers[i]) / (centers[i + 1] - centers[i]))); alt = CHAPTERS[i].rail + (CHAPTERS[i + 1].rail - CHAPTERS[i].rail) * t; }
      }
      if (dot.current) dot.current.style.bottom = alt * 100 + "%";
      if (fill.current) fill.current.style.height = alt * 100 + "%";
      if (prog.current) prog.current.style.width = p * 100 + "%";
      const cur = CHAPTERS.reduce((a, ch, i) => (p >= ch.at[0] - 0.01 ? i : a), 0);
      if (cur !== chRef.current) { chRef.current = cur; setChapter(cur); }
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const onResize = () => { size(); req(); };
    size(); frame();
    window.addEventListener("scroll", req, { passive: true });
    window.addEventListener("resize", onResize);
    return () => { window.removeEventListener("scroll", req); window.removeEventListener("resize", onResize); cancelAnimationFrame(raf); };
  }, []);

  const ch = CHAPTERS[chapter];
  return (
    <section className="jr" ref={root} style={{ height: "720vh" }} aria-label="La résidence, de la rue aux terrasses">
      <div className="jr-stage">
        {TRACKS.map((t, i) => (
          <div className="jr-scene" key={t.src} ref={(e) => (scenes.current[i] = e)} style={{ opacity: i === 0 ? 1 : 0 }}>
            <img ref={(e) => (imgs.current[i] = e)} src={asset(t.src)} alt={i === 0 ? "Rue de la résidence La Jacaranda I, plantée de jacarandas" : ""} decoding="async" fetchpriority={i === 0 ? "high" : "auto"} />
          </div>
        ))}
        <div className="jr-shade" /><div className="jr-vig" />
        <div className="jr-ui">
          <div className="jr-prog" ref={prog} />
          <div className="jr-hero" ref={hero} style={{ opacity: 1 }}>
            <div className="loc">Chotrana 1 · La Soukra</div>
            <h1>L'élégance<i>au quotidien.</i></h1>
            <p>Résidence La Jacaranda I : appartements du S+1 au S+3 et duplex avec jardin privé, dans un quartier de villas au nord de Tunis.</p>
            <div className="cta"><button className="btn pri" onClick={onUnits}>Voir les logements</button><button className="btn light" onClick={onSite}>Maquette 3D</button></div>
          </div>
          {CHAPTERS.map((c, i) => c.title && (
            <div className="jr-cap" key={i} ref={(e) => (caps.current[i] = e)}>
              <div className="jr-lb">{c.lb}</div><h2>{c.title}</h2><p>{c.text}</p>
            </div>
          ))}
          <div className="jr-hero" ref={outro} style={{ opacity: 0, visibility: "hidden" }}>
            <div className="loc">La Jacaranda I</div>
            <h1>Vivre sous<i>les jacarandas.</i></h1>
            <p>{available} logements encore disponibles{from ? `, à partir de ${from}` : ""}. Plans, prix et visite 3D de chaque logement.</p>
            <div className="cta"><button className="btn pri" onClick={onUnits}>Choisir mon logement</button><button className="btn light" onClick={onSite}>Visiter en 3D</button></div>
          </div>
          <div className="jr-rail" aria-hidden="true">
            <div className="ln" /><div className="fill" ref={fill} />
            {RAIL.map(([l, v]) => <div key={l} className={"tk" + (Math.abs(ch.rail - v) < 0.01 ? " on" : "")} style={{ bottom: v * 100 + "%" }}>{l}</div>)}
            <div className="dot" ref={dot} />
          </div>
          <div className="jr-lvl" aria-live="polite">
            <div><small>{ch.small}</small><b key={ch.big} style={{ animation: "fd .5s ease-out" }}>{ch.big}</b></div>
            <div className="ring"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M6 10l6-6 6 6" /></svg></div>
          </div>
          <div className="jr-hint" ref={hint}><span>Faites défiler</span><i /></div>
          <div className="jr-credit">Images de synthèse, non contractuelles</div>
        </div>
      </div>
    </section>
  );
}
