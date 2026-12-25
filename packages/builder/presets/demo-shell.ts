import {
  destroyForm,
  readForm,
  renderForm
} from "@octolo/js-dynamic-form";
import type { FormConfig, FormValues } from "@octolo/js-dynamic-form";
import {
  appearanceColorPreset,
  matchAppearanceColorPreset
} from "@octolo/js-builder";
import type { AppearanceColorPreset } from "@octolo/js-builder";
import {
  createSettingsFormConfig,
  formFlagDefaults,
  formFlagNames,
  type FormFlagName
} from "./settings-config.ts";
import {
  clearedDemoColorPresetValues,
  colorFormValues,
  createColorProbe,
  demoFrameworks,
  initializeDemoShell as mountDemoShell,
  isHexColor,
  isOneOf,
  isRecord,
  readOptionalPixels,
  readPreferenceChoice,
  readPreferenceColors,
  resolveProbeColors,
  saveDemoPreferences,
  workspaceViews
} from "@octolo/js-builder";
import type {
  DemoFormAdapter,
  DemoScheme,
  DemoShellHandle,
  DemoView
} from "@octolo/js-builder";

type FormTheme =
  | "none"
  | "default"
  | "glass"
  | "octolo"
  | "octolo-primary"
  | "octolo-secondary";

const formThemes = [
  "none",
  "default",
  "glass",
  "octolo",
  "octolo-primary",
  "octolo-secondary"
] as const;
type FormSize = "small" | "normal" | "large";

interface DemoPreferences {
  demoScheme?: DemoScheme;
  theme?: FormTheme;
  size?: FormSize;
  radius?: number;
  borderWidth?: number;
  primaryColor?: string;
  secondaryColor?: string;
  view?: DemoView;
  labels?: boolean;
  help?: boolean;
  tooltips?: boolean;
  clearable?: boolean;
  repeatable?: boolean;
  period?: boolean;
  unicode?: boolean;
  inputsDisabled?: boolean;
  inputsRequired?: boolean;
}

export interface DemoFormOptions {
  theme: FormTheme;
  size: FormSize;
  colorScheme: DemoScheme;
  radius?: string;
  borderWidth?: string;
  primaryColor?: string;
  secondaryColor?: string;
  labels?: boolean;
  help?: boolean;
  tooltips?: boolean;
  clearable?: boolean;
  repeatable?: boolean;
  period?: boolean;
  unicode?: boolean;
  inputsDisabled?: boolean;
  inputsRequired?: boolean;
}

const preferencesKey = "jdf-demo-preferences";
const frameworks = demoFrameworks("JSDynamicForm", "form");
const formAdapter: DemoFormAdapter = {
  renderForm: (host, config, options) =>
    renderForm(host, config as FormConfig, options),
  destroyForm,
  readForm
};

function readPreferenceFlags(parsed: Record<string, unknown>, preferences: DemoPreferences): void {
  for (const key of formFlagNames) {
    const flag = parsed[key];
    if (flag === undefined) continue;
    if (typeof flag !== "boolean") throw new TypeError(`Invalid ${key} preference`);
    preferences[key] = flag;
  }
}

function readPreferences(): DemoPreferences {
  const stored = localStorage.getItem(preferencesKey);
  if (stored === null) return {};
  const parsed: unknown = JSON.parse(stored);
  if (!isRecord(parsed)) throw new TypeError("Invalid demo preferences");
  const preferences: DemoPreferences = {
    demoScheme: readPreferenceChoice(
      parsed.demoScheme, ["auto", "light", "dark"],
      "Invalid demo interface color mode"
    ),
    theme: readPreferenceChoice(
      parsed.theme, formThemes, "Invalid form theme preference"
    ),
    size: readPreferenceChoice(
      parsed.size, ["small", "normal", "large"], "Invalid form size preference"
    ),
    ...readPreferenceColors(parsed)
  };
  const radius = readOptionalPixels(parsed.radius, "Invalid form radius preference");
  if (radius !== undefined) preferences.radius = radius;
  const borderWidth = readOptionalPixels(parsed.borderWidth, "Invalid form border width preference");
  if (borderWidth !== undefined) preferences.borderWidth = borderWidth;
  else if (parsed.border === true) preferences.borderWidth = 1;
  if (parsed.view !== undefined) {
    if (!isOneOf(parsed.view, workspaceViews)) {
      throw new TypeError("Invalid workspace view preference");
    }
    preferences.view = parsed.view;
  }
  readPreferenceFlags(parsed, preferences);
  migrateLegacyOctoloTheme(preferences);
  return preferences;
}

