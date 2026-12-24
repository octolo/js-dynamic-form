import {
  addressDisplay,
  addressRequestUrl,
  addressResults,
  defaultAddressParts,
  normalizeAddress,
  resolveAddressApi
} from "./providers.ts";
import { closePanel, destroyPanel, mountPanel, openPanel } from "../panels.ts";
import type { AddressField, AddressPartConfig, AddressValue, WidgetContext } from "../types.ts";

interface AddressUi {
  field: AddressField;
  api: ReturnType<typeof resolveAddressApi>;
  parts: readonly AddressPartConfig[];
  input: HTMLInputElement;
  root: HTMLElement;
  search: HTMLInputElement;
  toggle: HTMLButtonElement;
  results: HTMLElement;
  options: HTMLElement;
  status: HTMLElement;
  details: HTMLElement;
  partInputs: HTMLInputElement[];
  sections: HTMLDetailsElement[];
  form: HTMLFormElement;
  notifyChange: () => void;
  cache: Map<string, unknown[]>;
  timer: ReturnType<typeof setTimeout> | undefined;
  controller: AbortController | undefined;
  requestToken: number;
  activeIndex: number;
  currentResults: unknown[];
  initial: string;
  initiallyExpanded: boolean;
}

function addressRecord(value: unknown): AddressValue {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return { ...(value as AddressValue) };
}

function jsonValue(value: AddressValue): string {
  return JSON.stringify(value);
}

function parseHidden(input: HTMLInputElement): AddressValue {
  if (!input.value) return {};
  try {
    return addressRecord(JSON.parse(input.value));
  } catch {
    return {};
  }
}

function defaultText(value: AddressValue, parts: readonly AddressPartConfig[]): string {
  const preferred = ["addressLine1", "addressLine2", "postalCode", "city", "state", "country"];
  const keys = preferred.filter(key => parts.some(part => part.key === key));
  const values = keys.map(key => value[key]).filter((entry): entry is string => typeof entry === "string" && entry.trim() !== "");
  return [...new Set(values)].join(", ");
}

function resolveAddressUi(context: WidgetContext, field: AddressField): AddressUi {
  const root = context.host.querySelector("[data-address]");
  const search = root?.querySelector("[data-address-search]");
  const toggle = root?.querySelector("[data-address-toggle]");
  const results = root?.querySelector("[data-address-results]");
  const options = root?.querySelector("[data-address-options]");
  const status = root?.querySelector("[data-address-status]");
  const details = root?.querySelector("[data-address-details]");
  if (
    !(context.control instanceof HTMLInputElement)
    || context.control.type !== "hidden"
    || !(root instanceof HTMLElement)
    || !(search instanceof HTMLInputElement)
    || !(toggle instanceof HTMLButtonElement)
    || !(results instanceof HTMLElement)
    || !(options instanceof HTMLElement)
    || !(status instanceof HTMLElement)
    || !(details instanceof HTMLElement)
  ) {
    throw new TypeError("Missing address widget");
  }
  return {
    field,
    api: resolveAddressApi(field),
    parts: field.parts ?? defaultAddressParts,
    input: context.control,
    root,
    search,
    toggle,
    results,
    options,
    status,
    details,
    partInputs: [...root.querySelectorAll("[data-address-part]")].filter((element): element is HTMLInputElement => element instanceof HTMLInputElement),
    sections: [...root.querySelectorAll("[data-address-section]")].filter((element): element is HTMLDetailsElement => element instanceof HTMLDetailsElement),
    form: context.form,
    notifyChange: () => context.notifyChange(),
    cache: new Map(),
    timer: undefined,
    controller: undefined,
    requestToken: 0,
    activeIndex: -1,
    currentResults: [],
    initial: context.control.defaultValue,
    initiallyExpanded: field.details === "expanded"
  };
}

function closeResults(ui: AddressUi): void {
  closePanel(ui.results);
  ui.search.setAttribute("aria-expanded", "false");
  ui.activeIndex = -1;
}

function setExpanded(ui: AddressUi, expanded: boolean): void {
  ui.details.hidden = !expanded;
  ui.toggle.setAttribute("aria-expanded", String(expanded));
}

function paintAddressValue(ui: AddressUi, value: AddressValue): void {
  for (const part of ui.partInputs) {
    const current = value[part.dataset.addressPart || ""];
    part.value = typeof current === "string" ? current : "";
  }
  ui.search.value = typeof value.text === "string" ? value.text : defaultText(value, ui.parts);
  ui.input.value = jsonValue(value);
}

function commitAddress(ui: AddressUi, value: AddressValue, notify: boolean): void {
  paintAddressValue(ui, value);
  if (notify) ui.notifyChange();
}

function paintAddressActive(ui: AddressUi): void {
  const buttons = [...ui.options.querySelectorAll("[data-address-option]")]
    .filter((element): element is HTMLButtonElement => element instanceof HTMLButtonElement);
  buttons.forEach((button, index) => {
    button.setAttribute("aria-selected", String(index === ui.activeIndex));
  });
  buttons[ui.activeIndex]?.scrollIntoView({ block: "nearest" });
}

function chooseAddress(ui: AddressUi, index: number): void {
  const source = ui.currentResults[index];
  if (source === undefined) return;
  commitAddress(ui, normalizeAddress(source, ui.api), true);
  if (ui.field.details === "after-select") setExpanded(ui, true);
  closeResults(ui);
}

