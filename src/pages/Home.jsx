import Journey from "../components/Journey.jsx";
import { TYPES, short, m2, dt, price, asset } from "../lib/format.js";
import { useReveal } from "../lib/useReveal.js";
import { useMotion } from "../lib/useMotion.js";
import Words from "../components/Words.jsx";

// words that light up on scroll (see useMotion [data-lit])
const Lit = ({ parts }) => parts.map((p, k) => (typeof p === "string" ? p.split(/(\s+)/).map((w, j) => (/^\s*$/.test(w) ? w : <span className="lw" key={k + "-" + j}>{w}</span>)) : <em key={k}>{p.em.split(/(\s+)/).map((w, j) => (/^\s*$/.test(w) ? w : <span className="lw" key={j}>{w}</span>))}</em>));
const MARQ = ["La Jacaranda I", "Chotrana 1", "La Soukra", "Duplex avec jardin", "Terrasses sous pergola", "Parking en sous-sol", "Rues plantées de jacarandas"];
import { go } from "../lib/useHash.js";

const FEATURES = [
  ["Duplex avec jardin", "Jusqu'à 165 m² de jardin privé, piscine pour les plus grands."],
  ["Terrasses à pergola", "Au deuxième étage, ouvertes sur la façade."],
  ["Parking en sous-sol", "Places en option, 25 000 DT la place."],
  ["Rues plantées", "Haies, palmiers et jacarandas le long des façades."],
];
const GALLERY = [[0, "w", "La façade sur rue, d'un bout à l'autre du bloc"], [1, "h", "L'angle d'un bloc et sa terrasse"], [4, "h", "Façade côté rue"], [3, "t", "La rue intérieure, en journée"], [2, "t", "La même rue, le soir"]];