function migrateLegacyOctoloTheme(preferences: DemoPreferences): void {
  if (preferences.theme !== "octolo-primary" && preferences.theme !== "octolo-secondary") {
    return;
  }
  const preset = appearanceColorPreset(preferences.theme);
  if (!preferences.primaryColor && preset) preferences.primaryColor = preset.primaryColor;
  if (!preferences.secondaryColor && preset) {
    preferences.secondaryColor = preset.secondaryColor;
  }
  preferences.theme = "octolo";
}

function displayedFormFlag(preferences: DemoPreferences, name: FormFlagName): boolean {
  return typeof preferences[name] === "boolean"
    ? preferences[name]
    : formFlagDefaults[name];
}

function storedFormFlags(preferences: DemoPreferences): Partial<DemoFormOptions> {
  const flags: Partial<DemoFormOptions> = {};
  for (const key of formFlagNames) {
    if (typeof preferences[key] === "boolean") flags[key] = preferences[key];
  }
  return flags;
}

function savePreferences(preferences: DemoPreferences): void {
  saveDemoPreferences(preferencesKey, preferences);
}

function readRadius(value: unknown): number | undefined {
  return readOptionalPixels(value, "Invalid form radius setting");
}

function readBorderWidth(value: unknown): number | undefined {
  return readOptionalPixels(value, "Invalid form border width setting");
}

function matchedAppearancePreset(
  preferences: DemoPreferences
): AppearanceColorPreset | undefined {
  const id = matchAppearanceColorPreset({
    theme: preferences.theme ?? "default",
    radius: preferences.radius === undefined ? undefined : `${preferences.radius}px`,
    primaryColor: preferences.primaryColor ?? "",
    secondaryColor: preferences.secondaryColor ?? ""
  });
  return id ? appearanceColorPreset(id) : undefined;
}

function formColorScheme(preferences: DemoPreferences): DemoScheme {
  return matchedAppearancePreset(preferences)?.colorScheme ??
    preferences.demoScheme ?? "auto";
}

function resolvedColorFormValues(preferences: DemoPreferences): FormValues {
  return resolveProbeColors(
    createColorProbe("jdf-form", { jdfColorScheme: formColorScheme(preferences) }),
    {
      primaryColor: preferences.primaryColor ?? "var(--demo-surface)",
      secondaryColor: preferences.secondaryColor ?? "var(--demo-text)"
    }
  );
}

function getSettingsFormValues(preferences: DemoPreferences): FormValues {
  const values: FormValues = {
    theme: preferences.theme ?? "default",
    colorScheme: formColorScheme(preferences),
    size: preferences.size ?? "normal",
    radius: preferences.radius ?? "",
    borderWidth: preferences.borderWidth ?? "",
    ...Object.fromEntries(
      formFlagNames.map((name) => [name, displayedFormFlag(preferences, name)])
    ),
    ...colorFormValues({
      primaryColor: preferences.primaryColor,
      secondaryColor: preferences.secondaryColor
    }),
    ...resolvedColorFormValues(preferences)
  };
  return {
    ...values,
    colorPreset: matchAppearanceColorPreset({
      theme: typeof values.theme === "string" ? values.theme : "default",
      radius: typeof values.radius === "number" ? `${values.radius}px` : undefined,
      primaryColor: values.primaryColorEnabled === true && typeof values.primaryColor === "string"
        ? values.primaryColor : "",
      secondaryColor: values.secondaryColorEnabled === true && typeof values.secondaryColor === "string"
        ? values.secondaryColor : ""
    })
  };
}

function applyColorPresetValues(
  values: FormValues,
  preset: AppearanceColorPreset
): FormValues {
  const radius = preset.radius ? Number.parseFloat(preset.radius) : "";
  return {
    ...values,
    theme: preset.theme,
    primaryColor: preset.primaryColor,
    primaryColorEnabled: true,
    secondaryColor: preset.secondaryColor,
    secondaryColorEnabled: true,
    colorPreset: preset.id,
    colorScheme: preset.colorScheme ?? values.colorScheme,
    radius: Number.isFinite(radius) ? radius : ""
  };
}

