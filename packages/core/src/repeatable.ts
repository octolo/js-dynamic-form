import { mustButton, mustElement } from "./dom.ts";
import { syncTriggerFields } from "./trigger-field.ts";
import { mountSelectApis } from "./select-api.ts";
import { nameFields, syncClearActions } from "./read.ts";
import { refreshErrors } from "./validation.ts";
import { applyVisibility } from "./visibility.ts";
import { mountPeriods, releasePeriods } from "./widgets/period.ts";
import { mountTooltips } from "./tooltips.ts";
import { mountWidgets, releaseWidgets } from "./widget-hosts.ts";

export function positiveInteger(value: unknown, fallback: number): number;
export function positiveInteger(value: unknown, fallback: null): number | null;
export function positiveInteger(value: unknown, fallback: number | null): number | null {
  const number = Number.parseInt(String(value), 10);
  return Number.isFinite(number) && number >= 0 ? number : fallback;
}

function ownButton(item: HTMLElement, selector: string, itemSelector: string): HTMLButtonElement | null {
  for (const button of item.querySelectorAll(selector)) {
    if (button instanceof HTMLButtonElement && button.closest(itemSelector) === item) return button;
  }
  return null;
}

function setButtonDisabled(button: HTMLButtonElement | null, disabled: boolean): void {
  if (button) button.disabled = disabled;
}

function setMovesHidden(item: HTMLElement, itemSelector: string, upSelector: string, hidden: boolean): void {
  for (const button of item.querySelectorAll(upSelector)) {
    if (!(button instanceof HTMLElement) || button.closest(itemSelector) !== item) continue;
    const move = button.closest(".jdf-move");
    if (move instanceof HTMLElement) move.hidden = hidden;
    return;
  }
}

export function updateRepeater(element: HTMLElement): void {
  const items = [...mustElement(element, ":scope > [data-repeater-items]").children];
  const minItems = positiveInteger(element.dataset.minItems, 0);
  const maxItems = element.dataset.maxItems
    ? positiveInteger(element.dataset.maxItems, Number.POSITIVE_INFINITY)
    : Number.POSITIVE_INFINITY;
  mustButton(element, ":scope > [data-repeater-add]").disabled = items.length >= maxItems;
  items.forEach((item, index) => {
    if (!(item instanceof HTMLElement)) return;
    setMovesHidden(item, "[data-repeater-item]", "[data-repeater-up]", items.length <= 1);
    setButtonDisabled(ownButton(item, "[data-repeater-up]", "[data-repeater-item]"), index === 0);
    setButtonDisabled(ownButton(item, "[data-repeater-down]", "[data-repeater-item]"), index === items.length - 1);
    setButtonDisabled(ownButton(item, "[data-repeater-remove]", "[data-repeater-item]"), items.length <= minItems);
  });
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
  const items = [...mustElement(element, ":scope > [data-repeatable-field-items]").children];
  const minItems = positiveInteger(element.dataset.minItems, 1);
  const maxItems = element.dataset.maxItems
    ? positiveInteger(element.dataset.maxItems, Number.POSITIVE_INFINITY)
    : Number.POSITIVE_INFINITY;
  mustButton(element, ":scope > [data-repeatable-field-add]").disabled = element.hasAttribute("data-disabled") || items.length >= maxItems;
  items.forEach((item, index) => {
    if (!(item instanceof HTMLElement)) return;
    const disabled = element.hasAttribute("data-disabled");
    setMovesHidden(item, "[data-repeatable-field-item]", "[data-repeatable-field-up]", items.length <= 1);
    setButtonDisabled(ownButton(item, "[data-repeatable-field-up]", "[data-repeatable-field-item]"), disabled || index === 0);
    setButtonDisabled(ownButton(item, "[data-repeatable-field-down]", "[data-repeatable-field-item]"), disabled || index === items.length - 1);
    setButtonDisabled(ownButton(item, "[data-repeatable-field-remove]", "[data-repeatable-field-item]"), disabled || items.length <= minItems);
  });
}

