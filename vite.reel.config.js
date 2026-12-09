import { defineConfig } from "vite";
// builds the Instagram-reel recording page (not part of the site)
export default defineConfig({ root: "reel", base: "./", publicDir: false, define: { __BUILD__: JSON.stringify("reel") }, build: { outDir: "/tmp/reeldist", emptyOutDir: true, chunkSizeWarningLimit: 2000 } });
