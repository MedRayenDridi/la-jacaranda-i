import { useCallback, useEffect, useRef, useState } from "react";
import JourneyFilm from "./JourneyFilm.jsx";
import JourneyLive from "./JourneyLive.jsx";
import { createJourneyScene, webglAvailable } from "../three/journeyScene.js";
import { loadFilmManifest } from "../three/filmScene.js";
import { isOpen } from "../three/viewer.js";
import { asset } from "../lib/format.js";
import JourneyImages from "./JourneyImages.jsx";

/* Home page arrival, drawn live with the 3D model of the residence. The page is a tall track; the stage is
   pinned while the camera follows the scroll with a little inertia, so it glides rather than jumps. */
const CHAPTERS = [
  { at: [0, 0.09], tag: "Vue d'ensemble", lvl: ["Altitude", "80 m"], rail: 4 },
  { at: [0.11, 0.2], tag: "L'arrivée", title: "Une rue plantée", text: "Haies taillées, palmiers dattiers et jacarandas en fleur le long des trottoirs. Les huit blocs se suivent de part et d'autre.", lvl: ["Niveau", "Rue"], rail: 0 },
  { at: [0.24, 0.32], tag: "Rez-de-chaussée", title: "Duplex et jardins", text: "Le séjour s'ouvre de plain-pied sur un jardin privé, jusqu'à 165 m², avec piscine pour les plus grands duplex.", lvl: ["Niveau", "RDC"], rail: 1 },
  { at: [0.34, 0.41], tag: "Premier étage", title: "La lumière", text: "Du S+1 au S+3, de 50 à 155 m², derrière des façades blanches à pilastres et corniches.", lvl: ["Niveau", "01"], rail: 2 },
  { at: [0.43, 0.5], tag: "Deuxième étage", title: "Les terrasses", text: "Au dernier niveau, les logements s'ouvrent sur des terrasses abritées par des pergolas.", lvl: ["Niveau", "02"], rail: 3 },
  { at: [0.52, 0.59], tag: "Bloc A", title: "Le duplex A0-1", text: "À l'angle du bloc A : 236 m² sur deux niveaux, 118 m² de jardin avec piscine, et un sous-sol de 75 m².", lvl: ["Bloc A", "A0-1"], rail: 1 },
  { at: [0.62, 0.7], tag: "A0-1 · Le jardin", title: "Côté piscine", text: "La plage en bois, la piscine et les transats, de plain-pied avec le séjour.", lvl: ["A0-1", "Jardin"], rail: 1 },
  { at: [0.72, 0.84], tag: "A0-1 · L'intérieur", title: "On entre", text: "Le rez-de-chaussée meublé pour l'exemple, pièces et murs à l'échelle des plans du promoteur.", lvl: ["A0-1", "RDC"], rail: 1 },
  { at: [0.89, 1], tag: "Le soir", lvl: ["Le soir", "20 h"], rail: 4 },
];
const FADES = [0.6, 0.86]; // a short dissolve through paper when entering and leaving A0-1
const RAIL = ["Rue", "RDC", "1er", "2e", "Ciel"];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => t * t * (3 - 2 * t);

/* Prefers the film rendered in Blender (public/film); without it, draws the maquette live in WebGL;
   without WebGL either, falls back to the photo journey. */
export default function Journey(props) {
  // first choice: the light live scene made for this sequence; then the rendered film; then the old live model
  const [mode, setMode] = useState(() => (webglAvailable() ? "street" : null));
  useEffect(() => { if (mode === null) loadFilmManifest().then((m) => setMode(m ? { film: m } : "live")); }, [mode]);
  const failStreet = useCallback(() => setMode(null), []);
  const fail = useCallback(() => setMode("live"), []);
  if (mode === "street") return <JourneyLive {...props} onFail={failStreet} />;
  if (!mode) return <section className="fm" style={{ height: "100vh", background: "#151515" }} />;
  if (mode.film) return <JourneyFilm {...props} manifest={mode.film} onFail={fail} />;
  return <Journey3D {...props} />;
}
const makeScene = async (canvas, onMsg) => {
  if (!webglAvailable()) throw new Error("no webgl");
  return createJourneyScene(canvas, onMsg);
};

