import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "@fontsource/inter-tight/latin-300.css";
import "@fontsource/inter-tight/latin-400.css";
import "@fontsource/inter-tight/latin-500.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "@fontsource/jetbrains-mono/latin-500.css";
import "./styles/site.css";
import "./styles/viewer3d.css";
import "./styles/journey-images.css";

createRoot(document.getElementById("root")).render(<StrictMode><App /></StrictMode>);

// non-home routes / no WebGL: drop the boot screen once React has painted
setTimeout(() => { if (!/^#?\/?$|accueil/.test(location.hash) || !document.querySelector(".fm-live canvas")) window.__bootDone && window.__bootDone(); }, 1500);
