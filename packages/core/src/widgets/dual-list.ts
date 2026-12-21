import type { FieldConfig, TemplateContext, WidgetContext } from "../types.ts";
import { disabledWithoutVisibility } from "../dom.ts";
import { escapeHtml } from "../text.ts";

interface AppearanceField {
  availableLabel?: string;
  selectedLabel?: string;
  availableSearchLabel?: string;
  selectedSearchLabel?: string;
  addAllLabel?: string;
  removeAllLabel?: string;
  searchable?: boolean;
}

function appearanceField(field: FieldConfig | undefined): AppearanceField {
  return (field ?? {}) as AppearanceField;
}

function searchBox(name: string, label: string, enabled: boolean | undefined): string {
  if (!enabled) return "";
  return `<input type="search" data-widget-ui data-${name} autocomplete="off" aria-label="${escapeHtml(label)}" placeholder="${escapeHtml(label)}">`;
}

export function renderDualList(context: TemplateContext): string {
  const field = appearanceField(context.field);
  const options = typeof context.options === "string" ? context.options : "";
  const availableLabel = field.availableLabel || "Disponibles";
  const selectedLabel = field.selectedLabel || "Sélectionnés";
  const toRight = field.addAllLabel || "Tout vers la droite";
  const toLeft = field.removeAllLabel || "Tout vers la gauche";
  const slots = context.renderServiceSlots?.();
  const surface = slots ? " jdf-list-surface" : "";
  const caret = `<span class="jdf-dual-caret" aria-hidden="true"></span>`;
  return `<span class="jdf-dual${surface}" data-dual-list>${slots?.left ?? ""}<select class="jdf-dual-native"${context.attributes ?? ""} tabindex="-1" aria-hidden="true">${options}</select><span class="jdf-dual-available"><span class="jdf-dual-heading"><span>${escapeHtml(availableLabel)} <span data-available-count>0</span></span><button type="button" data-dual-add-all aria-label="${escapeHtml(toRight)}" title="${escapeHtml(toRight)}">${caret}</button></span><span class="jdf-dual-control">${searchBox("list-search", field.availableSearchLabel || "Recherche", field.searchable)}<select multiple data-widget-ui data-available-list size="8" aria-label="${escapeHtml(availableLabel)}"></select></span></span><span class="jdf-dual-selected"><span class="jdf-dual-heading"><button type="button" data-dual-remove-all aria-label="${escapeHtml(toLeft)}" title="${escapeHtml(toLeft)}">${caret}</button><span>${escapeHtml(selectedLabel)} <span data-selected-count>0</span></span></span><span class="jdf-dual-control">${searchBox("selected-search", field.selectedSearchLabel || "Recherche", field.searchable)}<select multiple data-widget-ui data-selected-list size="8" aria-label="${escapeHtml(selectedLabel)}"></select></span></span>${slots?.right ?? ""}<p data-dual-status aria-live="polite"></p></span>`;
}

function listValues(list: HTMLSelectElement): string[] {
  return [...list.selectedOptions].map(option => option.value);
}

export function mountDualList(context: WidgetContext): () => void {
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

  const searchQuery = (search: Element | null) =>
    search instanceof HTMLInputElement ? search.value.trim().toLocaleLowerCase() : "";
  const paintCounts = (availableCount: number, selectedCount: number) => {
    const availableCountElement = root.querySelector("[data-available-count]");
    const selectedCountElement = root.querySelector("[data-selected-count]");
    if (availableCountElement) availableCountElement.textContent = String(availableCount);
    if (selectedCountElement) selectedCountElement.textContent = String(selectedCount);
  };
  const paintDisabled = () => {
    const disabled = disabledWithoutVisibility(select);
    available.disabled = disabled;
    selected.disabled = disabled;
    for (const button of buttons) button.disabled = disabled;
    if (availableSearch instanceof HTMLInputElement) availableSearch.disabled = disabled;
    if (selectedSearch instanceof HTMLInputElement) selectedSearch.disabled = disabled;
  };
  const fillLists = () => {
    const availableQuery = searchQuery(availableSearch);
    const selectedQuery = searchQuery(selectedSearch);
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
    paintCounts(availableCount, selectedCount);
  };
  const paint = (message = "") => {
    fillLists();
    if (status instanceof HTMLElement) status.textContent = message;
    paintDisabled();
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
