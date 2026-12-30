import type { FieldConfig, FormConfig, FormErrorAdapter, FormErrors, FormMessages, FormOptions, FormWidget, ValidationOptions } from "./types.ts";
import { builtInWidgets } from "./widgets/registry.ts";
import { isFormControl, controlsOf, type FormControl } from "./dom.ts";
import { globalMessages, globalWidgets } from "./config.ts";
import { assignMessages, messageAttributeName, type MessageKey } from "./messages.ts";
import { findNamedField, readAddressElement, readFieldElement, readPrimaryFieldElement } from "./read.ts";
import { readOwn } from "./path.ts";

interface NormalizedErrors {
  form: string[];
  fields: Map<string, string[]>;
}

export interface FormState {
  showBuiltIn: boolean;
  summary: string;
  messages: Partial<FormMessages>;
  signature: string;
  external: NormalizedErrors;
  widgets: Record<string, FormWidget>;
  widgetFields: FieldConfig[];
  mounted: WeakSet<HTMLElement>;
  cleanups: WeakMap<HTMLElement, () => void>;
}

interface BannerRow {
  message: string;
  input?: FormControl;
  label?: string;
}

const builtInMessages: Partial<Record<MessageKey, string>> = {
  valueMissing: "Ce champ est obligatoire.",
  typeMismatch: "La valeur n’est pas valide.",
  emailMismatch: "L’adresse e-mail n’est pas valide.",
  urlMismatch: "L’adresse web n’est pas valide.",
  patternMismatch: "Le format n’est pas valide.",
  tooShort: "La valeur est trop courte.",
  tooLong: "La valeur est trop longue.",
  rangeUnderflow: "La valeur est inférieure au minimum.",
  rangeOverflow: "La valeur est supérieure au maximum.",
  stepMismatch: "La valeur n’est pas un pas autorisé.",
  badInput: "La valeur n’est pas valide.",
  sameAsMismatch: "La valeur doit être identique."
};

const SKIP_INPUT_TYPES = new Set(["button", "submit", "reset", "image", "hidden"]);
export const formStates = new WeakMap<HTMLFormElement, FormState>();
let formNumber = 0;

export function errorState(form: HTMLFormElement): FormState {
  let state = formStates.get(form);
  if (state) return state;
  state = {
    showBuiltIn: false,
    summary: "",
    messages: {},
    signature: "",
    external: { form: [], fields: new Map<string, string[]>() },
    widgets: {},
    widgetFields: [],
    mounted: new WeakSet<HTMLElement>(),
    cleanups: new WeakMap<HTMLElement, () => void>()
  };
  formStates.set(form, state);
  return state;
}

export function rememberForm(form: HTMLFormElement, config: FormConfig, options: FormOptions): void {
  const state = errorState(form);
  const messages = { ...copyMessages(config.messages), ...copyMessages(options.messages) };
  state.summary = messages.summary || "";
  delete messages.summary;
  state.messages = messages;
  state.widgets = { ...builtInWidgets, ...globalWidgets, ...options.widgets };
}

function copyMessages(source: Partial<FormMessages> | undefined): Partial<FormMessages> {
  const copy: Partial<FormMessages> = {};
  assignMessages(copy, source);
  return copy;
}

function asMessages(value: unknown): string[] {
  if (value == null || value === false) return [];
  const list = Array.isArray(value) ? value : [value];
  return list.map(item => String(item).trim()).filter(Boolean);
}

function normalizeErrors(errors?: FormErrors): NormalizedErrors {
  const fields = new Map<string, string[]>();
  const source = errors?.fields;
  if (source && typeof source === "object") {
    for (const name of Object.keys(source)) {
      const messages = asMessages(readOwn(source, name));
      if (messages.length) fields.set(name, messages);
    }
  }
  return { form: asMessages(errors?.form), fields };
}

