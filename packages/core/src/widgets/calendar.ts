import type { FormWidget, TemplateContext, WidgetContext } from "../types.ts";
import { widgetSlots } from "../markup.ts";
import { closePanel, destroyPanel, mountPanel, openPanel, panelPopover } from "../panels.ts";
import { escapeHtml } from "../text.ts";

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

function fieldLocale(field: TemplateContext["field"]): string {
  if (field && "locale" in field && typeof field.locale === "string" && field.locale) return field.locale;
  return globalThis.document?.documentElement.lang || globalThis.navigator?.language || "fr-FR";
}

function weekStartsOn(field: TemplateContext["field"]): number {
  if (field && "weekStartsOn" in field && Number.isInteger(field.weekStartsOn)) {
    return ((field.weekStartsOn as number) % 7 + 7) % 7;
  }
  return 1;
}

export function isIsoDay(value: string): boolean {
  if (!ISO_DAY.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function addDays(day: string, amount: number): string {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

function weekday(day: string): number {
  return new Date(`${day}T12:00:00Z`).getUTCDay();
}

function monthStart(day: string): string {
  return `${day.slice(0, 8)}01`;
}

function shiftMonth(day: string, delta: number): string {
  const date = new Date(`${monthStart(day)}T12:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + delta);
  return date.toISOString().slice(0, 10);
}

function todayLocal(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function formatDay(day: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "long",
    timeZone: "UTC"
  }).format(new Date(`${day}T12:00:00Z`));
}

function calendarValidity(value: string, min: string, max: string): string {
  if (!value) return "";
  if (!isIsoDay(value)) return "La date n’est pas valide.";
  if (min && isIsoDay(min) && value < min) return `La valeur minimale est ${min}.`;
  if (max && isIsoDay(max) && value > max) return `La valeur maximale est ${max}.`;
  return "";
}

function renderCalendar(context: TemplateContext): string {
  const field = context.field;
  const slots = context.renderServiceSlots ? widgetSlots(context.renderServiceSlots) : { left: "", right: "" };
  const locale = escapeHtml(fieldLocale(field));
  const start = weekStartsOn(field);
  const min = field && "min" in field && field.min != null ? escapeHtml(String(field.min)) : "";
  const max = field && "max" in field && field.max != null ? escapeHtml(String(field.max)) : "";
  return `<span class="jdf-calendar jdf-control-frame" data-calendar data-locale="${locale}" data-week-starts-on="${start}" data-min="${min}" data-max="${max}">${slots.left}<input class="jdf-calendar-value" type="text" readonly inputmode="none" autocomplete="off"${context.attributes ?? ""}><button type="button" class="jdf-calendar-toggle" data-calendar-toggle aria-haspopup="dialog" aria-expanded="false"><span data-calendar-label></span></button>${slots.right}<div class="jdf-calendar-panel" data-calendar-panel hidden></div></span>`;
}

function mountCalendar(context: WidgetContext): () => void {
  const root = context.host.querySelector("[data-calendar]");
  const input = context.control;
  const toggle = context.host.querySelector("[data-calendar-toggle]");
  const label = context.host.querySelector("[data-calendar-label]");
  const panel = context.host.querySelector("[data-calendar-panel]");
  if (!(root instanceof HTMLElement) || !(input instanceof HTMLInputElement) || !(toggle instanceof HTMLButtonElement) || !(label instanceof HTMLElement) || !(panel instanceof HTMLElement)) {
    throw new TypeError("Calendar widget is missing its controls");
  }
  const locale = root.dataset.locale || "fr-FR";
  const weekStart = Number(root.dataset.weekStartsOn || "1");
  let cursor = isIsoDay(input.value) ? monthStart(input.value) : monthStart(todayLocal());
  let active = true;

  const paint = () => {
    const value = input.value;
    label.textContent = isIsoDay(value) ? formatDay(value, locale) : (input.placeholder || "Choisir une date");
    toggle.setAttribute("aria-label", isIsoDay(value) ? formatDay(value, locale) : "Choisir une date");
    input.setCustomValidity(calendarValidity(value, root.dataset.min ?? "", root.dataset.max ?? ""));
    toggle.disabled = input.disabled || Boolean(context.field.readonly);
  };

  const inRange = (day: string) => {
    const min = root.dataset.min ?? "";
    const max = root.dataset.max ?? "";
    return (!min || day >= min) && (!max || day <= max);
  };

  const renderPanel = () => {
    const start = addDays(cursor, -((weekday(cursor) - weekStart + 7) % 7));
    const month = cursor.slice(0, 7);
    const title = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${cursor}T12:00:00Z`));
    const weekdays = Array.from({ length: 7 }, (_, index) => {
      const day = addDays(start, index);
      return `<span>${escapeHtml(new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`)))}</span>`;
    }).join("");
    const days = Array.from({ length: 42 }, (_, index) => {
      const day = addDays(start, index);
      const outside = day.slice(0, 7) !== month;
      const selected = day === input.value;
      const disabled = !inRange(day);
      return `<button type="button" data-calendar-day="${day}" data-outside="${outside}" data-selected="${selected}"${disabled ? " disabled" : ""}>${Number(day.slice(8))}</button>`;
    }).join("");
    panel.innerHTML = `<div class="jdf-calendar-nav"><button type="button" data-calendar-prev aria-label="Mois précédent">‹</button><strong>${escapeHtml(title)}</strong><button type="button" data-calendar-next aria-label="Mois suivant">›</button></div><div class="jdf-calendar-weekdays">${weekdays}</div><div class="jdf-calendar-days">${days}</div><button type="button" class="jdf-calendar-today" data-calendar-today>Aujourd’hui</button>`;
  };

  mountPanel(panel, "Calendrier", root, toggle);

  const close = () => {
    closePanel(panel);
    toggle.setAttribute("aria-expanded", "false");
  };

  const open = () => {
    cursor = isIsoDay(input.value) ? monthStart(input.value) : monthStart(todayLocal());
    renderPanel();
    openPanel(panel);
    toggle.setAttribute("aria-expanded", "true");
  };

  const choose = (day: string) => {
    if (!isIsoDay(day) || !inRange(day)) return;
    input.value = day;
    paint();
    close();
    toggle.focus();
    context.notifyChange();
  };

  const onToggle = () => {
    if (panelPopover(panel)?.isOpen()) close();
    else open();
  };

  const onPanelClick = (event: MouseEvent) => {
    const target = event.target instanceof Element ? event.target.closest("button") : null;
    if (!(target instanceof HTMLButtonElement) || target.disabled) return;
    if (target.hasAttribute("data-calendar-prev")) {
      cursor = shiftMonth(cursor, -1);
      renderPanel();
      return;
    }
    if (target.hasAttribute("data-calendar-next")) {
      cursor = shiftMonth(cursor, 1);
      renderPanel();
      return;
    }
    if (target.hasAttribute("data-calendar-today")) {
      choose(todayLocal());
      return;
    }
    if (target.dataset.calendarDay) choose(target.dataset.calendarDay);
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
  panel.addEventListener("click", onPanelClick);
  context.form.addEventListener("reset", onReset);
  return () => {
    active = false;
    toggle.removeEventListener("click", onToggle);
    panel.removeEventListener("click", onPanelClick);
    context.form.removeEventListener("reset", onReset);
    close();
    destroyPanel(panel);
  };
}

export const calendarWidget: FormWidget = { render: renderCalendar, mount: mountCalendar };
