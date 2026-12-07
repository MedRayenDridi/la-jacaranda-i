import { useEffect, useState } from "react";

export default function Header({ view, gestion, setGestion, missingCount, sync }) {
  // transparent over the arrival sequence, solid everywhere else
  const [solid, setSolid] = useState(view !== "accueil");
  useEffect(() => {
    const on = () => { const j = document.querySelector(".jr"); setSolid(view !== "accueil" || !j || window.scrollY > j.offsetHeight - window.innerHeight - 10); };
    on(); window.addEventListener("scroll", on, { passive: true }); window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, [view]);
  const link = (v, label, extra) => (
    <a href={"#" + v} aria-current={view === v ? "page" : undefined} className={extra}>{label}</a>
  );
  const fullscreen = () => {
    try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); } catch (e) { /* not supported */ }
  };
  return (
    <header className={"top" + (solid ? " solid" : "")}><div className="wrap">
      <a className="brand" href="#accueil"><b>LA JACARANDA I</b><span>Chotrana · La Soukra</span></a>
      <nav className="nav" aria-label="Sections">
        {link("accueil", "La résidence")}
        {link("logements", "Les logements")}
        {link("blocs", "Disponibilités")}
        {gestion && <a href="#manquantes" aria-current={view === "manquantes" ? "page" : undefined}>Photos manquantes{missingCount > 0 && <span className="cnt">{missingCount}</span>}</a>}
        {gestion && link("tarifs", "Tarifs")}
      </nav>
      <div className="tools">
        {gestion && <span className={"sync sync-" + sync.kind}>{sync.text}</span>}
        <a className="btn pri cta-top" href="#logements">Choisir un logement</a>
        <div className="mode" role="group" aria-label="Mode">
          <button aria-pressed={!gestion} onClick={() => setGestion(false)}>Présentation</button>
          <button aria-pressed={gestion} onClick={() => setGestion(true)}>Gestion</button>
        </div>
        <button className="ic fs" onClick={fullscreen} aria-label="Plein écran" title="Plein écran">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
        </button>
      </div>
    </div></header>
  );
}
