import { destroyForm, formHTML, readForm, renderForm, setFormErrors, validateForm } from "@octolo/js-dynamic-form";
import type { FormConfig, FormNode } from "@octolo/js-dynamic-form";
import { cloneConfig, publishedConfig, writeOwn } from "./model.ts";
import type { BuilderView, EditableNode, ErrorPreset } from "./types.ts";
import { clicked } from "./builder-view.ts";
import { defaultThemeRoot, selectedTheme } from "./theme-bar.ts";

export const EXTERNAL_ERROR_PRESETS = [
  { id: "email-taken", label: "E-mail déjà utilisé", message: "Cette adresse e-mail est déjà utilisée.", type: "email" },
  { id: "username-taken", label: "Identifiant déjà utilisé", message: "Ce nom d’utilisateur est déjà utilisé.", name: /user|login/i },
  { id: "phone-taken", label: "Téléphone déjà associé", message: "Ce numéro est déjà associé à un compte.", type: "tel" },
  { id: "password-rejected", label: "Mot de passe refusé", message: "Ce mot de passe n’est pas accepté.", type: "password" },
  { id: "file-rejected", label: "Fichier refusé", message: "Ce fichier n’est pas accepté.", type: "file" },
  { id: "url-taken", label: "Adresse déjà enregistrée", message: "Cette adresse est déjà enregistrée.", type: "url" },
  { id: "date-rejected", label: "Date refusée", message: "Cette date n’est pas acceptée.", type: "date" },
  { id: "number-rejected", label: "Nombre refusé", message: "Ce nombre n’est pas accepté.", type: "number" },
  { id: "server", label: "Erreur générale", message: "Une erreur est survenue. Réessayez dans un instant.", global: true }
];

export function presetById(id: string) {
  return EXTERNAL_ERROR_PRESETS.find(preset => preset.id === id);
}

export function errorCheckbox(preset: ErrorPreset) {
  return {
    type: "field",
    inputType: "checkbox",
    name: preset.id,
    label: preset.label,
    checkboxLabel: preset.label,
    hideLabel: true
  };
}

export function errorPresetRows(): FormNode[] {
  const rows: FormNode[] = [];
  for (let index = 0; index < EXTERNAL_ERROR_PRESETS.length; index += 3) {
    rows.push({
      type: "row",
      class: "jdf-nowrap",
      fields: EXTERNAL_ERROR_PRESETS.slice(index, index + 3).map(errorCheckbox)
    } as FormNode);
  }
  return rows;
}

export function selectedErrorPresets(form: HTMLFormElement | undefined): ErrorPreset[] {
  if (!form) return [];
  return [...form.querySelectorAll('input[type="checkbox"]:checked')].flatMap(input => {
    if (!(input instanceof HTMLInputElement)) return [];
    const preset = presetById(input.name);
    return preset ? [preset] : [];
  });
}

export function firstMatchingControl(form: HTMLFormElement, preset: ErrorPreset) {
  return [...form.elements].find((element): element is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement => {
    if (!(element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement)) return false;
    if (!element.name || element.disabled) return false;
    if (preset.type) return element.type === preset.type;
    if (preset.name) return preset.name.test(element.name);
    return false;
  });
}

export function errorsFromPresets(form: HTMLFormElement, presets: readonly ErrorPreset[]) {
  const fields = {};
  const formMessages = [];
  for (const preset of presets) {
    if (preset.global) {
      formMessages.push(preset.message);
      continue;
    }
    const control = firstMatchingControl(form, preset);
    if (control) writeOwn(fields, control.name, preset.message);
    else formMessages.push(preset.message);
  }
  return { form: formMessages, fields };
}

export function syncPreviewErrors(view: BuilderView, { focus = false }: { focus?: boolean } = {}): void {
  const form = view.preview.querySelector(".jdf-form");
  if (!(form instanceof HTMLFormElement)) return;
  setFormErrors(form, errorsFromPresets(form, selectedErrorPresets(view.errorForm)));
  if (view.checkBuiltIn) validateForm(form, { focus });
  paintResetButtons(view);
}

export function checkPreview(view: BuilderView) {
  view.checkBuiltIn = true;
  syncPreviewErrors(view, { focus: true });
  paintResetButtons(view);
}

const VALUE_BUTTONS = new Set(["button", "submit", "reset", "image"]);

export function nodeHasValue(node: EditableNode) {
  if (node.type === "repeater") return nodesHaveValue(node.form?.fields);
  if (node.type === "row" || node.type === "block" || node.type === "columns" || node.type === "fieldset") return nodesHaveValue(node.fields);
  if (node.type && node.type !== "field") return false;
  if (node.inputType != null && VALUE_BUTTONS.has(node.inputType)) return false;
  if (node.value != null && String(node.value) !== "") return true;
  if (node.checked) return true;
  return (node.options || []).some(option => option.selected || option.checked);
}

export function nodesHaveValue(fields: EditableNode[] | undefined) {
  return (fields || []).some(nodeHasValue);
}

