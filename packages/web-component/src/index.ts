import {
  clearFormErrors,
  createField,
  destroyForm,
  readForm,
  renderForm,
  setFormErrors,
  validateForm
} from "@octolo/js-dynamic-form";
import type { FieldConfig, FieldInstance, FormConfig, FormErrorAdapter, FormErrors, FormOptions, FormValue, FormValues, ValidationOptions } from "@octolo/js-dynamic-form";

const TAG_NAME = "js-dynamic-form";
const FIELD_TAG_NAME = "js-dynamic-field";

export class JSDynamicFormElement extends HTMLElement {
  #config: FormConfig | undefined = undefined;
  #options: FormOptions | undefined = undefined;
  #form: HTMLFormElement | null = null;

  get config(): FormConfig | undefined {
    return this.#config;
  }

  set config(value: FormConfig | undefined) {
    if (value === this.#config) return;
    this.#config = value;
    this.#render();
  }

  /** Templates, messages and widgets. A new object re-renders the form. */
  get options(): FormOptions | undefined {
    return this.#options;
  }

  set options(value: FormOptions | undefined) {
    if (value === this.#options) return;
    this.#options = value;
    this.#render();
  }

  get values(): FormValues {
    return this.#form ? readForm(this.#form) : {};
  }

  validate(options?: ValidationOptions): boolean {
    if (!this.#form) return false;
    return options ? validateForm(this.#form, options) : validateForm(this.#form);
  }

  setErrors(errors: FormErrors): void;
  setErrors<T>(source: T, adapter: FormErrorAdapter<T>): void;
  setErrors<T>(source: T | FormErrors, adapter?: FormErrorAdapter<T>): void {
    if (!this.#form) return;
    if (adapter) setFormErrors(this.#form, source as T, adapter);
    else setFormErrors(this.#form, source as FormErrors);
  }

  clearErrors(): void {
    if (this.#form) clearFormErrors(this.#form);
  }

  connectedCallback(): void {
    this.#render();
  }

  disconnectedCallback(): void {
    this.#release();
  }

  #render(): void {
    if (!this.isConnected) return;
    this.#release();
    if (!this.#config) return;
    const form = this.#options ? renderForm(this, this.#config, this.#options) : renderForm(this, this.#config);
    form.addEventListener("input", this.#emitChange);
    form.addEventListener("change", this.#emitChange);
    form.addEventListener("click", this.#emitChange);
    form.addEventListener("submit", this.#emitSubmit);
    this.#form = form;
  }

  #release(): void {
    const form = this.#form;
    if (!form) return;
    form.removeEventListener("input", this.#emitChange);
    form.removeEventListener("change", this.#emitChange);
    form.removeEventListener("click", this.#emitChange);
    form.removeEventListener("submit", this.#emitSubmit);
    this.#form = null;
    destroyForm(form);
  }

  #emitChange = (): void => {
    this.dispatchEvent(new CustomEvent<FormValues>("formchange", {
      detail: this.values,
      bubbles: true
    }));
  };

  #emitSubmit = (event: Event): void => {
    event.preventDefault();
    this.dispatchEvent(new CustomEvent<FormValues>("formsubmit", {
      detail: this.values,
      bubbles: true,
      cancelable: true
    }));
  };
}

export interface JSDynamicFormElement {
  config: FormConfig | undefined;
  options: FormOptions | undefined;
  values: FormValues;
  validate(options?: ValidationOptions): boolean;
  setErrors(errors: FormErrors): void;
  setErrors<T>(source: T, adapter: FormErrorAdapter<T>): void;
  clearErrors(): void;
}

const fieldTypes = new Set([
  "text", "email", "search", "tel", "url", "password", "number", "range", "date",
  "datetime-local", "month", "week", "time", "date-range", "time-range",
  "datetime-range", "calendar", "timezone", "language", "color", "file", "hidden", "radio", "checkbox", "select",
  "selectapi", "address", "textarea", "button", "submit", "reset", "trigger", "image"
]);

function isFieldConfig(value: Record<string, unknown>): value is Record<string, unknown> & FieldConfig {
  if (value.type !== "field" || typeof value.name !== "string" || typeof value.inputType !== "string" || !fieldTypes.has(value.inputType)) {
    return false;
  }
  if (value.inputType === "address" && typeof value.url !== "string") return false;
  if (value.inputType === "text" && value.appearance === "otp" && value.length != null && typeof value.length !== "number") return false;
  if ((value.inputType === "text" || value.inputType === "tel") && value.format != null
    && !["phone", "currency", "percent", "iban"].includes(String(value.format))) return false;
  return true;
}

function resolveField(field: FieldConfig): FieldConfig {
  const config: Record<string, unknown> = { ...field };
  if (typeof config.name !== "string" || typeof config.inputType !== "string" || !fieldTypes.has(config.inputType)) {
    throw new TypeError("js-dynamic-field requires a valid input type and name");
  }
  config.type = "field";
  if (!isFieldConfig(config)) throw new TypeError("js-dynamic-field requires a valid field configuration");
  return config;
}

export class JSDynamicFieldElement extends HTMLElement {
  #field: FieldConfig | undefined = undefined;
  #resolved: FieldConfig | undefined = undefined;
  #formOptions: FormOptions | undefined = undefined;
  #instance: FieldInstance | null = null;

  get field(): FieldConfig | undefined {
    return this.#field;
  }

  set field(value: FieldConfig | undefined) {
    if (value === this.#field) return;
    const resolved = value ? resolveField(value) : undefined;
    this.#field = value;
    this.#resolved = resolved;
    this.#render();
  }

  /** Templates, messages and widgets for this field. A new object re-renders it. */
  get formOptions(): FormOptions | undefined {
    return this.#formOptions;
  }

  set formOptions(value: FormOptions | undefined) {
    if (value === this.#formOptions) return;
    this.#formOptions = value;
    this.#render();
  }

  /** Current value of the primary control, or null when the field is absent. */
  get value(): FormValue | null {
    const name = this.#instance?.control?.name;
    if (!this.#instance || !name) return null;
    return readForm(this.#instance.element)[name] ?? null;
  }

  connectedCallback(): void {
    this.#render();
  }

  disconnectedCallback(): void {
    this.#release();
  }

  #render(): void {
    if (!this.isConnected) return;
    this.#release();
    if (!this.#resolved) return;
    const instance = this.#formOptions ? createField(this.#resolved, this.#formOptions) : createField(this.#resolved);
    instance.mount(this);
    instance.element.addEventListener("input", this.#emitChange);
    instance.element.addEventListener("change", this.#emitChange);
    this.#instance = instance;
  }

  #release(): void {
    const instance = this.#instance;
    if (!instance) return;
    instance.element.removeEventListener("input", this.#emitChange);
    instance.element.removeEventListener("change", this.#emitChange);
    this.#instance = null;
    instance.destroy();
  }

  #emitChange = (): void => {
    this.dispatchEvent(new CustomEvent<FormValue | null>("fieldchange", {
      detail: this.value,
      bubbles: true
    }));
  };
}

export interface JSDynamicFieldElement {
  field: FieldConfig | undefined;
  formOptions: FormOptions | undefined;
  value: FormValue | null;
}

if (typeof customElements !== "undefined" && !customElements.get(TAG_NAME)) {
  customElements.define(TAG_NAME, JSDynamicFormElement);
}

if (typeof customElements !== "undefined" && !customElements.get(FIELD_TAG_NAME)) {
  customElements.define(FIELD_TAG_NAME, JSDynamicFieldElement);
}
