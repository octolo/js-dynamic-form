import type { FieldConfig, FormOptions, FormWidget, TemplateContext, WidgetContext } from "./types.ts";
import { addressWidget } from "./address.ts";
import { disabledWithoutVisibility } from "./dom.ts";
import { autocompleteWidget, dateRangeWidget, formatWidget, otpWidget } from "./extra-fields.ts";
import { phoneWidget } from "./phone.ts";
import { escapeHtml } from "./text.ts";

interface AppearanceField {
  widget?: string;
  inputType?: string;
  appearance?: string;
  tristate?: boolean;
  multiple?: boolean;
  checked?: boolean | null;
  label?: string;
  name?: string;
  disabled?: boolean;
  dropLabel?: string;
  browseLabel?: string;
  removeLabel?: string;
  showFileList?: boolean;
  availableLabel?: string;
  selectedLabel?: string;
  availableSearchLabel?: string;
  selectedSearchLabel?: string;
  addLabel?: string;
  addAllLabel?: string;
  removeAllLabel?: string;
  searchable?: boolean;
  format?: string;
}

export function fieldWidgetName(field: AppearanceField): string {
  if (field.widget) return field.widget;
  if (field.inputType === "select" && field.appearance === "dual-list" && !field.multiple) {
    throw new TypeError("A dual-list requires multiple selection");
  }
  if (field.inputType === "checkbox" && field.tristate) return "checkbox-tristate";
  if (field.inputType === "checkbox" && field.appearance === "switch") return "checkbox-switch";
  if (field.inputType === "checkbox" && field.appearance === "button") return "checkbox-button";
  if (field.inputType === "radio" && field.appearance === "button") return "radio-button";
  if (field.inputType === "address") return "address";
  if (field.inputType === "date-range" || field.inputType === "time-range" || field.inputType === "datetime-range") return field.inputType;
  if ((field.inputType === "text" || field.inputType === "search") && field.appearance === "autocomplete") return "text-autocomplete";
  if (field.inputType === "text" && field.appearance === "otp") return "text-otp";
  if ((field.inputType === "text" || field.inputType === "tel") && field.format === "phone") return "phone";
  if (field.inputType === "number" && (field.format === "currency" || field.format === "percent")) return "text-format";
  if ((field.inputType === "text" || field.inputType === "tel") && field.format) return "text-format";
  if (field.inputType === "file" && field.appearance === "dropzone") return "file-dropzone";
  if (field.inputType === "select" && field.appearance === "dual-list") return "select-dual-list";
  return "";
}

export function initialCheckboxState(field: AppearanceField): string {
  if (field.tristate) {
    if (field.checked === true) return "true";
    if (field.checked === false) return "false";
    return "null";
  }
  return field.checked ? "true" : "false";
}

export function widgetFor(name: string, options: FormOptions, globalWidgets: Record<string, FormWidget>): FormWidget | undefined {
  if (!name) return undefined;
  return options.widgets?.[name] ?? globalWidgets[name] ?? builtInWidgets[name];
}

function appearanceField(field: FieldConfig | undefined): AppearanceField {
  return (field ?? {}) as AppearanceField;
}

function checkboxInput(context: WidgetContext): HTMLInputElement {
  if (!(context.control instanceof HTMLInputElement) || context.control.type !== "checkbox") {
    throw new TypeError("Missing checkbox");
  }
  return context.control;
}

type CheckboxState = "null" | "true" | "false";

function applyCheckboxState(input: HTMLInputElement, state: string): void {
  if (state === "true") {
    input.indeterminate = false;
    input.checked = true;
    input.setAttribute("aria-checked", "true");
    return;
  }
  if (state === "false") {
    input.indeterminate = false;
    input.checked = false;
    input.setAttribute("aria-checked", "false");
    return;
  }
  input.checked = false;
  input.indeterminate = true;
  input.setAttribute("aria-checked", "mixed");
}

function nextTristate(state: CheckboxState): CheckboxState {
  if (state === "null") return "true";
  if (state === "true") return "false";
  return "null";
}

