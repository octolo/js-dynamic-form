import { contrastColor } from "./colors.ts";
import { disabledWithoutVisibility } from "./dom.ts";
import { attribute, isHttpRequestUrl, optionalAttribute, safeColor, safeFetchUrl, widgetSlots } from "./markup.ts";
import { escapeHtml } from "./text.ts";
import { pathValue } from "./path.ts";
import type { FieldView } from "./types.ts";
import { closePanel, destroyPanel, mountPanel, openPanel, panelPopover } from "./panels.ts";
import { syncClearActions } from "./read.ts";

let detailsSerial = 0;
const selectionDetails = new WeakMap<HTMLElement, HTMLElement>();

function tooltipTextColor(color: string): string {
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color) ? contrastColor(color) : "";
}

function querySelect(root: ParentNode): HTMLSelectElement | null {
  const found = root.querySelector("select");
  return found instanceof HTMLSelectElement ? found : null;
}

function selectApiOwned(widget: HTMLElement, selector: string): Element | null {
  const local = widget.querySelector(selector);
  if (local) return local;
  const trigger = widget.querySelector("[data-select-api-toggle], [data-select-api-search]");
  const ids = (trigger?.getAttribute("aria-controls") ?? "").split(/\s+/).filter(Boolean);
  for (const id of ids) {
    const host = widget.ownerDocument.getElementById(id);
    if (!host) continue;
    if (host.matches(selector)) return host;
    const found = host.querySelector(selector);
    if (found) return found;
  }
  return null;
}

export function isTagsField(field: FieldView | undefined): boolean {
  return field?.appearance === "tags";
}

function selectedToken(value: FieldView["value"]): string | undefined {
  if (Array.isArray(value)) {
    const items = value.map(item => String(item ?? "").trim()).filter(Boolean);
    return items.length ? JSON.stringify(items) : undefined;
  }
  if (typeof value === "string" || typeof value === "number") {
    const text = String(value).trim();
    return text || undefined;
  }
  return undefined;
}

function selectedSetFromToken(token: string | undefined): Set<string> {
  if (!token) return new Set();
  if (token.startsWith("[")) {
    try {
      const parsed: unknown = JSON.parse(token);
      if (Array.isArray(parsed)) return new Set(parsed.map(apiText).filter(Boolean));
    } catch {
      return new Set([token]);
    }
  }
  return new Set([token]);
}

function localTagOptions(field: FieldView): string {
  if (safeFetchUrl(field.url)) return "";
  const selected = selectedSetFromToken(selectedToken(field.value));
  const seen = new Set<string>();
  const markup = (field.options ?? []).map(option => {
    const value = String(option.value);
    seen.add(value);
    const chosen = option.selected || selected.has(value);
    return `<option value="${escapeHtml(value)}"${chosen ? " selected" : ""}>${escapeHtml(option.label)}</option>`;
  }).join("");
  const extra = [...selected].filter(value => !seen.has(value)).map(value =>
    `<option value="${escapeHtml(value)}" selected>${escapeHtml(value)}</option>`
  ).join("");
  return markup + extra;
}

function tagDataset(field: FieldView, url: string): string[] {
  if (!isTagsField(field)) return [];
  return [
    optionalAttribute("data-placeholder", field.placeholder),
    optionalAttribute("data-remove-label", field.removeLabel || "Retirer"),
    optionalAttribute("data-limit", typeof field.limit === "number" && field.limit > 0 ? String(field.limit) : ""),
    field.freeValue ? ` data-free-value="true"` : "",
    ` data-appearance="tags"`,
    url ? "" : ` data-select-api-state="ready"`
  ];
}

