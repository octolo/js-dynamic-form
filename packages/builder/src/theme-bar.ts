import { contrastColor, createSemanticPalette, destroyForm, isValidRadius, renderForm } from "@octolo/js-dynamic-form";
import type { ColorScheme, FormConfig } from "@octolo/js-dynamic-form";
import type { BuilderApi, BuilderView, FormBuilderOptions, FormBuilderTheme, ThemeColors } from "./types.ts";
import { formControl } from "./builder-view.ts";
import { bindPalette, paletteFields } from "./palette-controls.ts";

export function defaultThemeRoot(host: HTMLElement) {
  const shadow = host.attachShadow({ mode: "open" });
  const styles = [...document.querySelectorAll("link[rel='stylesheet']")].filter(
    (link): link is HTMLLinkElement => link instanceof HTMLLinkElement
  );
  const base = styles.find(link => link.href.endsWith("/base.css"))?.href;
  const theme = styles.find(link => /\/themes\/[^/]+\.css$/.test(link.href))?.href
    .replace(/\/themes\/[^/]+\.css$/, "/themes/default.css");
  for (const href of [base, theme]) {
    if (!href) continue;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    shadow.append(link);
  }
  const mount = document.createElement("div");
  shadow.append(mount);
  return mount;
}


export function applySemanticPalette(element: HTMLElement, themeColor: string) {
  for (const [property, value] of Object.entries(createSemanticPalette(themeColor))) {
    element.style.setProperty(property, value);
  }
}

export function explicitColor(value: unknown): boolean {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}

export function hexColor(value: unknown, fallback: string): string {
  return explicitColor(value) ? String(value) : fallback;
}

export function normalizeColorScheme(value: unknown): ColorScheme {
  return value === "light" || value === "dark" ? value : "auto";
}

export function applyColorScheme(view: BuilderView, scheme: unknown, notify = false): void {
  const colorScheme = normalizeColorScheme(scheme);
  view.colors.colorScheme = colorScheme;
  const root = view.container.querySelector(".jdfb");
  if (root instanceof HTMLElement) root.dataset.jdfColorScheme = colorScheme;
  for (const form of view.container.querySelectorAll(".jdf-form")) {
    if (form instanceof HTMLElement) form.dataset.jdfColorScheme = colorScheme;
  }
  for (const host of view.container.querySelectorAll("[data-theme-select], [data-error-presets]")) {
    const form = host.shadowRoot?.querySelector("form");
    if (form instanceof HTMLElement) form.dataset.jdfColorScheme = colorScheme;
  }
  if (!notify) return;
  view.options.onColorSchemeChange?.(colorScheme);
  view.container.dispatchEvent(new CustomEvent("formbuilder:colorschemechange", {
    detail: colorScheme
  }));
}

const DEFAULT_THEMES: readonly FormBuilderTheme[] = [
  { value: "default", label: "Défaut" },
  { value: "glass", label: "Glass" }
];