export function setItemCount(form: HTMLFormElement, host: HTMLElement, itemsSelector: string, count: number): HTMLElement[] {
  const items = mustElement(host, itemsSelector);
  const template = host.querySelector(":scope > template");
  while (items.children.length > count) {
    const last = items.lastElementChild;
    if (last instanceof HTMLElement) {
      releaseWidgets(form, last);
      releasePeriods(last);
    }
    last?.remove();
  }
  if (items.children.length < count && !(template instanceof HTMLTemplateElement)) throw new TypeError("Missing template");
  while (items.children.length < count && template instanceof HTMLTemplateElement) {
    items.append(template.content.cloneNode(true));
  }
  return [...items.children].filter((element): element is HTMLElement => element instanceof HTMLElement);
}

function moveWithin(parent: HTMLElement, item: HTMLElement, direction: -1 | 1): boolean {
  const siblings = [...parent.children];
  const next = siblings[siblings.indexOf(item) + direction];
  if (!(next instanceof HTMLElement)) return false;
  if (direction < 0) parent.insertBefore(item, next);
  else parent.insertBefore(next, item);
  return true;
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
  mountPeriods(form, repeatable);
  syncTriggerFields(repeatable);
  applyVisibility(form);
  syncClearActions(repeatable);
  refreshErrors(form);
  mountTooltips(form);
}

export function removeRepeatableItem(form: HTMLFormElement, button: HTMLElement): void {
  if (button instanceof HTMLButtonElement && button.disabled) return;
  const repeatable = closestElement(button, "[data-repeatable-field]");
  const item = closestElement(button, "[data-repeatable-field-item]");
  releaseWidgets(form, item);
  releasePeriods(item);
  item.remove();
  nameFields(form);
  updateRepeatableField(repeatable);
  normalizeExclusiveServices(repeatable, true);
  refreshErrors(form);
  mountTooltips(form);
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
  mountPeriods(form, repeater);
  syncTriggerFields(repeater);
  applyVisibility(form);
  syncClearActions(repeater);
  refreshErrors(form);
  mountTooltips(form);
}

export function moveRepeatableItem(form: HTMLFormElement, button: HTMLElement, direction: -1 | 1): void {
  if (button instanceof HTMLButtonElement && button.disabled) return;
  const repeatable = closestElement(button, "[data-repeatable-field]");
  const item = closestElement(button, "[data-repeatable-field-item]");
  if (!(item.parentElement instanceof HTMLElement) || !moveWithin(item.parentElement, item, direction)) return;
  nameFields(form);
  updateRepeatableField(repeatable);
  normalizeExclusiveServices(repeatable, true);
  refreshErrors(form);
}

export function moveRepeaterItem(form: HTMLFormElement, button: HTMLElement, direction: -1 | 1): void {
  if (button instanceof HTMLButtonElement && button.disabled) return;
  const repeater = closestElement(button, "[data-repeater]");
  const item = closestElement(button, "[data-repeater-item]");
  if (!(item.parentElement instanceof HTMLElement) || !moveWithin(item.parentElement, item, direction)) return;
  nameFields(form);
  updateRepeater(repeater);
  for (const repeatable of repeater.querySelectorAll("[data-repeatable-field]")) {
    if (repeatable instanceof HTMLElement) {
      updateRepeatableField(repeatable);
      normalizeExclusiveServices(repeatable);
    }
  }
  refreshErrors(form);
}

export function removeRepeaterItem(form: HTMLFormElement, button: HTMLElement): void {
  if (button instanceof HTMLButtonElement && button.disabled) return;
  const repeater = closestElement(button, "[data-repeater]");
  const item = closestElement(button, "[data-repeater-item]");
  releaseWidgets(form, item);
  releasePeriods(item);
  item.remove();
  nameFields(form);
  updateRepeater(repeater);
  refreshErrors(form);
  mountTooltips(form);
}
