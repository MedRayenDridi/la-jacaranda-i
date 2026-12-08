import { useEffect, useRef, useState } from "react";
import { isOpen, prefetch3D } from "../three/viewer.js";
import Words from "./Words.jsx";
import { m2, dt, price } from "../lib/format.js";

/* The arrival, drawn live from a light 3D scene made for it (three/streetScene.js): the camera follows the
   scroll with a little inertia, and the day turns to evening on the way. Same overlay as the film. */
const CAPS = [
  { at: [0.156, 0.242], n: "01", tag: "Le séjour", title: "La lumière d'abord", text: "Plain-pied sur le jardin, baies vitrées sur toute la largeur.", pos: "l" },
  { at: [0.273, 0.359], n: "02", tag: "Cuisine et repas", title: "Un seul volume", text: "Îlot en marbre, table pour six, ouverts sur le séjour.", pos: "r" },
  { at: [0.429, 0.515], n: "03", tag: "Le jardin", title: "118 m² et la piscine", text: "La plage en bois, de plain-pied avec le séjour.", pos: "lt" },
  { at: [0.546, 0.624], n: "04", tag: "Le soir", title: "La maison s'allume", text: "Le jardin et la piscine éclairés, la nuit tombée.", pos: "r" },
];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => t * t * (3 - 2 * t);