const THEME_STYLESHEET = /\/themes\/[^/]+\.css(?=$|[?#])/;

function themeList(options: FormBuilderOptions): readonly FormBuilderTheme[] {
  return options.themes?.length ? options.themes : DEFAULT_THEMES;
}

function linkedTheme(root: ParentNode = document): string | undefined {
  for (const link of root.querySelectorAll("link[rel='stylesheet']")) {
    if (!(link instanceof HTMLLinkElement)) continue;
    const match = link.href.match(/\/themes\/([^/]+)\.css(?:$|[?#])/);
    if (match?.[1]) return match[1];
  }
  return undefined;
}

function selectedTheme(options: FormBuilderOptions): string {
  const themes = themeList(options);
  const preferred = options.theme ?? linkedTheme();
  if (preferred && themes.some(theme => theme.value === preferred)) return preferred;
  return themes[0]?.value ?? "default";
}

export function applyThemeStylesheet(theme: string, root: ParentNode = document): void {
  if (!/^[a-z0-9-]+$/i.test(theme)) return;
  for (const link of root.querySelectorAll("link[rel='stylesheet']")) {
    if (!(link instanceof HTMLLinkElement) || !THEME_STYLESHEET.test(link.href)) continue;
    link.href = link.href.replace(THEME_STYLESHEET, `/themes/${theme}.css`);
  }
}

export function themeChoice(options: FormBuilderOptions) {
  const selected = selectedTheme(options);
  return [{
    type: "field",
    inputType: "select",
    name: "theme",
    label: "Thème",
    clearable: false,
    options: themeList(options).map(theme => ({
      value: theme.value,
      label: theme.label,
      selected: theme.value === selected
    }))
  }];
}

function schemeOptions(current: ColorScheme) {
  return [
    { value: "auto", label: "Automatique", checked: current === "auto" },
    { value: "light", label: "Clair", checked: current === "light" },
    { value: "dark", label: "Sombre", checked: current === "dark" }
  ];
}

export function themeFormConfig(options: FormBuilderOptions, colors: ThemeColors): FormConfig {
  const palette = paletteFields();
  const themeFields = [
    ...themeChoice(options),
    { type: "field", inputType: "color", name: "themeColor", label: "Inputs", value: colors.themeColor },
    { type: "field", inputType: "color", name: "themeTextColor", label: "Texte", value: colors.themeTextColor },
    { type: "field", inputType: "color", name: "tooltipColor", label: "Icône", value: colors.tooltipColor },
    { type: "field", inputType: "text", name: "radius", label: "Arrondi", value: options.formOptions?.radius ?? "", placeholder: "Défaut", clearable: false },
    {
      type: "field",
      inputType: "select",
      name: "size",
      label: "Taille",
      clearable: false,
      options: [
        { value: "large", label: "Grand" },
        { value: "normal", label: "Normal", selected: true },
        { value: "small", label: "Petit" }
      ]
    }
  ];
  return {
    fields: [
      {
        type: "row",
        class: "small",
        fields: [{
          type: "field",
          inputType: "radio",
          name: "colorScheme",
          label: "Mode",
          appearance: "button",
          options: schemeOptions(colors.colorScheme)
        }]
      },
      { type: "row", class: "jdf-nowrap small", fields: themeFields },
      { type: "row", class: "jdf-nowrap small", fields: palette.slice(0, 2) },
      { type: "row", class: "jdf-nowrap small", fields: palette.slice(2, 5) },
      { type: "row", class: "jdf-nowrap small", fields: palette.slice(5) },
        {
          type: "row",
          class: "small jdf-fit",
          fields: [
            {
              type: "field",
              inputType: "checkbox",
              name: "border",
            label: "Bordure",
            hideLabel: true,
            appearance: "button",
            checkboxLabel: "border"
          },
          {
            type: "field",
            inputType: "checkbox",
            name: "labels",
            label: "Label",
            hideLabel: true,
            appearance: "button",
            checkboxLabel: "label",
            checked: true
          },
          {
            type: "field",
            inputType: "checkbox",
            name: "help",
            label: "Texte d’aide",
            hideLabel: true,
            appearance: "button",
            checkboxLabel: "aide",
            checked: true
          },
          {
            type: "field",
            inputType: "checkbox",
            name: "tooltips",
            label: "Infobulle",
            hideLabel: true,
            appearance: "button",
            checkboxLabel: "infobulle",
            checked: true
          },
          {
            type: "field",
            inputType: "checkbox",
            name: "clearable",
            label: "Effaçable",
            hideLabel: true,
            appearance: "button",
            checkboxLabel: "effaçable"
          },
          {
            type: "field",
            inputType: "checkbox",
            name: "repeatable",
            label: "Répétable",
            hideLabel: true,
            appearance: "button",
            checkboxLabel: "répétable"
          },
          {
            type: "field",
            inputType: "checkbox",
            name: "period",
            label: "Période",
            hideLabel: true,
            appearance: "button",
            checkboxLabel: "période"
          },
          {
            type: "field",
            inputType: "checkbox",
            name: "unicode",
            label: "Services Unicode",
            hideLabel: true,
            appearance: "button",
            checkboxLabel: "unicode"
          },
          {
            type: "field",
            inputType: "checkbox",
            name: "inputsDisabled",
            label: "Désactivé",
            hideLabel: true,
            appearance: "button",
            checkboxLabel: "Desactiver"
          },
          {
            type: "field",
            inputType: "checkbox",
            name: "inputsRequired",
            label: "Obligatoire",
            hideLabel: true,
            appearance: "button",
            checkboxLabel: "obligatoire"
          }
        ]
      }
    ]
  } as FormConfig;
}

export function onThemeChoice(event: Event, view: BuilderView, api: BuilderApi) {
  const control = formControl(event);
  if (!control) return;
  if (control.name === "border" && control instanceof HTMLInputElement) {
    api.setBorderClass(control.checked);
    return;
  }
  if (control.name === "size") {
    api.setSizeClass(control.value === "normal" ? "" : control.value);
    return;
  }
  if (control.name === "radius" && control instanceof HTMLInputElement) {
    const value = control.value.trim();
    if (value && !isValidRadius(value)) {
      control.setCustomValidity("Saisissez une longueur CSS positive, par exemple 4px.");
      control.reportValidity();
    } else {
      api.setRadius(value || undefined);
    }
    return;
  }
  if (control.name === "labels" && control instanceof HTMLInputElement) {
    api.setLabelsVisible(control.checked);
    return;
  }
  if (control.name === "help" && control instanceof HTMLInputElement) {
    api.setHelpVisible(control.checked);
    return;
  }
  if (control.name === "tooltips" && control instanceof HTMLInputElement) {
    api.setTooltipsVisible(control.checked);
    return;
  }
  if (control.name === "clearable" && control instanceof HTMLInputElement) {
    api.setClearable(control.checked);
    return;
  }
  if (control.name === "repeatable" && control instanceof HTMLInputElement) {
    api.setRepeatable(control.checked);
    return;
  }
  if (control.name === "period" && control instanceof HTMLInputElement) {
    api.setFieldPeriod(control.checked);
    return;
  }
  if (control.name === "unicode" && control instanceof HTMLInputElement) {
    api.setUnicodeServices(control.checked);
    return;
  }
  if (control.name === "inputsDisabled" && control instanceof HTMLInputElement) {
    api.setInputsDisabled(control.checked);
    return;
  }
  if (control.name === "inputsRequired" && control instanceof HTMLInputElement) {
    api.setInputsRequired(control.checked);
    return;
  }
  if (control.name === "colorScheme") {
    applyColorScheme(view, control.value, true);
    return;
  }
  if (control.name !== "theme") return;
  applyThemeStylesheet(control.value);
  view.options.onThemeChange?.(control.value);
  view.container.dispatchEvent(new CustomEvent("formbuilder:themechange", {
    detail: control.value
  }));
}

export function paintThemeColor(event: Event, view: BuilderView) {
  const control = formControl(event);
  if (!control) return;
  const previewForm = view.preview.querySelector(".jdf-form");
  view.colors.themeColor = control.value;
  view.colors.themeColorCustom = true;
  view.colors.themeContrast = contrastColor(view.colors.themeColor);
  if (previewForm instanceof HTMLElement) {
    previewForm.style.setProperty("--jdf-theme-color", view.colors.themeColor);
    previewForm.style.setProperty("--jdf-theme-contrast", view.colors.themeContrast ?? "#000000");
    applySemanticPalette(previewForm, view.colors.themeColor);
  }
  view.options.onThemeColorChange?.(view.colors.themeColor);
  view.container.dispatchEvent(new CustomEvent("formbuilder:themecolorchange", {
    detail: view.colors.themeColor
  }));
}

export function paintTooltipColor(event: Event, view: BuilderView) {
  const control = formControl(event);
  if (!control) return;
  const previewForm = view.preview.querySelector(".jdf-form");
  view.colors.tooltipColor = control.value;
  view.colors.tooltipColorCustom = true;
  if (previewForm instanceof HTMLElement) {
    previewForm.style.setProperty("--jdf-tooltip-color", view.colors.tooltipColor);
    previewForm.style.setProperty("--jdf-tooltip-text", contrastColor(view.colors.tooltipColor));
  }
  view.options.onTooltipColorChange?.(view.colors.tooltipColor);
  view.container.dispatchEvent(new CustomEvent("formbuilder:tooltipcolorchange", {
    detail: view.colors.tooltipColor
  }));
}

export function paintTextColor(event: Event, view: BuilderView) {
  const control = formControl(event);
  if (!control) return;
  const previewForm = view.preview.querySelector(".jdf-form");
  view.colors.themeTextColor = control.value;
  view.colors.themeTextCustom = true;
  if (previewForm instanceof HTMLElement) previewForm.style.setProperty("--jdf-content-color", view.colors.themeTextColor);
  view.options.onThemeTextColorChange?.(view.colors.themeTextColor);
  view.container.dispatchEvent(new CustomEvent("formbuilder:themetextcolorchange", {
    detail: view.colors.themeTextColor
  }));
}

export function onThemeInput(event: Event, view: BuilderView) {
  const control = formControl(event);
  if (!control) return;
  if (control.name === "radius" && control instanceof HTMLInputElement) {
    control.setCustomValidity("");
    return;
  }
  if (control.name === "themeColor") return paintThemeColor(event, view);
  if (control.name === "themeTextColor") return paintTextColor(event, view);
  if (control.name === "tooltipColor") paintTooltipColor(event, view);
}

export function bindThemeBar(view: BuilderView, api: BuilderApi): () => void {
  const themeSelect = view.container.querySelector("[data-theme-select]");
  if (!(themeSelect instanceof HTMLElement)) return () => undefined;
  applyColorScheme(view, view.colors.colorScheme);
  applyThemeStylesheet(selectedTheme(view.options));
  const themeForm = renderForm(defaultThemeRoot(themeSelect), themeFormConfig(view.options, view.colors), {
    colorScheme: view.colors.colorScheme
  });
  const palette = bindPalette(view, themeForm);
  view.refreshPalette = palette.refresh;
  const onSubmit = (event: Event) => event.preventDefault();
  const onChange = (event: Event) => {
    onThemeChoice(event, view, api);
    if (formControl(event)?.name === "colorScheme") palette.refresh();
  };
  const onInput = (event: Event) => {
    onThemeInput(event, view);
    if (formControl(event)?.name === "themeColor") {
      if (Object.keys(view.palette).length) palette.update();
      else palette.refresh();
    }
  };
  themeForm.addEventListener("submit", onSubmit);
  themeForm.addEventListener("change", onChange);
  themeForm.addEventListener("input", onInput);
  return () => {
    themeForm.removeEventListener("submit", onSubmit);
    themeForm.removeEventListener("change", onChange);
    themeForm.removeEventListener("input", onInput);
    delete view.refreshPalette;
    palette.destroy();
    destroyForm(themeForm);
  };
}
