import { ST, LV, TYPES, m2, dt, price, typeName, short, isDu, asset } from "../lib/format.js";

const I = {
  surf: <path d="M4 4h16v16H4zM4 9h5V4M15 20v-5h5" />,
  bed: <path d="M3 18v-7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7M3 14h18M7 9V6h4v3" />,
  leaf: <path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14zM5 19l7-7" />,
  stair: <path d="M4 20h5v-5h5v-5h6" />,
};
const Ic = ({ k }) => <svg viewBox="0 0 24 24" aria-hidden="true">{I[k]}</svg>;
const rooms = (t) => +t.slice(-1);
const EMPTY = { q: "", bloc: "", type: "", st: "", sort: "code", jar: false };

export default function Units({ units, ext, status, store, gestion, filters, setFilters, onOpen }) {
  const f = filters, set = (k) => (e) => setFilters({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const q = f.q.trim().toLowerCase();
  let l = units.filter((u) => (!f.bloc || u.bloc === f.bloc) && (!f.type || u.type === f.type) && (!f.st || status(u) === f.st) && (!f.jar || u.garden > 0) &&
    (!q || [u.id, u.id.replace("-", ""), gestion ? store[u.id]?.client : "", gestion ? store[u.id]?.notes : "", gestion ? store[u.id]?.phone : ""].join(" ").toLowerCase().includes(q)));
  if (f.sort === "pa") l = [...l].sort((a, c) => price(a) - price(c));
  if (f.sort === "pd") l = [...l].sort((a, c) => price(c) - price(a));
  if (f.sort === "sd") l = [...l].sort((a, c) => c.surf - a.surf);
  const blocs = [...new Set(units.map((u) => u.bloc))];
  const active = !!(f.q || f.bloc || f.type || f.st || f.jar || f.sort !== "code");
  const day = ext[1] || ext[0];
  return (
    <div className="wrap vw">
      <div className="vh"><div><div className="idx">Catalogue <span>— {units.length} logements</span></div><h2 className="h2">Les logements</h2></div><p>Prix indicatifs calculés sur la surface totale, jardin compris. Touchez un logement pour voir ses plans, le détail du prix et la visite 3D.</p></div>
      <div className="filters">
        <div className="q"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg><input value={f.q} onChange={set("q")} type="search" placeholder="Code du logement, ex. A2-2" aria-label="Rechercher" /></div>
        <select value={f.bloc} onChange={set("bloc")} aria-label="Bloc"><option value="">Tous les blocs</option>{blocs.map((b) => <option key={b} value={b}>Bloc {b}</option>)}</select>
        <select value={f.st} onChange={set("st")} aria-label="Statut"><option value="">Tous les statuts</option><option value="dispo">Disponible</option><option value="reserve">Réservé</option><option value="vendu">Vendu</option></select>
        <select value={f.sort} onChange={set("sort")} aria-label="Trier"><option value="code">Par code</option><option value="pa">Prix croissant</option><option value="pd">Prix décroissant</option><option value="sd">Plus grande surface</option></select>
        <label className="ck"><input type="checkbox" checked={f.jar} onChange={set("jar")} /> Avec jardin</label>
        <span className="res-n">{l.length} logement{l.length > 1 ? "s" : ""} sur {units.length}{active && <button className="reset" onClick={() => setFilters(EMPTY)}>Effacer les filtres</button>}</span>
        <div className="pills" role="group" aria-label="Type de logement">
          {["", ...TYPES].map((t) => {
            const n = units.filter((u) => !t || u.type === t).length;
            return <button key={t || "all"} aria-pressed={f.type === t} onClick={() => setFilters({ ...f, type: t })}>{t ? short(t) : "Tous"}<small>{n}</small></button>;
          })}
        </div>
      </div>
      <div className="grid" key={[f.q, f.bloc, f.type, f.st, f.sort, f.jar].join("|")}>
        {l.length ? l.map((u, idx) => {
          const s = status(u), x = store[u.id] || {};
          return (
            <button key={u.id} className={"card s-" + s} style={{ "--i": Math.min(idx, 14) }} onClick={() => onOpen(u.id)}>
              <div className="ph">
                {u.imgs.length ? <><img loading="lazy" src={asset("img/thumbs2/" + u.imgs[0].src)} alt={"Plan " + u.id} /><span className="tag3d">Visite 3D</span></>
                  : gestion ? <div className="miss">Plans manquants</div>
                  : <><img className="ext" loading="lazy" src={asset("img/ext/" + day.src)} alt="" /><span className="soon">Plan sur demande</span></>}
                <span className="st">{ST[s]}</span>
              </div>
              <div className="bd">
                <div className="tp"><h3>{u.id}</h3><span className="ty">{typeName(u.type)}</span></div>
                <ul className="specs">
                  <li><Ic k="surf" />{m2(u.surf)} m²</li>
                  <li><Ic k="bed" />{rooms(u.type)} ch.</li>
                  <li><Ic k="stair" />{isDu(u) ? "RDC + 1er" : LV[u.floor].replace("Rez-de-chaussée", "RDC")}</li>
                  {u.garden > 0 && <li><Ic k="leaf" />{m2(u.garden)} m²</li>}
                </ul>
                <div className="pz"><small>Prix indicatif</small><span className="pr">{dt(price(u))}</span><span className="go" aria-hidden="true">→</span></div>
                {gestion && x.client && <div className="cl">Client : {x.client}</div>}
              </div>
            </button>
          );
        }) : <div className="empty">Aucun logement ne correspond à ces filtres.</div>}
      </div>
    </div>
  );
}
