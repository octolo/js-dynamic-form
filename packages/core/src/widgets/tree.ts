import type { FieldConfig, FieldOption, TemplateContext, WidgetContext } from "../types.ts";
import { disabledWithoutVisibility } from "../dom.ts";
import { escapeHtml } from "../text.ts";

function fieldOptions(field: FieldConfig | undefined): FieldOption[] {
  return field && "options" in field && Array.isArray(field.options) ? field.options : [];
}

function leafOptions(options: readonly FieldOption[]): FieldOption[] {
  const leaves: FieldOption[] = [];
  const walk = (items: readonly FieldOption[]) => {
    for (const item of items) {
      if (item.children?.length) walk(item.children);
      else leaves.push(item);
    }
  };
  walk(options);
  return leaves;
}

function countMarkup(count: number | undefined): string {
  return typeof count === "number" ? `<span class="jdf-tree-count">${escapeHtml(count)}</span>` : "";
}

function treeItems(options: readonly FieldOption[], disabled: string): string {
  return options.map((option) => {
    const label = escapeHtml(option.label);
    const children = option.children?.length
      ? `<ul class="jdf-tree-children">${treeItems(option.children, disabled)}</ul>`
      : "";
    const toggle = children
      ? `<button type="button" class="jdf-tree-toggle" data-tree-toggle aria-expanded="true" aria-label="${label}"${disabled}></button>`
      : `<span class="jdf-tree-spacer" aria-hidden="true"></span>`;
    const check = children
      ? `<input type="checkbox" data-widget-ui data-tree-parent aria-label="${label}"${disabled}>`
      : `<input type="checkbox" data-widget-ui data-tree-leaf="${escapeHtml(option.value)}" aria-label="${label}"${option.selected ? " checked" : ""}${disabled}>`;
    return `<li class="jdf-tree-item">${toggle}<label class="jdf-tree-row">${check}<span class="jdf-tree-label">${label}</span>${countMarkup(option.count)}</label>${children}</li>`;
  }).join("");
}

export function renderTree(context: TemplateContext): string {
  const field = context.field;
  const options = fieldOptions(field);
  const disabled = field?.disabled ? " disabled" : "";
  const leaves = leafOptions(options)
    .map((option) => `<option value="${escapeHtml(option.value)}"${option.selected ? " selected" : ""}>${escapeHtml(option.label)}</option>`)
    .join("");
  const slots = context.renderServiceSlots?.();
  return `<span class="jdf-tree" data-tree>${slots?.left ?? ""}<select class="jdf-choice-native jdf-visually-hidden"${context.attributes ?? ""} tabindex="-1" aria-hidden="true">${leaves}</select><ul class="jdf-tree-list">${treeItems(options, disabled)}</ul>${slots?.right ?? ""}</span>`;
}

function leafInputs(root: HTMLElement): HTMLInputElement[] {
  return [...root.querySelectorAll("[data-tree-leaf]")].filter((input): input is HTMLInputElement => input instanceof HTMLInputElement);
}

function parentInputs(item: HTMLElement): HTMLInputElement[] {
  return [...item.querySelectorAll(":scope > .jdf-tree-children [data-tree-leaf]")]
    .filter((input): input is HTMLInputElement => input instanceof HTMLInputElement);
}

function paintParents(root: HTMLElement): void {
  for (const item of [...root.querySelectorAll(".jdf-tree-item")].reverse()) {
    if (!(item instanceof HTMLElement)) continue;
    const parent = item.querySelector(":scope > .jdf-tree-row [data-tree-parent]");
    if (!(parent instanceof HTMLInputElement)) continue;
    const leaves = parentInputs(item);
    const enabled = leaves.filter((input) => input.checked).length;
    parent.checked = enabled > 0 && enabled === leaves.length;
    parent.indeterminate = enabled > 0 && enabled < leaves.length;
    parent.setAttribute("aria-checked", parent.indeterminate ? "mixed" : parent.checked ? "true" : "false");
  }
}

function syncSelect(select: HTMLSelectElement, root: HTMLElement): void {
  const selected = new Set(leafInputs(root).filter((input) => input.checked).map((input) => input.dataset.treeLeaf ?? ""));
  for (const option of select.options) option.selected = selected.has(option.value);
}

function paintFromSelect(select: HTMLSelectElement, root: HTMLElement): void {
  const selected = new Set([...select.selectedOptions].map((option) => option.value));
  for (const input of leafInputs(root)) input.checked = selected.has(input.dataset.treeLeaf ?? "");
  paintParents(root);
}

export function mountTree(context: WidgetContext): () => void {
  const select = context.control;
  if (!(select instanceof HTMLSelectElement) || !select.multiple) throw new TypeError("Missing multiple select");
  const root = context.host.querySelector("[data-tree]");
  if (!(root instanceof HTMLElement)) throw new TypeError("Missing tree");

  const paintDisabled = () => {
    const disabled = disabledWithoutVisibility(select);
    for (const control of root.querySelectorAll("input, button")) {
      if (control instanceof HTMLInputElement || control instanceof HTMLButtonElement) control.disabled = disabled;
    }
  };
  const paint = () => {
    paintFromSelect(select, root);
    paintDisabled();
  };
  let mixedParent = false;
  const onPointerDown = (event: Event) => {
    const target = event.target;
    mixedParent = target instanceof HTMLInputElement && target.hasAttribute("data-tree-parent") && target.indeterminate;
  };
  const onChange = (event: Event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || target.type !== "checkbox") return;
    if (select.disabled) return;
    if (target.hasAttribute("data-tree-parent")) {
      const item = target.closest(".jdf-tree-item");
      if (!(item instanceof HTMLElement)) return;
      const enable = mixedParent || target.checked;
      mixedParent = false;
      for (const input of parentInputs(item)) input.checked = enable;
    }
    syncSelect(select, root);
    paintParents(root);
    context.notifyChange();
  };
  const onClick = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const toggle = target.closest("[data-tree-toggle]");
    if (!(toggle instanceof HTMLButtonElement)) return;
    const item = toggle.closest(".jdf-tree-item");
    const children = item?.querySelector(":scope > .jdf-tree-children");
    if (!(children instanceof HTMLElement)) return;
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open));
    children.hidden = !open;
  };
  const onReset = () => setTimeout(paint, 0);
  root.addEventListener("pointerdown", onPointerDown);
  root.addEventListener("change", onChange);
  root.addEventListener("click", onClick);
  select.addEventListener("input", paint);
  context.form.addEventListener("reset", onReset);
  paint();
  return () => {
    root.removeEventListener("pointerdown", onPointerDown);
    root.removeEventListener("change", onChange);
    root.removeEventListener("click", onClick);
    select.removeEventListener("input", paint);
    context.form.removeEventListener("reset", onReset);
  };
}
