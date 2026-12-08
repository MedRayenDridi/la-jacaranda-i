import { useEffect, useMemo, useRef, useState } from "react";
import data from "./data.json";
import { statusOf, REAL } from "./lib/format.js";
import { connectStore, BASE } from "./lib/store.js";
import { useHashRoute, go } from "./lib/useHash.js";
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";
import UnitDialog from "./components/UnitDialog.jsx";
import Lightbox from "./components/Lightbox.jsx";
import Viewer3D from "./components/Viewer3D.jsx";
import Home from "./pages/Home.jsx";
import Units from "./pages/Units.jsx";
import Availability from "./pages/Availability.jsx";
import Missing from "./pages/Missing.jsx";
import Rates from "./pages/Rates.jsx";
import { configureViewer, open3D, openReal, openSite, close3D, isOpen } from "./three/viewer.js";

const NO_FILTER = { q: "", bloc: "", type: "", st: "", sort: "code", jar: false };

export default function App() {
  const units = data.units, ext = data.ext;
  const view = useHashRoute();
  const [gestion, setGestionState] = useState(() => { try { return localStorage.getItem("jac-mode") === "g"; } catch (e) { return false; } });
  const [records, setRecords] = useState(BASE);
  const [sync, setSync] = useState({ kind: "connecting", text: "Connexion…" });
  const [openId, setOpenId] = useState(null);
  const [image, setImage] = useState(null);
  const [filters, setFilters] = useState(NO_FILTER);
  const storeRef = useRef(null);

  useEffect(() => { storeRef.current = connectStore(setRecords, setSync); }, []);
  const status = useMemo(() => (u) => statusOf(records, u), [records]);

  // 3D viewer callbacks always see the latest statuses
  const live = useRef({});
  live.current = { status };
  useEffect(() => {
    configureViewer({
      units: () => units,
      status: (u) => live.current.status(u),
      onBloc: (b) => { setFilters({ ...NO_FILTER, bloc: b }); setOpenId(null); go("logements"); },
      onClose: () => { if (!document.querySelector(".ov.on")) document.body.style.overflow = ""; },
    });
  }, [units]);

  const setGestion = (g) => {
    setGestionState(g);
    try { localStorage.setItem("jac-mode", g ? "g" : "p"); } catch (e) { /* private mode */ }
    if (!g && (view === "manquantes" || view === "tarifs")) go("accueil");
  };
  useEffect(() => { document.body.classList.toggle("gestion", gestion); }, [gestion]);
  useEffect(() => { if (!gestion && (view === "manquantes" || view === "tarifs")) go("accueil"); }, [view, gestion]);

  const unit = openId && units.find((u) => u.id === openId);
  useEffect(() => { setOpenId(null); }, [view]);
  useEffect(() => { document.body.style.overflow = unit || image ? "hidden" : ""; }, [unit, image]);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (isOpen()) close3D(); else if (image) setImage(null); else if (openId) setOpenId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [image, openId]);

  const showType = (t) => { setFilters({ ...NO_FILTER, type: t }); go("logements"); };
  const onImage = (src, cap) => setImage({ src, cap });
  const realUnit = (id) => { const u = units.find((x) => x.id === id); if (u && REAL[u.id]) openReal(u); };
  const missingCount = units.filter((u) => !u.imgs.length).length;
  const store = storeRef.current || { canWrite: false, save: async () => {} };

  return (
    <>
      <Header view={view} gestion={gestion} setGestion={setGestion} missingCount={missingCount} sync={sync} />
      <main key={view} className={(view === "accueil" ? "" : "page ") + "pg-in"}>
        {view === "accueil" && <Home units={units} ext={ext} status={status} onType={showType} onSite={openSite} onReal={realUnit} onImage={onImage} onUnit={setOpenId} onBloc={(b) => { setFilters({ ...NO_FILTER, bloc: b }); go("logements"); }} />}
        {view === "logements" && <Units units={units} ext={ext} status={status} store={records} gestion={gestion} filters={filters} setFilters={setFilters} onOpen={setOpenId} />}
        {view === "blocs" && <Availability units={units} status={status} onOpen={setOpenId} />}
        {view === "manquantes" && gestion && <Missing units={units} onOpen={setOpenId} />}
        {view === "tarifs" && gestion && <Rates units={units} status={status} />}
      </main>
      <Footer demo={sync.kind === "demo"} />
      {unit && <UnitDialog key={unit.id} unit={unit} ext={ext} status={status} record={records[unit.id]} gestion={gestion} store={store}
        onClose={() => setOpenId(null)} onImage={onImage} on3D={open3D} onReal={openReal} />}
      <Lightbox item={image} onClose={() => setImage(null)} />
      <Viewer3D onClose={close3D} />
    </>
  );
}