function Journey3D({ onUnits, onSite, available, from }) {
  const root = useRef(null), canvas = useRef(null), poster = useRef(null), intro = useRef(null), outro = useRef(null), caps = useRef([]), bar = useRef(null), hint = useRef(null), veil = useRef(null);
  const [chapter, setChapter] = useState(0);
  const [state, setState] = useState({ ready: false, msg: "Chargement…", failed: false });

  useEffect(() => {
    let scene = null, raf = 0, alive = true, target = 0, cur = 0, last = performance.now(), dirty = true, wasOpen = false, ch = 0;
    const progress = () => { const el = root.current; if (!el) return 0; const r = el.getBoundingClientRect(), total = el.offsetHeight - window.innerHeight; return clamp(-r.top / Math.max(total, 1)); };
    const overlays = (p) => {
      const i0 = 1 - ease(clamp(p / 0.08));
      if (intro.current) { intro.current.style.opacity = i0; intro.current.style.transform = `translateY(${-(1 - i0) * 30}px)`; intro.current.style.visibility = i0 > 0.01 ? "visible" : "hidden"; }
      const o = ease(clamp((p - 0.9) / 0.05));
      if (outro.current) { outro.current.style.opacity = o; outro.current.style.transform = `translateY(${(1 - o) * 30}px)`; outro.current.style.visibility = o > 0.01 ? "visible" : "hidden"; }
      if (hint.current) hint.current.style.opacity = 1 - clamp(p / 0.025);
      CHAPTERS.forEach((c, i) => {
        const el = caps.current[i]; if (!el) return;
        const v = ease(clamp(Math.min((p - c.at[0]) / 0.03, (c.at[1] - p) / 0.03)));
        el.style.opacity = v; el.style.transform = `translateY(${(1 - v) * 18}px)`; el.style.visibility = v > 0.01 ? "visible" : "hidden";
      });
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
      if (veil.current) { const f = Math.max(...FADES.map((c) => 1 - clamp(Math.abs(p - c) / 0.018))); veil.current.style.opacity = ease(f); }
      const now = CHAPTERS.reduce((a, c, i) => (p >= c.at[0] - 0.015 ? i : a), 0);
      if (now !== ch) { ch = now; setChapter(now); }
    };
    const loop = (t) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (t - last) / 1000); last = t;
      const open = isOpen();
      if (open) { wasOpen = true; return; }
      if (wasOpen && scene) { scene.reapply(); wasOpen = false; dirty = true; }
      target = progress();
      const k = 1 - Math.exp(-dt * 4.2);
      const prev = cur; cur += (target - cur) * k;
      if (Math.abs(target - cur) < 0.00005) cur = target;
      const visible = root.current && root.current.getBoundingClientRect().bottom > 0;
      if (cur !== prev || dirty) { overlays(cur); if (scene && visible) scene.render(cur); dirty = false; }
    };
    overlays(0);
    raf = requestAnimationFrame(loop);
    const onResize = () => { dirty = true; };
    window.addEventListener("resize", onResize);
    makeScene(canvas.current, (msg) => alive && setState((s) => ({ ...s, msg })))
      .then((sc) => { if (!alive) { sc.dispose(); return; } scene = sc; dirty = true; setState({ ready: true, msg: "", failed: false }); })
      .catch(() => alive && setState({ ready: false, msg: "", failed: true }));
    return () => { alive = false; cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); scene && scene.dispose(); };
  }, []);

  if (state.failed) return <JourneyImages onUnits={onUnits} onSite={onSite} available={available} from={from} />;
  const c = CHAPTERS[chapter];
  return (
    <section className="jr3" ref={root} style={{ height: "820vh" }} aria-label="La résidence en 3D, de la vue d'ensemble aux terrasses">
      <div className="jr3-stage">
        <canvas ref={canvas} className={"jr3-canvas" + (state.ready ? " on" : "")} aria-hidden="true" />
        <img ref={poster} className={"jr3-poster" + (state.ready ? " off" : "")} src={asset("img/ext/ext4.jpg")} alt="" />
        {!state.ready && <div className="jr3-load"><span>{state.msg}</span><i /></div>}

        <div className="jr3-vign" aria-hidden="true" />
        <div className="jr3-veil" ref={veil} />
        <div className="jr3-ui">
          <div className="jr3-bar"><i ref={bar} /></div>

          <div className="jr3-intro paper" ref={intro}>
            <div className="eyebrow"><span>N° 01</span> Chotrana 1 — La Soukra</div>
            <h1>Jacaranda 1</h1>
            <p className="sub">une résidence sous les jacarandas</p>
            <p>Huit blocs de deux étages, des appartements du S+1 au S+3 et des duplex avec jardin privé, dans un quartier de villas au nord de Tunis.</p>
            <div className="cta"><button className="btn pri" onClick={onUnits}>Voir les logements</button><button className="btn" onClick={onSite}>Maquette libre</button></div>
          </div>

          {CHAPTERS.map((ch, i) => ch.title && (
            <div className="jr3-cap paper" key={i} ref={(e) => (caps.current[i] = e)}>
              <div className="eyebrow"><span>{String(i + 1).padStart(2, "0")} / {String(CHAPTERS.length).padStart(2, "0")}</span> {ch.tag}</div>
              <h2>{ch.title}</h2>
              <p>{ch.text}</p>
            </div>
          ))}

          <div className="jr3-intro paper outro" ref={outro} style={{ opacity: 0, visibility: "hidden" }}>
            <div className="eyebrow"><span>{String(CHAPTERS.length).padStart(2, "0")} / {String(CHAPTERS.length).padStart(2, "0")}</span> Le soir</div>
            <h1>Et le soir,<br /><em>les lumières s'allument.</em></h1>
            <p>{available} logements sont encore disponibles{from ? `, à partir de ${from}` : ""}. Plans, prix et visite 3D de chacun.</p>
            <div className="cta"><button className="btn pri" onClick={onUnits}>Choisir mon logement</button><button className="btn" onClick={onSite}>Explorer la maquette</button></div>
          </div>

          <div className="jr3-rail paper" aria-hidden="true">
            {RAIL.slice().reverse().map((l, j) => { const idx = RAIL.length - 1 - j; return <span key={l} className={idx === c.rail ? "on" : ""}>{l}</span>; })}
          </div>
          <div className="jr3-lvl paper" aria-live="polite"><small>{c.lvl[0]}</small><b key={c.lvl[1]}>{c.lvl[1]}</b></div>
          <div className="jr3-hint paper" ref={hint}>Faites défiler <span aria-hidden="true">↓</span></div>
        </div>
      </div>
    </section>
  );
}