function paintCheckboxLabel(host: HTMLElement, state: CheckboxState): void {
  const text = host.querySelector("[data-checkbox-label]");
  if (!(text instanceof HTMLElement)) return;
  const label = state === "true"
    ? text.dataset.trueLabel
    : state === "false"
      ? text.dataset.falseLabel
      : text.dataset.nullLabel;
  if (label) text.textContent = label;
}

function mountButton(context: WidgetContext): () => void {
  const input = checkboxInput(context);
  const sync = () => paintCheckboxLabel(context.host, input.checked ? "true" : "false");
  sync();
  const onReset = () => setTimeout(sync, 0);
  input.addEventListener("change", sync);
  context.form.addEventListener("reset", onReset);
  return () => {
    input.removeEventListener("change", sync);
    context.form.removeEventListener("reset", onReset);
  };
}

function mountSwitch(context: WidgetContext): () => void {
  const input = checkboxInput(context);
  const sync = () => {
    input.indeterminate = false;
    input.setAttribute("aria-checked", input.checked ? "true" : "false");
  };
  sync();
  const onReset = () => setTimeout(sync, 0);
  input.addEventListener("change", sync);
  context.form.addEventListener("reset", onReset);
  return () => {
    input.removeEventListener("change", sync);
    context.form.removeEventListener("reset", onReset);
  };
}

function mountTristate(context: WidgetContext): () => void {
  const input = checkboxInput(context);
  const initial = context.host.dataset.initialState || "null";
  let state: CheckboxState = initial === "true" || initial === "false" ? initial : "null";
  let fromKeyboard = false;
  const apply = (next: CheckboxState, notify: boolean) => {
    state = next;
    applyCheckboxState(input, state);
    paintCheckboxLabel(context.host, state);
    if (notify) context.notifyChange();
  };
  apply(state, false);
  const restore = () => {
    queueMicrotask(() => applyCheckboxState(input, state));
    setTimeout(() => applyCheckboxState(input, state), 0);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (input.getAttribute("role") === "switch" && (event.key === "ArrowRight" || event.key === "ArrowLeft")) {
      event.preventDefault();
      const order: CheckboxState[] = ["false", "null", "true"];
      const index = Math.max(0, order.indexOf(state));
      const delta = event.key === "ArrowRight" ? 1 : -1;
      apply(order[Math.min(order.length - 1, Math.max(0, index + delta))] ?? state, true);
      restore();
      return;
    }
    if (event.key !== " ") return;
    event.preventDefault();
    fromKeyboard = true;
    apply(nextTristate(state), true);
    restore();
  };
  const onClick = (event: MouseEvent) => {
    event.preventDefault();
    if (fromKeyboard) {
      fromKeyboard = false;
      restore();
      return;
    }
    apply(nextTristate(state), true);
    restore();
  };
  const onChange = () => apply(state, false);
  const onReset = () => {
    setTimeout(() => apply(initial === "true" || initial === "false" ? initial : "null", false), 0);
  };
  input.addEventListener("keydown", onKeyDown);
  input.addEventListener("click", onClick);
  input.addEventListener("change", onChange);
  context.form.addEventListener("reset", onReset);
  return () => {
    input.removeEventListener("keydown", onKeyDown);
    input.removeEventListener("click", onClick);
    input.removeEventListener("change", onChange);
    context.form.removeEventListener("reset", onReset);
  };
}

function acceptedFile(file: File, accept: string): boolean {
  const tokens = accept.split(",").map(token => token.trim().toLowerCase()).filter(Boolean);
  if (!tokens.length) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return tokens.some((token) => {
    if (token.startsWith(".")) return name.endsWith(token);
    if (token.endsWith("/*")) return type.startsWith(token.slice(0, -1));
    return type === token;
  });
}

function assignFiles(input: HTMLInputElement, files: readonly File[]): void {
  const transfer = new DataTransfer();
  for (const file of files) transfer.items.add(file);
  input.files = transfer.files;
}