function validMessages(value: unknown): value is string | readonly string[] {
  return typeof value === "string" || (Array.isArray(value) && value.every(item => typeof item === "string"));
}

function isFormErrors(value: unknown): value is FormErrors {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  if (Object.keys(value).some(key => key !== "form" && key !== "fields")) return false;
  const form = readOwn(value, "form");
  const fields = readOwn(value, "fields");
  if (form !== undefined && !validMessages(form)) return false;
  if (fields === undefined) return true;
  if (!fields || typeof fields !== "object" || Array.isArray(fields)) return false;
  return Object.values(fields).every(validMessages);
}

function configuredMessage(state: FormState, key: MessageKey): string {
  const local = readOwn(state.messages, key);
  if (typeof local === "string" && local) return local;
  const globalMessage = readOwn(globalMessages, key);
  if (typeof globalMessage === "string" && globalMessage) return globalMessage;
  return "";
}

function customMessage(input: FormControl, key: MessageKey): string {
  const direct = input.getAttribute(messageAttributeName(key));
  if (direct) return direct;
  if (key !== "typeMismatch") return "";
  if (input.type === "email") return input.getAttribute(messageAttributeName("emailMismatch")) || "";
  if (input.type === "url") return input.getAttribute(messageAttributeName("urlMismatch")) || "";
  return "";
}

function limitMessage(key: MessageKey, input: FormControl): string {
  if (input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) {
    if (key === "tooShort" && input.minLength > 0) return `Saisissez au moins ${input.minLength} caractères.`;
    if (key === "tooLong" && input.maxLength > 0) return `Saisissez au plus ${input.maxLength} caractères.`;
  }
  if (input instanceof HTMLInputElement) {
    if (key === "rangeUnderflow" && input.min !== "") return `La valeur minimale est ${input.min}.`;
    if (key === "rangeOverflow" && input.max !== "") return `La valeur maximale est ${input.max}.`;
  }
  return "";
}

function typeMessage(state: FormState, input: FormControl): string {
  if (input.type === "email") return configuredMessage(state, "emailMismatch") || builtInMessages.emailMismatch || "";
  if (input.type === "url") return configuredMessage(state, "urlMismatch") || builtInMessages.urlMismatch || "";
  return "";
}

function messageFor(state: FormState, input: FormControl, key: MessageKey): string {
  const custom = customMessage(input, key);
  if (custom) return custom;
  const configured = configuredMessage(state, key);
  if (configured) return configured;
  if (key === "typeMismatch") return typeMessage(state, input) || builtInMessages.typeMismatch || "";
  const fallback = readOwn(builtInMessages, key);
  return limitMessage(key, input) || (typeof fallback === "string" ? fallback : "");
}

function skipsControl(input: FormControl | null | undefined): boolean {
  return !input || input.disabled || SKIP_INPUT_TYPES.has(input.type);
}

function isEmptyValue(input: FormControl): boolean {
  if (input instanceof HTMLInputElement && input.type === "checkbox") return !input.checked;
  if (input instanceof HTMLInputElement && input.type === "file") {
    const files = input.files;
    if (!files) throw new TypeError("Missing files");
    return files.length === 0;
  }
  if (input instanceof HTMLSelectElement && input.multiple) return input.selectedOptions.length === 0;
  return String(input.value ?? "").trim() === "";
}

function lengthKey(input: FormControl): MessageKey | "" {
  if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) return "";
  if (input.minLength > 0 && input.value.length < input.minLength) return "tooShort";
  if (input.maxLength > 0 && input.value.length > input.maxLength) return "tooLong";
  return "";
}

function numberBound(input: FormControl): MessageKey | "" {
  if (!(input instanceof HTMLInputElement)) return "";
  if (input.type !== "number" && input.type !== "range") return "";
  const value = Number(input.value);
  if (!Number.isFinite(value)) return "";
  if (input.min !== "" && value < Number(input.min)) return "rangeUnderflow";
  if (input.max !== "" && value > Number(input.max)) return "rangeOverflow";
  return "";
}

