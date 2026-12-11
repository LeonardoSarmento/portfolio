import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";

export default defineConfig({
  // A second stack (the e2e proofs) next to a dev server must not share the optimized-dependencies cache.
  cacheDir: process.env.VITE_CACHE_DIR || undefined,
  server: {
    port: Number(process.env.WEB_PORT ?? 3001),
    // In a proof the port is fixed (it is the CORS origin): fail instead of quietly moving to another one.
    strictPort: Boolean(process.env.WEB_PORT),
  },
  resolve: {
    tsconfigPaths: true,
  },
  plugins: [tailwindcss(), tanstackStart(), viteReact()],
});
