import { useEffect, useRef, useState } from "react";
import { createSeqPlayer } from "../three/seqPlayer.js";
import { createVideoPlayer } from "../three/videoPlayer.js";
import { isOpen } from "../three/viewer.js";
import { asset } from "../lib/format.js";
import Words from "./Words.jsx";

/* The arrival, edited like a short film from the Blender frames: only the strongest shots, joined by quick dips
   to dark. Scroll drives the playhead; it follows with a little inertia so it glides rather than jumps.
   seg: 0 site, 1 A0-1 (garden + interior), 2 evening — frame ranges are indices in that segment. */
const LOOK = [ // scroll weight and aerial haze of each shot of the cut (frame ranges come from film/manifest.json)
  { w: 0.13, haze: 0.8 }, // low over the residence, down to the street
  { w: 0.3, haze: 0.2 }, // the planted street, the façades, the arched entrance, the terraces
  { w: 0.16, haze: 0 }, // A0-1: the pool garden
  { w: 0.23, haze: 0 }, // A0-1: living room, kitchen
  { w: 0.15, haze: 0.6 }, // the evening
];
const STARTS = [];
let TOTAL = 0;
for (const s of LOOK) { STARTS.push(TOTAL); TOTAL += s.w; }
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
  const root = useRef(null), vid = useRef(null), cam = useRef(null), label = useRef(null), canvas = useRef(null), dark = useRef(null), haze = useRef(null), intro = useRef(null), outro = useRef(null), bar = useRef(null), hint = useRef(null), caps = useRef([]), count = useRef(null);
  const [ready, setReady] = useState(false), [enter, setEnter] = useState(false);
  useEffect(() => { const t = setTimeout(() => setEnter(true), 120); return () => clearTimeout(t); }, []);

  useEffect(() => {
    let scene = null, raf = 0, alive = true, target = 0, cur = 0, last = performance.now(), dirty = true, wasOpen = false, shownN = "";
    let mx = 0, my = 0, tx = 0, ty = 0, kb = "";
    const capOn = CAPS.map(() => false); let outOn = false;
    const onMouse = (e) => { tx = (e.clientX / window.innerWidth - 0.5) * 2; ty = (e.clientY / window.innerHeight - 0.5) * 2; };
    window.addEventListener("pointermove", onMouse, { passive: true });
    const progress = () => { const el = root.current; if (!el) return 0; const r = el.getBoundingClientRect(), t = el.offsetHeight - window.innerHeight; return clamp(-r.top / Math.max(t, 1)); };
    const locate = (p) => {
      const x = p * TOTAL;
      let i = LOOK.length - 1; for (let k = 0; k < LOOK.length; k++) if (x < STARTS[k] + LOOK[k].w) { i = k; break; }
      return [i, clamp((x - STARTS[i]) / LOOK[i].w)];
    };
    const paint = (p) => {
      const [i, t] = locate(p), s = LOOK[i], [fa, fb] = manifest.shots[i];
      if (scene) scene.draw(fa + (fb - fa) * t * 0.999);
      // dip to dark around each cut
      let d = 0;
      for (let k = 1; k < LOOK.length; k++) d = Math.max(d, 1 - clamp(Math.abs(p - STARTS[k] / TOTAL) / CUT));
      if (dark.current) dark.current.style.opacity = ease(d) * 0.92;
      // aerial haze, blended between shots
      const nh = LOOK[Math.min(i + 1, LOOK.length - 1)].haze, hz = s.haze + (nh - s.haze) * ease(clamp((t - 0.85) / 0.15));
      if (haze.current) haze.current.style.opacity = hz;
      // overlays
      const io = 1 - ease(clamp(p / 0.07));
      if (intro.current) { intro.current.style.opacity = io; intro.current.style.transform = `translateY(${-(1 - io) * 40}px)`; intro.current.style.visibility = io > 0.01 ? "visible" : "hidden"; }
      const oOn = outOn ? p > 0.88 : p > 0.9;
      if (oOn !== outOn && outro.current) { outOn = oOn; outro.current.classList.toggle("on", oOn); }
      if (hint.current) hint.current.style.opacity = 1 - clamp(p / 0.02);
      let n = "", title = "";
      CAPS.forEach((c, k) => {
        const el = caps.current[k]; if (!el) return;
        const lt = i === c.shot ? t : i < c.shot ? -1 : 2;
        const on = lt >= c.at[0] && lt <= c.at[1];
        if (on !== capOn[k]) { capOn[k] = on; el.classList.toggle("on", on); }
        if (on) { n = c.n; title = c.title; }
      });
      if (count.current && n !== shownN) {
        shownN = n; count.current.classList.remove("tick"); void count.current.offsetWidth; count.current.classList.add("tick");
        count.current.textContent = n ? `${n} / 06` : ""; if (label.current) label.current.textContent = title;
      }
      // slow push-in over each shot (a little faster on the aerial and the evening)
      const z = 1.015 + (i === 0 || i === 4 ? 0.07 : 0.045) * ease(t);
      const k = `${z.toFixed(4)}`;
      if (k !== kb && cam.current) { kb = k; cam.current.style.setProperty("--z", k); }
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
    };
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (isOpen()) { wasOpen = true; return; }
      if (wasOpen) { wasOpen = false; dirty = true; }
      target = progress();
      mx += (tx - mx) * (1 - Math.exp(-dt * 3)); my += (ty - my) * (1 - Math.exp(-dt * 3));
      if (cam.current && (Math.abs(tx - mx) > 0.001 || Math.abs(ty - my) > 0.001)) { cam.current.style.setProperty("--mx", (-mx * 10).toFixed(2) + "px"); cam.current.style.setProperty("--my", (-my * 7).toFixed(2) + "px"); }
      const prev = cur; cur += (target - cur) * (1 - Math.exp(-dt * 7));
      if (Math.abs(target - cur) < 0.00004) cur = target;
      const vis = root.current && root.current.getBoundingClientRect().bottom > 0;
      if ((cur !== prev || dirty) && vis) { paint(cur); dirty = false; }
    };
    paint(0);
    raf = requestAnimationFrame(loop);
    const onResize = () => { dirty = true; scene && scene.resize(); };
    window.addEventListener("resize", onResize);
    const onFirst = () => { if (alive) { dirty = true; setReady(true); } };
    try { scene = manifest.hd ? createVideoPlayer(vid.current, manifest, onFirst, onFail) : createSeqPlayer(canvas.current, manifest, onFirst); } catch (e) { onFail(); }
    return () => { alive = false; cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); window.removeEventListener("pointermove", onMouse); scene && scene.dispose(); };
  }, [manifest, onFail]);

  return (
    <section className="fm" ref={root} style={{ height: "720vh" }} aria-label="La résidence, de la rue au duplex A0-1">
      <div className="fm-stage">
        <div className="fm-cam" ref={cam}>
          <img className={"fm-poster" + (ready ? " off" : "")} src={asset("film/000.webp")} alt="" fetchpriority="high" />
          {manifest.hd ? <video ref={vid} className={"fm-canvas fm-video" + (ready ? " on" : "")} aria-hidden="true" muted playsInline disablePictureInPicture tabIndex={-1} />
            : <canvas ref={canvas} className={"fm-canvas" + (ready ? " on" : "")} aria-hidden="true" />}
        </div>
        <div className="fm-haze" ref={haze} aria-hidden="true" />
        <div className="fm-grade" aria-hidden="true" />
        <div className="fm-dark" ref={dark} aria-hidden="true" />

        <div className="fm-ui">
          <div className={"fm-intro" + (enter ? " on" : "")} ref={intro}>
            <p className="fm-kick">Chotrana 1 · La Soukra · Tunis</p>
            <h1><Words start={1}>La Jacaranda <span className="acc">I</span></Words></h1>
            <p className="fm-lead">Huit blocs blancs sous les jacarandas. Des appartements du S+1 au S+3, des duplex avec jardin et piscine.</p>
            <div className="fm-cta"><button className="btn pri" onClick={onUnits}>Voir les logements <span className="arr" aria-hidden="true">→</span></button><button className="btn ghost" onClick={onSite}>Maquette 3D libre</button></div>
          </div>

          {CAPS.map((c, k) => (
            <div className="fm-cap" key={k} ref={(e) => (caps.current[k] = e)}>
              <p className="fm-kick"><span className="n">{c.n}</span>{c.tag}</p>
              <h2><Words>{c.title}</Words></h2>
              <p>{c.text}</p>
            </div>
          ))}

          <div className="fm-intro fm-outro" ref={outro}>
            <p className="fm-kick">Le soir</p>
            <h2><Words>Et le soir, les lumières s'allument.</Words></h2>
            <p className="fm-lead">{available} logements encore disponibles{from ? `, à partir de ${from}` : ""}. Plans, prix et visite 3D de chacun.</p>
            <div className="fm-cta"><button className="btn pri" onClick={onUnits}>Choisir mon logement <span className="arr" aria-hidden="true">→</span></button><button className="btn ghost" onClick={onSite}>Explorer la maquette</button></div>
          </div>

          <div className="fm-foot">
            <span className="fm-count" ref={count} />
            <span className="fm-label" ref={label} />
            <div className="fm-bar"><i ref={bar} />{CAPS.map((c, k) => <em key={k} style={{ left: ((STARTS[c.shot] + c.at[0] * LOOK[c.shot].w) / TOTAL) * 100 + "%" }} />)}</div>
            <span className="fm-hint" ref={hint}><span className="mouse" aria-hidden="true"><i /></span>Faites défiler</span>
          </div>
        </div>
      </div>
    </section>
  );
}
