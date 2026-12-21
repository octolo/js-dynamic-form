import type { DateRangeValue, FormWidget, TemplateContext, WidgetContext } from "../types.ts";
import { widgetSlots } from "../markup.ts";
import { escapeHtml } from "../text.ts";
import { bindReset } from "./reset.ts";

type IntervalKind = "date" | "time" | "datetime-local";

const INTERVAL_COPY: Record<IntervalKind, { order: string; missing: string }> = {
  date: {
    order: "La date de fin doit suivre la date de début.",
    missing: "Les deux dates sont requises."
  },
  time: {
    order: "L'heure de fin doit suivre l'heure de début.",
    missing: "Les deux heures sont requises."
  },
  "datetime-local": {
    order: "La fin doit suivre le début.",
    missing: "Les deux dates et heures sont requises."
  }
};

const START_MISSING = "La date de début est requise.";

export function dateRangeValue(value: unknown): DateRangeValue {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { start: null, end: null };
  const record = value as { start?: unknown; end?: unknown };
  return {
    start: typeof record.start === "string" && record.start ? record.start : null,
    end: typeof record.end === "string" && record.end ? record.end : null
  };
}

function intervalKind(field: TemplateContext["field"]): IntervalKind | undefined {
  if (field?.inputType === "date-range") return "date";
  if (field?.inputType === "time-range") return "time";
  if (field?.inputType === "datetime-range") return "datetime-local";
  return undefined;
}

function intervalBound(field: TemplateContext["field"], key: "min" | "max"): string {
  if (field?.inputType !== "date-range" && field?.inputType !== "time-range" && field?.inputType !== "datetime-range") return "";
  const value = field[key];
  return value == null ? "" : String(value);
}

export interface IntervalBox {
  kind: IntervalKind;
  value: DateRangeValue;
  min: string;
  max: string;
  disabled: boolean;
  readonly?: boolean;
  hiddenAttributes: string;
  period?: boolean;
}

export function renderIntervalBox(box: IntervalBox, slots: { left: string; right: string } = { left: "", right: "" }): string {
  const dateRange = box.kind === "date";
  const classes = `${dateRange ? "jdf-date-range jdf-interval" : "jdf-interval"} jdf-control-frame${box.period ? " jdf-period" : ""}`;
  const host = `${dateRange ? " data-date-range" : ""} data-interval="${box.kind}"${box.period ? " data-period data-optional-end" : ""}`;
  const hiddenClass = dateRange ? "jdf-date-range-value jdf-interval-value" : "jdf-interval-value";
  const hiddenAttr = box.period
    ? " data-period-value"
    : dateRange ? " data-date-range-value data-interval-value" : " data-interval-value";
  const min = escapeHtml(box.min);
  const max = escapeHtml(box.max);
  const disabled = box.disabled ? " disabled" : "";
  const readonly = box.readonly ? " readonly" : "";
  const value = escapeHtml(JSON.stringify(box.value));
  return `<span class="${classes}"${host} data-min="${min}" data-max="${max}">${slots.left}<input class="${hiddenClass}" type="text"${box.hiddenAttributes}${hiddenAttr} value="${value}" tabindex="-1"><input type="${box.kind}" data-widget-ui data-range-start aria-label="Début" value="${escapeHtml(box.value.start ?? "")}" min="${min}" max="${max}"${disabled}${readonly}><input type="${box.kind}" data-widget-ui data-range-end aria-label="Fin" value="${escapeHtml(box.value.end ?? "")}" min="${min}" max="${max}"${disabled}${readonly}>${slots.right}</span>`;
}

function renderInterval(context: TemplateContext): string {
  const field = context.field;
  const kind = intervalKind(field) ?? "date";
  return renderIntervalBox({
    kind,
    value: dateRangeValue(field?.value),
    min: intervalBound(field, "min"),
    max: intervalBound(field, "max"),
    disabled: Boolean(field?.disabled),
    hiddenAttributes: context.attributes ?? ""
  }, context.renderServiceSlots ? widgetSlots(context.renderServiceSlots) : undefined);
}


function intervalCopy(kind: string | undefined): { order: string; missing: string } {
  if (kind === "time" || kind === "datetime-local" || kind === "date") return INTERVAL_COPY[kind];
  return INTERVAL_COPY.date;
}

function intervalMessage(root: HTMLElement, required: boolean, value: { start: string | null; end: string | null }): string {
  const optionalEnd = root.hasAttribute("data-optional-end");
  const missing = required && (optionalEnd ? !value.start : (!value.start || !value.end));
  const endWithoutStart = optionalEnd && !value.start && Boolean(value.end);
  const order = Boolean(value.start && value.end && value.start > value.end);
  const copy = intervalCopy(root.dataset.interval);
  if (order) return copy.order;
  if (endWithoutStart || (optionalEnd && missing)) return START_MISSING;
  return missing ? copy.missing : "";
}

function commitInterval(root: HTMLElement, notify: boolean, announce: () => void): void {
  const hidden = root.querySelector("[data-interval-value], [data-period-value]");
  const start = root.querySelector("[data-range-start]");
  const end = root.querySelector("[data-range-end]");
  if (!(hidden instanceof HTMLInputElement) || !(start instanceof HTMLInputElement) || !(end instanceof HTMLInputElement)) return;
  const value = { start: start.value || null, end: end.value || null };
  const min = root.dataset.min || "";
  const max = root.dataset.max || "";
  start.min = min;
  start.max = value.end && (!max || value.end < max) ? value.end : max;
  end.min = value.start && (!min || value.start > min) ? value.start : min;
  end.max = max;
  hidden.value = JSON.stringify(value);
  hidden.setCustomValidity(intervalMessage(root, hidden.required, value));
  if (notify) announce();
}

export function attachInterval(root: HTMLElement, form: HTMLFormElement, announce: () => void): () => void {
  let syncing = false;
  const update = (notify: boolean) => {
    if (syncing) return;
    syncing = true;
    try {
      commitInterval(root, notify, announce);
    } finally {
      syncing = false;
    }
  };
  update(false);
  const onEdit = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element) || target.hasAttribute("data-interval-value") || target.hasAttribute("data-period-value")) return;
    update(true);
  };
  const releaseReset = bindReset(form, () => update(false));
  root.addEventListener("input", onEdit);
  root.addEventListener("change", onEdit);
  return () => {
    releaseReset();
    root.removeEventListener("input", onEdit);
    root.removeEventListener("change", onEdit);
  };
}

function mountInterval(context: WidgetContext): () => void {
  const root = context.host.querySelector("[data-interval]:not([data-period])");
  if (!(root instanceof HTMLElement)) return () => undefined;
  return attachInterval(root, context.form, () => context.notifyChange());
}

export const dateRangeWidget: FormWidget = { render: renderInterval, mount: mountInterval };

export function readDateRangeValue(element: Element): DateRangeValue | undefined {
  const input = element.querySelector(":scope [data-interval-value]");
  if (!(input instanceof HTMLInputElement)) return undefined;
  try {
    return dateRangeValue(JSON.parse(input.value));
  } catch {
    return { start: null, end: null };
  }
}

