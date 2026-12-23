import { isValidRadius } from "@octolo/js-dynamic-form";
import type { ColorScheme, FormConfig } from "@octolo/js-dynamic-form";
import { addIds, cloneConfig, findNode, getList, publishedConfig, removeNode } from "./model.ts";
import type { BuilderView, EditableConfig, FormBuilder, FormBuilderOptions, ThemeColors } from "./types.ts";
import { builderShell, queryElement, renderRoot } from "./builder-view.ts";
import { setBorderClass, setFieldPeriod, setHelpVisible, setInputFlag, setLabelsVisible, setRepeatable, setSizeClass, setTooltipsVisible, setUnicodeServices } from "./builder-controls.ts";
import { bindDrag } from "./drag-drop.ts";
import { bindEditor } from "./editor.ts";
import { bindErrorPanel, mountPreview } from "./preview.ts";
import { bindThemeBar, explicitColor, hexColor, normalizeColorScheme, selectedTheme } from "./theme-bar.ts";
import {
  applyOverlayAppearance,
  bindEditorDialog,
  builderOverlayAppearance
} from "./overlay-dialog.ts";

export type { FormBuilder, FormBuilderOptions, FormBuilderTheme, FormPalette } from "./types.ts";
export {
  appearanceColorPreset,
  appearanceColorPresets,
  appearancePresetRadiusPx,
  matchAppearanceColorPreset
} from "./appearance-presets.ts";
export type { AppearanceColorPreset } from "./appearance-presets.ts";

let instanceNumber = 0;

function renderBuilder(view: BuilderView): void {
  const publicConfig = cloneConfig(publishedConfig(view.config));
  view.builder.innerHTML = renderRoot(view.config);
  const addMenu = view.container.querySelector("[data-add-menu]");
  if (addMenu instanceof HTMLElement) addMenu.hidden = true;
  const previewName = view.container.querySelector("[data-preview-name]");
  if (previewName) previewName.textContent = view.config.name;
  view.output.textContent = JSON.stringify(publicConfig, null, 2);
  if (view.options.preview !== false) {
    mountPreview(view, publicConfig);
    view.refreshPalette?.();
  }
  view.container.dispatchEvent(new CustomEvent("formbuilder:change", {
    bubbles: true,
    detail: publicConfig
  }));
}

/**
 * Mount the visual builder. The returned API exposes getConfig and destroy.
 * The builder uses js-dynamic-form itself for the live preview.
 */