function renderDropzone(context: TemplateContext): string {
  const field = appearanceField(context.field);
  const list = field.showFileList === false ? "" : `<ul data-dropzone-list></ul>`;
  return `<span class="jdf-dropzone" data-dropzone data-remove-label="${escapeHtml(field.removeLabel || "Retirer")}"><input class="jdf-dropzone-input" type="file"${context.attributes ?? ""} data-dropzone-input tabindex="-1"><span class="jdf-dropzone-surface" tabindex="0" role="button" data-dropzone-open><span data-dropzone-label>${escapeHtml(field.dropLabel || "Déposer un fichier")}</span><span data-dropzone-browse>${escapeHtml(field.browseLabel || "Parcourir")}</span></span>${list}</span>`;
}

function mountDropzone(context: WidgetContext): () => void {
  const input = context.control;
  if (!(input instanceof HTMLInputElement) || input.type !== "file") throw new TypeError("Missing file input");
  const zone = context.host.querySelector("[data-dropzone]");
  const surface = context.host.querySelector("[data-dropzone-open]");
  if (!(zone instanceof HTMLElement) || !(surface instanceof HTMLElement)) throw new TypeError("Missing dropzone");
  if (input.disabled) surface.tabIndex = -1;
  const removeLabel = zone.dataset.removeLabel || "Retirer";
  let dragDepth = 0;

  const paint = () => {
    const list = zone.querySelector("[data-dropzone-list]");
    if (!(list instanceof HTMLElement)) return;
    list.replaceChildren();
    const files = [...(input.files ?? [])];
    for (const file of files) {
      const item = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = file.name;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = removeLabel;
      remove.addEventListener("click", () => {
        assignFiles(input, files.filter(candidate => candidate !== file));
        paint();
        context.notifyChange();
      });
      item.append(name, remove);
      list.append(item);
    }
    if (input.multiple && files.length > 1) {
      const clear = document.createElement("button");
      clear.type = "button";
      clear.textContent = "Tout retirer";
      clear.addEventListener("click", () => {
        assignFiles(input, []);
        paint();
        context.notifyChange();
      });
      list.append(clear);
    }
  };

  const open = () => {
    if (!input.disabled) input.click();
  };
  const onClick = (event: Event) => {
    if (event.target instanceof Element && event.target.closest("button")) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (input.closest("label")) return;
    open();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    open();
  };
  const onDragEnter = (event: DragEvent) => {
    event.preventDefault();
    if (input.disabled) return;
    dragDepth += 1;
    zone.dataset.drag = "true";
  };
  const onDragOver = (event: DragEvent) => event.preventDefault();
  const onDragLeave = (event: DragEvent) => {
    event.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
    if (!dragDepth) delete zone.dataset.drag;
  };
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    dragDepth = 0;
    delete zone.dataset.drag;
    if (input.disabled) return;
    const files = [...(event.dataTransfer?.files ?? [])].filter(file => acceptedFile(file, input.accept));
    const next = input.multiple ? files : files.slice(0, 1);
    assignFiles(input, next);
    paint();
    context.notifyChange();
  };
  const onChange = () => paint();
  const onReset = () => setTimeout(paint, 0);
  zone.addEventListener("click", onClick);
  surface.addEventListener("keydown", onKeyDown);
  zone.addEventListener("dragenter", onDragEnter);
  zone.addEventListener("dragover", onDragOver);
  zone.addEventListener("dragleave", onDragLeave);
  zone.addEventListener("drop", onDrop);
  input.addEventListener("change", onChange);
  context.form.addEventListener("reset", onReset);
  paint();
  return () => {
    zone.removeEventListener("click", onClick);
    surface.removeEventListener("keydown", onKeyDown);
    zone.removeEventListener("dragenter", onDragEnter);
    zone.removeEventListener("dragover", onDragOver);
    zone.removeEventListener("dragleave", onDragLeave);
    zone.removeEventListener("drop", onDrop);
    input.removeEventListener("change", onChange);
    context.form.removeEventListener("reset", onReset);
    delete zone.dataset.drag;
  };
}

