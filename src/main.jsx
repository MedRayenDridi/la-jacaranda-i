import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles/app.css";
import "./styles/viewer3d.css";
import "./styles/journey-images.css";
import "./styles/polish.css";

createRoot(document.getElementById("root")).render(<StrictMode><App /></StrictMode>);
