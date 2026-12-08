import { ST, typeName, isDu, dt, price, m2 } from "../lib/format.js";

function Chip({ u, up, status, onOpen }) {
  const s = status(u);
  return (
    <button className={`chip s-${s}${up ? " up" : ""}${u.imgs.length ? "" : " nophoto"}`} onClick={() => onOpen(u.id)} aria-label={`${u.id}, ${typeName(u.type)}, ${ST[s]}`} data-tip={`${m2(u.surf)} m² · ${dt(price(u))}`}>
      <b>{u.id}{up ? " ↑" : ""}</b><small>{u.type.replace("DU ", "Dx ")}</small>
    </button>
  );
}

export default function Availability({ units, status, onOpen }) {
  const n = { dispo: 0, reserve: 0, vendu: 0 };
  units.forEach((u) => n[status(u)]++);
  const blocs = [...new Set(units.map((u) => u.bloc))];
  const Row = ({ label, children }) => (
    <div className="lvl"><small>{label}</small><div className="chips">{children.length ? children : <small style={{ color: "var(--mute)", paddingTop: 10 }}>—</small>}</div></div>
  );
  return (
    <div className="wrap vw">
      <div className="vh"><div><p className="lbl">Disponibilités / blocs A à H</p><h2 className="h2">Les huit blocs</h2></div>
        <div className="legend"><span className="s-dispo">Disponible</span><span className="s-reserve">Réservé</span><span className="s-vendu">Vendu</span><span className="lg-up">Étage d'un duplex</span><span className="lg-ph gestion-only">Plans manquants</span></div>
      </div>
      <div className="sumcards">
        {Object.keys(n).map((k) => <div key={k} className={"s-" + k}><b>{n[k]}</b><span>{ST[k].toLowerCase()}{n[k] > 1 ? "s" : ""}</span><i><em style={{ width: (units.length ? (n[k] / units.length) * 100 : 0) + "%" }} /></i></div>)}
        <div className="tot"><b>{units.length}</b><span>logements au total</span><i /></div>
      </div>
      <div className="board">
        {blocs.map((b, bi) => {
          const us = units.filter((u) => u.bloc === b), ok = us.filter((u) => status(u) === "dispo").length;
          const at = (fl) => us.filter((u) => u.floor === fl).map((u) => <Chip key={u.id} u={u} status={status} onOpen={onOpen} />);
          return (
            <article className="bloc" key={b} style={{ "--i": bi }}>
              <header><h3>Bloc {b}</h3><span className={ok ? "" : "full"}>{ok ? <><b>{ok}</b> / {us.length} disponibles</> : "Complet"}</span></header>
              <Row label="2e étage">{at("Etage 2")}</Row>
              <Row label="1er étage">{[...at("Etage 1"), ...us.filter(isDu).map((u) => <Chip key={u.id + "up"} u={u} up status={status} onOpen={onOpen} />)]}</Row>
              <Row label="RDC">{at("RDC")}</Row>
            </article>
          );
        })}
      </div>
    </div>
  );
}