export function previewHasValue(view: BuilderView) {
  const form = view.preview.querySelector(".jdf-form");
  if (!(form instanceof HTMLFormElement)) return false;
  return [...form.elements].some(element => {
    if (!(element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement)) return false;
    if (!element.name || VALUE_BUTTONS.has(element.type)) return false;
    if (element instanceof HTMLSelectElement && element.type === "select-multiple") return element.selectedOptions.length > 0;
    if (element instanceof HTMLInputElement && (element.type === "checkbox" || element.type === "radio")) return element.checked;
    return element.value !== "";
  });
}

export function hasConfigData(view: BuilderView) {
  return nodesHaveValue(view.config.fields) || previewHasValue(view);
}

export function hasVisibleError(view: BuilderView) {
  if (selectedErrorPresets(view.errorForm).length > 0) return true;
  const banner = view.preview.querySelector(".jdf-form [data-form-errors]");
  return banner instanceof HTMLElement && !banner.hidden;
}

export function paintResetButtons(view: BuilderView) {
  const values = view.container.querySelector("[data-reset-values]");
  const complete = view.container.querySelector("[data-reset-form]");
  if (values instanceof HTMLButtonElement) values.disabled = !view.checkBuiltIn;
  if (complete instanceof HTMLButtonElement) complete.disabled = !(hasConfigData(view) || hasVisibleError(view));
}

export function clearErrorPresets(form: HTMLFormElement | undefined) {
  if (!form) return;
  for (const input of form.querySelectorAll('input[type="checkbox"]')) {
    if (input instanceof HTMLInputElement) input.checked = false;
  }
}

export function clearStoredValue(node: EditableNode) {
  if (node.type === "repeater") {
    clearStoredValues(node.form?.fields);
    return;
  }
  if (node.type === "row" || node.type === "block" || node.type === "columns" || node.type === "fieldset") {
    clearStoredValues(node.fields);
    return;
  }
  if (node.type && node.type !== "field") return;
  if (node.inputType != null && VALUE_BUTTONS.has(node.inputType)) return;
  delete node.value;
  delete node.checked;
  for (const option of node.options || []) {
    delete option.selected;
    delete option.checked;
  }
}

export function clearStoredValues(fields: EditableNode[] | undefined) {
  for (const node of fields ?? []) clearStoredValue(node);
}

export function resetPreview(view: BuilderView, clearValues: boolean) {
  view.checkBuiltIn = false;
  if (clearValues) {
    clearErrorPresets(view.errorForm);
    clearStoredValues(view.config.fields);
    view.redraw?.();
  } else {
    mountPreview(view);
  }
  paintResetButtons(view);
}

export function bindErrorPanel(view: BuilderView): () => void {
  const host = view.container.querySelector("[data-error-presets]");
  if (!(host instanceof HTMLElement)) return () => undefined;
  const form = renderForm(defaultThemeRoot(host), {
    class: "jdf-compact",
    fields: errorPresetRows()
  }, {
    colorScheme: view.colors.colorScheme
  });
  view.errorForm = form;
  const onSubmit = (event: Event) => event.preventDefault();
  const onChange = () => syncPreviewErrors(view);
  const onCheck = () => checkPreview(view);
  const onResetValues = () => resetPreview(view, false);
  const onResetForm = () => resetPreview(view, true);
  const check = view.container.querySelector("[data-check-form]");
  const resetValues = view.container.querySelector("[data-reset-values]");
  const resetFormButton = view.container.querySelector("[data-reset-form]");
  form.addEventListener("submit", onSubmit);
  form.addEventListener("change", onChange);
  check?.addEventListener("click", onCheck);
  resetValues?.addEventListener("click", onResetValues);
  resetFormButton?.addEventListener("click", onResetForm);
  paintResetButtons(view);
  return () => {
    form.removeEventListener("submit", onSubmit);
    form.removeEventListener("change", onChange);
    check?.removeEventListener("click", onCheck);
    resetValues?.removeEventListener("click", onResetValues);
    resetFormButton?.removeEventListener("click", onResetForm);
    destroyForm(form);
    delete view.errorForm;
  };
}

export function fileName(_key: string, value: unknown) {
  if (typeof File !== "undefined" && value instanceof File) return value.name;
  return value;
}

interface PreviewNode {
  type?: string;
  inputType?: string;
  appearance?: string;
  countries?: readonly string[];
  languages?: readonly string[];
  tristate?: boolean;
  multiple?: boolean;
  label?: string;
  name?: string;
  help?: string;
  tooltip?: string;
  hideTooltip?: boolean;
  hideLabel?: boolean;
  fields?: PreviewNode[];
  form?: { fields?: PreviewNode[] };
}

export function revealTooltip(node: PreviewNode) {
  if (node.hideTooltip === true || node.hideLabel === true || node.tooltip) return;
  const help = node.help?.trim();
  if (help) node.tooltip = help;
}