export default function Home({ units, ext, status, onType, onSite, onReal, onImage }) {
  const ok = units.filter((u) => status(u) === "dispo");
  const from = units.length ? Math.min(...(ok.length ? ok : units).map(price)) : 0;
  useReveal([units.length]);
  useMotion([units.length, ext.length]);
  return (
    <>
      <Journey onUnits={() => go("logements")} onSite={onSite} available={ok.length} from={from ? dt(from) : ""} />

      <section className="sec"><div className="wrap">
        <div className="statement">
          <div className="rv">
            <div className="idx">(02) <span>Le projet</span></div>
            <p className="aside">Chotrana 1, La Soukra. Un quartier résidentiel de villas, au nord de Tunis.</p>
          </div>
          <p className="big" data-lit><Lit parts={["Huit blocs blancs aux pilastres et corniches, des duplex qui s'ouvrent ", { em: "sur leur jardin" }, ", des terrasses sous pergola, et des rues bordées de ", { em: "jacarandas" }, " qui fleurissent au printemps."]} /></p>
        </div>
        <div className="stats rv">
          <div><b><span className="num" data-count="8">8</span></b><span>blocs, de A à H</span></div>
          <div><b><span className="num" data-count={units.length}>{units.length}</span></b><span>logements, du S+1 au duplex</span></div>
          <div><b><span className="num" data-count={ok.length}>{ok.length}</span></b><span>encore disponibles</span></div>
          <div><b>{units.length ? <span className="num" data-count={Math.round(from / 1000)}>{Math.round(from / 1000)}</span> : "–"}<sup>k DT</sup></b><span>pour le premier prix</span></div>
        </div>
      </div></section>

      <div className="marq" aria-hidden="true"><div className="marq-t">{[0, 1].map((k) => <span key={k}>{MARQ.map((m) => <b key={m}>{m}<i>✦</i></b>)}</span>)}</div></div>

      <section className="sec white"><div className="wrap">
        <div className="shead rv"><div><div className="idx">(03) <span>Les logements</span></div><h2 className="h2"><Words>Cinq façons <em>d'habiter</em></Words></h2></div><p>Du deux-pièces au grand duplex avec piscine. Cliquez sur une ligne pour voir les logements de ce type, leurs plans et leurs prix.</p></div>
        <div className="tlist rv">
          {TYPES.map((t) => {
            const l = units.filter((u) => u.type === t), okT = l.filter((u) => status(u) === "dispo"), pic = [...l].sort((a, c) => c.surf - a.surf).find((u) => u.imgs.length);
            if (!l.length) return null;
            const s = l.map((u) => u.surf), lo = Math.min(...s), hi = Math.max(...s), p = Math.min(...(okT.length ? okT : l).map(price));
            return (
              <button className="trow" key={t} style={{ "--i": TYPES.indexOf(t) }} onClick={() => onType(t)}>
                <div className="im">{pic && <img loading="lazy" src={asset("img/thumbs2/" + pic.imgs[0].src)} alt={"Plan type " + short(t)} />}</div>
                <h3>{t.startsWith("DU") ? <>Duplex <em>{t.slice(3)}</em></> : t}</h3>
                <div><span className="k">Surface</span><span className="v">{Math.round(lo) === Math.round(hi) ? m2(lo) : Math.round(lo) + "–" + Math.round(hi)} m²</span></div>
                <div className="hide-s"><span className="k">À partir de</span><span className="v p">{dt(p)}</span></div>
                <div className="av hide-s">{okT.length} sur {l.length} disponibles<i><b style={{ width: (okT.length / l.length) * 100 + "%" }} /></i></div>
                <span className="go" aria-hidden="true">→</span>
              </button>
            );
          })}
        </div>
      </div></section>

      <section className="sec"><div className="wrap split">
        <figure className="ph rv rimg" data-par="0.08"><span className="pimg"><img src={asset("img/ext/ext2.jpg")} alt="Angle d'un bloc de la résidence" loading="lazy" decoding="async" /></span><figcaption><span>Angle d'un bloc, côté rue</span><span>Image de synthèse</span></figcaption></figure>
        <div className="rv">
          <div className="idx">(04) <span>L'architecture</span></div>
          <h2 className="h2"><Words>Le classique, <em>à taille humaine.</em></Words></h2>
          <p className="lead">Deux étages seulement. Des façades blanches rythmées de pilastres, des corniches, des menuiseries couleur bronze. En bas, les duplex prolongent le séjour sur leur jardin ; en haut, les terrasses s'abritent sous des pergolas.</p>
          <ul className="feat">{FEATURES.map(([t, d]) => <li key={t}><b>{t}</b>{d}</li>)}</ul>
        </div>
      </div></section>

      <section className="sec alt"><div className="wrap tri">
        <div className="rv">
          <div className="idx">(05) <span>La maquette</span></div>
          <h2 className="h2"><Words>Faites le tour, <em>à votre rythme.</em></Words></h2>
          <p>La maquette 3D de toute la résidence : les huit blocs, les rues, le parc, de jour comme de nuit. Et un duplex meublé à visiter pièce par pièce, à hauteur d'yeux.</p>
          <div className="cta"><button className="btn pri" onClick={onSite}>Ouvrir la maquette 3D</button><button className="btn" onClick={() => onReal("A0-1")}>Visiter le duplex A0-1</button></div>
        </div>
        <figure className="shot rv rimg" data-par="0.06"><span className="pimg"><img src={asset("img/ext/ext3.jpg")} alt="La rue de la résidence le soir" loading="lazy" decoding="async" /></span><span className="tag">Le soir, rue intérieure</span></figure>
      </div></section>

      <section className="sec"><div className="wrap">
        <div className="shead rv"><div><div className="idx">(06) <span>Galerie</span></div><h2 className="h2"><Words>Vues de <em>la résidence</em></Words></h2></div><p>Images de synthèse du promoteur, non contractuelles.</p></div>
        <div className="gal rv">
          {GALLERY.filter(([i]) => ext[i]).map(([i, c, cap]) => (
            <button key={i} className={c + " rimg"} data-par="0.05" onClick={() => onImage(asset("img/ext/" + ext[i].src), cap)} aria-label={"Agrandir : " + cap}>
              <img src={asset("img/ext/" + ext[i].src)} alt={cap} loading="lazy" decoding="async" />
              <span className="gcap">{cap}<i aria-hidden="true">↗</i></span>
            </button>
          ))}
        </div>
      </div></section>
    </>
  );
}