function selectApiDataset(field: FieldView): string {
  const url = safeFetchUrl(field.url);
  return [
    optionalAttribute("data-url", url),
    optionalAttribute("data-list-path", field.listPath),
    optionalAttribute("data-value-path", field.valuePath),
    optionalAttribute("data-display-path", field.displayPath),
    optionalAttribute("data-hint-path", field.hintPath),
    optionalAttribute("data-option-display", field.optionDisplay === "stacked" ? "stacked" : ""),
    optionalAttribute("data-selected-display", field.selectedDisplay === "stacked" || field.selectedDisplay === "below" ? field.selectedDisplay : ""),
    optionalAttribute("data-truncate", field.truncate === "all" || field.truncate === "choice" || field.truncate === "list" ? field.truncate : ""),
    optionalAttribute("data-search-param", field.search ? field.searchParam : ""),
    optionalAttribute("data-selected", selectedToken(field.value)),
    ...tagDataset(field, url)
  ].join("");
}

function tagColorStyle(field: FieldView): string {
  if (!isTagsField(field)) return "";
  const color = safeColor(field.tagColor);
  if (!color) return "";
  const contrast = tooltipTextColor(color);
  const value = contrast
    ? `--jdf-tag-color: ${color}; --jdf-tag-contrast: ${contrast}`
    : `--jdf-tag-color: ${color}`;
  return attribute("style", value);
}

function selectApiSurface(control: string, slots?: { left: string; right: string }): string {
  if (!slots) return control;
  return `<span class="jdf-select-api-control jdf-control-frame">${slots.left}${control}${slots.right}</span>`;
}

export function selectApiControl({
  field,
  attributes,
  labels,
  renderServiceSlots
}: {
  field?: FieldView;
  attributes?: string;
  labels?: { search?: string };
  renderServiceSlots?: () => { left: string; right: string };
}): string {
  if (!field) return "";
  const placeholder = escapeHtml(field.placeholder || "");
  const label = escapeHtml(field.label || field.name || "Liste");
  const disabled = field.disabled ? " disabled" : "";
  const details = field.selectedDisplay === "below"
    ? `<span class="jdf-select-api-details" data-select-api-details aria-live="polite" hidden></span>`
    : "";
  const slots = renderServiceSlots ? widgetSlots(renderServiceSlots) : undefined;
  if (isTagsField(field)) {
    const search = `<input type="search" data-select-api-search role="combobox" aria-autocomplete="list" aria-expanded="false" placeholder="${placeholder}" autocomplete="off" aria-label="${label}"${disabled}>`;
    const tags = `<span class="jdf-tags-control" data-tags-control><span class="jdf-tags" data-select-api-tags></span>${search}</span>`;
    const controls = `${selectApiSurface(tags, slots)}<span class="jdf-select-api-panel" data-select-api-panel hidden><span class="jdf-select-api-options" data-select-api-options role="listbox"></span></span>`;
    const body = details ? `<span class="jdf-select-api-anchor">${controls}</span>${details}` : controls;
    return `<span class="jdf-select-api"${tagColorStyle(field)} data-select-api${selectApiDataset(field)}><select class="jdf-select-api-native"${attributes} tabindex="-1" aria-hidden="true">${localTagOptions(field)}</select>${body}</span>`;
  }
  const searchLabel = escapeHtml(labels?.search || "Rechercher");
  const search = field.search
    ? `<input type="search" class="jdf-select-api-panel-search" data-select-api-search placeholder="${searchLabel}" autocomplete="off" aria-label="${searchLabel}">`
    : "";
  const selectionLabel = field.selectedDisplay === "stacked" || field.selectedDisplay === "below"
    ? ` data-select-api-label="${label}"`
    : "";
  const button = `<button class="jdf-select-api-button" type="button" data-select-api-toggle${selectionLabel} aria-label="${label}" aria-expanded="false"${disabled}><span data-select-api-value>${placeholder}</span><span class="jdf-select-api-caret" aria-hidden="true"></span></button>`;
  const controls = `${selectApiSurface(button, slots)}<span class="jdf-select-api-panel" data-select-api-panel hidden>${search}<span class="jdf-select-api-options" data-select-api-options role="listbox"></span></span>`;
  const body = details ? `<span class="jdf-select-api-anchor">${controls}</span>${details}` : controls;
  return `<span class="jdf-select-api" data-select-api${selectApiDataset(field)}><select class="jdf-select-api-native"${attributes} tabindex="-1" aria-hidden="true"><option value="">${placeholder}</option></select>${body}</span>`;
}

