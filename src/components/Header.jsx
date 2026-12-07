import { useEffect, useState } from "react";

export default function Header({ view, gestion, setGestion, missingCount, sync }) {
  // transparent over the arrival sequence, solid everywhere else
  const [solid, setSolid] = useState(view !== "accueil");
  useEffect(() => {
    const on = () => { const j = document.querySelector(".fm, .jr, .jr3"); setSolid(view !== "accueil" || !j || window.scrollY > j.offsetTop + j.offsetHeight - window.innerHeight - 10); };
    on(); const t1 = setTimeout(on, 400), t2 = setTimeout(on, 1500); window.addEventListener("scroll", on, { passive: true }); window.addEventListener("resize", on);
    return () => { clearTimeout(t1); clearTimeout(t2); window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, [view]);
  const link = (v, label, extra) => (
    <a href={"#" + v} aria-current={view === v ? "page" : undefined} className={extra}>{label}</a>
  );
  const fullscreen = () => {
    try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); } catch (e) { /* not supported */ }
  };
  const tab = (v, label, d) => (
    <a href={"#" + v} aria-current={view === v ? "page" : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>{label}</a>
  );
  return (
    <>
    <header className={"top" + (solid ? "" : " over")}><div className="wrap">
      <a className="brand" href="#accueil"><b>La Jacaranda <em>I</em></b><span>Chotrana 1, La Soukra</span></a>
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
    <nav className="tabbar" aria-label="Navigation">
      {tab("accueil", "Résidence", "M4 11l8-6 8 6v9h-5v-6H9v6H4z")}
      {tab("logements", "Logements", "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z")}
      {tab("blocs", "Blocs", "M4 20V8l5-3 5 3v12M14 20v-8l6-2v10M3 20h18")}
      {gestion && tab("tarifs", "Tarifs", "M5 4h14v16H5zM8 8h8M8 12h8M8 16h5")}
    </nav>
    </>
  );
}
