import type { FormValue, FormValues } from "./types.ts";
import { childElements, controlsOf, mustElement, type FormControl } from "./dom.ts";
import { readDateRangeValue } from "./widgets/interval.ts";
import { readFormattedValue } from "./widgets/format.ts";
import { readPeriodValue } from "./widgets/period.ts";

export function withPrefix(prefix: string, name: string | undefined): string {
  if (!prefix) return name ?? "undefined";
  return `${prefix}.${name}`;
}

export function assignFieldNames(host: ParentNode, name: string): void {
  const valueKey = host instanceof HTMLElement ? host.dataset.valueKey : undefined;
  for (const input of controlsOf(host)) {
    if (input.hasAttribute("data-period-value")) {
      assignControlName(input, `${name}.period`);
      continue;
    }
    const service = input.dataset.fieldService;
    if (service) assignControlName(input, `${name}.${service}`);
    else assignControlName(input, valueKey ? `${name}.${valueKey}` : name);
  }
}

export function nameFields(root: ParentNode, prefix = ""): void {
  for (const element of childElements(root)) {
    if (element.hasAttribute("data-repeatable-field")) {
      const items = mustElement(element, ":scope > [data-repeatable-field-items]").children;
      [...items].forEach((item, index) => {
        const name = withPrefix(prefix, `${element.dataset.repeatableField}[${index}]`);
        assignFieldNames(item, name);
      });
      continue;
    }

    if (element.dataset.field) {
      assignFieldNames(element, withPrefix(prefix, element.dataset.field));
      continue;
    }

    if (element.dataset.repeater) {
      const items = mustElement(element, ":scope > [data-repeater-items]").children;
      [...items].forEach((item, index) => {
        nameFields(item, withPrefix(prefix, `${element.dataset.repeater}[${index}]`));
      });
      continue;
    }

    if (element.tagName === "FIELDSET" || element.hasAttribute("data-row") || element.hasAttribute("data-row-fields") || element.hasAttribute("data-block") || element.hasAttribute("data-columns")) {
      nameFields(element, prefix);
    }
  }
}

export function assignControlName(control: FormControl, name: string): void {
  if (control.hasAttribute("data-select-api-search") || control.hasAttribute("data-widget-ui")) return;
  control.name = name;
}

export function readAddressElement(element: ParentNode): FormValue | undefined {
  if (!(element instanceof HTMLElement) || element.dataset.widget !== "address") return undefined;
  const input = element.querySelector("[data-address-value]");
  if (!(input instanceof HTMLInputElement) || !input.value) return null;
  try {
    const value: unknown = JSON.parse(input.value);
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const entries = Object.entries(value as Record<string, unknown>);
    return entries.some(([, entry]) => String(entry ?? "").trim() !== "")
      ? value as FormValues
      : null;
  } catch {
    return null;
  }
}

function readFileControl(input: HTMLInputElement): FormValue {
  const files = input.files;
  if (!files) throw new TypeError("Missing files");
  return input.multiple ? [...files] : (files[0] ?? null);
}

function readInputControl(input: HTMLInputElement): FormValue {
  const formatted = readFormattedValue(input);
  if (formatted !== undefined) return formatted;
  if (input.hasAttribute("data-empty-null") && input.value.trim() === "") return null;
  return input.value;
}

function readTypedControl(inputs: ReturnType<typeof controlsOf>, input: NonNullable<ReturnType<typeof controlsOf>[0]>): FormValue {
  if (input instanceof HTMLInputElement && input.type === "radio") {
    const selected = inputs.find((control): control is HTMLInputElement => control instanceof HTMLInputElement && control.checked);
    return selected?.value ?? null;
  }
  if (input instanceof HTMLInputElement && input.type === "checkbox") {
    return input.indeterminate ? null : input.checked;
  }
  if (input instanceof HTMLSelectElement && input.multiple) {
    return [...input.selectedOptions].map(option => option.value);
  }
  if (input instanceof HTMLInputElement && input.type === "file") return readFileControl(input);
  if (input instanceof HTMLInputElement) return readInputControl(input);
  return input.value;
}

