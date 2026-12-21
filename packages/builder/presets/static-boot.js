import {
  initializePresetPage,
  showInitializationError,
  validatePresets
} from "./page.js";

try {
  if (!globalThis.JSDynamicFormDemo) {
    throw new TypeError(
      "Missing demo shell bundle. Run `npm run build` before opening index.html via file://."
    );
  }
  const presets = validatePresets(globalThis.JSDynamicFormPresetCatalog);
  initializePresetPage(
    globalThis.JSDynamicFormDemo.initializeDemoShell(),
    presets
  );
} catch (error) {
  showInitializationError(error);
}
