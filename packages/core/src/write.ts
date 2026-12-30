import type { FormControl } from "./dom.ts";
import type { FormValue, FormValues } from "./types.ts";
import { childElements, controlsOf } from "./dom.ts";
import { readOwn } from "./path.ts";
import { findNamedField, nameFields, readFieldElement, syncClearActions } from "./read.ts";
import {
  normalizeExclusiveServices,
  setItemCount,
  updateRepeatableField,
  updateRepeater
} from "./repeatable.ts";
import { mountSelectApis, syncSelectApi } from "./select-api.ts";
import { syncTriggerFields } from "./trigger-field.ts";
import { refreshErrors } from "./validation.ts";
import { applyVisibility } from "./visibility.ts";
import { mountPeriods } from "./widgets/period.ts";
import { mountWidgets } from "./widget-hosts.ts";

function owns(values: FormValues, key: string): boolean {
  return Object.hasOwn(values, key);
}

function notify(control: FormControl): void {
  control.dispatchEvent(new Event("input", { bubbles: true }));
}

function primaryControls(element: ParentNode): FormControl[] {
  return controlsOf(element).filter(control =>
    !control.hasAttribute("data-select-api-search")
    && !control.hasAttribute("data-widget-ui")
    && !control.hasAttribute("data-field-service")
    && !control.hasAttribute("data-period-value")
  );
}

function writeAddress(element: HTMLElement, value: FormValues): void {
  const hidden = element.querySelector("[data-address-value]");
  if (!(hidden instanceof HTMLInputElement)) return;
  const next: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === "string") next[key] = entry;
  }
  hidden.value = JSON.stringify(next);
  const search = element.querySelector("[data-address-search]");
  if (search instanceof HTMLInputElement) search.value = next.text ?? "";
  for (const part of element.querySelectorAll("[data-address-part]")) {
    if (!(part instanceof HTMLInputElement)) continue;
    part.value = next[part.dataset.addressPart || ""] ?? "";
  }
}

function writeInterval(element: HTMLElement, value: FormValues): boolean {
  const hidden = element.querySelector("[data-interval-value]");
  if (!(hidden instanceof HTMLInputElement)) return false;
  const start = element.querySelector("[data-range-start]");
  const end = element.querySelector("[data-range-end]");
  const startValue = typeof value.start === "string" ? value.start : "";
  const endValue = typeof value.end === "string" ? value.end : "";
  if (start instanceof HTMLInputElement) start.value = startValue;
  if (end instanceof HTMLInputElement) end.value = endValue;
  hidden.value = JSON.stringify({ start: startValue, end: endValue });
  if (start instanceof HTMLInputElement) notify(start);
  return true;
}

function paintOtp(element: HTMLElement, value: string): void {
  const otp = element.querySelector("[data-otp]");
  if (!(otp instanceof HTMLElement)) return;
  for (const [index, box] of [...otp.querySelectorAll("[data-otp-box]")].entries()) {
    if (box instanceof HTMLInputElement) box.value = value[index] ?? "";
  }
}

function writePeriod(element: HTMLElement, value: FormValues): void {
  const root = element.querySelector("[data-period]");
  if (!(root instanceof HTMLElement)) return;
  const start = root.querySelector("[data-range-start]");
  const end = root.querySelector("[data-range-end]");
  if (start instanceof HTMLInputElement) start.value = typeof value.start === "string" ? value.start : "";
  if (end instanceof HTMLInputElement) end.value = typeof value.end === "string" ? value.end : "";
  if (start instanceof HTMLInputElement) notify(start);
}

function writeCheckbox(element: HTMLElement, input: HTMLInputElement, value: FormValue): void {
  if (value === null && element.dataset.widget === "checkbox-tristate") {
    input.checked = false;
    input.indeterminate = true;
    return;
  }
  input.indeterminate = false;
  input.checked = value === true;
}

