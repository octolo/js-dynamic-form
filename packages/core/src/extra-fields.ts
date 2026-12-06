import type { AutocompleteField, DateRangeValue, FieldOption, FieldPeriod, FieldView, FormattedTextField, FormWidget, OtpField, TemplateContext, WidgetContext } from "./types.ts";
import { escapeHtml } from "./text.ts";
import { canonicalFormat, displayFormat, formatCaret, formatUnit, textFormat } from "./format.ts";

function fieldText(value: unknown): string {
  return value == null ? "" : String(value);
}

function autocompleteField(field: TemplateContext["field"]): AutocompleteField | undefined {
  if (!field || !("appearance" in field) || field.appearance !== "autocomplete") return undefined;
  if (field.inputType === "text" || field.inputType === "search") return field;
  return undefined;
}

function otpField(field: TemplateContext["field"]): OtpField | undefined {
  if (!field || !("appearance" in field) || field.appearance !== "otp" || field.inputType !== "text") return undefined;
  return field;
}

function formattedField(field: TemplateContext["field"]): FormattedTextField | undefined {
  if (!field || !("format" in field) || !field.format) return undefined;
  if (field.inputType === "text" || field.inputType === "tel") return field;
  if (field.inputType === "number" && (field.format === "currency" || field.format === "percent")) return field;
  return undefined;
}

type IntervalKind = "date" | "time" | "datetime-local";

const INTERVAL_COPY: Record<IntervalKind, { order: string; missing: string }> = {
  date: {
    order: "La date de fin doit suivre la date de début.",
    missing: "Les deux dates sont requises."
  },
  time: {
    order: "L'heure de fin doit suivre l'heure de début.",
    missing: "Les deux heures sont requises."
  },
  "datetime-local": {
    order: "La fin doit suivre le début.",
    missing: "Les deux dates et heures sont requises."
  }
};

const START_MISSING = "La date de début est requise.";

function dateRangeValue(value: unknown): DateRangeValue {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { start: null, end: null };
  const record = value as { start?: unknown; end?: unknown };
  return {
    start: typeof record.start === "string" && record.start ? record.start : null,
    end: typeof record.end === "string" && record.end ? record.end : null
  };
}

export function activePeriod(field: { period?: unknown } | null | undefined): FieldPeriod | undefined {
  if (!field) return undefined;
  const period = field.period;
  if (period == null || period === false) return undefined;
  if (period === true) return {};
  if (typeof period === "object" && !Array.isArray(period)) return period as FieldPeriod;
  return undefined;
}

function periodStartRequired(field: FieldView, period: FieldPeriod): boolean {
  if (period.required === true) return true;
  if (period.required === false) return false;
  return Boolean(field.required);
}

function intervalKind(field: TemplateContext["field"]): IntervalKind | undefined {
  if (field?.inputType === "date-range") return "date";
  if (field?.inputType === "time-range") return "time";
  if (field?.inputType === "datetime-range") return "datetime-local";
  return undefined;
}

function intervalBound(field: TemplateContext["field"], key: "min" | "max"): string {
  if (field?.inputType !== "date-range" && field?.inputType !== "time-range" && field?.inputType !== "datetime-range") return "";
  const value = field[key];
  return value == null ? "" : String(value);
}

interface IntervalBox {
  kind: IntervalKind;
  value: DateRangeValue;
  min: string;
  max: string;
  disabled: boolean;
  readonly?: boolean;
  hiddenAttributes: string;
  period?: boolean;
}

