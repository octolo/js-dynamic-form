import type { FieldConfig, FieldOption, TemplateContext, WidgetContext } from "../types.ts";
import { disabledWithoutVisibility } from "../dom.ts";
import { safeColor } from "../markup.ts";
import { escapeHtml } from "../text.ts";

function fieldOptions(field: FieldConfig | undefined): FieldOption[] {
  return field && "options" in field && Array.isArray(field.options) ? field.options : [];
}

export function renderToggleList(context: TemplateContext): string {
  const options = fieldOptions(context.field);
  const disabled = context.field?.disabled ? " disabled" : "";
  const items = options.map((option) => {
    const label = escapeHtml(option.label);
    const color = safeColor(option.color);
    const swatch = color
      ? `<span class="jdf-toggle-swatch" style="background:${escapeHtml(color)}" aria-hidden="true"></span>`
      : "";
    const help = option.help ? `<small class="jdf-toggle-help">${escapeHtml(option.help)}</small>` : "";
    return `<li class="jdf-toggle-item">${swatch}<span class="jdf-toggle-copy"><span class="jdf-toggle-label">${label}</span>${help}</span><input class="jdf-switch" type="checkbox" role="switch" data-widget-ui data-toggle-value="${escapeHtml(option.value)}" aria-label="${label}"${option.selected ? " checked" : ""}${disabled}></li>`;
  }).join("");
  const native = options
    .map((option) => `<option value="${escapeHtml(option.value)}"${option.selected ? " selected" : ""}>${escapeHtml(option.label)}</option>`)
    .join("");
  const slots = context.renderServiceSlots?.();
  return `<span class="jdf-toggles" data-toggles>${slots?.left ?? ""}<select class="jdf-choice-native jdf-visually-hidden"${context.attributes ?? ""} tabindex="-1" aria-hidden="true">${native}</select><ul class="jdf-toggle-list">${items}</ul>${slots?.right ?? ""}</span>`;
}

function paintFromSelect(select: HTMLSelectElement, root: HTMLElement): void {
  const selected = new Set([...select.selectedOptions].map((option) => option.value));
  const disabled = disabledWithoutVisibility(select);
  for (const input of root.querySelectorAll("[data-toggle-value]")) {
    if (!(input instanceof HTMLInputElement)) continue;
    input.checked = selected.has(input.dataset.toggleValue ?? "");
    input.disabled = disabled;
    input.setAttribute("aria-checked", input.checked ? "true" : "false");
  }
}

export function mountToggleList(context: WidgetContext): () => void {
  const select = context.control;
  if (!(select instanceof HTMLSelectElement) || !select.multiple) throw new TypeError("Missing multiple select");
  const root = context.host.querySelector("[data-toggles]");
  if (!(root instanceof HTMLElement)) throw new TypeError("Missing toggle list");

  const paint = () => paintFromSelect(select, root);
  const onChange = (event: Event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || !target.hasAttribute("data-toggle-value") || select.disabled) return;
    const value = target.dataset.toggleValue ?? "";
    for (const option of select.options) {
      if (option.value === value) option.selected = target.checked;
    }
    target.setAttribute("aria-checked", target.checked ? "true" : "false");
    context.notifyChange();
  };
  const onReset = () => setTimeout(paint, 0);
  root.addEventListener("change", onChange);
  select.addEventListener("input", paint);
  context.form.addEventListener("reset", onReset);
  paint();
  return () => {
    root.removeEventListener("change", onChange);
    select.removeEventListener("input", paint);
    context.form.removeEventListener("reset", onReset);
  };
}