function failingKey(input: FormControl): MessageKey | "" {
  if (input.validity?.badInput) return "badInput";
  if (isEmptyValue(input)) return input.required ? "valueMissing" : "";
  if (input.validity?.typeMismatch) return "typeMismatch";
  if (input.validity?.patternMismatch) return "patternMismatch";
  return lengthKey(input) || numberBound(input) || rangeKey(input);
}

function rangeKey(input: FormControl): MessageKey | "" {
  if (input.validity?.rangeUnderflow) return "rangeUnderflow";
  if (input.validity?.rangeOverflow) return "rangeOverflow";
  if (input.validity?.stepMismatch) return "stepMismatch";
  return "";
}

function controlsNamed(form: HTMLFormElement, name: string): FormControl[] {
  const named: FormControl[] = [];
  for (const element of form.elements) {
    if (isFormControl(element) && element.name === name) named.push(element);
  }
  return named;
}

function addFieldMessage(fields: Map<string, string[]>, name: string, message: string): void {
  if (!message) return;
  const list = fields.get(name) ?? [];
  if (!list.includes(message)) list.push(message);
  fields.set(name, list);
}

function collectRadioError(form: HTMLFormElement, state: FormState, fields: Map<string, string[]>, input: FormControl, seen: Set<string>): void {
  if (seen.has(input.name)) return;
  seen.add(input.name);
  const group = controlsNamed(form, input.name);
  const required = group.some(control => control.required);
  if (!required || group.some(control => control instanceof HTMLInputElement && control.checked)) return;
  addFieldMessage(fields, input.name, messageFor(state, input, "valueMissing"));
}

function collectControlError(state: FormState, fields: Map<string, string[]>, input: FormControl): void {
  const key = failingKey(input);
  if (key) addFieldMessage(fields, input.name, messageFor(state, input, key));
}

function collectAddressError(state: FormState, fields: Map<string, string[]>, input: FormControl): boolean {
  if (!(input instanceof HTMLInputElement) || !input.hasAttribute("data-address-value")) return false;
  if (input.disabled) return true;
  const host = input.closest('[data-widget="address"]');
  if (!(host instanceof HTMLElement)) return true;
  const required = host.querySelector("[data-address]")?.getAttribute("data-address-required") === "true";
  if (required && readAddressElement(host) === null) {
    addFieldMessage(fields, input.name, messageFor(state, input, "valueMissing"));
  }
  return true;
}

function collectDateRangeError(fields: Map<string, string[]>, input: FormControl): boolean {
  if (!(input instanceof HTMLInputElement)) return false;
  if (!input.hasAttribute("data-interval-value") && !input.hasAttribute("data-period-value")) return false;
  if (!input.disabled && input.validationMessage) addFieldMessage(fields, input.name, input.validationMessage);
  return true;
}

/** Errors that the phone and list pickers set on their own value. */
function collectPickerError(fields: Map<string, string[]>, input: FormControl): boolean {
  if (!(input instanceof HTMLInputElement)) return false;
  const listed = input.hasAttribute("data-picker-value") && input.validity.customError;
  if (input.dataset.format !== "phone" && !listed) return false;
  if (input.disabled || !input.validationMessage) return false;
  addFieldMessage(fields, input.name, input.validationMessage);
  return true;
}

function sameFormValue(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (left == null || right == null) return false;
  if (typeof left === "object" || typeof right === "object") return JSON.stringify(left) === JSON.stringify(right);
  return String(left) === String(right);
}

function primaryControl(host: HTMLElement): FormControl | null {
  return controlsOf(host).find(control =>
    !control.hasAttribute("data-widget-ui")
    && !control.hasAttribute("data-select-api-search")
    && !control.hasAttribute("data-field-service")
    && !control.hasAttribute("data-period-value")
  ) ?? null;
}