function searchBox(name: string, label: string, enabled: boolean | undefined): string {
  if (!enabled) return "";
  return `<input type="search" data-widget-ui data-${name} autocomplete="off" aria-label="${escapeHtml(label)}" placeholder="${escapeHtml(label)}">`;
}

function renderDualList(context: TemplateContext): string {
  const field = appearanceField(context.field);
  const options = typeof context.options === "string" ? context.options : "";
  const availableLabel = field.availableLabel || "Disponibles";
  const selectedLabel = field.selectedLabel || "Sélectionnés";
  const toRight = field.addAllLabel || "Tout vers la droite";
  const toLeft = field.removeAllLabel || "Tout vers la gauche";
  const slots = context.renderServiceSlots?.();
  const surface = slots ? " jdf-list-surface" : "";
  const caret = `<span class="jdf-dual-caret" aria-hidden="true"></span>`;
  return `<span class="jdf-dual${surface}" data-dual-list>${slots?.left ?? ""}<select class="jdf-dual-native"${context.attributes ?? ""} tabindex="-1" aria-hidden="true">${options}</select><span class="jdf-dual-available"><span class="jdf-dual-heading"><span>${escapeHtml(availableLabel)}</span><button type="button" data-dual-add-all aria-label="${escapeHtml(toRight)}" title="${escapeHtml(toRight)}">${caret}</button></span><span class="jdf-dual-control">${searchBox("list-search", field.availableSearchLabel || "Recherche", field.searchable)}<select multiple data-widget-ui data-available-list size="8" aria-label="${escapeHtml(availableLabel)}"></select></span></span><span class="jdf-dual-selected"><span class="jdf-dual-heading"><button type="button" data-dual-remove-all aria-label="${escapeHtml(toLeft)}" title="${escapeHtml(toLeft)}">${caret}</button><span>${escapeHtml(selectedLabel)}</span></span><span class="jdf-dual-control">${searchBox("selected-search", field.selectedSearchLabel || "Recherche", field.searchable)}<select multiple data-widget-ui data-selected-list size="8" aria-label="${escapeHtml(selectedLabel)}"></select></span></span>${slots?.right ?? ""}<p data-dual-status aria-live="polite"></p></span>`;
}

function listValues(list: HTMLSelectElement): string[] {
  return [...list.selectedOptions].map(option => option.value);
}