function apiList(body: unknown, path: string | undefined): unknown[] {
  const text = String(path || "");
  const source = text === "response" || text.startsWith("response.") ? { response: body } : body;
  const list = pathValue(source, text);
  return Array.isArray(list) ? list : [];
}

function apiText(value: unknown): string {
  if (value == null) return "";
  return String(value);
}

function storedSelection(widget: HTMLElement): string[] {
  const raw = widget.dataset.selected ?? "";
  if (!raw) return [];
  if (raw.startsWith("[")) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map(apiText).filter(Boolean);
    } catch {
      return [raw];
    }
  }
  return [raw];
}

function apiOption(widget: HTMLElement, item: unknown, selected: ReadonlySet<string>): HTMLOptionElement {
  const option = document.createElement("option");
  const value = apiText(pathValue(item, widget.dataset.valuePath));
  const title = apiText(pathValue(item, widget.dataset.displayPath));
  const hint = widget.dataset.hintPath ? apiText(pathValue(item, widget.dataset.hintPath)) : "";
  option.value = value;
  option.textContent = hint && hint !== title ? `${title} — ${hint}` : title;
  option.dataset.title = title;
  if (hint && hint !== title) option.dataset.hint = hint;
  option.selected = value !== "" && selected.has(value);
  return option;
}

function truncates(widget: HTMLElement, part: "choice" | "list"): boolean {
  const mode = widget.dataset.truncate;
  return mode === "all" || mode === part;
}

function showFullText(target: HTMLElement, option: HTMLOptionElement, truncate: boolean): void {
  const text = option.textContent ?? "";
  if (truncate && text && (option.dataset.title || option.dataset.hint)) target.title = text;
  else target.removeAttribute("title");
}

function renderOptionText(target: HTMLElement, option: HTMLOptionElement, mode: string): void {
  const title = option.dataset.title ?? option.textContent ?? "";
  const hint = option.dataset.hint;
  if (mode === "inline") {
    target.textContent = option.textContent;
    return;
  }
  if (mode !== "stacked" || !hint) {
    target.textContent = title;
    return;
  }
  const titleNode = document.createElement("span");
  titleNode.className = "jdf-select-api-title";
  titleNode.textContent = title;
  const hintNode = document.createElement("span");
  hintNode.className = "jdf-select-api-hint";
  hintNode.textContent = hint;
  target.replaceChildren(titleNode, document.createTextNode(" "), hintNode);
}

function placeSelectionDetails(widget: HTMLElement, details: HTMLElement): void {
  const item = widget.closest("[data-repeatable-field-item]");
  if (!(item instanceof HTMLElement) || details.parentElement === item) return;
  if (widget.parentElement === item) {
    widget.after(details);
    return;
  }
  const frame = widget.closest(".jdf-repeatable-control-frame");
  const container = frame?.parentElement;
  if (container instanceof HTMLElement && container.parentElement === item) container.after(details);
}

