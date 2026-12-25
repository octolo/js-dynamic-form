import type { FormWidget, TemplateContext, WidgetContext } from "../types.ts";
import { widgetSlots } from "../markup.ts";
import { closePanel, destroyPanel, mountPanel, openPanel, panelPopover } from "../panels.ts";
import { escapeHtml } from "../text.ts";

function fieldLocale(field: TemplateContext["field"]): string {
  if (field && "locale" in field && typeof field.locale === "string" && field.locale) return field.locale;
  return globalThis.document?.documentElement.lang || globalThis.navigator?.language || "fr-FR";
}

export function timezoneSupported(zone: string): boolean {
  if (!zone) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

function timezoneIds(): string[] {
  const supported = Intl.supportedValuesOf?.("timeZone");
  if (supported?.length) return supported;
  return ["UTC"];
}

function zoneLabel(zone: string, locale: string): string {
  try {
    const name = new Intl.DateTimeFormat(locale, { timeZone: zone, timeZoneName: "short" })
      .formatToParts(new Date())
      .find(part => part.type === "timeZoneName")?.value;
    return name ? `${zone} (${name})` : zone;
  } catch {
    return zone;
  }
}

function fold(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("fr");
}

function renderTimezone(context: TemplateContext): string {
  const slots = context.renderServiceSlots ? widgetSlots(context.renderServiceSlots) : { left: "", right: "" };
  const locale = escapeHtml(fieldLocale(context.field));
  const search = escapeHtml(context.labels?.search || "Rechercher");
  const listId = `jdf-timezone-${Math.random().toString(36).slice(2, 8)}`;
  return `<span class="jdf-timezone jdf-control-frame" data-timezone data-locale="${locale}">${slots.left}<input class="jdf-timezone-value" type="text" readonly autocomplete="off"${context.attributes ?? ""}><button type="button" class="jdf-timezone-toggle" data-timezone-toggle aria-haspopup="listbox" aria-expanded="false" aria-controls="${listId}"><span data-timezone-label></span><span aria-hidden="true">▾</span></button>${slots.right}<span class="jdf-timezone-menu" data-timezone-menu hidden><input type="search" class="jdf-timezone-search" data-widget-ui data-timezone-search autocomplete="off" aria-label="${search}" aria-autocomplete="list" aria-controls="${listId}" aria-expanded="false" placeholder="${search}"><span class="jdf-timezone-list" id="${listId}" role="listbox" data-timezone-list></span></span></span>`;
}

function mountTimezone(context: WidgetContext): () => void {
  const root = context.host.querySelector("[data-timezone]");
  const input = context.control;
  const toggle = context.host.querySelector("[data-timezone-toggle]");
  const label = context.host.querySelector("[data-timezone-label]");
  const menu = context.host.querySelector("[data-timezone-menu]");
  const search = context.host.querySelector("[data-timezone-search]");
  const list = context.host.querySelector("[data-timezone-list]");
  if (!(root instanceof HTMLElement) || !(input instanceof HTMLInputElement) || !(toggle instanceof HTMLButtonElement) || !(label instanceof HTMLElement) || !(menu instanceof HTMLElement) || !(search instanceof HTMLInputElement) || !(list instanceof HTMLElement)) {
    throw new TypeError("Timezone widget is missing its controls");
  }
  const locale = root.dataset.locale || "fr-FR";
  const zones = timezoneIds();
  let active = true;

  const paint = () => {
    const value = input.value;
    input.setCustomValidity(!value || timezoneSupported(value) ? "" : "Le fuseau horaire n’est pas valide.");
    toggle.disabled = input.disabled || Boolean(context.field.readonly);
    const text = value && timezoneSupported(value) ? zoneLabel(value, locale) : (input.placeholder || "Choisir un fuseau horaire");
    label.textContent = text;
    toggle.setAttribute("aria-label", text);
  };

  mountPanel(menu, "Fuseau horaire", root, toggle);

  const close = () => {
    closePanel(menu);
    toggle.setAttribute("aria-expanded", "false");
    search.setAttribute("aria-expanded", "false");
    search.removeAttribute("aria-activedescendant");
    list.replaceChildren();
  };

  const renderList = (query: string, activeIndex: number) => {
    const needle = fold(query);
    const matches = zones.filter(zone => !needle || fold(zone).includes(needle) || fold(zoneLabel(zone, locale)).includes(needle));
    const current = matches.length ? (activeIndex + matches.length) % matches.length : -1;
    list.replaceChildren();
    matches.forEach((zone, index) => {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "jdf-timezone-option";
      option.id = `${list.id}-${index}`;
      option.dataset.zone = zone;
      option.setAttribute("role", "option");
      if (zone === input.value) option.setAttribute("aria-selected", "true");
      if (index === current) option.dataset.active = "true";
      option.textContent = zoneLabel(zone, locale);
      list.append(option);
    });
    const highlighted = current >= 0 ? list.querySelector("[data-active='true']") : null;
    if (highlighted instanceof HTMLElement) {
      search.setAttribute("aria-activedescendant", highlighted.id);
      highlighted.scrollIntoView({ block: "nearest" });
    } else search.removeAttribute("aria-activedescendant");
  };

  const open = () => {
    if (toggle.disabled) return;
    openPanel(menu);
    toggle.setAttribute("aria-expanded", "true");
    search.setAttribute("aria-expanded", "true");
    search.value = "";
    const index = Math.max(0, zones.indexOf(input.value));
    renderList("", 0);
    const selected = [...list.querySelectorAll("[data-zone]")].findIndex(option => option instanceof HTMLElement && option.dataset.zone === input.value);
    if (selected >= 0) renderList("", selected);
    else if (index >= 0) renderList("", 0);
    search.focus();
  };

  const choose = (zone: string) => {
    if (!timezoneSupported(zone)) return;
    input.value = zone;
    paint();
    close();
    toggle.focus();
    context.notifyChange();
  };

  const onToggle = () => {
    if (panelPopover(menu)?.isOpen()) close();
    else open();
  };

  const onSearchKey = (event: KeyboardEvent) => {
    const options = [...list.querySelectorAll(".jdf-timezone-option")].filter((option): option is HTMLElement => option instanceof HTMLElement);
    const index = options.findIndex(option => option.hasAttribute("data-active"));
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!options.length) return;
      const next = (index < 0 ? 0 : index + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length;
      options.forEach((option, optionIndex) => {
        if (optionIndex === next) option.dataset.active = "true";
        else delete option.dataset.active;
      });
      options[next]?.scrollIntoView({ block: "nearest" });
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const chosen = list.querySelector("[data-active='true']");
      if (chosen instanceof HTMLElement && chosen.dataset.zone) choose(chosen.dataset.zone);
      return;
    }
    if (event.key !== "Escape") return;
    event.preventDefault();
    close();
    toggle.focus();
  };

  const onListMouseDown = (event: MouseEvent) => {
    const option = event.target instanceof Element ? event.target.closest(".jdf-timezone-option") : null;
    if (!(option instanceof HTMLElement) || !option.dataset.zone) return;
    event.preventDefault();
    choose(option.dataset.zone);
  };

  const onReset = () => {
    window.setTimeout(() => {
      if (!active) return;
      close();
      paint();
    }, 0);
  };

  paint();
  toggle.addEventListener("click", onToggle);
  search.addEventListener("input", () => renderList(search.value, 0));
  search.addEventListener("keydown", onSearchKey);
  list.addEventListener("mousedown", onListMouseDown);
  context.form.addEventListener("reset", onReset);
  return () => {
    active = false;
    toggle.removeEventListener("click", onToggle);
    context.form.removeEventListener("reset", onReset);
    close();
    destroyPanel(menu);
  };
}

export const timezoneWidget: FormWidget = { render: renderTimezone, mount: mountTimezone };
