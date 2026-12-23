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
    alias: [
      { find: "@octolo/js-dynamic-form-builder", replacement: resolve(root, "packages/builder/src/index.ts") },
      { find: "@octolo/js-dynamic-form", replacement: resolve(root, "packages/core/src/index.ts") },
      { find: "@octolo/js-builder", replacement: resolve(root, "../js-builder/src/index.ts") },
      { find: "@octolo/js-ui", replacement: resolve(root, "../js-ui/src/index.ts") },
      { find: /^@octolo\/js-overlay$/, replacement: resolve(root, "node_modules/@octolo/js-overlay/dist/index.js") },
      { find: /^@octolo\/js-overlay-vue$/, replacement: resolve(root, "node_modules/@octolo/js-overlay-vue/dist/index.js") },
      { find: /^@octolo\/js-overlay-react$/, replacement: resolve(root, "node_modules/@octolo/js-overlay-react/dist/index.js") }
    ]
  }
});
