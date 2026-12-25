import { contrastColor, createSemanticPalette, destroyForm, isValidRadius, renderForm } from "@octolo/js-dynamic-form";
import type { ColorScheme, FormConfig } from "@octolo/js-dynamic-form";
import { normalizeColorScheme as sharedColorScheme } from "@octolo/js-builder";
import type { BuilderApi, BuilderView, FormBuilderOptions, FormBuilderTheme, ThemeColors } from "./types.ts";
import { formControl } from "./builder-view.ts";
import { bindPalette, paletteFields } from "./palette-controls.ts";

function isOverlayStylesheet(href: string): boolean {
  return href.includes("/js-overlay/") || href.includes("@octolo/js-overlay/");
}

function formShadowStyles(styles: HTMLLinkElement[]): string[] {
  const hrefs = styles.map(link => link.href).filter(href => !isOverlayStylesheet(href));
  const base = hrefs.find(href => href.endsWith("/base.css"));
  const theme = hrefs.find(href => /\/themes\/[^/]+\.css$/.test(href));
  const defaultTheme = theme?.replace(/\/themes\/[^/]+\.css$/, "/themes/default.css");
  if (base && defaultTheme) {
    const palette = hrefs.find(href => href.endsWith("/palette.css"))
      ?? defaultTheme.replace(/\/themes\/default\.css$/, "/themes/palette.css");
    const glassTheme = defaultTheme.replace(/\/themes\/default\.css$/, "/themes/glass.css");
    const octoloTheme = defaultTheme.replace(/\/themes\/default\.css$/, "/themes/octolo.css");
    const octoloPrimaryTheme = defaultTheme.replace(
      /\/themes\/default\.css$/,
      "/themes/octolo-primary.css"
    );
    const octoloSecondaryTheme = defaultTheme.replace(
      /\/themes\/default\.css$/,
      "/themes/octolo-secondary.css"
    );
    return [
      base,
      palette,
      defaultTheme,
      glassTheme,
      octoloTheme,
      octoloPrimaryTheme,
      octoloSecondaryTheme
    ];
  }
  const styleSheet = hrefs.find(href =>
    href.endsWith("/style.css") && !href.includes("/builder/")
  );
  return styleSheet ? [styleSheet] : [];
}

export function defaultThemeRoot(host: HTMLElement) {
  const shadow = host.attachShadow({ mode: "open" });
  const styles = [...document.querySelectorAll("link[rel='stylesheet']")].filter(
    (link): link is HTMLLinkElement => link instanceof HTMLLinkElement
  );
  for (const href of formShadowStyles(styles)) {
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
  return sharedColorScheme(value);
}

export function applyColorScheme(view: BuilderView, scheme: unknown, notify = false): void {
  const colorScheme = normalizeColorScheme(scheme);
  view.colors.colorScheme = colorScheme;
  const root = view.container.querySelector(".jdfb");
  if (root instanceof HTMLElement) {
    root.dataset.jdfColorScheme = colorScheme;
    if (colorScheme === "auto") delete root.dataset.builderScheme;
    else root.dataset.builderScheme = colorScheme;
  }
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
  { value: "glass", label: "Glass" },
  { value: "octolo", label: "Octolo" }
];

function themeList(options: FormBuilderOptions): readonly FormBuilderTheme[] {
  return options.themes?.length ? options.themes : DEFAULT_THEMES;
}

export function selectedTheme(options: FormBuilderOptions): string {
  const themes = themeList(options);
  const preferred = options.theme ?? options.formOptions?.theme;
  if (preferred && themes.some(theme => theme.value === preferred)) return preferred;
  return themes[0]?.value ?? "default";
}

function visitForms(root: ParentNode, visit: (form: HTMLElement) => void): void {
  for (const form of root.querySelectorAll(".jdf-form")) {
    if (form instanceof HTMLElement) visit(form);
  }
  for (const element of root.querySelectorAll("*")) {
    if (element instanceof HTMLElement && element.shadowRoot) visitForms(element.shadowRoot, visit);
  }
}

export function applyFormTheme(theme: string, root: ParentNode = document): void {
  if (
    theme !== "none" &&
    theme !== "default" &&
    theme !== "glass" &&
    theme !== "octolo" &&
    theme !== "octolo-primary" &&
    theme !== "octolo-secondary"
  ) {
    return;
  }
  visitForms(root, (form) => {
    form.dataset.jdfTheme = theme;
  });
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

function borderWidthInputValue(value: string | undefined): string | number {
  if (!value) return "";
  const pixels = /^(\d+(?:\.\d+)?)px$/.exec(value)?.[1];
  return pixels === undefined ? "" : Number(pixels);
}

function borderWidthFromInput(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const pixels = Number(trimmed);
  if (!Number.isFinite(pixels) || pixels < 0) return undefined;
  return `${pixels}px`;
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
      inputType: "number",
      name: "borderWidth",
      label: "Bordure",
      min: 0,
      step: 1,
      placeholder: "Défaut",
      value: borderWidthInputValue(options.formOptions?.borderWidth),
      clearable: false
    },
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

function applyLengthChoice(
  control: HTMLInputElement,
  raw: string,
  valid: boolean,
  message: string,
  apply: (value: string | undefined) => void
): void {
  if (raw && !valid) {
    control.setCustomValidity(message);
    control.reportValidity();
    return;
  }
  apply(raw || undefined);
}

function applyThemeFlag(name: string, control: Element, api: BuilderApi): boolean {
  if (!(control instanceof HTMLInputElement)) return false;
  const actions: Record<string, (enabled: boolean) => void> = {
    labels: enabled => api.setLabelsVisible(enabled),
    help: enabled => api.setHelpVisible(enabled),
    tooltips: enabled => api.setTooltipsVisible(enabled),
    clearable: enabled => api.setClearable(enabled),
    repeatable: enabled => api.setRepeatable(enabled),
    period: enabled => api.setFieldPeriod(enabled),
    unicode: enabled => api.setUnicodeServices(enabled),
    inputsDisabled: enabled => api.setInputsDisabled(enabled),
    inputsRequired: enabled => api.setInputsRequired(enabled)
  };
  const action = actions[name];
  if (!action) return false;
  action(control.checked);
  return true;
}

export function onThemeChoice(event: Event, view: BuilderView, api: BuilderApi) {
  const control = formControl(event);
  if (!control) return;
  if (control.name === "borderWidth" && control instanceof HTMLInputElement) {
    const next = borderWidthFromInput(control.value);
    applyLengthChoice(control, control.value.trim(), next !== undefined, "Saisissez une largeur positive en pixels.", () => api.setBorderWidth(next));
    return;
  }
  if (control.name === "size") {
    api.setSizeClass(control.value === "normal" ? "" : control.value);
    return;
  }
  if (control.name === "radius" && control instanceof HTMLInputElement) {
    const value = control.value.trim();
    applyLengthChoice(control, value, isValidRadius(value), "Saisissez une longueur CSS positive, par exemple 4px.", value => api.setRadius(value));
    return;
  }
  if (applyThemeFlag(control.name, control, api)) return;
  if (control.name === "colorScheme") {
    applyColorScheme(view, control.value, true);
    return;
  }
  if (control.name !== "theme") return;
  view.options.theme = control.value;
  applyFormTheme(control.value);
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
  if ((control.name === "radius" || control.name === "borderWidth") && control instanceof HTMLInputElement) {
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
  applyFormTheme(selectedTheme(view.options), view.container);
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
