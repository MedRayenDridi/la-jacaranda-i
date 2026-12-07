import Journey from "../components/Journey.jsx";
import { TYPES, short, m2, dt, price, asset } from "../lib/format.js";
import { useReveal } from "../lib/useReveal.js";
import { go } from "../lib/useHash.js";

const FEATURES = [
  ["Duplex avec jardin", "Jusqu'à 165 m² de jardin privé, piscine pour les plus grands.", <path key="a" d="M3 20h18M5 20v-6l7-5 7 5v6M10 20v-4h4v4" />],
  ["Terrasses à pergola", "Au deuxième étage, ouvertes sur la façade.", <path key="b" d="M3 9h18M5 9v11M19 9v11M7 5l-2 4M12 5v4M17 5l2 4M3 20h18" />],
  ["Parking en sous-sol", "Places disponibles en option, 25 000 DT.", <><rect key="c" x="4" y="4" width="16" height="16" rx="2" /><path key="d" d="M9 16V8h4a2.5 2.5 0 0 1 0 5H9" /></>],
  ["Rues plantées", "Haies, palmiers et jacarandas le long des façades.", <path key="e" d="M12 21V11M12 11c-4 0-6-3-6-6 3 0 6 2 6 6zm0 0c4 0 6-3 6-6-3 0-6 2-6 6z" />],
];
const GALLERY = [[0, "w"], [1, "h"], [4, "h"], [3, "t"], [2, "t"]];

export default function Home({ units, ext, status, onType, onSite, onReal, onImage }) {
  const ok = units.filter((u) => status(u) === "dispo");
  const from = units.length ? Math.min(...(ok.length ? ok : units).map(price)) : 0;
  useReveal([units.length]);
  return (
    <>
      <Journey onUnits={() => go("logements")} onSite={onSite} available={ok.length} from={from ? dt(from) : ""} />

      <section className="sec"><div className="wrap">
        <div className="statement rv">
          <div className="kicker">La Jacaranda I</div>
          <p className="big">Huit blocs blancs aux <em>pilastres et corniches</em>, des duplex qui s'ouvrent sur leur jardin, des terrasses sous pergola et des rues bordées de <em>jacarandas</em>.</p>
        </div>
        <div className="stats rv">
          <div><b>8</b><span>Blocs, de A à H</span></div>
          <div><b>{units.length}</b><span>Logements</span></div>
          <div><b>{ok.length}</b><span>Disponibles</span></div>
          <div><b>{units.length ? Math.round(from / 1000) + "k" : "–"}</b><span>DT, prix d'entrée</span></div>
        </div>
      </div></section>

      <section className="sec alt"><div className="wrap">
        <div className="shead rv"><div><div className="kicker">Les résidences</div><h2 className="h2">Cinq façons <em>d'habiter</em></h2></div><p>Du deux-pièces au duplex de 240 m². Choisissez un type pour voir les logements, leurs plans et leurs prix.</p></div>
        <div className="typos">
          {TYPES.map((t, n) => {
            const l = units.filter((u) => u.type === t), okT = l.filter((u) => status(u) === "dispo"), pic = [...l].sort((a, c) => c.surf - a.surf).find((u) => u.imgs.length);
            if (!l.length) return null;
            const s = l.map((u) => u.surf), lo = Math.min(...s), hi = Math.max(...s), p = Math.min(...(okT.length ? okT : l).map(price));
            return (
              <button className="typo rv" style={{ transitionDelay: n * 70 + "ms" }} key={t} onClick={() => onType(t)}>
                <div className="im">{pic && <img loading="lazy" src={asset("img/thumbs2/" + pic.imgs[0].src)} alt={"Plan type " + short(t)} />}</div>
                <div className="bd">
                  <h3>{short(t)}</h3>
                  <div className="sub">{Math.round(lo) === Math.round(hi) ? m2(lo) : Math.round(lo) + " à " + Math.round(hi)} m²{t.startsWith("DU") ? " · jardin privé" : ""}</div>
                  <div className="pr">À partir de<b>{dt(p)}</b></div>
                  <div className="avbar"><i style={{ width: (okT.length / l.length) * 100 + "%" }} /></div>
                  <div className="av">{okT.length} disponible{okT.length > 1 ? "s" : ""} sur {l.length}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div></section>

      <section className="sec"><div className="wrap split">
        <div className="ph"><img src={asset("img/ext/ext2.jpg")} alt="Angle d'un bloc de la résidence" loading="lazy" /></div>
        <div className="rv">
          <div className="kicker">L'architecture</div>
          <h2 className="h2">Le classicisme, <em>à hauteur d'homme.</em></h2>
          <p className="lead">Deux étages seulement, des façades blanches rythmées de pilastres, des corniches et des menuiseries bronze. Au rez-de-chaussée, les duplex prolongent le séjour sur leur jardin ; au dernier niveau, les terrasses s'abritent sous des pergolas.</p>
          <ul className="feat">
            {FEATURES.map(([t, d, icon]) => <li key={t}><svg viewBox="0 0 24 24" aria-hidden="true">{icon}</svg><span><b>{t}</b>{d}</span></li>)}
          </ul>
        </div>
      </div></section>

      <section className="dark">
        <img className="bgimg" src={asset("img/ext/ext3.jpg")} alt="" loading="lazy" />
        <div className="wrap rv">
          <div className="kicker">En 3D</div>
          <h2 className="h2" style={{ maxWidth: "14ch" }}>Visitez la résidence <em>avant sa livraison.</em></h2>
          <p>Faites le tour des huit blocs depuis la rue, de jour comme de nuit, traversez le parc, puis entrez dans un duplex meublé, pièce par pièce, à hauteur d'yeux.</p>
          <div className="cta"><button className="btn pri" onClick={onSite}>Maquette 3D de la résidence</button><button className="btn light" onClick={() => onReal("A0-1")}>Visiter le duplex A0-1</button></div>
        </div>
      </section>

      <section className="sec"><div className="wrap">
        <div className="shead rv"><div><div className="kicker">Galerie</div><h2 className="h2">Vues de <em>la résidence</em></h2></div><p>Images de synthèse du projet, non contractuelles.</p></div>
        <div className="gal rv">
          {GALLERY.filter(([i]) => ext[i]).map(([i, c]) => (
            <button key={i} className={c} onClick={() => onImage(asset("img/ext/" + ext[i].src), "Résidence La Jacaranda I")} aria-label={"Agrandir la vue " + (i + 1)}>
              <img src={asset("img/ext/" + ext[i].src)} alt="Vue de la résidence" loading="lazy" />
            </button>
          ))}
        </div>
      </div></section>
    </>
  );
}
