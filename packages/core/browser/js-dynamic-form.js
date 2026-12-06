"use strict";
var JSDynamicForm = (() => {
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
    clearFormErrors: () => clearFormErrors,
    configureForm: () => configureForm,
    contrastColor: () => contrastColor,
    createField: () => createField,
    createSemanticPalette: () => createSemanticPalette,
    destroyForm: () => destroyForm,
    escapeHtml: () => escapeHtml,
    formHTML: () => formHTML,
    isValidRadius: () => isValidRadius,
    readForm: () => readForm,
    renderForm: () => renderForm,
    resetFormConfiguration: () => resetFormConfiguration,
    setFormErrors: () => setFormErrors,
    validateForm: () => validateForm,
    writeForm: () => writeForm2
  });

  // src/colors.ts
  function parseHexColor(value) {
    const hex = value.trim().replace(/^#/, "");
    const normalized = hex.length === 3 ? [...hex].map((character) => character + character).join("") : hex;
    if (!/^[0-9a-f]{6}$/i.test(normalized)) {
      throw new TypeError("themeColor must be a three- or six-digit hexadecimal color");
    }
    return [
      Number.parseInt(normalized.slice(0, 2), 16),
      Number.parseInt(normalized.slice(2, 4), 16),
      Number.parseInt(normalized.slice(4, 6), 16)
    ];
  }
  function relativeLuminance([red, green, blue]) {
    const channel = (value) => {
      const normalized = value / 255;
      return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);
  }
  function contrastColor(color) {
    try {
      return relativeLuminance(parseHexColor(color)) > 0.179 ? "#000000" : "#ffffff";
    } catch {
      return "#000000";
    }
  }
  function createSemanticPalette(themeColor) {
    const dark = relativeLuminance(parseHexColor(themeColor)) < 0.35;
    return dark ? {
      "--jdf-success": "#56D364",
      "--jdf-danger": "#FF7B72",
      "--jdf-warning": "#E3B341",
      "--jdf-info": "#79C0FF"
    } : {
      "--jdf-success": "#1A7F37",
      "--jdf-danger": "#CF222E",
      "--jdf-warning": "#9A6700",
      "--jdf-info": "#0969DA"
    };
  }

  // src/text.ts
  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => {
      if (character === "&") return "&amp;";
      if (character === "<") return "&lt;";
      if (character === ">") return "&gt;";
      if (character === '"') return "&quot;";
      return "&#39;";
    });
  }
  function readOwn(object, key) {
    if (!object || typeof key !== "string") return void 0;
    return Object.getOwnPropertyDescriptor(object, key)?.value;
  }
  function pathValue(source, path) {
    if (!path) return source;
    let current = source;
    for (const key of path.split(".")) {
      if (!key) continue;
      if (current == null || typeof current !== "object") return void 0;
      current = readOwn(current, key);
    }
    return current;
  }

  // src/labels.ts
  var LABEL_KEYS = [
    "search",
    "searchCountry",
    "countryPlaceholder",
    "searchAddress",
    "moveUp",
    "moveDown",
    "clear"
  ];
  var defaultLabels = {
    search: "Rechercher",
    searchCountry: "Rechercher un pays",
    countryPlaceholder: "Pays, FR ou +33",
    searchAddress: "Rechercher une adresse",
    moveUp: "Monter",
    moveDown: "Descendre",
    clear: "Effacer"
  };
  function assignLabels(target, source) {
    for (const key of LABEL_KEYS) {
      const value = readOwn(source, key);
      if (typeof value === "string") target[key] = value;
    }
  }
  function resolveLabels(config = {}, options = {}, inherited = {}) {
    const labels = { ...defaultLabels };
    assignLabels(labels, inherited);
    assignLabels(labels, config.labels);
    assignLabels(labels, options.labels);
    return labels;
  }

  // src/messages.ts
  var MESSAGE_KEYS = [
    "summary",
    "valueMissing",
    "typeMismatch",
    "emailMismatch",
    "urlMismatch",
    "patternMismatch",
    "tooShort",
    "tooLong",
    "rangeUnderflow",
    "rangeOverflow",
    "stepMismatch",
    "badInput",
    "sameAsMismatch"
  ];
  function assignMessages(target, source) {
    for (const key of MESSAGE_KEYS) {
      const value = readOwn(source, key);
      if (typeof value === "string") target[key] = value;
    }
  }
  function messageAttributeName(key) {
    const kebab = key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
    return `data-jdf-${kebab}`;
  }

  // src/config.ts
  var globalTemplates = {};
  var globalMessages = {};
  var globalLabels = {};
  var globalWidgets = {};
  function configureForm({ templates = {}, messages = {}, labels = {}, widgets = {} } = {}) {
    globalTemplates = {
      ...globalTemplates,
      ...templates,
      fieldTypes: {
        ...globalTemplates.fieldTypes ?? {},
        ...templates.fieldTypes ?? {}
      }
    };
    globalWidgets = { ...globalWidgets, ...widgets };
    assignMessages(globalMessages, messages);
    assignLabels(globalLabels, labels);
  }
  function resetFormConfiguration() {
    globalTemplates = {};
    globalMessages = {};
    globalLabels = {};
    globalWidgets = {};
  }

  // src/trigger-field.ts
  var observers = /* @__PURE__ */ new WeakMap();
  function triggerLabel(value, fallback) {
    const text = typeof value === "string" ? value.trim() : "";
    return text || fallback;
  }
  function triggerPreviewLines(value) {
    const number = Number.parseInt(String(value ?? ""), 10);
    if (!Number.isFinite(number) || number < 1) return 3;
    return Math.min(number, 12);
  }
  function plainText(value) {
    const withBreaks = value.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<\s*br\s*\/?\s*>/gi, "\n").replace(/<\s*\/\s*(?:p|div|li|h[1-6]|tr|blockquote)\s*>/gi, "\n");
    return withBreaks.replace(/<[^>]*>/g, "").replace(/&amp;/gi, "&").replace(/&nbsp;/gi, " ").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/[ \t]+\n/g, "\n").replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  }
  function lineHeightOf(element) {
    const parsed = Number.parseFloat(getComputedStyle(element).lineHeight);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
    const fontSize = Number.parseFloat(getComputedStyle(element).fontSize);
    return (Number.isFinite(fontSize) ? fontSize : 16) * 1.4;
  }
  function previewOverflows(preview, lines) {
    const width = preview.clientWidth;
    if (width <= 0 || preview.dataset.empty === "true") return false;
    const style = getComputedStyle(preview);
    const probe = document.createElement("span");
    probe.textContent = preview.textContent;
    probe.style.position = "absolute";
    probe.style.visibility = "hidden";
    probe.style.pointerEvents = "none";
    probe.style.boxSizing = "border-box";
    probe.style.display = "block";
    probe.style.width = `${width}px`;
    probe.style.font = style.font;
    probe.style.letterSpacing = style.letterSpacing;
    probe.style.whiteSpace = "pre-wrap";
    probe.style.overflowWrap = "anywhere";
    probe.style.lineHeight = style.lineHeight;
    const host = preview.parentElement ?? preview;
    host.append(probe);
    const full = probe.getBoundingClientRect().height;
    probe.remove();
    return full > lineHeightOf(preview) * lines + 1;
  }
  function syncTriggerField(field) {
    const preview = field.querySelector("[data-trigger-preview]");
    const more = field.querySelector("[data-trigger-more]");
    const input = field.querySelector("[data-trigger-value]");
    const frame = field.querySelector(".jdf-trigger-frame");
    if (!(preview instanceof HTMLElement) || !(more instanceof HTMLButtonElement) || !(input instanceof HTMLInputElement) || !(frame instanceof HTMLElement)) return;
    const text = plainText(input.value);
    const emptyLabel = field.dataset.emptyLabel ?? "";
    const shown = text || emptyLabel;
    if (preview.textContent !== shown) preview.textContent = shown;
    if (text) delete preview.dataset.empty;
    else preview.dataset.empty = "true";
    preview.classList.toggle("jdf-trigger-empty", !text && emptyLabel !== "");
    const lines = triggerPreviewLines(field.dataset.previewLines);
    const overflows = text !== "" && previewOverflows(preview, lines);
    if (!overflows) delete frame.dataset.expanded;
    const expanded = frame.dataset.expanded === "true";
    more.hidden = !overflows;
    more.setAttribute("aria-expanded", expanded ? "true" : "false");
    const moreLabel = field.dataset.moreLabel || "Lire la suite";
    const lessLabel = field.dataset.lessLabel || "R\xE9duire";
    more.textContent = expanded ? lessLabel : moreLabel;
  }
  function syncTriggerFields(root) {
    if (root instanceof HTMLElement && root.matches("[data-trigger-field]")) syncTriggerField(root);
    for (const field of root.querySelectorAll("[data-trigger-field]")) {
      if (field instanceof HTMLElement) syncTriggerField(field);
    }
  }
  function toggleTriggerPreview(button) {
    const frame = button.closest(".jdf-trigger-frame");
    const field = button.closest("[data-trigger-field]");
    if (!(frame instanceof HTMLElement) || !(field instanceof HTMLElement)) return;
    if (frame.dataset.expanded === "true") delete frame.dataset.expanded;
    else frame.dataset.expanded = "true";
    syncTriggerField(field);
  }
  function openTriggerField(opener) {
    if (opener.hasAttribute("disabled")) return;
    const field = opener.closest("[data-trigger-field]");
    if (!(field instanceof HTMLElement)) return;
    const input = field.querySelector("[data-trigger-value]");
    if (!(input instanceof HTMLInputElement) || input.disabled) return;
    opener.dispatchEvent(new CustomEvent("jdf-trigger", {
      bubbles: true,
      composed: true,
      detail: {
        name: field.dataset.field ?? input.name,
        value: input.value
      }
    }));
  }
  function activateTriggerField(target) {
    if (target.closest("[data-trigger-more], .jdf-tooltip-trigger, .jdf-tooltip, .jdf-field-service, [data-repeatable-field-remove], [data-repeatable-field-up], [data-repeatable-field-down]")) return false;
    const frame = target.closest(".jdf-trigger-frame");
    if (!(frame instanceof HTMLElement)) return false;
    const opener = frame.querySelector("[data-trigger-open]");
    if (!(opener instanceof HTMLElement)) return false;
    openTriggerField(opener);
    return true;
  }
  function mountTriggerFields(form) {
    releaseTriggerFields(form);
    syncTriggerFields(form);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => syncTriggerFields(form));
    observer.observe(form);
    observers.set(form, observer);
  }
  function releaseTriggerFields(form) {
    observers.get(form)?.disconnect();
    observers.delete(form);
  }

  // src/dom.ts
  var disabledBeforeHiding = /* @__PURE__ */ new WeakMap();
  function disabledWithoutVisibility(control) {
    return disabledBeforeHiding.get(control) ?? control.disabled;
  }
  function setVisibilityDisabled(control, hidden) {
    if (hidden) {
      if (!disabledBeforeHiding.has(control)) disabledBeforeHiding.set(control, control.disabled);
      control.disabled = true;
    } else if (disabledBeforeHiding.has(control)) {
      control.disabled = disabledBeforeHiding.get(control) === true;
      disabledBeforeHiding.delete(control);
    }
  }
  function isFormControl(value) {
    return value instanceof HTMLInputElement || value instanceof HTMLTextAreaElement || value instanceof HTMLSelectElement;
  }
  function mustElement(root, selector) {
    const found = root.querySelector(selector);
    if (!(found instanceof HTMLElement)) throw new TypeError(`Missing element ${selector}`);
    return found;
  }
  function mustButton(root, selector) {
    const found = root.querySelector(selector);
    if (!(found instanceof HTMLButtonElement)) throw new TypeError(`Missing button ${selector}`);
    return found;
  }
  function controlsOf(root) {
    return [...root.querySelectorAll("input, textarea, select")].filter(isFormControl);
  }
  function childElements(root) {
    return [...root.children].filter((element) => element instanceof HTMLElement);
  }

  // src/html.ts
  function attribute(name, value) {
    if (value === void 0 || value === null) return "";
    return ` ${name}="${escapeHtml(value)}"`;
  }
  function flag(name, enabled) {
    return enabled ? ` ${name}` : "";
  }
  function present(value) {
    return value ? value : void 0;
  }
  function optionalAttribute(name, value) {
    if (value == null || value === "") return "";
    return attribute(name, value);
  }
  function safeColor(value) {
    const color = value?.trim() ?? "";
    if (!color || color.length > 100 || !/^[#(),.%+\-\w\s]+$/.test(color)) return "";
    return color;
  }
  function safeResourceUrl(value) {
    const text = String(value ?? "").trim();
    if (!text || /^[\s\u0000]*(javascript|vbscript):/i.test(text)) return "";
    return text;
  }
  function safeHttpUrl(value) {
    const text = value.trim();
    if (!text) return "";
    try {
      const base = globalThis.location?.href;
      const url = base ? new URL(text, base) : new URL(text);
      return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
    } catch {
      return "";
    }
  }

  // src/format.ts
  var FORMATS = /* @__PURE__ */ new Set(["phone", "currency", "percent", "iban"]);
  function textFormat(value) {
    return value && FORMATS.has(value) ? value : void 0;
  }
  function decimalCanonical(text) {
    const negative = /^\s*-/.test(text);
    const cleaned = text.replace(/[^\d,.-]/g, "");
    const decimalIndex = Math.max(cleaned.lastIndexOf(","), cleaned.lastIndexOf("."));
    const whole = (decimalIndex >= 0 ? cleaned.slice(0, decimalIndex) : cleaned).replace(/\D/g, "");
    const fraction = decimalIndex >= 0 ? cleaned.slice(decimalIndex + 1).replace(/\D/g, "").slice(0, 2) : "";
    if (!whole && !fraction) return "";
    const number = `${whole || "0"}${fraction ? `.${fraction}` : ""}`;
    return negative && number !== "0" ? `-${number}` : number;
  }
  function canonicalFormat(format, text) {
    if (format === "phone") {
      const trimmed = text.trim();
      const prefix = trimmed.startsWith("+") ? "+" : "";
      return prefix + trimmed.replace(/\D/g, "");
    }
    if (format === "currency" || format === "percent") return decimalCanonical(text);
    return text.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  }
  function formatUnit(format, currency = "EUR") {
    if (format !== "currency" && format !== "percent") return void 0;
    const kind = format === "percent" ? "percentSign" : "currency";
    const options = format === "percent" ? { style: "percent", maximumFractionDigits: 0 } : { style: "currency", currency };
    let parts;
    try {
      parts = new Intl.NumberFormat("fr-FR", options).formatToParts(format === "percent" ? 0.12 : 1);
    } catch {
      parts = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).formatToParts(1);
    }
    const symbolIndex = parts.findIndex((part) => part.type === kind);
    const numberIndex = parts.findIndex((part) => part.type === "integer");
    const fallback = format === "percent" ? "%" : "\u20AC";
    return {
      symbol: parts[symbolIndex]?.value || fallback,
      side: symbolIndex >= 0 && numberIndex >= 0 && symbolIndex < numberIndex ? "start" : "end"
    };
  }
  function displayFormat(format, canonical) {
    if (!canonical) return "";
    if (format === "phone") {
      const prefix = canonical.startsWith("+") ? "+" : "";
      const digits = canonical.replace(/\D/g, "");
      return prefix + digits.replace(/(\d{2})(?=\d)/g, "$1 ").trim();
    }
    if (format === "iban") return canonical.replace(/(.{4})(?=.)/g, "$1 ").trim();
    const amount = Number(canonical);
    if (!Number.isFinite(amount)) return canonical;
    if (format === "percent") return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(amount);
    return new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
  }
  function formatCaret(format, previous, next, caret) {
    if (format === "currency" || format === "percent") return next.length;
    const digitsBefore2 = canonicalFormat(format, previous.slice(0, caret)).length;
    let seen = 0;
    for (let index = 0; index < next.length; index += 1) {
      if (canonicalFormat(format, next[index] ?? "").length) seen += 1;
      if (seen >= digitsBefore2) return index + 1;
    }
    return next.length;
  }

  // src/extra-fields.ts
  function fieldText(value) {
    return value == null ? "" : String(value);
  }
  function autocompleteField(field) {
    if (!field || !("appearance" in field) || field.appearance !== "autocomplete") return void 0;
    if (field.inputType === "text" || field.inputType === "search") return field;
    return void 0;
  }
  function otpField(field) {
    if (!field || !("appearance" in field) || field.appearance !== "otp" || field.inputType !== "text") return void 0;
    return field;
  }
  function formattedField(field) {
    if (!field || !("format" in field) || !field.format) return void 0;
    if (field.inputType === "text" || field.inputType === "tel") return field;
    if (field.inputType === "number" && (field.format === "currency" || field.format === "percent")) return field;
    return void 0;
  }
  var INTERVAL_COPY = {
    date: {
      order: "La date de fin doit suivre la date de d\xE9but.",
      missing: "Les deux dates sont requises."
    },
    time: {
      order: "L'heure de fin doit suivre l'heure de d\xE9but.",
      missing: "Les deux heures sont requises."
    },
    "datetime-local": {
      order: "La fin doit suivre le d\xE9but.",
      missing: "Les deux dates et heures sont requises."
    }
  };
  var START_MISSING = "La date de d\xE9but est requise.";
  function dateRangeValue(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return { start: null, end: null };
    const record = value;
    return {
      start: typeof record.start === "string" && record.start ? record.start : null,
      end: typeof record.end === "string" && record.end ? record.end : null
    };
  }
  function activePeriod(field) {
    if (!field) return void 0;
    const period = field.period;
    if (period == null || period === false) return void 0;
    if (period === true) return {};
    if (typeof period === "object" && !Array.isArray(period)) return period;
    return void 0;
  }
  function periodStartRequired(field, period) {
    if (period.required === true) return true;
    if (period.required === false) return false;
    return Boolean(field.required);
  }
  function intervalKind(field) {
    if (field?.inputType === "date-range") return "date";
    if (field?.inputType === "time-range") return "time";
    if (field?.inputType === "datetime-range") return "datetime-local";
    return void 0;
  }
  function intervalBound(field, key) {
    if (field?.inputType !== "date-range" && field?.inputType !== "time-range" && field?.inputType !== "datetime-range") return "";
    const value = field[key];
    return value == null ? "" : String(value);
  }
  function renderIntervalBox(box) {
    const dateRange = box.kind === "date";
    const classes = `${dateRange ? "jdf-date-range jdf-interval" : "jdf-interval"}${box.period ? " jdf-period" : ""}`;
    const host = `${dateRange ? " data-date-range" : ""} data-interval="${box.kind}"${box.period ? " data-period data-optional-end" : ""}`;
    const hiddenClass = dateRange ? "jdf-date-range-value jdf-interval-value" : "jdf-interval-value";
    const hiddenAttr = box.period ? " data-period-value" : dateRange ? " data-date-range-value data-interval-value" : " data-interval-value";
    const min = escapeHtml(box.min);
    const max = escapeHtml(box.max);
    const disabled = box.disabled ? " disabled" : "";
    const readonly = box.readonly ? " readonly" : "";
    const value = escapeHtml(JSON.stringify(box.value));
    return `<span class="${classes}"${host} data-min="${min}" data-max="${max}"><input class="${hiddenClass}" type="text"${box.hiddenAttributes}${hiddenAttr} value="${value}" tabindex="-1"><input type="${box.kind}" data-widget-ui data-range-start aria-label="D\xE9but" value="${escapeHtml(box.value.start ?? "")}" min="${min}" max="${max}"${disabled}${readonly}><input type="${box.kind}" data-widget-ui data-range-end aria-label="Fin" value="${escapeHtml(box.value.end ?? "")}" min="${min}" max="${max}"${disabled}${readonly}></span>`;
  }
  function renderInterval(context) {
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
  function renderFieldPeriod(field) {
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
  function bindReset(form, sync, prepare) {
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
  function intervalCopy(kind) {
    if (kind === "time" || kind === "datetime-local" || kind === "date") return INTERVAL_COPY[kind];
    return INTERVAL_COPY.date;
  }
  function commitInterval(root, notify2, announce) {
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
    const missing = hidden.required && (optionalEnd ? !value.start : !value.start || !value.end);
    const endWithoutStart = optionalEnd && !value.start && Boolean(value.end);
    const order = Boolean(value.start && value.end && value.start > value.end);
    const copy = intervalCopy(root.dataset.interval);
    const message = order ? copy.order : endWithoutStart || optionalEnd && missing ? START_MISSING : missing ? copy.missing : "";
    hidden.setCustomValidity(message);
    if (notify2) announce();
  }
  function attachInterval(root, form, announce) {
    let syncing = false;
    const update = (notify2) => {
      if (syncing) return;
      syncing = true;
      try {
        commitInterval(root, notify2, announce);
      } finally {
        syncing = false;
      }
    };
    update(false);
    const onEdit = (event) => {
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
  function mountInterval(context) {
    const root = context.host.querySelector("[data-interval]:not([data-period])");
    if (!(root instanceof HTMLElement)) return () => void 0;
    return attachInterval(root, context.form, () => context.notifyChange());
  }
  var periodCleanups = /* @__PURE__ */ new WeakMap();
  function periodHosts(root) {
    const hosts = [];
    if (root instanceof HTMLElement && root.matches("[data-period]")) hosts.push(root);
    for (const host of root.querySelectorAll("[data-period]")) {
      if (host instanceof HTMLElement) hosts.push(host);
    }
    return hosts;
  }
  function mountPeriods(form, root = form) {
    for (const host of periodHosts(root)) {
      if (periodCleanups.has(host)) continue;
      periodCleanups.set(host, attachInterval(host, form, () => {
        host.querySelector("[data-period-value]")?.dispatchEvent(new Event("input", { bubbles: true }));
      }));
    }
  }
  function releasePeriods(root) {
    for (const host of periodHosts(root)) {
      periodCleanups.get(host)?.();
      periodCleanups.delete(host);
    }
  }
  function otpLength(field) {
    const text = otpField(field);
    const value = typeof text?.length === "number" ? text.length : 6;
    return Math.min(8, Math.max(4, Math.trunc(value)));
  }
  function renderOtp(context) {
    const field = context.field;
    const length = otpLength(field);
    const mode = otpField(field)?.mode === "text" ? "text" : "numeric";
    const value = fieldText(field?.value).slice(0, length);
    const inputMode = mode === "numeric" ? "numeric" : "text";
    const boxes = Array.from({ length }, (_, index) => `<input class="jdf-otp-box" data-widget-ui data-otp-box inputmode="${inputMode}" maxlength="1" autocomplete="one-time-code" aria-label="Caract\xE8re ${index + 1}" value="${escapeHtml(value[index] ?? "")}">`).join("");
    return `<span class="jdf-otp" data-otp data-otp-length="${length}" data-otp-mode="${mode}">${boxes}<input class="jdf-otp-native"${context.attributes ?? ""} maxlength="${length}" inputmode="${inputMode}" autocomplete="one-time-code"></span>`;
  }
  function otpBoxes(root) {
    return [...root.querySelectorAll("[data-otp-box]")].filter((item) => item instanceof HTMLInputElement);
  }
  function otpNative(root) {
    const native = root.querySelector(".jdf-otp-native");
    return native instanceof HTMLInputElement ? native : null;
  }
  function syncOtp(root, notify2) {
    const native = otpNative(root);
    if (!native) return;
    native.value = otpBoxes(root).map((box) => box.value).join("");
    notify2();
  }
  function paintOtp(root) {
    const native = otpNative(root);
    if (!native) return;
    otpBoxes(root).forEach((box, index) => {
      box.value = native.value[index] ?? "";
    });
  }
  function mountOtp(context) {
    const root = context.host.querySelector("[data-otp]");
    if (!(root instanceof HTMLElement)) return () => void 0;
    const numeric = root.dataset.otpMode !== "text";
    const onInput = (event) => {
      const box = event.target;
      if (!(box instanceof HTMLInputElement) || !box.hasAttribute("data-otp-box")) return;
      const raw = numeric ? box.value.replace(/\D/g, "") : box.value;
      box.value = raw.slice(-1);
      const boxes = otpBoxes(root);
      const index = boxes.indexOf(box);
      if (box.value && boxes[index + 1]) boxes[index + 1]?.focus();
      syncOtp(root, () => context.notifyChange());
    };
    const onKeydown = (event) => {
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
    const onPaste = (event) => {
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
  function optionList(field) {
    return autocompleteField(field)?.options ?? [];
  }
  function renderAutocomplete(context) {
    const field = context.field;
    const free = autocompleteField(field)?.freeValue ? "true" : "false";
    const listId = `jdf-ac-${escapeHtml(field?.name || "field")}-${Math.random().toString(36).slice(2, 8)}`;
    return `<span class="jdf-autocomplete" data-autocomplete data-free-value="${free}" data-options="${escapeHtml(JSON.stringify(optionList(field)))}"><input type="${escapeHtml(field?.inputType || "text")}" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${listId}" autocomplete="off" data-empty-null="true"${context.attributes ?? ""}><span class="jdf-autocomplete-options" id="${listId}" role="listbox" hidden></span></span>`;
  }
  function autocompleteOptions(root) {
    try {
      const parsed = JSON.parse(root.dataset.options || "[]");
      return Array.isArray(parsed) ? parsed.filter((item) => !!item && typeof item === "object" && "value" in item) : [];
    } catch {
      return [];
    }
  }
  function paintAutocomplete(root, input, active) {
    const list = root.querySelector(".jdf-autocomplete-options");
    if (!(list instanceof HTMLElement)) return;
    const query = input.value.trim().toLowerCase();
    const matches2 = autocompleteOptions(root).filter((option) => {
      const label = fieldText(option.label ?? option.value).toLowerCase();
      return !query || label.includes(query) || fieldText(option.value).toLowerCase().includes(query);
    }).slice(0, 8);
    list.replaceChildren();
    matches2.forEach((option, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("role", "option");
      button.dataset.value = fieldText(option.value);
      if (index === active) button.setAttribute("aria-selected", "true");
      button.textContent = fieldText(option.label ?? option.value);
      list.append(button);
    });
    const open = matches2.length > 0;
    list.hidden = !open;
    input.setAttribute("aria-expanded", open ? "true" : "false");
    root.dataset.activeIndex = String(open ? active : -1);
  }
  function closeAutocomplete(root, input) {
    const list = root.querySelector(".jdf-autocomplete-options");
    if (list instanceof HTMLElement) {
      list.replaceChildren();
      list.hidden = true;
    }
    input.setAttribute("aria-expanded", "false");
    root.dataset.activeIndex = "-1";
  }
  function mountAutocomplete(context) {
    const root = context.host.querySelector("[data-autocomplete]");
    const input = root?.querySelector("input");
    if (!(root instanceof HTMLElement) || !(input instanceof HTMLInputElement)) return () => void 0;
    let blurTimer = 0;
    let blurGeneration = 0;
    let active = true;
    const choose = (value) => {
      input.value = value;
      paintAutocomplete(root, input, -1);
      context.notifyChange();
    };
    const onInput = () => paintAutocomplete(root, input, 0);
    const onKeydown = (event) => {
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
    const onClick = (event) => {
      const button = event.target instanceof Element ? event.target.closest("button") : null;
      if (button instanceof HTMLButtonElement && root.contains(button)) choose(button.dataset.value || "");
    };
    const onBlur = () => {
      window.clearTimeout(blurTimer);
      const generation = blurGeneration;
      blurTimer = window.setTimeout(() => {
        if (!active || generation !== blurGeneration) return;
        const known = autocompleteOptions(root).some((option) => fieldText(option.value) === input.value);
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
  function renderFormat(context) {
    const field = formattedField(context.field);
    const format = textFormat(field?.format);
    const currency = field?.currency || "EUR";
    const input = `<input type="${escapeHtml(context.field?.inputType || "text")}" data-format="${format ?? ""}" data-currency="${escapeHtml(currency)}"${context.attributes ?? ""}>`;
    const unit = format ? formatUnit(format, currency) : void 0;
    if (!unit) return input;
    const side = field?.unitPosition === "left" ? "start" : field?.unitPosition === "right" ? "end" : unit.side;
    return `<span class="jdf-unit jdf-unit-${side}">${input}<span class="jdf-unit-mark">${escapeHtml(unit.symbol)}</span></span>`;
  }
  function mountFormat(context) {
    const input = context.control instanceof HTMLInputElement ? context.control : context.host.querySelector("[data-format]");
    if (!(input instanceof HTMLInputElement)) return () => void 0;
    const format = textFormat(input.dataset.format);
    if (!format) return () => void 0;
    const nativeNumber = input.type === "number";
    const paint = (caret) => {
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
  var dateRangeWidget = { render: renderInterval, mount: mountInterval };
  var otpWidget = { render: renderOtp, mount: mountOtp };
  var autocompleteWidget = { render: renderAutocomplete, mount: mountAutocomplete };
  var formatWidget = { render: renderFormat, mount: mountFormat };
  function readDateRangeValue(element) {
    const input = element.querySelector(":scope [data-interval-value]");
    if (!(input instanceof HTMLInputElement)) return void 0;
    try {
      return dateRangeValue(JSON.parse(input.value));
    } catch {
      return { start: null, end: null };
    }
  }
  function readPeriodValue(element) {
    const input = element.querySelector(":scope [data-period-value]");
    if (!(input instanceof HTMLInputElement)) return void 0;
    try {
      return dateRangeValue(JSON.parse(input.value));
    } catch {
      return { start: null, end: null };
    }
  }
  function readFormattedValue(input) {
    return input.hasAttribute("data-format") ? input.dataset.canonical ?? "" : void 0;
  }

  // src/values.ts
  function withPrefix(prefix, name) {
    if (!prefix) return name ?? "undefined";
    return `${prefix}.${name}`;
  }
  function assignFieldNames(host, name) {
    const valueKey = host instanceof HTMLElement ? host.dataset.valueKey : void 0;
    for (const input of controlsOf(host)) {
      if (input.hasAttribute("data-period-value")) {
        assignControlName(input, `${name}.period`);
        continue;
      }
      const service = input.dataset.fieldService;
      if (service) assignControlName(input, `${name}.${service}`);
      else assignControlName(input, valueKey ? `${name}.${valueKey}` : name);
    }
  }
  function nameFields(root, prefix = "") {
    for (const element of childElements(root)) {
      if (element.hasAttribute("data-repeatable-field")) {
        const items = mustElement(element, ":scope > [data-repeatable-field-items]").children;
        [...items].forEach((item, index) => {
          const name = withPrefix(prefix, `${element.dataset.repeatableField}[${index}]`);
          assignFieldNames(item, name);
        });
        continue;
      }
      if (element.dataset.field) {
        assignFieldNames(element, withPrefix(prefix, element.dataset.field));
        continue;
      }
      if (element.dataset.repeater) {
        const items = mustElement(element, ":scope > [data-repeater-items]").children;
        [...items].forEach((item, index) => {
          nameFields(item, withPrefix(prefix, `${element.dataset.repeater}[${index}]`));
        });
        continue;
      }
      if (element.tagName === "FIELDSET" || element.hasAttribute("data-row") || element.hasAttribute("data-row-fields") || element.hasAttribute("data-block")) {
        nameFields(element, prefix);
      }
    }
  }
  function assignControlName(control, name) {
    if (control.hasAttribute("data-select-api-search") || control.hasAttribute("data-widget-ui")) return;
    control.name = name;
  }
  function readAddressElement(element) {
    if (!(element instanceof HTMLElement) || element.dataset.widget !== "address") return void 0;
    const input = element.querySelector("[data-address-value]");
    if (!(input instanceof HTMLInputElement) || !input.value) return null;
    try {
      const value = JSON.parse(input.value);
      if (!value || typeof value !== "object" || Array.isArray(value)) return null;
      const entries = Object.entries(value);
      return entries.some(([, entry]) => String(entry ?? "").trim() !== "") ? value : null;
    } catch {
      return null;
    }
  }
  function readPrimaryFieldElement(element) {
    const address = readAddressElement(element);
    if (address !== void 0) return address;
    if (element instanceof Element) {
      const range = readDateRangeValue(element);
      if (range) {
        const value = emptyValues();
        value.start = range.start;
        value.end = range.end;
        return value;
      }
    }
    const inputs = controlsOf(element).filter(
      (control) => !control.hasAttribute("data-select-api-search") && !control.hasAttribute("data-widget-ui") && !control.hasAttribute("data-field-service") && !control.hasAttribute("data-period-value")
    );
    const input = inputs[0];
    if (!input) throw new TypeError("Missing field control");
    if (input instanceof HTMLInputElement && input.type === "radio") {
      const selected = inputs.find((control) => control instanceof HTMLInputElement && control.checked);
      return selected?.value ?? null;
    }
    if (input instanceof HTMLInputElement && input.type === "checkbox") {
      if (input.indeterminate) return null;
      return input.checked;
    }
    if (input instanceof HTMLSelectElement && input.multiple) {
      return [...input.selectedOptions].map((option) => option.value);
    }
    if (input instanceof HTMLInputElement && input.type === "file") {
      const files = input.files;
      if (!files) throw new TypeError("Missing files");
      return input.multiple ? [...files] : files[0] ?? null;
    }
    if (input instanceof HTMLInputElement) {
      const formatted = readFormattedValue(input);
      if (formatted !== void 0) return formatted;
      if (input.hasAttribute("data-empty-null") && input.value.trim() === "") return null;
    }
    return input.value;
  }
  function hasValue(value) {
    if (value == null) return false;
    if (typeof value === "string") return value !== "";
    if (Array.isArray(value)) return value.some(hasValue);
    if (value instanceof File) return true;
    if (typeof value === "object") return Object.values(value).some(hasValue);
    return true;
  }
  function syncClearActions(root) {
    for (const button of root.querySelectorAll("[data-field-clear]")) {
      if (!(button instanceof HTMLButtonElement)) continue;
      const field = button.closest("[data-repeatable-field-item], [data-field]");
      if (!(field instanceof HTMLElement)) throw new TypeError("Missing clearable field");
      const search = field.querySelector("[data-address-search]");
      button.hidden = !(search instanceof HTMLInputElement && search.value !== "") && !hasValue(readPrimaryFieldElement(field));
    }
  }
  function emptyValues() {
    return /* @__PURE__ */ Object.create(null);
  }
  function fieldSelector(name) {
    const escaped = typeof CSS !== "undefined" && typeof CSS.escape === "function" ? CSS.escape(name) : name.replace(/(["\\])/g, "\\$1");
    return `[data-field="${escaped}"]`;
  }
  function findNamedField(origin, fieldName) {
    const selector = fieldSelector(fieldName);
    const itemSelector = "[data-repeater-item], [data-repeatable-field-item]";
    let current = origin.parentElement;
    while (current) {
      const matches2 = [...current.querySelectorAll(selector)].filter(
        (candidate) => candidate instanceof HTMLElement && candidate !== origin && !origin.contains(candidate) && !candidate.contains(origin)
      );
      if (matches2.length) {
        const scope = origin.closest(itemSelector);
        return matches2.find((candidate) => candidate.closest(itemSelector) === scope) ?? matches2.find((candidate) => candidate.closest(itemSelector) === null) ?? matches2[0] ?? null;
      }
      if (current.tagName === "FORM") break;
      current = current.parentElement;
    }
    return null;
  }
  function readFieldElement(element) {
    const value = readPrimaryFieldElement(element);
    const services = controlsOf(element).filter(
      (control) => control instanceof HTMLInputElement && control.hasAttribute("data-field-service")
    );
    const period = element instanceof Element ? readPeriodValue(element) : void 0;
    if (!services.length && !period) return value;
    const valueKey = element instanceof HTMLElement ? element.dataset.valueKey || "value" : "value";
    const combined = emptyValues();
    combined[valueKey] = value;
    for (const service of services) combined[service.dataset.fieldService ?? "undefined"] = service.checked;
    if (period) {
      combined.start = period.start;
      combined.end = period.end;
    }
    return combined;
  }
  function concealed(element) {
    return Boolean(element.hidden) || element.hasAttribute("data-jdf-hidden");
  }
  function readContainer(container) {
    const values = emptyValues();
    for (const element of childElements(container)) {
      if (concealed(element)) continue;
      if (element.hasAttribute("data-repeatable-field")) {
        const items = mustElement(element, ":scope > [data-repeatable-field-items]").children;
        values[element.dataset.repeatableField ?? "undefined"] = [...items].map((item) => readFieldElement(item));
        continue;
      }
      if (element.dataset.field) {
        values[element.dataset.field] = readFieldElement(element);
        continue;
      }
      if (element.dataset.repeater) {
        const items = mustElement(element, ":scope > [data-repeater-items]").children;
        values[element.dataset.repeater] = [...items].map((item) => readContainer(item));
        continue;
      }
      if (element.tagName === "FIELDSET" || element.hasAttribute("data-row") || element.hasAttribute("data-row-fields") || element.hasAttribute("data-block")) {
        Object.assign(values, readContainer(element));
      }
    }
    return values;
  }

  // src/select-api.ts
  var detailsSerial = 0;
  var selectionDetails = /* @__PURE__ */ new WeakMap();
  function tooltipTextColor(color) {
    return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color) ? contrastColor(color) : "";
  }
  function querySelect(root) {
    const found = root.querySelector("select");
    return found instanceof HTMLSelectElement ? found : null;
  }
  function isTagsField(field) {
    return field?.appearance === "tags";
  }
  function selectedToken(value) {
    if (Array.isArray(value)) {
      const items = value.map((item) => String(item ?? "").trim()).filter(Boolean);
      return items.length ? JSON.stringify(items) : void 0;
    }
    if (typeof value === "string" || typeof value === "number") {
      const text = String(value).trim();
      return text || void 0;
    }
    return void 0;
  }
  function selectedSetFromToken(token) {
    if (!token) return /* @__PURE__ */ new Set();
    if (token.startsWith("[")) {
      try {
        const parsed = JSON.parse(token);
        if (Array.isArray(parsed)) return new Set(parsed.map(apiText).filter(Boolean));
      } catch {
        return /* @__PURE__ */ new Set([token]);
      }
    }
    return /* @__PURE__ */ new Set([token]);
  }
  function localTagOptions(field) {
    if (safeResourceUrl(field.url)) return "";
    const selected = selectedSetFromToken(selectedToken(field.value));
    const seen = /* @__PURE__ */ new Set();
    const markup = (field.options ?? []).map((option) => {
      const value = String(option.value);
      seen.add(value);
      const chosen = option.selected || selected.has(value);
      return `<option value="${escapeHtml(value)}"${chosen ? " selected" : ""}>${escapeHtml(option.label)}</option>`;
    }).join("");
    const extra = [...selected].filter((value) => !seen.has(value)).map(
      (value) => `<option value="${escapeHtml(value)}" selected>${escapeHtml(value)}</option>`
    ).join("");
    return markup + extra;
  }
  function selectApiDataset(field) {
    const tags = isTagsField(field);
    const url = safeResourceUrl(field.url);
    return [
      optionalAttribute("data-url", url),
      optionalAttribute("data-list-path", field.listPath),
      optionalAttribute("data-value-path", field.valuePath),
      optionalAttribute("data-display-path", field.displayPath),
      optionalAttribute("data-hint-path", field.hintPath),
      optionalAttribute("data-option-display", field.optionDisplay === "stacked" ? "stacked" : ""),
      optionalAttribute("data-selected-display", field.selectedDisplay === "stacked" || field.selectedDisplay === "below" ? field.selectedDisplay : ""),
      optionalAttribute("data-search-param", field.search ? field.searchParam : ""),
      optionalAttribute("data-selected", selectedToken(field.value)),
      optionalAttribute("data-placeholder", tags ? field.placeholder : ""),
      optionalAttribute("data-remove-label", tags ? field.removeLabel || "Retirer" : ""),
      optionalAttribute("data-limit", tags && typeof field.limit === "number" && field.limit > 0 ? String(field.limit) : ""),
      tags && field.freeValue ? ` data-free-value="true"` : "",
      tags ? ` data-appearance="tags"` : "",
      tags && !url ? ` data-select-api-state="ready"` : ""
    ].join("");
  }
  function tagColorStyle(field) {
    if (!isTagsField(field)) return "";
    const color = safeColor(field.tagColor);
    if (!color) return "";
    const contrast = tooltipTextColor(color);
    const value = contrast ? `--jdf-tag-color: ${color}; --jdf-tag-contrast: ${contrast}` : `--jdf-tag-color: ${color}`;
    return attribute("style", value);
  }
  function selectApiControl({ field, attributes, labels }) {
    if (!field) return "";
    const placeholder = escapeHtml(field.placeholder || "");
    const label = escapeHtml(field.label || field.name || "Liste");
    const disabled = field.disabled ? " disabled" : "";
    const details = field.selectedDisplay === "below" ? `<span class="jdf-select-api-details" data-select-api-details aria-live="polite" hidden></span>` : "";
    if (isTagsField(field)) {
      const search2 = `<input type="search" data-select-api-search role="combobox" aria-autocomplete="list" aria-expanded="false" placeholder="${placeholder}" autocomplete="off" aria-label="${label}"${disabled}>`;
      const controls2 = `<span class="jdf-tags-control" data-tags-control><span class="jdf-tags" data-select-api-tags></span>${search2}</span><span class="jdf-select-api-panel" data-select-api-panel hidden><span class="jdf-select-api-options" data-select-api-options role="listbox"></span></span>`;
      const body2 = details ? `<span class="jdf-select-api-anchor">${controls2}</span>${details}` : controls2;
      return `<span class="jdf-select-api"${tagColorStyle(field)} data-select-api${selectApiDataset(field)}><select class="jdf-select-api-native"${attributes} tabindex="-1" aria-hidden="true">${localTagOptions(field)}</select>${body2}</span>`;
    }
    const searchLabel = escapeHtml(labels?.search || "Rechercher");
    const search = field.search ? `<input type="search" class="jdf-select-api-panel-search" data-select-api-search placeholder="${searchLabel}" autocomplete="off" aria-label="${searchLabel}">` : "";
    const selectionLabel = field.selectedDisplay === "stacked" || field.selectedDisplay === "below" ? ` data-select-api-label="${label}"` : "";
    const controls = `<button class="jdf-select-api-button" type="button" data-select-api-toggle${selectionLabel} aria-label="${label}" aria-expanded="false"${disabled}><span data-select-api-value>${placeholder}</span><span class="jdf-select-api-caret" aria-hidden="true"></span></button><span class="jdf-select-api-panel" data-select-api-panel hidden>${search}<span class="jdf-select-api-options" data-select-api-options role="listbox"></span></span>`;
    const body = details ? `<span class="jdf-select-api-anchor">${controls}</span>${details}` : controls;
    return `<span class="jdf-select-api" data-select-api${selectApiDataset(field)}><select class="jdf-select-api-native"${attributes} tabindex="-1" aria-hidden="true"><option value="">${placeholder}</option></select>${body}</span>`;
  }
  function apiList(body, path) {
    const text = String(path || "");
    const source = text === "response" || text.startsWith("response.") ? { response: body } : body;
    const list = pathValue(source, text);
    return Array.isArray(list) ? list : [];
  }
  function apiText(value) {
    if (value == null) return "";
    return String(value);
  }
  function storedSelection(widget) {
    const raw = widget.dataset.selected ?? "";
    if (!raw) return [];
    if (raw.startsWith("[")) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.map(apiText).filter(Boolean);
      } catch {
        return [raw];
      }
    }
    return [raw];
  }
  function apiOption(widget, item, selected) {
    const option = document.createElement("option");
    const value = apiText(pathValue(item, widget.dataset.valuePath));
    const title = apiText(pathValue(item, widget.dataset.displayPath));
    const hint = widget.dataset.hintPath ? apiText(pathValue(item, widget.dataset.hintPath)) : "";
    option.value = value;
    option.textContent = hint && hint !== title ? `${title} \u2014 ${hint}` : title;
    option.dataset.title = title;
    if (hint && hint !== title) option.dataset.hint = hint;
    option.selected = value !== "" && selected.has(value);
    return option;
  }
  function renderOptionText(target, option, mode) {
    const title = option.dataset.title ?? option.textContent ?? "";
    const hint = option.dataset.hint;
    if (mode === "inline") {
      target.textContent = option.textContent;
      return;
    }
    if (mode !== "stacked" || !hint) {
      target.textContent = title;
      return;
    }
    const titleNode = document.createElement("span");
    titleNode.className = "jdf-select-api-title";
    titleNode.textContent = title;
    const hintNode = document.createElement("span");
    hintNode.className = "jdf-select-api-hint";
    hintNode.textContent = hint;
    target.replaceChildren(titleNode, document.createTextNode(" "), hintNode);
  }
  function renderSelectionDetails(widget, selected) {
    const details = selectionDetails.get(widget) ?? widget.querySelector("[data-select-api-details]");
    if (!(details instanceof HTMLElement)) return;
    selectionDetails.set(widget, details);
    const item = widget.closest("[data-repeatable-field-item]");
    const frame = widget.closest(".jdf-repeatable-control-frame");
    const container = frame?.parentElement;
    if (item instanceof HTMLElement && container instanceof HTMLElement && container.parentElement === item && details.parentElement !== item) {
      container.after(details);
    }
    if (!details.id) details.id = `jdf-select-api-details-${++detailsSerial}`;
    const surface = widget.querySelector(isTagsWidget(widget) ? "[data-select-api-search]" : "[data-select-api-toggle]");
    if (surface instanceof HTMLElement) {
      const descriptions = (surface.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
      if (!descriptions.includes(details.id)) surface.setAttribute("aria-describedby", [...descriptions, details.id].join(" "));
    }
    details.replaceChildren();
    for (const option of selected) {
      if (!option.value || !option.dataset.hint) continue;
      const item2 = document.createElement("span");
      if (isTagsWidget(widget)) {
        const title = document.createElement("strong");
        title.textContent = `${option.dataset.title ?? option.value} : `;
        item2.append(title);
      }
      item2.append(document.createTextNode(option.dataset.hint));
      details.append(item2);
    }
    details.hidden = !details.childNodes.length;
  }
  function searchValue(widget) {
    const search = widget.querySelector("[data-select-api-search]");
    return search instanceof HTMLInputElement ? search.value.trim() : "";
  }
  function isTagsWidget(widget) {
    return widget.dataset.appearance === "tags";
  }
  function filterSelectApi(widget) {
    const query = searchValue(widget).toLocaleLowerCase();
    const select = querySelect(widget);
    if (!select) return;
    for (const option of select.options) {
      if (!option.value) continue;
      const matches2 = (option.textContent ?? "").toLocaleLowerCase().includes(query);
      const keep = isTagsWidget(widget) ? option.selected : option.value === select.value;
      option.hidden = query !== "" && !keep && !matches2;
    }
    renderSelectApiOptions(widget);
  }
  function renderSelectApiOptions(widget) {
    const select = querySelect(widget);
    const list = widget.querySelector("[data-select-api-options]");
    if (!select || !(list instanceof HTMLElement)) return;
    const tags = isTagsWidget(widget);
    list.replaceChildren();
    for (const option of select.options) {
      if (option.hidden) continue;
      if (option.disabled && option.value) continue;
      if (!tags && option.disabled) continue;
      if (tags && (option.selected || !option.value && !option.disabled)) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.selectApiOption = option.value;
      button.setAttribute("role", "option");
      button.setAttribute("aria-selected", String(option.selected));
      renderOptionText(button, option, widget.dataset.optionDisplay || "inline");
      if (option.disabled) button.disabled = true;
      list.append(button);
    }
  }
  function renderTags(widget, select) {
    const list = widget.querySelector("[data-select-api-tags]");
    if (!(list instanceof HTMLElement)) return;
    const removeLabel = widget.dataset.removeLabel || "Retirer";
    list.replaceChildren();
    for (const option of select.selectedOptions) {
      if (!option.value) continue;
      const tag = document.createElement("span");
      tag.className = "jdf-tag";
      const text = document.createElement("span");
      renderOptionText(text, option, widget.dataset.selectedDisplay || "inline");
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "jdf-tag-remove";
      remove.dataset.selectApiRemove = option.value;
      remove.setAttribute("aria-label", `${removeLabel} ${option.textContent ?? ""}`.trim());
      remove.textContent = "\xD7";
      remove.disabled = disabledWithoutVisibility(select);
      tag.append(text, remove);
      list.append(tag);
    }
    const search = widget.querySelector("[data-select-api-search]");
    if (search instanceof HTMLInputElement) {
      const placeholder = widget.dataset.placeholder || "";
      search.placeholder = [...select.selectedOptions].some((option) => option.value) ? "" : placeholder;
      search.disabled = disabledWithoutVisibility(select);
    }
    renderSelectionDetails(widget, [...select.selectedOptions]);
  }
  function syncSelectApi(widget) {
    const select = querySelect(widget);
    if (!select) return;
    const field = widget.closest("[data-repeatable-field-item], [data-field]");
    if (field) syncClearActions(field);
    if (isTagsWidget(widget)) {
      renderTags(widget, select);
      renderSelectApiOptions(widget);
      return;
    }
    const value = widget.querySelector("[data-select-api-value]");
    if (!(value instanceof HTMLElement)) return;
    const selected = select.selectedOptions[0] ?? select.options[0];
    if (selected) renderOptionText(value, selected, widget.dataset.selectedDisplay || "inline");
    else value.textContent = "";
    const surface = widget.querySelector("[data-select-api-toggle]");
    if (surface instanceof HTMLElement && surface.dataset.selectApiLabel) {
      const title = selected?.value ? selected.dataset.title ?? selected.textContent ?? "" : "";
      const hint = widget.dataset.selectedDisplay === "stacked" ? selected?.dataset.hint : "";
      surface.setAttribute("aria-label", [surface.dataset.selectApiLabel, title, hint].filter(Boolean).join(" : "));
    }
    renderSelectionDetails(widget, selected ? [selected] : []);
    renderSelectApiOptions(widget);
  }
  function placeholderOption(select) {
    return [...select.options].find((option) => option.value === "" && !option.disabled) ?? null;
  }
  function retainSelections(select, selected) {
    for (const [value, previous] of selected) {
      if (!value || [...select.options].some((option2) => option2.value === value)) continue;
      const option = previous.cloneNode(true);
      if (!(option instanceof HTMLOptionElement)) throw new TypeError("Invalid select API option");
      option.selected = true;
      select.append(option);
    }
  }
  function fillSelectApi(widget, body) {
    const select = querySelect(widget);
    if (!select?.isConnected) return;
    const previous = /* @__PURE__ */ new Map();
    for (const option of select.options) {
      if (option.value && option.selected) previous.set(option.value, option);
    }
    const selected = new Set(previous.size ? [...previous.keys()] : storedSelection(widget));
    for (const value of selected) {
      if (!previous.has(value)) {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = value;
        previous.set(value, option);
      }
    }
    const placeholder = isTagsWidget(widget) ? null : placeholderOption(select);
    select.replaceChildren();
    if (placeholder) select.append(placeholder);
    for (const item of apiList(body, widget.dataset.listPath)) select.append(apiOption(widget, item, selected));
    retainSelections(select, previous);
    widget.dataset.selectApiState = "ready";
    if (!widget.dataset.searchParam) filterSelectApi(widget);
    syncSelectApi(widget);
  }
  function failSelectApi(widget) {
    const select = querySelect(widget);
    if (!select?.isConnected) return;
    widget.dataset.selectApiState = "error";
    if (isTagsWidget(widget)) {
      for (const option3 of [...select.options]) {
        if (!option3.value) option3.remove();
      }
      const option2 = document.createElement("option");
      option2.value = "";
      option2.disabled = true;
      option2.textContent = "Liste indisponible";
      select.append(option2);
      syncSelectApi(widget);
      return;
    }
    const option = document.createElement("option");
    option.value = "";
    option.disabled = true;
    option.textContent = "Liste indisponible";
    select.replaceChildren(option);
    syncSelectApi(widget);
  }
  var selectApiTokens = /* @__PURE__ */ new WeakMap();
  var selectApiControllers = /* @__PURE__ */ new WeakMap();
  function isAbortError(error) {
    return error instanceof DOMException && error.name === "AbortError";
  }
  function selectApiUrl(widget, query) {
    const param = widget.dataset.searchParam;
    const url = widget.dataset.url ?? "";
    if (!param || !query) return url;
    const target = new URL(url, window.location.href);
    target.searchParams.set(param, query);
    return target.href;
  }
  function loadSelectApi(widget, query = "") {
    const url = widget.dataset.url;
    if (!url) return failSelectApi(widget);
    widget.dataset.selectApiState = "loading";
    const token = (selectApiTokens.get(widget) ?? 0) + 1;
    selectApiTokens.set(widget, token);
    selectApiControllers.get(widget)?.abort();
    const controller = new AbortController();
    selectApiControllers.set(widget, controller);
    let requestUrl = url;
    try {
      requestUrl = selectApiUrl(widget, query);
    } catch {
      return failSelectApi(widget);
    }
    fetch(requestUrl, { signal: controller.signal }).then((response) => {
      if (!response.ok) throw new Error("select api");
      return response.json();
    }).then((body) => {
      if (selectApiTokens.get(widget) !== token) return;
      fillSelectApi(widget, body);
    }).catch((error) => {
      if (isAbortError(error) || selectApiTokens.get(widget) !== token) return;
      failSelectApi(widget);
    });
  }
  function mountSelectApis(root) {
    for (const widget of root.querySelectorAll("[data-select-api]")) {
      if (!(widget instanceof HTMLElement)) continue;
      if (widget.dataset.selectApiState === "ready") {
        syncSelectApi(widget);
        continue;
      }
      if (widget.dataset.selectApiState) continue;
      widget.dataset.selectApiState = "loading";
      loadSelectApi(widget);
    }
  }
  var selectApiTimers = /* @__PURE__ */ new WeakMap();
  function runSelectApiQuery(widget) {
    const query = searchValue(widget);
    if (widget.dataset.searchParam) loadSelectApi(widget, query);
    else filterSelectApi(widget);
  }
  function querySelectApi(widget) {
    if (!widget) return;
    clearTimeout(selectApiTimers.get(widget));
    selectApiTimers.set(widget, setTimeout(() => runSelectApiQuery(widget), 500));
  }
  function setSelectApiExpanded(widget, expanded) {
    for (const control of widget.querySelectorAll("[data-select-api-toggle], [data-select-api-search]")) {
      if (control instanceof HTMLElement && control.hasAttribute("aria-expanded")) {
        control.setAttribute("aria-expanded", String(expanded));
      }
    }
  }
  function closeSelectApi(widget) {
    const panel = widget.querySelector("[data-select-api-panel]");
    if (!(panel instanceof HTMLElement)) return;
    panel.hidden = true;
    setSelectApiExpanded(widget, false);
  }
  function focusSelectApiSearch(widget) {
    const search = widget.querySelector("[data-select-api-search]");
    if (search instanceof HTMLElement) search.focus();
  }
  function openSelectApi(widget) {
    const panel = widget.querySelector("[data-select-api-panel]");
    const form = widget.closest("form");
    const select = querySelect(widget);
    if (!(panel instanceof HTMLElement) || !(form instanceof HTMLFormElement) || select?.disabled) return;
    if (!panel.hidden) {
      focusSelectApiSearch(widget);
      return;
    }
    for (const other of form.querySelectorAll("[data-select-api]")) {
      if (other !== widget && other instanceof HTMLElement) closeSelectApi(other);
    }
    panel.hidden = false;
    setSelectApiExpanded(widget, true);
    focusSelectApiSearch(widget);
  }
  function toggleSelectApi(widget) {
    const panel = widget.querySelector("[data-select-api-panel]");
    if (!(panel instanceof HTMLElement)) return;
    if (panel.hidden) openSelectApi(widget);
    else closeSelectApi(widget);
  }
  function chooseSelectApi(widget, value) {
    const select = querySelect(widget);
    if (!select || value === void 0 || select.disabled) return;
    if (isTagsWidget(widget)) {
      const option = [...select.options].find((item) => item.value === value);
      if (!option?.value) return;
      const limit = Number(widget.dataset.limit);
      const selected = [...select.selectedOptions].filter((item) => item.value).length;
      if (!option.selected && Number.isFinite(limit) && limit > 0 && selected >= limit) return;
      option.selected = true;
      const search = widget.querySelector("[data-select-api-search]");
      if (search instanceof HTMLInputElement) search.value = "";
      renderTags(widget, select);
      renderSelectApiOptions(widget);
      select.dispatchEvent(new Event("change", { bubbles: true }));
      if (widget.dataset.searchParam) loadSelectApi(widget, "");
      else filterSelectApi(widget);
      return;
    }
    select.value = value;
    widget.dataset.selected = value;
    syncSelectApi(widget);
    closeSelectApi(widget);
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function removeSelectApiTag(widget, value) {
    const select = querySelect(widget);
    if (!select || select.disabled || !value) return;
    const option = [...select.options].find((item) => item.value === value);
    if (!option) return;
    option.selected = false;
    renderTags(widget, select);
    filterSelectApi(widget);
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function addFreeSelectApiTag(widget) {
    if (widget.dataset.freeValue !== "true" || !isTagsWidget(widget)) return false;
    const search = widget.querySelector("[data-select-api-search]");
    if (!(search instanceof HTMLInputElement)) return false;
    const value = search.value.trim();
    if (!value) return false;
    const select = querySelect(widget);
    if (!select || select.disabled) return false;
    const limit = Number(widget.dataset.limit);
    const selected = [...select.selectedOptions].filter((item) => item.value);
    const existing = [...select.options].find((item) => item.value === value);
    if (!existing?.selected && Number.isFinite(limit) && limit > 0 && selected.length >= limit) return false;
    if (!existing) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      select.append(option);
    }
    chooseSelectApi(widget, value);
    return true;
  }
  function removeLastTag(widget) {
    const select = querySelect(widget);
    if (!select || select.disabled) return;
    const last = [...select.selectedOptions].filter((option) => option.value).at(-1);
    if (!last) return;
    removeSelectApiTag(widget, last.value);
  }
  function releaseSelectApi(form) {
    for (const widget of form.querySelectorAll("[data-select-api]")) {
      if (!(widget instanceof HTMLElement)) continue;
      if (selectApiTimers.has(widget)) {
        clearTimeout(selectApiTimers.get(widget));
        selectApiTimers.delete(widget);
      }
      selectApiTokens.delete(widget);
      selectApiControllers.get(widget)?.abort();
      selectApiControllers.delete(widget);
    }
  }

  // src/address-providers.ts
  var defaultAddressParts = [
    { key: "addressLine1", label: "Adresse", group: "Essentiels" },
    { key: "addressLine2", label: "Compl\xE9ment", group: "Essentiels" },
    { key: "addressLine3", label: "Compl\xE9ment 2", group: "Essentiels" },
    { key: "city", label: "Ville", group: "Essentiels" },
    { key: "postalCode", label: "Code postal", group: "Essentiels" },
    { key: "state", label: "R\xE9gion", group: "Essentiels" },
    { key: "country", label: "Pays", group: "Essentiels" },
    { key: "organization", label: "Organisation", group: "Optionnels" },
    { key: "number", label: "Num\xE9ro", group: "Optionnels" },
    { key: "street", label: "Rue", group: "Optionnels" },
    { key: "locality", label: "Lieu-dit", group: "Optionnels" },
    { key: "municipality", label: "Municipalit\xE9", group: "Optionnels" },
    { key: "neighbourhood", label: "Quartier", group: "Optionnels" },
    { key: "county", label: "D\xE9partement", group: "Optionnels" },
    { key: "stateCode", label: "Code r\xE9gion", group: "Optionnels" },
    { key: "countryCode", label: "Code pays", group: "Optionnels" },
    { key: "poBox", label: "Bo\xEEte postale", group: "Optionnels" },
    { key: "sortingCode", label: "Code de tri", group: "Optionnels" },
    { key: "latitude", label: "Latitude", group: "Coordonn\xE9es", inputType: "number" },
    { key: "longitude", label: "Longitude", group: "Coordonn\xE9es", inputType: "number" }
  ];
  function numberOption(value, fallback, minimum = 0) {
    return Number.isFinite(value) ? Math.max(minimum, Number(value)) : fallback;
  }
  function resolveAddressApi(field) {
    if (!field.url) throw new TypeError("An address API URL is required");
    return {
      url: field.url,
      searchParam: field.searchParam || "q",
      resultsPath: field.resultsPath ?? "",
      displayPaths: field.displayPaths ?? [],
      mappings: field.mappings ?? {},
      params: field.params ?? {},
      attributionLabel: field.attributionLabel || "",
      attributionUrl: safeHttpUrl(field.attributionUrl || ""),
      minLength: numberOption(field.minLength, 3, 1),
      debounce: numberOption(field.debounce, 500),
      limit: numberOption(field.limit, 5, 1)
    };
  }
  function textValue(value) {
    if (value === void 0 || value === null) return "";
    if (typeof value === "string") return value.trim();
    if (typeof value === "number" || typeof value === "boolean") return String(value);
    return "";
  }
  function mappedValue(source, mapping) {
    if (typeof mapping === "string") return textValue(pathValue(source, mapping));
    const configured = "paths" in mapping ? mapping : void 0;
    const paths = configured?.paths ?? mapping;
    const values = paths.map((path) => textValue(pathValue(source, path))).filter(Boolean);
    if (configured?.strategy === "join") {
      return [...new Set(values)].join(configured.separator ?? " ");
    }
    return values[0] ?? "";
  }
  function addressResults(payload, api) {
    const result = pathValue(payload, api.resultsPath);
    return Array.isArray(result) ? result.slice(0, api.limit) : [];
  }
  function addressDisplay(source, api) {
    const values = api.displayPaths.map((path) => textValue(pathValue(source, path))).filter(Boolean);
    return [...new Set(values)].join(", ");
  }
  function normalizeAddress(source, api) {
    const value = {};
    for (const [key, mapping] of Object.entries(api.mappings)) {
      const normalized = mappedValue(source, mapping);
      if (normalized) value[key] = normalized;
    }
    value.text = addressDisplay(source, api) || textValue(value.text);
    return value;
  }
  function addressRequestUrl(api, query) {
    const url = new URL(api.url, globalThis.location?.href);
    for (const [name, value] of Object.entries(api.params)) url.searchParams.set(name, String(value));
    url.searchParams.set(api.searchParam, query);
    return url.toString();
  }

  // src/address-session.ts
  function addressRecord(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return { ...value };
  }
  function jsonValue(value) {
    return JSON.stringify(value);
  }
  function parseHidden(input) {
    if (!input.value) return {};
    try {
      return addressRecord(JSON.parse(input.value));
    } catch {
      return {};
    }
  }
  function defaultText(value, parts) {
    const preferred = ["addressLine1", "addressLine2", "postalCode", "city", "state", "country"];
    const keys = preferred.filter((key) => parts.some((part) => part.key === key));
    const values = keys.map((key) => value[key]).filter((entry) => typeof entry === "string" && entry.trim() !== "");
    return [...new Set(values)].join(", ");
  }
  function resolveAddressUi(context, field) {
    const root = context.host.querySelector("[data-address]");
    const search = root?.querySelector("[data-address-search]");
    const toggle = root?.querySelector("[data-address-toggle]");
    const results = root?.querySelector("[data-address-results]");
    const options = root?.querySelector("[data-address-options]");
    const status = root?.querySelector("[data-address-status]");
    const details = root?.querySelector("[data-address-details]");
    if (!(context.control instanceof HTMLInputElement) || context.control.type !== "hidden" || !(root instanceof HTMLElement) || !(search instanceof HTMLInputElement) || !(toggle instanceof HTMLButtonElement) || !(results instanceof HTMLElement) || !(options instanceof HTMLElement) || !(status instanceof HTMLElement) || !(details instanceof HTMLElement)) {
      throw new TypeError("Missing address widget");
    }
    return {
      field,
      api: resolveAddressApi(field),
      parts: field.parts ?? defaultAddressParts,
      input: context.control,
      root,
      search,
      toggle,
      results,
      options,
      status,
      details,
      partInputs: [...root.querySelectorAll("[data-address-part]")].filter((element) => element instanceof HTMLInputElement),
      sections: [...root.querySelectorAll("[data-address-section]")].filter((element) => element instanceof HTMLDetailsElement),
      form: context.form,
      notifyChange: () => context.notifyChange(),
      cache: /* @__PURE__ */ new Map(),
      timer: void 0,
      controller: void 0,
      requestToken: 0,
      activeIndex: -1,
      currentResults: [],
      initial: context.control.defaultValue,
      initiallyExpanded: field.details === "expanded"
    };
  }
  function closeResults(ui) {
    ui.results.hidden = true;
    ui.search.setAttribute("aria-expanded", "false");
    ui.activeIndex = -1;
  }
  function setExpanded(ui, expanded) {
    ui.details.hidden = !expanded;
    ui.toggle.setAttribute("aria-expanded", String(expanded));
  }
  function paintAddressValue(ui, value) {
    for (const part of ui.partInputs) {
      const current = value[part.dataset.addressPart || ""];
      part.value = typeof current === "string" ? current : "";
    }
    ui.search.value = typeof value.text === "string" ? value.text : defaultText(value, ui.parts);
    ui.input.value = jsonValue(value);
  }
  function commitAddress(ui, value, notify2) {
    paintAddressValue(ui, value);
    if (notify2) ui.notifyChange();
  }
  function paintAddressActive(ui) {
    const buttons = [...ui.options.querySelectorAll("[data-address-option]")].filter((element) => element instanceof HTMLButtonElement);
    buttons.forEach((button, index) => {
      button.setAttribute("aria-selected", String(index === ui.activeIndex));
    });
    buttons[ui.activeIndex]?.scrollIntoView({ block: "nearest" });
  }
  function chooseAddress(ui, index) {
    const source = ui.currentResults[index];
    if (source === void 0) return;
    commitAddress(ui, normalizeAddress(source, ui.api), true);
    if (ui.field.details === "after-select") setExpanded(ui, true);
    closeResults(ui);
  }
  function paintAddressResults(ui, items) {
    ui.currentResults = items;
    ui.options.replaceChildren();
    for (const [index, item] of items.entries()) {
      const label = addressDisplay(item, ui.api) || normalizeAddress(item, ui.api).text || "Adresse";
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.addressOption = String(index);
      button.setAttribute("role", "option");
      button.setAttribute("aria-selected", "false");
      button.textContent = label;
      button.title = label;
      ui.options.append(button);
    }
    ui.status.textContent = items.length ? "" : "Aucun r\xE9sultat";
    ui.results.hidden = false;
    ui.search.setAttribute("aria-expanded", "true");
    ui.activeIndex = -1;
  }
  async function loadAddressQuery(ui, query) {
    const cached = ui.cache.get(query);
    if (cached) {
      paintAddressResults(ui, cached);
      return;
    }
    ui.controller?.abort();
    ui.controller = new AbortController();
    const token = ++ui.requestToken;
    ui.status.textContent = "Recherche\u2026";
    ui.options.replaceChildren();
    ui.results.hidden = false;
    ui.search.setAttribute("aria-expanded", "true");
    try {
      const response = await fetch(addressRequestUrl(ui.api, query), {
        headers: { Accept: "application/json" },
        signal: ui.controller.signal
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      if (token !== ui.requestToken) return;
      const items = addressResults(payload, ui.api);
      ui.cache.set(query, items);
      paintAddressResults(ui, items);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      if (token !== ui.requestToken) return;
      ui.status.textContent = "Recherche indisponible";
      ui.options.replaceChildren();
    }
  }
  function syncAddressParts(ui, notify2) {
    const value = parseHidden(ui.input);
    for (const part of ui.partInputs) {
      const key = part.dataset.addressPart || "";
      if (part.value.trim()) value[key] = part.value;
      else delete value[key];
    }
    value.text = defaultText(value, ui.parts);
    ui.input.value = jsonValue(value);
    ui.search.value = value.text;
    if (notify2) ui.notifyChange();
  }
  function bindAddressEvents(ui) {
    const onSearch = () => {
      if (ui.timer !== void 0) clearTimeout(ui.timer);
      const query = ui.search.value.trim();
      if (query.length < ui.api.minLength) {
        ui.requestToken += 1;
        ui.controller?.abort();
        closeResults(ui);
        return;
      }
      ui.timer = setTimeout(() => void loadAddressQuery(ui, query), ui.api.debounce);
    };
    const onSearchKeyDown = (event) => {
      if (event.key === "Escape") {
        closeResults(ui);
        return;
      }
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Enter") return;
      if (ui.results.hidden || !ui.currentResults.length) return;
      event.preventDefault();
      if (event.key === "Enter") {
        chooseAddress(ui, Math.max(ui.activeIndex, 0));
        return;
      }
      const delta = event.key === "ArrowDown" ? 1 : -1;
      ui.activeIndex = (ui.activeIndex + delta + ui.currentResults.length) % ui.currentResults.length;
      paintAddressActive(ui);
    };
    const onOptionClick = (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const button = target.closest("[data-address-option]");
      if (!(button instanceof HTMLButtonElement)) return;
      chooseAddress(ui, Number(button.dataset.addressOption));
    };
    const onToggle = () => setExpanded(ui, ui.details.hasAttribute("hidden"));
    const onPartInput = () => syncAddressParts(ui, false);
    const onPartChange = () => syncAddressParts(ui, true);
    const onDocumentClick = (event) => {
      if (event.target instanceof Node && !ui.root.contains(event.target)) closeResults(ui);
    };
    const onReset = () => {
      ui.controller?.abort();
      if (ui.timer !== void 0) clearTimeout(ui.timer);
      setTimeout(() => {
        ui.input.value = ui.initial;
        paintAddressValue(ui, parseHidden(ui.input));
        setExpanded(ui, ui.initiallyExpanded);
        ui.sections.forEach((section) => {
          section.open = false;
        });
        closeResults(ui);
      }, 0);
    };
    paintAddressValue(ui, parseHidden(ui.input));
    setExpanded(ui, ui.initiallyExpanded);
    ui.search.addEventListener("input", onSearch);
    ui.search.addEventListener("keydown", onSearchKeyDown);
    ui.options.addEventListener("click", onOptionClick);
    ui.toggle.addEventListener("click", onToggle);
    for (const part of ui.partInputs) {
      part.addEventListener("input", onPartInput);
      part.addEventListener("change", onPartChange);
    }
    document.addEventListener("click", onDocumentClick);
    ui.form.addEventListener("reset", onReset);
    return () => {
      ui.controller?.abort();
      if (ui.timer !== void 0) clearTimeout(ui.timer);
      ui.search.removeEventListener("input", onSearch);
      ui.search.removeEventListener("keydown", onSearchKeyDown);
      ui.options.removeEventListener("click", onOptionClick);
      ui.toggle.removeEventListener("click", onToggle);
      for (const part of ui.partInputs) {
        part.removeEventListener("input", onPartInput);
        part.removeEventListener("change", onPartChange);
      }
      document.removeEventListener("click", onDocumentClick);
      ui.form.removeEventListener("reset", onReset);
    };
  }
  function bindAddressSession(context, field) {
    return bindAddressEvents(resolveAddressUi(context, field));
  }

  // src/tooltips.ts
  var tooltipSerial = 0;
  var tooltipDismissBound = false;
  function tooltipControl(text) {
    const content = text?.trim() ?? "";
    if (!content) return "";
    tooltipSerial += 1;
    const id = `jdf-tooltip-${tooltipSerial}`;
    return `<button type="button" class="jdf-tooltip-trigger" aria-label="Information" aria-expanded="false" aria-describedby="${id}"><span class="jdf-tooltip-icon" aria-hidden="true"></span></button><span class="jdf-tooltip" id="${id}" role="tooltip">${escapeHtml(content)}</span>`;
  }
  function tooltipDelay(source) {
    if (!source || !("tooltipDelay" in source)) return void 0;
    const value = source.tooltipDelay;
    const number = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
    if (!Number.isFinite(number) || number < 0) return void 0;
    return Math.round(number);
  }
  function tooltipTextColor2(color) {
    return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color) ? contrastColor(color) : "";
  }
  function syncTooltipText(form) {
    if (typeof getComputedStyle !== "function") return;
    const paint = (element) => {
      const color = getComputedStyle(element).getPropertyValue("--jdf-tooltip-color").trim();
      const text = tooltipTextColor2(color);
      if (text) element.style.setProperty("--jdf-tooltip-text", text);
    };
    if (form.style.getPropertyValue("--jdf-tooltip-color").trim()) paint(form);
    for (const node of form.querySelectorAll(".jdf-labelled")) {
      if (!(node instanceof HTMLElement) || !node.style.getPropertyValue("--jdf-tooltip-color").trim()) continue;
      paint(node);
    }
  }
  function tooltipVars(color, delay) {
    const parts = [];
    const chosen = safeColor(color);
    if (chosen) {
      parts.push(`--jdf-tooltip-color: ${chosen}`);
      const text = tooltipTextColor2(chosen);
      if (text) parts.push(`--jdf-tooltip-text: ${text}`);
    }
    if (delay !== void 0) parts.push(`--jdf-tooltip-delay: ${delay}ms`);
    if (!parts.length) return "";
    return ` style="${escapeHtml(parts.join("; "))}"`;
  }
  function withTooltip(escapedLabel, text, color, delay) {
    const tip = tooltipControl(text);
    if (!tip) return escapedLabel;
    return `<span class="jdf-labelled"${tooltipVars(color, delay)}>${escapedLabel}${tip}</span>`;
  }
  function readTooltip(source) {
    if (source && "hideTooltip" in source && source.hideTooltip === true) return {};
    const tooltip = source && "tooltip" in source && typeof source.tooltip === "string" ? source.tooltip : "";
    const tooltipColor = source && "tooltipColor" in source && typeof source.tooltipColor === "string" ? source.tooltipColor : "";
    const delay = tooltipDelay(source);
    return {
      ...tooltip ? { tooltip } : {},
      ...tooltipColor ? { tooltipColor } : {},
      ...delay !== void 0 ? { tooltipDelay: delay } : {}
    };
  }
  function labelledText(text, source) {
    const tip = readTooltip(source);
    return withTooltip(escapeHtml(text ?? ""), tip.tooltip, tip.tooltipColor, tip.tooltipDelay);
  }
  function shownLabel(source, escapedLabel) {
    const tip = readTooltip(source);
    const label = withTooltip(escapedLabel, tip.tooltip, tip.tooltipColor, tip.tooltipDelay);
    const attribution = addressAttribution(source);
    return attribution ? `<span class="jdf-labelled">${label}${attribution}</span>` : label;
  }
  function addressAttribution(source) {
    if (!source || !("inputType" in source) || source.inputType !== "address" || !("attributionLabel" in source) || typeof source.attributionLabel !== "string") return "";
    const text = source.attributionLabel.trim();
    if (!text) return "";
    const url = "attributionUrl" in source && typeof source.attributionUrl === "string" ? safeHttpUrl(source.attributionUrl) : "";
    const label = escapeHtml(text);
    const id = `jdf-tooltip-${++tooltipSerial}`;
    const icon = `<span aria-hidden="true">&copy;</span>`;
    const trigger = url ? `<a class="jdf-attribution-trigger" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" aria-label="${label}" aria-describedby="${id}">${icon}</a>` : `<button type="button" class="jdf-tooltip-trigger jdf-attribution-trigger" aria-label="${label}" aria-expanded="false" aria-describedby="${id}">${icon}</button>`;
    return `<span class="jdf-labelled">${trigger}<span class="jdf-tooltip" id="${id}" role="tooltip">${label}</span></span>`;
  }
  function closeTooltips(root) {
    for (const trigger of root.querySelectorAll(".jdf-tooltip-trigger[aria-expanded='true']")) {
      trigger.setAttribute("aria-expanded", "false");
    }
  }
  function syncTooltipDismiss() {
    const open = document.querySelector(".jdf-form .jdf-tooltip-trigger[aria-expanded='true']");
    if (open && !tooltipDismissBound) {
      document.addEventListener("pointerdown", onTooltipDismiss);
      tooltipDismissBound = true;
    } else if (!open && tooltipDismissBound) {
      document.removeEventListener("pointerdown", onTooltipDismiss);
      tooltipDismissBound = false;
    }
  }
  function onTooltipDismiss(event) {
    const target = event.target;
    if (!(target instanceof Node)) return;
    let changed = false;
    for (const trigger of document.querySelectorAll(".jdf-form .jdf-tooltip-trigger[aria-expanded='true']")) {
      if (trigger.contains(target)) continue;
      trigger.setAttribute("aria-expanded", "false");
      changed = true;
    }
    if (changed) syncTooltipDismiss();
  }

  // src/address.ts
  function addressField(context) {
    if (context.field?.inputType === "address") return context.field;
    if ("host" in context) {
      const root = context.host.querySelector("[data-address-config]");
      if (root instanceof HTMLElement && root.dataset.addressConfig) {
        const parsed = JSON.parse(root.dataset.addressConfig);
        if (parsed && typeof parsed === "object") return parsed;
      }
    }
    throw new TypeError("Missing address configuration");
  }
  function addressValue(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return { ...value };
  }
  function jsonValue2(value) {
    return JSON.stringify(value);
  }
  function partGroups(parts) {
    const groups = /* @__PURE__ */ new Map();
    for (const part of parts) {
      const group = part.group || "Adresse";
      const entries = groups.get(group) ?? [];
      entries.push(part);
      groups.set(group, entries);
    }
    return groups;
  }
  function partMarkup(part, value, disabled, readonly) {
    const type = part.inputType || "text";
    const current = typeof value[part.key] === "string" ? value[part.key] : "";
    const flags = [
      disabled ? " disabled" : "",
      readonly || part.readonly ? " readonly" : "",
      part.required ? " required" : "",
      type === "number" ? ' step="any"' : ""
    ].join("");
    return `<label class="jdf-address-part"><span>${escapeHtml(part.label)}</span><input type="${type}" value="${escapeHtml(current)}" data-widget-ui data-address-part="${escapeHtml(part.key)}"${flags}></label>`;
  }
  function groupMarkup(group, entries, value, disabled, readonly, collapsible) {
    const parts = `<div class="jdf-address-parts">${entries.map((part) => partMarkup(part, value, disabled, readonly)).join("")}</div>`;
    const label = escapeHtml(group);
    if (collapsible) {
      return `<details class="jdf-address-group" data-address-section><summary><span>${label}</span><span class="jdf-address-section-caret" aria-hidden="true"></span></summary>${parts}</details>`;
    }
    return `<div class="jdf-address-group jdf-address-group-primary"><span class="jdf-address-group-title">${label}</span>${parts}</div>`;
  }
  function renderAddress(context) {
    const field = addressField(context);
    const value = addressValue(field.value);
    const parts = field.parts ?? defaultAddressParts;
    const disabled = field.disabled === true;
    const readonly = field.readonly === true;
    const expanded = field.details === "expanded";
    const searchLabel = field.searchLabel || context.labels?.searchAddress || "Rechercher une adresse";
    resolveAddressApi(field);
    const groups = [...partGroups(parts)].map(
      ([group, entries], index) => groupMarkup(group, entries, value, disabled, readonly, index > 0)
    ).join("");
    const attribution = field.hideLabel ? addressAttribution(field) : "";
    const hiddenValue = escapeHtml(jsonValue2(value));
    const searchValue2 = escapeHtml(typeof value.text === "string" ? value.text : "");
    const inputFlags = `${disabled ? " disabled" : ""}${readonly ? " readonly" : ""}`;
    const slots = context.renderServiceSlots?.();
    if (!slots) throw new TypeError("Missing address service slots");
    const config = escapeHtml(JSON.stringify(field));
    return `<span class="jdf-address" data-address data-address-config="${config}" data-address-required="${field.required ? "true" : "false"}">${attribution}<input type="hidden"${context.attributes ?? ""} data-address-value value="${hiddenValue}"><span class="jdf-address-search jdf-control-frame">${slots.left}<input type="search" data-widget-ui data-address-search role="combobox" aria-autocomplete="list" aria-expanded="false" autocomplete="off" placeholder="${escapeHtml(searchLabel)}" aria-label="${escapeHtml(searchLabel)}" value="${searchValue2}"${inputFlags}>${slots.right}</span><span class="jdf-address-results" data-address-results hidden><span class="jdf-address-status" data-address-status aria-live="polite"></span><span class="jdf-address-options" data-address-options role="listbox"></span></span><span class="jdf-address-details" data-address-details${expanded ? "" : " hidden"}>${groups}</span></span>`;
  }
  function mountAddress(context) {
    return bindAddressSession(context, addressField(context));
  }
  var addressWidget = {
    render: renderAddress,
    mount: mountAddress
  };

  // src/phone-countries.ts
  var RAW = `
AD|376|Andorre|
AE|971|\xC9mirats arabes unis|0
AF|93|Afghanistan|0
AG|1|Antigua-et-Barbuda|
AI|1|Anguilla|
AL|355|Albanie|0
AM|374|Arm\xE9nie|0
AO|244|Angola|
AR|54|Argentine|0
AS|1|Samoa am\xE9ricaines|
AT|43|Autriche|0
AU|61|Australie|0
AW|297|Aruba|
AX|358|\xC5land|0
AZ|994|Azerba\xEFdjan|0
BA|387|Bosnie-Herz\xE9govine|0
BB|1|Barbade|
BD|880|Bangladesh|0
BE|32|Belgique|0
BF|226|Burkina Faso|
BG|359|Bulgarie|0
BH|973|Bahre\xEFn|
BI|257|Burundi|
BJ|229|B\xE9nin|
BL|590|Saint-Barth\xE9lemy|0
BM|1|Bermudes|
BN|673|Brunei|
BO|591|Bolivie|
BQ|599|Pays-Bas carib\xE9ens|
BR|55|Br\xE9sil|0
BS|1|Bahamas|
BT|975|Bhoutan|
BW|267|Botswana|
BY|375|Bi\xE9lorussie|80
BZ|501|Belize|
CA|1|Canada|
CC|61|\xCEles Cocos|0
CD|243|Congo-Kinshasa|0
CF|236|R\xE9publique centrafricaine|
CG|242|Congo-Brazzaville|
CH|41|Suisse|0
CI|225|C\xF4te d'Ivoire|
CK|682|\xCEles Cook|
CL|56|Chili|
CM|237|Cameroun|
CN|86|Chine|0
CO|57|Colombie|0
CR|506|Costa Rica|
CU|53|Cuba|0
CV|238|Cap-Vert|
CW|599|Cura\xE7ao|
CX|61|\xCEle Christmas|0
CY|357|Chypre|
CZ|420|Tch\xE9quie|
DE|49|Allemagne|0
DJ|253|Djibouti|
DK|45|Danemark|
DM|1|Dominique|
DO|1|R\xE9publique dominicaine|
DZ|213|Alg\xE9rie|0
EC|593|\xC9quateur|0
EE|372|Estonie|
EG|20|\xC9gypte|0
EH|212|Sahara occidental|0
ER|291|\xC9rythr\xE9e|0
ES|34|Espagne|
ET|251|\xC9thiopie|0
FI|358|Finlande|0
FJ|679|Fidji|
FK|500|Malouines|
FM|691|Micron\xE9sie|
FO|298|\xCEles F\xE9ro\xE9|
FR|33|France|0
GA|241|Gabon|
GB|44|Royaume-Uni|0
GD|1|Grenade|
GE|995|G\xE9orgie|0
GF|594|Guyane|0
GG|44|Guernesey|0
GH|233|Ghana|0
GI|350|Gibraltar|
GL|299|Groenland|
GM|220|Gambie|
GN|224|Guin\xE9e|
GP|590|Guadeloupe|0
GQ|240|Guin\xE9e \xE9quatoriale|
GR|30|Gr\xE8ce|0
GT|502|Guatemala|
GU|1|Guam|
GW|245|Guin\xE9e-Bissau|
GY|592|Guyana|
HK|852|Hong Kong|
HN|504|Honduras|
HR|385|Croatie|0
HT|509|Ha\xEFti|
HU|36|Hongrie|06
ID|62|Indon\xE9sie|0
IE|353|Irlande|0
IL|972|Isra\xEBl|0
IM|44|\xCEle de Man|0
IN|91|Inde|0
IO|246|Territoire britannique de l'oc\xE9an Indien|
IQ|964|Irak|0
IR|98|Iran|0
IS|354|Islande|
IT|39|Italie|
JE|44|Jersey|0
JM|1|Jama\xEFque|
JO|962|Jordanie|0
JP|81|Japon|0
KE|254|Kenya|0
KG|996|Kirghizistan|0
KH|855|Cambodge|0
KI|686|Kiribati|
KM|269|Comores|
KN|1|Saint-Kitts-et-Nevis|
KP|850|Cor\xE9e du Nord|
KR|82|Cor\xE9e du Sud|0
KW|965|Kowe\xEFt|
KY|1|\xCEles Ca\xEFmans|
KZ|7|Kazakhstan|8
LA|856|Laos|0
LB|961|Liban|0
LC|1|Sainte-Lucie|
LI|423|Liechtenstein|
LK|94|Sri Lanka|0
LR|231|Liberia|0
LS|266|Lesotho|
LT|370|Lituanie|8
LU|352|Luxembourg|
LV|371|Lettonie|
LY|218|Libye|0
MA|212|Maroc|0
MC|377|Monaco|
MD|373|Moldavie|0
ME|382|Mont\xE9n\xE9gro|0
MF|590|Saint-Martin|0
MG|261|Madagascar|0
MH|692|\xCEles Marshall|
MK|389|Mac\xE9doine du Nord|0
ML|223|Mali|
MM|95|Myanmar|0
MN|976|Mongolie|0
MO|853|Macao|
MP|1|\xCEles Mariannes du Nord|
MQ|596|Martinique|0
MR|222|Mauritanie|
MS|1|Montserrat|
MT|356|Malte|
MU|230|Maurice|
MV|960|Maldives|
MW|265|Malawi|
MX|52|Mexique|0
MY|60|Malaisie|0
MZ|258|Mozambique|
NA|264|Namibie|0
NC|687|Nouvelle-Cal\xE9donie|
NE|227|Niger|
NF|672|\xCEle Norfolk|
NG|234|Nigeria|0
NI|505|Nicaragua|
NL|31|Pays-Bas|0
NO|47|Norv\xE8ge|
NP|977|N\xE9pal|0
NR|674|Nauru|
NU|683|Niue|
NZ|64|Nouvelle-Z\xE9lande|0
OM|968|Oman|
PA|507|Panama|
PE|51|P\xE9rou|0
PF|689|Polyn\xE9sie fran\xE7aise|
PG|675|Papouasie-Nouvelle-Guin\xE9e|
PH|63|Philippines|0
PK|92|Pakistan|0
PL|48|Pologne|
PM|508|Saint-Pierre-et-Miquelon|
PN|64|Pitcairn|0
PR|1|Porto Rico|
PS|970|Palestine|0
PT|351|Portugal|
PW|680|Palaos|
PY|595|Paraguay|0
QA|974|Qatar|
RE|262|La R\xE9union|0
RO|40|Roumanie|0
RS|381|Serbie|0
RU|7|Russie|8
RW|250|Rwanda|
SA|966|Arabie saoudite|0
SB|677|\xCEles Salomon|
SC|248|Seychelles|
SD|249|Soudan|0
SE|46|Su\xE8de|0
SG|65|Singapour|
SH|290|Sainte-H\xE9l\xE8ne|
SI|386|Slov\xE9nie|0
SJ|47|Svalbard et Jan Mayen|
SK|421|Slovaquie|
SL|232|Sierra Leone|0
SM|378|Saint-Marin|
SN|221|S\xE9n\xE9gal|
SO|252|Somalie|
SR|597|Suriname|
SS|211|Soudan du Sud|0
ST|239|Sao Tom\xE9-et-Principe|
SV|503|Salvador|
SX|1|Saint-Martin (Pays-Bas)|
SY|963|Syrie|0
SZ|268|Eswatini|
TC|1|\xCEles Turques-et-Ca\xEFques|
TD|235|Tchad|
TG|228|Togo|
TH|66|Tha\xEFlande|0
TJ|992|Tadjikistan|
TK|690|Tokelau|
TL|670|Timor oriental|
TM|993|Turkm\xE9nistan|
TN|216|Tunisie|
TO|676|Tonga|
TR|90|Turquie|0
TT|1|Trinit\xE9-et-Tobago|
TV|688|Tuvalu|
TW|886|Ta\xEFwan|0
TZ|255|Tanzanie|0
UA|380|Ukraine|0
UG|256|Ouganda|0
US|1|\xC9tats-Unis|
UY|598|Uruguay|0
UZ|998|Ouzb\xE9kistan|
VA|39|Vatican|
VC|1|Saint-Vincent-et-les-Grenadines|
VE|58|Venezuela|0
VG|1|\xCEles Vierges britanniques|
VI|1|\xCEles Vierges des \xC9tats-Unis|
VN|84|Vi\xEAt Nam|0
VU|678|Vanuatu|
WF|681|Wallis-et-Futuna|
WS|685|Samoa|
XK|383|Kosovo|0
YE|967|Y\xE9men|0
YT|262|Mayotte|0
ZA|27|Afrique du Sud|0
ZM|260|Zambie|0
ZW|263|Zimbabwe|0
`;
  var MAIN = /* @__PURE__ */ new Set(["US", "RU", "GB", "AU", "FI", "IT", "MA", "RE", "GP", "CW", "NO", "NZ"]);
  function loadCountries() {
    const countries = [];
    const seen = /* @__PURE__ */ new Set();
    for (const line of RAW.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const [iso = "", dial = "", name = "", trunk = ""] = trimmed.split("|");
      if (!/^[A-Z]{2}$/.test(iso) || !/^\d{1,3}$/.test(dial) || !name) {
        throw new TypeError(`Invalid phone country ${iso}`);
      }
      if (seen.has(iso)) throw new TypeError(`Duplicate phone country ${iso}`);
      seen.add(iso);
      countries.push({ iso, dial, name, trunk });
    }
    if (!seen.has("FR")) throw new TypeError("Missing phone country FR");
    countries.sort((left, right) => left.name.localeCompare(right.name, "fr"));
    return countries;
  }
  var phoneCountries = loadCountries();
  var BY_ISO = new Map(phoneCountries.map((country) => [country.iso, country]));
  function countryByIso(value) {
    if (!value) return void 0;
    const iso = value.trim().toUpperCase();
    return BY_ISO.get(iso === "UK" ? "GB" : iso);
  }
  function defaultPhoneCountry() {
    const country = BY_ISO.get("FR");
    if (!country) throw new TypeError("Missing phone country FR");
    return country;
  }
  function flagUrl(iso) {
    return `https://flagcdn.com/${iso.toLowerCase()}.svg`;
  }
  function fold(value) {
    return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("fr");
  }
  function countryMatches(country, query) {
    const folded = fold(query.trim());
    if (!folded) return true;
    const dial = folded.replace(/^\+/, "");
    if (country.iso === "GB" && (folded === "uk" || folded === "angleterre")) return true;
    return fold(country.name).includes(folded) || country.iso.toLocaleLowerCase("fr").includes(folded) || country.dial.startsWith(dial);
  }
  function matchCountry(digits, preferred) {
    for (let length = Math.min(3, digits.length); length >= 1; length -= 1) {
      const prefix = digits.slice(0, length);
      const matches2 = phoneCountries.filter((country) => country.dial === prefix);
      if (!matches2.length) continue;
      if (preferred && matches2.some((country) => country.iso === preferred.iso)) return preferred;
      return matches2.find((country) => MAIN.has(country.iso)) ?? matches2[0];
    }
    return void 0;
  }
  var E164_MAX = 15;
  function stripTrunk(country, nsn) {
    if (country.trunk && nsn.startsWith(country.trunk)) return nsn.slice(country.trunk.length);
    return nsn;
  }
  function parsePhone(text, selected) {
    const compact = text.replace(/[\s()./-]/g, "");
    if (compact.startsWith("+") || compact.startsWith("00")) {
      const digits2 = compact.replace(/^\+/, "").replace(/^00/, "").replace(/\D/g, "");
      const country = matchCountry(digits2, selected);
      if (!country) return { country: selected, nsn: "", pending: digits2 };
      return { country, nsn: stripTrunk(country, digits2.slice(country.dial.length)), pending: "" };
    }
    let digits = compact.replace(/\D/g, "");
    if (selected.dial === "1" && digits.startsWith("011") && digits.length > 3) {
      return parsePhone(`+${digits.slice(3)}`, selected);
    }
    digits = stripTrunk(selected, digits);
    return { country: selected, nsn: digits, pending: "" };
  }
  function formatNational(nsn, dial) {
    if (!nsn) return "";
    if (dial === "1" && nsn.length === 10) return `${nsn.slice(0, 3)} ${nsn.slice(3, 6)} ${nsn.slice(6)}`;
    const parts = [];
    let index = nsn.length;
    while (index > 0) {
      const start = Math.max(0, index - 2);
      parts.unshift(nsn.slice(start, index));
      index = start;
    }
    return parts.join(" ");
  }
  function phoneDisplay(parts) {
    if (parts.pending) return `+${parts.pending}`;
    return formatNational(parts.nsn, parts.country.dial);
  }
  function phoneCanonical(parts) {
    if (parts.pending || !parts.nsn) return "";
    return `+${parts.country.dial}${parts.nsn}`;
  }
  function phoneValidity(parts) {
    if (parts.pending) return "Indicatif pays incomplet.";
    if (!parts.nsn) return "";
    const length = parts.country.dial.length + parts.nsn.length;
    if (length > E164_MAX || parts.nsn.length < 4) return "Le num\xE9ro ne respecte pas le format E.164.";
    return "";
  }

  // src/phone.ts
  function configuredCountry(field) {
    if (field && "country" in field && typeof field.country === "string") {
      return countryByIso(field.country) ?? defaultPhoneCountry();
    }
    return defaultPhoneCountry();
  }
  function renderPhone(context) {
    const country = configuredCountry(context.field);
    const listId = `jdf-phone-${Math.random().toString(36).slice(2, 8)}`;
    const countryLabel = escapeHtml(context.labels?.searchCountry || "Rechercher un pays");
    const countryPlaceholder = escapeHtml(context.labels?.countryPlaceholder || "Pays, FR ou +33");
    const autocomplete = context.attributes?.includes("autocomplete=") ? "" : ` autocomplete="tel-national"`;
    return `<span class="jdf-phone" data-phone data-default-country="${country.iso}"><input class="jdf-phone-number" type="tel" inputmode="tel"${autocomplete} data-format="phone"${context.attributes ?? ""}><button type="button" class="jdf-phone-toggle" data-phone-toggle aria-haspopup="listbox" aria-expanded="false" aria-controls="${listId}"><img class="jdf-phone-flag" data-phone-flag alt="" width="20" height="15" decoding="async" referrerpolicy="no-referrer"><span data-phone-iso></span><span data-phone-dial></span></button><span class="jdf-phone-menu" data-phone-menu hidden><input type="search" class="jdf-phone-search" data-widget-ui data-phone-search autocomplete="off" aria-label="${countryLabel}" aria-autocomplete="list" aria-controls="${listId}" aria-expanded="false" placeholder="${countryPlaceholder}"><span class="jdf-phone-list" id="${listId}" role="listbox" data-phone-list></span></span></span>`;
  }
  function flagImage(iso) {
    const image = document.createElement("img");
    image.className = "jdf-phone-flag";
    image.alt = "";
    image.width = 20;
    image.height = 15;
    image.decoding = "async";
    image.loading = "lazy";
    image.referrerPolicy = "no-referrer";
    image.src = flagUrl(iso);
    return image;
  }
  function digitsBefore(raw, caret, selected) {
    const parts = parsePhone(raw.slice(0, Math.max(0, caret)), selected);
    if (parts.pending) return parts.pending.length + 1;
    return parts.nsn.length;
  }
  function placeCaret(formatted, count, pending) {
    if (pending) return Math.min(formatted.length, Math.max(0, count));
    if (count <= 0) return 0;
    let seen = 0;
    for (let index = 0; index < formatted.length; index += 1) {
      if (/\d/.test(formatted[index] ?? "")) seen += 1;
      if (seen >= count) return index + 1;
    }
    return formatted.length;
  }
  function mountPhone(context) {
    const root = context.host.querySelector("[data-phone]");
    const input = root?.querySelector(".jdf-phone-number");
    const button = root?.querySelector("[data-phone-toggle]");
    const menu = root?.querySelector("[data-phone-menu]");
    const search = root?.querySelector("[data-phone-search]");
    const list = root?.querySelector("[data-phone-list]");
    const flag2 = root?.querySelector("[data-phone-flag]");
    const iso = root?.querySelector("[data-phone-iso]");
    const dial = root?.querySelector("[data-phone-dial]");
    if (!(root instanceof HTMLElement) || !(input instanceof HTMLInputElement) || !(button instanceof HTMLButtonElement) || !(menu instanceof HTMLElement) || !(search instanceof HTMLInputElement) || !(list instanceof HTMLElement) || !(flag2 instanceof HTMLImageElement) || !(iso instanceof HTMLElement) || !(dial instanceof HTMLElement)) {
      return () => void 0;
    }
    let selected = countryByIso(root.dataset.defaultCountry) ?? defaultPhoneCountry();
    let active = true;
    let openTimer = 0;
    const paintToggle = () => {
      flag2.src = flagUrl(selected.iso);
      iso.textContent = selected.iso;
      dial.textContent = `+${selected.dial}`;
      button.setAttribute("aria-label", `${selected.name}, +${selected.dial}`);
      button.disabled = disabledWithoutVisibility(input) || input.readOnly;
      search.disabled = button.disabled;
    };
    const paint = (caret) => {
      const raw = input.value;
      const before = caret == null ? null : digitsBefore(raw, caret, selected);
      const parts = parsePhone(raw, selected);
      selected = parts.country;
      root.dataset.country = selected.iso;
      input.dataset.country = selected.iso;
      input.dataset.canonical = phoneCanonical(parts);
      input.setCustomValidity(phoneValidity(parts));
      paintToggle();
      const next = phoneDisplay(parts);
      if (next === raw) return;
      input.value = next;
      if (before == null) return;
      const position = placeCaret(next, before, parts.pending !== "");
      input.setSelectionRange(position, position);
    };
    const close = () => {
      menu.hidden = true;
      button.setAttribute("aria-expanded", "false");
      search.setAttribute("aria-expanded", "false");
      search.removeAttribute("aria-activedescendant");
      list.replaceChildren();
    };
    const renderList = (query, activeIndex) => {
      const matches2 = phoneCountries.filter((country) => countryMatches(country, query));
      const current = matches2.length ? (activeIndex + matches2.length) % matches2.length : -1;
      list.replaceChildren();
      matches2.forEach((country, index) => {
        const option = document.createElement("button");
        option.type = "button";
        option.className = "jdf-phone-option";
        option.id = `${list.id}-${country.iso}`;
        option.dataset.iso = country.iso;
        option.setAttribute("role", "option");
        if (country.iso === selected.iso) option.setAttribute("aria-selected", "true");
        if (index === current) option.dataset.active = "true";
        const name = document.createElement("span");
        name.className = "jdf-phone-name";
        name.textContent = country.name;
        const code = document.createElement("span");
        code.className = "jdf-phone-iso";
        code.textContent = country.iso;
        const calling = document.createElement("span");
        calling.className = "jdf-phone-dial";
        calling.textContent = `+${country.dial}`;
        option.append(flagImage(country.iso), name, code, calling);
        list.append(option);
      });
      const highlighted = current >= 0 ? list.querySelector("[data-active='true']") : null;
      if (highlighted instanceof HTMLElement) {
        search.setAttribute("aria-activedescendant", highlighted.id);
        highlighted.scrollIntoView({ block: "nearest" });
      } else search.removeAttribute("aria-activedescendant");
    };
    const open = () => {
      if (button.disabled) return;
      menu.hidden = false;
      button.setAttribute("aria-expanded", "true");
      search.setAttribute("aria-expanded", "true");
      search.value = "";
      const index = phoneCountries.findIndex((country) => country.iso === selected.iso);
      renderList("", index);
      search.focus();
    };
    const choose = (code) => {
      const next = countryByIso(code);
      if (!next) return;
      selected = next;
      close();
      paint(null);
      input.focus();
      context.notifyChange();
    };
    const onToggle = () => {
      if (menu.hidden) open();
      else close();
    };
    const onToggleKey = (event) => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      if (menu.hidden) open();
    };
    const highlight = (index) => {
      const options = [...list.querySelectorAll(".jdf-phone-option")].filter((option) => option instanceof HTMLElement);
      if (!options.length) return;
      const next = (index + options.length) % options.length;
      options.forEach((option, optionIndex) => {
        if (optionIndex === next) option.dataset.active = "true";
        else delete option.dataset.active;
      });
      const current = options[next];
      if (!(current instanceof HTMLElement)) return;
      search.setAttribute("aria-activedescendant", current.id);
      current.scrollIntoView({ block: "nearest" });
    };
    const onSearch = () => renderList(search.value, 0);
    const onSearchKey = (event) => {
      const options = [...list.querySelectorAll(".jdf-phone-option")].filter((option) => option instanceof HTMLElement);
      const index = options.findIndex((option) => option.hasAttribute("data-active"));
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (!options.length) return;
        const delta = event.key === "ArrowDown" ? 1 : -1;
        highlight(index < 0 ? 0 : index + delta);
        return;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        const chosen = list.querySelector("[data-active='true']");
        if (chosen instanceof HTMLElement && chosen.dataset.iso) choose(chosen.dataset.iso);
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        button.focus();
      }
    };
    const onListMouseDown = (event) => {
      const option = event.target instanceof Element ? event.target.closest(".jdf-phone-option") : null;
      if (!(option instanceof HTMLElement) || !option.dataset.iso) return;
      event.preventDefault();
      choose(option.dataset.iso);
    };
    const onPointerDown = (event) => {
      if (!(event.target instanceof Node) || root.contains(event.target)) return;
      close();
    };
    const onNumber = () => paint(input.selectionStart);
    const onReset = () => {
      window.clearTimeout(openTimer);
      openTimer = window.setTimeout(() => {
        if (!active) return;
        selected = countryByIso(root.dataset.defaultCountry) ?? defaultPhoneCountry();
        close();
        paint(null);
      }, 0);
    };
    paint(null);
    button.addEventListener("click", onToggle);
    button.addEventListener("keydown", onToggleKey);
    search.addEventListener("input", onSearch);
    search.addEventListener("keydown", onSearchKey);
    list.addEventListener("mousedown", onListMouseDown);
    document.addEventListener("pointerdown", onPointerDown);
    input.addEventListener("input", onNumber);
    context.form.addEventListener("reset", onReset);
    return () => {
      active = false;
      window.clearTimeout(openTimer);
      button.removeEventListener("click", onToggle);
      button.removeEventListener("keydown", onToggleKey);
      search.removeEventListener("input", onSearch);
      search.removeEventListener("keydown", onSearchKey);
      list.removeEventListener("mousedown", onListMouseDown);
      document.removeEventListener("pointerdown", onPointerDown);
      input.removeEventListener("input", onNumber);
      context.form.removeEventListener("reset", onReset);
      close();
    };
  }
  var phoneWidget = { render: renderPhone, mount: mountPhone };

  // src/widgets.ts
  function fieldWidgetName(field) {
    if (field.widget) return field.widget;
    if (field.inputType === "select" && field.appearance === "dual-list" && !field.multiple) {
      throw new TypeError("A dual-list requires multiple selection");
    }
    if (field.inputType === "checkbox" && field.tristate) return "checkbox-tristate";
    if (field.inputType === "checkbox" && field.appearance === "switch") return "checkbox-switch";
    if (field.inputType === "checkbox" && field.appearance === "button") return "checkbox-button";
    if (field.inputType === "radio" && field.appearance === "button") return "radio-button";
    if (field.inputType === "address") return "address";
    if (field.inputType === "date-range" || field.inputType === "time-range" || field.inputType === "datetime-range") return field.inputType;
    if ((field.inputType === "text" || field.inputType === "search") && field.appearance === "autocomplete") return "text-autocomplete";
    if (field.inputType === "text" && field.appearance === "otp") return "text-otp";
    if ((field.inputType === "text" || field.inputType === "tel") && field.format === "phone") return "phone";
    if (field.inputType === "number" && (field.format === "currency" || field.format === "percent")) return "text-format";
    if ((field.inputType === "text" || field.inputType === "tel") && field.format) return "text-format";
    if (field.inputType === "file" && field.appearance === "dropzone") return "file-dropzone";
    if (field.inputType === "select" && field.appearance === "dual-list") return "select-dual-list";
    return "";
  }
  function initialCheckboxState(field) {
    if (field.tristate) {
      if (field.checked === true) return "true";
      if (field.checked === false) return "false";
      return "null";
    }
    return field.checked ? "true" : "false";
  }
  function widgetFor(name, options, globalWidgets2) {
    if (!name) return void 0;
    return options.widgets?.[name] ?? globalWidgets2[name] ?? builtInWidgets[name];
  }
  function appearanceField(field) {
    return field ?? {};
  }
  function checkboxInput(context) {
    if (!(context.control instanceof HTMLInputElement) || context.control.type !== "checkbox") {
      throw new TypeError("Missing checkbox");
    }
    return context.control;
  }
  function applyCheckboxState(input, state) {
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
  function nextTristate(state) {
    if (state === "null") return "true";
    if (state === "true") return "false";
    return "null";
  }
  function paintCheckboxLabel(host, state) {
    const text = host.querySelector("[data-checkbox-label]");
    if (!(text instanceof HTMLElement)) return;
    const label = state === "true" ? text.dataset.trueLabel : state === "false" ? text.dataset.falseLabel : text.dataset.nullLabel;
    if (label) text.textContent = label;
  }
  function mountButton(context) {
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
  function mountSwitch(context) {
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
  function mountTristate(context) {
    const input = checkboxInput(context);
    const initial = context.host.dataset.initialState || "null";
    let state = initial === "true" || initial === "false" ? initial : "null";
    let fromKeyboard = false;
    const apply = (next, notify2) => {
      state = next;
      applyCheckboxState(input, state);
      paintCheckboxLabel(context.host, state);
      if (notify2) context.notifyChange();
    };
    apply(state, false);
    const restore = () => {
      queueMicrotask(() => applyCheckboxState(input, state));
      setTimeout(() => applyCheckboxState(input, state), 0);
    };
    const onKeyDown = (event) => {
      if (input.getAttribute("role") === "switch" && (event.key === "ArrowRight" || event.key === "ArrowLeft")) {
        event.preventDefault();
        const order = ["false", "null", "true"];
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
    const onClick = (event) => {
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
  function acceptedFile(file, accept) {
    const tokens = accept.split(",").map((token) => token.trim().toLowerCase()).filter(Boolean);
    if (!tokens.length) return true;
    const name = file.name.toLowerCase();
    const type = file.type.toLowerCase();
    return tokens.some((token) => {
      if (token.startsWith(".")) return name.endsWith(token);
      if (token.endsWith("/*")) return type.startsWith(token.slice(0, -1));
      return type === token;
    });
  }
  function assignFiles(input, files) {
    const transfer = new DataTransfer();
    for (const file of files) transfer.items.add(file);
    input.files = transfer.files;
  }
  function renderDropzone(context) {
    const field = appearanceField(context.field);
    const list = field.showFileList === false ? "" : `<ul data-dropzone-list></ul>`;
    return `<span class="jdf-dropzone" data-dropzone data-remove-label="${escapeHtml(field.removeLabel || "Retirer")}"><input class="jdf-dropzone-input" type="file"${context.attributes ?? ""} data-dropzone-input tabindex="-1"><span class="jdf-dropzone-surface" tabindex="0" role="button" data-dropzone-open><span data-dropzone-label>${escapeHtml(field.dropLabel || "D\xE9poser un fichier")}</span><span data-dropzone-browse>${escapeHtml(field.browseLabel || "Parcourir")}</span></span>${list}</span>`;
  }
  function mountDropzone(context) {
    const input = context.control;
    if (!(input instanceof HTMLInputElement) || input.type !== "file") throw new TypeError("Missing file input");
    const zone = context.host.querySelector("[data-dropzone]");
    const surface = context.host.querySelector("[data-dropzone-open]");
    if (!(zone instanceof HTMLElement) || !(surface instanceof HTMLElement)) throw new TypeError("Missing dropzone");
    if (input.disabled) surface.tabIndex = -1;
    const removeLabel = zone.dataset.removeLabel || "Retirer";
    let dragDepth = 0;
    const paint = () => {
      const list = zone.querySelector("[data-dropzone-list]");
      if (!(list instanceof HTMLElement)) return;
      list.replaceChildren();
      const files = [...input.files ?? []];
      for (const file of files) {
        const item = document.createElement("li");
        const name = document.createElement("span");
        name.textContent = file.name;
        const remove = document.createElement("button");
        remove.type = "button";
        remove.textContent = removeLabel;
        remove.addEventListener("click", () => {
          assignFiles(input, files.filter((candidate) => candidate !== file));
          paint();
          context.notifyChange();
        });
        item.append(name, remove);
        list.append(item);
      }
      if (input.multiple && files.length > 1) {
        const clear = document.createElement("button");
        clear.type = "button";
        clear.textContent = "Tout retirer";
        clear.addEventListener("click", () => {
          assignFiles(input, []);
          paint();
          context.notifyChange();
        });
        list.append(clear);
      }
    };
    const open = () => {
      if (!input.disabled) input.click();
    };
    const onClick = (event) => {
      if (event.target instanceof Element && event.target.closest("button")) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (input.closest("label")) return;
      open();
    };
    const onKeyDown = (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      open();
    };
    const onDragEnter = (event) => {
      event.preventDefault();
      if (input.disabled) return;
      dragDepth += 1;
      zone.dataset.drag = "true";
    };
    const onDragOver = (event) => event.preventDefault();
    const onDragLeave = (event) => {
      event.preventDefault();
      dragDepth = Math.max(0, dragDepth - 1);
      if (!dragDepth) delete zone.dataset.drag;
    };
    const onDrop = (event) => {
      event.preventDefault();
      dragDepth = 0;
      delete zone.dataset.drag;
      if (input.disabled) return;
      const files = [...event.dataTransfer?.files ?? []].filter((file) => acceptedFile(file, input.accept));
      const next = input.multiple ? files : files.slice(0, 1);
      assignFiles(input, next);
      paint();
      context.notifyChange();
    };
    const onChange = () => paint();
    const onReset = () => setTimeout(paint, 0);
    zone.addEventListener("click", onClick);
    surface.addEventListener("keydown", onKeyDown);
    zone.addEventListener("dragenter", onDragEnter);
    zone.addEventListener("dragover", onDragOver);
    zone.addEventListener("dragleave", onDragLeave);
    zone.addEventListener("drop", onDrop);
    input.addEventListener("change", onChange);
    context.form.addEventListener("reset", onReset);
    paint();
    return () => {
      zone.removeEventListener("click", onClick);
      surface.removeEventListener("keydown", onKeyDown);
      zone.removeEventListener("dragenter", onDragEnter);
      zone.removeEventListener("dragover", onDragOver);
      zone.removeEventListener("dragleave", onDragLeave);
      zone.removeEventListener("drop", onDrop);
      input.removeEventListener("change", onChange);
      context.form.removeEventListener("reset", onReset);
      delete zone.dataset.drag;
    };
  }
  function searchBox(name, label, enabled) {
    if (!enabled) return "";
    return `<input type="search" data-widget-ui data-${name} autocomplete="off" aria-label="${escapeHtml(label)}" placeholder="${escapeHtml(label)}">`;
  }
  function renderDualList(context) {
    const field = appearanceField(context.field);
    const options = typeof context.options === "string" ? context.options : "";
    const availableLabel = field.availableLabel || "Disponibles";
    const selectedLabel = field.selectedLabel || "S\xE9lectionn\xE9s";
    const toRight = field.addAllLabel || "Tout vers la droite";
    const toLeft = field.removeAllLabel || "Tout vers la gauche";
    const slots = context.renderServiceSlots?.();
    const surface = slots ? " jdf-list-surface" : "";
    const caret = `<span class="jdf-dual-caret" aria-hidden="true"></span>`;
    return `<span class="jdf-dual${surface}" data-dual-list>${slots?.left ?? ""}<select class="jdf-dual-native"${context.attributes ?? ""} tabindex="-1" aria-hidden="true">${options}</select><span class="jdf-dual-available"><span class="jdf-dual-heading"><span>${escapeHtml(availableLabel)}</span><button type="button" data-dual-add-all aria-label="${escapeHtml(toRight)}" title="${escapeHtml(toRight)}">${caret}</button></span><span class="jdf-dual-control">${searchBox("list-search", field.availableSearchLabel || "Recherche", field.searchable)}<select multiple data-widget-ui data-available-list size="8" aria-label="${escapeHtml(availableLabel)}"></select></span></span><span class="jdf-dual-selected"><span class="jdf-dual-heading"><button type="button" data-dual-remove-all aria-label="${escapeHtml(toLeft)}" title="${escapeHtml(toLeft)}">${caret}</button><span>${escapeHtml(selectedLabel)}</span></span><span class="jdf-dual-control">${searchBox("selected-search", field.selectedSearchLabel || "Recherche", field.searchable)}<select multiple data-widget-ui data-selected-list size="8" aria-label="${escapeHtml(selectedLabel)}"></select></span></span>${slots?.right ?? ""}<p data-dual-status aria-live="polite"></p></span>`;
  }
  function listValues(list) {
    return [...list.selectedOptions].map((option) => option.value);
  }
  function mountDualList(context) {
    const select = context.control;
    if (!(select instanceof HTMLSelectElement) || !select.multiple) throw new TypeError("Missing multiple select");
    const root = context.host.querySelector("[data-dual-list]");
    const available = context.host.querySelector("[data-available-list]");
    const selected = context.host.querySelector("[data-selected-list]");
    if (!(root instanceof HTMLElement) || !(available instanceof HTMLSelectElement) || !(selected instanceof HTMLSelectElement)) {
      throw new TypeError("Missing dual-list");
    }
    const availableSearch = root.querySelector("[data-list-search]");
    const selectedSearch = root.querySelector("[data-selected-search]");
    const status = root.querySelector("[data-dual-status]");
    const buttons = [...root.querySelectorAll("[data-dual-add-all], [data-dual-remove-all]")].filter((button) => button instanceof HTMLButtonElement);
    const paint = (message = "") => {
      const availableQuery = availableSearch instanceof HTMLInputElement ? availableSearch.value.trim().toLocaleLowerCase() : "";
      const selectedQuery = selectedSearch instanceof HTMLInputElement ? selectedSearch.value.trim().toLocaleLowerCase() : "";
      available.replaceChildren();
      selected.replaceChildren();
      let availableCount = 0;
      let selectedCount = 0;
      for (const option of select.options) {
        const query = option.selected ? selectedQuery : availableQuery;
        const visible = query === "" || (option.textContent ?? "").toLocaleLowerCase().includes(query);
        if (option.selected) selectedCount += 1;
        else availableCount += 1;
        if (!visible) continue;
        const copy = document.createElement("option");
        copy.value = option.value;
        copy.textContent = option.textContent;
        (option.selected ? selected : available).append(copy);
      }
      const availableCountElement = root.querySelector("[data-available-count]");
      const selectedCountElement = root.querySelector("[data-selected-count]");
      if (availableCountElement) availableCountElement.textContent = String(availableCount);
      if (selectedCountElement) selectedCountElement.textContent = String(selectedCount);
      if (status instanceof HTMLElement) status.textContent = message;
      const disabled = disabledWithoutVisibility(select);
      available.disabled = disabled;
      selected.disabled = disabled;
      for (const button of buttons) button.disabled = disabled;
      if (availableSearch instanceof HTMLInputElement) availableSearch.disabled = disabled;
      if (selectedSearch instanceof HTMLInputElement) selectedSearch.disabled = disabled;
    };
    const move = (values, choose, action) => {
      if (select.disabled || !values.length) return;
      const wanted = new Set(values);
      for (const option of select.options) {
        if (wanted.has(option.value)) option.selected = choose;
      }
      paint(action);
      context.notifyChange();
    };
    const visibleValues = (list) => [...list.options].map((option) => option.value);
    const onClick = (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const action = target.closest("button");
      if (!(action instanceof HTMLButtonElement)) return;
      if (action.dataset.dualAddAll != null) move(visibleValues(available), true, "\xC9l\xE9ments visibles ajout\xE9s");
      if (action.dataset.dualRemoveAll != null) move(visibleValues(selected), false, "\xC9l\xE9ments visibles retir\xE9s");
    };
    const onDoubleClick = (event) => {
      const option = event.target;
      if (!(option instanceof HTMLOptionElement)) return;
      const list = option.closest("select");
      move([option.value], list === available, list === available ? "\xC9l\xE9ment ajout\xE9" : "\xC9l\xE9ment retir\xE9");
    };
    const onKeyDown = (event) => {
      if (event.key !== "Enter") return;
      const list = event.target;
      if (!(list instanceof HTMLSelectElement)) return;
      event.preventDefault();
      move(listValues(list), list === available, list === available ? "\xC9l\xE9ments ajout\xE9s" : "\xC9l\xE9ments retir\xE9s");
    };
    const onSearch = () => paint();
    const onReset = () => {
      setTimeout(() => {
        if (availableSearch instanceof HTMLInputElement) availableSearch.value = "";
        if (selectedSearch instanceof HTMLInputElement) selectedSearch.value = "";
        paint();
      }, 0);
    };
    const onNative = () => paint();
    select.addEventListener("input", onNative);
    root.addEventListener("click", onClick);
    available.addEventListener("dblclick", onDoubleClick);
    selected.addEventListener("dblclick", onDoubleClick);
    available.addEventListener("keydown", onKeyDown);
    selected.addEventListener("keydown", onKeyDown);
    availableSearch?.addEventListener("input", onSearch);
    selectedSearch?.addEventListener("input", onSearch);
    context.form.addEventListener("reset", onReset);
    paint();
    return () => {
      select.removeEventListener("input", onNative);
      root.removeEventListener("click", onClick);
      available.removeEventListener("dblclick", onDoubleClick);
      selected.removeEventListener("dblclick", onDoubleClick);
      available.removeEventListener("keydown", onKeyDown);
      selected.removeEventListener("keydown", onKeyDown);
      availableSearch?.removeEventListener("input", onSearch);
      selectedSearch?.removeEventListener("input", onSearch);
      context.form.removeEventListener("reset", onReset);
    };
  }
  function mountRadioButton() {
  }
  var builtInWidgets = {
    address: addressWidget,
    "date-range": dateRangeWidget,
    "time-range": dateRangeWidget,
    "datetime-range": dateRangeWidget,
    "text-autocomplete": autocompleteWidget,
    "text-otp": otpWidget,
    "text-format": formatWidget,
    phone: phoneWidget,
    "checkbox-switch": { mount: mountSwitch },
    "checkbox-button": { mount: mountButton },
    "checkbox-tristate": { mount: mountTristate },
    "radio-button": { mount: mountRadioButton },
    "file-dropzone": { render: renderDropzone, mount: mountDropzone },
    "select-dual-list": { render: renderDualList, mount: mountDualList }
  };

  // src/validation.ts
  var builtInMessages = {
    valueMissing: "Ce champ est obligatoire.",
    typeMismatch: "La valeur n\u2019est pas valide.",
    emailMismatch: "L\u2019adresse e-mail n\u2019est pas valide.",
    urlMismatch: "L\u2019adresse web n\u2019est pas valide.",
    patternMismatch: "Le format n\u2019est pas valide.",
    tooShort: "La valeur est trop courte.",
    tooLong: "La valeur est trop longue.",
    rangeUnderflow: "La valeur est inf\xE9rieure au minimum.",
    rangeOverflow: "La valeur est sup\xE9rieure au maximum.",
    stepMismatch: "La valeur n\u2019est pas un pas autoris\xE9.",
    badInput: "La valeur n\u2019est pas valide.",
    sameAsMismatch: "La valeur doit \xEAtre identique."
  };
  var SKIP_INPUT_TYPES = /* @__PURE__ */ new Set(["button", "submit", "reset", "image", "hidden"]);
  var formStates = /* @__PURE__ */ new WeakMap();
  var formNumber = 0;
  function errorState(form) {
    let state = formStates.get(form);
    if (state) return state;
    state = {
      showBuiltIn: false,
      summary: "",
      messages: {},
      signature: "",
      external: { form: [], fields: /* @__PURE__ */ new Map() },
      widgets: {},
      widgetFields: [],
      mounted: /* @__PURE__ */ new WeakSet(),
      cleanups: /* @__PURE__ */ new WeakMap()
    };
    formStates.set(form, state);
    return state;
  }
  function rememberForm(form, config, options) {
    const state = errorState(form);
    const messages = { ...copyMessages(config.messages), ...copyMessages(options.messages) };
    state.summary = messages.summary || "";
    delete messages.summary;
    state.messages = messages;
    state.widgets = { ...builtInWidgets, ...globalWidgets, ...options.widgets };
  }
  function copyMessages(source) {
    const copy = {};
    assignMessages(copy, source);
    return copy;
  }
  function asMessages(value) {
    if (value == null || value === false) return [];
    const list = Array.isArray(value) ? value : [value];
    return list.map((item) => String(item).trim()).filter(Boolean);
  }
  function normalizeErrors(errors) {
    const fields = /* @__PURE__ */ new Map();
    const source = errors?.fields;
    if (source && typeof source === "object") {
      for (const name of Object.keys(source)) {
        const messages = asMessages(readOwn(source, name));
        if (messages.length) fields.set(name, messages);
      }
    }
    return { form: asMessages(errors?.form), fields };
  }
  function validMessages(value) {
    return typeof value === "string" || Array.isArray(value) && value.every((item) => typeof item === "string");
  }
  function isFormErrors(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    if (Object.keys(value).some((key) => key !== "form" && key !== "fields")) return false;
    const form = readOwn(value, "form");
    const fields = readOwn(value, "fields");
    if (form !== void 0 && !validMessages(form)) return false;
    if (fields === void 0) return true;
    if (!fields || typeof fields !== "object" || Array.isArray(fields)) return false;
    return Object.values(fields).every(validMessages);
  }
  function configuredMessage(state, key) {
    const local = readOwn(state.messages, key);
    if (typeof local === "string" && local) return local;
    const globalMessage = readOwn(globalMessages, key);
    if (typeof globalMessage === "string" && globalMessage) return globalMessage;
    return "";
  }
  function customMessage(input, key) {
    const direct = input.getAttribute(messageAttributeName(key));
    if (direct) return direct;
    if (key !== "typeMismatch") return "";
    if (input.type === "email") return input.getAttribute(messageAttributeName("emailMismatch")) || "";
    if (input.type === "url") return input.getAttribute(messageAttributeName("urlMismatch")) || "";
    return "";
  }
  function limitMessage(key, input) {
    if (input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) {
      if (key === "tooShort" && input.minLength > 0) return `Saisissez au moins ${input.minLength} caract\xE8res.`;
      if (key === "tooLong" && input.maxLength > 0) return `Saisissez au plus ${input.maxLength} caract\xE8res.`;
    }
    if (input instanceof HTMLInputElement) {
      if (key === "rangeUnderflow" && input.min !== "") return `La valeur minimale est ${input.min}.`;
      if (key === "rangeOverflow" && input.max !== "") return `La valeur maximale est ${input.max}.`;
    }
    return "";
  }
  function typeMessage(state, input) {
    if (input.type === "email") return configuredMessage(state, "emailMismatch") || builtInMessages.emailMismatch || "";
    if (input.type === "url") return configuredMessage(state, "urlMismatch") || builtInMessages.urlMismatch || "";
    return "";
  }
  function messageFor(state, input, key) {
    const custom = customMessage(input, key);
    if (custom) return custom;
    const configured = configuredMessage(state, key);
    if (configured) return configured;
    if (key === "typeMismatch") return typeMessage(state, input) || builtInMessages.typeMismatch || "";
    const fallback = readOwn(builtInMessages, key);
    return limitMessage(key, input) || (typeof fallback === "string" ? fallback : "");
  }
  function skipsControl(input) {
    return !input || input.disabled || SKIP_INPUT_TYPES.has(input.type);
  }
  function isEmptyValue(input) {
    if (input instanceof HTMLInputElement && input.type === "checkbox") return !input.checked;
    if (input instanceof HTMLInputElement && input.type === "file") {
      const files = input.files;
      if (!files) throw new TypeError("Missing files");
      return files.length === 0;
    }
    if (input instanceof HTMLSelectElement && input.multiple) return input.selectedOptions.length === 0;
    return String(input.value ?? "").trim() === "";
  }
  function lengthKey(input) {
    if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) return "";
    if (input.minLength > 0 && input.value.length < input.minLength) return "tooShort";
    if (input.maxLength > 0 && input.value.length > input.maxLength) return "tooLong";
    return "";
  }
  function numberBound(input) {
    if (!(input instanceof HTMLInputElement)) return "";
    if (input.type !== "number" && input.type !== "range") return "";
    const value = Number(input.value);
    if (!Number.isFinite(value)) return "";
    if (input.min !== "" && value < Number(input.min)) return "rangeUnderflow";
    if (input.max !== "" && value > Number(input.max)) return "rangeOverflow";
    return "";
  }
  function failingKey(input) {
    if (input.validity?.badInput) return "badInput";
    if (isEmptyValue(input)) return input.required ? "valueMissing" : "";
    if (input.validity?.typeMismatch) return "typeMismatch";
    if (input.validity?.patternMismatch) return "patternMismatch";
    return lengthKey(input) || numberBound(input) || rangeKey(input);
  }
  function rangeKey(input) {
    if (input.validity?.rangeUnderflow) return "rangeUnderflow";
    if (input.validity?.rangeOverflow) return "rangeOverflow";
    if (input.validity?.stepMismatch) return "stepMismatch";
    return "";
  }
  function controlsNamed(form, name) {
    const named = [];
    for (const element of form.elements) {
      if (isFormControl(element) && element.name === name) named.push(element);
    }
    return named;
  }
  function addFieldMessage(fields, name, message) {
    if (!message) return;
    const list = fields.get(name) ?? [];
    if (!list.includes(message)) list.push(message);
    fields.set(name, list);
  }
  function collectRadioError(form, state, fields, input, seen) {
    if (seen.has(input.name)) return;
    seen.add(input.name);
    const group = controlsNamed(form, input.name);
    const required = group.some((control) => control.required);
    if (!required || group.some((control) => control instanceof HTMLInputElement && control.checked)) return;
    addFieldMessage(fields, input.name, messageFor(state, input, "valueMissing"));
  }
  function collectControlError(state, fields, input) {
    const key = failingKey(input);
    if (key) addFieldMessage(fields, input.name, messageFor(state, input, key));
  }
  function collectAddressError(state, fields, input) {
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
  function collectDateRangeError(fields, input) {
    if (!(input instanceof HTMLInputElement)) return false;
    if (!input.hasAttribute("data-interval-value") && !input.hasAttribute("data-period-value")) return false;
    if (!input.disabled && input.validationMessage) addFieldMessage(fields, input.name, input.validationMessage);
    return true;
  }
  function collectPhoneError(fields, input) {
    if (!(input instanceof HTMLInputElement) || input.dataset.format !== "phone") return false;
    if (input.disabled || !input.validationMessage) return false;
    addFieldMessage(fields, input.name, input.validationMessage);
    return true;
  }
  function sameFormValue(left, right) {
    if (left === right) return true;
    if (left == null || right == null) return false;
    if (typeof left === "object" || typeof right === "object") return JSON.stringify(left) === JSON.stringify(right);
    return String(left) === String(right);
  }
  function primaryControl(host) {
    return controlsOf(host).find(
      (control) => !control.hasAttribute("data-widget-ui") && !control.hasAttribute("data-select-api-search") && !control.hasAttribute("data-field-service") && !control.hasAttribute("data-period-value")
    ) ?? null;
  }
  function collectSameAs(form, state, fields) {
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
  function collectBuiltIn(form, state) {
    const fields = /* @__PURE__ */ new Map();
    const seen = /* @__PURE__ */ new Set();
    for (const input of controlsOf(form)) {
      if (input.closest("[data-jdf-hidden]")) continue;
      if (input.hasAttribute("data-widget-ui")) continue;
      if (collectAddressError(state, fields, input)) continue;
      if (collectDateRangeError(fields, input)) continue;
      if (skipsControl(input)) continue;
      if (collectPhoneError(fields, input)) continue;
      if (input instanceof HTMLInputElement && input.type === "radio") collectRadioError(form, state, fields, input, seen);
      else collectControlError(state, fields, input);
    }
    collectSameAs(form, state, fields);
    return { form: [], fields };
  }
  function mergeErrorLists(builtIn, external) {
    const fields = /* @__PURE__ */ new Map();
    for (const source of [builtIn, external]) {
      for (const [name, messages] of source.fields) {
        for (const message of messages) addFieldMessage(fields, name, message);
      }
    }
    return { form: [...builtIn.form, ...external.form], fields };
  }
  function currentErrors(form) {
    const state = errorState(form);
    const builtIn = state.showBuiltIn ? collectBuiltIn(form, state) : { form: [], fields: /* @__PURE__ */ new Map() };
    return mergeErrorLists(builtIn, state.external);
  }
  function errorSignature(errors) {
    const fieldPart = [...errors.fields].map(([name, messages]) => `${name}=${messages.join("\n")}`).join("\n");
    return `${errors.form.join("\n")}
${fieldPart}`;
  }
  function ensureFormId(form) {
    if (!form.id) form.id = `jdf-form-${++formNumber}`;
    return form.id;
  }
  function slug(value) {
    return String(value).replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-|-$/g, "") || "field";
  }
  function ensureErrorUi(form) {
    ensureFormId(form);
    if (!form.querySelector(":scope > [data-form-errors]")) {
      const banner = document.createElement("div");
      banner.className = "jdf-form-errors";
      banner.hidden = true;
      banner.dataset.formErrors = "";
      banner.setAttribute("aria-live", "assertive");
      form.prepend(banner);
    }
    for (const host of form.querySelectorAll("[data-repeatable-field-item], [data-field]")) {
      if (!(host instanceof HTMLElement) || host.querySelector(":scope > [data-field-error]")) continue;
      const slot = document.createElement("div");
      slot.className = "jdf-field-error";
      slot.hidden = true;
      slot.dataset.fieldError = "";
      host.append(slot);
    }
  }
  function clearPresentedErrors(form) {
    const errorIds = new Set([...form.querySelectorAll("[data-field-error]")].map((slot) => slot.id).filter(Boolean));
    for (const host of form.querySelectorAll(".jdf-invalid")) host.classList.remove("jdf-invalid");
    for (const slot of form.querySelectorAll("[data-field-error]")) {
      if (!(slot instanceof HTMLElement)) continue;
      slot.hidden = true;
      slot.replaceChildren();
    }
    for (const control of form.querySelectorAll("[aria-invalid]")) {
      control.removeAttribute("aria-invalid");
      const descriptions = (control.getAttribute("aria-describedby") ?? "").split(/\s+/).filter((id) => id && !errorIds.has(id));
      if (descriptions.length) control.setAttribute("aria-describedby", descriptions.join(" "));
      else control.removeAttribute("aria-describedby");
    }
    for (const mark of form.querySelectorAll(".jdf-error-mark")) mark.remove();
  }
  function visibleLabelText(element) {
    if (!element) return "";
    const copy = element.cloneNode(true);
    if (!(copy instanceof Element)) return "";
    for (const node of copy.querySelectorAll(".jdf-tooltip, .jdf-tooltip-trigger, .jdf-attribution-trigger")) node.remove();
    return copy.textContent?.replace(/\s+/g, " ").trim() ?? "";
  }
  function labelFrom(element) {
    if (!element) return "";
    const legend = element.querySelector(":scope > legend");
    const legendText = visibleLabelText(legend);
    if (legendText) return legendText;
    const label = element.querySelector(":scope > label");
    const labelled = label?.querySelector(":scope > .jdf-labelled");
    if (labelled) return visibleLabelText(labelled);
    const text = [...label?.childNodes ?? []].find((node) => node instanceof Text && node.textContent.trim() !== "");
    if (text?.textContent.trim()) return text.textContent.trim();
    const caption = element.querySelector(":scope > .jdf-trigger-frame .jdf-field-label, :scope > .jdf-field-label, :scope > .jdf-combined > .jdf-combined-label");
    return visibleLabelText(caption);
  }
  function fieldLabel(input) {
    const item = input.closest("[data-repeatable-field-item]");
    const source = item ? input.closest("[data-repeatable-field]") : input.closest("[data-field]");
    const label = labelFrom(source) || input.getAttribute("aria-label") || input.name;
    if (!item) return label;
    const parent = item.parentElement;
    if (!parent) throw new TypeError("Missing repeatable item parent");
    const index = [...parent.children].indexOf(item) + 1;
    return `${label} (${index})`;
  }
  function assignControlIds(form, controls) {
    const first = controls[0];
    if (!first) return;
    const base = `${form.id}-field-${slug(first.name)}`;
    controls.forEach((control, index) => {
      if (!control.id) control.id = index === 0 ? base : `${base}-${index}`;
    });
  }
  function paintFieldError(form, name, messages) {
    const controls = controlsNamed(form, name).filter(
      (element) => !SKIP_INPUT_TYPES.has(element.type) || element.hasAttribute("data-address-value")
    );
    const input = controls[0];
    const host = input?.closest("[data-repeatable-field-item], [data-field]");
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
    let surface = null;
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
  var UNMARKED_INPUT_TYPES = /* @__PURE__ */ new Set(["checkbox", "radio", "hidden", "range", "color", "button", "submit", "reset", "image"]);
  function markInvalid(control, descriptionId) {
    control.setAttribute("aria-invalid", "true");
    const descriptions = (control.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
    if (!descriptions.includes(descriptionId)) control.setAttribute("aria-describedby", [...descriptions, descriptionId].join(" "));
  }
  function mirrorSelectApiValidity(control, descriptionId) {
    const host = control.closest("[data-select-api]");
    if (!(host instanceof HTMLElement)) return;
    const surface = host.dataset.appearance === "tags" ? host.querySelector("[data-select-api-search]") : host.querySelector("[data-select-api-toggle]");
    if (!(surface instanceof HTMLElement) || surface === control) return;
    markInvalid(surface, descriptionId);
  }
  function mirrorCompositeValidity(control, descriptionId) {
    const host = control.closest("[data-interval], [data-otp]");
    if (!(host instanceof HTMLElement)) return;
    for (const surface of host.querySelectorAll("[data-range-start], [data-range-end], [data-otp-box]")) {
      if (!(surface instanceof HTMLElement) || surface === control) continue;
      markInvalid(surface, descriptionId);
    }
  }
  function showErrorMark(control) {
    if (UNMARKED_INPUT_TYPES.has(control.type) || control.closest("[data-select-api], [data-interval], [data-otp]")) return;
    const parent = control.parentElement;
    if (!parent || parent.querySelector(":scope > .jdf-error-mark")) return;
    const mark = document.createElement("span");
    mark.className = "jdf-error-mark";
    mark.setAttribute("aria-hidden", "true");
    mark.textContent = "!";
    control.after(mark);
  }
  function bannerLine(row) {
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
  function errorCountLabel(count) {
    return count > 1 ? `${count} erreurs` : `${count} erreur`;
  }
  function customSummary(form) {
    const state = errorState(form);
    return state.summary || configuredMessage(state, "summary") || "";
  }
  function bannerGroup(title, rows) {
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
  function paintBanner(form, groups) {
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
    if (groups.general.length) banner.append(bannerGroup("Erreurs g\xE9n\xE9rales", groups.general));
    if (groups.fields.length) banner.append(bannerGroup("Champs", groups.fields));
    banner.hidden = false;
  }
  function presentErrors(form, errors) {
    ensureErrorUi(form);
    clearPresentedErrors(form);
    const general = errors.form.map((message) => ({ message }));
    const fields = [];
    for (const [name, messages] of errors.fields) {
      const input = paintFieldError(form, name, messages);
      const label = input ? fieldLabel(input) : name;
      for (const message of messages) {
        const row = { message, label };
        if (input) row.input = input;
        fields.push(row);
      }
    }
    paintBanner(form, { general, fields });
  }
  function focusErrors(form, name) {
    const marked = name ? controlsNamed(form, name)[0] : form.querySelector(".jdf-invalid [aria-invalid='true']");
    const input = marked instanceof HTMLElement ? marked : form.querySelector(".jdf-invalid input, .jdf-invalid select, .jdf-invalid textarea");
    if (input instanceof HTMLElement) {
      const host = input.closest("[data-select-api]");
      const selectApi = host instanceof HTMLElement && host.dataset.appearance === "tags" ? host.querySelector("[data-select-api-search]") : host?.querySelector("[data-select-api-toggle]");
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
  function hasAnyError(errors) {
    return errors.form.length > 0 || errors.fields.size > 0;
  }
  function applyValidation(form, { focus = false } = {}) {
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
  function setFormErrors(form, source = {}, adapter) {
    const errors = adapter ? adapter(source) : source;
    if (!isFormErrors(errors)) throw new TypeError("Invalid form errors");
    const state = errorState(form);
    state.external = normalizeErrors(errors);
    state.signature = "";
    applyValidation(form);
  }
  function clearEditedFieldError(form, target) {
    let control = isFormControl(target) ? target : null;
    if (control?.hasAttribute("data-widget-ui") || control?.hasAttribute("data-select-api-search")) {
      if (!control.matches("[data-address-search], [data-address-part]")) return false;
      const host = control.closest("[data-repeatable-field-item], [data-field]");
      control = host instanceof HTMLElement ? primaryControl(host) : null;
    }
    if (!control?.name) return false;
    return errorState(form).external.fields.delete(control.name);
  }
  function clearFormErrors(form) {
    const state = errorState(form);
    state.external = normalizeErrors();
    state.showBuiltIn = false;
    state.signature = "";
    applyValidation(form);
  }
  function validateForm(form, { focus = true } = {}) {
    const state = errorState(form);
    state.showBuiltIn = true;
    state.signature = "";
    return applyValidation(form, { focus });
  }
  function validateSubmission(form) {
    const state = errorState(form);
    state.showBuiltIn = true;
    state.signature = "";
    applyValidation(form);
    const builtIn = collectBuiltIn(form, state);
    const valid = !hasAnyError(builtIn);
    if (!valid) focusErrors(form, builtIn.fields.keys().next().value);
    return valid;
  }
  function refreshErrors(form) {
    const state = formStates.get(form);
    if (!state) return;
    const external = state.external;
    if (!state.showBuiltIn && external.form.length === 0 && external.fields.size === 0) return;
    state.signature = "";
    applyValidation(form);
  }

  // src/visibility.ts
  function ruleOf(node) {
    const raw = node.getAttribute("data-visible-when");
    if (!raw) return null;
    try {
      const value = JSON.parse(raw);
      if (!value || typeof value !== "object" || Array.isArray(value)) return null;
      const field = value.field;
      if (typeof field !== "string" || !field) return null;
      return value;
    } catch {
      return null;
    }
  }
  function filled(value) {
    if (typeof value === "boolean") return value;
    if (value == null) return false;
    if (typeof value === "string") return value.trim() !== "";
    if (Array.isArray(value)) return value.length > 0;
    if (value instanceof File) return true;
    if (typeof value === "object") return Object.values(value).some((entry) => filled(entry));
    return true;
  }
  function sameScalar(actual, expected) {
    if (typeof expected === "boolean" || expected === null) return actual === expected;
    if (actual == null) return expected === "";
    return String(actual) === String(expected);
  }
  function matches(actual, rule) {
    const hasEquals = Object.hasOwn(rule, "equals");
    const list = Array.isArray(rule.in) ? rule.in : void 0;
    if (!hasEquals && !list) return filled(actual);
    if (hasEquals && sameScalar(actual, rule.equals)) return true;
    return list?.some((item) => sameScalar(actual, item)) ?? false;
  }
  function watched(node, fieldName) {
    const field = findNamedField(node, fieldName);
    return field ? readFieldElement(field) : void 0;
  }
  function applyVisibility(form) {
    for (const node of form.querySelectorAll("[data-visible-when]")) {
      if (!(node instanceof HTMLElement)) continue;
      const rule = ruleOf(node);
      const show = rule ? matches(watched(node, rule.field), rule) : true;
      node.hidden = !show;
      if (show) node.removeAttribute("data-jdf-hidden");
      else node.setAttribute("data-jdf-hidden", "");
    }
    for (const control of form.querySelectorAll("input[name], select[name], textarea[name], button[name]")) {
      if (!(control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement || control instanceof HTMLButtonElement)) continue;
      setVisibilityDisabled(control, Boolean(control.closest("[data-jdf-hidden]")));
    }
  }

  // src/widget-hosts.ts
  function widgetHosts(root) {
    const hosts = [];
    if (root instanceof HTMLElement && root.hasAttribute("data-widget")) hosts.push(root);
    for (const host of root.querySelectorAll("[data-widget]")) {
      if (host instanceof HTMLElement) hosts.push(host);
    }
    return hosts;
  }
  function releaseWidget(state, host) {
    state.cleanups.get(host)?.();
    state.cleanups.delete(host);
    state.mounted.delete(host);
  }
  function releaseWidgets(form, root = form) {
    const state = formStates.get(form);
    if (!state) return;
    for (const host of widgetHosts(root)) releaseWidget(state, host);
  }
  function mountWidgets(form, root = form) {
    const state = errorState(form);
    for (const host of widgetHosts(root)) {
      if (state.mounted.has(host)) continue;
      const name = host.dataset.widget ?? "";
      const widget = state.widgets[name];
      if (!widget) throw new TypeError(`Missing widget ${name}`);
      const control = controlsOf(host).find(
        (candidate) => !candidate.hasAttribute("data-widget-ui") && !candidate.hasAttribute("data-select-api-search") && !candidate.hasAttribute("data-field-service") && !candidate.hasAttribute("data-period-value")
      ) ?? null;
      const rawField = host.dataset.widgetField;
      const fieldIndex = rawField == null ? Number.NaN : Number(rawField);
      const field = Number.isInteger(fieldIndex) && fieldIndex >= 0 ? state.widgetFields[fieldIndex] : void 0;
      if (!field) throw new TypeError(`Missing widget field ${rawField ?? ""}`.trim());
      const context = {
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

  // src/repeatable.ts
  function positiveInteger(value, fallback) {
    const number = Number.parseInt(String(value), 10);
    return Number.isFinite(number) && number >= 0 ? number : fallback;
  }
  function ownButton(item, selector, itemSelector) {
    for (const button of item.querySelectorAll(selector)) {
      if (button instanceof HTMLButtonElement && button.closest(itemSelector) === item) return button;
    }
    return null;
  }
  function setButtonDisabled(button, disabled) {
    if (button) button.disabled = disabled;
  }
  function updateRepeater(element) {
    const items = [...mustElement(element, ":scope > [data-repeater-items]").children];
    const minItems = positiveInteger(element.dataset.minItems, 0);
    const maxItems = element.dataset.maxItems === "" ? Number.POSITIVE_INFINITY : positiveInteger(element.dataset.maxItems, Number.POSITIVE_INFINITY);
    mustButton(element, ":scope > [data-repeater-add]").disabled = items.length >= maxItems;
    items.forEach((item, index) => {
      if (!(item instanceof HTMLElement)) return;
      setButtonDisabled(ownButton(item, "[data-repeater-up]", "[data-repeater-item]"), index === 0);
      setButtonDisabled(ownButton(item, "[data-repeater-down]", "[data-repeater-item]"), index === items.length - 1);
      setButtonDisabled(ownButton(item, "[data-repeater-remove]", "[data-repeater-item]"), items.length <= minItems);
    });
  }
  function exclusiveServiceControls(repeatable, name) {
    const items = mustElement(repeatable, ":scope > [data-repeatable-field-items]").children;
    return [...items].flatMap(
      (item) => [...item.querySelectorAll("input[data-field-service]")].filter(
        (input) => input instanceof HTMLInputElement && input.dataset.fieldService === name && input.hasAttribute("data-service-exclusive") && input.closest("[data-repeatable-field-item]") === item
      )
    );
  }
  function normalizeExclusiveService(repeatable, name, changed, notify2 = false) {
    const controls = exclusiveServiceControls(repeatable, name);
    if (!controls.length) return;
    let selected = changed?.checked ? changed : controls.find((control) => control.checked);
    if (!selected && controls.some((control) => control.hasAttribute("data-service-required"))) {
      selected = changed ?? controls[0];
    }
    for (const control of controls) {
      const checked = control === selected;
      if (control.checked === checked) continue;
      control.checked = checked;
      if (notify2) control.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }
  function normalizeExclusiveServices(repeatable, notify2 = false) {
    const names = new Set(
      [...repeatable.querySelectorAll("input[data-field-service][data-service-exclusive]")].filter((input) => input.closest("[data-repeatable-field]") === repeatable).map((input) => input instanceof HTMLInputElement ? input.dataset.fieldService ?? "" : "").filter(Boolean)
    );
    for (const name of names) normalizeExclusiveService(repeatable, name, void 0, notify2);
  }
  function updateRepeatableField(element) {
    const items = [...mustElement(element, ":scope > [data-repeatable-field-items]").children];
    const minItems = positiveInteger(element.dataset.minItems, 1);
    const maxItems = element.dataset.maxItems === "" ? Number.POSITIVE_INFINITY : positiveInteger(element.dataset.maxItems, Number.POSITIVE_INFINITY);
    mustButton(element, ":scope > [data-repeatable-field-add]").disabled = element.hasAttribute("data-disabled") || items.length >= maxItems;
    items.forEach((item, index) => {
      if (!(item instanceof HTMLElement)) return;
      const disabled = element.hasAttribute("data-disabled");
      setButtonDisabled(ownButton(item, "[data-repeatable-field-up]", "[data-repeatable-field-item]"), disabled || index === 0);
      setButtonDisabled(ownButton(item, "[data-repeatable-field-down]", "[data-repeatable-field-item]"), disabled || index === items.length - 1);
      setButtonDisabled(ownButton(item, "[data-repeatable-field-remove]", "[data-repeatable-field-item]"), disabled || items.length <= minItems);
    });
  }
  function setItemCount(form, host, itemsSelector, count) {
    const items = mustElement(host, itemsSelector);
    const template = host.querySelector(":scope > template");
    while (items.children.length > count) {
      const last = items.lastElementChild;
      if (last instanceof HTMLElement) {
        releaseWidgets(form, last);
        releasePeriods(last);
      }
      last?.remove();
    }
    if (items.children.length < count && !(template instanceof HTMLTemplateElement)) throw new TypeError("Missing template");
    while (items.children.length < count && template instanceof HTMLTemplateElement) {
      items.append(template.content.cloneNode(true));
    }
    return [...items.children].filter((element) => element instanceof HTMLElement);
  }
  function moveWithin(parent, item, direction) {
    const siblings = [...parent.children];
    const next = siblings[siblings.indexOf(item) + direction];
    if (!(next instanceof HTMLElement)) return false;
    if (direction < 0) parent.insertBefore(item, next);
    else parent.insertBefore(next, item);
    return true;
  }
  function togglePassword(button) {
    const control = button.closest(".jdf-password-control");
    if (!(control instanceof HTMLElement)) throw new TypeError("Missing password control");
    const input = control.querySelector("input");
    if (!(input instanceof HTMLInputElement)) throw new TypeError("Missing password input");
    const visible = input.type === "password";
    input.type = visible ? "text" : "password";
    button.setAttribute("aria-pressed", String(visible));
    button.setAttribute("aria-label", visible ? "Masquer le mot de passe" : "Afficher le mot de passe");
  }
  function closestElement(start, selector) {
    const found = start.closest(selector);
    if (!(found instanceof HTMLElement)) throw new TypeError(`Missing element ${selector}`);
    return found;
  }
  function addRepeatableItem(form, button) {
    if (button instanceof HTMLButtonElement && button.disabled) return;
    const repeatable = closestElement(button, "[data-repeatable-field]");
    if (repeatable.hasAttribute("data-disabled")) return;
    const template = repeatable.querySelector(":scope > template");
    if (!(template instanceof HTMLTemplateElement)) throw new TypeError("Missing template");
    mustElement(repeatable, ":scope > [data-repeatable-field-items]").append(template.content.cloneNode(true));
    nameFields(form);
    updateRepeatableField(repeatable);
    normalizeExclusiveServices(repeatable, true);
    mountSelectApis(repeatable);
    mountWidgets(form, repeatable);
    mountPeriods(form, repeatable);
    syncTriggerFields(repeatable);
    applyVisibility(form);
    syncClearActions(repeatable);
    refreshErrors(form);
  }
  function removeRepeatableItem(form, button) {
    if (button instanceof HTMLButtonElement && button.disabled) return;
    const repeatable = closestElement(button, "[data-repeatable-field]");
    const item = closestElement(button, "[data-repeatable-field-item]");
    releaseWidgets(form, item);
    releasePeriods(item);
    item.remove();
    nameFields(form);
    updateRepeatableField(repeatable);
    normalizeExclusiveServices(repeatable, true);
    refreshErrors(form);
  }
  function addRepeaterItem(form, button) {
    if (button instanceof HTMLButtonElement && button.disabled) return;
    const repeater = closestElement(button, "[data-repeater]");
    const template = repeater.querySelector(":scope > template");
    if (!(template instanceof HTMLTemplateElement)) throw new TypeError("Missing template");
    mustElement(repeater, ":scope > [data-repeater-items]").append(template.content.cloneNode(true));
    nameFields(form);
    updateRepeater(repeater);
    for (const repeatable of repeater.querySelectorAll("[data-repeatable-field]")) {
      if (repeatable instanceof HTMLElement) {
        updateRepeatableField(repeatable);
        normalizeExclusiveServices(repeatable);
      }
    }
    mountSelectApis(repeater);
    mountWidgets(form, repeater);
    mountPeriods(form, repeater);
    syncTriggerFields(repeater);
    applyVisibility(form);
    syncClearActions(repeater);
    refreshErrors(form);
  }
  function moveRepeatableItem(form, button, direction) {
    if (button instanceof HTMLButtonElement && button.disabled) return;
    const repeatable = closestElement(button, "[data-repeatable-field]");
    const item = closestElement(button, "[data-repeatable-field-item]");
    if (!(item.parentElement instanceof HTMLElement) || !moveWithin(item.parentElement, item, direction)) return;
    nameFields(form);
    updateRepeatableField(repeatable);
    normalizeExclusiveServices(repeatable, true);
    refreshErrors(form);
  }
  function moveRepeaterItem(form, button, direction) {
    if (button instanceof HTMLButtonElement && button.disabled) return;
    const repeater = closestElement(button, "[data-repeater]");
    const item = closestElement(button, "[data-repeater-item]");
    if (!(item.parentElement instanceof HTMLElement) || !moveWithin(item.parentElement, item, direction)) return;
    nameFields(form);
    updateRepeater(repeater);
    for (const repeatable of repeater.querySelectorAll("[data-repeatable-field]")) {
      if (repeatable instanceof HTMLElement) {
        updateRepeatableField(repeatable);
        normalizeExclusiveServices(repeatable);
      }
    }
    refreshErrors(form);
  }
  function removeRepeaterItem(form, button) {
    if (button instanceof HTMLButtonElement && button.disabled) return;
    const repeater = closestElement(button, "[data-repeater]");
    const item = closestElement(button, "[data-repeater-item]");
    releaseWidgets(form, item);
    releasePeriods(item);
    item.remove();
    nameFields(form);
    updateRepeater(repeater);
    refreshErrors(form);
  }

  // src/write.ts
  function owns(values, key) {
    return Object.hasOwn(values, key);
  }
  function notify(control) {
    control.dispatchEvent(new Event("input", { bubbles: true }));
  }
  function primaryControls(element) {
    return controlsOf(element).filter(
      (control) => !control.hasAttribute("data-select-api-search") && !control.hasAttribute("data-widget-ui") && !control.hasAttribute("data-field-service") && !control.hasAttribute("data-period-value")
    );
  }
  function writeAddress(element, value) {
    const hidden = element.querySelector("[data-address-value]");
    if (!(hidden instanceof HTMLInputElement)) return;
    const next = {};
    for (const [key, entry] of Object.entries(value)) {
      if (typeof entry === "string") next[key] = entry;
    }
    hidden.value = JSON.stringify(next);
    const search = element.querySelector("[data-address-search]");
    if (search instanceof HTMLInputElement) search.value = next.text ?? "";
    for (const part of element.querySelectorAll("[data-address-part]")) {
      if (!(part instanceof HTMLInputElement)) continue;
      part.value = next[part.dataset.addressPart || ""] ?? "";
    }
  }
  function writeInterval(element, value) {
    const hidden = element.querySelector("[data-interval-value]");
    if (!(hidden instanceof HTMLInputElement)) return false;
    const start = element.querySelector("[data-range-start]");
    const end = element.querySelector("[data-range-end]");
    const startValue = typeof value.start === "string" ? value.start : "";
    const endValue = typeof value.end === "string" ? value.end : "";
    if (start instanceof HTMLInputElement) start.value = startValue;
    if (end instanceof HTMLInputElement) end.value = endValue;
    hidden.value = JSON.stringify({ start: startValue, end: endValue });
    if (start instanceof HTMLInputElement) notify(start);
    return true;
  }
  function paintOtp2(element, value) {
    const otp = element.querySelector("[data-otp]");
    if (!(otp instanceof HTMLElement)) return;
    for (const [index, box] of [...otp.querySelectorAll("[data-otp-box]")].entries()) {
      if (box instanceof HTMLInputElement) box.value = value[index] ?? "";
    }
  }
  function writePeriod(element, value) {
    const root = element.querySelector("[data-period]");
    if (!(root instanceof HTMLElement)) return;
    const start = root.querySelector("[data-range-start]");
    const end = root.querySelector("[data-range-end]");
    if (start instanceof HTMLInputElement) start.value = typeof value.start === "string" ? value.start : "";
    if (end instanceof HTMLInputElement) end.value = typeof value.end === "string" ? value.end : "";
    if (start instanceof HTMLInputElement) notify(start);
  }
  function writePrimary(element, value) {
    const inputs = primaryControls(element);
    const input = inputs[0];
    if (!input) return;
    if (input instanceof HTMLInputElement && input.type === "file") {
      if (value == null) input.value = "";
      return;
    }
    if (input instanceof HTMLInputElement && input.type === "radio") {
      const expected = value == null ? "" : String(value);
      for (const control of inputs) {
        if (control instanceof HTMLInputElement) control.checked = control.value === expected;
      }
      return;
    }
    if (input instanceof HTMLInputElement && input.type === "checkbox") {
      if (value === null && element.dataset.widget === "checkbox-tristate") {
        input.checked = false;
        input.indeterminate = true;
      } else {
        input.indeterminate = false;
        input.checked = value === true;
      }
      return;
    }
    if (input instanceof HTMLSelectElement && input.multiple) {
      const selected = new Set(Array.isArray(value) ? value.map((item) => String(item)) : []);
      for (const option of input.options) option.selected = selected.has(option.value);
      const widget = element.querySelector("[data-select-api]");
      if (widget instanceof HTMLElement) syncSelectApi(widget);
      if (element.querySelector("[data-dual-list]")) notify(input);
      return;
    }
    if (input instanceof HTMLSelectElement) {
      input.value = value == null ? "" : String(value);
      const widget = element.querySelector("[data-select-api]");
      if (widget instanceof HTMLElement) syncSelectApi(widget);
      return;
    }
    if (input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) {
      input.value = value == null ? "" : String(value);
      paintOtp2(element, input.value);
      if (input.hasAttribute("data-format")) notify(input);
    }
  }
  function isRecord(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value) && !(value instanceof File);
  }
  function writeFieldElement(element, value) {
    const services = controlsOf(element).filter(
      (control) => control instanceof HTMLInputElement && control.hasAttribute("data-field-service")
    );
    const period = element.querySelector(":scope [data-period]");
    let primary = value;
    if ((services.length || period) && isRecord(value)) {
      const key = element.dataset.valueKey || "value";
      primary = readOwn(value, key);
      for (const service of services) service.checked = readOwn(value, service.dataset.fieldService || "") === true;
      if (period) writePeriod(element, value);
    }
    if (element.dataset.widget === "address" && (primary === null || isRecord(primary))) {
      writeAddress(element, primary ?? {});
      return;
    }
    if ((primary === null || isRecord(primary)) && writeInterval(element, primary ?? {})) return;
    writePrimary(element, primary);
  }
  function clearFieldElement(element) {
    writeFieldElement(element, null);
    const widget = element.querySelector("[data-select-api]");
    if (widget instanceof HTMLElement) widget.dataset.selected = "";
    const search = element.querySelector("[data-address-search]");
    if (search instanceof HTMLInputElement) search.dispatchEvent(new Event("input", { bubbles: true }));
    const control = primaryControls(element)[0];
    if (!control) throw new TypeError("Missing field control");
    control.dispatchEvent(new Event("input", { bubbles: true }));
    control.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function writeContainer(form, container, values) {
    for (const element of childElements(container)) {
      if (element.hasAttribute("data-repeatable-field")) {
        const name = element.dataset.repeatableField ?? "";
        if (!owns(values, name)) continue;
        const value = readOwn(values, name);
        const rows = Array.isArray(value) ? value : [];
        const items = setItemCount(form, element, ":scope > [data-repeatable-field-items]", rows.length);
        for (const [index, item] of items.entries()) writeFieldElement(item, rows[index]);
        continue;
      }
      if (element.dataset.field) {
        const name = element.dataset.field;
        if (!owns(values, name)) continue;
        writeFieldElement(element, readOwn(values, name));
        continue;
      }
      if (element.dataset.repeater) {
        const name = element.dataset.repeater ?? "";
        if (!owns(values, name)) continue;
        const value = readOwn(values, name);
        const rows = Array.isArray(value) ? value : [];
        const items = setItemCount(form, element, ":scope > [data-repeater-items]", rows.length);
        items.forEach((item, index) => {
          const row = rows[index];
          if (row && typeof row === "object" && !Array.isArray(row) && !(row instanceof File)) writeContainer(form, item, row);
        });
        continue;
      }
      if (element.tagName === "FIELDSET" || element.hasAttribute("data-row") || element.hasAttribute("data-row-fields") || element.hasAttribute("data-block")) {
        writeContainer(form, element, values);
      }
    }
  }
  function syncCopies(form, target) {
    if (form.hasAttribute("data-jdf-writing")) return;
    const jobs = [];
    for (const host of form.querySelectorAll("[data-copy-from]")) {
      if (!(host instanceof HTMLElement)) continue;
      const fromName = host.dataset.copyFrom;
      const toName = host.dataset.copyTo;
      if (!fromName || !toName) continue;
      const box = host.querySelector("input[type='checkbox']");
      if (!(box instanceof HTMLInputElement) || !box.checked) continue;
      const from = findNamedField(host, fromName);
      const to = findNamedField(host, toName);
      if (!from || !to) continue;
      if (to.contains(target) || !(from.contains(target) || host.contains(target))) continue;
      jobs.push({ from, to });
    }
    if (!jobs.length) return;
    form.setAttribute("data-jdf-writing", "");
    try {
      for (const job of jobs) writeFieldElement(job.to, readFieldElement(job.from));
    } finally {
      form.removeAttribute("data-jdf-writing");
    }
  }
  function applyCheckedCopies(form) {
    for (const host of form.querySelectorAll("[data-copy-from]")) {
      if (!(host instanceof HTMLElement)) continue;
      const box = host.querySelector("input[type='checkbox']");
      if (box instanceof HTMLInputElement && box.checked) syncCopies(form, box);
    }
  }
  function finishWrite(form) {
    nameFields(form);
    for (const repeatable of form.querySelectorAll("[data-repeatable-field]")) {
      if (!(repeatable instanceof HTMLElement)) continue;
      updateRepeatableField(repeatable);
      normalizeExclusiveServices(repeatable);
    }
    for (const repeater of form.querySelectorAll("[data-repeater]")) {
      if (repeater instanceof HTMLElement) updateRepeater(repeater);
    }
    mountSelectApis(form);
    mountWidgets(form);
    mountPeriods(form);
    syncTriggerFields(form);
    applyVisibility(form);
    applyCheckedCopies(form);
    syncClearActions(form);
    refreshErrors(form);
  }
  function writeForm(form, values) {
    form.setAttribute("data-jdf-writing", "");
    try {
      writeContainer(form, form, values);
    } finally {
      form.removeAttribute("data-jdf-writing");
    }
    finishWrite(form);
  }

  // src/form-events.ts
  function onFormSubmit(event) {
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement)) return;
    if (validateSubmission(form)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }
  function onFormEdit(event) {
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement) || form.hasAttribute("data-jdf-writing")) return;
    const target = event.target;
    if (target instanceof HTMLInputElement && target.hasAttribute("data-service-exclusive")) {
      const repeatable = target.closest("[data-repeatable-field]");
      const name = target.dataset.fieldService;
      if (repeatable instanceof HTMLElement && name) normalizeExclusiveService(repeatable, name, target, true);
    }
    if (target instanceof HTMLInputElement && target.hasAttribute("data-trigger-value")) {
      const field = target.closest("[data-trigger-field]");
      if (field instanceof HTMLElement) syncTriggerField(field);
    }
    const search = target instanceof Element ? target.closest("[data-select-api-search]") : null;
    if (search) {
      const widget = search.closest("[data-select-api]");
      querySelectApi(widget instanceof HTMLElement ? widget : null);
    }
    const cleared = target instanceof Element && clearEditedFieldError(form, target);
    if (target instanceof Element) syncCopies(form, target);
    syncClearActions(form);
    applyVisibility(form);
    if (!cleared && !errorState(form).showBuiltIn) return;
    applyValidation(form);
  }
  function onFormReset(event) {
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement)) return;
    setTimeout(() => {
      for (const repeatable of form.querySelectorAll("[data-repeatable-field]")) {
        if (repeatable instanceof HTMLElement) normalizeExclusiveServices(repeatable, true);
      }
      for (const widget of form.querySelectorAll("[data-select-api]")) {
        if (widget instanceof HTMLElement) syncSelectApi(widget);
      }
      syncTriggerFields(form);
      applyVisibility(form);
      applyCheckedCopies(form);
      syncClearActions(form);
      if (errorState(form).showBuiltIn) applyValidation(form);
    }, 0);
  }
  function onRenderedClick(event) {
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement)) return;
    onFormClick(form, event);
  }
  function tagSearchWidget(event) {
    const search = event.target;
    if (!(search instanceof HTMLInputElement) || !search.hasAttribute("data-select-api-search")) return null;
    const widget = search.closest("[data-select-api]");
    return widget instanceof HTMLElement && isTagsWidget(widget) ? widget : null;
  }
  function onFormKeydown(event) {
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement)) return;
    const tags = tagSearchWidget(event);
    if (event.key === "Enter" && tags && addFreeSelectApiTag(tags)) {
      event.preventDefault();
      return;
    }
    if ((event.key === "Backspace" || event.key === "Delete") && tags) {
      const search = event.target;
      if (search instanceof HTMLInputElement && search.value === "") removeLastTag(tags);
      return;
    }
    if (event.key === "Backspace") return;
    if (event.key !== "Escape") return;
    for (const widget of form.querySelectorAll("[data-select-api]")) {
      if (widget instanceof HTMLElement) closeSelectApi(widget);
    }
    const active = document.activeElement;
    if (active instanceof HTMLElement && form.contains(active) && active.classList.contains("jdf-tooltip-trigger")) {
      active.blur();
    }
    closeTooltips(form);
    syncTooltipDismiss();
  }
  function onFormClick(form, event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const tooltipTrigger = target.closest(".jdf-tooltip-trigger");
    if (tooltipTrigger instanceof HTMLButtonElement) {
      event.preventDefault();
      const open = tooltipTrigger.getAttribute("aria-expanded") === "true";
      closeTooltips(form);
      if (!open) tooltipTrigger.setAttribute("aria-expanded", "true");
      syncTooltipDismiss();
      return;
    }
    closeTooltips(form);
    syncTooltipDismiss();
    const clear = target.closest("[data-field-clear]");
    if (clear instanceof HTMLButtonElement) {
      if (clear.hidden || clear.matches(":disabled")) return;
      const field = clear.closest("[data-repeatable-field-item], [data-field]");
      if (!(field instanceof HTMLElement)) throw new TypeError("Missing clearable field");
      clearFieldElement(field);
      return;
    }
    const clickedWidget = target.closest("[data-select-api]");
    for (const widget of form.querySelectorAll("[data-select-api]")) {
      if (widget !== clickedWidget && widget instanceof HTMLElement) closeSelectApi(widget);
    }
    const selectApiRemove = target.closest("[data-select-api-remove]");
    if (selectApiRemove instanceof HTMLElement) {
      event.preventDefault();
      const widget = selectApiRemove.closest("[data-select-api]");
      if (widget instanceof HTMLElement) removeSelectApiTag(widget, selectApiRemove.dataset.selectApiRemove);
      return;
    }
    const selectApiToggle = target.closest("[data-select-api-toggle]");
    if (selectApiToggle) {
      const widget = selectApiToggle.closest("[data-select-api]");
      if (widget instanceof HTMLElement) toggleSelectApi(widget);
      return;
    }
    const selectApiOption = target.closest("[data-select-api-option]");
    if (selectApiOption instanceof HTMLElement) {
      const widget = selectApiOption.closest("[data-select-api]");
      if (widget instanceof HTMLElement) chooseSelectApi(widget, selectApiOption.dataset.selectApiOption);
      return;
    }
    const tagsControl = target.closest("[data-tags-control]");
    if (tagsControl) {
      const widget = tagsControl.closest("[data-select-api]");
      if (widget instanceof HTMLElement) openSelectApi(widget);
      return;
    }
    const triggerMore = target.closest("[data-trigger-more]");
    if (triggerMore instanceof HTMLButtonElement) {
      event.preventDefault();
      toggleTriggerPreview(triggerMore);
      return;
    }
    if (activateTriggerField(target)) return;
    const passwordButton = target.closest("[data-password-toggle]");
    if (passwordButton instanceof HTMLElement) return togglePassword(passwordButton);
    const addFieldButton = target.closest("[data-repeatable-field-add]");
    if (addFieldButton instanceof HTMLElement) return addRepeatableItem(form, addFieldButton);
    const repeatableUp = target.closest("[data-repeatable-field-up]");
    if (repeatableUp instanceof HTMLElement) return moveRepeatableItem(form, repeatableUp, -1);
    const repeatableDown = target.closest("[data-repeatable-field-down]");
    if (repeatableDown instanceof HTMLElement) return moveRepeatableItem(form, repeatableDown, 1);
    const removeFieldButton = target.closest("[data-repeatable-field-remove]");
    if (removeFieldButton instanceof HTMLElement) return removeRepeatableItem(form, removeFieldButton);
    const addButton = target.closest("[data-repeater-add]");
    if (addButton instanceof HTMLElement) return addRepeaterItem(form, addButton);
    const repeaterUp = target.closest("[data-repeater-up]");
    if (repeaterUp instanceof HTMLElement) return moveRepeaterItem(form, repeaterUp, -1);
    const repeaterDown = target.closest("[data-repeater-down]");
    if (repeaterDown instanceof HTMLElement) return moveRepeaterItem(form, repeaterDown, 1);
    const removeButton = target.closest("[data-repeater-remove]");
    if (removeButton instanceof HTMLElement) removeRepeaterItem(form, removeButton);
  }
  function bindFormEvents(form) {
    form.addEventListener("click", onRenderedClick);
    form.addEventListener("keydown", onFormKeydown);
    form.addEventListener("submit", onFormSubmit);
    form.addEventListener("input", onFormEdit);
    form.addEventListener("change", onFormEdit);
    form.addEventListener("reset", onFormReset);
    return () => {
      releaseTriggerFields(form);
      form.removeEventListener("click", onRenderedClick);
      form.removeEventListener("keydown", onFormKeydown);
      form.removeEventListener("submit", onFormSubmit);
      form.removeEventListener("input", onFormEdit);
      form.removeEventListener("change", onFormEdit);
      form.removeEventListener("reset", onFormReset);
    };
  }

  // src/radius.ts
  var CSS_LENGTH = /^(?:0+(?:\.0+)?|\.0+|(?:\d+(?:\.\d+)?|\.\d+)(?:px|em|rem|ex|rex|ch|rch|cap|rcap|ic|ric|lh|rlh|vw|vh|vi|vb|vmin|vmax|svw|svh|svi|svb|svmin|svmax|lvw|lvh|lvi|lvb|lvmin|lvmax|dvw|dvh|dvi|dvb|dvmin|dvmax|cm|mm|q|in|pt|pc|%))$/i;
  function isValidRadius(value) {
    return typeof value === "string" && CSS_LENGTH.test(value);
  }

  // src/render-html.ts
  function positiveInteger2(value, fallback) {
    const number = Number.parseInt(String(value), 10);
    return Number.isFinite(number) && number >= 0 ? number : fallback;
  }
  var fieldLabelSerial = 0;
  function isTemplate(value) {
    return typeof value === "function";
  }
  function pickTemplate(fallback, ...candidates) {
    for (const candidate of candidates) {
      if (isTemplate(candidate)) return candidate;
    }
    return fallback;
  }
  function renderNodes(nodes, templates, session) {
    return (nodes ?? []).map((node) => renderNode(node, templates, session)).join("");
  }
  function separatorClass(node) {
    if (node.label && node.align === "left") return "jdf-separator jdf-separator-left";
    if (node.label && node.align === "right") return "jdf-separator jdf-separator-right";
    return "jdf-separator";
  }
  function renderSeparator(node) {
    const title = node.label ? `<span class="jdf-separator-title">${labelledText(node.label, node)}</span>` : "";
    return `<div${elementAttributes(node, separatorClass(node))} data-separator role="separator">${title}</div>`;
  }
  function renderRow(node, templates, session) {
    const content = renderNodes(node.fields, templates, session);
    const local = localTemplates(templates);
    const template = pickTemplate(builtInRow, readOwn(local, "row"), readOwn(globalTemplates, "row"));
    return template({ node, content });
  }
  function renderBlock(node, templates, session) {
    return `<div${elementAttributes(node, "jdf-block")} data-block>${renderNodes(node.fields, templates, session)}</div>`;
  }
  function renderFieldset(node, templates, session) {
    return `<fieldset${elementAttributes(node)}><legend>${labelledText(node.legend, node)}</legend>${renderNodes(node.fields, templates, session)}</fieldset>`;
  }
  function renderNode(node, templates, session) {
    if (!node) return "";
    switch (node.type) {
      case "separator":
        return renderSeparator(node);
      case "field":
        return renderField(node, templates, session);
      case "row":
        return renderRow(node, templates, session);
      case "block":
        return renderBlock(node, templates, session);
      case "fieldset":
        return renderFieldset(node, templates, session);
      case "repeater":
        return renderRepeater(node, templates, session);
      default:
        return "";
    }
  }
  function localTemplates(options) {
    return options?.templates ?? {};
  }
  function resolveControlTemplate(type, local) {
    if (type === "textarea" || type === "select" || type === "selectapi" || type === "radio" || type === "trigger") {
      return pickTemplate(builtInInput, readOwn(local, type), readOwn(globalTemplates, type), readOwn(builtInTemplates, type));
    }
    return pickTemplate(
      builtInInput,
      readOwn(local, type),
      readOwn(local, "input"),
      readOwn(globalTemplates, type),
      readOwn(globalTemplates, "input"),
      readOwn(builtInTemplates, type),
      readOwn(builtInTemplates, "input")
    );
  }
  function resolveFieldTemplate(type, local) {
    return pickTemplate(
      builtInField,
      readOwn(local.fieldTypes, type),
      readOwn(local, "field"),
      readOwn(globalTemplates.fieldTypes, type),
      readOwn(globalTemplates, "field"),
      readOwn(builtInTemplates.fieldTypes, type),
      readOwn(builtInTemplates, "field")
    );
  }
  function cssText(style) {
    if (!style) return "";
    if (typeof style === "string") return style.trim();
    return Object.entries(style).filter(([property, value]) => /^-{0,2}[A-Za-z][A-Za-z0-9-]*$/.test(property) && value != null && value !== "").map(([property, value]) => `${property}: ${String(value).replace(/[;<>]/g, "")}`).join("; ");
  }
  function colorSchemeAttribute(value) {
    const scheme = value === "light" || value === "dark" ? value : "auto";
    return ` data-jdf-color-scheme="${scheme}"`;
  }
  function behaviorAttributes(node) {
    if (!node) return "";
    const parts = [];
    const rule = node.visibleWhen;
    if (rule && typeof rule.field === "string" && rule.field) {
      const payload = { field: rule.field };
      if (rule.equals !== void 0) payload.equals = rule.equals;
      if (Array.isArray(rule.in)) payload.in = rule.in;
      parts.push(attribute("data-visible-when", JSON.stringify(payload)));
    }
    if (typeof node.sameAs === "string" && node.sameAs) parts.push(attribute("data-same-as", node.sameAs));
    const copy = node.copy;
    if (copy && typeof copy.from === "string" && typeof copy.to === "string") {
      parts.push(attribute("data-copy-from", copy.from), attribute("data-copy-to", copy.to));
    }
    return parts.join("");
  }
  function elementAttributes(node, className = "", extraStyle = "") {
    const classes = [className, node?.class].filter(Boolean).join(" ");
    const classAttr = classes ? ` class="${escapeHtml(classes)}"` : "";
    const style = [cssText(node?.style), extraStyle].filter(Boolean).join("; ");
    const styleAttr = style ? ` style="${escapeHtml(style)}"` : "";
    return `${classAttr}${styleAttr}${behaviorAttributes(node)}`;
  }
  function moveButtons(upLabel, downLabel, upName, downName, verticalPosition) {
    const up = escapeHtml(upLabel);
    const down = escapeHtml(downLabel);
    const caret = `<span class="jdf-move-caret" aria-hidden="true"></span>`;
    return `<span class="jdf-move"${optionalAttribute("data-vertical-position", verticalPosition)}><button type="button" data-${upName} aria-label="${up}" title="${up}">${caret}</button><button type="button" data-${downName} aria-label="${down}" title="${down}">${caret}</button></span>`;
  }
  var builtInInput = ({ type, attributes }) => `<input type="${escapeHtml(type)}"${attributes}>`;
  function widgetHost({ widget, initialState, widgetField }) {
    const widgetAttr = widget ? ` data-widget="${escapeHtml(widget)}"` : "";
    const fieldAttr = widget && widgetField != null ? ` data-widget-field="${widgetField}"` : "";
    const stateAttr = initialState ? ` data-initial-state="${escapeHtml(initialState)}"` : "";
    return `${widgetAttr}${fieldAttr}${stateAttr}`;
  }
  function isActionInput(type) {
    return type === "button" || type === "submit" || type === "reset" || type === "image";
  }
  function valueKeyAttribute(field) {
    if (!field || !field.services?.length && !activePeriod(field)) return "";
    return ` data-value-key="${escapeHtml(field.valueKey || "value")}"`;
  }
  function periodMarkup(field) {
    return field ? renderFieldPeriod(field) : "";
  }
  function withoutTrailingPeriod(markup, period) {
    if (!period) return markup;
    const index = markup.lastIndexOf(period);
    if (index < 0) return markup;
    return markup.slice(0, index) + markup.slice(index + period.length);
  }
  var builtInField = ({ field, name, label, control, help, widget, initialState, widgetField, combinedChrome }) => {
    const host = `<div${elementAttributes(field)} data-field="${name}"${valueKeyAttribute(field)}${widgetHost({ widget, initialState, widgetField })}>`;
    const note = help ?? "";
    const period = periodMarkup(field);
    if (field?.services?.length || combinedChrome) return `${host}${control}${period}${note}</div>`;
    const text = field?.hideLabel ? "" : shownLabel(field, label ?? "");
    if (isActionInput(field?.inputType)) {
      if (!text) return `${host}<label>${control}</label>${period}${note}</div>`;
      return `${host}<span class="jdf-field-label">${text}</span>${note}${control}${period}</div>`;
    }
    return `${host}<label>${text}${note}${control}</label>${period}</div>`;
  };
  var builtInRow = ({ node, content }) => {
    const rowLabel = node && "label" in node && typeof node.label === "string" ? node.label : "";
    const label = rowLabel ? `<span class="jdf-row-label">${labelledText(rowLabel, node)}</span>` : "";
    return `<div${elementAttributes(node, "jdf-row")} data-row>${label}<div class="jdf-row-fields" data-row-fields>${content ?? ""}</div></div>`;
  };
  var builtInTemplates = {
    input: builtInInput,
    password: ({ field, attributes }) => field?.revealable ? `<span class="jdf-password-control jdf-control-frame"><input type="password"${attributes}><button class="jdf-password-toggle" type="button" data-password-toggle aria-label="Afficher le mot de passe" aria-pressed="false"><span class="jdf-password-show" aria-hidden="true">\u{1F441}</span><span class="jdf-password-hide" aria-hidden="true">\u{1F648}</span></button></span>` : `<input type="password"${attributes}>`,
    textarea: ({ attributes, value }) => `<textarea${attributes}>${escapeHtml(value || "")}</textarea>`,
    select: ({ field, label, attributes, options, renderServiceSlots }) => {
      const accessibleLabel = field?.multiple && renderServiceSlots && !field.hideLabel && label ? ` aria-label="${label}"` : "";
      const select = `<select${attributes}${accessibleLabel}>${options}</select>`;
      if (!field?.multiple || !renderServiceSlots) return select;
      const slots = renderServiceSlots();
      return `<span class="jdf-multiselect jdf-list-surface">${slots.left}${select}${slots.right}</span>`;
    },
    selectapi: selectApiControl,
    radio: ({ attributes, options }) => Array.isArray(options) ? options.map(
      (option) => `<label class="jdf-radio-option"><input type="radio"${attributes} value="${escapeHtml(option.value)}"${option.checked ? " checked" : ""}><span>${escapeHtml(option.label)}</span></label>`
    ).join("") : "",
    trigger: ({ attributes, label }) => {
      const named = attributes?.includes("aria-label=") || !label ? "" : ` aria-label="${label}"`;
      return `<input class="jdf-trigger-value jdf-visually-hidden" type="text" data-trigger-value tabindex="-1" autocomplete="off"${named}${attributes ?? ""}>`;
    },
    row: builtInRow,
    field: builtInField,
    fieldTypes: {
      checkbox: ({ field, name, label, control, help, widget, initialState, widgetField, servicesRendered }) => {
        const legend = field?.hideLabel ? "" : `<legend>${shownLabel(field, label ?? "")}</legend>`;
        const styledAppearance = field?.appearance === "button" || field?.appearance === "icon";
        const appearance = styledAppearance ? ` data-appearance="${field.appearance}"` : "";
        const helpText = help ?? "";
        const button = field?.appearance === "button";
        const helpInCaption = !legend && !button;
        const beforeControl = legend ? helpText : "";
        const afterControl = !legend && button ? helpText : "";
        const option = servicesRendered ? control ?? "" : checkboxOption(field, control ?? "", helpInCaption ? helpText : "");
        const content = field && !servicesRendered ? servicesControl(field, option, "", false, false, "", [], "span") : option;
        return `<fieldset${elementAttributes(field, "jdf-checkbox-group")} data-field="${name}"${appearance}${valueKeyAttribute(field)}${widgetHost({ widget, initialState, widgetField })}>${legend}${beforeControl}${content}${afterControl}${periodMarkup(field)}</fieldset>`;
      },
      radio: ({ field, name, label, control, help, widget, widgetField, servicesRendered }) => {
        const legend = field?.hideLabel ? "" : `<legend>${shownLabel(field, label ?? "")}</legend>`;
        const appearance = field?.appearance === "button" ? ` data-appearance="button"` : "";
        const options = servicesRendered ? control ?? "" : `<div class="jdf-radio-options">${control}</div>`;
        const content = field && !servicesRendered ? servicesControl(field, options, "", false, false, "", [], "span") : options;
        return `<fieldset${elementAttributes(field, "jdf-radio-group")} data-field="${name}"${appearance}${valueKeyAttribute(field)}${widgetHost({ widget, widgetField })}>${legend}${help ?? ""}${content}${periodMarkup(field)}</fieldset>`;
      },
      selectapi: ({ field, name, label, control, help }) => {
        const title = field?.hideLabel ? "" : `<span class="jdf-field-label">${shownLabel(field, label ?? "")}</span>`;
        return `<div${elementAttributes(field)} data-field="${name}"${valueKeyAttribute(field)}>${title}${help ?? ""}${control}${periodMarkup(field)}</div>`;
      },
      address: ({ field, name, label, control, help, widget, widgetField }) => {
        const title = field?.hideLabel ? "" : `<span class="jdf-field-label">${shownLabel(field, label ?? "")}</span>`;
        return `<div${elementAttributes(field)} data-field="${name}"${valueKeyAttribute(field)}${widgetHost({ widget, widgetField })}>${title}${help ?? ""}${control}${periodMarkup(field)}</div>`;
      },
      trigger: ({ field, name, label, control, help, widget, initialState, widgetField, servicesRendered, renderServiceSlots }) => {
        const title = field?.hideLabel ? "" : `<span class="jdf-field-label">${shownLabel(field, label ?? "")}</span>`;
        const slots = renderServiceSlots?.();
        const servicesLeft = slots?.left ?? (servicesRendered ? "" : triggerServiceGroup(field, "left"));
        const servicesRight = slots?.right ?? (servicesRendered ? "" : triggerServiceGroup(field, "right"));
        const heading = title || servicesLeft || servicesRight ? `<div class="jdf-trigger-heading">${servicesLeft}${title}${servicesRight}</div>` : "";
        const lines = triggerPreviewLines(field?.previewLines);
        const more = escapeHtml(triggerLabel(field?.moreLabel, "Lire la suite"));
        const less = escapeHtml(triggerLabel(field?.lessLabel, "R\xE9duire"));
        const emptyLabel = triggerLabel(field?.emptyLabel, typeof field?.placeholder === "string" ? field.placeholder : "");
        const raw = typeof field?.value === "string" || typeof field?.value === "number" ? String(field.value) : "";
        const plain = plainText(raw);
        const empty = plain === "";
        const preview = escapeHtml(empty ? emptyLabel : plain);
        const emptyState = empty ? ` data-empty="true"` : "";
        const emptyClass = empty && emptyLabel ? " jdf-trigger-empty" : "";
        const disabled = field?.disabled ? " disabled" : "";
        const named = label ? ` aria-label="${label}"` : "";
        const emptyAttr = emptyLabel ? ` data-empty-label="${escapeHtml(emptyLabel)}"` : "";
        return `<div${elementAttributes(field, "jdf-trigger")} data-field="${name}" data-trigger-field data-preview-lines="${lines}" data-more-label="${more}" data-less-label="${less}"${emptyAttr}${valueKeyAttribute(field)}${widgetHost({ widget, initialState, widgetField })}><div class="jdf-trigger-frame" style="--jdf-trigger-lines: ${lines}">${heading}${help ?? ""}<button type="button" class="jdf-trigger-open" data-trigger-open${named}${disabled}><span class="jdf-trigger-preview${emptyClass}" data-trigger-preview${emptyState}>${preview}</span></button><button type="button" class="jdf-trigger-more" data-trigger-more hidden aria-expanded="false"${disabled}>${more}</button>${control ?? ""}</div>${periodMarkup(field)}</div>`;
      }
    }
  };
  function checkboxIcon(state, icon, fallback) {
    const className = ["jdf-checkbox-icon", `jdf-checkbox-icon-${state}`, icon?.class].filter(Boolean).join(" ");
    const text = icon ? icon.text ?? "" : fallback;
    return `<span class="${escapeHtml(className)}" aria-hidden="true">${escapeHtml(text)}</span>`;
  }
  function checkboxIcons(field) {
    return `<span class="jdf-checkbox-icons">${checkboxIcon("false", field.stateIcons?.false, "\u2606")}${checkboxIcon("true", field.stateIcons?.true, "\u2605")}${field.tristate ? checkboxIcon("null", field.stateIcons?.null, "\u2212") : ""}</span>`;
  }
  function serviceIcon(state, icon, fallback) {
    const className = ["jdf-service-icon", `jdf-service-icon-${state}`, icon?.class].filter(Boolean).join(" ");
    const text = icon ? icon.text ?? "" : fallback;
    return `<span class="${escapeHtml(className)}" aria-hidden="true">${escapeHtml(text)}</span>`;
  }
  function triggerServiceGroup(field, side) {
    const services = (field?.services ?? []).filter((service) => side === "left" ? service.position === "left" : service.position !== "left");
    if (!services.length) return "";
    return `<span class="jdf-trigger-services jdf-trigger-services-${side}">${services.map((service) => serviceMarkup(service, field?.disabled)).join("")}</span>`;
  }
  function serviceMarkup(service, disabled = false) {
    const checked = service.checked ? " checked" : "";
    const exclusive = service.exclusive ? " data-service-exclusive" : "";
    const required = service.required ? " data-service-required" : "";
    const icons = `${serviceIcon("false", service.stateIcons?.false, "\u25CB")}${serviceIcon("true", service.stateIcons?.true, "\u25CF")}`;
    const title = escapeHtml(service.title);
    const help = escapeHtml(service.help || service.title);
    return `<label class="jdf-field-service" title="${help}"${optionalAttribute("data-vertical-position", service.verticalPosition)}><input type="checkbox" data-field-service="${escapeHtml(service.name)}" aria-label="${title}"${checked}${exclusive}${required}${flag("disabled", disabled)}><span class="jdf-service-icons" title="${help}">${icons}</span></label>`;
  }
  function supportsClearAction(field) {
    const clearableTypes = [
      "text",
      "email",
      "search",
      "tel",
      "url",
      "password",
      "number",
      "date",
      "datetime-local",
      "month",
      "week",
      "time",
      "textarea",
      "select",
      "selectapi",
      "address",
      "date-range",
      "time-range",
      "datetime-range",
      "file",
      "trigger"
    ];
    return (!field.widget || field.widget === "address") && clearableTypes.includes(field.inputType ?? "");
  }
  function hasServiceChrome(field, actions) {
    return Boolean(field.services?.length || actions.length || supportsClearAction(field));
  }
  function fieldActions(field, labels) {
    const actions = [];
    if (field.clearable === true && supportsClearAction(field)) {
      const disabled = field.disabled || field.readonly ? " disabled" : "";
      const label = escapeHtml(labels.clear);
      actions.push({ markup: `<button type="button" class="jdf-service-action" data-field-clear aria-label="${label}" title="${label}" hidden${disabled}><span aria-hidden="true">\u232B</span></button>` });
    }
    if (field.inputType === "address" && (!field.widget || field.widget === "address")) {
      const label = escapeHtml(field.detailsLabel || "D\xE9tails de l\u2019adresse");
      const expanded = field.details === "expanded" ? "true" : "false";
      const disabled = field.disabled ? " disabled" : "";
      actions.unshift({ markup: `<button type="button" class="jdf-service-action" data-address-toggle aria-expanded="${expanded}" aria-label="${label}" title="${label}"${disabled}><span class="jdf-address-caret" aria-hidden="true"></span></button>` });
    }
    return actions;
  }
  function serviceGroups(field, actions = []) {
    const entries = [
      ...(field.services ?? []).map((service) => ({
        position: service.position,
        verticalPosition: service.verticalPosition,
        markup: serviceMarkup(service, field.disabled)
      })),
      ...actions
    ];
    const group = (side) => {
      const sideEntries = entries.filter((entry) => side === "left" ? entry.position === "left" : entry.position !== "left");
      const content = [
        ...sideEntries.filter((entry) => entry.verticalPosition !== "bottom"),
        ...sideEntries.filter((entry) => entry.verticalPosition === "bottom")
      ].map((entry) => entry.markup).join("");
      return `<span class="jdf-combined-services jdf-combined-services-${side}">${content}</span>`;
    };
    return { left: group("left"), right: group("right") };
  }
  function servicesControl(field, control, label, showLabel, framed = true, help = "", actions = [], mainTag = "label", repeatable = false, servicesRendered = false, labelFor = "") {
    if (!hasServiceChrome(field, actions)) return control;
    const title = showLabel && !field.hideLabel ? labelFor ? `<label class="jdf-combined-label" for="${labelFor}">${shownLabel(field, label)}</label>` : `<span class="jdf-combined-label">${shownLabel(field, label)}</span>` : "";
    const note = showLabel ? help : "";
    if (servicesRendered) return showLabel ? `<span class="jdf-combined">${title}${note}${control}</span>` : control;
    const { left, right } = serviceGroups(field, actions);
    const frame = framed ? " jdf-control-frame" : "";
    const repeatableClass = repeatable ? " jdf-repeatable-control-frame" : "";
    return `<span class="jdf-combined">${title}${note}<span class="jdf-combined-row${frame}${repeatableClass}">${left}<${mainTag} class="jdf-combined-main">${control}</${mainTag}>${right}</span></span>`;
  }
  function switchColorStyle(field) {
    const colors = field.stateColors;
    if (!colors) return "";
    const entries = [
      ["--jdf-switch-false", colors.false],
      ["--jdf-switch-null", colors.null],
      ["--jdf-switch-true", colors.true]
    ].filter((entry) => typeof entry[1] === "string" && entry[1].trim() !== "");
    if (!entries.length) return "";
    const style = entries.map(([name, value]) => `${name}: ${value.replace(/[;<>]/g, "")}`).join("; ");
    return attribute("style", style);
  }
  function checkboxOption(field, control, help) {
    const button = field?.appearance === "button";
    const labels = button ? field.stateLabels : void 0;
    const stateAttributes = [
      button ? " data-checkbox-label" : "",
      optionalAttribute("data-true-label", labels?.true),
      optionalAttribute("data-false-label", labels?.false),
      optionalAttribute("data-null-label", labels?.null)
    ].join("");
    const icons = field?.appearance === "icon" ? checkboxIcons(field) : "";
    const labelClass = field?.hideCheckboxLabel ? ` class="jdf-checkbox-label jdf-visually-hidden"` : "";
    const captionHelp = button ? "" : help;
    const colors = button && field ? switchColorStyle(field) : "";
    return `<label class="jdf-checkbox-option"${colors}>${control}${icons}<span class="jdf-checkbox-copy"><span${labelClass}${stateAttributes}>${escapeHtml(checkboxCaption(field, field?.label))}</span>${captionHelp}</span></label>`;
  }
  function checkboxCaption(field, label) {
    const fallback = field?.checkboxLabel || label || "";
    const labels = field?.appearance === "button" ? field.stateLabels : void 0;
    if (!labels) return fallback;
    if (field?.tristate) {
      if (field.checked === true) return labels.true || fallback;
      if (field.checked === false) return labels.false || fallback;
      return labels.null || fallback;
    }
    return field?.checked ? labels.true || fallback : labels.false || fallback;
  }
  function validateFieldServices(field) {
    if (!field.services?.length) return;
    const valueKey = field.valueKey?.trim() || "value";
    const names = /* @__PURE__ */ new Set();
    for (const service of field.services) {
      validatePosition(service.position, "service position");
      validateVerticalPosition(service.verticalPosition, "service verticalPosition");
      if (!service.name || names.has(service.name) || service.name === valueKey) {
        throw new TypeError(`Field service names must be unique and different from "${valueKey}"`);
      }
      if (service.required && !service.exclusive) {
        throw new TypeError(`Required field service "${service.name}" must be exclusive`);
      }
      if (service.exclusive && !field.repeatable) {
        throw new TypeError(`Exclusive field service "${service.name}" requires a repeatable field`);
      }
      names.add(service.name);
    }
  }
  function validatePosition(position, name) {
    if (position !== void 0 && position !== "left" && position !== "right") {
      throw new TypeError(`${name} must be "left" or "right"`);
    }
  }
  function validateVerticalPosition(position, name) {
    if (position !== void 0 && position !== "top" && position !== "bottom") {
      throw new TypeError(`${name} must be "top" or "bottom"`);
    }
  }
  function validateFieldPeriod(field) {
    const period = field.period;
    if (period == null || period === false) return;
    if (period !== true && (typeof period !== "object" || Array.isArray(period))) {
      throw new TypeError("Field period must be true or an object");
    }
    if (field.inputType === "date-range" || field.inputType === "time-range" || field.inputType === "datetime-range") {
      throw new TypeError("A period cannot be added to an interval field");
    }
    const valueKey = field.valueKey?.trim() || "value";
    if (valueKey === "start" || valueKey === "end") {
      throw new TypeError(`Field value key "${valueKey}" is reserved by period`);
    }
    for (const service of field.services ?? []) {
      if (service.name === "start" || service.name === "end") {
        throw new TypeError(`Field service "${service.name}" is reserved by period`);
      }
    }
  }
  function renderField(source, templates, session) {
    const field = source;
    validatePosition(field.removePosition, "removePosition");
    validatePosition(field.orderPosition, "orderPosition");
    validatePosition(field.unitPosition, "unitPosition");
    validateVerticalPosition(field.removeVerticalPosition, "removeVerticalPosition");
    validateVerticalPosition(field.orderVerticalPosition, "orderVerticalPosition");
    validateFieldServices(field);
    validateFieldPeriod(field);
    if (!field.repeatable) return renderSingleField(field, templates, session);
    const minItems = positiveInteger2(field.minItems, 1);
    const parsedMax = field.maxItems === void 0 ? null : positiveInteger2(field.maxItems, null);
    const maxItems = parsedMax === null ? null : Math.max(minItems, parsedMax);
    const removeLabel = escapeHtml(field.removeLabel || "Remove");
    const moves = moveButtons(session.labels.moveUp, session.labels.moveDown, "repeatable-field-up", "repeatable-field-down", field.orderVerticalPosition);
    const removeButton = `<button type="button" class="jdf-service-action" data-repeatable-field-remove aria-label="${removeLabel}" title="${removeLabel}"${optionalAttribute("data-vertical-position", field.removeVerticalPosition)}>\xD7</button>`;
    const actions = [
      { position: field.orderPosition, verticalPosition: field.orderVerticalPosition, markup: moves },
      { position: field.removePosition, verticalPosition: field.removeVerticalPosition ?? "bottom", markup: removeButton },
      ...fieldActions(field, session.labels)
    ];
    const configured = createFieldRendering({ ...field, repeatable: false }, templates, session, actions);
    const emptyField = {
      ...field,
      repeatable: false,
      value: "",
      checked: false
    };
    if (field.services) emptyField.services = field.services.map((service) => ({ ...service, checked: false }));
    if (typeof field.period === "object" && field.period) emptyField.period = { ...field.period, start: null, end: null };
    if (field.options) {
      emptyField.options = field.options.map((option) => {
        const copy = { ...option };
        delete copy.selected;
        delete copy.checked;
        return copy;
      });
    }
    const empty = createFieldRendering(emptyField, templates, session, actions);
    function renderItem(rendering) {
      const itemField = rendering.context.field;
      const buttonCheckbox = itemField.inputType === "checkbox" && itemField.appearance === "button";
      const radioGroup = itemField.inputType === "radio";
      const dropzone = itemField.inputType === "file" && itemField.appearance === "dropzone";
      const nativeControl = rendering.servicesRendered ? rendering.control : itemField.inputType === "checkbox" ? buttonCheckbox ? checkboxOption(itemField, rendering.control, "") : `<label class="jdf-checkbox-option">${rendering.control}<span>${escapeHtml(itemField.checkboxLabel || itemField.label)}</span></label>` : radioGroup ? `<div class="jdf-radio-options">${rendering.control}</div>` : rendering.control;
      if (itemField.inputType === "trigger") {
        const fieldTemplate = resolveFieldTemplate("trigger", rendering.local);
        const builtInTrigger = fieldTemplate === builtInTemplates.fieldTypes?.trigger;
        const cardContext = {
          ...rendering.context,
          field: builtInTrigger ? { ...itemField, services: [] } : itemField,
          servicesRendered: rendering.servicesRendered,
          rawControl: rendering.control,
          control: rendering.control,
          ...rendering.widgetField != null ? { widgetField: rendering.widgetField } : {}
        };
        if (builtInTrigger || rendering.servicesRendered) delete cardContext.renderServiceSlots;
        const period2 = periodMarkup(itemField);
        const card = withoutTrailingPeriod(fieldTemplate(cardContext), period2);
        const content2 = servicesControl(builtInTrigger ? itemField : { ...itemField, services: [] }, card, "", false, false, "", actions, "span", true, rendering.servicesRendered);
        return `<div class="jdf-repeatable-field-item" data-repeatable-field-item${valueKeyAttribute(field)}>${content2}${period2}</div>`;
      }
      const period = periodMarkup(itemField);
      const appearance = buttonCheckbox ? ` data-appearance="button"` : "";
      const framed = !radioGroup && !dropzone && itemField.inputType !== "checkbox" && itemField.inputType !== "textarea" && !(itemField.inputType === "select" && itemField.multiple);
      const content = servicesControl(itemField, nativeControl, "", false, framed, "", actions, "span", true, rendering.servicesRendered);
      return `<div class="jdf-repeatable-field-item" data-repeatable-field-item data-field="${rendering.context.name}"${valueKeyAttribute(field)}${appearance}${widgetHost(rendering)}>${content}${period}</div>`;
    }
    const configuredItem = renderItem(configured);
    const emptyItem = renderItem(empty);
    const initialItems = Array.from(
      { length: minItems },
      (_, index) => index === 0 ? configuredItem : emptyItem
    ).join("");
    const max = maxItems === null ? "" : String(maxItems);
    const legend = field.hideLabel ? "" : `<legend>${shownLabel(field, configured.context.label ?? "")}</legend>`;
    const locked = field.disabled ? " data-disabled" : "";
    const addDisabled = field.disabled ? " disabled" : "";
    return `<fieldset${elementAttributes(field, "jdf-repeatable-field")} data-repeatable-field="${configured.context.name}" data-min-items="${minItems}" data-max-items="${max}"${locked}>${legend}${configured.context.help}<div class="jdf-repeatable-field-items" data-repeatable-field-items>${initialItems}</div><template>${emptyItem}</template><button type="button" data-repeatable-field-add${addDisabled}>${escapeHtml(field.addLabel || "Add")}</button></fieldset>`;
  }
  function inputAttributes(field) {
    const placeholder = field.inputType === "checkbox" ? void 0 : present(field.placeholder);
    const value = typeof field.value === "string" || typeof field.value === "number" ? field.value : void 0;
    return [
      field.inputType === "search" && !field.widget ? " data-jdf-search" : "",
      attribute("placeholder", placeholder),
      attribute("pattern", present(field.pattern)),
      attribute("min", field.min),
      attribute("max", field.max),
      attribute("step", field.step),
      attribute("minlength", field.minLength),
      attribute("maxlength", field.maxLength),
      attribute("accept", present(field.accept)),
      attribute("src", present(safeResourceUrl(field.src))),
      attribute("alt", present(field.alt)),
      attribute("autocomplete", present(field.autocomplete)),
      attribute("value", value)
    ].join("");
  }
  function selectOptions(field) {
    return (field.options ?? []).map(
      (option) => `<option value="${escapeHtml(option.value)}"${option.selected ? " selected" : ""}>${escapeHtml(option.label)}</option>`
    ).join("");
  }
  function controlMarkup(field, name) {
    const required = flag("required", field.required);
    const disabled = flag("disabled", field.disabled);
    const messages = messageAttributes(field);
    if (field.inputType === "textarea") {
      const text = `${attribute("placeholder", present(field.placeholder))}${attribute("minlength", field.minLength)}${attribute("maxlength", field.maxLength)}${attribute("rows", field.rows)}${attribute("autocomplete", present(field.autocomplete))}`;
      return { attributes: ` name="${name}"${text}${required}${disabled}${flag("readonly", field.readonly)}${messages}` };
    }
    if (field.inputType === "select") {
      const count = field.options?.length || 0;
      const size = field.multiple ? attribute("size", field.size ?? (count || 2)) : "";
      return {
        attributes: ` name="${name}"${required}${flag("multiple", field.multiple)}${size}${disabled}${messages}`,
        options: selectOptions(field)
      };
    }
    if (field.inputType === "selectapi") {
      return { attributes: ` name="${name}"${required}${flag("multiple", isTagsField(field))}${disabled}${messages}` };
    }
    if (field.inputType === "address") {
      return { attributes: ` name="${name}"${required}${disabled}${messages}` };
    }
    if (field.inputType === "radio") {
      return {
        attributes: ` name="${name}"${required}${disabled}${messages}`,
        options: field.options ?? []
      };
    }
    const role = field.inputType === "checkbox" && field.appearance === "switch" ? ` role="switch"` : "";
    const switchColors = field.inputType === "checkbox" && field.appearance === "switch" ? switchColorStyle(field) : "";
    const flags = `${required}${disabled}${flag("readonly", field.readonly)}${flag("multiple", field.multiple)}${flag("checked", field.checked)}${role}${switchColors}`;
    return { attributes: ` name="${name}"${inputAttributes(field)}${flags}${messages}` };
  }
  function createFieldRendering(field, templates, session, actions = [], labelFor = "") {
    const name = escapeHtml(field.name);
    const label = escapeHtml(field.label);
    const help = field.help && !field.hideHelp ? `<small>${escapeHtml(field.help)}</small>` : "";
    const local = localTemplates(templates);
    const widget = fieldWidgetName(field);
    const registered = widgetFor(widget, templates, globalWidgets);
    if (widget && !registered) throw new TypeError(`Missing widget ${widget}`);
    const template = registered?.render ?? resolveControlTemplate(field.inputType ?? "", local);
    const markup = controlMarkup(field, name);
    const namedAttributes = label && (field.hideLabel || hasServiceChrome(field, actions) && field.inputType !== "address" && field.inputType !== "selectapi" && field.inputType !== "trigger" && !(field.inputType === "select" && field.multiple)) ? `${markup.attributes} aria-label="${label}"` : markup.attributes;
    const attributes = labelFor ? `${namedAttributes} id="${labelFor}"` : namedAttributes;
    const context = {
      field,
      name,
      label,
      help,
      attributes,
      labels: session.labels,
      escapeHtml
    };
    let servicesRendered = false;
    if (hasServiceChrome(field, actions)) {
      context.renderServiceSlots = () => {
        if (servicesRendered) throw new TypeError("Service slots may only be rendered once");
        servicesRendered = true;
        return serviceGroups(field, actions);
      };
    }
    if (field.inputType !== void 0) context.type = field.inputType;
    if (markup.options !== void 0) context.options = markup.options;
    if (typeof field.value === "string" || typeof field.value === "number") context.value = field.value;
    let widgetField;
    if (widget) {
      context.widget = widget;
      widgetField = session.widgetFields.length;
      session.widgetFields.push(field);
    }
    const initialState = widget.startsWith("checkbox-") ? initialCheckboxState(field) : "";
    if (initialState) context.initialState = initialState;
    const control = template(context);
    return {
      context,
      control,
      local,
      widget,
      initialState,
      get servicesRendered() {
        return servicesRendered;
      },
      ...widgetField != null ? { widgetField } : {}
    };
  }
  function renderSingleField(field, templates, session) {
    const actions = fieldActions(field, session.labels);
    const ownChrome = field.inputType === "checkbox" || field.inputType === "radio" || field.inputType === "selectapi" || field.inputType === "address" || field.inputType === "trigger";
    const labelFor = !ownChrome && !field.hideLabel && field.label && hasServiceChrome(field, actions) ? `jdf-control-${++fieldLabelSerial}` : "";
    const rendering = createFieldRendering(field, templates, session, actions, labelFor);
    const { context, control, local } = rendering;
    const helpInServices = !ownChrome && hasServiceChrome(field, actions) ? context.help ?? "" : "";
    const fieldTemplate = resolveFieldTemplate(field.inputType ?? "", local);
    const builtInGroup = fieldTemplate === builtInTemplates.fieldTypes?.checkbox || fieldTemplate === builtInTemplates.fieldTypes?.radio;
    const fieldContext = {
      ...context,
      rawControl: control,
      servicesRendered: rendering.servicesRendered,
      combinedChrome: !ownChrome && hasServiceChrome(field, actions),
      ...helpInServices ? { help: "" } : {},
      ...rendering.widgetField != null ? { widgetField: rendering.widgetField } : {},
      control: field.inputType === "trigger" || builtInGroup ? control : servicesControl(field, control, context.label ?? "", !ownChrome, true, helpInServices, actions, ownChrome ? "span" : "label", false, rendering.servicesRendered, labelFor)
    };
    if (rendering.servicesRendered) delete fieldContext.renderServiceSlots;
    return fieldTemplate(fieldContext);
  }
  function renderRepeater(node, templates, session) {
    validatePosition(node.removePosition, "removePosition");
    validatePosition(node.orderPosition, "orderPosition");
    validateVerticalPosition(node.removeVerticalPosition, "removeVerticalPosition");
    validateVerticalPosition(node.orderVerticalPosition, "orderVerticalPosition");
    const minItems = positiveInteger2(node.minItems, 0);
    const parsedMax = node.maxItems === void 0 ? null : positiveInteger2(node.maxItems, null);
    const maxItems = parsedMax === null ? null : Math.max(minItems, parsedMax);
    const title = node.form?.name ? `<p>${escapeHtml(node.form.name)}</p>` : "";
    const removeLabel = escapeHtml(node.removeLabel || "Remove");
    const moves = moveButtons(session.labels.moveUp, session.labels.moveDown, "repeater-up", "repeater-down", node.orderVerticalPosition);
    const body = `<div class="jdf-repeater-body" data-row-fields>${title}${renderNodes(node.form?.fields, templates, session)}</div>`;
    const remove = `<button type="button" class="jdf-service-action" data-repeater-remove aria-label="${removeLabel}" title="${removeLabel}"${optionalAttribute("data-vertical-position", node.removeVerticalPosition)}>\xD7</button>`;
    const groups = serviceGroups({}, [
      { position: node.orderPosition, verticalPosition: node.orderVerticalPosition, markup: moves },
      { position: node.removePosition, verticalPosition: node.removeVerticalPosition ?? "bottom", markup: remove }
    ]);
    const item = `<div data-repeater-item>${groups.left}${body}${groups.right}</div>`;
    const legend = !node.hideLabel && node.label ? `<legend>${labelledText(node.label, node)}</legend>` : "";
    const initialItems = Array.from({ length: minItems }, () => item).join("");
    const max = maxItems === null ? "" : String(maxItems);
    return `<fieldset${elementAttributes(node)} data-repeater="${escapeHtml(node.name)}" data-min-items="${minItems}" data-max-items="${max}">${legend}<div data-repeater-items>${initialItems}</div><template>${item}</template><button type="button" data-repeater-add>${escapeHtml(node.addLabel || "Add")}</button></fieldset>`;
  }
  function renderFormMarkup(config = {}, options = {}) {
    if (options.radius !== void 0 && !isValidRadius(options.radius)) {
      throw new TypeError(`Invalid CSS radius: ${options.radius}`);
    }
    const session = { widgetFields: [], labels: resolveLabels(config, options, globalLabels) };
    const name = config.name ? ` name="${escapeHtml(config.name)}"` : "";
    const radiusStyle = options.radius === void 0 ? "" : `--jdf-custom-radius: ${options.radius}`;
    const html = `<form${name}${elementAttributes(config, "jdf-form", radiusStyle)}${colorSchemeAttribute(options.colorScheme)}>${renderNodes(config.fields, options, session)}</form>`;
    return { html, widgetFields: session.widgetFields };
  }
  function formHTML(config = {}, options = {}) {
    return renderFormMarkup(config, options).html;
  }
  function messageAttributes(field) {
    const messages = field.messages;
    if (!messages || typeof messages !== "object") return "";
    return MESSAGE_KEYS.map((key) => {
      if (key === "summary") return "";
      const value = readOwn(messages, key);
      return typeof value === "string" && value ? attribute(messageAttributeName(key), value) : "";
    }).join("");
  }

  // src/index.ts
  var eventCleanups = /* @__PURE__ */ new WeakMap();
  function renderForm(container, config = {}, options = {}) {
    const rendered = renderFormMarkup(config, options);
    const previous = container.querySelector("form");
    if (previous instanceof HTMLFormElement && formStates.has(previous)) destroyForm(previous);
    container.innerHTML = rendered.html;
    syncTooltipDismiss();
    const form = container.querySelector("form");
    if (!(form instanceof HTMLFormElement)) throw new TypeError("Missing form");
    initializeForm(form, config, options, rendered.widgetFields);
    return form;
  }
  function initializeForm(form, config, options, widgetFields) {
    form.noValidate = true;
    rememberForm(form, config, options);
    errorState(form).widgetFields = widgetFields;
    ensureErrorUi(form);
    eventCleanups.set(form, bindFormEvents(form));
    nameFields(form);
    for (const repeatable of form.querySelectorAll("[data-repeatable-field]")) {
      if (repeatable instanceof HTMLElement) {
        updateRepeatableField(repeatable);
        normalizeExclusiveServices(repeatable);
      }
    }
    for (const repeater of form.querySelectorAll("[data-repeater]")) {
      if (repeater instanceof HTMLElement) updateRepeater(repeater);
    }
    mountSelectApis(form);
    mountWidgets(form);
    mountPeriods(form);
    mountTriggerFields(form);
    syncTooltipText(form);
    applyVisibility(form);
    applyCheckedCopies(form);
    syncClearActions(form);
  }
  function createField(field, options = {}) {
    const config = { fields: [field] };
    const rendered = renderFormMarkup(config, options);
    const template = document.createElement("template");
    template.innerHTML = rendered.html;
    const form = template.content.querySelector("form");
    if (!(form instanceof HTMLFormElement)) throw new TypeError("Missing form");
    const control = [...form.querySelectorAll("input, select, textarea")].find(
      (candidate) => !candidate.hasAttribute("data-widget-ui") && !candidate.hasAttribute("data-select-api-search") && !candidate.hasAttribute("data-field-service") && !candidate.hasAttribute("data-period-value")
    );
    const primaryControl2 = control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement ? control : null;
    let mounted = false;
    let destroyed = false;
    return {
      element: form,
      control: primaryControl2,
      mount(container) {
        if (destroyed) throw new Error("Cannot mount a destroyed field");
        container.append(form);
        if (mounted) return;
        initializeForm(form, config, options, rendered.widgetFields);
        mounted = true;
      },
      destroy() {
        if (destroyed) return;
        if (mounted) destroyForm(form);
        else form.remove();
        destroyed = true;
      }
    };
  }
  function destroyForm(form) {
    closeTooltips(form);
    eventCleanups.get(form)?.();
    eventCleanups.delete(form);
    releaseSelectApi(form);
    releaseWidgets(form);
    releasePeriods(form);
    formStates.delete(form);
    form.remove();
    syncTooltipDismiss();
  }
  function readForm(form) {
    return readContainer(form);
  }
  function writeForm2(form, values) {
    writeForm(form, values);
  }
  return __toCommonJS(index_exports);
})();
