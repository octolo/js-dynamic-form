import { contrastColor, createSemanticPalette } from "@octolo/js-dynamic-form";
import { createSurfacePalette, parseHexColor, toHex } from "./palette.ts";
import type { RGB, SurfacePalette } from "./palette.ts";
import type { BuilderView, FormPalette } from "./types.ts";

const fields = [
  ["palettePrimary", "Couleur principale", "--jdf-theme-color"],
  ["paletteSecondary", "Couleur secondaire", "--jdf-theme-text"],
  ["paletteBackground", "Fond des champs", "--jdf-theme-color"],
  ["paletteBorder", "Bordure", "--jdf-theme-border"],
  ["paletteText", "Texte des champs", "--jdf-theme-text"],
  ["paletteHover", "Fond au survol", "--jdf-theme-hover"],
  ["paletteHoverText", "Texte au survol", "--jdf-hover-text"]
] as const;

export function paletteFields() {
  return fields.map(([name, label]) => ({
    type: "field", inputType: "color", name, label
  }));
}

function hex(color: RGB): string {
  return toHex(color);
}

export function bindPalette(view: BuilderView, form: HTMLFormElement) {
  const inputs = new Map<string, HTMLInputElement>();
  const selected = new Map<string, string>();
  const outputElement = view.container.querySelector("[data-palette-json]");
  if (!(outputElement instanceof HTMLElement)) throw new TypeError("Missing palette output");
  const output = outputElement;
  for (const [name] of fields) {
    const input = form.querySelector<HTMLInputElement>(`input[name="${name}"]`);
    if (input?.type !== "color") throw new TypeError(`Missing ${name} color field`);
    inputs.set(name, input);
  }
  const note = document.createElement("small");
  note.textContent = "La couleur principale définit le fond des champs ; la secondaire influence le texte et les accents. Les deux peuvent être utilisées séparément. Les couleurs choisies ci-dessous remplacent les couleurs générées.";
  const firstRow = get("paletteSecondary").closest("[data-row]");
  if (!firstRow) throw new TypeError("Missing palette row");
  firstRow.after(note);

  function get(name: string): HTMLInputElement {
    const input = inputs.get(name);
    if (!input) throw new TypeError(`Missing ${name}`);
    return input;
  }

  function resolvedColor(value: string, preview: HTMLElement): string {
    const sample = document.createElement("span");
    sample.style.color = value;
    preview.append(sample);
    const color = getComputedStyle(sample).color;
    sample.remove();
    return color;
  }

  function renderedBackground(background: string, preview: HTMLElement): RGB {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Impossible de calculer les couleurs de la palette");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, 1, 1);
    const ancestors: HTMLElement[] = [];
    for (let element: HTMLElement | null = preview; element; element = element.parentElement) ancestors.push(element);
    for (const element of ancestors.reverse()) {
      context.fillStyle = getComputedStyle(element).backgroundColor;
      context.fillRect(0, 0, 1, 1);
    }
    context.fillStyle = resolvedColor(background, preview);
    context.fillRect(0, 0, 1, 1);
    const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
    if (red === undefined || green === undefined || blue === undefined) throw new Error("Impossible de lire la couleur");
    return [red, green, blue];
  }

  function refresh(): void {
    const preview = view.preview.querySelector(".jdf-form");
    if (!(preview instanceof HTMLElement)) return;
    const style = getComputedStyle(preview);
    for (const [name, , property] of fields) {
      const value = selected.get(name) || style.getPropertyValue(property).trim()
        || style.getPropertyValue("--jdf-theme-text").trim();
      if (value) get(name).value = hex(renderedBackground(value, preview));
    }
  }

  function paintCustomTheme(preview: HTMLElement): void {
    if (!view.colors.themeColorCustom) return;
    preview.style.setProperty("--jdf-theme-color", view.colors.themeColor);
    preview.style.setProperty("--jdf-theme-contrast", view.colors.themeContrast ?? "#000000");
    for (const [property, value] of Object.entries(createSemanticPalette(view.colors.themeColor))) {
      preview.style.setProperty(property, value);
    }
  }

  function paintContrastPalette(
    palette: FormPalette,
    backgroundValue: string,
    base: ReturnType<typeof parseHexColor>,
    secondary: ReturnType<typeof parseHexColor>
  ): void {
    const background = parseHexColor(backgroundValue);
    if (!background) throw new TypeError(`Invalid palette color: ${backgroundValue}`);
    palette["--jdf-theme-color"] = backgroundValue;
    palette["--jdf-theme-contrast"] = contrastColor(hex(background));
    Object.assign(palette, createSemanticPalette(hex(background)));
    if (!base) return;
    const style: SurfacePalette = { background: backgroundValue };
    const borderColor = selected.get("paletteBorder");
    const color = selected.get("paletteText");
    const hoverBackground = selected.get("paletteHover");
    const hoverColor = selected.get("paletteHoverText");
    if (borderColor) style.borderColor = borderColor;
    if (color) style.color = color;
    if (hoverBackground) style.hoverBackground = hoverBackground;
    if (hoverColor) style.hoverColor = hoverColor;
    const generated = createSurfacePalette(
      style,
      hex(base),
      secondary ? hex(secondary) : "",
      (background, overlay) => {
        const parsed = parseHexColor(overlay || background);
        if (!parsed) throw new TypeError(`Invalid palette color: ${overlay || background}`);
        return parsed;
      }
    );
    if (generated.borderColor) palette["--jdf-theme-border"] = generated.borderColor;
    if (generated.color) palette["--jdf-theme-text"] = generated.color;
    if (generated.hoverBackground) palette["--jdf-theme-hover"] = generated.hoverBackground;
    if (generated.hoverColor) palette["--jdf-hover-text"] = generated.hoverColor;
  }

  function applyPaletteOverrides(palette: FormPalette): void {
    const overrides = [
      ["paletteBorder", "--jdf-theme-border"],
      ["paletteText", "--jdf-theme-text"],
      ["paletteHover", "--jdf-theme-hover"],
      ["paletteHoverText", "--jdf-hover-text"]
    ] as const;
    for (const [name, property] of overrides) {
      const value = selected.get(name);
      if (value) palette[property] = value;
    }
  }

  function update(): void {
    const preview = view.preview.querySelector(".jdf-form");
    if (!(preview instanceof HTMLElement)) return;
    const primaryValue = selected.get("palettePrimary") || "";
    const secondaryValue = selected.get("paletteSecondary") || "";
    const primary = parseHexColor(primaryValue);
    const secondary = parseHexColor(secondaryValue);
    const backgroundValue = selected.get("paletteBackground") || primaryValue || secondaryValue;
    const palette: FormPalette = {};
    for (const property of Object.keys(view.palette)) preview.style.removeProperty(property);
    paintCustomTheme(preview);
    if (backgroundValue) paintContrastPalette(palette, backgroundValue, primary ?? secondary, secondary);
    applyPaletteOverrides(palette);
    for (const [property, value] of Object.entries(palette)) preview.style.setProperty(property, value);
    view.palette = palette;
    refresh();
    output.textContent = JSON.stringify(palette, null, 2);
    view.options.onPaletteChange?.({ ...palette });
    view.container.dispatchEvent(new CustomEvent("formbuilder:palettechange", { detail: { ...palette } }));
  }

  function onColor(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || inputs.get(target.name) !== target) return;
    if (selected.get(target.name) === target.value) return;
    selected.set(target.name, target.value);
    update();
  }
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const onSystemChange = () => {
    if (view.colors.colorScheme === "auto") refresh();
  };
  form.addEventListener("input", onColor);
  form.addEventListener("change", onColor);
  media.addEventListener("change", onSystemChange);
  return {
    update,
    refresh,
    destroy() {
      form.removeEventListener("input", onColor);
      form.removeEventListener("change", onColor);
      media.removeEventListener("change", onSystemChange);
    }
  };
}
