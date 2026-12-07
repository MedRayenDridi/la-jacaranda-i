import { useEffect, useRef, useState } from "react";
import { createFilmScene } from "../three/filmScene.js";
import { isOpen } from "../three/viewer.js";
import { asset } from "../lib/format.js";

/* The arrival, edited like a short film from the Blender frames: only the strongest shots, joined by quick dips
   to dark. Scroll drives the playhead; it follows with a little inertia so it glides rather than jumps.
   seg: 0 site, 1 A0-1 (garden + interior), 2 evening — frame ranges are indices in that segment. */
const SHOTS = [
  { seg: 0, from: 36, to: 47, w: 0.13, haze: 0.8 }, // low over the residence, down to the street
  { seg: 0, from: 46, to: 100, w: 0.3, haze: 0.2 }, // the planted street, the façades, the arched entrance, the terraces
  { seg: 1, from: 15, to: 33, w: 0.16, haze: 0 }, // A0-1: the pool garden
  { seg: 1, from: 46, to: 95, w: 0.23, haze: 0 }, // A0-1: living room, kitchen
  { seg: 2, from: 18, to: 47, w: 0.15, haze: 0.6 }, // the evening
];
const STARTS = [];
let TOTAL = 0;
for (const s of SHOTS) { STARTS.push(TOTAL); TOTAL += s.w; }
const CUT = 0.012; // half-length of the dip to dark at each cut, in scroll progress

// captions, placed by shot and position inside it
const CAPS = [
  { shot: 1, at: [0.04, 0.3], n: "01", tag: "L'arrivée", title: "Une rue plantée", text: "Palmiers dattiers et jacarandas en fleur le long des trottoirs, haies taillées devant chaque jardin." },
  { shot: 1, at: [0.42, 0.66], n: "02", tag: "Les façades", title: "Pilastres et corniches", text: "Huit blocs blancs de deux étages, menuiseries bronze, entrées en arc." },
  { shot: 1, at: [0.76, 0.97], n: "03", tag: "Le dernier niveau", title: "Les terrasses", text: "Au deuxième étage, les logements s'ouvrent sur des terrasses abritées par des pergolas." },
  { shot: 2, at: [0.08, 0.92], n: "04", tag: "Duplex A0-1", title: "Côté piscine", text: "118 m² de jardin, la plage en bois et la piscine, de plain-pied avec le séjour." },
  { shot: 3, at: [0.04, 0.3], n: "05", tag: "Duplex A0-1", title: "On entre", text: "Le séjour meublé pour l'exemple, pièces et murs à l'échelle des plans du promoteur." },
  { shot: 3, at: [0.48, 0.95], n: "06", tag: "Duplex A0-1", title: "La cuisine", text: "Îlot central, plan de travail en marbre, ouverte sur la salle à manger." },
];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => t * t * (3 - 2 * t);