function writeSelect(element: HTMLElement, input: HTMLSelectElement, value: FormValue): void {
  if (input.multiple) {
    const selected = new Set(Array.isArray(value) ? value.map(item => String(item)) : []);
    for (const option of input.options) option.selected = selected.has(option.value);
    if (element.querySelector("[data-dual-list]")) notify(input);
  } else {
    input.value = value == null ? "" : String(value);
  }
  const widget = element.querySelector("[data-select-api]");
  if (widget instanceof HTMLElement) syncSelectApi(widget);
}

function writeRadio(inputs: FormControl[], value: FormValue): void {
  const expected = value == null ? "" : String(value);
  for (const control of inputs) {
    if (control instanceof HTMLInputElement) control.checked = control.value === expected;
  }
}

function writeTextControl(element: HTMLElement, input: FormControl, value: FormValue): void {
  if (!(input instanceof HTMLInputElement) && !(input instanceof HTMLTextAreaElement)) return;
  input.value = value == null ? "" : String(value);
  paintOtp(element, input.value);
  if (input.hasAttribute("data-format") || input.hasAttribute("data-picker-value")) notify(input);
}

function writePrimary(element: HTMLElement, value: FormValue): void {
  const inputs = primaryControls(element);
  const input = inputs[0];
  if (!input) return;
  if (input instanceof HTMLInputElement && input.type === "file") {
    if (value == null) input.value = "";
    return;
  }
  if (input instanceof HTMLInputElement && input.type === "radio") {
    writeRadio(inputs, value);
    return;
  }
  if (input instanceof HTMLInputElement && input.type === "checkbox") {
    writeCheckbox(element, input, value);
    return;
  }
  if (input instanceof HTMLSelectElement) {
    writeSelect(element, input, value);
    return;
  }
  writeTextControl(element, input, value);
}

function isRecord(value: FormValue): value is FormValues {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value) && !(value instanceof File);
}

function writeServices(element: HTMLElement, value: FormValue): FormValue {
  const services = controlsOf(element).filter((control): control is HTMLInputElement =>
    control instanceof HTMLInputElement && control.hasAttribute("data-field-service")
  );
  const period = element.querySelector(":scope [data-period]");
  if (!(services.length || period) || !isRecord(value)) return value;
  const key = element.dataset.valueKey || "value";
  for (const service of services) service.checked = readOwn(value, service.dataset.fieldService || "") === true;
  if (period) writePeriod(element, value);
  return readOwn(value, key) as FormValue;
}

export function writeFieldElement(element: HTMLElement, value: FormValue): void {
  const primary = writeServices(element, value);
  if (element.dataset.widget === "address" && (primary === null || isRecord(primary))) {
    writeAddress(element, primary ?? {});
    return;
  }
  if ((primary === null || isRecord(primary)) && writeInterval(element, primary ?? {})) return;
  writePrimary(element, primary);
}

export function clearFieldElement(element: HTMLElement): void {
  writeFieldElement(element, null);
  const widget = element.querySelector("[data-select-api]");
  if (widget instanceof HTMLElement) widget.dataset.selected = "";
  const search = element.querySelector("[data-address-search]");
  if (search instanceof HTMLInputElement) search.dispatchEvent(new Event("input", { bubbles: true }));
  const control = primaryControls(element)[0];
  if (!control) throw new TypeError("Missing field control");
  control.dispatchEvent(new Event("input", { bubbles: true }));
  control.dispatchEvent(new Event("change", { bubbles: true }));
}

function ownedRows(values: FormValues, name: string): FormValue[] | undefined {
  if (!owns(values, name)) return undefined;
  const value = readOwn(values, name);
  return Array.isArray(value) ? value : [];
}

function writeRepeatableField(form: HTMLFormElement, element: HTMLElement, values: FormValues): void {
  const rows = ownedRows(values, element.dataset.repeatableField ?? "");
  if (!rows) return;
  const items = setItemCount(form, element, ":scope > [data-repeatable-field-items]", rows.length);
  for (const [index, item] of items.entries()) writeFieldElement(item, rows[index] as FormValue);
}