function renderIntervalBox(box: IntervalBox): string {
  const dateRange = box.kind === "date";
  const classes = `${dateRange ? "jdf-date-range jdf-interval" : "jdf-interval"}${box.period ? " jdf-period" : ""}`;
  const host = `${dateRange ? " data-date-range" : ""} data-interval="${box.kind}"${box.period ? " data-period data-optional-end" : ""}`;
  const hiddenClass = dateRange ? "jdf-date-range-value jdf-interval-value" : "jdf-interval-value";
  const hiddenAttr = box.period
    ? " data-period-value"
    : dateRange ? " data-date-range-value data-interval-value" : " data-interval-value";
  const min = escapeHtml(box.min);
  const max = escapeHtml(box.max);
  const disabled = box.disabled ? " disabled" : "";
  const readonly = box.readonly ? " readonly" : "";
  const value = escapeHtml(JSON.stringify(box.value));
  return `<span class="${classes}"${host} data-min="${min}" data-max="${max}"><input class="${hiddenClass}" type="text"${box.hiddenAttributes}${hiddenAttr} value="${value}" tabindex="-1"><input type="${box.kind}" data-widget-ui data-range-start aria-label="Début" value="${escapeHtml(box.value.start ?? "")}" min="${min}" max="${max}"${disabled}${readonly}><input type="${box.kind}" data-widget-ui data-range-end aria-label="Fin" value="${escapeHtml(box.value.end ?? "")}" min="${min}" max="${max}"${disabled}${readonly}></span>`;
}

function renderInterval(context: TemplateContext): string {
  const field = context.field;
  const kind = intervalKind(field) ?? "date";
  return renderIntervalBox({
    kind,
    value: dateRangeValue(field?.value),
    min: intervalBound(field, "min"),
    max: intervalBound(field, "max"),
    disabled: Boolean(field?.disabled),
    hiddenAttributes: context.attributes ?? ""
  });
}

export function renderFieldPeriod(field: FieldView): string {
  const period = activePeriod(field);
  if (!period) return "";
  const required = periodStartRequired(field, period) ? " required" : "";
  const disabled = field.disabled ? " disabled" : "";
  return renderIntervalBox({
    kind: "date",
    value: dateRangeValue(period),
    min: period.min ?? "",
    max: period.max ?? "",
    disabled: Boolean(field.disabled),
    readonly: Boolean(field.readonly),
    hiddenAttributes: `${required}${disabled}`,
    period: true
  });
}

function bindReset(form: HTMLFormElement, sync: () => void, prepare?: () => void): () => void {
  let timer = 0;
  let active = true;
  const onReset = () => {
    prepare?.();
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (active) sync();
    }, 0);
  };
  form.addEventListener("reset", onReset);
  return () => {
    active = false;
    window.clearTimeout(timer);
    form.removeEventListener("reset", onReset);
  };
}

function intervalCopy(kind: string | undefined): { order: string; missing: string } {
  if (kind === "time" || kind === "datetime-local" || kind === "date") return INTERVAL_COPY[kind];
  return INTERVAL_COPY.date;
}

function commitInterval(root: HTMLElement, notify: boolean, announce: () => void): void {
  const hidden = root.querySelector("[data-interval-value], [data-period-value]");
  const start = root.querySelector("[data-range-start]");
  const end = root.querySelector("[data-range-end]");
  if (!(hidden instanceof HTMLInputElement) || !(start instanceof HTMLInputElement) || !(end instanceof HTMLInputElement)) return;
  const value = { start: start.value || null, end: end.value || null };
  const min = root.dataset.min || "";
  const max = root.dataset.max || "";
  start.min = min;
  start.max = value.end && (!max || value.end < max) ? value.end : max;
  end.min = value.start && (!min || value.start > min) ? value.start : min;
  end.max = max;
  hidden.value = JSON.stringify(value);
  const optionalEnd = root.hasAttribute("data-optional-end");
  const missing = hidden.required && (optionalEnd ? !value.start : (!value.start || !value.end));
  const endWithoutStart = optionalEnd && !value.start && Boolean(value.end);
  const order = Boolean(value.start && value.end && value.start > value.end);
  const copy = intervalCopy(root.dataset.interval);
  const message = order
    ? copy.order
    : endWithoutStart || (optionalEnd && missing) ? START_MISSING : missing ? copy.missing : "";
  hidden.setCustomValidity(message);
  if (notify) announce();
}

function attachInterval(root: HTMLElement, form: HTMLFormElement, announce: () => void): () => void {
  let syncing = false;
  const update = (notify: boolean) => {
    if (syncing) return;
    syncing = true;
    try {
      commitInterval(root, notify, announce);
    } finally {
      syncing = false;
    }
  };
  update(false);
  const onEdit = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element) || target.hasAttribute("data-interval-value") || target.hasAttribute("data-period-value")) return;
    update(true);
  };
  const releaseReset = bindReset(form, () => update(false));
  root.addEventListener("input", onEdit);
  root.addEventListener("change", onEdit);
  return () => {
    releaseReset();
    root.removeEventListener("input", onEdit);
    root.removeEventListener("change", onEdit);
  };
}

