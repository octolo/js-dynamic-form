import type { FormValue, FormValues } from "./types.ts";
import { childElements, controlsOf, mustElement, type FormControl } from "./dom.ts";
import { readDateRangeValue, readFormattedValue } from "./extra-fields.ts";

export function withPrefix(prefix: string, name: string | undefined): string {
  if (!prefix) return name ?? "undefined";
  return `${prefix}.${name}`;
}

export function assignFieldNames(host: ParentNode, name: string): void {
  const valueKey = host instanceof HTMLElement ? host.dataset.valueKey : undefined;
  for (const input of controlsOf(host)) {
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

    if (element.tagName === "FIELDSET" || element.hasAttribute("data-row") || element.hasAttribute("data-row-fields") || element.hasAttribute("data-block")) {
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
  );
  const input = inputs[0];
  if (!input) throw new TypeError("Missing field control");
  if (input instanceof HTMLInputElement && input.type === "radio") {
    const selected = inputs.find((control): control is HTMLInputElement => control instanceof HTMLInputElement && control.checked);
    return selected?.value ?? null;
  }
  if (input instanceof HTMLInputElement && input.type === "checkbox") {
    if (input.indeterminate) return null;
    return input.checked;
  }
  if (input instanceof HTMLSelectElement && input.multiple) {
    return [...input.selectedOptions].map(option => option.value);
  }
  if (input instanceof HTMLInputElement && input.type === "file") {
    const files = input.files;
    if (!files) throw new TypeError("Missing files");
    return input.multiple ? [...files] : (files[0] ?? null);
  }
  if (input instanceof HTMLInputElement) {
    const formatted = readFormattedValue(input);
    if (formatted !== undefined) return formatted;
    if (input.hasAttribute("data-empty-null") && input.value.trim() === "") return null;
  }
  return input.value;
}

export function emptyValues(): FormValues {
  return Object.create(null);
}

export function readFieldElement(element: ParentNode): FormValue {
  const value = readPrimaryFieldElement(element);
  const services = controlsOf(element).filter((control): control is HTMLInputElement =>
    control instanceof HTMLInputElement && control.hasAttribute("data-field-service")
  );
  if (!services.length) return value;
  const valueKey = element instanceof HTMLElement ? element.dataset.valueKey || "value" : "value";
  const combined = emptyValues();
  combined[valueKey] = value;
  for (const service of services) combined[service.dataset.fieldService ?? "undefined"] = service.checked;
  return combined;
}

export function readContainer(container: ParentNode): FormValues {
  const values = emptyValues();

  for (const element of childElements(container)) {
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

    if (element.tagName === "FIELDSET" || element.hasAttribute("data-row") || element.hasAttribute("data-row-fields") || element.hasAttribute("data-block")) {
      Object.assign(values, readContainer(element));
    }
  }

  return values;
}
