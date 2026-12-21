import {
  destroyForm,
  readForm,
  renderForm
} from "@octolo/js-dynamic-form";
import type { FormConfig, FormValues } from "@octolo/js-dynamic-form";
import {
  appearanceColorPreset,
  matchAppearanceColorPreset
} from "../src/appearance-presets.ts";
import type { AppearanceColorPreset } from "../src/appearance-presets.ts";
import { parseHexColor } from "../src/palette.ts";
import {
  createSettingsFormConfig,
  formFlagDefaults,
  formFlagNames,
  type FormFlagName
} from "./settings-config.ts";

type DemoScheme = "auto" | "light" | "dark";
type DemoFramework = "vanilla" | "vanilla-classic" | "react" | "vue";
type DemoView =
  | "builder"
  | "playground"
  | "code"
  | "builder-playground"
  | "builder-code"
  | "playground-code"
  | "all"
  | "none";
type WorkspacePanel = "builder" | "playground" | "code";
type FormTheme = "none" | "default" | "glass";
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

interface SettingsFormHandle {
  readonly form: HTMLFormElement;
  setValues(values: FormValues): void;
  destroy(): void;
}

interface PresetSummary {
  id: string;
  title: string;
  description: string;
  category: string;
}

interface PresetSelectorHandle {
  setValue(value: string): void;
  destroy(): void;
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
const automaticPickerSwatch = "#cbd5e1";
const workspaceLabels: Record<WorkspacePanel, string> = {
  builder: "Builder",
  playground: "Playground",
  code: "Code | Source"
};
const iconMarkup = {
  lockClosed: '<span class="demo-symbol" aria-hidden="true">🔒</span>',
  lockOpen: '<span class="demo-symbol" aria-hidden="true">🔓</span>',
  settings: '<span class="demo-symbol" aria-hidden="true">⚙</span>',
  moon: '<span class="demo-symbol" aria-hidden="true">☾</span>',
  sun: '<span class="demo-symbol" aria-hidden="true">☀</span>',
  auto: '<span class="demo-symbol" aria-hidden="true">◐</span>',
  broom: '<span class="demo-symbol" aria-hidden="true">🧹</span>'
};
const frameworks: PresetSummary[] = [
  {
    id: "vanilla",
    title: "Vanilla (ES modules)",
    category: "Framework",
    description: "JavaScript imports for a module-based project."
  },
  {
    id: "vanilla-classic",
    title: "Vanilla (classic)",
    category: "Framework",
    description: "HTML script tags and the global JSDynamicForm API."
  },
  {
    id: "react",
    title: "React",
    category: "Framework",
    description: "React form integration."
  },
  {
    id: "vue",
    title: "Vue",
    category: "Framework",
    description: "Vue form integration."
  }
];
const workspaceViews = [
  "builder", "playground", "code", "builder-playground",
  "builder-code", "playground-code", "all", "none"
] as const satisfies readonly DemoView[];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fieldName(name: string): string {
  return name.endsWith(".value") ? name.slice(0, -".value".length) : name;
}

function isOneOf<Value extends string>(
  value: unknown,
  values: readonly Value[]
): value is Value {
  return typeof value === "string" && values.includes(value as Value);
}

function isHexColor(value: unknown): value is string {
  return typeof value === "string" && parseHexColor(value) !== undefined;
}

function requireElement<Element extends HTMLElement>(
  element: Element | null
): Element {
  if (!element) throw new TypeError("Missing demo shell control");
  return element;
}

function flattenFormValues(values: FormValues): FormValues {
  const next: FormValues = {};
  for (const [key, value] of Object.entries(values)) {
    next[key] = isRecord(value) && "value" in value
      ? value.value as FormValues[string]
      : value;
  }
  return next;
}

function resetPresetControl(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof HTMLElement)) return null;
  if (target.dataset.fieldServiceAction === "resetPreset") return target;
  return target.closest<HTMLElement>(
    '[data-field-service="resetPreset"], [data-field-service-action="resetPreset"]'
  );
}

function consumeResetPreset(target: EventTarget | null): boolean {
  const control = resetPresetControl(target);
  if (!control) return false;
  if (control instanceof HTMLInputElement && control.type === "checkbox") {
    if (!control.checked) return false;
    control.checked = false;
  }
  return true;
}

function readPreferenceChoice<Value extends string>(
  value: unknown,
  choices: readonly Value[],
  message: string
): Value | undefined {
  if (value === undefined) return undefined;
  if (!isOneOf(value, choices)) throw new TypeError(message);
  return value;
}

