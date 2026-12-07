import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { fumadocsMdx } from "fumadocs-mdx/vite";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import type { PluginOption } from "vite";

// Two Vite copies are installed (vite-plus-core and the one @vitejs/plugin-react types against), so
// TypeScript overflows (TS2321) while merging their `Plugin` types into one array-literal type.
// Filling an `unknown` list through one call skips that merge; the cast back is the only loose spot.
const plugins: Array<unknown> = [];
plugins.push(
  fumadocsMdx(),
  tailwindcss(),
  tanstackStart({ prerender: { enabled: true } }),
  react(),
  // please see https://tanstack.com/start/latest/docs/framework/react/guide/hosting#nitro for guides on hosting
  nitro({ preset: "vercel" }),
);

export default defineConfig({
  server: {
    port: 3000,
  },
  plugins: plugins as Array<PluginOption>,
  resolve: {
    tsconfigPaths: true,
    alias: {
      tslib: "tslib/tslib.es6.js",
    },
  },
});
