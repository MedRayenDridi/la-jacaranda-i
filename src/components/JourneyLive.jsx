import { useEffect, useRef, useState } from "react";
import { isOpen } from "../three/viewer.js";
import Words from "./Words.jsx";

/* The arrival, drawn live from a light 3D scene made for it (three/streetScene.js): the camera follows the
   scroll with a little inertia, and the day turns to evening on the way. Same overlay as the film. */
const CAPS = [
  { at: [0.19, 0.3], n: "01", tag: "L'arrivée", title: "Une rue plantée", text: "Palmiers et jacarandas en fleur le long des trottoirs.", pos: "l" },
  { at: [0.38, 0.5], n: "02", tag: "Les façades", title: "Pilastres et corniches", text: "Huit blocs blancs, menuiseries bronze, entrées en arc.", pos: "r" },
  { at: [0.57, 0.67], n: "03", tag: "Le dernier niveau", title: "Les terrasses", text: "Au deuxième étage, sous les pergolas.", pos: "lt" },
  { at: [0.72, 0.83], n: "04", tag: "Fin de journée", title: "L'heure dorée", text: "Les façades prennent la lumière du soir.", pos: "r" },
];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => t * t * (3 - 2 * t);

export default function JourneyLive({ onFail, onUnits, onSite, available, from }) {
  const root = useRef(null), canvas = useRef(null), label = useRef(null), intro = useRef(null), outro = useRef(null), bar = useRef(null), hint = useRef(null), caps = useRef([]), count = useRef(null);
  const [ready, setReady] = useState(false), [enter, setEnter] = useState(false);
  useEffect(() => { const t = setTimeout(() => setEnter(true), 120); return () => clearTimeout(t); }, []);

  useEffect(() => {
    let scene = null, raf = 0, alive = true, cur = 0, last = performance.now(), dirty = true, wasOpen = false, shownN = "";
    const capOn = CAPS.map(() => false); let outOn = false;
    const progress = () => { const el = root.current; if (!el) return 0; const r = el.getBoundingClientRect(), t = el.offsetHeight - window.innerHeight; return clamp(-r.top / Math.max(t, 1)); };
    const paint = (p) => {
      if (scene) scene.draw(p);
      const io = 1 - ease(clamp(p / 0.07));
      if (intro.current) { intro.current.style.opacity = io; intro.current.style.transform = `translateY(${-(1 - io) * 40}px)`; intro.current.style.visibility = io > 0.01 ? "visible" : "hidden"; }
      const oOn = outOn ? p > 0.9 : p > 0.92;
      if (oOn !== outOn && outro.current) { outOn = oOn; outro.current.classList.toggle("on", oOn); }
      if (hint.current) hint.current.style.opacity = 1 - clamp(p / 0.02);
      let n = "", title = "";
      CAPS.forEach((c, k) => {
        const el = caps.current[k]; if (!el) return;
        const on = p >= c.at[0] && p <= c.at[1];
        if (on !== capOn[k]) { capOn[k] = on; el.classList.toggle("on", on); }
        if (on) { n = c.n; title = c.title; }
      });
      if (count.current && n !== shownN) {
        shownN = n; count.current.classList.remove("tick"); void count.current.offsetWidth; count.current.classList.add("tick");
        count.current.textContent = n ? `${n} / 0${CAPS.length}` : ""; if (label.current) label.current.textContent = title;
      }
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
    };
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (isOpen()) { wasOpen = true; return; }
      if (wasOpen) { wasOpen = false; dirty = true; }
      const vis = root.current && root.current.getBoundingClientRect().bottom > 0;
      if (!vis) return;
      const target = progress(), prev = cur;
      cur += (target - cur) * (1 - Math.exp(-dt * 10));
      if (Math.abs(target - cur) < 0.00003) cur = target;
      if (cur !== prev || dirty) { paint(cur); dirty = false; }
    };
    const onResize = () => { dirty = true; };
    window.addEventListener("resize", onResize);
    import("../three/streetScene.js").then(({ createStreetScene }) => {
      if (!alive) return;
      try { scene = createStreetScene(canvas.current); dirty = true; paint(cur); setReady(true); } catch (e) { onFail(); }
    }).catch(() => onFail());
    raf = requestAnimationFrame(loop);
    return () => { alive = false; cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); scene && scene.dispose(); };
  }, [onFail]);

  return (
    <section className="fm fm-live" ref={root} style={{ height: "640vh" }} aria-label="La résidence, de la rue au soir">
      <div className="fm-stage">
        <canvas ref={canvas} className={"fm-canvas" + (ready ? " on" : "")} aria-hidden="true" />
        <div className="fm-grade" aria-hidden="true" />
        <div className="fm-ui">
          <div className={"fm-intro" + (enter ? " on" : "")} ref={intro}>
            <p className="fm-kick">Résidence — Chotrana 1, La Soukra</p>
            <h1><Words start={1}>Jacaranda 1</Words></h1>
            <p className="fm-lead">Huit blocs blancs sous les jacarandas, du S+1 au duplex avec piscine.<br />Faites défiler pour entrer.</p>
            <div className="fm-cta"><button className="btn pri" onClick={onUnits}>Voir les logements</button><button className="btn ghost" onClick={onSite}>Maquette 3D libre</button></div>
          </div>
          {CAPS.map((c, k) => (
            <div className={"fm-cap p-" + c.pos} key={k} ref={(e) => (caps.current[k] = e)}>
              <p className="fm-kick">{c.n} / {c.tag}</p>
              <h2><Words>{c.title}</Words></h2>
              <p>{c.text}</p>
            </div>
          ))}
          <div className="fm-intro fm-outro" ref={outro}>
            <p className="fm-kick">05 / Le soir</p>
            <h2><Words>Et le soir, les lumières s'allument.</Words></h2>
            <p className="fm-lead">{available} logements encore disponibles{from ? `, à partir de ${from}` : ""}. Plans, prix et visite 3D de chacun.</p>
            <div className="fm-cta"><button className="btn pri" onClick={onUnits}>Choisir mon logement</button><button className="btn ghost" onClick={onSite}>Explorer la maquette</button></div>
          </div>
          <div className="fm-foot">
            <span className="fm-count" ref={count} />
            <span className="fm-label" ref={label} />
            <div className="fm-bar"><i ref={bar} />{CAPS.map((c, k) => <em key={k} style={{ left: c.at[0] * 100 + "%" }} />)}</div>
            <span className="fm-hint" ref={hint}><span className="mouse" aria-hidden="true"><i /></span>Faites défiler</span>
          </div>
        </div>
      </div>
    </section>
  );
}