function describeSelectionDetails(widget: HTMLElement, details: HTMLElement): void {
  if (!details.id) details.id = `jdf-select-api-details-${++detailsSerial}`;
  const surface = widget.querySelector(isTagsWidget(widget) ? "[data-select-api-search]" : "[data-select-api-toggle]");
  if (!(surface instanceof HTMLElement)) return;
  const descriptions = (surface.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
  if (!descriptions.includes(details.id)) surface.setAttribute("aria-describedby", [...descriptions, details.id].join(" "));
}

function selectionHint(widget: HTMLElement, option: HTMLOptionElement): HTMLElement {
  const item = document.createElement("span");
  if (isTagsWidget(widget)) {
    const title = document.createElement("strong");
    title.textContent = `${option.dataset.title ?? option.value} : `;
    item.append(title);
  }
  item.append(document.createTextNode(option.dataset.hint ?? ""));
  if (truncates(widget, "choice")) item.title = option.dataset.hint ?? "";
  return item;
}

function renderSelectionDetails(widget: HTMLElement, selected: readonly HTMLOptionElement[]): void {
  const details = selectionDetails.get(widget) ?? widget.querySelector("[data-select-api-details]");
  if (!(details instanceof HTMLElement)) return;
  selectionDetails.set(widget, details);
  placeSelectionDetails(widget, details);
  describeSelectionDetails(widget, details);
  details.replaceChildren();
  for (const option of selected) {
    if (!option.value || !option.dataset.hint) continue;
    details.append(selectionHint(widget, option));
  }
  details.hidden = !details.childNodes.length;
}

function searchValue(widget: HTMLElement): string {
  const search = selectApiOwned(widget, "[data-select-api-search]");
  return search instanceof HTMLInputElement ? search.value.trim() : "";
}

export function isTagsWidget(widget: HTMLElement): boolean {
  return widget.dataset.appearance === "tags";
}

function filterSelectApi(widget: HTMLElement): void {
  const query = searchValue(widget).toLocaleLowerCase();
  const select = querySelect(widget);
  if (!select) return;
  for (const option of select.options) {
    if (!option.value) continue;
    const matches = (option.textContent ?? "").toLocaleLowerCase().includes(query);
    const keep = isTagsWidget(widget) ? option.selected : option.value === select.value;
    option.hidden = query !== "" && !keep && !matches;
  }
  renderSelectApiOptions(widget);
}

function skipSelectApiOption(option: HTMLOptionElement, tags: boolean): boolean {
  if (option.hidden) return true;
  if (option.disabled && option.value) return true;
  if (!tags && option.disabled) return true;
  return tags && (option.selected || (!option.value && !option.disabled));
}

function renderSelectApiOptions(widget: HTMLElement): void {
  const select = querySelect(widget);
  const list = selectApiOwned(widget, "[data-select-api-options]");
  if (!select || !(list instanceof HTMLElement)) return;
  const tags = isTagsWidget(widget);
  list.replaceChildren();
  for (const option of select.options) {
    if (skipSelectApiOption(option, tags)) continue;
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.selectApiOption = option.value;
    button.setAttribute("role", "option");
    button.setAttribute("aria-selected", String(option.selected));
    renderOptionText(button, option, widget.dataset.optionDisplay || "inline");
    showFullText(button, option, truncates(widget, "list"));
    if (option.disabled) button.disabled = true;
    list.append(button);
  }
}

function renderTags(widget: HTMLElement, select: HTMLSelectElement): void {
  const list = widget.querySelector("[data-select-api-tags]");
  if (!(list instanceof HTMLElement)) return;
  const removeLabel = widget.dataset.removeLabel || "Retirer";
  list.replaceChildren();
  for (const option of select.selectedOptions) {
    if (!option.value) continue;
    const tag = document.createElement("span");
    tag.className = "jdf-tag";
    const text = document.createElement("span");
    renderOptionText(text, option, widget.dataset.selectedDisplay || "inline");
    showFullText(text, option, truncates(widget, "choice"));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "jdf-tag-remove";
    remove.dataset.selectApiRemove = option.value;
    remove.setAttribute("aria-label", `${removeLabel} ${option.textContent ?? ""}`.trim());
    remove.textContent = "×";
    remove.disabled = disabledWithoutVisibility(select);
    tag.append(text, remove);
    list.append(tag);
  }
  const search = widget.querySelector("[data-select-api-search]");
  if (search instanceof HTMLInputElement) {
    const placeholder = widget.dataset.placeholder || "";
    search.placeholder = [...select.selectedOptions].some(option => option.value) ? "" : placeholder;
    search.disabled = disabledWithoutVisibility(select);
  }
  renderSelectionDetails(widget, [...select.selectedOptions]);
}

function paintSelectedValue(widget: HTMLElement, select: HTMLSelectElement): void {
  const value = widget.querySelector("[data-select-api-value]");
  if (!(value instanceof HTMLElement)) return;
  const selected = select.selectedOptions[0] ?? select.options[0];
  if (selected) {
    renderOptionText(value, selected, widget.dataset.selectedDisplay || "inline");
    showFullText(value, selected, truncates(widget, "choice"));
  } else {
    value.textContent = "";
    value.removeAttribute("title");
  }
  const surface = widget.querySelector("[data-select-api-toggle]");
  if (surface instanceof HTMLElement && surface.dataset.selectApiLabel) {
    const title = selected?.value ? (selected.dataset.title ?? selected.textContent ?? "") : "";
    const hint = widget.dataset.selectedDisplay === "stacked" ? selected?.dataset.hint : "";
    surface.setAttribute("aria-label", [surface.dataset.selectApiLabel, title, hint].filter(Boolean).join(" : "));
  }
  renderSelectionDetails(widget, selected ? [selected] : []);
}

export function syncSelectApi(widget: HTMLElement): void {
  const select = querySelect(widget);
  if (!select) return;
  const field = widget.closest("[data-repeatable-field-item], [data-field]");
  if (field) syncClearActions(field);
  if (isTagsWidget(widget)) {
    renderTags(widget, select);
    renderSelectApiOptions(widget);
    return;
  }
  paintSelectedValue(widget, select);
  renderSelectApiOptions(widget);
}

function placeholderOption(select: HTMLSelectElement): HTMLOptionElement | null {
  return [...select.options].find(option => option.value === "" && !option.disabled) ?? null;
}

function retainSelections(select: HTMLSelectElement, selected: ReadonlyMap<string, HTMLOptionElement>): void {
  for (const [value, previous] of selected) {
    if (!value || [...select.options].some(option => option.value === value)) continue;
    const option = previous.cloneNode(true);
    if (!(option instanceof HTMLOptionElement)) throw new TypeError("Invalid select API option");
    option.selected = true;
    select.append(option);
  }
}

function fillSelectApi(widget: HTMLElement, body: unknown): void {
  const select = querySelect(widget);
  if (!select?.isConnected) return;
  const previous = new Map<string, HTMLOptionElement>();
  for (const option of select.options) {
    if (option.value && option.selected) previous.set(option.value, option);
  }
  const selected = new Set(previous.size ? [...previous.keys()] : storedSelection(widget));
  for (const value of selected) {
    if (!previous.has(value)) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      previous.set(value, option);
    }
  }
  const placeholder = isTagsWidget(widget) ? null : placeholderOption(select);
  select.replaceChildren();
  if (placeholder) select.append(placeholder);
  for (const item of apiList(body, widget.dataset.listPath)) select.append(apiOption(widget, item, selected));
  retainSelections(select, previous);
  widget.dataset.selectApiState = "ready";
  if (!widget.dataset.searchParam) filterSelectApi(widget);
  ensureSelectApiPanel(widget);
  syncSelectApi(widget);
}

