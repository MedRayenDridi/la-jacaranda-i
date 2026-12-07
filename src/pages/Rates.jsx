import { RATES, short, nf, dt, price } from "../lib/format.js";

export default function Rates({ units, status }) {
  const ok = units.filter((u) => status(u) === "dispo");
  return (
    <div className="wrap vw">
      <div className="vh"><div><div className="kicker">Gestion</div><h2 className="h2">Grille tarifaire</h2></div><p>Prix = surface totale × prix au m² du type, plus jardin × 1 500 DT. Parking sous-sol en option.</p></div>
      <div className="tblw"><table>
        <thead><tr><th>Type</th><th className="n">Prix au m²</th><th className="n">Logements</th><th className="n">Disponibles</th><th className="n">Valeur disponible</th></tr></thead>
        <tbody>{Object.entries(RATES).map(([k, r]) => { const l = units.filter((u) => u.type === k), o = l.filter((u) => status(u) === "dispo");
          return <tr key={k}><td>{short(k)}</td><td className="n">{nf(r)} DT</td><td className="n">{l.length}</td><td className="n">{o.length}</td><td className="n">{dt(o.reduce((a, u) => a + price(u), 0))}</td></tr>; })}</tbody>
        <tfoot><tr><td>Total</td><td /><td className="n">{units.length}</td><td className="n">{ok.length}</td><td className="n">{dt(ok.reduce((a, u) => a + price(u), 0))}</td></tr></tfoot>
      </table></div>
      <p className="note">Jardin : 1 500 DT/m². Place de parking sous-sol : 25 000 DT. Les 4 grands duplex (A0-1, B0-4, G0-1, H0-4) ont aussi un sous-sol de 75 m², prix à confirmer. Surfaces : tableau des surfaces L'Archipel.</p>
    </div>
  );
}
