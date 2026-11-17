import { mustButton, mustElement } from "./dom.ts";
import { syncTriggerFields } from "./trigger-field.ts";
import { mountSelectApis } from "./select-api.ts";
import { nameFields } from "./values.ts";
import { refreshErrors } from "./validation.ts";
import { mountWidgets, releaseWidgets } from "./widget-hosts.ts";

export function positiveInteger(value: unknown, fallback: number): number;
export function positiveInteger(value: unknown, fallback: null): number | null;
export function positiveInteger(value: unknown, fallback: number | null): number | null {
  const number = Number.parseInt(String(value), 10);
  return Number.isFinite(number) && number >= 0 ? number : fallback;
}

export function updateRepeater(element: HTMLElement): void {
  const items = mustElement(element, ":scope > [data-repeater-items]").children;
  const minItems = positiveInteger(element.dataset.minItems, 0);
  const maxItems = element.dataset.maxItems === ""
    ? Number.POSITIVE_INFINITY
    : positiveInteger(element.dataset.maxItems, Number.POSITIVE_INFINITY);
  mustButton(element, ":scope > [data-repeater-add]").disabled = items.length >= maxItems;
  for (const removeButton of element.querySelectorAll(":scope > [data-repeater-items] > [data-repeater-item] > [data-repeater-remove]")) {
    if (removeButton instanceof HTMLButtonElement) removeButton.disabled = items.length <= minItems;
  }
}

function exclusiveServiceControls(repeatable: HTMLElement, name: string): HTMLInputElement[] {
  const items = mustElement(repeatable, ":scope > [data-repeatable-field-items]").children;
  return [...items].flatMap(item =>
    [...item.querySelectorAll("input[data-field-service]")].filter((input): input is HTMLInputElement =>
      input instanceof HTMLInputElement
      && input.dataset.fieldService === name
      && input.hasAttribute("data-service-exclusive")
      && input.closest("[data-repeatable-field-item]") === item
    )
  );
}

export function normalizeExclusiveService(repeatable: HTMLElement, name: string, changed?: HTMLInputElement, notify = false): void {
  const controls = exclusiveServiceControls(repeatable, name);
  if (!controls.length) return;
  let selected = changed?.checked ? changed : controls.find(control => control.checked);
  if (!selected && controls.some(control => control.hasAttribute("data-service-required"))) {
    selected = changed ?? controls[0];
  }
  for (const control of controls) {
    const checked = control === selected;
    if (control.checked === checked) continue;
    control.checked = checked;
    if (notify) control.dispatchEvent(new Event("change", { bubbles: true }));
  }
}

export function normalizeExclusiveServices(repeatable: HTMLElement, notify = false): void {
  const names = new Set(
    [...repeatable.querySelectorAll("input[data-field-service][data-service-exclusive]")]
      .filter(input => input.closest("[data-repeatable-field]") === repeatable)
      .map(input => input instanceof HTMLInputElement ? input.dataset.fieldService ?? "" : "")
      .filter(Boolean)
  );
  for (const name of names) normalizeExclusiveService(repeatable, name, undefined, notify);
}

export function updateRepeatableField(element: HTMLElement): void {
  const items = mustElement(element, ":scope > [data-repeatable-field-items]").children;
  const minItems = positiveInteger(element.dataset.minItems, 1);
  const maxItems = element.dataset.maxItems === ""
    ? Number.POSITIVE_INFINITY
    : positiveInteger(element.dataset.maxItems, Number.POSITIVE_INFINITY);
  mustButton(element, ":scope > [data-repeatable-field-add]").disabled = element.hasAttribute("data-disabled") || items.length >= maxItems;
  for (const removeButton of element.querySelectorAll("[data-repeatable-field-remove]")) {
    if (removeButton instanceof HTMLButtonElement) removeButton.disabled = items.length <= minItems;
  }
}

export function togglePassword(button: HTMLElement): void {
  const control = button.closest(".jdf-password-control");
  if (!(control instanceof HTMLElement)) throw new TypeError("Missing password control");
  const input = control.querySelector("input");
  if (!(input instanceof HTMLInputElement)) throw new TypeError("Missing password input");
  const visible = input.type === "password";
  input.type = visible ? "text" : "password";
  button.setAttribute("aria-pressed", String(visible));
  button.setAttribute("aria-label", visible ? "Masquer le mot de passe" : "Afficher le mot de passe");
}

function closestElement(start: Element, selector: string): HTMLElement {
  const found = start.closest(selector);
  if (!(found instanceof HTMLElement)) throw new TypeError(`Missing element ${selector}`);
  return found;
}

export function addRepeatableItem(form: HTMLFormElement, button: HTMLElement): void {
  if (button instanceof HTMLButtonElement && button.disabled) return;
  const repeatable = closestElement(button, "[data-repeatable-field]");
  if (repeatable.hasAttribute("data-disabled")) return;
  const template = repeatable.querySelector(":scope > template");
  if (!(template instanceof HTMLTemplateElement)) throw new TypeError("Missing template");
  mustElement(repeatable, ":scope > [data-repeatable-field-items]").append(template.content.cloneNode(true));
  nameFields(form);
  updateRepeatableField(repeatable);
  normalizeExclusiveServices(repeatable, true);
  mountSelectApis(repeatable);
  mountWidgets(form, repeatable);
  syncTriggerFields(repeatable);
  refreshErrors(form);
}

export function removeRepeatableItem(form: HTMLFormElement, button: HTMLElement): void {
  if (button instanceof HTMLButtonElement && button.disabled) return;
  const repeatable = closestElement(button, "[data-repeatable-field]");
  const item = closestElement(button, "[data-repeatable-field-item]");
  releaseWidgets(form, item);
  item.remove();
  nameFields(form);
  updateRepeatableField(repeatable);
  normalizeExclusiveServices(repeatable, true);
  refreshErrors(form);
}

export function addRepeaterItem(form: HTMLFormElement, button: HTMLElement): void {
  if (button instanceof HTMLButtonElement && button.disabled) return;
  const repeater = closestElement(button, "[data-repeater]");
  const template = repeater.querySelector(":scope > template");
  if (!(template instanceof HTMLTemplateElement)) throw new TypeError("Missing template");
  mustElement(repeater, ":scope > [data-repeater-items]").append(template.content.cloneNode(true));
  nameFields(form);
  updateRepeater(repeater);
  for (const repeatable of repeater.querySelectorAll("[data-repeatable-field]")) {
    if (repeatable instanceof HTMLElement) {
      updateRepeatableField(repeatable);
      normalizeExclusiveServices(repeatable);
    }
  }
  mountSelectApis(repeater);
  mountWidgets(form, repeater);
  syncTriggerFields(repeater);
  refreshErrors(form);
}

export function removeRepeaterItem(form: HTMLFormElement, button: HTMLElement): void {
  if (button instanceof HTMLButtonElement && button.disabled) return;
  const repeater = closestElement(button, "[data-repeater]");
  const item = closestElement(button, "[data-repeater-item]");
  releaseWidgets(form, item);
  item.remove();
  nameFields(form);
  updateRepeater(repeater);
  refreshErrors(form);
}