function failSelectApi(widget: HTMLElement): void {
  const select = querySelect(widget);
  if (!select?.isConnected) return;
  widget.dataset.selectApiState = "error";
  ensureSelectApiPanel(widget);
  if (isTagsWidget(widget)) {
    for (const option of [...select.options]) {
      if (!option.value) option.remove();
    }
    const option = document.createElement("option");
    option.value = "";
    option.disabled = true;
    option.textContent = "Liste indisponible";
    select.append(option);
    syncSelectApi(widget);
    return;
  }
  const option = document.createElement("option");
  option.value = "";
  option.disabled = true;
  option.textContent = "Liste indisponible";
  select.replaceChildren(option);
  syncSelectApi(widget);
}

const selectApiTokens = new WeakMap<HTMLElement, number>();
const selectApiControllers = new WeakMap<HTMLElement, AbortController>();

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

function selectApiUrl(widget: HTMLElement, query: string): string {
  const param = widget.dataset.searchParam;
  const url = widget.dataset.url ?? "";
  if (!param || !query) return url;
  if (!isHttpRequestUrl(url)) throw new TypeError("select api url");
  const target = new URL(url, window.location.href);
  target.searchParams.set(param, query);
  return target.href;
}

function loadSelectApi(widget: HTMLElement, query = ""): void {
  const url = widget.dataset.url;
  if (!url || !isHttpRequestUrl(url)) return failSelectApi(widget);
  widget.dataset.selectApiState = "loading";
  const token = (selectApiTokens.get(widget) ?? 0) + 1;
  selectApiTokens.set(widget, token);
  selectApiControllers.get(widget)?.abort();
  const controller = new AbortController();
  selectApiControllers.set(widget, controller);
  let requestUrl = url;
  try {
    requestUrl = selectApiUrl(widget, query);
  } catch {
    return failSelectApi(widget);
  }
  fetch(requestUrl, { signal: controller.signal })
    .then(response => {
      if (!response.ok) throw new Error("select api");
      return response.json();
    })
    .then(body => {
      if (selectApiTokens.get(widget) !== token) return;
      fillSelectApi(widget, body);
    })
    .catch((error: unknown) => {
      if (isAbortError(error) || selectApiTokens.get(widget) !== token) return;
      failSelectApi(widget);
    });
}

