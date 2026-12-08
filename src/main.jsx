import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-500.css";
import "@fontsource/ibm-plex-sans/latin-600.css";
import "./styles/site.css";
import "./styles/viewer3d.css";
import "./styles/journey-images.css";

createRoot(document.getElementById("root")).render(<StrictMode><App /></StrictMode>);
