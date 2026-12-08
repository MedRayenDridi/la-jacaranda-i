import { memo, useEffect } from "react";
import { handleModeClick } from "../three/viewer.js";

// Static overlay markup; its content is driven imperatively by three/viewer.js, so React never re-renders it.
function Viewer3D({ onClose }) {
  useEffect(() => {
    const modes = document.getElementById("v3modes");
    const on = (e) => { const b = e.target.closest(".tg"); if (b) handleModeClick(b); };
    modes.addEventListener("click", on);
    return () => modes.removeEventListener("click", on);
  }, []);
  return (
    <div className="v3" id="v3" role="dialog" aria-modal="true" aria-label="Vue 3D">
      <canvas id="v3c" tabIndex={0} aria-label="Scène 3D" />
      <div id="v3labs" />
      <div className="v3card" id="v3card" aria-live="polite" />
      <div className="v3map" id="v3map" />
      <div className="load" id="v3load"><div className="ld"><svg className="ld-svg" viewBox="0 0 160 90" aria-hidden="true"><path pathLength="1" d="M8 82H152M18 82V40H142V82M18 40l4-6H138l4 6M30 82V58M130 82V58M70 82V62a10 10 0 0 1 20 0V82M38 52h12v12H38zM110 52h12v12h-12zM24 34V22H136V34M40 22V14H120V22M52 30h56" /></svg><p className="ld-k">Jacaranda 1</p><p className="ld-t">Chargement de la 3D</p><div className="ld-bar"><i /></div><span className="ld-pc">00 %</span></div></div>
      <div className="v3intro" id="v3intro" />
      <div className="bar">
        <div><h3 id="v3t">Vue 3D</h3><div className="sub" id="v3s" /></div>
        <div className="grp" id="v3modes" />
        <button className="x" id="v3x" aria-label="Fermer la 3D" onClick={onClose}>×</button>
      </div>
      <div className="pad" aria-label="Déplacement"><span /><button data-mv="f" aria-label="Avancer">▲</button><span /><button data-mv="l" aria-label="Tourner à gauche">◀</button><button data-mv="b" aria-label="Reculer">▼</button><button data-mv="r" aria-label="Tourner à droite">▶</button></div>
      <div className="tour" id="v3tour" />
      <div className="hint" id="v3h" />
      <div className="cred" id="v3cred">Meubles et voitures 3D : Wayfair, DGG, Khronos Group · CC BY 4.0 / CC0</div>
    </div>
  );
}
export default memo(Viewer3D, () => true);