function mountInterval(context: WidgetContext): () => void {
  const root = context.host.querySelector("[data-interval]:not([data-period])");
  if (!(root instanceof HTMLElement)) return () => undefined;
  return attachInterval(root, context.form, () => context.notifyChange());
}

const periodCleanups = new WeakMap<HTMLElement, () => void>();

function periodHosts(root: ParentNode): HTMLElement[] {
  const hosts: HTMLElement[] = [];
  if (root instanceof HTMLElement && root.matches("[data-period]")) hosts.push(root);
  for (const host of root.querySelectorAll("[data-period]")) {
    if (host instanceof HTMLElement) hosts.push(host);
  }
  return hosts;
}

export function mountPeriods(form: HTMLFormElement, root: ParentNode = form): void {
  for (const host of periodHosts(root)) {
    if (periodCleanups.has(host)) continue;
    periodCleanups.set(host, attachInterval(host, form, () => {
      host.querySelector("[data-period-value]")?.dispatchEvent(new Event("input", { bubbles: true }));
    }));
  }
}

export function releasePeriods(root: ParentNode): void {
  for (const host of periodHosts(root)) {
    periodCleanups.get(host)?.();
    periodCleanups.delete(host);
  }
}

function otpLength(field: TemplateContext["field"]): number {
  const text = otpField(field);
  const value = typeof text?.length === "number" ? text.length : 6;
  return Math.min(8, Math.max(4, Math.trunc(value)));
}

function renderOtp(context: TemplateContext): string {
  const field = context.field;
  const length = otpLength(field);
  const mode = otpField(field)?.mode === "text" ? "text" : "numeric";
  const value = fieldText(field?.value).slice(0, length);
  const inputMode = mode === "numeric" ? "numeric" : "text";
  const boxes = Array.from({ length }, (_, index) => `<input class="jdf-otp-box" data-widget-ui data-otp-box inputmode="${inputMode}" maxlength="1" autocomplete="one-time-code" aria-label="Caractère ${index + 1}" value="${escapeHtml(value[index] ?? "")}">`).join("");
  return `<span class="jdf-otp" data-otp data-otp-length="${length}" data-otp-mode="${mode}">${boxes}<input class="jdf-otp-native"${context.attributes ?? ""} maxlength="${length}" inputmode="${inputMode}" autocomplete="one-time-code"></span>`;
}

function otpBoxes(root: HTMLElement): HTMLInputElement[] {
  return [...root.querySelectorAll("[data-otp-box]")].filter((item): item is HTMLInputElement => item instanceof HTMLInputElement);
}

function otpNative(root: HTMLElement): HTMLInputElement | null {
  const native = root.querySelector(".jdf-otp-native");
  return native instanceof HTMLInputElement ? native : null;
}

function syncOtp(root: HTMLElement, notify: () => void): void {
  const native = otpNative(root);
  if (!native) return;
  native.value = otpBoxes(root).map(box => box.value).join("");
  notify();
}

function paintOtp(root: HTMLElement): void {
  const native = otpNative(root);
  if (!native) return;
  otpBoxes(root).forEach((box, index) => {
    box.value = native.value[index] ?? "";
  });
}

