import type { FormWidget, TemplateContext, WidgetContext } from "../types.ts";
import { disabledWithoutVisibility } from "../dom.ts";
import { widgetSlots } from "../markup.ts";
import { escapeHtml } from "../text.ts";
import {
  countryByIso,
  countryMatches,
  defaultPhoneCountry,
  flagEmoji,
  parsePhone,
  phoneCanonical,
  phoneCountries,
  phoneDisplay,
  phoneValidity,
  type PhoneCountry
} from "./countries.ts";

function handlePhoneSearchKey(
  event: KeyboardEvent,
  list: Element,
  highlight: (index: number) => void,
  choose: (iso: string) => void,
  dismiss: () => void
): void {
  const options = [...list.querySelectorAll(".jdf-phone-option")].filter((option): option is HTMLElement => option instanceof HTMLElement);
  const index = options.findIndex(option => option.hasAttribute("data-active"));
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    if (!options.length) return;
    highlight(index < 0 ? 0 : index + (event.key === "ArrowDown" ? 1 : -1));
    return;
  }
  if (event.key === "Enter") {
    event.preventDefault();
    const chosen = list.querySelector("[data-active='true']");
    if (chosen instanceof HTMLElement && chosen.dataset.iso) choose(chosen.dataset.iso);
    return;
  }
  if (event.key !== "Escape") return;
  event.preventDefault();
  dismiss();
}

function configuredCountry(field: TemplateContext["field"]): PhoneCountry {
  if (field && "country" in field && typeof field.country === "string") {
    return countryByIso(field.country) ?? defaultPhoneCountry();
  }
  return defaultPhoneCountry();
}

function renderPhone(context: TemplateContext): string {
  const country = configuredCountry(context.field);
  const listId = `jdf-phone-${Math.random().toString(36).slice(2, 8)}`;
  const countryLabel = escapeHtml(context.labels?.searchCountry || "Rechercher un pays");
  const countryPlaceholder = escapeHtml(context.labels?.countryPlaceholder || "Pays, FR ou +33");
  const autocomplete = context.attributes?.includes("autocomplete=") ? "" : ` autocomplete="tel-national"`;
  const slots = context.renderServiceSlots ? widgetSlots(context.renderServiceSlots) : { left: "", right: "" };
  return `<span class="jdf-phone jdf-control-frame" data-phone data-default-country="${country.iso}">${slots.left}<input class="jdf-phone-number" type="tel" inputmode="tel"${autocomplete} data-format="phone"${context.attributes ?? ""}><button type="button" class="jdf-phone-toggle" data-phone-toggle aria-haspopup="listbox" aria-expanded="false" aria-controls="${listId}"><span class="jdf-phone-flag" data-phone-flag aria-hidden="true"></span><span data-phone-iso></span><span data-phone-dial></span></button>${slots.right}<span class="jdf-phone-menu" data-phone-menu hidden><input type="search" class="jdf-phone-search" data-widget-ui data-phone-search autocomplete="off" aria-label="${countryLabel}" aria-autocomplete="list" aria-controls="${listId}" aria-expanded="false" placeholder="${countryPlaceholder}"><span class="jdf-phone-list" id="${listId}" role="listbox" data-phone-list></span></span></span>`;
}

function flagMark(iso: string): HTMLSpanElement {
  const mark = document.createElement("span");
  mark.className = "jdf-phone-flag";
  mark.setAttribute("aria-hidden", "true");
  mark.textContent = flagEmoji(iso);
  return mark;
}

function digitsBefore(raw: string, caret: number, selected: PhoneCountry): number {
  const parts = parsePhone(raw.slice(0, Math.max(0, caret)), selected);
  if (parts.pending) return parts.pending.length + 1;
  return parts.nsn.length;
}

function placeCaret(formatted: string, count: number, pending: boolean): number {
  if (pending) return Math.min(formatted.length, Math.max(0, count));
  if (count <= 0) return 0;
  let seen = 0;
  for (let index = 0; index < formatted.length; index += 1) {
    if (/\d/.test(formatted[index] ?? "")) seen += 1;
    if (seen >= count) return index + 1;
  }
  return formatted.length;
}