function selectApiPanelTrigger(widget: HTMLElement): HTMLElement | undefined {
  const toggle = widget.querySelector("[data-select-api-toggle], [data-select-api-search]");
  return toggle instanceof HTMLElement ? toggle : undefined;
}

function ensureSelectApiPanel(widget: HTMLElement): void {
  const panel = selectApiOwned(widget, "[data-select-api-panel]");
  const trigger = selectApiPanelTrigger(widget);
  if (!(panel instanceof HTMLElement) || !trigger || panelPopover(panel)) return;
  mountPanel(panel, "Liste", widget, trigger);
}

export function mountSelectApis(root: ParentNode): void {
  for (const widget of root.querySelectorAll("[data-select-api]")) {
    if (!(widget instanceof HTMLElement)) continue;
    ensureSelectApiPanel(widget);
    if (widget.dataset.selectApiState === "ready") {
      syncSelectApi(widget);
      continue;
    }
    if (widget.dataset.selectApiState) continue;
    widget.dataset.selectApiState = "loading";
    loadSelectApi(widget);
  }
}

const selectApiTimers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

function runSelectApiQuery(widget: HTMLElement): void {
  const query = searchValue(widget);
  if (widget.dataset.searchParam) loadSelectApi(widget, query);
  else filterSelectApi(widget);
}

export function querySelectApi(widget: HTMLElement | null): void {
  if (!widget) return;
  clearTimeout(selectApiTimers.get(widget));
  selectApiTimers.set(widget, setTimeout(() => runSelectApiQuery(widget), 500));
}

function setSelectApiExpanded(widget: HTMLElement, expanded: boolean): void {
  for (const control of widget.querySelectorAll("[data-select-api-toggle], [data-select-api-search]")) {
    if (control instanceof HTMLElement && control.hasAttribute("aria-expanded")) {
      control.setAttribute("aria-expanded", String(expanded));
    }
  }
}

export function closeSelectApi(widget: HTMLElement): void {
  const panel = selectApiOwned(widget, "[data-select-api-panel]");
  if (!(panel instanceof HTMLElement)) return;
  closePanel(panel);
  setSelectApiExpanded(widget, false);
}

function focusSelectApiSearch(widget: HTMLElement): void {
  const search = selectApiOwned(widget, "[data-select-api-search]");
  if (search instanceof HTMLElement) search.focus();
}

