import { TYPES, short, m2, dt, price, asset } from "../lib/format.js";

const FEATURES = [
  ["Duplex avec jardin", "Jusqu'à 165 m² de jardin privé, piscine pour les plus grands.", <path key="a" d="M3 20h18M5 20v-6l7-5 7 5v6M10 20v-4h4v4" />],
  ["Terrasses à pergola", "Au deuxième étage, sur la façade.", <path key="b" d="M3 9h18M5 9v11M19 9v11M7 5l-2 4M12 5v4M17 5l2 4M3 20h18" />],
  ["Parking en sous-sol", "Places disponibles en option.", <><rect key="c" x="4" y="4" width="16" height="16" rx="2" /><path key="d" d="M9 16V8h4a2.5 2.5 0 0 1 0 5H9" /></>],
  ["Rues plantées", "Haies, palmiers et jacarandas le long des façades.", <path key="e" d="M12 21V11M12 11c-4 0-6-3-6-6 3 0 6 2 6 6zm0 0c4 0 6-3 6-6-3 0-6 2-6 6z" />],
];
const GALLERY = [[0, "w"], [1, "h"], [4, "h"], [3, "t"], [2, "t"]];

export default function Home({ units, ext, status, onType, onSite, onReal, onImage }) {
  const ok = units.filter((u) => status(u) === "dispo");
  const from = units.length ? Math.min(...(ok.length ? ok : units).map(price)) : 0;
  return (
    <>
      <div className="hero">
        <img src={asset("img/ext/ext5.jpg")} alt="Façade de la résidence La Jacaranda I sur rue" />
        <div className="wrap">
          <div className="loc">Chotrana 1, La Soukra</div>
          <h1>La Jacaranda I</h1>
          <p className="lede">Appartements du S+1 au S+3 et duplex avec jardin privé, dans un quartier de villas au nord de Tunis.</p>
          <div className="cta"><a className="btn pri" href="#logements">Voir les logements</a><button className="btn light" onClick={onSite}>Découvrir la résidence en 3D</button></div>
        </div>
        <div className="credit">Image de synthèse</div>
      </div>
      <div className="facts"><div className="wrap">
        <div><b>8</b><span>blocs, de A à H</span></div>
        <div><b>{units.length}</b><span>logements</span></div>
        <div><b>{ok.length}</b><span>encore disponibles</span></div>
        <div><b>{units.length ? Math.round(from / 1000) + " k DT" : "–"}</b><span>prix d'entrée</span></div>
      </div></div>

      <div className="sec"><div className="wrap intro">
        <div className="txt">
          <div className="kicker">La résidence</div>
          <h2 className="h2">Une architecture classique, des jardins, des terrasses.</h2>
          <p>Huit blocs de deux étages aux façades blanches à pilastres et corniches, bordés de haies, de palmiers et de jacarandas. Au dernier niveau, les logements s'ouvrent sur des terrasses abritées par des pergolas ; en rez-de-chaussée, les duplex prolongent le séjour sur un jardin privé.</p>
          <ul className="feat">
            {FEATURES.map(([t, d, icon]) => <li key={t}><svg viewBox="0 0 24 24" aria-hidden="true">{icon}</svg><span><b>{t}</b>{d}</span></li>)}
          </ul>
        </div>
        <div className="collage"><img className="a" src={asset("img/ext/ext2.jpg")} alt="Angle de la résidence" loading="lazy" /><img className="b" src={asset("img/ext/ext4.jpg")} alt="Rue intérieure plantée de jacarandas" loading="lazy" /></div>
      </div></div>

      <div className="sec stone"><div className="wrap">
        <div className="shead"><div><div className="kicker">Les logements</div><h2 className="h2">Cinq façons d'habiter</h2></div><p>Du deux-pièces au duplex de 240 m². Choisissez un type pour voir les logements correspondants.</p></div>
        <div className="typos">
          {TYPES.map((t) => {
            const l = units.filter((u) => u.type === t), okT = l.filter((u) => status(u) === "dispo"), pic = [...l].sort((a, c) => c.surf - a.surf).find((u) => u.imgs.length);
            if (!l.length) return null;
            const s = l.map((u) => u.surf), lo = Math.min(...s), hi = Math.max(...s), p = Math.min(...(okT.length ? okT : l).map(price));
            return (
              <button className="typo" key={t} onClick={() => onType(t)}>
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
      </div></div>

      <div className="dark">
        <img className="bgimg" src={asset("img/ext/ext3.jpg")} alt="" loading="lazy" />
        <div className="wrap">
          <div className="kicker">En 3D</div>
          <h2 className="h2" style={{ maxWidth: "15ch" }}>Visitez la résidence avant sa livraison.</h2>
          <p>Faites le tour des huit blocs depuis la rue, de jour comme de nuit, puis entrez dans un duplex meublé, pièce par pièce, à hauteur d'yeux.</p>
          <div className="cta"><button className="btn pri" onClick={onSite}>Maquette 3D de la résidence</button><button className="btn light" onClick={() => onReal("A0-1")}>Visiter le duplex A0-1</button></div>
        </div>
      </div>

      <div className="sec"><div className="wrap">
        <div className="shead"><div><div className="kicker">Galerie</div><h2 className="h2">Vues de la résidence</h2></div><p>Images de synthèse du projet, non contractuelles.</p></div>
        <div className="gal">
          {GALLERY.filter(([i]) => ext[i]).map(([i, c]) => (
            <button key={i} className={c} onClick={() => onImage(asset("img/ext/" + ext[i].src), "Résidence La Jacaranda I")} aria-label={"Agrandir la vue " + (i + 1)}>
              <img src={asset("img/ext/" + ext[i].src)} alt="Vue de la résidence" loading="lazy" />
            </button>
          ))}
        </div>
      </div></div>
    </>
  );
}
