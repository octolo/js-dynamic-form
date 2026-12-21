import type { WidgetContext } from "./types.ts";
import { controlsOf } from "./dom.ts";
import { errorState, formStates, type FormState } from "./validation.ts";

function widgetHosts(root: ParentNode): HTMLElement[] {
  const hosts: HTMLElement[] = [];
  if (root instanceof HTMLElement && root.hasAttribute("data-widget")) hosts.push(root);
  for (const host of root.querySelectorAll("[data-widget]")) {
    if (host instanceof HTMLElement) hosts.push(host);
  }
  return hosts;
}

function releaseWidget(state: FormState, host: HTMLElement): void {
  state.cleanups.get(host)?.();
  state.cleanups.delete(host);
  state.mounted.delete(host);
}

export function releaseWidgets(form: HTMLFormElement, root: ParentNode = form): void {
  const state = formStates.get(form);
  if (!state) return;
  for (const host of widgetHosts(root)) releaseWidget(state, host);
}

function widgetControl(host: HTMLElement) {
  return controlsOf(host).find(candidate =>
    !candidate.hasAttribute("data-widget-ui")
    && !candidate.hasAttribute("data-select-api-search")
    && !candidate.hasAttribute("data-field-service")
    && !candidate.hasAttribute("data-period-value")
  ) ?? null;
}

function widgetField(fields: FormState["widgetFields"], rawField: string | undefined) {
  const fieldIndex = rawField == null ? Number.NaN : Number(rawField);
  const field = Number.isInteger(fieldIndex) && fieldIndex >= 0 ? fields[fieldIndex] : undefined;
  if (!field) throw new TypeError(`Missing widget field ${rawField ?? ""}`.trim());
  return field;
}

export function mountWidgets(form: HTMLFormElement, root: ParentNode = form): void {
  const state = errorState(form);
  for (const host of widgetHosts(root)) {
    if (state.mounted.has(host)) continue;
    const name = host.dataset.widget ?? "";
    const widget = state.widgets[name];
    if (!widget) throw new TypeError(`Missing widget ${name}`);
    const control = widgetControl(host);
    const field = widgetField(state.widgetFields, host.dataset.widgetField);
    const context: WidgetContext = {
      field,
      host,
      form,
      control,
      notifyChange() {
        control?.dispatchEvent(new Event("change", { bubbles: true }));
      }
    };
    state.mounted.add(host);
    const cleanup = widget.mount(context);
    if (cleanup) state.cleanups.set(host, cleanup);
  }
}
