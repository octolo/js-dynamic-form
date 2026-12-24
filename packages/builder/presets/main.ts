import * as JSDynamicForm from "../../core/src/index.ts";
import * as JSDynamicFormBuilder from "../src/index.ts";
import { initializeDemoShell } from "./demo-shell.ts";
import * as JSDynamicFormReactPreview from "./framework-preview-react.tsx";
import * as JSDynamicFormVuePreview from "./framework-preview-vue.ts";
import { bootDemoPage } from "@octolo/js-builder";
import {
  formDemoCodeSources,
  initializePresetPage,
  validatePresets
} from "./page.js";

import "@octolo/js-overlay/style.css";
import "../../core/src/style.css";
import "../src/style.css";
import "./demo-shell.css";

Object.assign(globalThis, {
  JSDynamicForm,
  JSDynamicFormBuilder,
  JSDynamicFormDemo: { initializeDemoShell },
  JSDynamicFormReactPreview,
  JSDynamicFormVuePreview
});

await import("./presets-data.js");
await import("./catalog.js");

bootDemoPage({
  sources: formDemoCodeSources,
  initializeDemoShell,
  catalog: (globalThis as { JSDynamicFormPresetCatalog?: unknown }).JSDynamicFormPresetCatalog,
  validatePresets,
  initializePresetPage
});