function warnInvalidDualList(node: PreviewNode, issues: string[]): void {
  if (node.type !== "field") return;
  if (node.inputType !== "select" || node.appearance !== "dual-list" || node.multiple) return;
  const label = node.label || node.name || "Champ";
  issues.push(`${label} : la double liste nécessite une sélection multiple. Affichage natif.`);
  delete node.appearance;
}

/** A mistyped country or language must not stop the preview. */
function warnUnknownCodes(node: PreviewNode, issues: string[]): void {
  for (const key of ["countries", "languages"] as const) {
    if (!node[key]) continue;
    try {
      formHTML({ fields: [{ ...node }] } as FormConfig);
    } catch (error) {
      if (!(error instanceof TypeError)) throw error;
      issues.push(`${node.label || node.name || "Champ"} : ${error.message}. Tous les choix sont affichés.`);
      delete node[key];
    }
  }
}

export function normalizePreview(config: FormConfig): { config: FormConfig; issues: string[] } {
  const issues: string[] = [];
  const copy = JSON.parse(JSON.stringify(config)) as FormConfig;
  const visit = (fields: PreviewNode[] | undefined) => {
    if (!fields) return;
    for (let index = fields.length - 1; index >= 0; index -= 1) {
      const node = fields[index];
      if (!node) continue;
      revealTooltip(node);
      if (Array.isArray(node.fields)) visit(node.fields);
      if (node.type === "repeater" && Array.isArray(node.form?.fields)) visit(node.form.fields);
      warnInvalidDualList(node, issues);
      warnUnknownCodes(node, issues);
    }
  };
  visit((copy.fields ?? []) as PreviewNode[]);
  return { config: copy, issues };
}

export function mountPreview(view: BuilderView, publicConfig: FormConfig = cloneConfig(publishedConfig(view.config))): void {
  view.previewMount?.destroy();
  const normalized = normalizePreview(publicConfig);
  const formOptions = { ...view.options.formOptions };
  if (view.radius === undefined) delete formOptions.radius;
  else formOptions.radius = view.radius;
  if (view.borderWidth === undefined) delete formOptions.borderWidth;
  else formOptions.borderWidth = view.borderWidth;
  const theme = selectedTheme(view.options);
  const previewForm = renderForm(view.preview, normalized.config, {
    ...formOptions,
    colorScheme: view.colors.colorScheme,
    ...(theme === "none" ||
    theme === "default" ||
    theme === "glass" ||
    theme === "octolo" ||
    theme === "octolo-primary" ||
    theme === "octolo-secondary"
      ? { theme }
      : {}),
    ...(view.colors.themeColorCustom ? { themeColor: view.colors.themeColor } : {}),
    ...(view.colors.themeTextCustom ? { themeTextColor: view.colors.themeTextColor } : {}),
    ...(view.colors.tooltipColorCustom ? { tooltipColor: view.colors.tooltipColor } : {})
  });
  if (normalized.issues.length) {
    const note = document.createElement("p");
    note.dataset.configError = "";
    note.textContent = normalized.issues.join(" ");
    view.preview.prepend(note);
  }
  for (const [property, value] of Object.entries(view.palette)) {
    previewForm.style.setProperty(property, value);
  }
  const refreshFormData = () => {
    view.formData.textContent = JSON.stringify(readForm(previewForm), fileName, 2);
    paintResetButtons(view);
  };
  const onEdit = (event: Event) => {
    const target = event.target;
    if (!previewForm.hasAttribute("data-jdf-writing") && target instanceof Element && view.errorForm) {
      for (const preset of selectedErrorPresets(view.errorForm)) {
        if (preset.global || firstMatchingControl(previewForm, preset) !== target) continue;
        const checkbox = [...view.errorForm.querySelectorAll('input[type="checkbox"]')]
          .find(input => input instanceof HTMLInputElement && input.name === preset.id);
        if (checkbox instanceof HTMLInputElement) checkbox.checked = false;
      }
    }
    refreshFormData();
  };
  const onSubmitCapture = () => {
    view.checkBuiltIn = true;
    paintResetButtons(view);
  };
  const onSubmit = (event: Event) => event.preventDefault();
  const onClick = (event: Event) => {
    refreshFormData();
    if (clicked(event, "[data-repeatable-field-add], [data-repeatable-field-remove], [data-repeater-add], [data-repeater-remove]")) {
      syncPreviewErrors(view);
    }
  };
  previewForm.addEventListener("submit", onSubmitCapture, true);
  previewForm.addEventListener("submit", onSubmit);
  previewForm.addEventListener("input", onEdit);
  previewForm.addEventListener("change", onEdit);
  previewForm.addEventListener("click", onClick);
  let active = true;
  view.previewMount = {
    destroy() {
      if (!active) return;
      active = false;
      previewForm.removeEventListener("submit", onSubmitCapture, true);
      previewForm.removeEventListener("submit", onSubmit);
      previewForm.removeEventListener("input", onEdit);
      previewForm.removeEventListener("change", onEdit);
      previewForm.removeEventListener("click", onClick);
      destroyForm(previewForm);
    }
  };
  refreshFormData();
  syncPreviewErrors(view);
}
