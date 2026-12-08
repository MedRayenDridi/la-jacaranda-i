import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Relative base: the same build runs on GitHub Pages (/repo/), inside Claude, or any static host.
export default defineConfig({
  plugins: [react()],
  base: "./",
  // a stamp for the 3D scripts in public/, so browsers fetch them again after each deploy
  define: { __BUILD__: JSON.stringify(Date.now().toString(36)) },
  build: { chunkSizeWarningLimit: 900 },
});
