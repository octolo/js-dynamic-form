import type { DateRangeValue, FieldPeriod, FieldView } from "../types.ts";
import { attachInterval, dateRangeValue, renderIntervalBox } from "./interval.ts";

export function activePeriod(field: { period?: unknown } | null | undefined): FieldPeriod | undefined {
  if (!field) return undefined;
  const period = field.period;
  if (period == null || period === false) return undefined;
  if (period === true) return {};
  if (typeof period === "object" && !Array.isArray(period)) return period as FieldPeriod;
  return undefined;
}

function periodStartRequired(field: FieldView, period: FieldPeriod): boolean {
  if (period.required === true) return true;
  if (period.required === false) return false;
  return Boolean(field.required);
}

export function renderFieldPeriod(field: FieldView): string {
  const period = activePeriod(field);
  if (!period) return "";
  const required = periodStartRequired(field, period) ? " required" : "";
  const disabled = field.disabled ? " disabled" : "";
  return renderIntervalBox({
    kind: "date",
    value: dateRangeValue(period),
    min: period.min ?? "",
    max: period.max ?? "",
    disabled: Boolean(field.disabled),
    readonly: Boolean(field.readonly),
    hiddenAttributes: `${required}${disabled}`,
    period: true
  });
}

const periodCleanups = new WeakMap<HTMLElement, () => void>();

function periodHosts(root: ParentNode): HTMLElement[] {
  const hosts: HTMLElement[] = [];
  if (root instanceof HTMLElement && root.matches("[data-period]")) hosts.push(root);
  for (const host of root.querySelectorAll("[data-period]")) {
    if (host instanceof HTMLElement) hosts.push(host);
  }
  return hosts;
}

export function mountPeriods(form: HTMLFormElement, root: ParentNode = form): void {
  for (const host of periodHosts(root)) {
    if (periodCleanups.has(host)) continue;
    periodCleanups.set(host, attachInterval(host, form, () => {
      host.querySelector("[data-period-value]")?.dispatchEvent(new Event("input", { bubbles: true }));
    }));
  }
}

export function releasePeriods(root: ParentNode): void {
  for (const host of periodHosts(root)) {
    periodCleanups.get(host)?.();
    periodCleanups.delete(host);
  }
}

export function readPeriodValue(element: Element): DateRangeValue | undefined {
  const input = element.querySelector(":scope [data-period-value]");
  if (!(input instanceof HTMLInputElement)) return undefined;
  try {
    return dateRangeValue(JSON.parse(input.value));
  } catch {
    return { start: null, end: null };
  }
}