function mountOtp(context: WidgetContext): () => void {
  const root = context.host.querySelector("[data-otp]");
  if (!(root instanceof HTMLElement)) return () => undefined;
  const numeric = root.dataset.otpMode !== "text";
  const onInput = (event: Event) => {
    const box = event.target;
    if (!(box instanceof HTMLInputElement) || !box.hasAttribute("data-otp-box")) return;
    const raw = numeric ? box.value.replace(/\D/g, "") : box.value;
    box.value = raw.slice(-1);
    const boxes = otpBoxes(root);
    const index = boxes.indexOf(box);
    if (box.value && boxes[index + 1]) boxes[index + 1]?.focus();
    syncOtp(root, () => context.notifyChange());
  };
  const onKeydown = (event: KeyboardEvent) => {
    const box = event.target;
    if (!(box instanceof HTMLInputElement) || !box.hasAttribute("data-otp-box")) return;
    const boxes = otpBoxes(root);
    const index = boxes.indexOf(box);
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const next = boxes[index + (event.key === "ArrowRight" ? 1 : -1)];
      if (!next) return;
      event.preventDefault();
      next.focus();
      return;
    }
    if (event.key !== "Backspace" || box.value) return;
    const previous = boxes[index - 1];
    if (!previous) return;
    previous.value = "";
    previous.focus();
    syncOtp(root, () => context.notifyChange());
  };
  const onPaste = (event: ClipboardEvent) => {
    const box = event.target;
    if (!(box instanceof HTMLInputElement) || !box.hasAttribute("data-otp-box")) return;
    event.preventDefault();
    const text = event.clipboardData?.getData("text") ?? "";
    const chars = (numeric ? text.replace(/\D/g, "") : text).slice(0, Number(root.dataset.otpLength) || 6);
    const boxes = otpBoxes(root);
    const start = Math.max(0, boxes.indexOf(box));
    boxes.forEach((item, index) => {
      if (index >= start) item.value = chars[index - start] ?? "";
    });
    (boxes[Math.min(boxes.length - 1, start + chars.length)] ?? box).focus();
    syncOtp(root, () => context.notifyChange());
  };
  const releaseReset = bindReset(context.form, () => paintOtp(root));
  root.addEventListener("input", onInput);
  root.addEventListener("keydown", onKeydown);
  root.addEventListener("paste", onPaste);
  return () => {
    releaseReset();
    root.removeEventListener("input", onInput);
    root.removeEventListener("keydown", onKeydown);
    root.removeEventListener("paste", onPaste);
  };
}

function optionList(field: TemplateContext["field"]): FieldOption[] {
  return autocompleteField(field)?.options ?? [];
}

function renderAutocomplete(context: TemplateContext): string {
  const field = context.field;
  const free = autocompleteField(field)?.freeValue ? "true" : "false";
  const listId = `jdf-ac-${escapeHtml(field?.name || "field")}-${Math.random().toString(36).slice(2, 8)}`;
  return `<span class="jdf-autocomplete" data-autocomplete data-free-value="${free}" data-options="${escapeHtml(JSON.stringify(optionList(field)))}"><input type="${escapeHtml(field?.inputType || "text")}" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${listId}" autocomplete="off" data-empty-null="true"${context.attributes ?? ""}><span class="jdf-autocomplete-options" id="${listId}" role="listbox" hidden></span></span>`;
}

function autocompleteOptions(root: HTMLElement): FieldOption[] {
  try {
    const parsed = JSON.parse(root.dataset.options || "[]") as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is FieldOption => !!item && typeof item === "object" && "value" in item) : [];
  } catch {
    return [];
  }
}

function paintAutocomplete(root: HTMLElement, input: HTMLInputElement, active: number): void {
  const list = root.querySelector(".jdf-autocomplete-options");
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
  list.hidden = !open;
  input.setAttribute("aria-expanded", open ? "true" : "false");
  root.dataset.activeIndex = String(open ? active : -1);
}

function closeAutocomplete(root: HTMLElement, input: HTMLInputElement): void {
  const list = root.querySelector(".jdf-autocomplete-options");
  if (list instanceof HTMLElement) {
    list.replaceChildren();
    list.hidden = true;
  }
  input.setAttribute("aria-expanded", "false");
  root.dataset.activeIndex = "-1";
}