export function createFormBuilder(container: HTMLElement, initialConfig: FormConfig = {}, options: FormBuilderOptions = {}): FormBuilder {
  if (options.formOptions?.radius !== undefined && !isValidRadius(options.formOptions.radius)) {
    throw new TypeError(`Invalid CSS radius: ${options.formOptions.radius}`);
  }
  if (options.formOptions?.borderWidth !== undefined && !isValidRadius(options.formOptions.borderWidth)) {
    throw new TypeError(`Invalid CSS border width: ${options.formOptions.borderWidth}`);
  }
  const uid = `jdfb-${++instanceNumber}`;
  let idNumber = 1;
  const nextNodeId = () => `${uid}-n${idNumber++}`;
  const colorScheme: ColorScheme = normalizeColorScheme(options.colorScheme ?? options.formOptions?.colorScheme);
  const colors: ThemeColors = {
    themeColor: hexColor(options.themeColor, "#ffffff"),
    themeTextColor: hexColor(options.themeTextColor, "#000000"),
    tooltipColor: hexColor(options.tooltipColor, "#0969da"),
    themeColorCustom: explicitColor(options.themeColor),
    themeTextCustom: explicitColor(options.themeTextColor),
    tooltipColorCustom: explicitColor(options.tooltipColor),
    colorScheme
  };
  const config = cloneConfig({ name: "Formulaire", fields: [], ...initialConfig }) as EditableConfig;
  addIds(config.fields, nextNodeId);
  container.innerHTML = builderShell(options, config.name);

  const dialogHost = container.querySelector("[data-dialog]");
  const editorForm = container.querySelector("[data-editor-form]");
  if (!(dialogHost instanceof HTMLElement) || !(editorForm instanceof HTMLFormElement)) {
    throw new TypeError("Missing builder dialog");
  }
  const editorDialog = bindEditorDialog(dialogHost, builderOverlayAppearance(options));
  const view: BuilderView = {
    config,
    options,
    colors,
    radius: options.formOptions?.radius,
    borderWidth: options.formOptions?.borderWidth,
    palette: {},
    container,
    builder: queryElement(container, "[data-builder]"),
    preview: queryElement(container, "[data-preview]"),
    output: queryElement(container, "[data-json]"),
    formData: queryElement(container, "[data-form-json]"),
    checkBuiltIn: false
  };
  const session = {
    editing: null,
    insert: null,
    dialog: editorDialog.dialog,
    editorForm,
    editorFields: queryElement(dialogHost, "[data-editor-fields]"),
    container,
    overlayAppearance: () => builderOverlayAppearance(view.options, {
      theme: selectedTheme(view.options),
      ...(view.options.formOptions?.size ? { size: view.options.formOptions.size } : {}),
      colorScheme: view.colors.colorScheme,
      ...(view.radius ? { radius: view.radius } : {}),
      ...(view.colors.themeColorCustom ? { themeColor: view.colors.themeColor } : {}),
      ...(view.colors.themeTextCustom ? { themeTextColor: view.colors.themeTextColor } : {})
    })
  };
  const render = () => renderBuilder(view);
  view.redraw = render;
  const setRadius = (radius?: string) => {
    if (radius !== undefined && !isValidRadius(radius)) throw new TypeError(`Invalid CSS radius: ${radius}`);
    view.radius = radius;
    const previewForm = view.preview.querySelector(".jdf-form");
    if (previewForm instanceof HTMLElement) {
      if (radius === undefined) previewForm.style.removeProperty("--jdf-custom-radius");
      else previewForm.style.setProperty("--jdf-custom-radius", radius);
    }
    const input = view.container.querySelector("[data-theme-select]")?.shadowRoot?.querySelector('input[name="radius"]');
    if (input instanceof HTMLInputElement) {
      input.value = radius ?? "";
      input.setCustomValidity("");
    }
    options.onRadiusChange?.(radius);
    container.dispatchEvent(new CustomEvent("formbuilder:radiuschange", { detail: radius ?? null }));
  };
  const setBorderWidth = (borderWidth?: string) => {
    if (borderWidth !== undefined && !isValidRadius(borderWidth)) {
      throw new TypeError(`Invalid CSS border width: ${borderWidth}`);
    }
    view.borderWidth = borderWidth;
    const previewForm = view.preview.querySelector(".jdf-form");
    if (previewForm instanceof HTMLElement) {
      if (borderWidth === undefined) previewForm.style.removeProperty("--jdf-custom-border-width");
      else previewForm.style.setProperty("--jdf-custom-border-width", borderWidth);
    }
    const input = view.container.querySelector("[data-theme-select]")?.shadowRoot?.querySelector('input[name="borderWidth"]');
    if (input instanceof HTMLInputElement) {
      const pixels = borderWidth ? /^(\d+(?:\.\d+)?)px$/.exec(borderWidth)?.[1] : undefined;
      input.value = pixels ?? "";
      input.setCustomValidity("");
    }
    options.onBorderWidthChange?.(borderWidth);
    container.dispatchEvent(new CustomEvent("formbuilder:borderwidthchange", { detail: borderWidth ?? null }));
  };
  const api = {
    config,
    findNode: (id: string | null | undefined) => findNode(id, config.fields),
    getList: (owner: string | null | undefined) => getList(config, owner),
    removeNode: (id: string | null | undefined) => removeNode(id, config.fields),
    render,
    nextNodeId,
    setBorderClass: (enabled: boolean) => setBorderClass(config, render, enabled),
    setSizeClass: (size: string) => setSizeClass(config, render, size),
    setRadius,
    setBorderWidth,
    setLabelsVisible: (visible: boolean) => setLabelsVisible(config, render, visible),
    setHelpVisible: (visible: boolean) => setHelpVisible(config, render, visible),
    setTooltipsVisible: (visible: boolean) => setTooltipsVisible(config, render, visible),
    setInputsDisabled: (enabled: boolean) => setInputFlag(config, render, "disabled", enabled),
    setInputsRequired: (enabled: boolean) => setInputFlag(config, render, "required", enabled),
    setClearable: (enabled: boolean) => setInputFlag(config, render, "clearable", enabled),
    setRepeatable: (enabled: boolean) => setRepeatable(config, render, enabled),
    setFieldPeriod: (enabled: boolean) => setFieldPeriod(config, render, enabled),
    setUnicodeServices: (enabled: boolean) => setUnicodeServices(config, render, enabled)
  };

  const cleanups = [
    bindEditor(view, session, api),
    bindDrag(view.builder, api),
    ...(options.preview === false ? [] : [bindThemeBar(view, api), bindErrorPanel(view)])
  ];
  view.checkBuiltIn = false;
  render();
  let destroyed = false;

  return {
    getConfig() {
      return cloneConfig(publishedConfig(config));
    },
    getRadius: () => view.radius,
    getBorderWidth: () => view.borderWidth,
    getPalette: () => ({ ...view.palette }),
    setRadius,
    setBorderWidth,
    setBorderClass: api.setBorderClass,
    setLabelsVisible: api.setLabelsVisible,
    setHelpVisible: api.setHelpVisible,
    setTooltipsVisible: api.setTooltipsVisible,
    setInputsDisabled: api.setInputsDisabled,
    setInputsRequired: api.setInputsRequired,
    setClearable: api.setClearable,
    setRepeatable: api.setRepeatable,
    setFieldPeriod: api.setFieldPeriod,
    setUnicodeServices: api.setUnicodeServices,
    setAppearance(next: FormBuilderOptions = {}) {
      view.options = {
        ...view.options,
        ...next,
        ...(next.formOptions ? { formOptions: next.formOptions } : {})
      };
      if (next.theme) view.options.theme = next.theme;
      if (next.colorScheme) view.colors.colorScheme = normalizeColorScheme(next.colorScheme);
      if (next.formOptions) view.radius = next.formOptions.radius;
      if ("themeColor" in next) {
        view.colors.themeColorCustom = explicitColor(next.themeColor);
        view.colors.themeColor = hexColor(next.themeColor, "#ffffff");
      }
      if ("themeTextColor" in next) {
        view.colors.themeTextCustom = explicitColor(next.themeTextColor);
        view.colors.themeTextColor = hexColor(next.themeTextColor, "#000000");
      }
      applyOverlayAppearance(editorDialog.overlay, session.overlayAppearance?.() ?? {});
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      for (const cleanup of cleanups) cleanup();
      view.previewMount?.destroy();
      editorDialog.overlay.destroy();
      container.innerHTML = "";
    }
  };
}
