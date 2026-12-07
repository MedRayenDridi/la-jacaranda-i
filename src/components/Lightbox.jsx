import { useEffect, useRef, useState } from "react";

export default function Lightbox({ item, onClose }) {
  const [zoom, setZoom] = useState(false);
  const x = useRef(null);
  useEffect(() => { setZoom(false); if (item) x.current?.focus(); }, [item]);
  if (!item) return null;
  return (
    <div className={"lb on" + (zoom ? " z" : "")} role="dialog" aria-modal="true" aria-label="Image">
      <div className="bar"><span>{item.cap}</span><button ref={x} className="x" onClick={onClose} aria-label="Fermer">×</button></div>
      <div className="sc"><img src={item.src} alt={item.cap} onClick={() => setZoom(!zoom)} /></div>
    </div>
  );
}