function writeRepeaterRows(form: HTMLFormElement, element: HTMLElement, values: FormValues): void {
  const rows = ownedRows(values, element.dataset.repeater ?? "");
  if (!rows) return;
  const items = setItemCount(form, element, ":scope > [data-repeater-items]", rows.length);
  items.forEach((item, index) => {
    const row = rows[index];
    if (row && typeof row === "object" && !Array.isArray(row) && !(row instanceof File)) writeContainer(form, item, row);
  });
}

function layoutContainer(element: HTMLElement): boolean {
  return element.tagName === "FIELDSET" || element.hasAttribute("data-row") || element.hasAttribute("data-row-fields")
    || element.hasAttribute("data-block") || element.hasAttribute("data-columns");
}

function writeContainer(form: HTMLFormElement, container: ParentNode, values: FormValues): void {
  for (const element of childElements(container)) {
    if (element.hasAttribute("data-repeatable-field")) {
      writeRepeatableField(form, element, values);
      continue;
    }
    if (element.dataset.field) {
      if (owns(values, element.dataset.field)) writeFieldElement(element, readOwn(values, element.dataset.field) as FormValue);
      continue;
    }
    if (element.dataset.repeater) {
      writeRepeaterRows(form, element, values);
      continue;
    }
    if (layoutContainer(element)) writeContainer(form, element, values);
  }
}

function copyJob(host: HTMLElement, target: Element): { from: HTMLElement; to: HTMLElement } | undefined {
  const fromName = host.dataset.copyFrom;
  const toName = host.dataset.copyTo;
  if (!fromName || !toName) return undefined;
  const box = host.querySelector("input[type='checkbox']");
  if (!(box instanceof HTMLInputElement) || !box.checked) return undefined;
  const from = findNamedField(host, fromName);
  const to = findNamedField(host, toName);
  if (!from || !to) return undefined;
  if (to.contains(target) || !(from.contains(target) || host.contains(target))) return undefined;
  return { from, to };
}

export function syncCopies(form: HTMLFormElement, target: Element): void {
  if (form.hasAttribute("data-jdf-writing")) return;
  const jobs: Array<{ from: HTMLElement; to: HTMLElement }> = [];
  for (const host of form.querySelectorAll("[data-copy-from]")) {
    if (!(host instanceof HTMLElement)) continue;
    const job = copyJob(host, target);
    if (job) jobs.push(job);
  }
  if (!jobs.length) return;
  form.setAttribute("data-jdf-writing", "");
  try {
    for (const job of jobs) writeFieldElement(job.to, readFieldElement(job.from));
  } finally {
    form.removeAttribute("data-jdf-writing");
  }
}

export function applyCheckedCopies(form: HTMLFormElement): void {
  for (const host of form.querySelectorAll("[data-copy-from]")) {
    if (!(host instanceof HTMLElement)) continue;
    const box = host.querySelector("input[type='checkbox']");
    if (box instanceof HTMLInputElement && box.checked) syncCopies(form, box);
  }
}

function finishWrite(form: HTMLFormElement): void {
  nameFields(form);
  for (const repeatable of form.querySelectorAll("[data-repeatable-field]")) {
    if (!(repeatable instanceof HTMLElement)) continue;
    updateRepeatableField(repeatable);
    normalizeExclusiveServices(repeatable);
  }
  for (const repeater of form.querySelectorAll("[data-repeater]")) {
    if (repeater instanceof HTMLElement) updateRepeater(repeater);
  }
  mountSelectApis(form);
  mountWidgets(form);
  mountPeriods(form);
  syncTriggerFields(form);
  applyVisibility(form);
  applyCheckedCopies(form);
  syncClearActions(form);
  refreshErrors(form);
}

export function writeForm(form: HTMLFormElement, values: FormValues): void {
  form.setAttribute("data-jdf-writing", "");
  try {
    writeContainer(form, form, values);
  } finally {
    form.removeAttribute("data-jdf-writing");
  }
  finishWrite(form);
}
