import { useEffect, useRef, useState } from "react";
import { ST, LV, RATES, PARK, REAL, m2, nf, dt, base, gard, price, typeName, isDu, asset } from "../lib/format.js";

export default function UnitDialog({ unit: u, ext, status, record, gestion, store, onClose, onImage, on3D, onReal }) {
  const x = record || {};
  const [park, setPark] = useState(+x.parking || 0);
  const [lv, setLv] = useState(0);
  const [form, setForm] = useState({ status: status(u), client: x.client || "", phone: x.phone || "", notes: x.notes || "" });
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const closeRef = useRef(null);

  useEffect(() => { closeRef.current?.focus(); }, [u.id]);
  // live updates from another device, unless the agent is typing
  useEffect(() => {
    if (dirty) return;
    setForm({ status: status(u), client: x.client || "", phone: x.phone || "", notes: x.notes || "" });
    if (gestion) setMsg(x.updatedAt ? "Dernière mise à jour : " + new Date(x.updatedAt).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" }) : "");
  }, [record, gestion]); // eslint-disable-line react-hooks/exhaustive-deps

  const s = status(u), total = price(u) + park * PARK, day = ext[1] || ext[0], front = ext[4] || ext[0];
  const edit = (k) => (e) => { setDirty(true); setForm({ ...form, [k]: e.target.value }); };

  async function save(e) {
    e.preventDefault(); setBusy(true); setMsg("Enregistrement…");
    const body = { status: form.status || "dispo", client: form.client.trim().slice(0, 120), phone: form.phone.trim().slice(0, 40), notes: form.notes.trim().slice(0, 1000), parking: park, updatedAt: new Date().toISOString() };
    try { await store.save(u.id, body); setDirty(false); setMsg("Enregistré ✓"); }
    catch (err) { setMsg(store.canWrite ? "Échec de l'enregistrement, réessayez." : "Vous n'avez pas le droit de modifier ce tableau."); }
    finally { setBusy(false); }
  }
  const sheet = () => {
    const l = ["Résidence La Jacaranda I – Chotrana 1", `${typeName(u.type)} ${u.id} (Bloc ${u.bloc}, ${LV[u.floor]}${isDu(u) ? " + 1er étage" : ""})`, `Surface totale : ${m2(u.surf)} m²`];
    if (u.garden) l.push(`Jardin privé : ${m2(u.garden)} m²`);
    l.push(`Prix : ${dt(price(u))}`);
    if (park) l.push(`+ ${park} parking sous-sol : ${dt(park * PARK)} → total ${dt(total)}`);
    return l.join("\n");
  };
  async function copy() {
    try { await navigator.clipboard.writeText(sheet()); setMsg("Fiche copiée, collez-la dans WhatsApp."); } catch (e) { setMsg(sheet().replace(/\n/g, " · ")); }
  }
  const wa = () => window.open("https://wa.me/?text=" + encodeURIComponent(sheet()), "_blank", "noopener");
  const WaIcon = () => <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.3z"/></svg>;

  return (
    <div className="ov on" role="dialog" aria-modal="true" aria-labelledby="d-title" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="dlg">
        <div className="dh">
          <div><h2 id="d-title">{u.id} <span className={"st s-" + s}>{ST[s]}</span></h2><div className="ty">{typeName(u.type)} · Bloc {u.bloc} · {LV[u.floor]}{isDu(u) ? " et 1er étage" : ""}</div></div>
          <button ref={closeRef} className="x" onClick={onClose} aria-label="Fermer">×</button>
        </div>
        <div className="db">
          <div>
            {REAL[u.id] && <button className="realcta" onClick={() => onReal(u)}><img src={asset("img/ext/" + front.src)} alt="" /><span><b>Visite du logement meublé</b><small>Entrez et parcourez chaque pièce en 3D</small></span><em>Ouvrir →</em></button>}
            {u.imgs.length ? (
              <>
                {u.imgs.length > 1 && <div className="tabs" role="tablist">{u.imgs.map((i, k) => <button key={i.src} role="tab" aria-selected={k === lv} onClick={() => setLv(k)}>{i.label}</button>)}</div>}
                <div className="pg">{u.imgs.map((i, k) => (
                  <figure key={i.src} className={k === lv ? "on" : ""}>
                    <button className="zoom" onClick={() => onImage(asset("img/plans/" + i.src), `${u.id} · ${i.label}`)} aria-label="Agrandir le plan"><img src={asset("img/plans/" + i.src)} alt={`Plan ${u.id}, ${i.label}`} /></button>
                    <figcaption><span>{u.imgs.length > 1 ? "Touchez le plan pour l'agrandir" : i.label + " · touchez pour agrandir"}</span><button className="btn sm" onClick={() => on3D(u, i.src)}>Plan en 3D</button></figcaption>
                  </figure>
                ))}</div>
              </>
            ) : gestion ? <div className="miss dmiss">Plans manquants pour {u.id}<br /><small>À ajouter dans Bloc {u.bloc} › {u.floor}</small></div>
              : <div className="dmiss"><img src={asset("img/ext/" + day.src)} alt="Résidence La Jacaranda I" /><span className="soon">Plan détaillé sur demande</span></div>}
          </div>
          <div>
            <dl>
              <dt>Niveau</dt><dd>{LV[u.floor]}{isDu(u) ? " + 1er étage" : ""}</dd>
              <dt>Surface totale</dt><dd>{m2(u.surf)} m²</dd>
              {u.garden > 0 && <><dt>Jardin privé</dt><dd>{m2(u.garden)} m²</dd></>}
              {u.ssol > 0 && <><dt>Sous-sol</dt><dd>{u.ssol} m²{gestion ? " (prix à confirmer)" : ""}</dd></>}
            </dl>
            <div className="ptitle">Détail du prix</div>
            <div className="price">
              <div className="pl"><span>{m2(u.surf)} m² × {nf(RATES[u.type])} DT</span><span>{dt(base(u))}</span></div>
              {u.garden > 0 && <div className="pl"><span>Jardin · {m2(u.garden)} m² × 1 500 DT</span><span>{dt(gard(u))}</span></div>}
              <div className="pl"><span>Parking sous-sol, 25 000 DT<span className="step"><button onClick={() => { setPark(Math.max(0, park - 1)); setDirty(true); }} aria-label="Moins de parking">−</button><b>{park}</b><button onClick={() => { setPark(Math.min(4, park + 1)); setDirty(true); }} aria-label="Plus de parking">+</button></span></span><span>{dt(park * PARK)}</span></div>
              <div className="pl tot"><span>Total</span><span>{dt(total)}</span></div>
            </div>
            {!gestion && <div className="acts"><button className="btn pri wa" type="button" onClick={wa}><WaIcon />Envoyer sur WhatsApp</button><button className="btn" type="button" onClick={copy}>Copier la fiche</button></div>}
            {gestion && (
              <form onSubmit={save}>
                <div className="seg" role="radiogroup" aria-label="Statut">
                  {Object.entries(ST).map(([k, v]) => <label key={k} className={"s-" + k}><input type="radio" name="st" value={k} checked={form.status === k} onChange={edit("status")} /><span>{v}</span></label>)}
                </div>
                <label className="fld">Client<input value={form.client} onChange={edit("client")} autoComplete="off" /></label>
                <label className="fld">Téléphone<input value={form.phone} onChange={edit("phone")} inputMode="tel" autoComplete="off" /></label>
                <label className="fld">Notes<textarea value={form.notes} onChange={edit("notes")} /></label>
                <div className="acts"><button className="btn pri" type="submit" disabled={busy || !store.canWrite}>Enregistrer</button><button className="btn" type="button" onClick={copy}>Copier la fiche client</button></div>
              </form>
            )}
            <div className="msg">{msg}</div>
          </div>
        </div>
        <div className="dbar"><div><small>Total{park ? ` · ${park} parking` : ""}</small><b>{dt(total)}</b></div><button className="btn pri wa" type="button" onClick={wa}><WaIcon />Envoyer</button></div>
      </div>
    </div>
  );
}
