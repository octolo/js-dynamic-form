"use strict";
var JSDynamicFormBuilder = (() => {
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
    createFormBuilder: () => createFormBuilder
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

  // src/model.ts
  var OPTIONAL_FIELD_PROPERTIES = [
    "value",
    "pattern",
    "min",
    "max",
    "step",
    "minLength",
    "maxLength",
    "rows",
    "accept",
    "src",
    "alt",
    "checkboxLabel",
    "url",
    "listPath",
    "valuePath",
    "displayPath",
    "hintPath",
    "searchParam",
    "resultsPath",
    "debounce",
    "limit",
    "searchLabel",
    "detailsLabel",
    "attributionLabel",
    "attributionUrl",
    "dropLabel",
    "browseLabel",
    "previewLines",
    "moreLabel",
    "lessLabel",
    "emptyLabel",
    "availableLabel",
    "selectedLabel",
    "availableSearchLabel",
    "selectedSearchLabel",
    "addAllLabel",
    "removeAllLabel"
  ];
  function fieldText(data, name) {
    const value = data.get(name);
    if (typeof value !== "string") throw new TypeError(`Missing ${name}`);
    return value.trim();
  }
  function readOwn(object, key) {
    if (!object || typeof key !== "string") return void 0;
    return Object.getOwnPropertyDescriptor(object, key)?.value;
  }
  function writeOwn(object, key, value) {
    Object.defineProperty(object, key, {
      value,
      writable: true,
      enumerable: true,
      configurable: true
    });
  }
  function cloneConfig(config) {
    const copy = JSON.parse(JSON.stringify(config));
    return copy;
  }
  function presentation(node) {
    return {
      ...node.class ? { class: node.class } : {},
      ...node.style ? { style: node.style } : {}
    };
  }
  function tooltipProps(node) {
    const delay = node.tooltipDelay;
    const parsed = delay === void 0 ? void 0 : Number(delay);
    return {
      ...node.tooltip ? { tooltip: node.tooltip } : {},
      ...node.tooltipColor ? { tooltipColor: node.tooltipColor } : {},
      ...parsed !== void 0 && Number.isFinite(parsed) && parsed >= 0 ? { tooltipDelay: parsed } : {},
      ...node.hideTooltip ? { hideTooltip: true } : {}
    };
  }
  function repeaterOptions(node) {
    return {
      ...node.hideLabel ? { hideLabel: true } : {},
      ...node.minItems !== void 0 ? { minItems: node.minItems } : {},
      ...node.maxItems !== void 0 ? { maxItems: node.maxItems } : {},
      ...node.addLabel ? { addLabel: node.addLabel } : {},
      ...node.removeLabel ? { removeLabel: node.removeLabel } : {}
    };
  }
  function optionalValue(data, name) {
    const value = String(data.get(name) || "").trim();
    return value || void 0;
  }
  function assignPresentation(node, data) {
    for (const property of ["class", "style"]) {
      const value = optionalValue(data, property);
      if (value === void 0) Reflect.deleteProperty(node, property);
      else writeOwn(node, property, value);
    }
  }
  function assignTooltip(node, data) {
    for (const property of ["tooltip", "tooltipColor"]) {
      const value = optionalValue(data, property);
      if (value === void 0) Reflect.deleteProperty(node, property);
      else writeOwn(node, property, value);
    }
    const delay = optionalValue(data, "tooltipDelay");
    if (delay === void 0) Reflect.deleteProperty(node, "tooltipDelay");
    else writeOwn(node, "tooltipDelay", Number(delay));
  }
  function childFields(node) {
    if (node.type === "repeater") return node.form?.fields;
    return node.fields;
  }
  function addIds(fields2, nextNodeId) {
    if (!fields2) return;
    for (const node of fields2) {
      node._id = nextNodeId();
      const children = childFields(node);
      if (children) addIds(children, nextNodeId);
    }
  }
  function findNode(id, fields2) {
    if (!id || !fields2) return null;
    for (const node of fields2) {
      if (node._id === id) return node;
      const children = childFields(node);
      if (!children) continue;
      const found = findNode(id, children);
      if (found) return found;
    }
    return null;
  }
  function getList(config, owner) {
    if (owner === "root") return config.fields;
    const node = findNode(owner, config.fields);
    const list = node?.type === "repeater" ? node.form?.fields : node?.fields;
    if (!list) throw new TypeError("Missing list");
    return list;
  }
  function removeNode(id, fields2) {
    if (!id || !fields2) return null;
    const index = fields2.findIndex((node) => node._id === id);
    if (index >= 0) return fields2.splice(index, 1)[0] ?? null;
    for (const node of fields2) {
      const children = childFields(node);
      if (!children) continue;
      const found = removeNode(id, children);
      if (found) return found;
    }
    return null;
  }
  function conditionProps(node) {
    return node.visibleWhen ? { visibleWhen: node.visibleWhen } : {};
  }
  function publishedConfig(config) {
    return {
      name: config.name,
      ...config.messages ? { messages: config.messages } : {},
      ...config.labels ? { labels: config.labels } : {},
      fields: cleanNodes(config.fields)
    };
  }
  function cleanRepeater(node) {
    if (!node.form) throw new TypeError("Missing repeater form");
    return {
      type: "repeater",
      name: node.name,
      label: node.label,
      ...tooltipProps(node),
      ...presentation(node),
      ...repeaterOptions(node),
      ...conditionProps(node),
      form: {
        ...node.form.name ? { name: node.form.name } : {},
        ...node.form.messages ? { messages: node.form.messages } : {},
        ...node.form.labels ? { labels: node.form.labels } : {},
        fields: cleanNodes(node.form.fields)
      }
    };
  }
  function cleanRow(node) {
    return {
      type: "row",
      ...node.label ? { label: node.label } : {},
      ...tooltipProps(node),
      ...presentation(node),
      ...conditionProps(node),
      fields: cleanNodes(node.fields)
    };
  }
  function cleanBlock(node) {
    return {
      type: "block",
      ...presentation(node),
      ...conditionProps(node),
      fields: cleanNodes(node.fields)
    };
  }
  function cleanFieldset(node) {
    return {
      type: "fieldset",
      ...node.legend ? { legend: node.legend } : {},
      ...tooltipProps(node),
      ...presentation(node),
      ...conditionProps(node),
      fields: cleanNodes(node.fields)
    };
  }
  function cleanSeparator(node) {
    return {
      type: "separator",
      ...node.label ? { label: node.label } : {},
      ...node.align === "left" || node.align === "right" ? { align: node.align } : {},
      ...tooltipProps(node),
      ...presentation(node),
      ...conditionProps(node)
    };
  }
  var COMMON_FIELD_KEYS = /* @__PURE__ */ new Set([
    "type",
    "inputType",
    "name",
    "widget",
    "label",
    "help",
    "placeholder",
    "required",
    "disabled",
    "readonly",
    "clearable",
    "hideLabel",
    "hideHelp",
    "hideTooltip",
    "messages",
    "repeatable",
    "valueKey",
    "services",
    "period",
    "minItems",
    "maxItems",
    "addLabel",
    "removeLabel",
    "value",
    "class",
    "style",
    "tooltip",
    "tooltipColor",
    "tooltipDelay"
  ]);
  var TYPE_FIELD_KEYS = {
    text: ["pattern", "minLength", "maxLength", "appearance", "format", "currency", "country", "freeValue", "options", "length", "mode"],
    email: ["pattern", "minLength", "maxLength"],
    search: ["pattern", "minLength", "maxLength", "appearance", "freeValue", "options"],
    tel: ["pattern", "minLength", "maxLength", "format", "currency", "country"],
    url: ["pattern", "minLength", "maxLength"],
    password: ["pattern", "minLength", "maxLength", "revealable"],
    number: ["min", "max", "step", "format", "currency"],
    range: ["min", "max", "step"],
    date: ["min", "max", "step"],
    "date-range": ["min", "max"],
    "time-range": ["min", "max"],
    "datetime-range": ["min", "max"],
    "datetime-local": ["min", "max", "step"],
    month: ["min", "max", "step"],
    week: ["min", "max", "step"],
    time: ["min", "max", "step"],
    color: [],
    file: ["accept", "multiple", "appearance", "dropLabel", "browseLabel", "showFileList"],
    hidden: [],
    radio: ["options", "appearance", "checked"],
    textarea: ["rows", "minLength", "maxLength"],
    checkbox: ["checkboxLabel", "hideCheckboxLabel", "stateLabels", "stateColors", "stateIcons", "appearance", "tristate", "checked"],
    select: ["options", "size", "multiple", "appearance", "availableLabel", "selectedLabel", "availableSearchLabel", "selectedSearchLabel", "addAllLabel", "searchable"],
    selectapi: ["appearance", "tagColor", "freeValue", "limit", "options", "url", "listPath", "valuePath", "displayPath", "hintPath", "optionDisplay", "selectedDisplay", "search", "searchParam"],
    address: ["url", "searchParam", "resultsPath", "displayPaths", "mappings", "params", "parts", "minLength", "debounce", "limit", "details", "searchLabel", "detailsLabel", "attributionLabel", "attributionUrl"],
    trigger: ["previewLines", "moreLabel", "lessLabel", "emptyLabel"],
    button: [],
    submit: [],
    reset: [],
    image: ["src", "alt"]
  };
  var KNOWN_FIELD_KEYS = /* @__PURE__ */ new Set([...COMMON_FIELD_KEYS, ...Object.values(TYPE_FIELD_KEYS).flat()]);
  function cleanField(node) {
    const field = { ...node };
    Reflect.deleteProperty(field, "_id");
    const specific = Object.hasOwn(TYPE_FIELD_KEYS, node.inputType ?? "") ? TYPE_FIELD_KEYS[node.inputType] : [];
    const allowed = /* @__PURE__ */ new Set([...COMMON_FIELD_KEYS, ...specific]);
    for (const key of Object.keys(field)) {
      if (!KNOWN_FIELD_KEYS.has(key) || allowed.has(key)) continue;
      Reflect.deleteProperty(field, key);
    }
    if (node.inputType === "date-range" || node.inputType === "time-range" || node.inputType === "datetime-range") {
      Reflect.deleteProperty(field, "period");
    }
    return field;
  }
  function cleanNode(node) {
    const clean = readOwn(nodeCleaners, node.type);
    if (typeof clean === "function") return clean(node);
    return cleanField(node);
  }
  function cleanNodes(fields2) {
    return (fields2 ?? []).map((node) => cleanNode(node));
  }
  var nodeCleaners = {
    repeater: cleanRepeater,
    row: cleanRow,
    block: cleanBlock,
    fieldset: cleanFieldset,
    separator: cleanSeparator
  };
  function assignOptional(node, data, properties) {
    for (const property of properties) {
      const value = optionalValue(data, property);
      if (value === void 0) Reflect.deleteProperty(node, property);
      else writeOwn(node, property, value);
    }
  }
  function saveRepeatable(node, data) {
    if (!node.repeatable) {
      delete node.minItems;
      delete node.maxItems;
      delete node.valueKey;
      delete node.services;
      if (node.appearance !== "dual-list" && node.appearance !== "dropzone" && node.appearance !== "tags") {
        delete node.addLabel;
        delete node.removeLabel;
      }
      if (node.appearance === "tags") delete node.addLabel;
      return;
    }
    node.minItems = Number.parseInt(String(data.get("minItems") || ""), 10) || 0;
    const maxItems = optionalValue(data, "maxItems");
    if (maxItems === void 0) delete node.maxItems;
    else node.maxItems = Number.parseInt(maxItems, 10);
    node.addLabel = optionalValue(data, "addLabel") || "Ajouter";
    node.removeLabel = optionalValue(data, "removeLabel") || "Supprimer";
    node.valueKey = optionalValue(data, "valueKey") || "value";
    const services = optionalJson(data, "services");
    if (services === void 0) delete node.services;
    else if (Array.isArray(services)) node.services = services;
    else throw new TypeError("Services must be an array");
  }
  function optionFromLine(line, inputType) {
    const [rawValue = "", label, selected] = line.split("|");
    const value = rawValue.trim();
    const option = { value, label: (label || value).trim() };
    if (selected?.trim().toLowerCase() !== "selected") return option;
    if (inputType === "select" || inputType === "selectapi" || inputType === "text" || inputType === "search") option.selected = true;
    else option.checked = true;
    return option;
  }
  function parseOptions(node, data) {
    delete node.options;
    const tags = node.inputType === "selectapi" && node.appearance === "tags";
    const autocomplete = (node.inputType === "text" || node.inputType === "search") && node.appearance === "autocomplete";
    if (node.inputType !== "select" && node.inputType !== "radio" && !tags && !autocomplete) return;
    const lines = String(data.get("options") || "").split("\n");
    const options = lines.map((line) => line.trim()).filter(Boolean).map((line) => optionFromLine(line, node.inputType ?? ""));
    if (tags && !options.length) return;
    node.options = options;
    if (autocomplete && (node.value == null || node.value === "")) {
      const selected = options.find((option) => option.selected);
      if (selected) node.value = String(selected.value);
    }
  }
  function savePasswordFlag(node, data) {
    if (node.inputType === "password") node.revealable = data.has("revealable");
    else delete node.revealable;
  }
  function saveSearchFlag(node, data) {
    if (node.inputType === "selectapi" && data.has("search")) node.search = true;
    else delete node.search;
  }
  function saveTagValues(node, data) {
    if (node.inputType !== "selectapi" || node.appearance !== "tags" || !data.has("tagValues")) return;
    const lines = String(data.get("tagValues") || "").split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length) node.value = lines;
    else delete node.value;
  }
  var TEXT_FORMATS = /* @__PURE__ */ new Set(["phone", "currency", "percent", "iban"]);
  function saveAdvancedText(node, data) {
    const textual = node.inputType === "text" || node.inputType === "search" || node.inputType === "tel";
    const unitField = node.inputType === "number";
    const formatted = (node.inputType === "text" || node.inputType === "tel") && node.appearance !== "autocomplete" && node.appearance !== "otp" || unitField;
    const format = data.get("format");
    const unitFormat = format === "currency" || format === "percent";
    if (formatted && typeof format === "string" && TEXT_FORMATS.has(format) && (!unitField || unitFormat)) node.format = format;
    else delete node.format;
    const currency = optionalValue(data, "currency");
    if (node.format === "currency" && currency) node.currency = currency;
    else delete node.currency;
    const country = optionalValue(data, "country");
    if (node.format === "phone" && country && /^[a-zA-Z]{2}$/.test(country)) {
      const iso = country.toUpperCase();
      node.country = iso === "UK" ? "GB" : iso;
    } else delete node.country;
    if (textual && node.appearance === "autocomplete" && data.has("freeValue")) node.freeValue = true;
    else if (node.inputType !== "selectapi") delete node.freeValue;
    if (node.inputType === "text" && node.appearance === "otp") {
      const length = optionalValue(data, "otpLength");
      if (length) node.length = Number(length);
      else delete node.length;
      node.mode = data.get("mode") === "text" ? "text" : "numeric";
    } else {
      delete node.length;
      delete node.mode;
    }
  }
  function savePeriod(node, data) {
    if (node.inputType === "date-range" || node.inputType === "time-range" || node.inputType === "datetime-range" || !data.has("period")) {
      delete node.period;
      return;
    }
    const start = optionalValue(data, "periodStart");
    const end = optionalValue(data, "periodEnd");
    const min = optionalValue(data, "periodMin");
    const max = optionalValue(data, "periodMax");
    const required = data.has("periodRequired");
    if (!start && !end && !min && !max && !required) {
      node.period = true;
      return;
    }
    const period = {};
    if (start) period.start = start;
    if (end) period.end = end;
    if (min) period.min = min;
    if (max) period.max = max;
    if (required) period.required = true;
    node.period = period;
  }
  function saveDateRange(node, data) {
    if (node.inputType !== "date-range" && node.inputType !== "time-range" && node.inputType !== "datetime-range") return;
    const start = optionalValue(data, "rangeStart") || null;
    const end = optionalValue(data, "rangeEnd") || null;
    if (start || end) node.value = { start, end };
    else delete node.value;
  }
  function saveTagLimit(node, data) {
    if (node.inputType !== "selectapi" || node.appearance !== "tags") {
      if (node.inputType === "selectapi") delete node.freeValue;
      return;
    }
    if (data.has("freeValue")) node.freeValue = true;
    else delete node.freeValue;
    const limit = optionalValue(data, "tagLimit");
    if (limit) node.limit = Number(limit);
    else delete node.limit;
  }
  function saveTagColor(node, data) {
    if (node.inputType !== "selectapi" || node.appearance !== "tags") {
      delete node.tagColor;
      return;
    }
    const color = optionalValue(data, "tagColor");
    if (color) node.tagColor = color;
    else delete node.tagColor;
  }
  function saveNamedLabel(node, data, formName, property) {
    if (!data.has(formName)) return;
    const value = optionalValue(data, formName);
    if (value) writeOwn(node, property, value);
    else Reflect.deleteProperty(node, property);
  }
  function saveButtonLabels(node, data) {
    if (node.inputType !== "checkbox" || node.appearance !== "button") {
      delete node.stateLabels;
      return;
    }
    const labels = {};
    const active = optionalValue(data, "trueLabel");
    const inactive = optionalValue(data, "falseLabel");
    const neutral = optionalValue(data, "nullLabel");
    if (active) labels.true = active;
    if (inactive) labels.false = inactive;
    if (node.tristate && neutral) labels.null = neutral;
    if (labels.true || labels.false || labels.null) node.stateLabels = labels;
    else delete node.stateLabels;
  }
  function saveSwitchColors(node, data) {
    if (node.inputType !== "checkbox" || node.appearance !== "switch" && node.appearance !== "button") {
      delete node.stateColors;
      return;
    }
    const colors = {};
    const inactive = optionalValue(data, "falseColor");
    const neutral = optionalValue(data, "nullColor");
    const active = optionalValue(data, "trueColor");
    if (inactive) colors.false = inactive;
    if (node.tristate && neutral) colors.null = neutral;
    if (active) colors.true = active;
    if (colors.true || colors.false || colors.null) node.stateColors = colors;
    else delete node.stateColors;
  }
  function saveIconConfig(node, data) {
    if (node.inputType !== "checkbox" || node.appearance !== "icon") {
      delete node.hideCheckboxLabel;
      delete node.stateIcons;
      return;
    }
    node.hideCheckboxLabel = data.has("hideCheckboxLabel");
    const icons = {};
    for (const state of ["true", "false", "null"]) {
      if (state === "null" && !node.tristate) continue;
      const prefix = `${state}Icon`;
      const iconClass = optionalValue(data, `${prefix}Class`);
      const text = optionalValue(data, `${prefix}Text`);
      if (iconClass || text) icons[state] = {
        ...iconClass ? { class: iconClass } : {},
        ...text ? { text } : {}
      };
    }
    if (icons.true || icons.false || icons.null) node.stateIcons = icons;
    else delete node.stateIcons;
  }
  function saveChoiceState(node, data) {
    const appearance = data.get("appearance");
    if (typeof appearance === "string" && appearance !== "" && appearance !== "native" && appearance !== "checkbox") node.appearance = appearance;
    else delete node.appearance;
    if (node.inputType === "checkbox" && data.has("tristate")) node.tristate = true;
    else delete node.tristate;
    if (node.inputType === "checkbox" && node.tristate) {
      const state = data.get("checkedState");
      node.checked = state === "true" ? true : state === "false" ? false : null;
    } else if (node.inputType === "checkbox") node.checked = data.has("checked");
    else node.checked = data.has("checked");
    if (node.inputType === "file" && node.appearance === "dropzone") node.showFileList = data.has("showFileList");
    else delete node.showFileList;
    if (node.inputType === "select" && node.appearance === "dual-list" && data.has("searchable")) node.searchable = true;
    else delete node.searchable;
  }
  function saveActionLabels(node, data) {
    saveNamedLabel(node, data, "dualAddAllLabel", "addAllLabel");
    saveNamedLabel(node, data, "dualRemoveAllLabel", "removeAllLabel");
    saveNamedLabel(node, data, "fileRemoveLabel", "removeLabel");
  }
  function optionalJson(data, name) {
    const value = optionalValue(data, name);
    return value === void 0 ? void 0 : JSON.parse(value);
  }
  function saveAddressConfig(node, data) {
    const properties = ["displayPaths", "mappings", "params", "parts", "details"];
    if (node.inputType !== "address") {
      for (const property of properties) Reflect.deleteProperty(node, property);
      return;
    }
    const paths = optionalValue(data, "displayPaths");
    if (paths) node.displayPaths = paths.split(",").map((path) => path.trim()).filter(Boolean);
    else delete node.displayPaths;
    for (const property of ["mappings", "params", "parts"]) {
      const value = optionalJson(data, property);
      if (value === void 0) Reflect.deleteProperty(node, property);
      else writeOwn(node, property, value);
    }
    const initial = optionalJson(data, "value");
    if (initial === void 0) delete node.value;
    else node.value = initial;
    const details = data.get("details");
    node.details = details === "expanded" || details === "collapsed" ? details : "after-select";
    for (const property of ["minLength", "debounce", "limit"]) {
      const value = optionalValue(data, property);
      if (value !== void 0) writeOwn(node, property, Number(value));
    }
  }
  function saveField(node, data) {
    const inputType = data.get("inputType");
    if (typeof inputType === "string") node.inputType = inputType;
    node.label = fieldText(data, "label");
    node.name = fieldText(data, "name");
    node.help = optionalValue(data, "help") || "";
    assignTooltip(node, data);
    node.required = data.has("required");
    node.disabled = data.has("disabled");
    if (data.has("clearableConfigured")) {
      if (data.has("clearable")) node.clearable = true;
      else delete node.clearable;
    }
    node.repeatable = data.has("repeatable");
    node.placeholder = optionalValue(data, "placeholder") || "";
    assignPresentation(node, data);
    assignOptional(node, data, OPTIONAL_FIELD_PROPERTIES);
    node.readonly = data.has("readonly");
    node.multiple = data.has("multiple");
    saveChoiceState(node, data);
    saveButtonLabels(node, data);
    saveSwitchColors(node, data);
    saveIconConfig(node, data);
    savePasswordFlag(node, data);
    saveSearchFlag(node, data);
    saveTagValues(node, data);
    saveTagColor(node, data);
    saveTagLimit(node, data);
    if (node.inputType === "selectapi" && data.get("optionDisplay") === "stacked") node.optionDisplay = "stacked";
    else delete node.optionDisplay;
    const selectedDisplay = data.get("selectedDisplay");
    if (node.inputType === "selectapi" && (selectedDisplay === "stacked" || selectedDisplay === "below")) node.selectedDisplay = selectedDisplay;
    else delete node.selectedDisplay;
    saveAdvancedText(node, data);
    saveDateRange(node, data);
    savePeriod(node, data);
    saveRepeatable(node, data);
    saveActionLabels(node, data);
    parseOptions(node, data);
    saveAddressConfig(node, data);
  }
  function saveRow(node, data) {
    node.label = fieldText(data, "label");
    assignTooltip(node, data);
    assignPresentation(node, data);
  }
  function saveSeparator(node, data) {
    const label = fieldText(data, "label");
    if (label) node.label = label;
    else delete node.label;
    const align = data.get("align");
    if (align === "left" || align === "right") node.align = align;
    else delete node.align;
    assignTooltip(node, data);
    assignPresentation(node, data);
  }
  function saveBlock(node, data) {
    assignPresentation(node, data);
  }
  function saveFieldset(node, data) {
    node.legend = fieldText(data, "legend");
    assignTooltip(node, data);
    assignPresentation(node, data);
  }
  function saveRepeater(node, data) {
    node.label = fieldText(data, "label");
    node.name = fieldText(data, "name");
    if (!node.form) throw new TypeError("Missing repeater form");
    node.form.name = fieldText(data, "itemName");
    node.hideLabel = data.has("hideLabel");
    node.minItems = Number.parseInt(String(data.get("minItems") || ""), 10) || 0;
    const maxItems = optionalValue(data, "maxItems");
    if (maxItems === void 0) delete node.maxItems;
    else node.maxItems = Number.parseInt(maxItems, 10);
    node.addLabel = optionalValue(data, "addLabel") || "Ajouter";
    node.removeLabel = optionalValue(data, "removeLabel") || "Supprimer";
    assignTooltip(node, data);
    assignPresentation(node, data);
  }
  var nodeSavers = {
    field: saveField,
    row: saveRow,
    separator: saveSeparator,
    block: saveBlock,
    fieldset: saveFieldset,
    repeater: saveRepeater
  };

  // src/builder-view.ts
  var FIELD_TYPES = {
    text: "Texte",
    email: "E-mail",
    password: "Mot de passe",
    search: "Recherche",
    tel: "T\xE9l\xE9phone",
    url: "URL",
    number: "Nombre",
    range: "Curseur",
    date: "Date",
    "date-range": "Intervalle de dates",
    "time-range": "Intervalle d\u2019heures",
    "datetime-range": "Intervalle de date et heure",
    "datetime-local": "Date et heure",
    month: "Mois",
    week: "Semaine",
    time: "Heure",
    color: "Couleur",
    file: "Fichier",
    hidden: "Cach\xE9",
    radio: "Boutons radio",
    textarea: "Zone de texte",
    checkbox: "Case \xE0 cocher",
    select: "Liste",
    selectapi: "Liste API",
    address: "Adresse",
    trigger: "Trigger",
    button: "Bouton",
    submit: "Bouton d\u2019envoi",
    reset: "Bouton de r\xE9initialisation",
    image: "Bouton image"
  };
  function queryElement(root, selector) {
    const found = root.querySelector(selector);
    if (!(found instanceof HTMLElement)) throw new TypeError(`Missing ${selector}`);
    return found;
  }
  function clicked(event, selector) {
    if (!(event.target instanceof Element)) return null;
    const found = event.target.closest(selector);
    return found instanceof HTMLElement ? found : null;
  }
  function formControl(event) {
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement) return target;
    return null;
  }
  function safeHref(value) {
    const text = String(value ?? "").trim();
    if (!text || /^[\s\u0000]*(javascript|vbscript|data):/i.test(text)) return "";
    return text;
  }
  function textInput(name, label, value = "", attributes = "") {
    return `<label>${label}<input name="${name}" value="${escapeHtml(value)}" ${attributes}></label>`;
  }
  function checked(enabled) {
    return enabled ? "checked" : "";
  }
  function checkboxInput(name, label, enabled, attributes = "") {
    return `<label><input type="checkbox" name="${name}" ${attributes} ${checked(enabled)}> ${label}</label>`;
  }
  function styleText(style) {
    if (!style) return "";
    if (typeof style === "string") return style;
    return Object.entries(style).map(([property, value]) => `${property}: ${value}`).join("; ");
  }
  function tooltipInputs(node) {
    return [
      textInput("tooltip", "Infobulle", node.tooltip),
      textInput("tooltipColor", "Couleur", node.tooltipColor, 'placeholder="Couleur globale"'),
      textInput("tooltipDelay", "D\xE9lai d\u2019ouverture (ms)", node.tooltipDelay ?? "", 'type="number" min="0" step="1" placeholder="100"')
    ].join("");
  }
  function presentationInputs(node) {
    const classInput = textInput("class", "Classe CSS", node.class);
    const styleInput = textInput("style", "Style CSS", styleText(node.style));
    return classInput + styleInput;
  }
  function actionIcon(name, id, title, symbol) {
    return `<button type="button" class="jdfb-icon" data-${name}="${id}" title="${title}" aria-label="${title}">${symbol}</button>`;
  }
  function nodeActions(id) {
    return `<span class="jdfb-actions">${actionIcon("edit", id, "Modifier", "\u2699")}${actionIcon("delete", id, "Supprimer", "\xD7")}</span>`;
  }
  function nestedActions(id, removable = true) {
    const remove = removable ? actionIcon("delete", id, "Supprimer", "\xD7") : "";
    return `<span class="jdfb-actions">${actionIcon("add-field", id, "Ajouter un input", "\u25A3")}${actionIcon("add-block", id, "Ajouter un bloc", "\u29C9")}${actionIcon("add-fieldset", id, "Ajouter un fieldset", "\u25A4")}${actionIcon("add-form", id, "Ajouter un formulaire", "\u2261")}${actionIcon("add-row", id, "Ajouter une ligne", "\u25AD")}${actionIcon("add-separator", id, "Ajouter un s\xE9parateur", "\u2014")}${actionIcon("edit", id, "Modifier", "\u2699")}${remove}</span>`;
  }
  function fieldTypeLabel(type) {
    return String(readOwn(FIELD_TYPES, type ?? "") || type || "");
  }
  function renderFieldNode(node) {
    const typeLabel = escapeHtml(fieldTypeLabel(node.inputType));
    const label = escapeHtml(node.label);
    return `<div class="jdfb-item" data-node-id="${node._id}"><b class="jdfb-handle" draggable="true">\u2630</b><span class="jdfb-name" title="${label} (${typeLabel})">${label} <small>(${typeLabel})</small></span>${nodeActions(node._id)}</div>`;
  }
  function renderSeparatorNode(node) {
    const label = escapeHtml(node.label || "S\xE9parateur");
    return `<div class="jdfb-item" data-node-id="${node._id}"><b class="jdfb-handle" draggable="true">\u2630</b><span class="jdfb-name">${label} <small>(s\xE9parateur)</small></span>${nodeActions(node._id)}</div>`;
  }
  function componentHeading(title, type) {
    const text = String(title || "").trim();
    const shown = escapeHtml(text || "Sans titre");
    return `<strong class="jdfb-name" title="${shown}"><span class="jdfb-title">${shown}</span><small>${escapeHtml(type)}</small></strong>`;
  }
  function renderRowNode(node) {
    const list = renderList(node.fields, node._id, "row");
    return `<div class="jdfb-row" data-node-id="${node._id}"><div class="jdfb-nested-header"><b class="jdfb-handle" draggable="true">\u2630</b>${componentHeading(node.label, "row")}${nestedActions(node._id)}</div>${list}</div>`;
  }
  function renderBlockNode(node) {
    const list = renderList(node.fields, node._id, "block");
    return `<div class="jdfb-block" data-node-id="${node._id}"><div class="jdfb-nested-header"><b class="jdfb-handle" draggable="true">\u2630</b>${componentHeading("", "bloc")}${nestedActions(node._id)}</div>${list}</div>`;
  }
  function renderFieldsetNode(node) {
    const list = renderList(node.fields, node._id);
    return `<div class="jdfb-nested" data-node-id="${node._id}"><div class="jdfb-nested-header"><b class="jdfb-handle" draggable="true">\u2630</b>${componentHeading(node.legend, "fieldset")}${nestedActions(node._id)}</div>${list}</div>`;
  }
  function renderRepeaterNode(node) {
    const list = renderList(node.form?.fields, node._id, "form");
    return `<div class="jdfb-nested" data-node-id="${node._id}"><div class="jdfb-nested-header"><b class="jdfb-handle" draggable="true">\u2630</b>${componentHeading(node.label, "form")}${nestedActions(node._id)}</div>${list}</div>`;
  }
  function renderStructureNode(node) {
    const render = readOwn(structureViews, node.type);
    if (typeof render === "function") return render(node);
    return renderRepeaterNode(node);
  }
  var structureViews = {
    field: renderFieldNode,
    separator: renderSeparatorNode,
    row: renderRowNode,
    block: renderBlockNode,
    fieldset: renderFieldsetNode
  };
  function listClass(mode) {
    if (mode === "row") return " jdfb-row-list";
    if (mode === "block") return " jdfb-block-list";
    return "";
  }
  function renderList(fields2, owner, mode = "form") {
    const items = (fields2 ?? []).length ? (fields2 ?? []).map(renderStructureNode).join("") : "<em>Ajoute un \xE9l\xE9ment\u2026</em>";
    return `<div class="jdfb-list${listClass(mode)}" data-list="${owner}">${items}</div>`;
  }
  function renderRoot(config) {
    const list = renderList(config.fields, "root");
    return `<div class="jdfb-nested jdfb-root"><div class="jdfb-nested-header">${componentHeading(config.name, "form")}${nestedActions("root", false)}</div>${list}</div>`;
  }
  function structureHeading(options, name) {
    const href = safeHref(options.structureTitleHref);
    if (href) {
      const title = escapeHtml(options.structureTitle || name);
      return `<h2><a href="${escapeHtml(href)}" title="Retour aux pr\xE9r\xE9glages">\u2039 ${title}</a></h2>`;
    }
    return `<h2>${escapeHtml(options.structureTitle || "Structure")}</h2>`;
  }
  function builderShell(options, name) {
    const heading = structureHeading(options, name);
    const formName = escapeHtml(name);
    return `<div class="jdfb">
      <div class="jdfb-layout">
        <div class="jdfb-section-heading jdfb-structure-heading">${heading}</div>
        <div class="jdfb-section-heading jdfb-preview-heading">
          <h2>Aper\xE7u</h2>
          <span class="jdfb-preview-name" data-preview-name>${formName}</span>
        </div>
        <div class="jdfb-preview-bar jdfb-theme-bar" data-theme-select></div>
        <div class="jdfb-preview-bar jdfb-error-presets">
          <div data-error-presets></div>
          <div class="jdfb-error-actions">
            <button type="button" data-check-form>V\xE9rifier les saisies</button>
            <button type="button" data-reset-values disabled>Reset avec valeurs</button>
            <button type="button" data-reset-form disabled>Reset complet</button>
          </div>
          <p class="jdfb-error-note">Les cases simulent une r\xE9ponse du serveur. \xAB Reset avec valeurs \xBB remet les exemples apr\xE8s v\xE9rification. \xAB Reset complet \xBB efface les valeurs, pas la structure, d\xE8s qu\u2019il y a une donn\xE9e ou une erreur.</p>
        </div>
        <div class="jdfb-structure" data-builder></div>
        <div class="jdfb-preview-column">
          <div data-preview></div>
          <details>
            <summary>Donn\xE9es du formulaire</summary>
            <pre class="jdfb-json" data-form-json></pre>
          </details>
        </div>
      </div>
      <details>
        <summary>Configuration JSON</summary>
        <pre class="jdfb-json" data-json></pre>
      </details>
      <details>
        <summary>Palette CSS JSON</summary>
        <pre class="jdfb-json" data-palette-json>{}</pre>
      </details>
      <dialog class="jdfb-dialog" data-dialog>
        <form method="dialog" data-editor-form>
          <h2 data-editor-title></h2>
          <div data-editor-fields></div>
          <menu>
            <button value="cancel">Annuler</button>
            <button value="save">Enregistrer</button>
          </menu>
        </form>
      </dialog>
    </div>`;
  }

  // src/builder-controls.ts
  function updateClasses(config, render, change) {
    const visit = (fields2) => {
      for (const node of fields2 ?? []) {
        if (node.type === "field" || node.type === "row" || node.type === "block") {
          const names = change(String(node.class || "").split(/\s+/).filter(Boolean));
          if (names.length) node.class = names.join(" ");
          else delete node.class;
        }
        if (node.type === "row" || node.type === "block" || node.type === "fieldset") visit(node.fields);
        if (node.type === "repeater") visit(node.form?.fields);
      }
    };
    visit(config.fields);
    render();
  }
  function setBorderClass(config, render, enabled) {
    updateClasses(config, render, (names) => {
      const next = names.filter((name) => name !== "border");
      if (enabled) next.push("border");
      return next;
    });
  }
  function setSizeClass(config, render, size) {
    updateClasses(config, render, (names) => {
      const next = names.filter((name) => name !== "small" && name !== "large");
      if (size) next.push(size);
      return next;
    });
  }
  var DISPLAY_SKIPPED_INPUTS = /* @__PURE__ */ new Set(["button", "submit", "reset", "image", "hidden"]);
  function visitEditableNodes(fields2, visit) {
    for (const node of fields2 ?? []) {
      visit(node);
      visitEditableNodes(node.fields, visit);
      visitEditableNodes(node.form?.fields, visit);
    }
  }
  function setInputFlag(config, render, property, enabled) {
    visitEditableNodes(config.fields, (node) => {
      if (node.type !== "field" || node.inputType && DISPLAY_SKIPPED_INPUTS.has(node.inputType)) return;
      if (property === "clearable" && node.widget && node.widget !== "address") return;
      if (enabled) writeOwn(node, property, true);
      else Reflect.deleteProperty(node, property);
    });
    render();
  }
  function setLabelsVisible(config, render, visible) {
    visitEditableNodes(config.fields, (node) => {
      if (node.type !== "field" && node.type !== "repeater") return;
      if (node.inputType === "hidden") return;
      if (visible) Reflect.deleteProperty(node, "hideLabel");
      else writeOwn(node, "hideLabel", true);
    });
    render();
  }
  function setHelpVisible(config, render, visible) {
    visitEditableNodes(config.fields, (node) => {
      if (node.type !== "field") return;
      if (visible) Reflect.deleteProperty(node, "hideHelp");
      else writeOwn(node, "hideHelp", true);
    });
    render();
  }
  function setTooltipsVisible(config, render, visible) {
    visitEditableNodes(config.fields, (node) => {
      if (node.inputType === "hidden") return;
      if (visible) Reflect.deleteProperty(node, "hideTooltip");
      else writeOwn(node, "hideTooltip", true);
    });
    render();
  }
  var PERIOD_SKIPPED_INPUTS = /* @__PURE__ */ new Set([
    ...DISPLAY_SKIPPED_INPUTS,
    "date-range",
    "time-range",
    "datetime-range"
  ]);
  var injectedRepeatable = /* @__PURE__ */ new WeakMap();
  var releasedExclusive = /* @__PURE__ */ new WeakMap();
  var releasedPeriods = /* @__PURE__ */ new WeakMap();
  function releaseExclusiveServices(node) {
    for (const service of node.services ?? []) {
      if (!service.exclusive) continue;
      releasedExclusive.set(service, { required: service.required === true });
      Reflect.deleteProperty(service, "exclusive");
      Reflect.deleteProperty(service, "required");
    }
  }
  function restoreExclusiveServices(node) {
    for (const service of node.services ?? []) {
      const saved = releasedExclusive.get(service);
      if (!saved) continue;
      writeOwn(service, "exclusive", true);
      if (saved.required) writeOwn(service, "required", true);
    }
  }
  function setRepeatable(config, render, enabled) {
    visitEditableNodes(config.fields, (node) => {
      if (node.type !== "field" || node.inputType && DISPLAY_SKIPPED_INPUTS.has(node.inputType)) return;
      if (enabled) {
        if (node.repeatable !== true) {
          const marks2 = {};
          if (node.minItems == null) {
            writeOwn(node, "minItems", 1);
            marks2.minItems = true;
          }
          if (!node.addLabel) {
            writeOwn(node, "addLabel", "Ajouter");
            marks2.addLabel = true;
          }
          if (!node.removeLabel) {
            writeOwn(node, "removeLabel", "Supprimer");
            marks2.removeLabel = true;
          }
          injectedRepeatable.set(node, marks2);
        }
        writeOwn(node, "repeatable", true);
        restoreExclusiveServices(node);
        return;
      }
      Reflect.deleteProperty(node, "repeatable");
      const marks = injectedRepeatable.get(node);
      if (marks) {
        if (marks.minItems) Reflect.deleteProperty(node, "minItems");
        if (marks.addLabel) Reflect.deleteProperty(node, "addLabel");
        if (marks.removeLabel) Reflect.deleteProperty(node, "removeLabel");
        injectedRepeatable.delete(node);
      }
      releaseExclusiveServices(node);
    });
    render();
  }
  function unicodeServices() {
    return [
      {
        type: "checkbox",
        name: "preferred",
        title: "Pr\xE9f\xE9r\xE9",
        help: "Marque cette valeur comme pr\xE9f\xE9r\xE9e.",
        position: "left",
        stateIcons: { true: { text: "\u2605" }, false: { text: "\u2606" } }
      },
      {
        type: "checkbox",
        name: "marketing",
        title: "D\xE9marchage marketing autoris\xE9",
        help: "Autorise l\u2019envoi de messages commerciaux.",
        stateIcons: { true: { text: "\u{1F4E3}" }, false: { text: "\u{1F6AB}" } }
      },
      {
        type: "checkbox",
        name: "verified",
        title: "V\xE9rifi\xE9",
        help: "Indique que cette valeur a \xE9t\xE9 confirm\xE9e.",
        stateIcons: { true: { text: "\u2713" }, false: { text: "\u25CB" } }
      }
    ];
  }
  var unicodeSnapshots = /* @__PURE__ */ new WeakMap();
  function setUnicodeServices(config, render, enabled) {
    visitEditableNodes(config.fields, (node) => {
      if (node.type !== "field" || node.inputType && DISPLAY_SKIPPED_INPUTS.has(node.inputType)) return;
      if (enabled) {
        if (unicodeSnapshots.has(node)) return;
        const snapshot = { hadValueKey: node.valueKey != null };
        if (node.services) snapshot.services = node.services;
        if (node.valueKey != null) snapshot.valueKey = node.valueKey;
        unicodeSnapshots.set(node, snapshot);
        writeOwn(node, "services", unicodeServices());
        if (!node.valueKey) writeOwn(node, "valueKey", "value");
        return;
      }
      const saved = unicodeSnapshots.get(node);
      if (!saved) return;
      unicodeSnapshots.delete(node);
      if (saved.services) writeOwn(node, "services", saved.services);
      else Reflect.deleteProperty(node, "services");
      if (!saved.hadValueKey) Reflect.deleteProperty(node, "valueKey");
      else if (saved.valueKey != null) writeOwn(node, "valueKey", saved.valueKey);
    });
    render();
  }
  function setFieldPeriod(config, render, enabled) {
    visitEditableNodes(config.fields, (node) => {
      if (node.type !== "field" || node.inputType && PERIOD_SKIPPED_INPUTS.has(node.inputType)) return;
      if (enabled) {
        if (node.period != null && node.period !== false) return;
        const saved = releasedPeriods.get(node);
        writeOwn(node, "period", saved ?? true);
        return;
      }
      if (node.period == null || node.period === false) return;
      releasedPeriods.set(node, node.period);
      Reflect.deleteProperty(node, "period");
    });
    render();
  }

  // src/drag-drop.ts
  function clearDropHint(builder) {
    for (const element of builder.querySelectorAll(".jdfb-drop-before, .jdfb-drop-after, .jdfb-drop-target")) {
      element.classList.remove("jdfb-drop-before", "jdfb-drop-after", "jdfb-drop-horizontal", "jdfb-drop-target");
    }
  }
  function dropAllowed(listElement, draggedId, find) {
    if (!draggedId || !listElement || listElement.closest(`[data-node-id="${draggedId}"]`)) return false;
    return Boolean(find(draggedId));
  }
  function insertionPoint(listElement, draggedId, x, y) {
    if (!listElement) return null;
    const items = [...listElement.querySelectorAll(":scope > [data-node-id]")].filter(
      (item) => item instanceof HTMLElement && item.dataset.nodeId !== draggedId
    );
    let best = null;
    let bestDistance = Infinity;
    for (const item of items) {
      const rect = item.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const distance = (x - centerX) ** 2 + (y - centerY) ** 2;
      if (distance >= bestDistance) continue;
      bestDistance = distance;
      const horizontal = Math.abs(x - centerX) / rect.width > Math.abs(y - centerY) / rect.height;
      const before = horizontal ? x < centerX : y < centerY;
      best = { id: item.dataset.nodeId ?? "", before, horizontal };
    }
    return best;
  }
  function showDropHint(builder, listElement, point) {
    clearDropHint(builder);
    if (!listElement) return;
    listElement.classList.add("jdfb-drop-target");
    if (!point) return;
    const target = listElement.querySelector(`:scope > [data-node-id="${point.id}"]`);
    if (!target) return;
    target.classList.add(point.before ? "jdfb-drop-before" : "jdfb-drop-after");
    target.classList.toggle("jdfb-drop-horizontal", point.horizontal);
  }
  function onDragStart(event, drag) {
    const handle = clicked(event, ".jdfb-handle");
    const item = handle?.closest("[data-node-id]");
    if (!handle || !(item instanceof HTMLElement)) return;
    event.stopPropagation();
    drag.id = item.dataset.nodeId ?? null;
    if (!drag.id || !event.dataTransfer) return;
    event.dataTransfer.setData("text/plain", drag.id);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setDragImage(item, 16, 16);
    item.classList.add("jdfb-dragging");
  }
  function onDragOver(event, drag, builder, api2) {
    const listElement = clicked(event, "[data-list]");
    if (!dropAllowed(listElement, drag.id, api2.findNode)) {
      clearDropHint(builder);
      return;
    }
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    showDropHint(builder, listElement, insertionPoint(listElement, drag.id, event.clientX, event.clientY));
  }
  function onDrop(event, drag, builder, api2) {
    const listElement = clicked(event, "[data-list]");
    if (!dropAllowed(listElement, drag.id, api2.findNode)) return;
    event.preventDefault();
    const point = insertionPoint(listElement, drag.id, event.clientX, event.clientY);
    const node = api2.removeNode(drag.id);
    if (!node || !listElement) return;
    const list = api2.getList(listElement.dataset.list);
    let index = list.length;
    if (point) {
      const targetIndex = list.findIndex((item) => item._id === point.id);
      if (targetIndex >= 0) index = point.before ? targetIndex : targetIndex + 1;
    }
    list.splice(index, 0, node);
    drag.id = null;
    clearDropHint(builder);
    api2.render();
  }
  function onDragEnd(drag, builder) {
    drag.id = null;
    clearDropHint(builder);
    for (const element of builder.querySelectorAll(".jdfb-dragging")) {
      element.classList.remove("jdfb-dragging");
    }
  }
  function bindDrag(builder, api2) {
    const drag = { id: null };
    const start = (event) => onDragStart(event, drag);
    const over = (event) => onDragOver(event, drag, builder, api2);
    const drop = (event) => onDrop(event, drag, builder, api2);
    const end = () => onDragEnd(drag, builder);
    builder.addEventListener("dragstart", start);
    builder.addEventListener("dragover", over);
    builder.addEventListener("drop", drop);
    builder.addEventListener("dragend", end);
    return () => {
      builder.removeEventListener("dragstart", start);
      builder.removeEventListener("dragover", over);
      builder.removeEventListener("drop", drop);
      builder.removeEventListener("dragend", end);
    };
  }

  // src/editor.ts
  function typeSelect(node) {
    const options = Object.entries(FIELD_TYPES).map(([value, label]) => {
      const selected = node.inputType === value ? "selected" : "";
      return `<option value="${value}" ${selected}>${label}</option>`;
    }).join("");
    return `<label>Type<select name="inputType" data-input-type>${options}</select></label>`;
  }
  function commonFieldInputs(node) {
    const services = node.services?.length ? JSON.stringify(node.services, null, 2) : "";
    return [
      typeSelect(node),
      textInput("label", "Label", node.label, "required"),
      textInput("name", "Cl\xE9 des donn\xE9es", node.name, 'required pattern="[A-Za-z_][A-Za-z0-9_]*"'),
      textInput("help", "Texte d\u2019aide", node.help),
      tooltipInputs(node),
      checkboxInput("required", "Obligatoire", node.required),
      checkboxInput("disabled", "D\xE9sactiv\xE9", node.disabled),
      `<input type="hidden" name="clearableConfigured" value="1">`,
      checkboxInput("clearable", "Effa\xE7able", node.clearable === true),
      periodInputs(node),
      checkboxInput("repeatable", "Plusieurs valeurs", node.repeatable, "data-repeatable-toggle"),
      `<div data-repeatable-options>`,
      textInput("minItems", "Nombre minimum", node.minItems ?? 1, 'type="number" min="0"'),
      textInput("maxItems", "Nombre maximum", node.maxItems, 'type="number" min="1"'),
      textInput("addLabel", "Texte du bouton d\u2019ajout", node.addLabel || "Ajouter"),
      textInput("removeLabel", "Texte du bouton de suppression", node.removeLabel || "Supprimer"),
      textInput("valueKey", "Cl\xE9 de la valeur principale", node.valueKey || "value", 'pattern="[A-Za-z_][A-Za-z0-9_]*"'),
      `<label>Services iconiques (JSON)<textarea name="services" rows="10" placeholder='[{
  "type": "checkbox",
  "name": "preferred",
  "title": "Adresse pr\xE9f\xE9r\xE9e",
  "help": "Une seule adresse peut \xEAtre pr\xE9f\xE9r\xE9e.",
  "position": "left",
  "exclusive": true,
  "required": true
}]'>${escapeHtml(services)}</textarea></label>`,
      `</div>`,
      presentationInputs(node),
      `<div data-type-options></div>`
    ].join("");
  }
  function periodValue(node) {
    const period = node.period;
    if (!period || typeof period !== "object") return { start: "", end: "", min: "", max: "", required: false };
    return {
      start: period.start || "",
      end: period.end || "",
      min: period.min || "",
      max: period.max || "",
      required: period.required === true
    };
  }
  function periodInputs(node) {
    const period = periodValue(node);
    const enabled = node.period === true || typeof node.period === "object";
    return [
      checkboxInput("period", "P\xE9riode", enabled, "data-period-toggle"),
      `<div data-period-options>`,
      textInput("periodStart", "D\xE9but de p\xE9riode", period.start, 'type="date"'),
      textInput("periodEnd", "Fin de p\xE9riode", period.end, 'type="date"'),
      textInput("periodMin", "Minimum de la p\xE9riode", period.min, 'type="date"'),
      textInput("periodMax", "Maximum de la p\xE9riode", period.max, 'type="date"'),
      checkboxInput("periodRequired", "D\xE9but obligatoire", period.required),
      `</div>`
    ].join("");
  }
  function readonlyBox(node) {
    return checkboxInput("readonly", "Lecture seule", node.readonly);
  }
  function selectedOption(value, current, label) {
    return `<option value="${value}"${current === value ? " selected" : ""}>${label}</option>`;
  }
  function advancedTextForm(node, type) {
    const canAutocomplete = type === "text" || type === "search";
    const canFormat = type === "text" || type === "tel";
    if (!canAutocomplete && !canFormat) return "";
    const appearance = node.appearance === "autocomplete" || node.appearance === "otp" ? node.appearance : "";
    const appearanceSelect = canAutocomplete ? `<label>Apparence<select name="appearance" data-appearance><option value="">Standard</option>${selectedOption("autocomplete", appearance, "Autocompl\xE9tion")}${type === "text" ? selectedOption("otp", appearance, "Code") : ""}</select></label>` : "";
    const autocomplete = appearance === "autocomplete" ? [
      `<label>Options (valeur|label|selected)<textarea name="options" rows="5" placeholder="paris|Paris|selected&#10;lyon|Lyon">${escapeHtml(optionLines(node))}</textarea></label>`,
      checkboxInput("freeValue", "Autoriser une valeur libre", node.freeValue)
    ].join("") : "";
    const otp = appearance === "otp" ? [
      textInput("otpLength", "Nombre de cases", node.length || 6, 'type="number" min="4" max="8"'),
      `<label>Mode<select name="mode">${selectedOption("numeric", node.mode || "numeric", "Chiffres")}${selectedOption("text", node.mode, "Texte")}</select></label>`
    ].join("") : "";
    const format = canFormat && !appearance ? [
      `<label>Format<select name="format" data-format><option value="">Aucun</option>${selectedOption("phone", node.format, "T\xE9l\xE9phone")}${selectedOption("currency", node.format, "Montant")}${selectedOption("percent", node.format, "Pourcentage")}${selectedOption("iban", node.format, "IBAN")}</select></label>`,
      node.format === "phone" ? textInput("country", "Pays ISO", node.country || "", 'placeholder="FR" maxlength="2" autocapitalize="characters"') : "",
      node.format === "currency" ? textInput("currency", "Devise", node.currency || "EUR", 'placeholder="EUR"') : ""
    ].join("") : "";
    return [appearanceSelect, autocomplete, otp, format].join("");
  }
  function textFieldForm(node, type) {
    const reveal = type === "password" ? checkboxInput("revealable", "Bouton afficher/masquer", node.revealable !== false) : "";
    return [
      textInput("placeholder", "Placeholder", node.placeholder),
      textInput("value", "Valeur initiale", node.value),
      advancedTextForm(node, type),
      textInput("pattern", "Expression r\xE9guli\xE8re", node.pattern, 'placeholder="Ex. [A-Za-z]+"'),
      textInput("minLength", "Longueur minimale", node.minLength, 'type="number" min="0"'),
      textInput("maxLength", "Longueur maximale", node.maxLength, 'type="number" min="0"'),
      readonlyBox(node),
      reveal
    ].join("");
  }
  function measuredLimitType(type) {
    if (type === "number" || type === "range") return "number";
    return type;
  }
  function dateRangeParts(node) {
    const value = node.value;
    if (!value || typeof value !== "object" || Array.isArray(value) || !("start" in value)) return { start: "", end: "" };
    return {
      start: value.start ? String(value.start) : "",
      end: value.end ? String(value.end) : ""
    };
  }
  function unitFormatForm(node) {
    return [
      `<label>Format<select name="format" data-format><option value="">Aucun</option>${selectedOption("currency", node.format, "Montant")}${selectedOption("percent", node.format, "Pourcentage")}</select></label>`,
      node.format === "currency" ? textInput("currency", "Devise", node.currency || "EUR", 'placeholder="EUR"') : ""
    ].join("");
  }
  function measuredFieldForm(node, type) {
    const limitAttributes = `type="${measuredLimitType(type)}" step="any"`;
    return [
      textInput("placeholder", "Placeholder", node.placeholder),
      textInput("value", "Valeur initiale", node.value),
      type === "number" ? unitFormatForm(node) : "",
      textInput("min", "Minimum", node.min, limitAttributes),
      textInput("max", "Maximum", node.max, limitAttributes),
      textInput("step", "Pas", node.step, 'placeholder="1 ou any"')
    ].join("");
  }
  function intervalControlType(type) {
    if (type === "time-range") return "time";
    if (type === "datetime-range") return "datetime-local";
    return "date";
  }
  function dateRangeFieldForm(node, type = "date-range") {
    const dates = dateRangeParts(node);
    const limit = `type="${intervalControlType(type)}"`;
    return [
      textInput("placeholder", "Placeholder", node.placeholder),
      textInput("rangeStart", "D\xE9but", dates.start, limit),
      textInput("rangeEnd", "Fin", dates.end, limit),
      textInput("min", "Minimum", node.min, limit),
      textInput("max", "Maximum", node.max, limit)
    ].join("");
  }
  function textareaFieldForm(node) {
    return [
      textInput("placeholder", "Placeholder", node.placeholder),
      textInput("value", "Valeur initiale", node.value),
      textInput("minLength", "Longueur minimale", node.minLength, 'type="number" min="0"'),
      textInput("maxLength", "Longueur maximale", node.maxLength, 'type="number" min="0"'),
      textInput("rows", "Nombre de lignes", node.rows, 'type="number" min="1"'),
      readonlyBox(node)
    ].join("");
  }
  function optionLines(node) {
    return (node.options || []).map((option) => {
      const selected = option.selected || option.checked ? "selected" : "";
      return `${option.value}|${option.label}|${selected}`;
    }).join("\n");
  }
  function choiceFieldForm(node, type) {
    const multiple = type === "select" ? checkboxInput("multiple", "S\xE9lection multiple", node.multiple, "data-multiple") : "";
    const invalidDual = type === "select" && node.appearance === "dual-list" && !node.multiple;
    const radioButton = type === "radio" && node.appearance === "button";
    const appearance = type === "radio" ? `<label>Apparence<select name="appearance" data-appearance><option value="native"${radioButton ? "" : " selected"}>Native</option><option value="button"${radioButton ? " selected" : ""}>Bouton</option></select></label>` : type !== "select" ? "" : `<label>Apparence<select name="appearance" data-appearance><option value="native"${node.appearance === "dual-list" && node.multiple ? "" : " selected"}>Native</option>${node.multiple ? `<option value="dual-list"${node.appearance === "dual-list" ? " selected" : ""}>Deux listes</option>` : ""}</select></label>`;
    const warning = invalidDual ? `<p data-config-error>La double liste n\xE9cessite une s\xE9lection multiple. L\u2019aper\xE7u utilise la liste native.</p>` : "";
    const dual = type === "select" && node.multiple && node.appearance === "dual-list" ? [
      checkboxInput("searchable", "Recherche", node.searchable),
      textInput("availableLabel", "Liste disponible", node.availableLabel || "Disponibles"),
      textInput("selectedLabel", "Liste s\xE9lectionn\xE9e", node.selectedLabel || "S\xE9lectionn\xE9s"),
      textInput("availableSearchLabel", "Recherche disponible", node.availableSearchLabel || ""),
      textInput("selectedSearchLabel", "Recherche s\xE9lectionn\xE9e", node.selectedSearchLabel || ""),
      textInput("dualAddAllLabel", "Tout vers la droite", node.addAllLabel || "Tout vers la droite"),
      textInput("dualRemoveAllLabel", "Tout vers la gauche", node.removeAllLabel || "Tout vers la gauche")
    ].join("") : "";
    return [
      warning,
      `<label>Options (valeur|label|selected)<textarea name="options" rows="6" placeholder="fr|France|selected&#10;be|Belgique">${escapeHtml(optionLines(node))}</textarea></label>`,
      multiple,
      appearance,
      dual
    ].join("");
  }
  function tagValueLines(node) {
    if (Array.isArray(node.value)) return node.value.map((item) => String(item)).join("\n");
    if (typeof node.value === "string" || typeof node.value === "number") return String(node.value);
    return "";
  }
  function selectApiFieldForm(node) {
    const tags = node.appearance === "tags";
    return [
      `<label>Apparence<select name="appearance" data-appearance><option value="native"${tags ? "" : " selected"}>Liste</option><option value="tags"${tags ? " selected" : ""}>\xC9tiquettes</option></select></label>`,
      tags ? `<label>Options locales (valeur|label|selected)<textarea name="options" rows="6" placeholder="design|Design|selected&#10;api|API">${escapeHtml(optionLines(node))}</textarea></label>` : "",
      tags ? `<p>Sans URL, les options locales sont utilis\xE9es. Avec une URL, la liste vient de l\u2019API.</p>` : "",
      textInput("url", "URL de l\u2019API", node.url, 'placeholder="https://dummyjson.com/users/search"'),
      checkboxInput("search", "Recherche", node.search),
      textInput("searchParam", "Param\xE8tre de recherche", node.searchParam, 'placeholder="q, vide = recherche locale"'),
      textInput("listPath", "Chemin de la liste", node.listPath, 'placeholder="response.data.results"'),
      textInput("valuePath", "Chemin de la valeur", node.valuePath, 'placeholder="data.id"'),
      textInput("displayPath", "Chemin d\u2019affichage", node.displayPath, 'placeholder="data.fullname"'),
      textInput("hintPath", "Chemin de distinction", node.hintPath, 'placeholder="data.email, facultatif"'),
      `<label>Affichage des choix<select name="optionDisplay"><option value="inline"${node.optionDisplay !== "stacked" ? " selected" : ""}>Sur une ligne</option><option value="stacked"${node.optionDisplay === "stacked" ? " selected" : ""}>Titre et sous-titre sur deux lignes</option></select></label>`,
      `<label>Affichage de la s\xE9lection<select name="selectedDisplay"><option value="inline"${!node.selectedDisplay || node.selectedDisplay === "inline" ? " selected" : ""}>Sur une ligne</option><option value="stacked"${node.selectedDisplay === "stacked" ? " selected" : ""}>Titre et sous-titre sur deux lignes</option><option value="below"${node.selectedDisplay === "below" ? " selected" : ""}>Sous-titre sous le champ</option></select></label>`,
      textInput("placeholder", "Placeholder", node.placeholder),
      tags ? textInput("tagColor", "Couleur des \xE9tiquettes", node.tagColor, 'placeholder="#7c3aed, vide = contraste automatique"') : "",
      tags ? checkboxInput("freeValue", "Autoriser une valeur libre", node.freeValue) : "",
      tags ? textInput("tagLimit", "Nombre maximum", node.limit, 'type="number" min="1" placeholder="Illimit\xE9"') : "",
      tags ? `<label>Valeurs initiales<textarea name="tagValues" rows="3" placeholder="Une valeur par ligne">${escapeHtml(tagValueLines(node))}</textarea></label>` : textInput("value", "Valeur initiale", node.value)
    ].join("");
  }
  function jsonEditor(name, label, value, placeholder) {
    const content = value === void 0 ? "" : JSON.stringify(value, null, 2);
    return `<label>${label}<textarea name="${name}" rows="6" placeholder="${escapeHtml(placeholder)}">${escapeHtml(content)}</textarea></label>`;
  }
  function addressFieldForm(node) {
    const details = node.details || "after-select";
    return [
      textInput("url", "URL de l\u2019API ou du proxy", node.url, 'required placeholder="https://api.exemple.fr/search"'),
      textInput("searchParam", "Param\xE8tre de recherche", node.searchParam, 'placeholder="q"'),
      textInput("resultsPath", "Chemin des r\xE9sultats", node.resultsPath, 'placeholder="features ou vide"'),
      textInput("displayPaths", "Chemins d\u2019affichage", node.displayPaths?.join(", "), 'placeholder="properties.name, properties.city"'),
      textInput("minLength", "Longueur minimale", node.minLength, 'type="number" min="1"'),
      textInput("debounce", "D\xE9lai (ms)", node.debounce, 'type="number" min="0"'),
      textInput("limit", "Nombre de r\xE9sultats", node.limit, 'type="number" min="1"'),
      `<label>D\xE9pliage<select name="details"><option value="collapsed"${details === "collapsed" ? " selected" : ""}>Repli\xE9</option><option value="after-select"${details === "after-select" ? " selected" : ""}>Apr\xE8s s\xE9lection</option><option value="expanded"${details === "expanded" ? " selected" : ""}>D\xE9pli\xE9</option></select></label>`,
      textInput("searchLabel", "Libell\xE9 de recherche", node.searchLabel),
      textInput("detailsLabel", "Libell\xE9 des d\xE9tails", node.detailsLabel),
      textInput("attributionLabel", "Texte d\u2019attribution", node.attributionLabel),
      textInput("attributionUrl", "URL d\u2019attribution", node.attributionUrl, 'type="url"'),
      jsonEditor("params", "Param\xE8tres statiques (JSON)", node.params, '{"lang":"fr"}'),
      jsonEditor("mappings", "Associations des champs (JSON)", node.mappings, '{"city":["address.city","address.town"]}'),
      jsonEditor("parts", "Champs affich\xE9s (JSON)", node.parts, '[{"key":"city","label":"Ville","group":"Adresse"}]'),
      jsonEditor("value", "Valeur initiale (JSON)", typeof node.value === "object" ? node.value : void 0, '{"city":"Paris","country":"France"}'),
      readonlyBox(node)
    ].join("");
  }
  function fileFieldForm(node) {
    const dropzone = node.appearance === "dropzone";
    const details = dropzone ? [
      textInput("dropLabel", "Texte de d\xE9p\xF4t", node.dropLabel || "D\xE9poser un fichier"),
      textInput("browseLabel", "Texte de parcours", node.browseLabel || "Parcourir"),
      textInput("fileRemoveLabel", "Texte de suppression", node.removeLabel || "Retirer"),
      checkboxInput("showFileList", "Afficher les fichiers", node.showFileList !== false)
    ].join("") : "";
    return [
      `<label>Apparence<select name="appearance" data-appearance><option value="native"${dropzone ? "" : " selected"}>Natif</option><option value="dropzone"${dropzone ? " selected" : ""}>Glisser-d\xE9poser</option></select></label>`,
      textInput("accept", "Formats accept\xE9s", node.accept, 'placeholder="image/*,.pdf"'),
      checkboxInput("multiple", "Plusieurs fichiers", node.multiple),
      details
    ].join("");
  }
  function checkboxFieldForm(node) {
    const tristate = node.tristate === true;
    const appearance = node.appearance === "switch" || node.appearance === "button" || node.appearance === "icon" ? node.appearance : "checkbox";
    const checkedState = node.checked === true ? "true" : node.checked === false ? "false" : "null";
    const initial = tristate ? `<label>\xC9tat initial<select name="checkedState"><option value="null"${checkedState === "null" ? " selected" : ""}>Neutre</option><option value="true"${checkedState === "true" ? " selected" : ""}>Actif</option><option value="false"${checkedState === "false" ? " selected" : ""}>Inactif</option></select></label>` : checkboxInput("checked", "Coch\xE9e par d\xE9faut", node.checked === true);
    const icons = appearance === "icon" ? [
      checkboxInput("hideCheckboxLabel", "Masquer visuellement le texte", node.hideCheckboxLabel),
      textInput("trueIconClass", "Classe de l\u2019ic\xF4ne active", node.stateIcons?.true?.class, 'placeholder="fa-solid fa-star"'),
      textInput("trueIconText", "Texte de l\u2019ic\xF4ne active", node.stateIcons?.true?.text, 'placeholder="star"'),
      textInput("falseIconClass", "Classe de l\u2019ic\xF4ne inactive", node.stateIcons?.false?.class),
      textInput("falseIconText", "Texte de l\u2019ic\xF4ne inactive", node.stateIcons?.false?.text, 'placeholder="star_border"'),
      tristate ? textInput("nullIconClass", "Classe de l\u2019ic\xF4ne neutre", node.stateIcons?.null?.class) : "",
      tristate ? textInput("nullIconText", "Texte de l\u2019ic\xF4ne neutre", node.stateIcons?.null?.text) : ""
    ].join("") : "";
    return [
      `<label>Apparence<select name="appearance" data-appearance><option value="checkbox"${appearance === "checkbox" ? " selected" : ""}>Case</option><option value="switch"${appearance === "switch" ? " selected" : ""}>Interrupteur</option><option value="button"${appearance === "button" ? " selected" : ""}>Bouton</option><option value="icon"${appearance === "icon" ? " selected" : ""}>Ic\xF4ne</option></select></label>`,
      checkboxInput("tristate", "Trois \xE9tats", tristate, "data-tristate"),
      textInput("checkboxLabel", "Texte \xE0 c\xF4t\xE9 de la case", node.checkboxLabel || node.label, "required"),
      appearance === "button" ? textInput("trueLabel", "Texte actif", node.stateLabels?.true, 'placeholder="Actif"') : "",
      appearance === "button" ? textInput("falseLabel", "Texte inactif", node.stateLabels?.false, 'placeholder="Inactif"') : "",
      appearance === "button" && tristate ? textInput("nullLabel", "Texte neutre", node.stateLabels?.null, 'placeholder="Neutre"') : "",
      appearance === "switch" || appearance === "button" ? textInput("falseColor", "Couleur inactive", node.stateColors?.false, 'placeholder="#cf222e"') : "",
      (appearance === "switch" || appearance === "button") && tristate ? textInput("nullColor", "Couleur neutre", node.stateColors?.null, 'placeholder="#949494"') : "",
      appearance === "switch" || appearance === "button" ? textInput("trueColor", "Couleur active", node.stateColors?.true, 'placeholder="#1a7f37"') : "",
      icons,
      initial,
      textInput("value", "Valeur HTML", node.value || "on")
    ].join("");
  }
  function colorFieldForm(node) {
    return textInput("value", "Couleur initiale", node.value || "#000000", 'type="color"');
  }
  function imageFieldForm(node) {
    return [
      textInput("src", "URL de l\u2019image", node.src, 'type="url" required'),
      textInput("alt", "Texte alternatif", node.alt, "required")
    ].join("");
  }
  function triggerFieldForm(node) {
    return [
      textInput("value", "Valeur", node.value),
      textInput("previewLines", "Lignes d\u2019aper\xE7u", node.previewLines ?? 3, 'type="number" min="1"'),
      textInput("moreLabel", "Texte \xAB lire la suite \xBB", node.moreLabel || "Lire la suite"),
      textInput("lessLabel", "Texte \xAB r\xE9duire \xBB", node.lessLabel || "R\xE9duire"),
      textInput("emptyLabel", "Texte si vide", node.emptyLabel)
    ].join("");
  }
  function valueFieldForm(node) {
    return textInput("value", "Valeur", node.value);
  }
  function emptyFieldForm() {
    return "";
  }
  var typeForms = {
    text: textFieldForm,
    email: textFieldForm,
    password: textFieldForm,
    search: textFieldForm,
    tel: textFieldForm,
    url: textFieldForm,
    number: measuredFieldForm,
    range: measuredFieldForm,
    date: measuredFieldForm,
    "date-range": dateRangeFieldForm,
    "time-range": dateRangeFieldForm,
    "datetime-range": dateRangeFieldForm,
    "datetime-local": measuredFieldForm,
    month: measuredFieldForm,
    week: measuredFieldForm,
    time: measuredFieldForm,
    textarea: textareaFieldForm,
    select: choiceFieldForm,
    selectapi: selectApiFieldForm,
    address: addressFieldForm,
    trigger: triggerFieldForm,
    radio: choiceFieldForm,
    file: fileFieldForm,
    checkbox: checkboxFieldForm,
    color: colorFieldForm,
    image: imageFieldForm,
    hidden: valueFieldForm,
    button: valueFieldForm,
    submit: valueFieldForm,
    reset: valueFieldForm
  };
  function renderTypeOptions(editorFields, node) {
    const typeSelect2 = editorFields.querySelector("[data-input-type]");
    if (!(typeSelect2 instanceof HTMLSelectElement)) return;
    const type = typeSelect2.value;
    const form = readOwn(typeForms, type);
    const render = typeof form === "function" ? form : emptyFieldForm;
    const options = editorFields.querySelector("[data-type-options]");
    if (options) options.innerHTML = render(node, type);
  }
  function updateRepeatableOptions(editorFields) {
    const toggle = editorFields.querySelector("[data-repeatable-toggle]");
    const options = editorFields.querySelector("[data-repeatable-options]");
    if (toggle instanceof HTMLInputElement && options instanceof HTMLElement) options.hidden = !toggle.checked;
  }
  function updatePeriodOptions(editorFields) {
    const toggle = editorFields.querySelector("[data-period-toggle]");
    const options = editorFields.querySelector("[data-period-options]");
    const type = editorFields.querySelector("[data-input-type]");
    const interval = type instanceof HTMLSelectElement && (type.value === "date-range" || type.value === "time-range" || type.value === "datetime-range");
    const label = toggle?.closest("label");
    if (label instanceof HTMLElement) label.hidden = interval;
    if (options instanceof HTMLElement) options.hidden = interval || !(toggle instanceof HTMLInputElement && toggle.checked);
  }
  function editorTitle(session, isNew, createLabel, editLabel) {
    const title = session.container.querySelector("[data-editor-title]");
    if (title) title.textContent = isNew ? createLabel : editLabel;
  }
  function openSeparatorEditor(session, node, owner, isNew) {
    session.editing = { node, owner, isNew };
    editorTitle(session, isNew, "Ajouter un s\xE9parateur", "Modifier le s\xE9parateur");
    const title = textInput("label", "Texte", node.label, 'placeholder="Facultatif"');
    const align = node.align === "left" || node.align === "right" ? node.align : "center";
    const position = `<label>Position<select name="align"><option value="left"${align === "left" ? " selected" : ""}>Gauche</option><option value="center"${align === "center" ? " selected" : ""}>Milieu</option><option value="right"${align === "right" ? " selected" : ""}>Droite</option></select></label>`;
    session.editorFields.innerHTML = title + position + tooltipInputs(node) + presentationInputs(node);
    session.dialog.showModal();
  }
  function openRowEditor(session, node) {
    session.editing = { node, isNew: false };
    editorTitle(session, false, "", "Modifier la ligne");
    const label = textInput("label", "Label", node.label);
    session.editorFields.innerHTML = label + tooltipInputs(node) + presentationInputs(node);
    session.dialog.showModal();
  }
  function openBlockEditor(session, node) {
    session.editing = { node, isNew: false };
    editorTitle(session, false, "", "Modifier le bloc");
    session.editorFields.innerHTML = presentationInputs(node);
    session.dialog.showModal();
  }
  function openFieldsetEditor(session, node) {
    session.editing = { node, isNew: false };
    editorTitle(session, false, "", "Modifier le fieldset");
    session.editorFields.innerHTML = textInput("legend", "L\xE9gende", node.legend) + tooltipInputs(node) + presentationInputs(node);
    session.dialog.showModal();
  }
  function openFieldEditor(session, node, owner, isNew) {
    session.editing = { node, owner, isNew };
    editorTitle(session, isNew, "Ajouter un input", "Modifier l\u2019input");
    session.editorFields.innerHTML = commonFieldInputs(node);
    updateRepeatableOptions(session.editorFields);
    updatePeriodOptions(session.editorFields);
    renderTypeOptions(session.editorFields, node);
    session.editorFields.querySelector("[data-input-type]")?.addEventListener("change", () => {
      renderTypeOptions(session.editorFields, node);
      updatePeriodOptions(session.editorFields);
    });
    session.editorFields.querySelector("[data-period-toggle]")?.addEventListener("change", () => {
      updatePeriodOptions(session.editorFields);
    });
    session.editorFields.querySelector("[data-repeatable-toggle]")?.addEventListener("change", () => {
      updateRepeatableOptions(session.editorFields);
    });
    if (session.editorFields.dataset.appearanceBound !== "true") {
      session.editorFields.dataset.appearanceBound = "true";
      session.editorFields.addEventListener("change", (event) => {
        const target = event.target;
        const current = session.editing?.node;
        if (!(target instanceof Element) || !current || !target.matches("[data-appearance], [data-tristate], [data-multiple], [data-format]")) return;
        const form = session.editorFields.closest("form");
        if (!(form instanceof HTMLFormElement)) return;
        const draft = JSON.parse(JSON.stringify(current));
        try {
          saveField(draft, new FormData(form));
        } catch {
          return;
        }
        renderTypeOptions(session.editorFields, draft);
      });
    }
    session.dialog.showModal();
  }
  function repeaterEditor(node) {
    return [
      textInput("label", "Label", node.label, "required"),
      textInput("name", "Cl\xE9 des donn\xE9es", node.name, 'required pattern="[A-Za-z_][A-Za-z0-9_]*"'),
      textInput("itemName", "Nom d\u2019un \xE9l\xE9ment", node.form?.name ?? ""),
      checkboxInput("hideLabel", "Masquer le label", node.hideLabel),
      textInput("minItems", "Nombre minimum", node.minItems ?? 0, 'type="number" min="0"'),
      textInput("maxItems", "Nombre maximum", node.maxItems, 'type="number" min="1"'),
      textInput("addLabel", "Texte du bouton d\u2019ajout", node.addLabel || "Ajouter"),
      textInput("removeLabel", "Texte du bouton de suppression", node.removeLabel || "Supprimer"),
      tooltipInputs(node),
      presentationInputs(node)
    ].join("");
  }
  function openFormEditor(session, node, owner, isNew) {
    session.editing = { node, owner, isNew };
    editorTitle(session, isNew, "Ajouter un formulaire", "Modifier le formulaire");
    session.editorFields.innerHTML = repeaterEditor(node);
    session.dialog.showModal();
  }
  function openRootEditor(session, config) {
    session.editing = { root: true };
    editorTitle(session, false, "", "Modifier le formulaire");
    session.editorFields.innerHTML = textInput("name", "Nom", config.name);
    session.dialog.showModal();
  }
  function openEditor(session, node) {
    if (!node) return;
    if (node.type === "field") return openFieldEditor(session, node, null, false);
    if (node.type === "row") return openRowEditor(session, node);
    if (node.type === "block") return openBlockEditor(session, node);
    if (node.type === "fieldset") return openFieldsetEditor(session, node);
    if (node.type === "separator") return openSeparatorEditor(session, node, null, false);
    return openFormEditor(session, node, null, false);
  }
  function submitEditor(event, session, api2) {
    if (!(event.submitter instanceof HTMLButtonElement) || event.submitter.value !== "save") return;
    event.preventDefault();
    if (!session.editorForm.reportValidity()) return;
    const data = new FormData(session.editorForm);
    const editing = session.editing;
    if (editing?.root) {
      const name = fieldText(data, "name");
      if (name) api2.config.name = name;
      session.dialog.close();
      api2.render();
      return;
    }
    if (!editing?.node) return;
    const save = readOwn(nodeSavers, editing.node.type);
    const apply = typeof save === "function" ? save : saveRepeater;
    apply(editing.node, data);
    if (editing.isNew) api2.getList(editing.owner).push(editing.node);
    session.dialog.close();
    api2.render();
  }
  function createField2(id) {
    return {
      _id: id,
      type: "field",
      inputType: "text",
      name: "",
      label: "Nouveau champ",
      placeholder: "",
      help: "",
      required: false
    };
  }
  function createRepeater(id) {
    return {
      _id: id,
      type: "repeater",
      name: "",
      label: "Nouveau sous-formulaire",
      form: { name: "\xC9l\xE9ment", fields: [] }
    };
  }
  function createSeparator(id) {
    return { _id: id, type: "separator", label: "" };
  }
  function createRow(id) {
    return { _id: id, type: "row", label: "", fields: [] };
  }
  function createBlock(id) {
    return { _id: id, type: "block", fields: [] };
  }
  function createFieldset(id) {
    return { _id: id, type: "fieldset", legend: "", fields: [] };
  }
  function addEmptyNode(api2, owner, create) {
    api2.getList(owner).push(create(api2.nextNodeId()));
    api2.render();
  }
  function removeClickedNode(event, api2) {
    const remove = clicked(event, "[data-delete]");
    if (!remove || !window.confirm("Supprimer cet \xE9l\xE9ment ?")) return;
    api2.removeNode(remove.dataset.delete);
    api2.render();
  }
  function onBuilderClick(event, session, api2) {
    const addField = clicked(event, "[data-add-field]");
    if (addField) return openFieldEditor(session, createField2(api2.nextNodeId()), addField.dataset.addField, true);
    const addForm = clicked(event, "[data-add-form]");
    if (addForm) return openFormEditor(session, createRepeater(api2.nextNodeId()), addForm.dataset.addForm, true);
    const addRow = clicked(event, "[data-add-row]");
    if (addRow) return addEmptyNode(api2, addRow.dataset.addRow, createRow);
    const addBlock = clicked(event, "[data-add-block]");
    if (addBlock) return addEmptyNode(api2, addBlock.dataset.addBlock, createBlock);
    const addFieldset = clicked(event, "[data-add-fieldset]");
    if (addFieldset) return addEmptyNode(api2, addFieldset.dataset.addFieldset, createFieldset);
    const addSeparator = clicked(event, "[data-add-separator]");
    if (addSeparator) return openSeparatorEditor(session, createSeparator(api2.nextNodeId()), addSeparator.dataset.addSeparator, true);
    const edit = clicked(event, "[data-edit]");
    if (edit?.dataset.edit === "root") return openRootEditor(session, api2.config);
    if (edit) return openEditor(session, api2.findNode(edit.dataset.edit));
    removeClickedNode(event, api2);
  }
  function bindEditor(view, session, api2) {
    const onClick = (event) => onBuilderClick(event, session, api2);
    const onSubmit = (event) => submitEditor(event, session, api2);
    view.builder.addEventListener("click", onClick);
    session.editorForm.addEventListener("submit", onSubmit);
    return () => {
      view.builder.removeEventListener("click", onClick);
      session.editorForm.removeEventListener("submit", onSubmit);
    };
  }

  // src/palette.ts
  function parseHexColor(value) {
    if (!/^#([\da-f]{3}|[\da-f]{6})$/i.test(value)) return void 0;
    const digits = value.slice(1);
    const hex2 = digits.length === 3 ? [...digits].map((digit) => digit + digit).join("") : digits;
    return [
      Number.parseInt(hex2.slice(0, 2), 16),
      Number.parseInt(hex2.slice(2, 4), 16),
      Number.parseInt(hex2.slice(4, 6), 16)
    ];
  }
  function luminance(color) {
    const linear = (component) => {
      const value = component / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * linear(color[0]) + 0.7152 * linear(color[1]) + 0.0722 * linear(color[2]);
  }
  function contrastRatio(first, second) {
    const a = luminance(first);
    const b = luminance(second);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }
  function mixColor(color, target, weight) {
    return [
      Math.round(color[0] * weight + target[0] * (1 - weight)),
      Math.round(color[1] * weight + target[1] * (1 - weight)),
      Math.round(color[2] * weight + target[2] * (1 - weight))
    ];
  }
  function contrastingColor(color, background, minimum = 4.5) {
    const black = [0, 0, 0];
    const white = [255, 255, 255];
    const target = contrastRatio(black, background) >= contrastRatio(white, background) ? black : white;
    for (let step = 0; step <= 255; step++) {
      const adjusted = mixColor(color, target, 1 - step / 255);
      if (contrastRatio(adjusted, background) >= minimum) {
        return `#${adjusted.map((component) => component.toString(16).padStart(2, "0")).join("")}`;
      }
    }
    throw new Error("Unable to generate a contrasting color");
  }

  // src/palette-controls.ts
  var fields = [
    ["palettePrimary", "Couleur principale", "--jdf-theme-color"],
    ["paletteSecondary", "Couleur secondaire", "--jdf-theme-text"],
    ["paletteBackground", "Fond des champs", "--jdf-theme-color"],
    ["paletteBorder", "Bordure", "--jdf-theme-border"],
    ["paletteText", "Texte des champs", "--jdf-theme-text"],
    ["paletteHover", "Fond au survol", "--jdf-theme-hover"],
    ["paletteHoverText", "Texte au survol", "--jdf-hover-text"]
  ];
  function paletteFields() {
    return fields.map(([name, label]) => ({
      type: "field",
      inputType: "color",
      name,
      label
    }));
  }
  function hex(color) {
    return `#${color.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
  }
  function bindPalette(view, form) {
    const inputs = /* @__PURE__ */ new Map();
    const selected = /* @__PURE__ */ new Map();
    const outputElement = view.container.querySelector("[data-palette-json]");
    if (!(outputElement instanceof HTMLElement)) throw new TypeError("Missing palette output");
    const output = outputElement;
    for (const [name] of fields) {
      const input = form.querySelector(`input[name="${name}"]`);
      if (input?.type !== "color") throw new TypeError(`Missing ${name} color field`);
      inputs.set(name, input);
    }
    const note = document.createElement("small");
    note.textContent = "La couleur principale d\xE9finit le fond des champs ; la secondaire influence le texte et les accents. Les deux peuvent \xEAtre utilis\xE9es s\xE9par\xE9ment. Les couleurs choisies ci-dessous remplacent les couleurs g\xE9n\xE9r\xE9es.";
    const firstRow = get("paletteSecondary").closest("[data-row]");
    if (!firstRow) throw new TypeError("Missing palette row");
    firstRow.after(note);
    function get(name) {
      const input = inputs.get(name);
      if (!input) throw new TypeError(`Missing ${name}`);
      return input;
    }
    function resolvedColor(value, preview) {
      const sample = document.createElement("span");
      sample.style.color = value;
      preview.append(sample);
      const color = getComputedStyle(sample).color;
      sample.remove();
      return color;
    }
    function renderedBackground(background, preview) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Impossible de calculer les couleurs de la palette");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, 1, 1);
      const ancestors = [];
      for (let element = preview; element; element = element.parentElement) ancestors.push(element);
      for (const element of ancestors.reverse()) {
        context.fillStyle = getComputedStyle(element).backgroundColor;
        context.fillRect(0, 0, 1, 1);
      }
      context.fillStyle = resolvedColor(background, preview);
      context.fillRect(0, 0, 1, 1);
      const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
      if (red === void 0 || green === void 0 || blue === void 0) throw new Error("Impossible de lire la couleur");
      return [red, green, blue];
    }
    function refresh() {
      const preview = view.preview.querySelector(".jdf-form");
      if (!(preview instanceof HTMLElement)) return;
      const style = getComputedStyle(preview);
      for (const [name, , property] of fields) {
        const value = selected.get(name) || style.getPropertyValue(property).trim() || style.getPropertyValue("--jdf-theme-text").trim();
        if (value) get(name).value = hex(renderedBackground(value, preview));
      }
    }
    function update() {
      const preview = view.preview.querySelector(".jdf-form");
      if (!(preview instanceof HTMLElement)) return;
      const primaryValue = selected.get("palettePrimary") || "";
      const secondaryValue = selected.get("paletteSecondary") || "";
      const primary = parseHexColor(primaryValue);
      const secondary = parseHexColor(secondaryValue);
      const base = primary ?? secondary;
      const backgroundValue = selected.get("paletteBackground") || primaryValue || secondaryValue;
      const palette = {};
      for (const property of Object.keys(view.palette)) preview.style.removeProperty(property);
      if (view.colors.themeColorCustom) {
        preview.style.setProperty("--jdf-theme-color", view.colors.themeColor);
        preview.style.setProperty("--jdf-theme-contrast", view.colors.themeContrast ?? "#000000");
        for (const [property, value] of Object.entries(createSemanticPalette(view.colors.themeColor))) {
          preview.style.setProperty(property, value);
        }
      }
      if (backgroundValue) {
        const background = parseHexColor(backgroundValue);
        if (!background) throw new TypeError(`Invalid palette color: ${backgroundValue}`);
        palette["--jdf-theme-color"] = backgroundValue;
        palette["--jdf-theme-contrast"] = contrastColor(hex(background));
        Object.assign(palette, createSemanticPalette(hex(background)));
        if (base) {
          const text = secondary ?? base;
          const surface = secondary ? mixColor(base, secondary, 0.7) : base;
          palette["--jdf-theme-border"] = selected.get("paletteBorder") || contrastingColor(surface, background, 3);
          palette["--jdf-theme-text"] = selected.get("paletteText") || contrastingColor(text, background);
          palette["--jdf-theme-hover"] = selected.get("paletteHover") || contrastingColor(surface, background, 1.5);
          const hover = parseHexColor(palette["--jdf-theme-hover"]);
          if (!hover) throw new TypeError("Invalid palette hover color");
          palette["--jdf-hover-text"] = selected.get("paletteHoverText") || contrastingColor(text, hover);
        }
      }
      const overrides = [
        ["paletteBorder", "--jdf-theme-border"],
        ["paletteText", "--jdf-theme-text"],
        ["paletteHover", "--jdf-theme-hover"],
        ["paletteHoverText", "--jdf-hover-text"]
      ];
      for (const [name, property] of overrides) {
        const value = selected.get(name);
        if (value) palette[property] = value;
      }
      for (const [property, value] of Object.entries(palette)) preview.style.setProperty(property, value);
      view.palette = palette;
      refresh();
      output.textContent = JSON.stringify(palette, null, 2);
      view.options.onPaletteChange?.({ ...palette });
      view.container.dispatchEvent(new CustomEvent("formbuilder:palettechange", { detail: { ...palette } }));
    }
    function onColor(event) {
      const target = event.target;
      if (!(target instanceof HTMLInputElement) || inputs.get(target.name) !== target) return;
      if (selected.get(target.name) === target.value) return;
      selected.set(target.name, target.value);
      update();
    }
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => {
      if (view.colors.colorScheme === "auto") refresh();
    };
    form.addEventListener("input", onColor);
    form.addEventListener("change", onColor);
    media.addEventListener("change", onSystemChange);
    return {
      update,
      refresh,
      destroy() {
        form.removeEventListener("input", onColor);
        form.removeEventListener("change", onColor);
        media.removeEventListener("change", onSystemChange);
      }
    };
  }

  // src/theme-bar.ts
  function defaultThemeRoot(host) {
    const shadow = host.attachShadow({ mode: "open" });
    const styles = [...document.querySelectorAll("link[rel='stylesheet']")].filter(
      (link) => link instanceof HTMLLinkElement
    );
    const base = styles.find((link) => link.href.endsWith("/base.css"))?.href;
    const theme = styles.find((link) => /\/themes\/[^/]+\.css$/.test(link.href))?.href.replace(/\/themes\/[^/]+\.css$/, "/themes/default.css");
    for (const href of [base, theme]) {
      if (!href) continue;
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      shadow.append(link);
    }
    const mount = document.createElement("div");
    shadow.append(mount);
    return mount;
  }
  function applySemanticPalette(element, themeColor) {
    for (const [property, value] of Object.entries(createSemanticPalette(themeColor))) {
      element.style.setProperty(property, value);
    }
  }
  function explicitColor(value) {
    return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
  }
  function hexColor(value, fallback) {
    return explicitColor(value) ? String(value) : fallback;
  }
  function normalizeColorScheme(value) {
    return value === "light" || value === "dark" ? value : "auto";
  }
  function applyColorScheme(view, scheme, notify = false) {
    const colorScheme = normalizeColorScheme(scheme);
    view.colors.colorScheme = colorScheme;
    const root = view.container.querySelector(".jdfb");
    if (root instanceof HTMLElement) root.dataset.jdfColorScheme = colorScheme;
    for (const form of view.container.querySelectorAll(".jdf-form")) {
      if (form instanceof HTMLElement) form.dataset.jdfColorScheme = colorScheme;
    }
    for (const host of view.container.querySelectorAll("[data-theme-select], [data-error-presets]")) {
      const form = host.shadowRoot?.querySelector("form");
      if (form instanceof HTMLElement) form.dataset.jdfColorScheme = colorScheme;
    }
    if (!notify) return;
    view.options.onColorSchemeChange?.(colorScheme);
    view.container.dispatchEvent(new CustomEvent("formbuilder:colorschemechange", {
      detail: colorScheme
    }));
  }
  var DEFAULT_THEMES = [
    { value: "default", label: "D\xE9faut" },
    { value: "glass", label: "Glass" }
  ];
  var THEME_STYLESHEET = /\/themes\/[^/]+\.css(?=$|[?#])/;
  function themeList(options) {
    return options.themes?.length ? options.themes : DEFAULT_THEMES;
  }
  function linkedTheme(root = document) {
    for (const link of root.querySelectorAll("link[rel='stylesheet']")) {
      if (!(link instanceof HTMLLinkElement)) continue;
      const match = link.href.match(/\/themes\/([^/]+)\.css(?:$|[?#])/);
      if (match?.[1]) return match[1];
    }
    return void 0;
  }
  function selectedTheme(options) {
    const themes = themeList(options);
    const preferred = options.theme ?? linkedTheme();
    if (preferred && themes.some((theme) => theme.value === preferred)) return preferred;
    return themes[0]?.value ?? "default";
  }
  function applyThemeStylesheet(theme, root = document) {
    if (!/^[a-z0-9-]+$/i.test(theme)) return;
    for (const link of root.querySelectorAll("link[rel='stylesheet']")) {
      if (!(link instanceof HTMLLinkElement) || !THEME_STYLESHEET.test(link.href)) continue;
      link.href = link.href.replace(THEME_STYLESHEET, `/themes/${theme}.css`);
    }
  }
  function themeChoice(options) {
    const selected = selectedTheme(options);
    return [{
      type: "field",
      inputType: "select",
      name: "theme",
      label: "Th\xE8me",
      clearable: false,
      options: themeList(options).map((theme) => ({
        value: theme.value,
        label: theme.label,
        selected: theme.value === selected
      }))
    }];
  }
  function schemeOptions(current) {
    return [
      { value: "auto", label: "Automatique", checked: current === "auto" },
      { value: "light", label: "Clair", checked: current === "light" },
      { value: "dark", label: "Sombre", checked: current === "dark" }
    ];
  }
  function themeFormConfig(options, colors) {
    const palette = paletteFields();
    const themeFields = [
      ...themeChoice(options),
      { type: "field", inputType: "color", name: "themeColor", label: "Inputs", value: colors.themeColor },
      { type: "field", inputType: "color", name: "themeTextColor", label: "Texte", value: colors.themeTextColor },
      { type: "field", inputType: "color", name: "tooltipColor", label: "Ic\xF4ne", value: colors.tooltipColor },
      { type: "field", inputType: "text", name: "radius", label: "Arrondi", value: options.formOptions?.radius ?? "", placeholder: "D\xE9faut", clearable: false },
      {
        type: "field",
        inputType: "select",
        name: "size",
        label: "Taille",
        clearable: false,
        options: [
          { value: "large", label: "Grand" },
          { value: "normal", label: "Normal", selected: true },
          { value: "small", label: "Petit" }
        ]
      }
    ];
    return {
      fields: [
        {
          type: "row",
          class: "small",
          fields: [{
            type: "field",
            inputType: "radio",
            name: "colorScheme",
            label: "Mode",
            appearance: "button",
            options: schemeOptions(colors.colorScheme)
          }]
        },
        { type: "row", class: "jdf-nowrap small", fields: themeFields },
        { type: "row", class: "jdf-nowrap small", fields: palette.slice(0, 2) },
        { type: "row", class: "jdf-nowrap small", fields: palette.slice(2, 5) },
        { type: "row", class: "jdf-nowrap small", fields: palette.slice(5) },
        {
          type: "row",
          class: "small jdf-fit",
          fields: [
            {
              type: "field",
              inputType: "checkbox",
              name: "border",
              label: "Bordure",
              hideLabel: true,
              appearance: "button",
              checkboxLabel: "border"
            },
            {
              type: "field",
              inputType: "checkbox",
              name: "labels",
              label: "Label",
              hideLabel: true,
              appearance: "button",
              checkboxLabel: "label",
              checked: true
            },
            {
              type: "field",
              inputType: "checkbox",
              name: "help",
              label: "Texte d\u2019aide",
              hideLabel: true,
              appearance: "button",
              checkboxLabel: "aide",
              checked: true
            },
            {
              type: "field",
              inputType: "checkbox",
              name: "tooltips",
              label: "Infobulle",
              hideLabel: true,
              appearance: "button",
              checkboxLabel: "infobulle",
              checked: true
            },
            {
              type: "field",
              inputType: "checkbox",
              name: "clearable",
              label: "Effa\xE7able",
              hideLabel: true,
              appearance: "button",
              checkboxLabel: "effa\xE7able"
            },
            {
              type: "field",
              inputType: "checkbox",
              name: "repeatable",
              label: "R\xE9p\xE9table",
              hideLabel: true,
              appearance: "button",
              checkboxLabel: "r\xE9p\xE9table"
            },
            {
              type: "field",
              inputType: "checkbox",
              name: "period",
              label: "P\xE9riode",
              hideLabel: true,
              appearance: "button",
              checkboxLabel: "p\xE9riode"
            },
            {
              type: "field",
              inputType: "checkbox",
              name: "unicode",
              label: "Services Unicode",
              hideLabel: true,
              appearance: "button",
              checkboxLabel: "unicode"
            },
            {
              type: "field",
              inputType: "checkbox",
              name: "inputsDisabled",
              label: "D\xE9sactiv\xE9",
              hideLabel: true,
              appearance: "button",
              checkboxLabel: "Desactiver"
            },
            {
              type: "field",
              inputType: "checkbox",
              name: "inputsRequired",
              label: "Obligatoire",
              hideLabel: true,
              appearance: "button",
              checkboxLabel: "obligatoire"
            }
          ]
        }
      ]
    };
  }
  function onThemeChoice(event, view, api2) {
    const control = formControl(event);
    if (!control) return;
    if (control.name === "border" && control instanceof HTMLInputElement) {
      api2.setBorderClass(control.checked);
      return;
    }
    if (control.name === "size") {
      api2.setSizeClass(control.value === "normal" ? "" : control.value);
      return;
    }
    if (control.name === "radius" && control instanceof HTMLInputElement) {
      const value = control.value.trim();
      if (value && !isValidRadius(value)) {
        control.setCustomValidity("Saisissez une longueur CSS positive, par exemple 4px.");
        control.reportValidity();
      } else {
        api2.setRadius(value || void 0);
      }
      return;
    }
    if (control.name === "labels" && control instanceof HTMLInputElement) {
      api2.setLabelsVisible(control.checked);
      return;
    }
    if (control.name === "help" && control instanceof HTMLInputElement) {
      api2.setHelpVisible(control.checked);
      return;
    }
    if (control.name === "tooltips" && control instanceof HTMLInputElement) {
      api2.setTooltipsVisible(control.checked);
      return;
    }
    if (control.name === "clearable" && control instanceof HTMLInputElement) {
      api2.setClearable(control.checked);
      return;
    }
    if (control.name === "repeatable" && control instanceof HTMLInputElement) {
      api2.setRepeatable(control.checked);
      return;
    }
    if (control.name === "period" && control instanceof HTMLInputElement) {
      api2.setFieldPeriod(control.checked);
      return;
    }
    if (control.name === "unicode" && control instanceof HTMLInputElement) {
      api2.setUnicodeServices(control.checked);
      return;
    }
    if (control.name === "inputsDisabled" && control instanceof HTMLInputElement) {
      api2.setInputsDisabled(control.checked);
      return;
    }
    if (control.name === "inputsRequired" && control instanceof HTMLInputElement) {
      api2.setInputsRequired(control.checked);
      return;
    }
    if (control.name === "colorScheme") {
      applyColorScheme(view, control.value, true);
      return;
    }
    if (control.name !== "theme") return;
    applyThemeStylesheet(control.value);
    view.options.onThemeChange?.(control.value);
    view.container.dispatchEvent(new CustomEvent("formbuilder:themechange", {
      detail: control.value
    }));
  }
  function paintThemeColor(event, view) {
    const control = formControl(event);
    if (!control) return;
    const previewForm = view.preview.querySelector(".jdf-form");
    view.colors.themeColor = control.value;
    view.colors.themeColorCustom = true;
    view.colors.themeContrast = contrastColor(view.colors.themeColor);
    if (previewForm instanceof HTMLElement) {
      previewForm.style.setProperty("--jdf-theme-color", view.colors.themeColor);
      previewForm.style.setProperty("--jdf-theme-contrast", view.colors.themeContrast ?? "#000000");
      applySemanticPalette(previewForm, view.colors.themeColor);
    }
    view.options.onThemeColorChange?.(view.colors.themeColor);
    view.container.dispatchEvent(new CustomEvent("formbuilder:themecolorchange", {
      detail: view.colors.themeColor
    }));
  }
  function paintTooltipColor(event, view) {
    const control = formControl(event);
    if (!control) return;
    const previewForm = view.preview.querySelector(".jdf-form");
    view.colors.tooltipColor = control.value;
    view.colors.tooltipColorCustom = true;
    if (previewForm instanceof HTMLElement) {
      previewForm.style.setProperty("--jdf-tooltip-color", view.colors.tooltipColor);
      previewForm.style.setProperty("--jdf-tooltip-text", contrastColor(view.colors.tooltipColor));
    }
    view.options.onTooltipColorChange?.(view.colors.tooltipColor);
    view.container.dispatchEvent(new CustomEvent("formbuilder:tooltipcolorchange", {
      detail: view.colors.tooltipColor
    }));
  }
  function paintTextColor(event, view) {
    const control = formControl(event);
    if (!control) return;
    const previewForm = view.preview.querySelector(".jdf-form");
    view.colors.themeTextColor = control.value;
    view.colors.themeTextCustom = true;
    if (previewForm instanceof HTMLElement) previewForm.style.setProperty("--jdf-content-color", view.colors.themeTextColor);
    view.options.onThemeTextColorChange?.(view.colors.themeTextColor);
    view.container.dispatchEvent(new CustomEvent("formbuilder:themetextcolorchange", {
      detail: view.colors.themeTextColor
    }));
  }
  function onThemeInput(event, view) {
    const control = formControl(event);
    if (!control) return;
    if (control.name === "radius" && control instanceof HTMLInputElement) {
      control.setCustomValidity("");
      return;
    }
    if (control.name === "themeColor") return paintThemeColor(event, view);
    if (control.name === "themeTextColor") return paintTextColor(event, view);
    if (control.name === "tooltipColor") paintTooltipColor(event, view);
  }
  function bindThemeBar(view, api2) {
    const themeSelect = view.container.querySelector("[data-theme-select]");
    if (!(themeSelect instanceof HTMLElement)) return () => void 0;
    applyColorScheme(view, view.colors.colorScheme);
    applyThemeStylesheet(selectedTheme(view.options));
    const themeForm = renderForm(defaultThemeRoot(themeSelect), themeFormConfig(view.options, view.colors), {
      colorScheme: view.colors.colorScheme
    });
    const palette = bindPalette(view, themeForm);
    view.refreshPalette = palette.refresh;
    const onSubmit = (event) => event.preventDefault();
    const onChange = (event) => {
      onThemeChoice(event, view, api2);
      if (formControl(event)?.name === "colorScheme") palette.refresh();
    };
    const onInput = (event) => {
      onThemeInput(event, view);
      if (formControl(event)?.name === "themeColor") {
        if (Object.keys(view.palette).length) palette.update();
        else palette.refresh();
      }
    };
    themeForm.addEventListener("submit", onSubmit);
    themeForm.addEventListener("change", onChange);
    themeForm.addEventListener("input", onInput);
    return () => {
      themeForm.removeEventListener("submit", onSubmit);
      themeForm.removeEventListener("change", onChange);
      themeForm.removeEventListener("input", onInput);
      delete view.refreshPalette;
      palette.destroy();
      destroyForm(themeForm);
    };
  }

  // src/preview.ts
  var EXTERNAL_ERROR_PRESETS = [
    { id: "email-taken", label: "E-mail d\xE9j\xE0 utilis\xE9", message: "Cette adresse e-mail est d\xE9j\xE0 utilis\xE9e.", type: "email" },
    { id: "username-taken", label: "Identifiant d\xE9j\xE0 utilis\xE9", message: "Ce nom d\u2019utilisateur est d\xE9j\xE0 utilis\xE9.", name: /user|login/i },
    { id: "phone-taken", label: "T\xE9l\xE9phone d\xE9j\xE0 associ\xE9", message: "Ce num\xE9ro est d\xE9j\xE0 associ\xE9 \xE0 un compte.", type: "tel" },
    { id: "password-rejected", label: "Mot de passe refus\xE9", message: "Ce mot de passe n\u2019est pas accept\xE9.", type: "password" },
    { id: "file-rejected", label: "Fichier refus\xE9", message: "Ce fichier n\u2019est pas accept\xE9.", type: "file" },
    { id: "url-taken", label: "Adresse d\xE9j\xE0 enregistr\xE9e", message: "Cette adresse est d\xE9j\xE0 enregistr\xE9e.", type: "url" },
    { id: "date-rejected", label: "Date refus\xE9e", message: "Cette date n\u2019est pas accept\xE9e.", type: "date" },
    { id: "number-rejected", label: "Nombre refus\xE9", message: "Ce nombre n\u2019est pas accept\xE9.", type: "number" },
    { id: "server", label: "Erreur g\xE9n\xE9rale", message: "Une erreur est survenue. R\xE9essayez dans un instant.", global: true }
  ];
  function presetById(id) {
    return EXTERNAL_ERROR_PRESETS.find((preset) => preset.id === id);
  }
  function errorCheckbox(preset) {
    return {
      type: "field",
      inputType: "checkbox",
      name: preset.id,
      label: preset.label,
      checkboxLabel: preset.label,
      hideLabel: true
    };
  }
  function errorPresetRows() {
    const rows = [];
    for (let index = 0; index < EXTERNAL_ERROR_PRESETS.length; index += 3) {
      rows.push({
        type: "row",
        class: "jdf-nowrap",
        fields: EXTERNAL_ERROR_PRESETS.slice(index, index + 3).map(errorCheckbox)
      });
    }
    return rows;
  }
  function selectedErrorPresets(form) {
    if (!form) return [];
    return [...form.querySelectorAll('input[type="checkbox"]:checked')].flatMap((input) => {
      if (!(input instanceof HTMLInputElement)) return [];
      const preset = presetById(input.name);
      return preset ? [preset] : [];
    });
  }
  function firstMatchingControl(form, preset) {
    return [...form.elements].find((element) => {
      if (!(element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement)) return false;
      if (!element.name || element.disabled) return false;
      if (preset.type) return element.type === preset.type;
      if (preset.name) return preset.name.test(element.name);
      return false;
    });
  }
  function errorsFromPresets(form, presets) {
    const fields2 = {};
    const formMessages = [];
    for (const preset of presets) {
      if (preset.global) {
        formMessages.push(preset.message);
        continue;
      }
      const control = firstMatchingControl(form, preset);
      if (control) writeOwn(fields2, control.name, preset.message);
      else formMessages.push(preset.message);
    }
    return { form: formMessages, fields: fields2 };
  }
  function syncPreviewErrors(view, { focus = false } = {}) {
    const form = view.preview.querySelector(".jdf-form");
    if (!(form instanceof HTMLFormElement)) return;
    setFormErrors(form, errorsFromPresets(form, selectedErrorPresets(view.errorForm)));
    if (view.checkBuiltIn) validateForm(form, { focus });
    paintResetButtons(view);
  }
  function checkPreview(view) {
    view.checkBuiltIn = true;
    syncPreviewErrors(view, { focus: true });
    paintResetButtons(view);
  }
  var VALUE_BUTTONS = /* @__PURE__ */ new Set(["button", "submit", "reset", "image"]);
  function nodeHasValue(node) {
    if (node.type === "repeater") return nodesHaveValue(node.form?.fields);
    if (node.type === "row" || node.type === "block" || node.type === "fieldset") return nodesHaveValue(node.fields);
    if (node.type && node.type !== "field") return false;
    if (node.inputType != null && VALUE_BUTTONS.has(node.inputType)) return false;
    if (node.value != null && String(node.value) !== "") return true;
    if (node.checked) return true;
    return (node.options || []).some((option) => option.selected || option.checked);
  }
  function nodesHaveValue(fields2) {
    return (fields2 || []).some(nodeHasValue);
  }
  function previewHasValue(view) {
    const form = view.preview.querySelector(".jdf-form");
    if (!(form instanceof HTMLFormElement)) return false;
    return [...form.elements].some((element) => {
      if (!(element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement)) return false;
      if (!element.name || VALUE_BUTTONS.has(element.type)) return false;
      if (element instanceof HTMLSelectElement && element.type === "select-multiple") return element.selectedOptions.length > 0;
      if (element instanceof HTMLInputElement && (element.type === "checkbox" || element.type === "radio")) return element.checked;
      return element.value !== "";
    });
  }
  function hasConfigData(view) {
    return nodesHaveValue(view.config.fields) || previewHasValue(view);
  }
  function hasVisibleError(view) {
    if (selectedErrorPresets(view.errorForm).length > 0) return true;
    const banner = view.preview.querySelector(".jdf-form [data-form-errors]");
    return banner instanceof HTMLElement && !banner.hidden;
  }
  function paintResetButtons(view) {
    const values = view.container.querySelector("[data-reset-values]");
    const complete = view.container.querySelector("[data-reset-form]");
    if (values instanceof HTMLButtonElement) values.disabled = !view.checkBuiltIn;
    if (complete instanceof HTMLButtonElement) complete.disabled = !(hasConfigData(view) || hasVisibleError(view));
  }
  function clearErrorPresets(form) {
    if (!form) return;
    for (const input of form.querySelectorAll('input[type="checkbox"]')) {
      if (input instanceof HTMLInputElement) input.checked = false;
    }
  }
  function clearStoredValue(node) {
    if (node.type === "repeater") {
      clearStoredValues(node.form?.fields);
      return;
    }
    if (node.type === "row" || node.type === "block" || node.type === "fieldset") {
      clearStoredValues(node.fields);
      return;
    }
    if (node.type && node.type !== "field") return;
    if (node.inputType != null && VALUE_BUTTONS.has(node.inputType)) return;
    delete node.value;
    delete node.checked;
    for (const option of node.options || []) {
      delete option.selected;
      delete option.checked;
    }
  }
  function clearStoredValues(fields2) {
    for (const node of fields2 ?? []) clearStoredValue(node);
  }
  function resetPreview(view, clearValues) {
    view.checkBuiltIn = false;
    if (clearValues) {
      clearErrorPresets(view.errorForm);
      clearStoredValues(view.config.fields);
      view.redraw?.();
    } else {
      mountPreview(view);
    }
    paintResetButtons(view);
  }
  function bindErrorPanel(view) {
    const host = view.container.querySelector("[data-error-presets]");
    if (!(host instanceof HTMLElement)) return () => void 0;
    const form = renderForm(defaultThemeRoot(host), {
      class: "jdf-compact",
      fields: errorPresetRows()
    }, {
      colorScheme: view.colors.colorScheme
    });
    view.errorForm = form;
    const onSubmit = (event) => event.preventDefault();
    const onChange = () => syncPreviewErrors(view);
    const onCheck = () => checkPreview(view);
    const onResetValues = () => resetPreview(view, false);
    const onResetForm = () => resetPreview(view, true);
    const check = view.container.querySelector("[data-check-form]");
    const resetValues = view.container.querySelector("[data-reset-values]");
    const resetFormButton = view.container.querySelector("[data-reset-form]");
    form.addEventListener("submit", onSubmit);
    form.addEventListener("change", onChange);
    check?.addEventListener("click", onCheck);
    resetValues?.addEventListener("click", onResetValues);
    resetFormButton?.addEventListener("click", onResetForm);
    paintResetButtons(view);
    return () => {
      form.removeEventListener("submit", onSubmit);
      form.removeEventListener("change", onChange);
      check?.removeEventListener("click", onCheck);
      resetValues?.removeEventListener("click", onResetValues);
      resetFormButton?.removeEventListener("click", onResetForm);
      destroyForm(form);
      delete view.errorForm;
    };
  }
  function fileName(key, value) {
    if (typeof File !== "undefined" && value instanceof File) return value.name;
    return value;
  }
  function revealTooltip(node) {
    if (node.hideTooltip === true || node.hideLabel === true || node.tooltip) return;
    const help = node.help?.trim();
    if (help) node.tooltip = help;
  }
  function normalizePreview(config) {
    const issues = [];
    const copy = JSON.parse(JSON.stringify(config));
    const visit = (fields2) => {
      if (!fields2) return;
      for (let index = fields2.length - 1; index >= 0; index -= 1) {
        const node = fields2[index];
        if (!node) continue;
        revealTooltip(node);
        if (Array.isArray(node.fields)) visit(node.fields);
        if (node.type === "repeater" && Array.isArray(node.form?.fields)) visit(node.form.fields);
        if (node.type !== "field") continue;
        const label = node.label || node.name || "Champ";
        if (node.inputType === "select" && node.appearance === "dual-list" && !node.multiple) {
          issues.push(`${label} : la double liste n\xE9cessite une s\xE9lection multiple. Affichage natif.`);
          delete node.appearance;
        }
      }
    };
    visit(copy.fields ?? []);
    return { config: copy, issues };
  }
  function mountPreview(view, publicConfig = cloneConfig(publishedConfig(view.config))) {
    view.previewMount?.destroy();
    const normalized = normalizePreview(publicConfig);
    const formOptions = { ...view.options.formOptions };
    if (view.radius === void 0) delete formOptions.radius;
    else formOptions.radius = view.radius;
    const previewForm = renderForm(view.preview, normalized.config, {
      ...formOptions,
      colorScheme: view.colors.colorScheme
    });
    if (normalized.issues.length) {
      const note = document.createElement("p");
      note.dataset.configError = "";
      note.textContent = normalized.issues.join(" ");
      view.preview.prepend(note);
    }
    if (view.colors.themeColorCustom) {
      previewForm.style.setProperty("--jdf-theme-color", view.colors.themeColor);
      previewForm.style.setProperty("--jdf-theme-contrast", view.colors.themeContrast ?? contrastColor(view.colors.themeColor));
      applySemanticPalette(previewForm, view.colors.themeColor);
    }
    if (view.colors.themeTextCustom) previewForm.style.setProperty("--jdf-content-color", view.colors.themeTextColor);
    if (view.colors.tooltipColorCustom) {
      previewForm.style.setProperty("--jdf-tooltip-color", view.colors.tooltipColor);
      previewForm.style.setProperty("--jdf-tooltip-text", contrastColor(view.colors.tooltipColor));
    }
    for (const [property, value] of Object.entries(view.palette)) {
      previewForm.style.setProperty(property, value);
    }
    const refreshFormData = () => {
      view.formData.textContent = JSON.stringify(readForm(previewForm), fileName, 2);
      paintResetButtons(view);
    };
    const onEdit = (event) => {
      const target = event.target;
      if (!previewForm.hasAttribute("data-jdf-writing") && target instanceof Element && view.errorForm) {
        for (const preset of selectedErrorPresets(view.errorForm)) {
          if (preset.global || firstMatchingControl(previewForm, preset) !== target) continue;
          const checkbox = [...view.errorForm.querySelectorAll('input[type="checkbox"]')].find((input) => input instanceof HTMLInputElement && input.name === preset.id);
          if (checkbox instanceof HTMLInputElement) checkbox.checked = false;
        }
      }
      refreshFormData();
    };
    const onSubmitCapture = () => {
      view.checkBuiltIn = true;
      paintResetButtons(view);
    };
    const onSubmit = (event) => event.preventDefault();
    const onClick = (event) => {
      refreshFormData();
      if (clicked(event, "[data-repeatable-field-add], [data-repeatable-field-remove], [data-repeater-add], [data-repeater-remove]")) {
        syncPreviewErrors(view);
      }
    };
    previewForm.addEventListener("submit", onSubmitCapture, true);
    previewForm.addEventListener("submit", onSubmit);
    previewForm.addEventListener("input", onEdit);
    previewForm.addEventListener("change", onEdit);
    previewForm.addEventListener("click", onClick);
    let active = true;
    view.previewMount = {
      destroy() {
        if (!active) return;
        active = false;
        previewForm.removeEventListener("submit", onSubmitCapture, true);
        previewForm.removeEventListener("submit", onSubmit);
        previewForm.removeEventListener("input", onEdit);
        previewForm.removeEventListener("change", onEdit);
        previewForm.removeEventListener("click", onClick);
        destroyForm(previewForm);
      }
    };
    refreshFormData();
    syncPreviewErrors(view);
  }

  // src/index.ts
  var instanceNumber = 0;
  function renderBuilder(view) {
    const publicConfig = cloneConfig(publishedConfig(view.config));
    view.builder.innerHTML = renderRoot(view.config);
    const previewName = view.container.querySelector("[data-preview-name]");
    if (previewName) previewName.textContent = view.config.name;
    view.output.textContent = JSON.stringify(publicConfig, null, 2);
    mountPreview(view, publicConfig);
    view.refreshPalette?.();
    view.container.dispatchEvent(new CustomEvent("formbuilder:change", { detail: publicConfig }));
  }
  function createFormBuilder(container, initialConfig = {}, options = {}) {
    if (options.formOptions?.radius !== void 0 && !isValidRadius(options.formOptions.radius)) {
      throw new TypeError(`Invalid CSS radius: ${options.formOptions.radius}`);
    }
    const uid = `jdfb-${++instanceNumber}`;
    let idNumber = 1;
    const nextNodeId = () => `${uid}-n${idNumber++}`;
    const colorScheme = normalizeColorScheme(options.colorScheme ?? options.formOptions?.colorScheme);
    const colors = {
      themeColor: hexColor(options.themeColor, "#ffffff"),
      themeTextColor: hexColor(options.themeTextColor, "#000000"),
      tooltipColor: hexColor(options.tooltipColor, "#0969da"),
      themeColorCustom: explicitColor(options.themeColor),
      themeTextCustom: explicitColor(options.themeTextColor),
      tooltipColorCustom: explicitColor(options.tooltipColor),
      colorScheme
    };
    const config = cloneConfig({ name: "Formulaire", fields: [], ...initialConfig });
    addIds(config.fields, nextNodeId);
    container.innerHTML = builderShell(options, config.name);
    const dialog = container.querySelector("[data-dialog]");
    const editorForm = container.querySelector("[data-editor-form]");
    if (!(dialog instanceof HTMLDialogElement) || !(editorForm instanceof HTMLFormElement)) {
      throw new TypeError("Missing builder dialog");
    }
    const view = {
      config,
      options,
      colors,
      radius: options.formOptions?.radius,
      palette: {},
      container,
      builder: queryElement(container, "[data-builder]"),
      preview: queryElement(container, "[data-preview]"),
      output: queryElement(container, "[data-json]"),
      formData: queryElement(container, "[data-form-json]"),
      checkBuiltIn: false
    };
    const session = {
      editing: null,
      dialog,
      editorForm,
      editorFields: queryElement(container, "[data-editor-fields]"),
      container
    };
    const render = () => renderBuilder(view);
    view.redraw = render;
    const setRadius = (radius) => {
      if (radius !== void 0 && !isValidRadius(radius)) throw new TypeError(`Invalid CSS radius: ${radius}`);
      view.radius = radius;
      const previewForm = view.preview.querySelector(".jdf-form");
      if (previewForm instanceof HTMLElement) {
        if (radius === void 0) previewForm.style.removeProperty("--jdf-custom-radius");
        else previewForm.style.setProperty("--jdf-custom-radius", radius);
      }
      const input = view.container.querySelector("[data-theme-select]")?.shadowRoot?.querySelector('input[name="radius"]');
      if (input instanceof HTMLInputElement) {
        input.value = radius ?? "";
        input.setCustomValidity("");
      }
      options.onRadiusChange?.(radius);
      container.dispatchEvent(new CustomEvent("formbuilder:radiuschange", { detail: radius ?? null }));
    };
    const api2 = {
      config,
      findNode: (id) => findNode(id, config.fields),
      getList: (owner) => getList(config, owner),
      removeNode: (id) => removeNode(id, config.fields),
      render,
      nextNodeId,
      setBorderClass: (enabled) => setBorderClass(config, render, enabled),
      setSizeClass: (size) => setSizeClass(config, render, size),
      setRadius,
      setLabelsVisible: (visible) => setLabelsVisible(config, render, visible),
      setHelpVisible: (visible) => setHelpVisible(config, render, visible),
      setTooltipsVisible: (visible) => setTooltipsVisible(config, render, visible),
      setInputsDisabled: (enabled) => setInputFlag(config, render, "disabled", enabled),
      setInputsRequired: (enabled) => setInputFlag(config, render, "required", enabled),
      setClearable: (enabled) => setInputFlag(config, render, "clearable", enabled),
      setRepeatable: (enabled) => setRepeatable(config, render, enabled),
      setFieldPeriod: (enabled) => setFieldPeriod(config, render, enabled),
      setUnicodeServices: (enabled) => setUnicodeServices(config, render, enabled)
    };
    const cleanups = [
      bindEditor(view, session, api2),
      bindDrag(view.builder, api2),
      bindThemeBar(view, api2),
      bindErrorPanel(view)
    ];
    view.checkBuiltIn = false;
    render();
    let destroyed = false;
    return {
      getConfig() {
        return cloneConfig(publishedConfig(config));
      },
      getRadius: () => view.radius,
      getPalette: () => ({ ...view.palette }),
      setRadius,
      destroy() {
        if (destroyed) return;
        destroyed = true;
        for (const cleanup of cleanups) cleanup();
        view.previewMount?.destroy();
        container.innerHTML = "";
      }
    };
  }
  return __toCommonJS(index_exports);
})();
