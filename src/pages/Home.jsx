import Journey from "../components/Journey.jsx";
import { TYPES, short, m2, dt, price, asset } from "../lib/format.js";
import { useReveal } from "../lib/useReveal.js";
import { useMotion } from "../lib/useMotion.js";
import Words from "../components/Words.jsx";

// words that light up on scroll (see useMotion [data-lit])
const Lit = ({ parts }) => parts.map((p, k) => (typeof p === "string" ? p.split(/(\s+)/).map((w, j) => (/^\s*$/.test(w) ? w : <span className="lw" key={k + "-" + j}>{w}</span>)) : <em key={k}>{p.em.split(/(\s+)/).map((w, j) => (/^\s*$/.test(w) ? w : <span className="lw" key={j}>{w}</span>))}</em>));
import { go } from "../lib/useHash.js";

const FEATURES = [
  ["Duplex avec jardin", "Jusqu'à 165 m² de jardin privé, piscine pour les plus grands."],
  ["Terrasses à pergola", "Au deuxième étage, ouvertes sur la façade."],
  ["Parking en sous-sol", "Places en option, 25 000 DT la place."],
  ["Rues plantées", "Haies, palmiers et jacarandas le long des façades."],
];
const GALLERY = [[0, "w", "La façade sur rue, d'un bout à l'autre du bloc"], [1, "h", "L'angle d'un bloc et sa terrasse"], [4, "h", "Façade côté rue"], [3, "t", "La rue intérieure, en journée"], [2, "t", "La même rue, le soir"]];

export default function Home({ units, ext, status, onType, onSite, onReal, onImage, onUnit, onBloc }) {
  const ok = units.filter((u) => status(u) === "dispo");
  const from = units.length ? Math.min(...(ok.length ? ok : units).map(price)) : 0;
  // per-bloc summary for the labels over the residence at the end of the journey
  const blocs = {};
  for (const u of units) { const b = (blocs[u.bloc] = blocs[u.bloc] || { total: 0, ok: 0, types: new Set(), from: 0 }); b.total++; if (status(u) === "dispo") { b.ok++; b.types.add(u.type); b.from = b.from ? Math.min(b.from, price(u)) : price(u); } }
  for (const b of Object.values(blocs)) { const ts = TYPES.filter((t) => b.types.has(t)); b.range = ts.length ? (ts.length > 1 ? short(ts[0]) + " à " + short(ts[ts.length - 1]) : short(ts[0])) : ""; b.fromTxt = b.from ? dt(b.from) : ""; delete b.types; }
  useReveal([units.length]);
  useMotion([units.length, ext.length]);
  return (
    <>
      <Journey onUnits={() => go("logements")} onSite={onSite} onReal={onReal} onUnit={onUnit} hero={units.find((u) => u.id === "A0-1")} heroOk={(u) => status(u) === "dispo"} available={ok.length} from={from ? dt(from) : ""} blocs={blocs} onBloc={onBloc} />

      <section className="sec"><div className="wrap">
        <div className="statement">
          <div className="rv">
            <p className="lbl">02 / Le projet</p>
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

            <section className="sec white"><div className="wrap">
        <div className="shead rv"><div><p className="lbl">03 / Les logements</p><h2 className="h2"><Words>Cinq façons d'habiter</Words></h2></div><p>Du deux-pièces au grand duplex avec piscine. Cliquez sur une ligne pour voir les logements de ce type, leurs plans et leurs prix.</p></div>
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
                
              </button>
            );
          })}
        </div>
      </div></section>

      <section className="sec"><div className="wrap split">
        <figure className="ph rv rimg" data-par="0.08"><span className="pimg"><img src={asset("img/ext/ext2.jpg")} alt="Angle d'un bloc de la résidence" loading="lazy" decoding="async" /></span><figcaption><span>Angle d'un bloc, côté rue</span><span>Image de synthèse</span></figcaption></figure>
        <div className="rv">
          <p className="lbl">04 / L'architecture</p>
          <h2 className="h2"><Words>Le classique, à taille humaine.</Words></h2>
          <p className="lead">Deux étages seulement. Des façades blanches rythmées de pilastres, des corniches, des menuiseries couleur bronze. En bas, les duplex prolongent le séjour sur leur jardin ; en haut, les terrasses s'abritent sous des pergolas.</p>
          <ul className="feat">{FEATURES.map(([t, d]) => <li key={t}><b>{t}</b>{d}</li>)}</ul>
        </div>
      </div></section>

      <section className="sec alt"><div className="wrap tri">
        <div className="rv">
          <p className="lbl">05 / La maquette</p>
          <h2 className="h2"><Words>Faites le tour, à votre rythme.</Words></h2>
          <p>La maquette 3D de toute la résidence : les huit blocs, les rues, le parc, de jour comme de nuit. Et un duplex meublé à visiter pièce par pièce, à hauteur d'yeux.</p>
          <div className="cta"><button className="btn pri" onClick={onSite}>Ouvrir la maquette 3D</button><button className="btn" onClick={() => onReal("A0-1")}>Visiter le duplex A0-1</button></div>
        </div>
        <figure className="shot rv rimg" data-par="0.06"><span className="pimg"><img src={asset("img/ext/ext3.jpg")} alt="La rue de la résidence le soir" loading="lazy" decoding="async" /></span><span className="tag">Le soir, rue intérieure</span></figure>
      </div></section>

      <section className="sec"><div className="wrap">
        <div className="shead rv"><div><p className="lbl">06 / Galerie</p><h2 className="h2"><Words>Vues de la résidence</Words></h2></div><p>Images de synthèse du promoteur, non contractuelles.</p></div>
        <div className="gal rv">
          {GALLERY.filter(([i]) => ext[i]).map(([i, c, cap]) => (
            <button key={i} className={c + " rimg"} data-par="0.05" onClick={() => onImage(asset("img/ext/" + ext[i].src), cap)} aria-label={"Agrandir : " + cap}>
              <img src={asset("img/ext/" + ext[i].src)} alt={cap} loading="lazy" decoding="async" />
              <span className="gcap">{cap}</span>
            </button>
          ))}
        </div>
      </div></section>
    </>
  );
}