function mountPhone(context: WidgetContext): () => void {
  const root = context.host.querySelector("[data-phone]");
  const input = root?.querySelector(".jdf-phone-number");
  const button = root?.querySelector("[data-phone-toggle]");
  const menu = root?.querySelector("[data-phone-menu]");
  const search = root?.querySelector("[data-phone-search]");
  const list = root?.querySelector("[data-phone-list]");
  const flag = root?.querySelector("[data-phone-flag]");
  const iso = root?.querySelector("[data-phone-iso]");
  const dial = root?.querySelector("[data-phone-dial]");
  if (!(root instanceof HTMLElement) || !(input instanceof HTMLInputElement) || !(button instanceof HTMLButtonElement) || !(menu instanceof HTMLElement) || !(search instanceof HTMLInputElement) || !(list instanceof HTMLElement) || !(flag instanceof HTMLElement) || !(iso instanceof HTMLElement) || !(dial instanceof HTMLElement)) {
    return () => undefined;
  }

  let selected = countryByIso(root.dataset.defaultCountry) ?? defaultPhoneCountry();
  let active = true;
  let openTimer = 0;

  const paintToggle = () => {
    flag.textContent = flagEmoji(selected.iso);
    iso.textContent = selected.iso;
    dial.textContent = `+${selected.dial}`;
    button.setAttribute("aria-label", `${selected.name}, +${selected.dial}`);
    button.disabled = disabledWithoutVisibility(input) || input.readOnly;
    search.disabled = button.disabled;
  };

  const paint = (caret: number | null) => {
    const raw = input.value;
    const before = caret == null ? null : digitsBefore(raw, caret, selected);
    const parts = parsePhone(raw, selected);
    selected = parts.country;
    root.dataset.country = selected.iso;
    input.dataset.country = selected.iso;
    input.dataset.canonical = phoneCanonical(parts);
    input.setCustomValidity(phoneValidity(parts));
    paintToggle();
    const next = phoneDisplay(parts);
    if (next === raw) return;
    input.value = next;
    if (before == null) return;
    const position = placeCaret(next, before, parts.pending !== "");
    input.setSelectionRange(position, position);
  };

  const close = () => {
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
    search.setAttribute("aria-expanded", "false");
    search.removeAttribute("aria-activedescendant");
    list.replaceChildren();
  };

  const renderList = (query: string, activeIndex: number) => {
    const matches = phoneCountries.filter(country => countryMatches(country, query));
    const current = matches.length ? (activeIndex + matches.length) % matches.length : -1;
    list.replaceChildren();
    matches.forEach((country, index) => {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "jdf-phone-option";
      option.id = `${list.id}-${country.iso}`;
      option.dataset.iso = country.iso;
      option.setAttribute("role", "option");
      if (country.iso === selected.iso) option.setAttribute("aria-selected", "true");
      if (index === current) option.dataset.active = "true";
      const name = document.createElement("span");
      name.className = "jdf-phone-name";
      name.textContent = country.name;
      const code = document.createElement("span");
      code.className = "jdf-phone-iso";
      code.textContent = country.iso;
      const calling = document.createElement("span");
      calling.className = "jdf-phone-dial";
      calling.textContent = `+${country.dial}`;
      option.append(flagMark(country.iso), name, code, calling);
      list.append(option);
    });
    const highlighted = current >= 0 ? list.querySelector("[data-active='true']") : null;
    if (highlighted instanceof HTMLElement) {
      search.setAttribute("aria-activedescendant", highlighted.id);
      highlighted.scrollIntoView({ block: "nearest" });
    } else search.removeAttribute("aria-activedescendant");
  };

  const open = () => {
    if (button.disabled) return;
    menu.hidden = false;
    button.setAttribute("aria-expanded", "true");
    search.setAttribute("aria-expanded", "true");
    search.value = "";
    const index = phoneCountries.findIndex(country => country.iso === selected.iso);
    renderList("", index);
    search.focus();
  };

  const choose = (code: string) => {
    const next = countryByIso(code);
    if (!next) return;
    selected = next;
    close();
    paint(null);
    input.focus();
    context.notifyChange();
  };

  const onToggle = () => {
    if (menu.hidden) open();
    else close();
  };
  const onToggleKey = (event: KeyboardEvent) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    if (menu.hidden) open();
  };
  const highlight = (index: number) => {
    const options = [...list.querySelectorAll(".jdf-phone-option")].filter((option): option is HTMLElement => option instanceof HTMLElement);
    if (!options.length) return;
    const next = (index + options.length) % options.length;
    options.forEach((option, optionIndex) => {
      if (optionIndex === next) option.dataset.active = "true";
      else delete option.dataset.active;
    });
    const current = options[next];
    if (!(current instanceof HTMLElement)) return;
    search.setAttribute("aria-activedescendant", current.id);
    current.scrollIntoView({ block: "nearest" });
  };
  const onSearch = () => renderList(search.value, 0);
  const onSearchKey = (event: KeyboardEvent) => {
    handlePhoneSearchKey(event, list, highlight, choose, () => {
      close();
      button.focus();
    });
  };
  const onListMouseDown = (event: MouseEvent) => {
    const option = event.target instanceof Element ? event.target.closest(".jdf-phone-option") : null;
    if (!(option instanceof HTMLElement) || !option.dataset.iso) return;
    event.preventDefault();
    choose(option.dataset.iso);
  };
  const onPointerDown = (event: Event) => {
    if (!(event.target instanceof Node) || root.contains(event.target)) return;
    close();
  };
  const onNumber = () => paint(input.selectionStart);
  const onReset = () => {
    window.clearTimeout(openTimer);
    openTimer = window.setTimeout(() => {
      if (!active) return;
      selected = countryByIso(root.dataset.defaultCountry) ?? defaultPhoneCountry();
      close();
      paint(null);
    }, 0);
  };

  paint(null);
  button.addEventListener("click", onToggle);
  button.addEventListener("keydown", onToggleKey);
  search.addEventListener("input", onSearch);
  search.addEventListener("keydown", onSearchKey);
  list.addEventListener("mousedown", onListMouseDown);
  document.addEventListener("pointerdown", onPointerDown);
  input.addEventListener("input", onNumber);
  context.form.addEventListener("reset", onReset);
  return () => {
    active = false;
    window.clearTimeout(openTimer);
    button.removeEventListener("click", onToggle);
    button.removeEventListener("keydown", onToggleKey);
    search.removeEventListener("input", onSearch);
    search.removeEventListener("keydown", onSearchKey);
    list.removeEventListener("mousedown", onListMouseDown);
    document.removeEventListener("pointerdown", onPointerDown);
    input.removeEventListener("input", onNumber);
    context.form.removeEventListener("reset", onReset);
    close();
  };
}

export const phoneWidget: FormWidget = { render: renderPhone, mount: mountPhone };