function mountDualList(context: WidgetContext): () => void {
  const select = context.control;
  if (!(select instanceof HTMLSelectElement) || !select.multiple) throw new TypeError("Missing multiple select");
  const root = context.host.querySelector("[data-dual-list]");
  const available = context.host.querySelector("[data-available-list]");
  const selected = context.host.querySelector("[data-selected-list]");
  if (!(root instanceof HTMLElement) || !(available instanceof HTMLSelectElement) || !(selected instanceof HTMLSelectElement)) {
    throw new TypeError("Missing dual-list");
  }
  const availableSearch = root.querySelector("[data-list-search]");
  const selectedSearch = root.querySelector("[data-selected-search]");
  const status = root.querySelector("[data-dual-status]");
  const buttons = [...root.querySelectorAll("[data-dual-add-all], [data-dual-remove-all]")]
    .filter((button): button is HTMLButtonElement => button instanceof HTMLButtonElement);

  const paint = (message = "") => {
    const availableQuery = availableSearch instanceof HTMLInputElement ? availableSearch.value.trim().toLocaleLowerCase() : "";
    const selectedQuery = selectedSearch instanceof HTMLInputElement ? selectedSearch.value.trim().toLocaleLowerCase() : "";
    available.replaceChildren();
    selected.replaceChildren();
    let availableCount = 0;
    let selectedCount = 0;
    for (const option of select.options) {
      const query = option.selected ? selectedQuery : availableQuery;
      const visible = query === "" || (option.textContent ?? "").toLocaleLowerCase().includes(query);
      if (option.selected) selectedCount += 1;
      else availableCount += 1;
      if (!visible) continue;
      const copy = document.createElement("option");
      copy.value = option.value;
      copy.textContent = option.textContent;
      (option.selected ? selected : available).append(copy);
    }
    const availableCountElement = root.querySelector("[data-available-count]");
    const selectedCountElement = root.querySelector("[data-selected-count]");
    if (availableCountElement) availableCountElement.textContent = String(availableCount);
    if (selectedCountElement) selectedCountElement.textContent = String(selectedCount);
    if (status instanceof HTMLElement) status.textContent = message;
    const disabled = disabledWithoutVisibility(select);
    available.disabled = disabled;
    selected.disabled = disabled;
    for (const button of buttons) button.disabled = disabled;
    if (availableSearch instanceof HTMLInputElement) availableSearch.disabled = disabled;
    if (selectedSearch instanceof HTMLInputElement) selectedSearch.disabled = disabled;
  };

  const move = (values: readonly string[], choose: boolean, action: string) => {
    if (select.disabled || !values.length) return;
    const wanted = new Set(values);
    for (const option of select.options) {
      if (wanted.has(option.value)) option.selected = choose;
    }
    paint(action);
    context.notifyChange();
  };
  const visibleValues = (list: HTMLSelectElement) => [...list.options].map(option => option.value);
  const onClick = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const action = target.closest("button");
    if (!(action instanceof HTMLButtonElement)) return;
    if (action.dataset.dualAddAll != null) move(visibleValues(available), true, "Éléments visibles ajoutés");
    if (action.dataset.dualRemoveAll != null) move(visibleValues(selected), false, "Éléments visibles retirés");
  };
  const onDoubleClick = (event: Event) => {
    const option = event.target;
    if (!(option instanceof HTMLOptionElement)) return;
    const list = option.closest("select");
    move([option.value], list === available, list === available ? "Élément ajouté" : "Élément retiré");
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Enter") return;
    const list = event.target;
    if (!(list instanceof HTMLSelectElement)) return;
    event.preventDefault();
    move(listValues(list), list === available, list === available ? "Éléments ajoutés" : "Éléments retirés");
  };
  const onSearch = () => paint();
  const onReset = () => {
    setTimeout(() => {
      if (availableSearch instanceof HTMLInputElement) availableSearch.value = "";
      if (selectedSearch instanceof HTMLInputElement) selectedSearch.value = "";
      paint();
    }, 0);
  };
  const onNative = () => paint();
  select.addEventListener("input", onNative);
  root.addEventListener("click", onClick);
  available.addEventListener("dblclick", onDoubleClick);
  selected.addEventListener("dblclick", onDoubleClick);
  available.addEventListener("keydown", onKeyDown);
  selected.addEventListener("keydown", onKeyDown);
  availableSearch?.addEventListener("input", onSearch);
  selectedSearch?.addEventListener("input", onSearch);
  context.form.addEventListener("reset", onReset);
  paint();
  return () => {
    select.removeEventListener("input", onNative);
    root.removeEventListener("click", onClick);
    available.removeEventListener("dblclick", onDoubleClick);
    selected.removeEventListener("dblclick", onDoubleClick);
    available.removeEventListener("keydown", onKeyDown);
    selected.removeEventListener("keydown", onKeyDown);
    availableSearch?.removeEventListener("input", onSearch);
    selectedSearch?.removeEventListener("input", onSearch);
    context.form.removeEventListener("reset", onReset);
  };
}

function mountRadioButton(): void {}

export const builtInWidgets: Record<string, FormWidget> = {
  address: addressWidget,
  "date-range": dateRangeWidget,
  "time-range": dateRangeWidget,
  "datetime-range": dateRangeWidget,
  "text-autocomplete": autocompleteWidget,
  "text-otp": otpWidget,
  "text-format": formatWidget,
  phone: phoneWidget,
  "checkbox-switch": { mount: mountSwitch },
  "checkbox-button": { mount: mountButton },
  "checkbox-tristate": { mount: mountTristate },
  "radio-button": { mount: mountRadioButton },
  "file-dropzone": { render: renderDropzone, mount: mountDropzone },
  "select-dual-list": { render: renderDualList, mount: mountDualList }
};
