import {
  clearFormErrors,
  destroyForm,
  readForm,
  renderForm,
  setFormErrors,
  validateForm
} from "@octolo/js-dynamic-form";
import type { FormConfig, FormErrorAdapter, FormErrors, FormOptions, FormValues, ValidationOptions } from "@octolo/js-dynamic-form";

const TAG_NAME = "js-dynamic-form";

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

if (typeof customElements !== "undefined" && !customElements.get(TAG_NAME)) {
  customElements.define(TAG_NAME, JSDynamicFormElement);
}
