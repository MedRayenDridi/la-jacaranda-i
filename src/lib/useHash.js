import { useEffect, useState } from "react";

export const VIEWS = ["accueil", "logements", "blocs", "manquantes", "tarifs"];

export function useHashRoute() {
  const read = () => { const v = (window.location.hash || "#accueil").slice(1); return VIEWS.includes(v) ? v : "accueil"; };
  const [view, setView] = useState(read);
  useEffect(() => {
    const on = () => { setView(read()); window.scrollTo({ top: 0, behavior: "instant" }); };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return view;
}
export const go = (v) => { window.location.hash = "#" + v; };
