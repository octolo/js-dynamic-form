import type { FieldConfig, FieldOption, TemplateContext, WidgetContext } from "../types.ts";
import { disabledWithoutVisibility } from "../dom.ts";
import { escapeHtml } from "../text.ts";

function fieldOptions(field: FieldConfig | undefined): FieldOption[] {
  return field && "options" in field && Array.isArray(field.options) ? field.options : [];
}

export function renderOrderList(context: TemplateContext): string {
  const options = fieldOptions(context.field);
  const disabled = context.field?.disabled ? " disabled" : "";
  const moveUp = escapeHtml(context.labels?.moveUp || "Monter");
  const moveDown = escapeHtml(context.labels?.moveDown || "Descendre");
  const items = options.map((option, index) => {
    const label = escapeHtml(option.label);
    return `<li class="jdf-order-item" data-order-value="${escapeHtml(option.value)}"><span class="jdf-order-label">${label}</span><span class="jdf-order-actions"><button type="button" data-order-up aria-label="${moveUp} ${label}"${index === 0 || disabled ? " disabled" : ""}>↑</button><button type="button" data-order-down aria-label="${moveDown} ${label}"${index === options.length - 1 || disabled ? " disabled" : ""}>↓</button></span></li>`;
  }).join("");
  const selected = options
    .map((option) => `<option value="${escapeHtml(option.value)}" selected>${escapeHtml(option.label)}</option>`)
    .join("");
  const slots = context.renderServiceSlots?.();
  return `<span class="jdf-order" data-order>${slots?.left ?? ""}<select class="jdf-choice-native jdf-visually-hidden"${context.attributes ?? ""} tabindex="-1" aria-hidden="true">${selected}</select><ol class="jdf-order-list">${items}</ol>${slots?.right ?? ""}</span>`;
}

function valuesOf(root: HTMLElement): string[] {
  return [...root.querySelectorAll("[data-order-value]")]
    .map((item) => item instanceof HTMLElement ? item.dataset.orderValue ?? "" : "")
    .filter(Boolean);
}

function syncSelect(select: HTMLSelectElement, values: readonly string[]): void {
  const labels = new Map([...select.options].map((option) => [option.value, option.textContent ?? option.value]));
  select.replaceChildren();
  for (const value of values) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = labels.get(value) ?? value;
    option.selected = true;
    select.append(option);
  }
}

function paintButtons(root: HTMLElement, disabled: boolean): void {
  const items = [...root.querySelectorAll(".jdf-order-item")];
  items.forEach((item, index) => {
    const up = item.querySelector("[data-order-up]");
    const down = item.querySelector("[data-order-down]");
    if (up instanceof HTMLButtonElement) up.disabled = disabled || index === 0;
    if (down instanceof HTMLButtonElement) down.disabled = disabled || index === items.length - 1;
  });
}

export function mountOrderList(context: WidgetContext): () => void {
  const select = context.control;
  if (!(select instanceof HTMLSelectElement) || !select.multiple) throw new TypeError("Missing multiple select");
  const root = context.host.querySelector("[data-order]");
  const list = root?.querySelector(".jdf-order-list");
  if (!(root instanceof HTMLElement) || !(list instanceof HTMLOListElement)) throw new TypeError("Missing order list");

  const paintDisabled = () => paintButtons(root, disabledWithoutVisibility(select));
  const paintFromSelect = () => {
    const wanted = [...select.options].map((option) => option.value);
    for (const value of wanted) {
      const item = [...list.children].find((child) => child instanceof HTMLElement && child.dataset.orderValue === value);
      if (item) list.append(item);
    }
    paintDisabled();
  };
  const move = (item: HTMLElement, delta: number) => {
    if (select.disabled) return;
    const items = [...list.children].filter((child): child is HTMLElement => child instanceof HTMLElement);
    const index = items.indexOf(item);
    const next = index + delta;
    if (index < 0 || next < 0 || next >= items.length) return;
    if (delta < 0) list.insertBefore(item, items[next]!);
    else list.insertBefore(items[next]!, item);
    syncSelect(select, valuesOf(root));
    paintDisabled();
    context.notifyChange();
  };
  const onClick = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest("[data-order-up], [data-order-down]");
    const item = button?.closest(".jdf-order-item");
    if (!(button instanceof HTMLButtonElement) || !(item instanceof HTMLElement)) return;
    move(item, button.hasAttribute("data-order-up") ? -1 : 1);
  };
  const onReset = () => setTimeout(paintFromSelect, 0);
  root.addEventListener("click", onClick);
  select.addEventListener("input", paintFromSelect);
  context.form.addEventListener("reset", onReset);
  paintDisabled();
  return () => {
    root.removeEventListener("click", onClick);
    select.removeEventListener("input", paintFromSelect);
    context.form.removeEventListener("reset", onReset);
  };
}
