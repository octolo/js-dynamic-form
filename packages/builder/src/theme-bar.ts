import { contrastColor, createSemanticPalette, destroyForm, renderForm } from "@octolo/js-dynamic-form";
import type { ColorScheme, FormConfig } from "@octolo/js-dynamic-form";
import type { BuilderApi, BuilderView, FormBuilderOptions, ThemeColors } from "./types.ts";
import { formControl } from "./builder-view.ts";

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

export function themeChoice(options: FormBuilderOptions) {
  if (!options.themes?.length) return [];
  return [{
    type: "field",
    inputType: "select",
    name: "theme",
    label: "Thème",
    options: options.themes.map(theme => ({
      value: theme.value,
      label: theme.label,
      selected: theme.value === options.theme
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
  const themeFields = [
    ...themeChoice(options),
    { type: "field", inputType: "color", name: "themeColor", label: "Inputs", value: colors.themeColor },
    { type: "field", inputType: "color", name: "themeTextColor", label: "Texte", value: colors.themeTextColor },
    { type: "field", inputType: "color", name: "tooltipColor", label: "Icône", value: colors.tooltipColor },
    {
      type: "field",
      inputType: "select",
      name: "size",
      label: "Taille",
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
      {
        type: "row",
        class: "jdf-nowrap small",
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
  if (control.name === "themeColor") return paintThemeColor(event, view);
  if (control.name === "themeTextColor") return paintTextColor(event, view);
  if (control.name === "tooltipColor") paintTooltipColor(event, view);
}

export function bindThemeBar(view: BuilderView, api: BuilderApi): () => void {
  const themeSelect = view.container.querySelector("[data-theme-select]");
  if (!(themeSelect instanceof HTMLElement)) return () => undefined;
  applyColorScheme(view, view.colors.colorScheme);
  const themeForm = renderForm(defaultThemeRoot(themeSelect), themeFormConfig(view.options, view.colors), {
    colorScheme: view.colors.colorScheme
  });
  const onSubmit = (event: Event) => event.preventDefault();
  const onChange = (event: Event) => onThemeChoice(event, view, api);
  const onInput = (event: Event) => onThemeInput(event, view);
  themeForm.addEventListener("submit", onSubmit);
  themeForm.addEventListener("change", onChange);
  themeForm.addEventListener("input", onInput);
  return () => {
    themeForm.removeEventListener("submit", onSubmit);
    themeForm.removeEventListener("change", onChange);
    themeForm.removeEventListener("input", onInput);
    destroyForm(themeForm);
  };
}