function paintAddressResults(ui: AddressUi, items: unknown[]): void {
  ui.currentResults = items;
  ui.options.replaceChildren();
  for (const [index, item] of items.entries()) {
    const label = addressDisplay(item, ui.api) || normalizeAddress(item, ui.api).text || "Adresse";
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.addressOption = String(index);
    button.setAttribute("role", "option");
    button.setAttribute("aria-selected", "false");
    button.textContent = label;
    button.title = label;
    ui.options.append(button);
  }
  ui.status.textContent = items.length ? "" : "Aucun résultat";
  openPanel(ui.results);
  ui.search.setAttribute("aria-expanded", "true");
  ui.activeIndex = -1;
}

async function loadAddressQuery(ui: AddressUi, query: string): Promise<void> {
  const cached = ui.cache.get(query);
  if (cached) {
    paintAddressResults(ui, cached);
    return;
  }
  ui.controller?.abort();
  ui.controller = new AbortController();
  const token = ++ui.requestToken;
  ui.status.textContent = "Recherche…";
  ui.options.replaceChildren();
  openPanel(ui.results);
  ui.search.setAttribute("aria-expanded", "true");
  try {
    const response = await fetch(addressRequestUrl(ui.api, query), {
      headers: { Accept: "application/json" },
      signal: ui.controller.signal
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload: unknown = await response.json();
    if (token !== ui.requestToken) return;
    const items = addressResults(payload, ui.api);
    ui.cache.set(query, items);
    paintAddressResults(ui, items);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return;
    if (token !== ui.requestToken) return;
    ui.status.textContent = "Recherche indisponible";
    ui.options.replaceChildren();
  }
}

function syncAddressParts(ui: AddressUi, notify: boolean): void {
  const value = parseHidden(ui.input);
  for (const part of ui.partInputs) {
    const key = part.dataset.addressPart || "";
    if (part.value.trim()) value[key] = part.value;
    else delete value[key];
  }
  value.text = defaultText(value, ui.parts);
  ui.input.value = jsonValue(value);
  ui.search.value = value.text;
  if (notify) ui.notifyChange();
}

function bindAddressEvents(ui: AddressUi): () => void {
  const onSearch = () => {
    if (ui.timer !== undefined) clearTimeout(ui.timer);
    const query = ui.search.value.trim();
    if (query.length < ui.api.minLength) {
      ui.requestToken += 1;
      ui.controller?.abort();
      closeResults(ui);
      return;
    }
    ui.timer = setTimeout(() => void loadAddressQuery(ui, query), ui.api.debounce);
  };
  const onSearchKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      closeResults(ui);
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Enter") return;
    if (ui.results.hidden || !ui.currentResults.length) return;
    event.preventDefault();
    if (event.key === "Enter") {
      chooseAddress(ui, Math.max(ui.activeIndex, 0));
      return;
    }
    const delta = event.key === "ArrowDown" ? 1 : -1;
    ui.activeIndex = (ui.activeIndex + delta + ui.currentResults.length) % ui.currentResults.length;
    paintAddressActive(ui);
  };
  const onOptionClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest("[data-address-option]");
    if (!(button instanceof HTMLButtonElement)) return;
    chooseAddress(ui, Number(button.dataset.addressOption));
  };
  const onToggle = () => setExpanded(ui, ui.details.hasAttribute("hidden"));
  const onPartInput = () => syncAddressParts(ui, false);
  const onPartChange = () => syncAddressParts(ui, true);
  const onDocumentClick = (event: MouseEvent) => {
    if (event.target instanceof Node && !ui.root.contains(event.target) && !ui.results.contains(event.target)) closeResults(ui);
  };
  const onReset = () => {
    ui.controller?.abort();
    if (ui.timer !== undefined) clearTimeout(ui.timer);
    setTimeout(() => {
      ui.input.value = ui.initial;
      paintAddressValue(ui, parseHidden(ui.input));
      setExpanded(ui, ui.initiallyExpanded);
      ui.sections.forEach(section => {
        section.open = false;
      });
      closeResults(ui);
    }, 0);
  };

  mountPanel(ui.results, "Adresses", ui.root, ui.search);
  paintAddressValue(ui, parseHidden(ui.input));
  setExpanded(ui, ui.initiallyExpanded);
  ui.search.addEventListener("input", onSearch);
  ui.search.addEventListener("keydown", onSearchKeyDown);
  ui.options.addEventListener("click", onOptionClick);
  ui.toggle.addEventListener("click", onToggle);
  for (const part of ui.partInputs) {
    part.addEventListener("input", onPartInput);
    part.addEventListener("change", onPartChange);
  }
  document.addEventListener("click", onDocumentClick);
  ui.form.addEventListener("reset", onReset);

  return () => {
    ui.controller?.abort();
    if (ui.timer !== undefined) clearTimeout(ui.timer);
    ui.search.removeEventListener("input", onSearch);
    ui.search.removeEventListener("keydown", onSearchKeyDown);
    ui.options.removeEventListener("click", onOptionClick);
    ui.toggle.removeEventListener("click", onToggle);
    for (const part of ui.partInputs) {
      part.removeEventListener("input", onPartInput);
      part.removeEventListener("change", onPartChange);
    }
    document.removeEventListener("click", onDocumentClick);
    ui.form.removeEventListener("reset", onReset);
    destroyPanel(ui.results);
  };
}

export function bindAddressSession(context: WidgetContext, field: AddressField): () => void {
  return bindAddressEvents(resolveAddressUi(context, field));
}
