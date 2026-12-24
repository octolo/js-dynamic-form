import { bootDemoPage } from "@octolo/js-builder";
import {
  formDemoCodeSources,
  initializePresetPage,
  validatePresets
} from "./page.js";

bootDemoPage({
  sources: formDemoCodeSources,
  missingDemoMessage:
    "Missing demo shell bundle. Run `npm run build` before opening index.html via file://.",
  getDemo: () => globalThis.JSDynamicFormDemo,
  catalog: globalThis.JSDynamicFormPresetCatalog,
  validatePresets,
  initializePresetPage
});
