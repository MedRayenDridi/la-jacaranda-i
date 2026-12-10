import { defineConfig } from "vite";
// the reel made from the promoter's renders (not part of the site); images are prepared in /tmp/reel2/public/assets
export default defineConfig({ root: "reel2", base: "./", publicDir: "/tmp/reel2/public", build: { outDir: "/tmp/reel2dist", emptyOutDir: true } });
