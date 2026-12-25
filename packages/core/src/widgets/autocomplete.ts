import type { AutocompleteField, FieldOption, FormWidget, TemplateContext, WidgetContext } from "../types.ts";
import { widgetSlots } from "../markup.ts";
import { escapeHtml } from "../text.ts";
import { closePanel, destroyPanel, mountPanel, openPanel } from "../panels.ts";
import { bindReset } from "./reset.ts";

function fieldText(value: unknown): string {
  return value == null ? "" : String(value);
}

function autocompleteField(field: TemplateContext["field"]): AutocompleteField | undefined {
  if (!field || !("appearance" in field) || field.appearance !== "autocomplete") return undefined;
  if (field.inputType === "text" || field.inputType === "search") return field;
  return undefined;
}

function optionList(field: TemplateContext["field"]): FieldOption[] {
  return autocompleteField(field)?.options ?? [];
}

function renderAutocomplete(context: TemplateContext): string {
  const field = context.field;
  const free = autocompleteField(field)?.freeValue ? "true" : "false";
  const listId = `jdf-ac-${escapeHtml(field?.name || "field")}-${Math.random().toString(36).slice(2, 8)}`;
  const slots = context.renderServiceSlots ? widgetSlots(context.renderServiceSlots) : undefined;
  const frame = slots ? " jdf-control-frame" : "";
  return `<span class="jdf-autocomplete${frame}" data-autocomplete data-free-value="${free}" data-options="${escapeHtml(JSON.stringify(optionList(field)))}">${slots?.left ?? ""}<input type="${escapeHtml(field?.inputType || "text")}" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${listId}" autocomplete="off" data-empty-null="true"${context.attributes ?? ""}>${slots?.right ?? ""}<span class="jdf-autocomplete-options" id="${listId}" role="listbox" hidden></span></span>`;
}

function autocompleteOptions(root: HTMLElement): FieldOption[] {
  try {
    const parsed = JSON.parse(root.dataset.options || "[]") as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is FieldOption => !!item && typeof item === "object" && "value" in item) : [];
  } catch {
    return [];
  }
}

function autocompleteList(root: HTMLElement): HTMLElement | null {
  const local = root.querySelector(".jdf-autocomplete-options");
  if (local instanceof HTMLElement) return local;
  const ids = (root.querySelector("input")?.getAttribute("aria-controls") ?? "").split(/\s+/).filter(Boolean);
  for (const id of ids) {
    const hosted = root.ownerDocument.getElementById(id);
    if (!(hosted instanceof HTMLElement)) continue;
    if (hosted.classList.contains("jdf-autocomplete-options")) return hosted;
    const nested = hosted.querySelector(".jdf-autocomplete-options");
    if (nested instanceof HTMLElement) return nested;
  }
  return null;
}

function paintAutocomplete(root: HTMLElement, input: HTMLInputElement, active: number): void {
  const list = autocompleteList(root);
  if (!(list instanceof HTMLElement)) return;
  const query = input.value.trim().toLowerCase();
  const matches = autocompleteOptions(root).filter(option => {
    const label = fieldText(option.label ?? option.value).toLowerCase();
    return !query || label.includes(query) || fieldText(option.value).toLowerCase().includes(query);
  }).slice(0, 8);
  list.replaceChildren();
  matches.forEach((option, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("role", "option");
    button.dataset.value = fieldText(option.value);
    if (index === active) button.setAttribute("aria-selected", "true");
    button.textContent = fieldText(option.label ?? option.value);
    list.append(button);
  });
  const open = matches.length > 0;
  if (open) openPanel(list);
  else closePanel(list);
  input.setAttribute("aria-expanded", open ? "true" : "false");
  root.dataset.activeIndex = String(open ? active : -1);
}

function closeAutocomplete(root: HTMLElement, input: HTMLInputElement): void {
  const list = autocompleteList(root);
  if (list instanceof HTMLElement) {
    list.replaceChildren();
    closePanel(list);
  }
  input.setAttribute("aria-expanded", "false");
  root.dataset.activeIndex = "-1";
}

function handleAutocompleteKey(
  event: KeyboardEvent,
  root: HTMLElement,
  input: HTMLInputElement,
  choose: (value: string) => void
): void {
  const list = autocompleteList(root);
  const buttons = list instanceof HTMLElement ? [...list.querySelectorAll("button")] : [];
  const activeIndex = Number(root.dataset.activeIndex ?? -1);
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const next = event.key === "ArrowDown" ? activeIndex + 1 : activeIndex - 1;
    paintAutocomplete(root, input, buttons.length ? (next + buttons.length) % buttons.length : 0);
    return;
  }
  if (event.key === "Enter" && buttons.length) {
    const chosen = buttons[Math.max(activeIndex, 0)];
    if (!(chosen instanceof HTMLButtonElement)) return;
    event.preventDefault();
    choose(chosen.dataset.value || "");
    return;
  }
  if (event.key === "Escape") paintAutocomplete(root, input, -1);
}

function mountAutocomplete(context: WidgetContext): () => void {
  const root = context.host.querySelector("[data-autocomplete]");
  const input = root?.querySelector("input");
  if (!(root instanceof HTMLElement) || !(input instanceof HTMLInputElement)) return () => undefined;
  const list = root.querySelector(".jdf-autocomplete-options");
  if (list instanceof HTMLElement) mountPanel(list, "Suggestions", root, input);
  let blurTimer = 0;
  let blurGeneration = 0;
  let active = true;
  const choose = (value: string) => {
    input.value = value;
    paintAutocomplete(root, input, -1);
    context.notifyChange();
  };
  const onInput = () => paintAutocomplete(root, input, 0);
  const onKeydown = (event: KeyboardEvent) => {
    handleAutocompleteKey(event, root, input, choose);
  };
  const onClick = (event: Event) => {
    const button = event.target instanceof Element ? event.target.closest("button[role='option']") : null;
    if (button instanceof HTMLButtonElement) choose(button.dataset.value || "");
  };
  const onBlur = () => {
    window.clearTimeout(blurTimer);
    const generation = blurGeneration;
    blurTimer = window.setTimeout(() => {
      if (!active || generation !== blurGeneration) return;
      const known = autocompleteOptions(root).some(option => fieldText(option.value) === input.value);
      if (root.dataset.freeValue !== "true" && input.value && !known) {
        input.value = "";
        context.notifyChange();
      }
      closeAutocomplete(root, input);
    }, 120);
  };
  const releaseReset = bindReset(context.form, () => closeAutocomplete(root, input), () => {
    blurGeneration += 1;
    window.clearTimeout(blurTimer);
  });
  input.addEventListener("input", onInput);
  input.addEventListener("keydown", onKeydown);
  input.addEventListener("blur", onBlur);
  root.addEventListener("click", onClick);
  if (list instanceof HTMLElement) list.addEventListener("mousedown", onClick);
  return () => {
    active = false;
    blurGeneration += 1;
    window.clearTimeout(blurTimer);
    releaseReset();
    input.removeEventListener("input", onInput);
    input.removeEventListener("keydown", onKeydown);
    input.removeEventListener("blur", onBlur);
    root.removeEventListener("click", onClick);
    if (list instanceof HTMLElement) {
      list.removeEventListener("mousedown", onClick);
      destroyPanel(list);
    }
  };
}

export const autocompleteWidget: FormWidget = { render: renderAutocomplete, mount: mountAutocomplete };