function collectSameAs(form: HTMLFormElement, state: FormState, fields: Map<string, string[]>): void {
  for (const host of form.querySelectorAll("[data-same-as]")) {
    if (!(host instanceof HTMLElement) || host.closest("[data-jdf-hidden]")) continue;
    const otherName = host.dataset.sameAs;
    if (!otherName) continue;
    const other = findNamedField(host, otherName);
    if (!(other instanceof HTMLElement) || other.closest("[data-jdf-hidden]")) continue;
    if (sameFormValue(readFieldElement(host), readFieldElement(other))) continue;
    const input = primaryControl(host);
    if (!input || input.disabled) continue;
    addFieldMessage(fields, input.name, messageFor(state, input, "sameAsMismatch"));
  }
}

function collectControlOrRadio(
  form: HTMLFormElement,
  state: FormState,
  fields: Map<string, string[]>,
  input: FormControl,
  seen: Set<string>
): void {
  if (input instanceof HTMLInputElement && input.type === "radio") collectRadioError(form, state, fields, input, seen);
  else collectControlError(state, fields, input);
}

function escapedName(name: string): string {
  return typeof CSS !== "undefined" && typeof CSS.escape === "function"
    ? CSS.escape(name)
    : name.replace(/(["\\])/g, "\\$1");
}

function repeatableHost(form: HTMLFormElement, name: string): HTMLElement | null {
  const host = form.querySelector(`[data-repeatable-field="${escapedName(name)}"]`);
  return host instanceof HTMLElement ? host : null;
}

function itemHasValue(item: Element): boolean {
  try {
    const value = readPrimaryFieldElement(item);
    if (typeof value === "string") return value.trim() !== "";
    if (typeof value === "boolean") return value;
    if (value == null) return false;
    if (Array.isArray(value)) return value.length > 0;
    return true;
  } catch {
    return false;
  }
}

function collectRepeatableRequired(form: HTMLFormElement, state: FormState, fields: Map<string, string[]>): void {
  for (const host of form.querySelectorAll("[data-repeatable-field][data-required]")) {
    if (!(host instanceof HTMLElement) || host.closest("[data-jdf-hidden]") || host.hasAttribute("data-disabled")) continue;
    const name = host.dataset.repeatableField;
    if (!name) continue;
    const items = [...host.querySelectorAll(":scope > [data-repeatable-field-items] > [data-repeatable-field-item]")];
    if (items.some(itemHasValue)) continue;
    if (items.length > 0) continue;
    addFieldMessage(fields, name, configuredMessage(state, "valueMissing") || builtInMessages.valueMissing || "");
  }
}

function collectBuiltIn(form: HTMLFormElement, state: FormState): NormalizedErrors {
  const fields = new Map<string, string[]>();
  const seen = new Set<string>();
  for (const input of controlsOf(form)) {
    if (input.closest("[data-jdf-hidden]")) continue;
    if (input.hasAttribute("data-widget-ui")) continue;
    if (collectAddressError(state, fields, input)) continue;
    if (collectDateRangeError(fields, input)) continue;
    if (skipsControl(input)) continue;
    if (collectPickerError(fields, input)) continue;
    collectControlOrRadio(form, state, fields, input, seen);
  }
  collectSameAs(form, state, fields);
  collectRepeatableRequired(form, state, fields);
  return { form: [], fields };
}

function mergeErrorLists(builtIn: NormalizedErrors, external: NormalizedErrors): NormalizedErrors {
  const fields = new Map<string, string[]>();
  for (const source of [builtIn, external]) {
    for (const [name, messages] of source.fields) {
      for (const message of messages) addFieldMessage(fields, name, message);
    }
  }
  return { form: [...builtIn.form, ...external.form], fields };
}

function currentErrors(form: HTMLFormElement): NormalizedErrors {
  const state = errorState(form);
  const builtIn = state.showBuiltIn ? collectBuiltIn(form, state) : { form: [], fields: new Map<string, string[]>() };
  return mergeErrorLists(builtIn, state.external);
}

function errorSignature(errors: NormalizedErrors): string {
  const fieldPart = [...errors.fields].map(([name, messages]) => `${name}=${messages.join("\n")}`).join("\n");
  return `${errors.form.join("\n")}\n${fieldPart}`;
}

function ensureFormId(form: HTMLFormElement): string {
  if (!form.id) form.id = `jdf-form-${++formNumber}`;
  return form.id;
}

function slug(value: unknown): string {
  return String(value).replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-|-$/g, "") || "field";
}

export function ensureErrorUi(form: HTMLFormElement): void {
  ensureFormId(form);
  if (!form.querySelector(":scope > [data-form-errors]")) {
    const banner = document.createElement("div");
    banner.className = "jdf-form-errors";
    banner.hidden = true;
    banner.dataset.formErrors = "";
    banner.setAttribute("aria-live", "assertive");
    form.prepend(banner);
  }
  for (const host of form.querySelectorAll("[data-repeatable-field-item], [data-repeatable-field], [data-field]")) {
    if (!(host instanceof HTMLElement) || host.querySelector(":scope > [data-field-error]")) continue;
    const slot = document.createElement("div");
    slot.className = "jdf-field-error";
    slot.hidden = true;
    slot.dataset.fieldError = "";
    host.append(slot);
  }
}

function clearPresentedErrors(form: HTMLFormElement): void {
  const errorIds = new Set([...form.querySelectorAll("[data-field-error]")].map(slot => slot.id).filter(Boolean));
  for (const host of form.querySelectorAll(".jdf-invalid")) host.classList.remove("jdf-invalid");
  for (const slot of form.querySelectorAll("[data-field-error]")) {
    if (!(slot instanceof HTMLElement)) continue;
    slot.hidden = true;
    slot.replaceChildren();
  }
  for (const control of form.querySelectorAll("[aria-invalid]")) {
    control.removeAttribute("aria-invalid");
    const descriptions = (control.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(id => id && !errorIds.has(id));
    if (descriptions.length) control.setAttribute("aria-describedby", descriptions.join(" "));
    else control.removeAttribute("aria-describedby");
  }
  for (const mark of form.querySelectorAll(".jdf-error-mark")) mark.remove();
}

function visibleLabelText(element: Element | null): string {
  if (!element) return "";
  const copy = element.cloneNode(true);
  if (!(copy instanceof Element)) return "";
  for (const node of copy.querySelectorAll(".jdf-tooltip, .jdf-tooltip-trigger, .jdf-attribution-trigger, .jdf-required")) node.remove();
  return copy.textContent?.replace(/\s+/g, " ").trim() ?? "";
}

function labelFrom(element: Element | null): string {
  if (!element) return "";
  const legend = element.querySelector(":scope > legend");
  const legendText = visibleLabelText(legend);
  if (legendText) return legendText;
  const label = element.querySelector(":scope > label");
  const labelled = label?.querySelector(":scope > .jdf-labelled");
  if (labelled) return visibleLabelText(labelled);
  const text = [...(label?.childNodes ?? [])].find((node): node is Text => node instanceof Text && node.textContent.trim() !== "");
  if (text?.textContent.trim()) return text.textContent.trim();
  const marked = label?.querySelector(":scope > span");
  if (marked) return visibleLabelText(marked);
  const caption = element.querySelector(":scope > .jdf-trigger-frame .jdf-field-label, :scope > .jdf-field-label, :scope > .jdf-combined > .jdf-combined-label");
  return visibleLabelText(caption);
}

function fieldLabel(input: FormControl): string {
  const item = input.closest("[data-repeatable-field-item]");
  const source = item ? input.closest("[data-repeatable-field]") : input.closest("[data-field]");
  const label = labelFrom(source) || input.getAttribute("aria-label") || input.name;
  if (!item) return label;
  const parent = item.parentElement;
  if (!parent) throw new TypeError("Missing repeatable item parent");
  const index = [...parent.children].indexOf(item) + 1;
  return `${label} (${index})`;
}

function assignControlIds(form: HTMLFormElement, controls: FormControl[]): void {
  const first = controls[0];
  if (!first) return;
  const base = `${form.id}-field-${slug(first.name)}`;
  controls.forEach((control, index) => {
    if (!control.id) control.id = index === 0 ? base : `${base}-${index}`;
  });
}

function paintFieldError(form: HTMLFormElement, name: string, messages: readonly string[]): FormControl | null {
  const controls = controlsNamed(form, name).filter(element =>
    !SKIP_INPUT_TYPES.has(element.type) || element.hasAttribute("data-address-value")
  );
  const input = controls[0];
  const host = input?.closest("[data-repeatable-field-item], [data-field]") ?? repeatableHost(form, name);
  const slot = host?.querySelector(":scope > [data-field-error]");
  if (!(host instanceof HTMLElement) || !(slot instanceof HTMLElement)) return null;
  host.classList.add("jdf-invalid");
  if (slot.hidden) slot.id = `${form.id}-error-${slug(name)}`;
  slot.hidden = false;
  for (const message of messages) {
    const line = document.createElement("p");
    line.textContent = message;
    slot.append(line);
  }
  assignControlIds(form, controls);
  let surface: FormControl | null = null;
  for (const control of controls) {
    markInvalid(control, slot.id);
    mirrorSelectApiValidity(control, slot.id);
    mirrorCompositeValidity(control, slot.id);
    if (control.hasAttribute("data-address-value")) {
      const search = control.closest("[data-address]")?.querySelector("[data-address-search]");
      if (search instanceof HTMLInputElement) {
        if (!search.id) search.id = `${form.id}-field-${slug(name)}-address`;
        markInvalid(search, slot.id);
        surface = search;
      }
    }
    showErrorMark(control);
  }
  return surface ?? input ?? null;
}

const UNMARKED_INPUT_TYPES = new Set(["checkbox", "radio", "hidden", "range", "color", "button", "submit", "reset", "image"]);

function markInvalid(control: HTMLElement, descriptionId: string): void {
  control.setAttribute("aria-invalid", "true");
  const descriptions = (control.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
  if (!descriptions.includes(descriptionId)) control.setAttribute("aria-describedby", [...descriptions, descriptionId].join(" "));
}

function mirrorSelectApiValidity(control: FormControl, descriptionId: string): void {
  const host = control.closest("[data-select-api]");
  if (!(host instanceof HTMLElement)) return;
  const surface = host.dataset.appearance === "tags"
    ? host.querySelector("[data-select-api-search]")
    : host.querySelector("[data-select-api-toggle]");
  if (!(surface instanceof HTMLElement) || surface === control) return;
  markInvalid(surface, descriptionId);
}

function mirrorCompositeValidity(control: FormControl, descriptionId: string): void {
  const host = control.closest("[data-interval], [data-otp]");
  if (!(host instanceof HTMLElement)) return;
  for (const surface of host.querySelectorAll("[data-range-start], [data-range-end], [data-otp-box]")) {
    if (!(surface instanceof HTMLElement) || surface === control) continue;
    markInvalid(surface, descriptionId);
  }
}

function showErrorMark(control: FormControl): void {
  if (UNMARKED_INPUT_TYPES.has(control.type) || control.closest("[data-select-api], [data-interval], [data-otp]")) return;
  const parent = control.parentElement;
  if (!parent || parent.querySelector(":scope > .jdf-error-mark")) return;
  const mark = document.createElement("span");
  mark.className = "jdf-error-mark";
  mark.setAttribute("aria-hidden", "true");
  mark.textContent = "!";
  control.after(mark);
}

function bannerLine(row: BannerRow): HTMLLIElement {
  const item = document.createElement("li");
  const text = document.createElement(row.input ? "a" : "span");
  if (text instanceof HTMLAnchorElement && row.input) text.href = `#${row.input.id}`;
  if (row.label) {
    const name = document.createElement("strong");
    name.textContent = row.label;
    text.append(name, document.createTextNode(` : ${row.message}`));
  } else {
    text.textContent = row.message;
  }
  item.append(text);
  return item;
}

function errorCountLabel(count: number): string {
  return count > 1 ? `${count} erreurs` : `${count} erreur`;
}

function customSummary(form: HTMLFormElement): string {
  const state = errorState(form);
  return state.summary || configuredMessage(state, "summary") || "";
}

function bannerGroup(title: string, rows: readonly BannerRow[]): HTMLDivElement {
  const group = document.createElement("div");
  group.className = "jdf-form-errors-group";
  const heading = document.createElement("p");
  heading.className = "jdf-form-errors-heading";
  const name = document.createElement("span");
  name.textContent = title;
  const count = document.createElement("span");
  count.className = "jdf-form-errors-count";
  count.textContent = String(rows.length);
  heading.append(name, count);
  const list = document.createElement("ul");
  for (const row of rows) list.append(bannerLine(row));
  group.append(heading, list);
  return group;
}

function paintBanner(form: HTMLFormElement, groups: { general: BannerRow[]; fields: BannerRow[] }): void {
  const banner = form.querySelector(":scope > [data-form-errors]");
  if (!(banner instanceof HTMLElement)) throw new TypeError("Missing error banner");
  banner.replaceChildren();
  const total = groups.general.length + groups.fields.length;
  if (!total) {
    banner.hidden = true;
    return;
  }
  const title = document.createElement("p");
  title.className = "jdf-form-errors-title";
  title.textContent = errorCountLabel(total);
  banner.append(title);
  const summary = customSummary(form);
  if (summary) {
    const intro = document.createElement("p");
    intro.textContent = summary;
    banner.append(intro);
  }
  if (groups.general.length) banner.append(bannerGroup("Erreurs générales", groups.general));
  if (groups.fields.length) banner.append(bannerGroup("Champs", groups.fields));
  banner.hidden = false;
}

function presentErrors(form: HTMLFormElement, errors: NormalizedErrors): void {
  ensureErrorUi(form);
  clearPresentedErrors(form);
  const general = errors.form.map(message => ({ message }));
  const fields: BannerRow[] = [];
  for (const [name, messages] of errors.fields) {
    const input = paintFieldError(form, name, messages);
    const group = input ? null : repeatableHost(form, name);
    const label = input ? fieldLabel(input) : (labelFrom(group) || name);
    for (const message of messages) {
      const row: BannerRow = { message, label };
      if (input) row.input = input;
      fields.push(row);
    }
  }
  paintBanner(form, { general, fields });
}

function focusErrors(form: HTMLFormElement, name?: string): void {
  const marked = name ? controlsNamed(form, name)[0] : form.querySelector(".jdf-invalid [aria-invalid='true']");
  const input = marked instanceof HTMLElement
    ? marked
    : form.querySelector(".jdf-invalid input, .jdf-invalid select, .jdf-invalid textarea");
  if (!(input instanceof HTMLElement)) {
    const add = form.querySelector(".jdf-invalid[data-repeatable-field] > [data-repeatable-field-add]");
    if (add instanceof HTMLElement) {
      add.focus();
      return;
    }
  }
  if (input instanceof HTMLElement) {
    const host = input.closest("[data-select-api]");
    const selectApi = host instanceof HTMLElement && host.dataset.appearance === "tags"
      ? host.querySelector("[data-select-api-search]")
      : host?.querySelector("[data-select-api-toggle]");
    const dropzone = input.closest("[data-dropzone]")?.querySelector("[data-dropzone-open]");
    const dual = input.closest("[data-dual-list]")?.querySelector("[data-available-list]");
    const address = input.closest("[data-address]")?.querySelector("[data-address-search]");
    const range = input.closest("[data-interval]")?.querySelector("[data-range-start]");
    const otp = input.closest("[data-otp]")?.querySelector("[data-otp-box]");
    const target = selectApi ?? dropzone ?? dual ?? address ?? range ?? otp ?? input;
    if (target instanceof HTMLElement) target.focus();
    return;
  }
  const banner = form.querySelector(":scope > [data-form-errors]");
  if (!(banner instanceof HTMLElement) || banner.hidden) return;
  banner.tabIndex = -1;
  banner.focus();
}

function hasAnyError(errors: NormalizedErrors): boolean {
  return errors.form.length > 0 || errors.fields.size > 0;
}

export function applyValidation(form: HTMLFormElement, { focus = false }: ValidationOptions = {}): boolean {
  const errors = currentErrors(form);
  const signature = errorSignature(errors);
  const state = errorState(form);
  if (signature !== state.signature) {
    state.signature = signature;
    presentErrors(form, errors);
  }
  if (focus && hasAnyError(errors)) focusErrors(form);
  return !hasAnyError(errors);
}

/**
 * Show external errors, for example a value rejected by the server.
 * `form` is one or more messages for the top of the form.
 * `fields` maps a control name to one or more messages shown under that field.
 * Messages already produced by built-in validation stay visible.
 */
export function setFormErrors(form: HTMLFormElement, errors?: FormErrors): void;
export function setFormErrors<T>(form: HTMLFormElement, source: T, adapter: FormErrorAdapter<T>): void;
export function setFormErrors<T>(form: HTMLFormElement, source: FormErrors | T = {}, adapter?: FormErrorAdapter<T>): void {
  const errors = adapter ? adapter(source as T) : source;
  if (!isFormErrors(errors)) throw new TypeError("Invalid form errors");
  const state = errorState(form);
  state.external = normalizeErrors(errors);
  state.signature = "";
  applyValidation(form);
}

export function clearEditedFieldError(form: HTMLFormElement, target: Element): boolean {
  let control: FormControl | null = isFormControl(target) ? target : null;
  if (control?.hasAttribute("data-widget-ui") || control?.hasAttribute("data-select-api-search")) {
    if (!control.matches("[data-address-search], [data-address-part]")) return false;
    const host = control.closest("[data-repeatable-field-item], [data-field]");
    control = host instanceof HTMLElement ? primaryControl(host) : null;
  }
  if (!control?.name) return false;
  return errorState(form).external.fields.delete(control.name);
}

/** Remove external and built-in errors. */
export function clearFormErrors(form: HTMLFormElement): void {
  const state = errorState(form);
  state.external = normalizeErrors();
  state.showBuiltIn = false;
  state.signature = "";
  applyValidation(form);
}

/**
 * Validate required values, formats, patterns and limits.
 * External errors stay visible. Returns true when nothing needs correction.
 * Pass `{ focus: false }` to keep the current focus.
 */
export function validateForm(form: HTMLFormElement, { focus = true }: ValidationOptions = {}): boolean {
  const state = errorState(form);
  state.showBuiltIn = true;
  state.signature = "";
  return applyValidation(form, { focus });
}

export function validateSubmission(form: HTMLFormElement): boolean {
  const state = errorState(form);
  state.showBuiltIn = true;
  state.signature = "";
  applyValidation(form);
  const builtIn = collectBuiltIn(form, state);
  const valid = !hasAnyError(builtIn);
  if (!valid) focusErrors(form, builtIn.fields.keys().next().value);
  return valid;
}

export function refreshErrors(form: HTMLFormElement): void {
  const state = formStates.get(form);
  if (!state) return;
  const external = state.external;
  if (!state.showBuiltIn && external.form.length === 0 && external.fields.size === 0) return;
  state.signature = "";
  applyValidation(form);
}