export default function JourneyFilm({ manifest, onFail, onUnits, onSite, available, from }) {
  const root = useRef(null), canvas = useRef(null), dark = useRef(null), haze = useRef(null), intro = useRef(null), outro = useRef(null), bar = useRef(null), hint = useRef(null), caps = useRef([]), count = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let scene = null, raf = 0, alive = true, target = 0, cur = 0, last = performance.now(), dirty = true, wasOpen = false, shownN = "";
    const progress = () => { const el = root.current; if (!el) return 0; const r = el.getBoundingClientRect(), t = el.offsetHeight - window.innerHeight; return clamp(-r.top / Math.max(t, 1)); };
    const locate = (p) => {
      const x = p * TOTAL;
      let i = SHOTS.length - 1; for (let k = 0; k < SHOTS.length; k++) if (x < STARTS[k] + SHOTS[k].w) { i = k; break; }
      return [i, clamp((x - STARTS[i]) / SHOTS[i].w)];
    };
    const paint = (p) => {
      const [i, t] = locate(p), s = SHOTS[i];
      if (scene) scene.drawAt(s.seg, s.from + (s.to - s.from) * t);
      // dip to dark around each cut
      let d = 0;
      for (let k = 1; k < SHOTS.length; k++) d = Math.max(d, 1 - clamp(Math.abs(p - STARTS[k] / TOTAL) / CUT));
      if (dark.current) dark.current.style.opacity = ease(d) * 0.92;
      // aerial haze, blended between shots
      const nh = SHOTS[Math.min(i + 1, SHOTS.length - 1)].haze, hz = s.haze + (nh - s.haze) * ease(clamp((t - 0.85) / 0.15));
      if (haze.current) haze.current.style.opacity = hz;
      // overlays
      const io = 1 - ease(clamp(p / 0.07));
      if (intro.current) { intro.current.style.opacity = io; intro.current.style.transform = `translateY(${-(1 - io) * 40}px)`; intro.current.style.visibility = io > 0.01 ? "visible" : "hidden"; }
      const oo = ease(clamp((p - 0.9) / 0.06));
      if (outro.current) { outro.current.style.opacity = oo; outro.current.style.transform = `translateY(${(1 - oo) * 30}px)`; outro.current.style.visibility = oo > 0.01 ? "visible" : "hidden"; }
      if (hint.current) hint.current.style.opacity = 1 - clamp(p / 0.02);
      let n = "";
      CAPS.forEach((c, k) => {
        const el = caps.current[k]; if (!el) return;
        const lt = i === c.shot ? t : i < c.shot ? -1 : 2;
        const v = ease(clamp(Math.min((lt - c.at[0]) / 0.08, (c.at[1] - lt) / 0.08)));
        el.style.opacity = v; el.style.transform = `translateY(${(1 - v) * 22}px)`; el.style.visibility = v > 0.01 ? "visible" : "hidden";
        if (v > 0.5) n = c.n;
      });
      if (count.current && n !== shownN) { shownN = n; count.current.textContent = n ? `${n} / 06` : ""; }
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
    };
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (isOpen()) { wasOpen = true; return; }
      if (wasOpen) { wasOpen = false; dirty = true; }
      target = progress();
      const prev = cur; cur += (target - cur) * (1 - Math.exp(-dt * 5));
      if (Math.abs(target - cur) < 0.00004) cur = target;
      const vis = root.current && root.current.getBoundingClientRect().bottom > 0;
      if ((cur !== prev || dirty) && vis) { paint(cur); dirty = false; }
    };
    paint(0);
    raf = requestAnimationFrame(loop);
    const onResize = () => { dirty = true; };
    window.addEventListener("resize", onResize);
    createFilmScene(canvas.current, manifest)
      .then((sc) => { if (!alive) { sc.dispose(); return; } scene = sc; dirty = true; setReady(true); })
      .catch(() => alive && onFail());
    return () => { alive = false; cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); scene && scene.dispose(); };
  }, [manifest, onFail]);

  return (
    <section className="fm" ref={root} style={{ height: "720vh" }} aria-label="La résidence, de la rue au duplex A0-1">
      <div className="fm-stage">
        <img className={"fm-poster" + (ready ? " off" : "")} src={asset("img/ext/ext4.jpg")} alt="" />
        <canvas ref={canvas} className={"fm-canvas" + (ready ? " on" : "")} aria-hidden="true" />
        <div className="fm-haze" ref={haze} aria-hidden="true" />
        <div className="fm-grade" aria-hidden="true" />
        <div className="fm-grain" aria-hidden="true" />
        <div className="fm-dark" ref={dark} aria-hidden="true" />

        <div className="fm-ui">
          <div className="fm-intro" ref={intro}>
            <p className="fm-kick">Chotrana 1 · La Soukra · Tunis</p>
            <h1>La Jacaranda <span>I</span></h1>
            <p className="fm-lead">Huit blocs blancs sous les jacarandas. Des appartements du S+1 au S+3, des duplex avec jardin et piscine.</p>
            <div className="fm-cta"><button className="btn pri" onClick={onUnits}>Voir les logements</button><button className="btn ghost" onClick={onSite}>Maquette 3D libre</button></div>
          </div>

          {CAPS.map((c, k) => (
            <div className="fm-cap" key={k} ref={(e) => (caps.current[k] = e)}>
              <p className="fm-kick">{c.tag}</p>
              <h2>{c.title}</h2>
              <p>{c.text}</p>
            </div>
          ))}

          <div className="fm-intro fm-outro" ref={outro} style={{ opacity: 0, visibility: "hidden" }}>
            <p className="fm-kick">Le soir</p>
            <h2>Et le soir, les lumières s'allument.</h2>
            <p className="fm-lead">{available} logements encore disponibles{from ? `, à partir de ${from}` : ""}. Plans, prix et visite 3D de chacun.</p>
            <div className="fm-cta"><button className="btn pri" onClick={onUnits}>Choisir mon logement</button><button className="btn ghost" onClick={onSite}>Explorer la maquette</button></div>
          </div>

          <div className="fm-foot">
            <span className="fm-count" ref={count} />
            <div className="fm-bar"><i ref={bar} /></div>
            <span className="fm-hint" ref={hint}>Faites défiler</span>
          </div>
        </div>
      </div>
    </section>
  );
}
