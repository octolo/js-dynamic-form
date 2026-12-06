import type { FormControl } from "./dom.ts";
import type { FormValue, FormValues } from "./types.ts";
import { childElements, controlsOf } from "./dom.ts";
import { readOwn } from "./text.ts";
import { findNamedField, nameFields, readFieldElement, syncClearActions } from "./values.ts";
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
import { mountPeriods } from "./extra-fields.ts";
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

function writePrimary(element: HTMLElement, value: FormValue): void {
  const inputs = primaryControls(element);
  const input = inputs[0];
  if (!input) return;
  if (input instanceof HTMLInputElement && input.type === "file") {
    if (value == null) input.value = "";
    return;
  }
  if (input instanceof HTMLInputElement && input.type === "radio") {
    const expected = value == null ? "" : String(value);
    for (const control of inputs) {
      if (control instanceof HTMLInputElement) control.checked = control.value === expected;
    }
    return;
  }
  if (input instanceof HTMLInputElement && input.type === "checkbox") {
    if (value === null && element.dataset.widget === "checkbox-tristate") {
      input.checked = false;
      input.indeterminate = true;
    } else {
      input.indeterminate = false;
      input.checked = value === true;
    }
    return;
  }
  if (input instanceof HTMLSelectElement && input.multiple) {
    const selected = new Set(Array.isArray(value) ? value.map(item => String(item)) : []);
    for (const option of input.options) option.selected = selected.has(option.value);
    const widget = element.querySelector("[data-select-api]");
    if (widget instanceof HTMLElement) syncSelectApi(widget);
    if (element.querySelector("[data-dual-list]")) notify(input);
    return;
  }
  if (input instanceof HTMLSelectElement) {
    input.value = value == null ? "" : String(value);
    const widget = element.querySelector("[data-select-api]");
    if (widget instanceof HTMLElement) syncSelectApi(widget);
    return;
  }
  if (input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) {
    input.value = value == null ? "" : String(value);
    paintOtp(element, input.value);
    if (input.hasAttribute("data-format")) notify(input);
  }
}

function isRecord(value: FormValue): value is FormValues {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value) && !(value instanceof File);
}

export function writeFieldElement(element: HTMLElement, value: FormValue): void {
  const services = controlsOf(element).filter((control): control is HTMLInputElement =>
    control instanceof HTMLInputElement && control.hasAttribute("data-field-service")
  );
  const period = element.querySelector(":scope [data-period]");
  let primary = value;
  if ((services.length || period) && isRecord(value)) {
    const key = element.dataset.valueKey || "value";
    primary = readOwn(value, key) as FormValue;
    for (const service of services) service.checked = readOwn(value, service.dataset.fieldService || "") === true;
    if (period) writePeriod(element, value);
  }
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

function writeContainer(form: HTMLFormElement, container: ParentNode, values: FormValues): void {
  for (const element of childElements(container)) {
    if (element.hasAttribute("data-repeatable-field")) {
      const name = element.dataset.repeatableField ?? "";
      if (!owns(values, name)) continue;
      const value = readOwn(values, name);
      const rows = Array.isArray(value) ? value : [];
      const items = setItemCount(form, element, ":scope > [data-repeatable-field-items]", rows.length);
      for (const [index, item] of items.entries()) writeFieldElement(item, rows[index] as FormValue);
      continue;
    }
    if (element.dataset.field) {
      const name = element.dataset.field;
      if (!owns(values, name)) continue;
      writeFieldElement(element, readOwn(values, name) as FormValue);
      continue;
    }
    if (element.dataset.repeater) {
      const name = element.dataset.repeater ?? "";
      if (!owns(values, name)) continue;
      const value = readOwn(values, name);
      const rows = Array.isArray(value) ? value : [];
      const items = setItemCount(form, element, ":scope > [data-repeater-items]", rows.length);
      items.forEach((item, index) => {
        const row = rows[index];
        if (row && typeof row === "object" && !Array.isArray(row) && !(row instanceof File)) writeContainer(form, item, row);
      });
      continue;
    }
    if (element.tagName === "FIELDSET" || element.hasAttribute("data-row") || element.hasAttribute("data-row-fields") || element.hasAttribute("data-block")) {
      writeContainer(form, element, values);
    }
  }
}

export function syncCopies(form: HTMLFormElement, target: Element): void {
  if (form.hasAttribute("data-jdf-writing")) return;
  const jobs: Array<{ from: HTMLElement; to: HTMLElement }> = [];
  for (const host of form.querySelectorAll("[data-copy-from]")) {
    if (!(host instanceof HTMLElement)) continue;
    const fromName = host.dataset.copyFrom;
    const toName = host.dataset.copyTo;
    if (!fromName || !toName) continue;
    const box = host.querySelector("input[type='checkbox']");
    if (!(box instanceof HTMLInputElement) || !box.checked) continue;
    const from = findNamedField(host, fromName);
    const to = findNamedField(host, toName);
    if (!from || !to) continue;
    if (to.contains(target) || !(from.contains(target) || host.contains(target))) continue;
    jobs.push({ from, to });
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