export function openSelectApi(widget: HTMLElement): void {
  const panel = selectApiOwned(widget, "[data-select-api-panel]");
  const form = widget.closest("form");
  const select = querySelect(widget);
  if (!(panel instanceof HTMLElement) || !(form instanceof HTMLFormElement) || select?.disabled) return;
  ensureSelectApiPanel(widget);
  if (panelPopover(panel)?.isOpen()) {
    openPanel(panel);
    focusSelectApiSearch(widget);
    return;
  }
  for (const other of form.querySelectorAll("[data-select-api]")) {
    if (other !== widget && other instanceof HTMLElement) closeSelectApi(other);
  }
  openPanel(panel);
  setSelectApiExpanded(widget, true);
  focusSelectApiSearch(widget);
}

export function toggleSelectApi(widget: HTMLElement): void {
  const panel = selectApiOwned(widget, "[data-select-api-panel]");
  if (!(panel instanceof HTMLElement)) return;
  ensureSelectApiPanel(widget);
  if (panelPopover(panel)?.isOpen()) closeSelectApi(widget);
  else openSelectApi(widget);
}

export function chooseSelectApi(widget: HTMLElement, value: string | undefined): void {
  const select = querySelect(widget);
  if (!select || value === undefined || select.disabled) return;
    if (isTagsWidget(widget)) {
      const option = [...select.options].find(item => item.value === value);
      if (!option?.value) return;
      const limit = Number(widget.dataset.limit);
      const selected = [...select.selectedOptions].filter(item => item.value).length;
      if (!option.selected && Number.isFinite(limit) && limit > 0 && selected >= limit) return;
      option.selected = true;
      const search = widget.querySelector("[data-select-api-search]");
      if (search instanceof HTMLInputElement) search.value = "";
      renderTags(widget, select);
      renderSelectApiOptions(widget);
      select.dispatchEvent(new Event("change", { bubbles: true }));
      if (widget.dataset.searchParam) loadSelectApi(widget, "");
      else filterSelectApi(widget);
      return;
    }
  select.value = value;
  widget.dataset.selected = value;
  syncSelectApi(widget);
  closeSelectApi(widget);
  select.dispatchEvent(new Event("change", { bubbles: true }));
}

export function removeSelectApiTag(widget: HTMLElement, value: string | undefined): void {
  const select = querySelect(widget);
  if (!select || select.disabled || !value) return;
  const option = [...select.options].find(item => item.value === value);
  if (!option) return;
  option.selected = false;
  renderTags(widget, select);
  filterSelectApi(widget);
  select.dispatchEvent(new Event("change", { bubbles: true }));
}

export function addFreeSelectApiTag(widget: HTMLElement): boolean {
  if (widget.dataset.freeValue !== "true" || !isTagsWidget(widget)) return false;
  const search = widget.querySelector("[data-select-api-search]");
  if (!(search instanceof HTMLInputElement)) return false;
  const value = search.value.trim();
  if (!value) return false;
  const select = querySelect(widget);
  if (!select || select.disabled) return false;
  const limit = Number(widget.dataset.limit);
  const selected = [...select.selectedOptions].filter(item => item.value);
  const existing = [...select.options].find(item => item.value === value);
  if (!existing?.selected && Number.isFinite(limit) && limit > 0 && selected.length >= limit) return false;
  if (!existing) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    select.append(option);
  }
  chooseSelectApi(widget, value);
  return true;
}

export function removeLastTag(widget: HTMLElement): void {
  const select = querySelect(widget);
  if (!select || select.disabled) return;
  const last = [...select.selectedOptions].filter(option => option.value).at(-1);
  if (!last) return;
  removeSelectApiTag(widget, last.value);
}

export function releaseSelectApi(form: HTMLFormElement): void {
  for (const widget of form.querySelectorAll("[data-select-api]")) {
    if (!(widget instanceof HTMLElement)) continue;
    if (selectApiTimers.has(widget)) {
      clearTimeout(selectApiTimers.get(widget));
      selectApiTimers.delete(widget);
    }
    selectApiTokens.delete(widget);
    selectApiControllers.get(widget)?.abort();
    selectApiControllers.delete(widget);
    const panel = selectApiOwned(widget, "[data-select-api-panel]");
    if (panel instanceof HTMLElement) destroyPanel(panel);
  }
}