function settingsToOptions(values: FormValues): DemoFormOptions {
  const theme = values.theme;
  const size = values.size;
  if (!isOneOf(theme, formThemes)) {
    throw new TypeError("Invalid form theme setting");
  }
  if (!isOneOf(size, ["small", "normal", "large"])) {
    throw new TypeError("Invalid form size setting");
  }
  const radius = readRadius(values.radius);
  const borderWidth = readBorderWidth(values.borderWidth);
  const colorScheme = isOneOf(values.colorScheme, ["auto", "light", "dark"])
    ? values.colorScheme
    : "auto";
  return {
    theme,
    size,
    colorScheme,
    ...(radius === undefined ? {} : { radius: `${radius}px` }),
    ...(borderWidth === undefined ? {} : { borderWidth: `${borderWidth}px` }),
    ...(values.primaryColorEnabled === true && isHexColor(values.primaryColor)
      ? { primaryColor: values.primaryColor } : {}),
    ...(values.secondaryColorEnabled === true && isHexColor(values.secondaryColor)
      ? { secondaryColor: values.secondaryColor } : {})
  };
}

function updatePreferenceSettings(
  preferences: DemoPreferences,
  values: FormValues
): void {
  const options = settingsToOptions(values);
  preferences.theme = options.theme;
  preferences.size = options.size;
  const radius = readRadius(values.radius);
  if (radius === undefined) delete preferences.radius;
  else preferences.radius = radius;
  const borderWidth = readBorderWidth(values.borderWidth);
  if (borderWidth === undefined) delete preferences.borderWidth;
  else preferences.borderWidth = borderWidth;
  if (options.primaryColor) preferences.primaryColor = options.primaryColor;
  else delete preferences.primaryColor;
  if (options.secondaryColor) preferences.secondaryColor = options.secondaryColor;
  else delete preferences.secondaryColor;
}

function updatePreferenceFlags(
  preferences: DemoPreferences,
  previous: FormValues,
  next: FormValues
): void {
  for (const key of formFlagNames) {
    const before = previous[key] === true;
    const after = next[key] === true;
    if (before !== after) preferences[key] = after;
  }
}

export function initializeDemoShell(): DemoShellHandle<DemoFormOptions> {
  const preferences = readPreferences();
  return mountDemoShell({
    adapter: formAdapter,
    chrome: {
      bodyClass: "jdf-demo",
      brandMark: "F",
      brandName: "js-dynamic-form",
      brandLabel: "js-dynamic-form presets",
      drawerIntro: "Shared defaults for the form preview."
    },
    storagePrefix: "jdf-demo",
    schemeEvent: "jdf-demo:schemechange",
    defaultsEvent: "jdf-demo:defaultschange",
    preferences,
    savePreferences: () => savePreferences(preferences),
    getSettingsFormValues: () => getSettingsFormValues(preferences),
    createSettingsConfig: (values) => createSettingsFormConfig(values as FormValues),
    applyColorPreset: (values, selected) => {
      const preset = selected ? appearanceColorPreset(selected) : undefined;
      return preset
        ? applyColorPresetValues({ ...values, colorPreset: selected } as FormValues, preset)
        : clearedDemoColorPresetValues(values);
    },
    rematchColorPreset: (values) => {
      values.colorPreset = matchAppearanceColorPreset({
        theme: typeof values.theme === "string" ? values.theme : "default",
        radius: typeof values.radius === "number" ? `${values.radius}px` : undefined,
        primaryColor: values.primaryColorEnabled === true && typeof values.primaryColor === "string"
          ? values.primaryColor : "",
        secondaryColor: values.secondaryColorEnabled === true && typeof values.secondaryColor === "string"
          ? values.secondaryColor : ""
      });
    },
    applySettingsChange: (values) => {
      const previous = getSettingsFormValues(preferences);
      updatePreferenceSettings(preferences, values as FormValues);
      updatePreferenceFlags(preferences, previous, values as FormValues);
      savePreferences(preferences);
      const formValues = getSettingsFormValues(preferences);
      document.dispatchEvent(new CustomEvent("jdf-demo:defaultschange", {
        detail: { ...settingsToOptions(formValues), formValues }
      }));
      return formValues;
    },
    getBuilderOptions: () => ({
      ...settingsToOptions(getSettingsFormValues(preferences)),
      ...storedFormFlags(preferences)
    }),
    defaultsDetail: (formValues) => ({
      ...settingsToOptions(formValues as FormValues),
      formValues
    }),
    frameworks,
    selectorAfterMount(form) {
      form.style.setProperty("--jdf-theme-color", "var(--demo-surface)");
      form.style.setProperty("--jdf-theme-text", "var(--demo-text)");
      form.style.setProperty("--jdf-custom-radius", "0.7rem");
    },
    selectorSchemeEvent: "jdf-demo:schemechange"
  });
}
