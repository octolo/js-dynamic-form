import type { WidgetContext } from "../types.ts";

function checkboxInput(context: WidgetContext): HTMLInputElement {
  if (!(context.control instanceof HTMLInputElement) || context.control.type !== "checkbox") {
    throw new TypeError("Missing checkbox");
  }
  return context.control;
}

type CheckboxState = "null" | "true" | "false";

function applyCheckboxState(input: HTMLInputElement, state: string): void {
  if (state === "true") {
    input.indeterminate = false;
    input.checked = true;
    input.setAttribute("aria-checked", "true");
    return;
  }
  if (state === "false") {
    input.indeterminate = false;
    input.checked = false;
    input.setAttribute("aria-checked", "false");
    return;
  }
  input.checked = false;
  input.indeterminate = true;
  input.setAttribute("aria-checked", "mixed");
}

function nextTristate(state: CheckboxState): CheckboxState {
  if (state === "null") return "true";
  if (state === "true") return "false";
  return "null";
}

function paintCheckboxLabel(host: HTMLElement, state: CheckboxState): void {
  const text = host.querySelector("[data-checkbox-label]");
  if (!(text instanceof HTMLElement)) return;
  const label = state === "true"
    ? text.dataset.trueLabel
    : state === "false"
      ? text.dataset.falseLabel
      : text.dataset.nullLabel;
  if (label) text.textContent = label;
}

export function mountButton(context: WidgetContext): () => void {
  const input = checkboxInput(context);
  const sync = () => paintCheckboxLabel(context.host, input.checked ? "true" : "false");
  sync();
  const onReset = () => setTimeout(sync, 0);
  input.addEventListener("change", sync);
  context.form.addEventListener("reset", onReset);
  return () => {
    input.removeEventListener("change", sync);
    context.form.removeEventListener("reset", onReset);
  };
}

export function mountSwitch(context: WidgetContext): () => void {
  const input = checkboxInput(context);
  const sync = () => {
    input.indeterminate = false;
    input.setAttribute("aria-checked", input.checked ? "true" : "false");
  };
  sync();
  const onReset = () => setTimeout(sync, 0);
  input.addEventListener("change", sync);
  context.form.addEventListener("reset", onReset);
  return () => {
    input.removeEventListener("change", sync);
    context.form.removeEventListener("reset", onReset);
  };
}

export function mountTristate(context: WidgetContext): () => void {
  const input = checkboxInput(context);
  const initial = context.host.dataset.initialState || "null";
  let state: CheckboxState = initial === "true" || initial === "false" ? initial : "null";
  let fromKeyboard = false;
  const apply = (next: CheckboxState, notify: boolean) => {
    state = next;
    applyCheckboxState(input, state);
    paintCheckboxLabel(context.host, state);
    if (notify) context.notifyChange();
  };
  apply(state, false);
  const restore = () => {
    queueMicrotask(() => applyCheckboxState(input, state));
    setTimeout(() => applyCheckboxState(input, state), 0);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (input.getAttribute("role") === "switch" && (event.key === "ArrowRight" || event.key === "ArrowLeft")) {
      event.preventDefault();
      const order: CheckboxState[] = ["false", "null", "true"];
      const index = Math.max(0, order.indexOf(state));
      const delta = event.key === "ArrowRight" ? 1 : -1;
      apply(order[Math.min(order.length - 1, Math.max(0, index + delta))] ?? state, true);
      restore();
      return;
    }
    if (event.key !== " ") return;
    event.preventDefault();
    fromKeyboard = true;
    apply(nextTristate(state), true);
    restore();
  };
  const onClick = (event: MouseEvent) => {
    event.preventDefault();
    if (fromKeyboard) {
      fromKeyboard = false;
      restore();
      return;
    }
    apply(nextTristate(state), true);
    restore();
  };
  const onChange = () => apply(state, false);
  const onReset = () => {
    setTimeout(() => apply(initial === "true" || initial === "false" ? initial : "null", false), 0);
  };
  input.addEventListener("keydown", onKeyDown);
  input.addEventListener("click", onClick);
  input.addEventListener("change", onChange);
  context.form.addEventListener("reset", onReset);
  return () => {
    input.removeEventListener("keydown", onKeyDown);
    input.removeEventListener("click", onClick);
    input.removeEventListener("change", onChange);
    context.form.removeEventListener("reset", onReset);
  };
}
