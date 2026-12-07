import { ST, LV, m2, dt, price, typeName, isDu, asset } from "../lib/format.js";

export default function Units({ units, ext, status, store, gestion, filters, setFilters, onOpen }) {
  const f = filters, set = (k) => (e) => setFilters({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const q = f.q.trim().toLowerCase();
  let l = units.filter((u) => (!f.bloc || u.bloc === f.bloc) && (!f.type || u.type === f.type) && (!f.st || status(u) === f.st) && (!f.jar || u.garden > 0) &&
    (!q || [u.id, u.id.replace("-", ""), gestion ? store[u.id]?.client : "", gestion ? store[u.id]?.notes : "", gestion ? store[u.id]?.phone : ""].join(" ").toLowerCase().includes(q)));
  if (f.sort === "pa") l = [...l].sort((a, c) => price(a) - price(c));
  if (f.sort === "pd") l = [...l].sort((a, c) => price(c) - price(a));
  if (f.sort === "sd") l = [...l].sort((a, c) => c.surf - a.surf);
  const blocs = [...new Set(units.map((u) => u.bloc))];
  const day = ext[1] || ext[0];
  return (
    <div className="wrap vw">
      <div className="vh"><div><div className="idx">Catalogue <span>— {units.length} logements</span></div><h2 className="h2">Les logements</h2></div><p>Prix indicatifs calculés sur la surface totale, jardin compris. Touchez un logement pour voir ses plans, le détail du prix et la visite 3D.</p></div>
      <div className="filters">
        <div className="q"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg><input value={f.q} onChange={set("q")} type="search" placeholder="Code du logement, ex. A2-2" aria-label="Rechercher" /></div>
        <select value={f.bloc} onChange={set("bloc")} aria-label="Bloc"><option value="">Tous les blocs</option>{blocs.map((b) => <option key={b} value={b}>Bloc {b}</option>)}</select>
        <select value={f.type} onChange={set("type")} aria-label="Type"><option value="">Tous les types</option><option>S+1</option><option>S+2</option><option>S+3</option><option value="DU S+2">Duplex S+2</option><option value="DU S+3">Duplex S+3</option></select>
        <select value={f.st} onChange={set("st")} aria-label="Statut"><option value="">Tous les statuts</option><option value="dispo">Disponible</option><option value="reserve">Réservé</option><option value="vendu">Vendu</option></select>
        <select value={f.sort} onChange={set("sort")} aria-label="Trier"><option value="code">Par code</option><option value="pa">Prix croissant</option><option value="pd">Prix décroissant</option><option value="sd">Plus grande surface</option></select>
        <label className="ck"><input type="checkbox" checked={f.jar} onChange={set("jar")} /> Avec jardin</label>
        <span className="res-n">{l.length} logement{l.length > 1 ? "s" : ""} sur {units.length}</span>
      </div>
      <div className="grid">
        {l.length ? l.map((u) => {
          const s = status(u), x = store[u.id] || {};
          return (
            <button key={u.id} className={"card s-" + s} onClick={() => onOpen(u.id)}>
              <div className="ph">
                {u.imgs.length ? <><img loading="lazy" src={asset("img/thumbs2/" + u.imgs[0].src)} alt={"Plan " + u.id} /><span className="tag3d">Visite 3D</span></>
                  : gestion ? <div className="miss">Plans manquants</div>
                  : <><img className="ext" loading="lazy" src={asset("img/ext/" + day.src)} alt="" /><span className="soon">Plan sur demande</span></>}
                <span className="st">{ST[s]}</span>
              </div>
              <div className="bd">
                <div className="tp"><h3>{u.id}</h3><span className="pr">{dt(price(u))}</span></div>
                <div className="ty">{typeName(u.type)} · {LV[u.floor]}{isDu(u) ? " et 1er" : ""}</div>
                <div className="meta">{m2(u.surf)} m²{u.garden ? ` · jardin ${m2(u.garden)} m²` : ""}{u.ssol ? ` · sous-sol ${u.ssol} m²` : ""}</div>
                {gestion && x.client && <div className="cl">Client : {x.client}</div>}
              </div>
            </button>
          );
        }) : <div className="empty">Aucun logement ne correspond à ces filtres.</div>}
      </div>
    </div>
  );
}