function readOptionalPixels(value: unknown, message: string): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "number" || value < 0) throw new TypeError(message);
  return value;
}

function readPreferenceColors(parsed: Record<string, unknown>, preferences: DemoPreferences): void {
  for (const key of ["primaryColor", "secondaryColor"] as const) {
    const color = parsed[key];
    if (color === undefined) continue;
    if (!isHexColor(color)) throw new TypeError(`Invalid ${key} preference`);
    preferences[key] = color;
  }
}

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
      parsed.theme, ["none", "default", "glass"], "Invalid form theme preference"
    ),
    size: readPreferenceChoice(
      parsed.size, ["small", "normal", "large"], "Invalid form size preference"
    )
  };
  const radius = readOptionalPixels(parsed.radius, "Invalid form radius preference");
  if (radius !== undefined) preferences.radius = radius;
  const borderWidth = readOptionalPixels(parsed.borderWidth, "Invalid form border width preference");
  if (borderWidth !== undefined) preferences.borderWidth = borderWidth;
  else if (parsed.border === true) preferences.borderWidth = 1;
  readPreferenceColors(parsed, preferences);
  if (parsed.view !== undefined) {
    if (!isOneOf(parsed.view, workspaceViews)) {
      throw new TypeError("Invalid workspace view preference");
    }
    preferences.view = parsed.view;
  }
  readPreferenceFlags(parsed, preferences);
  return preferences;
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
  localStorage.setItem(preferencesKey, JSON.stringify(preferences));
}

function clearDemoLocalStorage(): void {
  const keys: string[] = [];
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (key?.startsWith("jdf-demo")) keys.push(key);
  }
  for (const key of keys) localStorage.removeItem(key);
}

function viewPanels(view: DemoView): Set<WorkspacePanel> {
  if (view === "none") return new Set();
  if (view === "all") return new Set(["builder", "playground", "code"]);
  if (view === "builder-playground") return new Set(["builder", "playground"]);
  if (view === "builder-code") return new Set(["builder", "code"]);
  if (view === "playground-code") return new Set(["playground", "code"]);
  return new Set([view]);
}

function workspaceView(panels: Set<WorkspacePanel>): DemoView {
  if (panels.size === 0) return "none";
  if (panels.size === 3) return "all";
  const builder = panels.has("builder");
  const playground = panels.has("playground");
  const code = panels.has("code");
  if (builder && playground) return "builder-playground";
  if (builder && code) return "builder-code";
  if (playground && code) return "playground-code";
  if (builder) return "builder";
  if (playground) return "playground";
  return "code";
}

function readRadius(value: unknown): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  const dimension = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(dimension) || dimension < 0) {
    throw new TypeError("Invalid form radius setting");
  }
  return dimension;
}

function readBorderWidth(value: unknown): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  const dimension = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(dimension) || dimension < 0) {
    throw new TypeError("Invalid form border width setting");
  }
  return dimension;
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

function colorFormValues(
  colors: Record<string, string | undefined>
): FormValues {
  const values: FormValues = {};
  for (const [key, color] of Object.entries(colors)) {
    values[`${key}Enabled`] = color !== undefined;
    values[key] = color ?? automaticPickerSwatch;
  }
  return values;
}

