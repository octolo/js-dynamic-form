"use strict";
var JSDynamicFormElement = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/index.ts
  var index_exports = {};
  __export(index_exports, {
    JSDynamicFormElement: () => JSDynamicFormElement
  });

  // js-dynamic-form-global:@octolo/js-dynamic-form
  var api = globalThis.JSDynamicForm;
  var configureForm = api.configureForm;
  var resetFormConfiguration = api.resetFormConfiguration;
  var contrastColor = api.contrastColor;
  var createSemanticPalette = api.createSemanticPalette;
  var formHTML = api.formHTML;
  var isValidRadius = api.isValidRadius;
  var createField = api.createField;
  var renderForm = api.renderForm;
  var readForm = api.readForm;
  var writeForm = api.writeForm;
  var setFormErrors = api.setFormErrors;
  var clearFormErrors = api.clearFormErrors;
  var validateForm = api.validateForm;
  var destroyForm = api.destroyForm;
  var escapeHtml = api.escapeHtml;

  // src/index.ts
  var TAG_NAME = "js-dynamic-form";
  var JSDynamicFormElement = class extends HTMLElement {
    #config = void 0;
    #options = void 0;
    #form = null;
    get config() {
      return this.#config;
    }
    set config(value) {
      if (value === this.#config) return;
      this.#config = value;
      this.#render();
    }
    /** Templates, messages and widgets. A new object re-renders the form. */
    get options() {
      return this.#options;
    }
    set options(value) {
      if (value === this.#options) return;
      this.#options = value;
      this.#render();
    }
    get values() {
      return this.#form ? readForm(this.#form) : {};
    }
    validate(options) {
      if (!this.#form) return false;
      return options ? validateForm(this.#form, options) : validateForm(this.#form);
    }
    setErrors(source, adapter) {
      if (!this.#form) return;
      if (adapter) setFormErrors(this.#form, source, adapter);
      else setFormErrors(this.#form, source);
    }
    clearErrors() {
      if (this.#form) clearFormErrors(this.#form);
    }
    connectedCallback() {
      this.#render();
    }
    disconnectedCallback() {
      this.#release();
    }
    #render() {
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
    #release() {
      const form = this.#form;
      if (!form) return;
      form.removeEventListener("input", this.#emitChange);
      form.removeEventListener("change", this.#emitChange);
      form.removeEventListener("click", this.#emitChange);
      form.removeEventListener("submit", this.#emitSubmit);
      this.#form = null;
      destroyForm(form);
    }
    #emitChange = () => {
      this.dispatchEvent(new CustomEvent("formchange", {
        detail: this.values,
        bubbles: true
      }));
    };
    #emitSubmit = (event) => {
      event.preventDefault();
      this.dispatchEvent(new CustomEvent("formsubmit", {
        detail: this.values,
        bubbles: true,
        cancelable: true
      }));
    };
  };
  if (typeof customElements !== "undefined" && !customElements.get(TAG_NAME)) {
    customElements.define(TAG_NAME, JSDynamicFormElement);
  }
  return __toCommonJS(index_exports);
})();