function mountAutocomplete(context: WidgetContext): () => void {
  const root = context.host.querySelector("[data-autocomplete]");
  const input = root?.querySelector("input");
  if (!(root instanceof HTMLElement) || !(input instanceof HTMLInputElement)) return () => undefined;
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
    const list = root.querySelector(".jdf-autocomplete-options");
    const buttons = list instanceof HTMLElement ? [...list.querySelectorAll("button")] : [];
    const activeIndex = Number(root.dataset.activeIndex ?? -1);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = event.key === "ArrowDown" ? activeIndex + 1 : activeIndex - 1;
      paintAutocomplete(root, input, buttons.length ? (next + buttons.length) % buttons.length : 0);
    } else if (event.key === "Enter" && buttons.length) {
      const chosen = buttons[Math.max(activeIndex, 0)];
      if (!(chosen instanceof HTMLButtonElement)) return;
      event.preventDefault();
      choose(chosen.dataset.value || "");
    } else if (event.key === "Escape") paintAutocomplete(root, input, -1);
  };
  const onClick = (event: Event) => {
    const button = event.target instanceof Element ? event.target.closest("button") : null;
    if (button instanceof HTMLButtonElement && root.contains(button)) choose(button.dataset.value || "");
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
  return () => {
    active = false;
    blurGeneration += 1;
    window.clearTimeout(blurTimer);
    releaseReset();
    input.removeEventListener("input", onInput);
    input.removeEventListener("keydown", onKeydown);
    input.removeEventListener("blur", onBlur);
    root.removeEventListener("click", onClick);
  };
}

function renderFormat(context: TemplateContext): string {
  const field = formattedField(context.field);
  const format = textFormat(field?.format);
  const currency = field?.currency || "EUR";
  const input = `<input type="${escapeHtml(context.field?.inputType || "text")}" data-format="${format ?? ""}" data-currency="${escapeHtml(currency)}"${context.attributes ?? ""}>`;
  const unit = format ? formatUnit(format, currency) : undefined;
  if (!unit) return input;
  const side = field?.unitPosition === "left" ? "start" : field?.unitPosition === "right" ? "end" : unit.side;
  return `<span class="jdf-unit jdf-unit-${side}">${input}<span class="jdf-unit-mark">${escapeHtml(unit.symbol)}</span></span>`;
}

function mountFormat(context: WidgetContext): () => void {
  const input = context.control instanceof HTMLInputElement ? context.control : context.host.querySelector("[data-format]");
  if (!(input instanceof HTMLInputElement)) return () => undefined;
  const format = textFormat(input.dataset.format);
  if (!format) return () => undefined;
  const nativeNumber = input.type === "number";
  const paint = (caret: number | null) => {
    const canonical = canonicalFormat(format, input.value);
    input.dataset.canonical = canonical;
    if (nativeNumber) return;
    const next = displayFormat(format, canonical);
    const previous = input.value;
    if (next === previous) return;
    input.value = next;
    if (caret == null) return;
    const position = formatCaret(format, previous, next, caret);
    input.setSelectionRange(position, position);
  };
  paint(null);
  const onInput = () => paint(input.selectionStart);
  const releaseReset = bindReset(context.form, () => paint(null));
  input.addEventListener("input", onInput);
  input.addEventListener("change", onInput);
  return () => {
    releaseReset();
    input.removeEventListener("input", onInput);
    input.removeEventListener("change", onInput);
  };
}

export const dateRangeWidget: FormWidget = { render: renderInterval, mount: mountInterval };
export const otpWidget: FormWidget = { render: renderOtp, mount: mountOtp };
export const autocompleteWidget: FormWidget = { render: renderAutocomplete, mount: mountAutocomplete };
export const formatWidget: FormWidget = { render: renderFormat, mount: mountFormat };

export function readDateRangeValue(element: Element): DateRangeValue | undefined {
  const input = element.querySelector(":scope [data-interval-value]");
  if (!(input instanceof HTMLInputElement)) return undefined;
  try {
    return dateRangeValue(JSON.parse(input.value));
  } catch {
    return { start: null, end: null };
  }
}

export function readPeriodValue(element: Element): DateRangeValue | undefined {
  const input = element.querySelector(":scope [data-period-value]");
  if (!(input instanceof HTMLInputElement)) return undefined;
  try {
    return dateRangeValue(JSON.parse(input.value));
  } catch {
    return { start: null, end: null };
  }
}

export function readFormattedValue(input: HTMLInputElement): string | undefined {
  return input.hasAttribute("data-format") ? input.dataset.canonical ?? "" : undefined;
}
