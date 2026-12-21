import { resolve } from "node:path";
import { defineConfig } from "vite";

const root = resolve(import.meta.dirname);

export default defineConfig({
  root,
  server: {
    host: "127.0.0.1",
    port: 4190,
    strictPort: true,
    open: "/packages/builder/presets/dev.html"
  },
  resolve: {
    alias: {
      "@octolo/js-dynamic-form": resolve(root, "packages/core/src/index.ts"),
      "@octolo/js-dynamic-form-builder": resolve(root, "packages/builder/src/index.ts")
    }
  }
});