export function readPrimaryFieldElement(element: ParentNode): FormValue {
  const address = readAddressElement(element);
  if (address !== undefined) return address;
  if (element instanceof Element) {
    const range = readDateRangeValue(element);
    if (range) {
      const value = emptyValues();
      value.start = range.start;
      value.end = range.end;
      return value;
    }
  }
  const inputs = controlsOf(element).filter(control =>
    !control.hasAttribute("data-select-api-search")
    && !control.hasAttribute("data-widget-ui")
    && !control.hasAttribute("data-field-service")
    && !control.hasAttribute("data-period-value")
  );
  const input = inputs[0];
  if (!input) throw new TypeError("Missing field control");
  return readTypedControl(inputs, input);
}

function hasValue(value: FormValue): boolean {
  if (value == null) return false;
  if (typeof value === "string") return value !== "";
  if (Array.isArray(value)) return value.some(hasValue);
  if (value instanceof File) return true;
  if (typeof value === "object") return Object.values(value).some(hasValue);
  return true;
}

export function syncClearActions(root: ParentNode): void {
  for (const button of root.querySelectorAll("[data-field-clear]")) {
    if (!(button instanceof HTMLButtonElement)) continue;
    const field = button.closest("[data-repeatable-field-item], [data-field]");
    if (!(field instanceof HTMLElement)) throw new TypeError("Missing clearable field");
    const search = field.querySelector("[data-address-search]");
    button.hidden = !(search instanceof HTMLInputElement && search.value !== "")
      && !hasValue(readPrimaryFieldElement(field));
  }
}

export function emptyValues(): FormValues {
  return Object.create(null);
}

export function fieldSelector(name: string): string {
  const escaped = typeof CSS !== "undefined" && typeof CSS.escape === "function"
    ? CSS.escape(name)
    : name.replace(/(["\\])/g, "\\$1");
  return `[data-field="${escaped}"]`;
}

export function findNamedField(origin: HTMLElement, fieldName: string): HTMLElement | null {
  const selector = fieldSelector(fieldName);
  const itemSelector = "[data-repeater-item], [data-repeatable-field-item]";
  let current: HTMLElement | null = origin.parentElement;
  while (current) {
    const matches = [...current.querySelectorAll(selector)].filter((candidate): candidate is HTMLElement =>
      candidate instanceof HTMLElement
      && candidate !== origin
      && !origin.contains(candidate)
      && !candidate.contains(origin)
    );
    if (matches.length) {
      const scope = origin.closest(itemSelector);
      return matches.find(candidate => candidate.closest(itemSelector) === scope)
        ?? matches.find(candidate => candidate.closest(itemSelector) === null)
        ?? matches[0]
        ?? null;
    }
    if (current.tagName === "FORM") break;
    current = current.parentElement;
  }
  return null;
}

export function readFieldElement(element: ParentNode): FormValue {
  const value = readPrimaryFieldElement(element);
  const services = controlsOf(element).filter((control): control is HTMLInputElement =>
    control instanceof HTMLInputElement && control.hasAttribute("data-field-service")
  );
  const period = element instanceof Element ? readPeriodValue(element) : undefined;
  if (!services.length && !period) return value;
  const valueKey = element instanceof HTMLElement ? element.dataset.valueKey || "value" : "value";
  const combined = emptyValues();
  combined[valueKey] = value;
  for (const service of services) combined[service.dataset.fieldService ?? "undefined"] = service.checked;
  if (period) {
    combined.start = period.start;
    combined.end = period.end;
  }
  return combined;
}

function concealed(element: HTMLElement): boolean {
  return Boolean(element.hidden) || element.hasAttribute("data-jdf-hidden");
}

export function readContainer(container: ParentNode): FormValues {
  const values = emptyValues();

  for (const element of childElements(container)) {
    if (concealed(element)) continue;
    if (element.hasAttribute("data-repeatable-field")) {
      const items = mustElement(element, ":scope > [data-repeatable-field-items]").children;
      values[element.dataset.repeatableField ?? "undefined"] = [...items].map(item => readFieldElement(item));
      continue;
    }

    if (element.dataset.field) {
      values[element.dataset.field] = readFieldElement(element);
      continue;
    }

    if (element.dataset.repeater) {
      const items = mustElement(element, ":scope > [data-repeater-items]").children;
      values[element.dataset.repeater] = [...items].map(item => readContainer(item));
      continue;
    }

    if (element.tagName === "FIELDSET" || element.hasAttribute("data-row") || element.hasAttribute("data-row-fields") || element.hasAttribute("data-block") || element.hasAttribute("data-columns")) {
      Object.assign(values, readContainer(element));
    }
  }

  return values;
}
