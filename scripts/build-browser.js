import * as esbuild from "esbuild";
import { spawnSync } from "node:child_process";
import { mkdir, rm } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

await import("./sync-ui-css.js");

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const core = resolve(root, "packages/core");
const builder = resolve(root, "packages/builder");
const webComponent = resolve(root, "packages/web-component");
const reactPackage = resolve(root, "packages/react");
const vuePackage = resolve(root, "packages/vue");

function emitDeclarations(project) {
  const tsc = resolve(root, "node_modules/typescript/lib/tsc.js");
  const result = spawnSync(process.execPath, [tsc, "-p", project], {
    cwd: root,
    stdio: "inherit"
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function coreGlobal() {
  return {
  name: "js-dynamic-form-global",
  setup(build) {
    build.onResolve({ filter: /^@octolo\/js-dynamic-form$/ }, (args) => ({
      path: args.path,
      namespace: "js-dynamic-form-global"
    }));
    build.onLoad({ filter: /.*/, namespace: "js-dynamic-form-global" }, () => ({
      contents: `const api = globalThis.JSDynamicForm;
export const configureForm = api.configureForm;
export const resetFormConfiguration = api.resetFormConfiguration;
export const contrastColor = api.contrastColor;
export const createSemanticPalette = api.createSemanticPalette;
export const formHTML = api.formHTML;
export const isValidRadius = api.isValidRadius;
export const createField = api.createField;
export const renderForm = api.renderForm;
export const readForm = api.readForm;
export const writeForm = api.writeForm;
export const setFormErrors = api.setFormErrors;
export const clearFormErrors = api.clearFormErrors;
export const validateForm = api.validateForm;
export const destroyForm = api.destroyForm;
export const escapeHtml = api.escapeHtml;
`,
      loader: "js"
    }));
  }
  };
}

for (const directory of [core, builder, webComponent, reactPackage, vuePackage]) {
  await rm(resolve(directory, "dist"), { recursive: true, force: true });
}

await mkdir(resolve(core, "dist"), { recursive: true });
await mkdir(resolve(core, "browser"), { recursive: true });
await mkdir(resolve(builder, "dist"), { recursive: true });
await mkdir(resolve(builder, "browser"), { recursive: true });

await esbuild.build({
  absWorkingDir: core,
  entryPoints: [resolve(core, "src/path.ts")],
  outfile: resolve(core, "dist/path.js"),
  bundle: true,
  minify: true,
  format: "esm",
  platform: "neutral",
  target: "es2022",
  logLevel: "warning"
});

await esbuild.build({
  absWorkingDir: core,
  entryPoints: [resolve(core, "src/index.ts")],
  outfile: resolve(core, "dist/index.js"),
  bundle: true,
  minify: true,
  format: "esm",
  platform: "neutral",
  target: "es2022",
  sourcemap: true,
  logLevel: "warning"
});

await esbuild.build({
  absWorkingDir: core,
  entryPoints: [resolve(core, "src/index.ts")],
  outfile: resolve(core, "browser/js-dynamic-form.js"),
  bundle: true,
  minify: true,
  format: "iife",
  globalName: "JSDynamicForm",
  platform: "browser",
  target: "es2022",
  logLevel: "warning"
});

emitDeclarations("packages/core/tsconfig.json");
emitDeclarations("test/tsconfig.json");

await esbuild.build({
  absWorkingDir: builder,
  entryPoints: [resolve(builder, "src/model.ts")],
  outfile: resolve(builder, "dist/model.js"),
  bundle: true,
  minify: true,
  format: "esm",
  platform: "neutral",
  target: "es2022",
  logLevel: "warning"
});

await esbuild.build({
  absWorkingDir: builder,
  entryPoints: [resolve(builder, "src/index.ts")],
  outfile: resolve(builder, "dist/index.js"),
  bundle: true,
  minify: true,
  format: "esm",
  platform: "neutral",
  target: "es2022",
  external: ["@octolo/js-dynamic-form"],
  sourcemap: true,
  logLevel: "warning"
});

await esbuild.build({
  absWorkingDir: builder,
  entryPoints: [resolve(builder, "src/index.ts")],
  outfile: resolve(builder, "browser/js-dynamic-form-builder.js"),
  bundle: true,
  minify: true,
  format: "iife",
  globalName: "JSDynamicFormBuilder",
  platform: "browser",
  target: "es2022",
  logLevel: "warning",
  plugins: [coreGlobal()]
});

await esbuild.build({
  absWorkingDir: builder,
  entryPoints: [resolve(builder, "presets/demo-shell.ts")],
  outfile: resolve(builder, "browser/js-dynamic-form-demo.js"),
  bundle: true,
  minify: true,
  format: "iife",
  globalName: "JSDynamicFormDemo",
  platform: "browser",
  target: "es2022",
  logLevel: "warning",
  plugins: [coreGlobal()]
});

await esbuild.build({
  absWorkingDir: builder,
  entryPoints: [resolve(builder, "presets/static-boot.js")],
  outfile: resolve(builder, "browser/js-dynamic-form-demo-boot.js"),
  bundle: true,
  minify: true,
  format: "iife",
  platform: "browser",
  target: "es2022",
  logLevel: "warning"
});

await esbuild.build({
  absWorkingDir: builder,
  entryPoints: [resolve(builder, "presets/framework-preview-react.tsx")],
  outfile: resolve(builder, "browser/js-dynamic-form-react-preview.js"),
  bundle: true,
  minify: true,
  format: "iife",
  globalName: "JSDynamicFormReactPreview",
  platform: "browser",
  target: "es2022",
  jsx: "automatic",
  logLevel: "warning",
  plugins: [coreGlobal()]
});

await esbuild.build({
  absWorkingDir: builder,
  entryPoints: [resolve(builder, "presets/framework-preview-vue.ts")],
  outfile: resolve(builder, "browser/js-dynamic-form-vue-preview.js"),
  bundle: true,
  minify: true,
  format: "iife",
  globalName: "JSDynamicFormVuePreview",
  platform: "browser",
  target: "es2022",
  logLevel: "warning",
  plugins: [coreGlobal()]
});

emitDeclarations("packages/builder/tsconfig.json");

await mkdir(resolve(webComponent, "dist"), { recursive: true });
await mkdir(resolve(webComponent, "browser"), { recursive: true });

await esbuild.build({
  absWorkingDir: webComponent,
  entryPoints: [resolve(webComponent, "src/index.ts")],
  outfile: resolve(webComponent, "dist/index.js"),
  bundle: true,
  minify: true,
  format: "esm",
  platform: "neutral",
  target: "es2022",
  external: ["@octolo/js-dynamic-form"],
  sourcemap: true,
  logLevel: "warning"
});

await esbuild.build({
  absWorkingDir: webComponent,
  entryPoints: [resolve(webComponent, "src/index.ts")],
  outfile: resolve(webComponent, "browser/js-dynamic-form-element.js"),
  bundle: true,
  minify: true,
  format: "iife",
  globalName: "JSDynamicFormElement",
  platform: "browser",
  target: "es2022",
  logLevel: "warning",
  plugins: [coreGlobal()]
});

emitDeclarations("packages/web-component/tsconfig.json");

await mkdir(resolve(reactPackage, "dist"), { recursive: true });
await esbuild.build({
  absWorkingDir: reactPackage,
  entryPoints: [resolve(reactPackage, "src/index.tsx")],
  outfile: resolve(reactPackage, "dist/index.js"),
  bundle: true,
  minify: true,
  format: "esm",
  platform: "neutral",
  target: "es2022",
  jsx: "automatic",
  external: ["@octolo/js-dynamic-form", "@octolo/js-overlay", "@octolo/js-overlay-react", "react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  sourcemap: true,
  logLevel: "warning"
});
emitDeclarations("packages/react/tsconfig.json");

await mkdir(resolve(vuePackage, "dist"), { recursive: true });
await esbuild.build({
  absWorkingDir: vuePackage,
  entryPoints: [resolve(vuePackage, "src/index.ts")],
  outfile: resolve(vuePackage, "dist/index.js"),
  bundle: true,
  minify: true,
  format: "esm",
  platform: "neutral",
  target: "es2022",
  external: ["@octolo/js-dynamic-form", "@octolo/js-overlay", "@octolo/js-overlay-vue", "vue"],
  sourcemap: true,
  logLevel: "warning"
});
emitDeclarations("packages/vue/tsconfig.json");