export default function JourneyLive({ onFail, onUnits, onSite, onReal, onUnit, hero, heroOk, available, from, blocs = {}, onBloc }) {
  const root = useRef(null), paper = useRef(null), canvas = useRef(null), label = useRef(null), intro = useRef(null), outro = useRef(null), bar = useRef(null), hint = useRef(null), caps = useRef([]), count = useRef(null), resCard = useRef(null), labs = useRef(null);
  const [ready, setReady] = useState(false), [enter, setEnter] = useState(false);
  useEffect(() => { const t = setTimeout(() => setEnter(true), 120); return () => clearTimeout(t); }, []);

  useEffect(() => {
    let scene = null, raf = 0, alive = true, cur = 0, last = performance.now(), dirty = true, wasOpen = false, shownN = "";
    const capOn = CAPS.map(() => false); let outOn = false, resOn = false;
    const progress = () => { const el = root.current; if (!el) return 0; const r = el.getBoundingClientRect(), t = el.offsetHeight - window.innerHeight; return clamp(-r.top / Math.max(t, 1)); };
    const paint = (p) => {
      if (scene) { scene.draw(p);
        const L = scene.labels && scene.labels(), box = labs.current;
        if (box) { const k = L ? ease(clamp((p - 0.885) / 0.06)) : 0; box.style.opacity = k; box.style.visibility = k > 0.01 ? "visible" : "hidden";
          if (L && k > 0.01) L.forEach((l) => { const el = box.querySelector(`[data-id="${l.id}"]`); if (el) { el.style.transform = `translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px)`; el.style.display = l.vis ? "" : "none"; } }); } document.body.classList.toggle("hero-light", p < 0.125); }
      const io = 1 - ease(clamp(p / 0.07));
      if (intro.current) { intro.current.style.opacity = io; intro.current.style.transform = `translateY(${-(1 - io) * 40}px)`; intro.current.style.visibility = io > 0.01 ? "visible" : "hidden"; }
      const oOn = outOn ? p > 0.69 && p < 0.79 : p > 0.705 && p < 0.775;
      const rOn = resOn ? p > 0.93 : p > 0.945;
      if (rOn !== resOn && resCard.current) { resOn = rOn; resCard.current.classList.toggle("on", rOn); }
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
      if (cur !== prev || dirty || (scene && scene.animates)) { paint(cur); dirty = false; }
    };
    const onResize = () => { dirty = true; };
    window.addEventListener("resize", onResize);
    import("../three/villaScene.js").then(({ createVillaScene }) => {
      if (!alive) return;
      try { scene = createVillaScene(canvas.current); dirty = true; paint(cur); setReady(true); requestAnimationFrame(() => window.__bootDone && window.__bootDone()); const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1)); setTimeout(() => idle(() => prefetch3D()), 3500); } catch (e) { window.__bootDone && window.__bootDone(); onFail(); }
    }).catch(() => onFail());
    raf = requestAnimationFrame(loop);
    return () => { alive = false; document.body.classList.remove("hero-light"); cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); scene && scene.dispose(); };
  }, [onFail]);

  return (
    <section className="fm fm-live" ref={root} style={{ height: "980vh" }} aria-label="Le duplex A0-1, de la maquette au soir, puis toute la résidence">
      <div className="fm-stage">
        <canvas ref={canvas} className={"fm-canvas" + (ready ? " on" : "")} aria-hidden="true" />
        <div className="fm-grade" aria-hidden="true" />
        <div className="fm-labels" ref={labs} aria-hidden="true">
          {["A", "B", "C", "D", "E", "F", "G", "H"].map((b) => { const B = blocs[b] || {}; return (
            <span className="fm-lab" data-id={b} key={b}><button className="in" tabIndex={-1} onClick={() => (onBloc ? onBloc(b) : onUnits())} aria-label={`Bloc ${b} : ${B.ok ?? ""} logements disponibles`}>
              <b>{b}{B.total ? <em className={B.ok ? "ok" : "no"}>{B.ok}</em> : null}</b><small>Bloc</small>
              <span className="tip"><strong>Bloc {b}</strong><span>{B.ok ?? 0} / {B.total ?? 0} disponibles</span>{B.range && <span>{B.range}</span>}{B.fromTxt && <span>dès {B.fromTxt}</span>}<i>Voir les logements</i></span>
            </button></span>); })}
          <span className="fm-lab fm-pin" data-id="A0-1"><button className="in" tabIndex={-1} onClick={() => (hero && onUnit ? onUnit(hero.id) : onUnits())}><b>A0-1</b><small>le duplex visité</small></button></span>
        </div>
        <div className="fm-ui">
          <div className={"fm-intro" + (enter ? " on" : "")} ref={intro}>
            <p className="fm-kick">Résidence — Chotrana 1, La Soukra</p>
            <h1><Words start={1}>Jacaranda 1</Words></h1>
            <p className="fm-lead">Une ligne, toute une maison : le duplex A0-1.<br />Faites défiler pour entrer.</p>
            <div className="fm-cta"><button className="btn pri" onClick={onUnits}>Voir les logements</button><button className="btn ghost" onClick={onSite}>Maquette 3D libre</button></div>
          </div>
          {CAPS.map((c, k) => (
            <div className={"fm-cap p-" + c.pos} key={k} ref={(e) => (caps.current[k] = e)}>
              <p className="fm-kick">{c.n} / {c.tag}</p>
              <h2><Words>{c.title}</Words></h2>
              <p>{c.text}</p>
            </div>
          ))}
          <div className="fm-intro fm-outro fm-spec" ref={outro}>
            <p className="fm-kick">05 / Le duplex A0-1</p>
            <h2><Words>Duplex A0-1</Words></h2>
            {hero && <dl className="fm-dl">
              <div><dt>Type</dt><dd>Duplex S+3</dd></div>
              <div><dt>Surface</dt><dd>{m2(hero.surf)} m²</dd></div>
              <div><dt>Jardin</dt><dd>{m2(hero.garden)} m²</dd></div>
              <div><dt>Sous-sol</dt><dd>{m2(hero.ssol || 0)} m²</dd></div>
              <div><dt>Statut</dt><dd>{heroOk && heroOk(hero) ? "Disponible" : "Réservé"}</dd></div>
              <div><dt>Prix indicatif</dt><dd>{dt(price(hero))}</dd></div>
            </dl>}
            <div className="fm-cta"><button className="btn pri" onClick={() => hero && onUnit ? onUnit(hero.id) : onUnits()}>Voir la fiche</button><button className="btn ghost" onClick={() => onReal ? onReal("A0-1") : onSite()}>Visite 3D meublée</button><button className="btn ghost" onClick={onUnits}>Tous les logements ({available})</button></div>
          </div>
          <div className="fm-intro fm-outro fm-spec fm-res" ref={resCard}>
            <p className="fm-kick">06 / La résidence</p>
            <h2><Words>Huit blocs, un jardin</Words></h2>
            <p className="fm-lead">Huit blocs reliés en anneau autour de deux patios plantés. Jardins privés et piscines tout autour, parking en sous-sol.</p>
            <dl className="fm-dl">
              <div><dt>Blocs</dt><dd>8, de A à H</dd></div>
              <div><dt>Logements</dt><dd>68</dd></div>
              <div><dt>Disponibles</dt><dd>{available}</dd></div>
            </dl>
            <div className="fm-cta"><button className="btn pri" onClick={onSite}>Explorer la maquette 3D</button><button className="btn ghost" onClick={onUnits}>Tous les logements</button></div>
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
