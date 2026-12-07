import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Relative base: the same build runs on GitHub Pages (/repo/), inside Claude, or any static host.
export default defineConfig({
  plugins: [react()],
  base: "./",
  build: { chunkSizeWarningLimit: 900 },
});