function resolvedColorFormValues(preferences: DemoPreferences): FormValues {
  const probe = document.createElement("div");
  probe.className = "jdf-form";
  probe.dataset.jdfColorScheme = formColorScheme(preferences);
  probe.style.cssText = "position:fixed;visibility:hidden;pointer-events:none";
  document.body.append(probe);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Unable to resolve settings colors");
    const values: FormValues = {};
    const colors = {
      primaryColor: preferences.primaryColor ?? "var(--demo-surface)",
      secondaryColor: preferences.secondaryColor ?? "var(--demo-text)"
    };
    for (const [name, color] of Object.entries(colors)) {
      probe.style.color = color;
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = getComputedStyle(probe).color;
      context.fillRect(0, 0, 1, 1);
      const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
      if (red === undefined || green === undefined || blue === undefined) {
        throw new Error("Unable to read settings colors");
      }
      values[`${name}Default`] =
        `#${[red, green, blue].map((component) => component.toString(16).padStart(2, "0")).join("")}`;
    }
    return values;
  } finally {
    probe.remove();
  }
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
  if (!isOneOf(theme, ["none", "default", "glass"])) {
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

function setPaletteColorControl(
  control: HTMLInputElement,
  values: FormValues,
  name: string,
  value: FormValues[string]
): void {
  const enabled = values[`${name}Enabled`] === true;
  const fallback = values[`${name}Default`];
  control.value = enabled && typeof value === "string" && value !== ""
    ? value
    : (typeof fallback === "string" ? fallback : automaticPickerSwatch);
  control.closest(".demo-settings-color")?.classList.toggle(
    "demo-settings-color-unset",
    !enabled
  );
}

function setSettingsFormValue(
  form: HTMLFormElement,
  values: FormValues,
  name: string,
  value: FormValues[string]
): void {
  const control = form.elements.namedItem(name)
    ?? form.elements.namedItem(`${name}.value`);
  if (control instanceof HTMLInputElement && control.type === "checkbox") {
    control.checked = value === true;
    return;
  }
  if (control instanceof HTMLInputElement && control.type === "color" &&
    (name === "primaryColor" || name === "secondaryColor")) {
    setPaletteColorControl(control, values, name, value);
    return;
  }
  if (control instanceof HTMLInputElement ||
    control instanceof HTMLSelectElement ||
    control instanceof HTMLTextAreaElement) {
    control.value = value === undefined ? "" : String(value);
  }
}

function setSettingsFormValues(form: HTMLFormElement, values: FormValues): void {
  for (const [name, value] of Object.entries(values)) {
    setSettingsFormValue(form, values, name, value);
  }
}

function enabledColor(values: FormValues, key: "primaryColor" | "secondaryColor"): string {
  return values[`${key}Enabled`] === true && typeof values[key] === "string" ? values[key] : "";
}

function createSettingsForm(
  host: HTMLElement,
  initialValues: FormValues,
  colorScheme: DemoScheme,
  onChange: (values: FormValues) => FormValues
): SettingsFormHandle {
  let values = initialValues;
  const form = renderForm(
    host, createSettingsFormConfig(values), { colorScheme }
  );
  form.classList.add("demo-settings-form-content");
  const setValues = (next: FormValues) => {
    values = next;
    setSettingsFormValues(form, values);
  };
  setSettingsFormValues(form, values);
  const resetPalette = () => {
    setValues(onChange({
      ...values,
      colorPreset: "",
      primaryColorEnabled: false,
      secondaryColorEnabled: false
    }));
  };
  const applyColorPresetChange = (next: FormValues, selected: string) => {
    const preset = selected ? appearanceColorPreset(selected) : undefined;
    setValues(onChange(preset
      ? applyColorPresetValues({ ...next, colorPreset: selected }, preset)
      : {
        ...next,
        colorPreset: "",
        primaryColorEnabled: false,
        secondaryColorEnabled: false
      }));
  };
  const applySettingsChange = (event: Event) => {
    if (!form.reportValidity()) return;
    const next = { ...values, ...flattenFormValues(readForm(form)) };
    const target = event.target;
    if (target instanceof HTMLSelectElement && fieldName(target.name) === "colorPreset") {
      applyColorPresetChange(next, target.value);
      return;
    }
    if (target instanceof HTMLInputElement && target.type === "color") {
      next[`${fieldName(target.name)}Enabled`] = true;
    }
    next.colorPreset = matchAppearanceColorPreset({
      theme: typeof next.theme === "string" ? next.theme : "default",
      radius: typeof next.radius === "number" ? `${next.radius}px` : undefined,
      primaryColor: enabledColor(next, "primaryColor"),
      secondaryColor: enabledColor(next, "secondaryColor")
    });
    setValues(onChange(next));
  };
  const handleChange = (event: Event) => {
    if (consumeResetPreset(event.target)) {
      resetPalette();
      return;
    }
    applySettingsChange(event);
  };
  const handleReset = (event: Event) => {
    if (!(event instanceof CustomEvent) || !isRecord(event.detail) ||
      event.detail.action !== "resetPreset") return;
    resetPalette();
  };
  host.addEventListener("change", handleChange, true);
  host.addEventListener("jdf-service-action", handleReset);
  setValues(values);
  return {
    form,
    setValues,
    destroy() {
      host.removeEventListener("change", handleChange, true);
      host.removeEventListener("jdf-service-action", handleReset);
      destroyForm(form);
    }
  };
}

function createSearchableSelector(
  host: HTMLElement,
  label: string,
  field: string,
  options: PresetSummary[],
  selectedId: string,
  colorScheme: DemoScheme,
  onChange: (id: string) => void,
  onReset?: () => void
): PresetSelectorHandle {
  const catalogUrl = URL.createObjectURL(new Blob(
    [JSON.stringify({
      results: options.map((option) => ({
        id: option.id,
        title: option.title,
        subtitle: `${option.category} · ${option.description}`
      }))
    })],
    { type: "application/json" }
  ));
  let form: HTMLFormElement | undefined;
  const createConfig = (value: string): FormConfig => ({
    fields: [
      {
        type: "field",
        inputType: "selectapi",
        name: field,
        label,
        placeholder: `Search and select a ${label.toLowerCase()}`,
        url: catalogUrl,
        listPath: "results",
        valuePath: "id",
        displayPath: "title",
        hintPath: "subtitle",
        optionDisplay: "stacked",
        selectedDisplay: "stacked",
        services: onReset ? [{
          type: "checkbox",
          name: "resetPreset",
          title: "Reset preset",
          position: "left",
          stateIcons: {
            false: { text: "↻" },
            true: { text: "↻" }
          }
        }] : [],
        search: true,
        value
      }
    ]
  });
  const handleChange = (event: Event) => {
    if (consumeResetPreset(event.target)) {
      onReset?.();
      return;
    }
    if (!form) return;
    const value = flattenFormValues(readForm(form))[field];
    if (typeof value === "string" && value && value !== selectedId) {
      selectedId = value;
      onChange(value);
    }
  };
  host.addEventListener("change", handleChange, true);
  const handleReset = (event: Event) => {
    if (consumeResetPreset(event.target)) onReset?.();
  };
  host.addEventListener("jdf-service-action", handleReset);
  const mount = (value: string) => {
    if (form) destroyForm(form);
    form = renderForm(host, createConfig(value), { colorScheme });
  };
  mount(selectedId);
  return {
    setValue(value) {
      if (value !== selectedId) {
        selectedId = value;
        mount(value);
      }
    },
    destroy() {
      host.removeEventListener("change", handleChange, true);
      host.removeEventListener("jdf-service-action", handleReset);
      if (form) destroyForm(form);
      form = undefined;
      URL.revokeObjectURL(catalogUrl);
    }
  };
}

export function initializeDemoShell(): {
  settingsButton: HTMLButtonElement;
  getBuilderOptions(): DemoFormOptions;
  createSelector(
    host: HTMLElement,
    label: string,
    options: PresetSummary[],
    selectedId: string,
    onChange: (id: string) => void,
    onReset?: () => void
  ): PresetSelectorHandle;
  createFrameworkSelector(
    host: HTMLElement,
    selectedId: DemoFramework,
    onChange: (framework: DemoFramework) => void
  ): PresetSelectorHandle;
  setWorkspaceEnabled(enabled: boolean): void;
  showWorkspacePanel(panel: WorkspacePanel): void;
} {
  const preferences = readPreferences();
  let settingsForm: SettingsFormHandle | undefined;

  const header = document.createElement("header");
  header.className = "demo-header";
  header.innerHTML = `
    <div class="demo-header-inner">
      <a class="demo-brand" href="./index.html" aria-label="js-dynamic-form presets">
        <span class="demo-brand-mark" aria-hidden="true">F</span>
        <span class="demo-brand-copy"><strong>js-dynamic-form</strong><small>Interactive lab</small></span>
      </a>
      <div class="demo-header-spacer"></div>
      <div class="demo-header-controls">
        <div class="demo-selectors">
          <div class="demo-component-select-host"></div>
          <div class="demo-framework-select-host"></div>
        </div>
        <button class="demo-scheme-toggle" type="button"
          data-demo-scheme-toggle aria-label="Switch to dark interface"
          title="Switch to dark interface" data-demo-scheme="auto">${iconMarkup.auto}</button>
        <button class="demo-storage-clear" type="button"
          data-demo-storage-clear
          aria-label="Clear demo local storage"
          title="Clear demo local storage">${iconMarkup.broom}</button>
      </div>
    </div>`;

  const settingsButton = document.createElement("button");
  settingsButton.className = "demo-control demo-settings-toggle";
  settingsButton.type = "button";
  settingsButton.innerHTML = `${iconMarkup.settings}<span>Global options</span>`;
  settingsButton.setAttribute("aria-controls", "demo-settings");
  settingsButton.setAttribute("aria-expanded", "false");

  const workspaceSwitch = document.createElement("nav");
  workspaceSwitch.className = "demo-workspace-switch demo-segmented-switch";
  workspaceSwitch.setAttribute("aria-label", "Workspace layout");
  workspaceSwitch.innerHTML = `
    <button type="button" data-demo-view="builder" data-demo-lock="open"
      aria-pressed="false">${iconMarkup.lockOpen}<span>Builder</span></button>
    <button type="button" data-demo-view="playground" data-demo-lock="closed"
      aria-pressed="true">${iconMarkup.lockClosed}<span>Playground</span></button>
    <button type="button" data-demo-view="code" data-demo-lock="open"
      aria-pressed="false">${iconMarkup.lockOpen}<span>${workspaceLabels.code}</span></button>`;

  const backdrop = document.createElement("button");
  backdrop.className = "demo-settings-backdrop";
  backdrop.type = "button";
  backdrop.tabIndex = -1;
  backdrop.setAttribute("aria-label", "Close global options");
  backdrop.hidden = true;

  const drawer = document.createElement("aside");
  drawer.className = "demo-settings-drawer";
  drawer.id = "demo-settings";
  drawer.setAttribute("aria-label", "Global demo options");
  drawer.hidden = true;
  drawer.innerHTML = `
    <div class="demo-drawer-heading">
      <div><p class="demo-eyebrow">Workspace</p><h2>Global options</h2></div>
      <button class="demo-icon-button" type="button" aria-label="Close global options">×</button>
    </div>
    <p class="demo-drawer-intro">Shared defaults for the form preview.</p>
    <div class="demo-settings-form"></div>`;

  document.body.classList.add("jdf-demo");
  document.body.prepend(header, backdrop, drawer);
  const presetContent = document.querySelector(".demo-preset-content");
  if (presetContent instanceof HTMLElement) {
    presetContent.insertAdjacentElement("beforebegin", workspaceSwitch);
  }
  const formHost = requireElement(drawer.querySelector<HTMLElement>(".demo-settings-form"));
  const closeButton = requireElement(drawer.querySelector<HTMLButtonElement>(".demo-icon-button"));
  const schemeMedia = window.matchMedia("(prefers-color-scheme: dark)");

  function nextInterfaceScheme(scheme: DemoScheme): DemoScheme {
    const systemScheme = schemeMedia.matches ? "dark" : "light";
    if (scheme === "auto") return systemScheme === "dark" ? "light" : "dark";
    if (scheme === systemScheme) return "auto";
    return systemScheme;
  }

  function renderSchemeToggle(scheme: DemoScheme): void {
    const toggle = requireElement(
      header.querySelector<HTMLButtonElement>("[data-demo-scheme-toggle]")
    );
    const isDark = scheme === "auto" ? schemeMedia.matches : scheme === "dark";
    const nextScheme = nextInterfaceScheme(scheme);
    const nextLabel = nextScheme === "auto"
      ? "Switch to automatic interface mode"
      : `Switch to ${nextScheme} interface`;
    toggle.innerHTML = scheme === "auto" ? iconMarkup.auto : isDark ? iconMarkup.moon : iconMarkup.sun;
    toggle.dataset.demoScheme = scheme;
    toggle.setAttribute("aria-label", nextLabel);
    toggle.title = nextLabel;
  }

  function applyInterfaceScheme(scheme: DemoScheme): void {
    preferences.demoScheme = scheme;
    document.documentElement.dataset.demoScheme = scheme;
    renderSchemeToggle(scheme);
    if (settingsForm) {
      settingsForm.form.dataset.jdfColorScheme = scheme;
      settingsForm.setValues(getSettingsFormValues(preferences));
    }
    document.dispatchEvent(new CustomEvent("jdf-demo:schemechange", { detail: scheme }));
    savePreferences(preferences);
  }

  function dispatchDefaultsChange(): void {
    const formValues = getSettingsFormValues(preferences);
    document.dispatchEvent(new CustomEvent("jdf-demo:defaultschange", {
      detail: { ...settingsToOptions(formValues), formValues }
    }));
  }

  function updateWorkspaceView(view: DemoView): void {
    preferences.view = view;
    document.documentElement.dataset.demoView = view;
    const visible = viewPanels(view);
    for (const button of workspaceSwitch.querySelectorAll<HTMLButtonElement>("[data-demo-view]")) {
      const panel = button.dataset.demoView;
      if (!panel || !isOneOf(panel, ["builder", "playground", "code"])) {
        throw new TypeError("Invalid workspace panel control");
      }
      const isActive = visible.has(panel);
      button.setAttribute("aria-pressed", String(isActive));
      button.dataset.demoLock = isActive ? "closed" : "open";
      button.setAttribute("aria-label", `${isActive ? "Deactivate" : "Activate"} ${workspaceLabels[panel]}`);
      button.innerHTML = `${isActive ? iconMarkup.lockClosed : iconMarkup.lockOpen}<span>${workspaceLabels[panel]}</span>`;
    }
    savePreferences(preferences);
  }

  function closeSettings(): void {
    drawer.hidden = true;
    backdrop.hidden = true;
    settingsButton.setAttribute("aria-expanded", "false");
    settingsButton.focus({ preventScroll: true });
  }

  function openSettings(): void {
    drawer.hidden = false;
    backdrop.hidden = false;
    settingsButton.setAttribute("aria-expanded", "true");
    closeButton.focus();
  }

  function renderSettingsForm(): void {
    settingsForm?.destroy();
    settingsForm = createSettingsForm(
      formHost,
      getSettingsFormValues(preferences),
      preferences.demoScheme ?? "auto",
      (values) => {
        const previous = getSettingsFormValues(preferences);
        updatePreferenceSettings(preferences, values);
        updatePreferenceFlags(preferences, previous, values);
        savePreferences(preferences);
        dispatchDefaultsChange();
        return getSettingsFormValues(preferences);
      }
    );
  }

  applyInterfaceScheme(preferences.demoScheme ?? "auto");
  schemeMedia.addEventListener("change", () => {
    if (preferences.demoScheme === "auto") {
      renderSchemeToggle("auto");
      settingsForm?.setValues(getSettingsFormValues(preferences));
      dispatchDefaultsChange();
    }
  });
  renderSettingsForm();

  requireElement(header.querySelector<HTMLButtonElement>("[data-demo-scheme-toggle]"))
    .addEventListener("click", () => {
      applyInterfaceScheme(nextInterfaceScheme(preferences.demoScheme ?? "auto"));
    });
  requireElement(header.querySelector<HTMLButtonElement>("[data-demo-storage-clear]"))
    .addEventListener("click", () => {
      clearDemoLocalStorage();
      location.reload();
    });
  for (const button of workspaceSwitch.querySelectorAll<HTMLButtonElement>("[data-demo-view]")) {
    button.addEventListener("click", () => {
      const panel = button.dataset.demoView;
      if (!panel || !isOneOf(panel, ["builder", "playground", "code"])) {
        throw new TypeError("Invalid workspace panel");
      }
      const panels = viewPanels(preferences.view ?? "playground");
      if (panels.has(panel)) panels.delete(panel);
      else panels.add(panel);
      updateWorkspaceView(workspaceView(panels));
    });
  }
  settingsButton.addEventListener("click", () => {
    if (drawer.hidden) openSettings();
    else closeSettings();
  });
  closeButton.addEventListener("click", closeSettings);
  backdrop.addEventListener("click", closeSettings);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !drawer.hidden) closeSettings();
  });

  const hasBuilder = document.querySelector("#builder") !== null;
  workspaceSwitch.hidden = !hasBuilder;
  if (hasBuilder) updateWorkspaceView(preferences.view ?? "playground");
  else document.documentElement.dataset.demoView = preferences.view ?? "playground";

  return {
    settingsButton,
    getBuilderOptions() {
      return {
        ...settingsToOptions(getSettingsFormValues(preferences)),
        ...storedFormFlags(preferences)
      };
    },
    createSelector(host, label, options, selectedId, onChange, onReset) {
      return createSearchableSelector(
        host, label, label.toLowerCase(), options, selectedId,
        preferences.demoScheme ?? "auto", onChange, onReset
      );
    },
    createFrameworkSelector(host, selectedId, onChange) {
      return createSearchableSelector(
        host, "Framework", "framework", frameworks, selectedId,
        preferences.demoScheme ?? "auto",
        (value) => {
          if (!isOneOf(value, ["vanilla", "vanilla-classic", "react", "vue"])) {
            throw new TypeError("Invalid demo framework");
          }
          onChange(value);
        }
      );
    },
    setWorkspaceEnabled(enabled) {
      workspaceSwitch.hidden = !enabled;
    },
    showWorkspacePanel(panel) {
      const panels = viewPanels(preferences.view ?? "playground");
      panels.add(panel);
      updateWorkspaceView(workspaceView(panels));
    }
  };
}
