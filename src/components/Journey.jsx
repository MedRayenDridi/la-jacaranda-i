import { useEffect, useRef, useState } from "react";
import { createJourneyScene, webglAvailable } from "../three/journeyScene.js";
import { isOpen } from "../three/viewer.js";
import { asset } from "../lib/format.js";
import JourneyImages from "./JourneyImages.jsx";

/* Home page arrival, drawn live with the 3D model of the residence. The page is a tall track; the stage is
   pinned while the camera follows the scroll with a little inertia, so it glides rather than jumps. */
const CHAPTERS = [
  { at: [0, 0.12], tag: "Vue d'ensemble", lvl: ["Altitude", "80 m"], rail: 4 },
  { at: [0.14, 0.3], tag: "L'arrivée", title: "Une rue plantée", text: "Haies taillées, palmiers dattiers et jacarandas en fleur le long des trottoirs. Les huit blocs se suivent de part et d'autre.", lvl: ["Niveau", "Rue"], rail: 0 },
  { at: [0.36, 0.49], tag: "Rez-de-chaussée", title: "Duplex et jardins", text: "Le séjour s'ouvre de plain-pied sur un jardin privé, jusqu'à 165 m², avec piscine pour les plus grands duplex.", lvl: ["Niveau", "RDC"], rail: 1 },
  { at: [0.52, 0.61], tag: "Premier étage", title: "La lumière", text: "Du S+1 au S+3, de 50 à 155 m², derrière des façades blanches à pilastres et corniches.", lvl: ["Niveau", "01"], rail: 2 },
  { at: [0.64, 0.74], tag: "Deuxième étage", title: "Les terrasses", text: "Au dernier niveau, les logements s'ouvrent sur des terrasses abritées par des pergolas.", lvl: ["Niveau", "02"], rail: 3 },
  { at: [0.76, 0.85], tag: "En face", title: "Le parc", text: "Fontaine, allées plantées, aire de jeux : un jardin public face aux blocs F et G.", lvl: ["Niveau", "Rue"], rail: 0 },
  { at: [0.88, 1], tag: "Le soir", lvl: ["Le soir", "20 h"], rail: 4 },
];
const RAIL = ["Rue", "RDC", "1er", "2e", "Ciel"];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => t * t * (3 - 2 * t);

export default function Journey(props) {
  const [ok] = useState(() => webglAvailable());
  return ok ? <Journey3D {...props} /> : <JourneyImages {...props} />;
}

function Journey3D({ onUnits, onSite, available, from }) {
  const root = useRef(null), canvas = useRef(null), poster = useRef(null), intro = useRef(null), outro = useRef(null), caps = useRef([]), bar = useRef(null), hint = useRef(null);
  const [chapter, setChapter] = useState(0);
  const [state, setState] = useState({ ready: false, msg: "Chargement de la maquette 3D…", failed: false });

  useEffect(() => {
    let scene = null, raf = 0, alive = true, target = 0, cur = 0, last = performance.now(), dirty = true, wasOpen = false, ch = 0;
    const progress = () => { const el = root.current; if (!el) return 0; const r = el.getBoundingClientRect(), total = el.offsetHeight - window.innerHeight; return clamp(-r.top / Math.max(total, 1)); };
    const overlays = (p) => {
      const i0 = 1 - ease(clamp(p / 0.08));
      if (intro.current) { intro.current.style.opacity = i0; intro.current.style.transform = `translateY(${-(1 - i0) * 30}px)`; intro.current.style.visibility = i0 > 0.01 ? "visible" : "hidden"; }
      const o = ease(clamp((p - 0.89) / 0.06));
      if (outro.current) { outro.current.style.opacity = o; outro.current.style.transform = `translateY(${(1 - o) * 30}px)`; outro.current.style.visibility = o > 0.01 ? "visible" : "hidden"; }
      if (hint.current) hint.current.style.opacity = 1 - clamp(p / 0.025);
      CHAPTERS.forEach((c, i) => {
        const el = caps.current[i]; if (!el) return;
        const v = ease(clamp(Math.min((p - c.at[0]) / 0.03, (c.at[1] - p) / 0.03)));
        el.style.opacity = v; el.style.transform = `translateY(${(1 - v) * 18}px)`; el.style.visibility = v > 0.01 ? "visible" : "hidden";
      });
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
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
    createJourneyScene(canvas.current, (msg) => alive && setState((s) => ({ ...s, msg })))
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

        <div className="jr3-ui">
          <div className="jr3-bar"><i ref={bar} /></div>

          <div className="jr3-intro paper" ref={intro}>
            <div className="eyebrow"><span>N° 01</span> Chotrana 1 — La Soukra</div>
            <h1>La Jacaranda I</h1>
            <p className="sub">une résidence sous les jacarandas</p>
            <p>Huit blocs de deux étages, des appartements du S+1 au S+3 et des duplex avec jardin privé, dans un quartier de villas au nord de Tunis.</p>
            <div className="cta"><button className="btn pri" onClick={onUnits}>Voir les logements</button><button className="btn" onClick={onSite}>Maquette libre</button></div>
          </div>

          {CHAPTERS.map((ch, i) => ch.title && (
            <div className="jr3-cap paper" key={i} ref={(e) => (caps.current[i] = e)}>
              <div className="eyebrow"><span>{String(i + 1).padStart(2, "0")} / 07</span> {ch.tag}</div>
              <h2>{ch.title}</h2>
              <p>{ch.text}</p>
            </div>
          ))}

          <div className="jr3-intro paper outro" ref={outro} style={{ opacity: 0, visibility: "hidden" }}>
            <div className="eyebrow"><span>07 / 07</span> Le soir</div>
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
