import { typeName, isDu } from "../lib/format.js";

export default function Missing({ units, onOpen }) {
  const l = units.filter((u) => !u.imgs.length);
  return (
    <div className="wrap vw">
      <div className="vh"><div><div className="kicker">Gestion</div><h2 className="h2">Plans manquants</h2></div><p>Ces logements n'ont encore aucun plan. Déposez les images dans le dossier du bloc et de l'étage, puis demandez à Claude de mettre l'application à jour.</p></div>
      <div className="mlist">
        {l.map((u) => <button key={u.id} className="mi" onClick={() => onOpen(u.id)}><span><b>{u.id}</b><small>{typeName(u.type)}</small></span><small>Bloc {u.bloc} › {u.floor}{isDu(u) ? " + Etage 1" : ""}</small></button>)}
      </div>
      <p className="path">Dossier : Bureau › Real Estate › Chotrana 1 › Blocs › Bloc X › RDC / Etage 1 / Etage 2</p>
    </div>
  );
}
