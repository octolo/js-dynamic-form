import type { FieldPeriod, FormConfig, FormNode } from "@octolo/js-dynamic-form";
import type { EditableConfig, EditableNode, EditableOption } from "./types.ts";

const OPTIONAL_FIELD_PROPERTIES = [
  "value", "pattern", "min", "max", "step", "minLength", "maxLength",
  "rows", "accept", "src", "alt", "checkboxLabel",
  "url", "listPath", "valuePath", "displayPath", "hintPath", "searchParam",
  "resultsPath", "debounce", "limit", "searchLabel", "detailsLabel",
  "attributionLabel", "attributionUrl",
  "dropLabel", "browseLabel",
  "previewLines", "moreLabel", "lessLabel", "emptyLabel",
  "availableLabel", "selectedLabel", "availableSearchLabel", "selectedSearchLabel",
  "addAllLabel", "removeAllLabel"
];

export function fieldText(data: FormData, name: string): string {
  const value = data.get(name);
  if (typeof value !== "string") throw new TypeError(`Missing ${name}`);
  return value.trim();
}

export function readOwn(object: object | null | undefined, key: string): unknown {
  if (!object || typeof key !== "string") return undefined;
  return Object.getOwnPropertyDescriptor(object, key)?.value;
}

export function writeOwn(object: object | null | undefined, key: string, value: unknown) {
  Object.defineProperty(object, key, {
    value,
    writable: true,
    enumerable: true,
    configurable: true
  });
}

export function cloneConfig<T>(config: T): T {
  const copy: unknown = JSON.parse(JSON.stringify(config));
  return copy as T;
}

export function presentation(node: EditableNode) {
  return {
    ...(node.class ? { class: node.class } : {}),
    ...(node.style ? { style: node.style } : {}),
    ...(node.radius ? { radius: node.radius } : {}),
    ...(node.borderWidth ? { borderWidth: node.borderWidth } : {})
  };
}

export function tooltipProps(node: EditableNode) {
  const delay = node.tooltipDelay;
  const parsed = delay === undefined ? undefined : Number(delay);
  return {
    ...(node.tooltip ? { tooltip: node.tooltip } : {}),
    ...(node.tooltipColor ? { tooltipColor: node.tooltipColor } : {}),
    ...(parsed !== undefined && Number.isFinite(parsed) && parsed >= 0 ? { tooltipDelay: parsed } : {}),
    ...(node.hideTooltip ? { hideTooltip: true } : {})
  };
}

export function repeaterOptions(node: EditableNode) {
  return {
    ...(node.hideLabel ? { hideLabel: true } : {}),
    ...(node.minItems !== undefined ? { minItems: node.minItems } : {}),
    ...(node.maxItems !== undefined ? { maxItems: node.maxItems } : {}),
    ...(node.addLabel ? { addLabel: node.addLabel } : {}),
    ...(node.removeLabel ? { removeLabel: node.removeLabel } : {})
  };
}

export function optionalValue(data: FormData, name: string) {
  const value = String(data.get(name) || "").trim();
  return value || undefined;
}

function assignPixelLength(node: EditableNode, data: FormData, name: "radius" | "borderWidth") {
  const raw = String(data.get(name) ?? "").trim();
  if (!raw) {
    Reflect.deleteProperty(node, name);
    return;
  }
  const pixels = Number(raw);
  if (!Number.isFinite(pixels) || pixels < 0) {
    throw new TypeError(`Invalid ${name}: ${raw}`);
  }
  writeOwn(node, name, `${pixels}px`);
}

export function assignPresentation(node: EditableNode, data: FormData) {
  for (const property of ["class", "style"]) {
    const value = optionalValue(data, property);
    if (value === undefined) Reflect.deleteProperty(node, property);
    else writeOwn(node, property, value);
  }
  assignPixelLength(node, data, "radius");
  assignPixelLength(node, data, "borderWidth");
}

export function assignTooltip(node: EditableNode, data: FormData) {
  for (const property of ["tooltip", "tooltipColor"] as const) {
    const value = optionalValue(data, property);
    if (value === undefined) Reflect.deleteProperty(node, property);
    else writeOwn(node, property, value);
  }
  const delay = optionalValue(data, "tooltipDelay");
  if (delay === undefined) Reflect.deleteProperty(node, "tooltipDelay");
  else writeOwn(node, "tooltipDelay", Number(delay));
}

export function childFields(node: EditableNode): EditableNode[] | undefined {
  if (node.type === "repeater") return node.form?.fields;
  return node.fields;
}

export function addIds(fields: EditableNode[] | undefined, nextNodeId: () => string) {
  if (!fields) return;
  for (const node of fields) {
    node._id = nextNodeId();
    const children = childFields(node);
    if (children) addIds(children, nextNodeId);
  }
}

export function findNode(id: string | null | undefined, fields: EditableNode[] | undefined): EditableNode | null {
  if (!id || !fields) return null;
  for (const node of fields) {
    if (node._id === id) return node;
    const children = childFields(node);
    if (!children) continue;
    const found = findNode(id, children);
    if (found) return found;
  }
  return null;
}

export function getList(config: EditableConfig, owner: string | null | undefined): EditableNode[] {
  if (owner === "root") return config.fields;
  const node = findNode(owner, config.fields);
  const list = node?.type === "repeater" ? node.form?.fields : node?.fields;
  if (!list) throw new TypeError("Missing list");
  return list;
}

export function canOwnChildren(node: EditableNode | null | undefined) {
  return Boolean(node && node.type !== "field" && node.type !== "separator");
}

export function listOwner(config: EditableConfig, id: string | null | undefined): string | null {
  if (!id) return null;
  const walk = (fields: EditableNode[] | undefined, owner: string): string | null => {
    for (const node of fields ?? []) {
      if (node._id === id) return owner;
      const found = walk(childFields(node), node._id ?? "");
      if (found) return found;
    }
    return null;
  };
  return walk(config.fields, "root");
}

export function insertNode(list: EditableNode[], node: EditableNode, afterId?: string | null) {
  if (!afterId) {
    list.push(node);
    return;
  }
  const index = list.findIndex(item => item._id === afterId);
  if (index < 0) list.push(node);
  else list.splice(index + 1, 0, node);
}

function findLocation(id: string | null | undefined, fields: EditableNode[] | undefined): { list: EditableNode[]; index: number } | null {
  if (!id || !fields) return null;
  const index = fields.findIndex(node => node._id === id);
  if (index >= 0) return { list: fields, index };
  for (const node of fields) {
    const found = findLocation(id, childFields(node));
    if (found) return found;
  }
  return null;
}

export function moveNode(id: string | null | undefined, fields: EditableNode[], direction: -1 | 1) {
  const found = findLocation(id, fields);
  if (!found) return false;
  const target = found.index + direction;
  if (target < 0 || target >= found.list.length) return false;
  const current = found.list[found.index];
  const swap = found.list[target];
  if (!current || !swap) return false;
  found.list[found.index] = swap;
  found.list[target] = current;
  return true;
}

export function removeNode(id: string | null | undefined, fields: EditableNode[] | undefined): EditableNode | null {
  if (!id || !fields) return null;
  const index = fields.findIndex(node => node._id === id);
  if (index >= 0) return fields.splice(index, 1)[0] ?? null;
  for (const node of fields) {
    const children = childFields(node);
    if (!children) continue;
    const found = removeNode(id, children);
    if (found) return found;
  }
  return null;
}

export function conditionProps(node: EditableNode) {
  return node.visibleWhen ? { visibleWhen: node.visibleWhen } : {};
}

export function publishedConfig(config: EditableConfig): FormConfig {
  return {
    name: config.name,
    ...(config.messages ? { messages: config.messages } : {}),
    ...(config.labels ? { labels: config.labels } : {}),
    fields: cleanNodes(config.fields)
  };
}

export function cleanRepeater(node: EditableNode): FormNode {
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
      ...(node.form.name ? { name: node.form.name } : {}),
      ...(node.form.messages ? { messages: node.form.messages } : {}),
      ...(node.form.labels ? { labels: node.form.labels } : {}),
      fields: cleanNodes(node.form.fields)
    }
  } as FormNode;
}

export function cleanRow(node: EditableNode) {
  return {
    type: "row",
    ...(node.label ? { label: node.label } : {}),
    ...tooltipProps(node),
    ...presentation(node),
    ...conditionProps(node),
    fields: cleanNodes(node.fields)
  };
}

export function cleanBlock(node: EditableNode) {
  return {
    type: "block",
    ...presentation(node),
    ...conditionProps(node),
    fields: cleanNodes(node.fields)
  };
}

export function cleanColumns(node: EditableNode): FormNode {
  const columns = node.columns;
  if (typeof columns !== "number" || !Number.isSafeInteger(columns) || columns < 1) {
    throw new TypeError("columns must be a positive safe integer");
  }
  return {
    type: "columns",
    columns,
    ...presentation(node),
    ...conditionProps(node),
    fields: cleanNodes(node.fields)
  };
}

export function cleanFieldset(node: EditableNode) {
  return {
    type: "fieldset",
    ...(node.legend ? { legend: node.legend } : {}),
    ...tooltipProps(node),
    ...presentation(node),
    ...conditionProps(node),
    fields: cleanNodes(node.fields)
  };
}

export function cleanSeparator(node: EditableNode) {
  return {
    type: "separator",
    ...(node.label ? { label: node.label } : {}),
    ...(node.align === "left" || node.align === "right" ? { align: node.align } : {}),
    ...tooltipProps(node),
    ...presentation(node),
    ...conditionProps(node)
  };
}


export const COMMON_FIELD_KEYS = new Set([
  "type", "inputType", "name", "widget", "label", "help", "placeholder", "required", "disabled", "readonly", "clearable",
  "hideLabel", "hideHelp", "hideTooltip", "messages", "repeatable", "valueKey", "services", "period", "minItems", "maxItems",
  "addLabel", "removeLabel", "value", "class", "style", "radius", "borderWidth", "tooltip", "tooltipColor", "tooltipDelay"
]);

export const TYPE_FIELD_KEYS = {
  text: ["pattern", "minLength", "maxLength", "appearance", "format", "currency", "country", "countries", "freeValue", "options", "length", "mode"],
  email: ["pattern", "minLength", "maxLength"],
  search: ["pattern", "minLength", "maxLength", "appearance", "freeValue", "options"],
  tel: ["pattern", "minLength", "maxLength", "format", "currency", "country", "countries"],
  url: ["pattern", "minLength", "maxLength"],
  password: ["pattern", "minLength", "maxLength", "revealable"],
  number: ["min", "max", "step", "format", "currency"],
  range: ["min", "max", "step"],
  date: ["min", "max", "step"],
  calendar: ["min", "max", "locale", "weekStartsOn"],
  timezone: ["locale"],
  language: ["languages", "flags", "locale"],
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
  selectapi: ["appearance", "tagColor", "freeValue", "limit", "options", "url", "listPath", "valuePath", "displayPath", "hintPath", "optionDisplay", "selectedDisplay", "truncate", "search", "searchParam"],
  address: ["url", "searchParam", "resultsPath", "displayPaths", "mappings", "params", "parts", "minLength", "debounce", "limit", "details", "searchLabel", "detailsLabel", "attributionLabel", "attributionUrl"],
  trigger: ["previewLines", "moreLabel", "lessLabel", "emptyLabel"],
  button: [],
  submit: [],
  reset: [],
  image: ["src", "alt"]
};

export const KNOWN_FIELD_KEYS = new Set([...COMMON_FIELD_KEYS, ...Object.values(TYPE_FIELD_KEYS).flat()]);

export function cleanField(node: EditableNode) {
  const field = { ...node };
  Reflect.deleteProperty(field, "_id");
  const specific = Object.hasOwn(TYPE_FIELD_KEYS, node.inputType ?? "")
    ? TYPE_FIELD_KEYS[node.inputType as keyof typeof TYPE_FIELD_KEYS]
    : [];
  const allowed = new Set<string>([...COMMON_FIELD_KEYS, ...specific]);
  for (const key of Object.keys(field)) {
    if (!KNOWN_FIELD_KEYS.has(key) || allowed.has(key)) continue;
    Reflect.deleteProperty(field, key);
  }
  if (node.inputType === "date-range" || node.inputType === "time-range" || node.inputType === "datetime-range") {
    Reflect.deleteProperty(field, "period");
  }
  return field;
}

export function cleanNode(node: EditableNode): FormNode {
  const clean = readOwn(nodeCleaners, node.type);
  if (typeof clean === "function") return (clean as (node: EditableNode) => FormNode)(node);
  return cleanField(node) as FormNode;
}

export function cleanNodes(fields: EditableNode[] | undefined): FormNode[] {
  return (fields ?? []).map(node => cleanNode(node));
}

export const nodeCleaners = {
  repeater: cleanRepeater,
  row: cleanRow,
  block: cleanBlock,
  columns: cleanColumns,
  fieldset: cleanFieldset,
  separator: cleanSeparator
};

export function assignOptional(node: EditableNode, data: FormData, properties: readonly string[]) {
  for (const property of properties) {
    const value = optionalValue(data, property);
    if (value === undefined) Reflect.deleteProperty(node, property);
    else writeOwn(node, property, value);
  }
}

function clearRepeatable(node: EditableNode): void {
  delete node.minItems;
  delete node.maxItems;
  delete node.valueKey;
  delete node.services;
  if (node.appearance !== "dual-list" && node.appearance !== "dropzone" && node.appearance !== "tags") {
    delete node.addLabel;
    delete node.removeLabel;
  }
  if (node.appearance === "tags") delete node.addLabel;
}

export function saveRepeatable(node: EditableNode, data: FormData) {
  if (!node.repeatable) {
    clearRepeatable(node);
    return;
  }
  node.minItems = Number.parseInt(String(data.get("minItems") || ""), 10) || 0;
  const maxItems = optionalValue(data, "maxItems");
  if (maxItems === undefined) delete node.maxItems;
  else node.maxItems = Number.parseInt(maxItems, 10);
  node.addLabel = optionalValue(data, "addLabel") || "Ajouter";
  node.removeLabel = optionalValue(data, "removeLabel") || "Supprimer";
  node.valueKey = optionalValue(data, "valueKey") || "value";
  const services = optionalJson(data, "services");
  if (services === undefined) delete node.services;
  else if (Array.isArray(services)) node.services = services as NonNullable<EditableNode["services"]>;
  else throw new TypeError("Services must be an array");
}

export function optionFromLine(line: string, inputType: string): EditableOption {
  const [rawValue = "", label, selected] = line.split("|");
  const value = rawValue.trim();
  const option: EditableOption = { value, label: (label || value).trim() };
  if (selected?.trim().toLowerCase() !== "selected") return option;
  if (inputType === "select" || inputType === "selectapi" || inputType === "text" || inputType === "search") option.selected = true;
  else option.checked = true;
  return option;
}

export function parseOptions(node: EditableNode, data: FormData) {
  delete node.options;
  const tags = node.inputType === "selectapi" && node.appearance === "tags";
  const autocomplete = (node.inputType === "text" || node.inputType === "search") && node.appearance === "autocomplete";
  if (node.inputType !== "select" && node.inputType !== "radio" && !tags && !autocomplete) return;
  const lines = String(data.get("options") || "").split("\n");
  const options = lines.map(line => line.trim()).filter(Boolean).map(line => optionFromLine(line, node.inputType ?? ""));
  if (tags && !options.length) return;
  node.options = options;
  if (autocomplete && (node.value == null || node.value === "")) {
    const selected = options.find(option => option.selected);
    if (selected) node.value = String(selected.value);
  }
}

export function savePasswordFlag(node: EditableNode, data: FormData) {
  if (node.inputType === "password") node.revealable = data.has("revealable");
  else delete node.revealable;
}

export function saveSearchFlag(node: EditableNode, data: FormData) {
  if (node.inputType === "selectapi" && data.has("search")) node.search = true;
  else delete node.search;
}

export function saveTagValues(node: EditableNode, data: FormData) {
  if (node.inputType !== "selectapi" || node.appearance !== "tags" || !data.has("tagValues")) return;
  const lines = String(data.get("tagValues") || "").split("\n").map(line => line.trim()).filter(Boolean);
  if (lines.length) node.value = lines;
  else delete node.value;
}

const TEXT_FORMATS = new Set(["phone", "currency", "percent", "iban"]);

function saveTextFormat(node: EditableNode, data: FormData): void {
  const unitField = node.inputType === "number";
  const formatted = ((node.inputType === "text" || node.inputType === "tel") && node.appearance !== "autocomplete" && node.appearance !== "otp") || unitField;
  const format = data.get("format");
  const unitFormat = format === "currency" || format === "percent";
  if (formatted && typeof format === "string" && TEXT_FORMATS.has(format) && (!unitField || unitFormat)) node.format = format;
  else delete node.format;
}

function savePhoneCountry(node: EditableNode, data: FormData): void {
  const country = optionalValue(data, "country");
  if (node.format !== "phone" || !country || !/^[a-zA-Z]{2}$/.test(country)) {
    delete node.country;
    return;
  }
  const iso = country.toUpperCase();
  node.country = iso === "UK" ? "GB" : iso;
}

function saveOffered(node: EditableNode, data: FormData, key: "countries" | "languages", offered: boolean): void {
  const codes = offered ? String(data.get(key) ?? "").split(/[\s,]+/).filter(Boolean) : [];
  if (codes.length) node[key] = codes;
  else delete node[key];
}

function saveFlags(node: EditableNode, data: FormData): void {
  if (node.inputType !== "language" || !data.has("flags")) {
    delete node.flags;
    return;
  }
  const countries = [...String(data.get("flagCountries") ?? "").matchAll(/([\w-]+)\s*:\s*([a-z]{2})\b/gi)]
    .map(([, tag = "", country = ""]) => [tag, country.toUpperCase()]);
  node.flags = countries.length ? Object.fromEntries(countries) : true;
}

function saveOtp(node: EditableNode, data: FormData): void {
  if (node.inputType !== "text" || node.appearance !== "otp") {
    delete node.length;
    delete node.mode;
    return;
  }
  const length = optionalValue(data, "otpLength");
  if (length) node.length = Number(length);
  else delete node.length;
  node.mode = data.get("mode") === "text" ? "text" : "numeric";
}

export function saveAdvancedText(node: EditableNode, data: FormData) {
  const textual = node.inputType === "text" || node.inputType === "search" || node.inputType === "tel";
  saveTextFormat(node, data);
  const currency = optionalValue(data, "currency");
  if (node.format === "currency" && currency) node.currency = currency;
  else delete node.currency;
  savePhoneCountry(node, data);
  saveOffered(node, data, "countries", node.format === "phone");
  saveOffered(node, data, "languages", node.inputType === "language");
  saveFlags(node, data);
  if (textual && node.appearance === "autocomplete" && data.has("freeValue")) node.freeValue = true;
  else if (node.inputType !== "selectapi") delete node.freeValue;
  saveOtp(node, data);
}

export function savePeriod(node: EditableNode, data: FormData) {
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
  const period: FieldPeriod = {};
  if (start) period.start = start;
  if (end) period.end = end;
  if (min) period.min = min;
  if (max) period.max = max;
  if (required) period.required = true;
  node.period = period;
}

export function saveDateRange(node: EditableNode, data: FormData) {
  if (node.inputType !== "date-range" && node.inputType !== "time-range" && node.inputType !== "datetime-range") return;
  const start = optionalValue(data, "rangeStart") || null;
  const end = optionalValue(data, "rangeEnd") || null;
  if (start || end) node.value = { start, end };
  else delete node.value;
}

export function saveTagLimit(node: EditableNode, data: FormData) {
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

export function saveTagColor(node: EditableNode, data: FormData) {
  if (node.inputType !== "selectapi" || node.appearance !== "tags") {
    delete node.tagColor;
    return;
  }
  const color = optionalValue(data, "tagColor");
  if (color) node.tagColor = color;
  else delete node.tagColor;
}

export function saveNamedLabel(node: EditableNode, data: FormData, formName: string, property: keyof EditableNode) {
  if (!data.has(formName)) return;
  const value = optionalValue(data, formName);
  if (value) writeOwn(node, property, value);
  else Reflect.deleteProperty(node, property);
}

export function saveButtonLabels(node: EditableNode, data: FormData) {
  if (node.inputType !== "checkbox" || node.appearance !== "button") {
    delete node.stateLabels;
    return;
  }
  const labels: NonNullable<EditableNode["stateLabels"]> = {};
  const active = optionalValue(data, "trueLabel");
  const inactive = optionalValue(data, "falseLabel");
  const neutral = optionalValue(data, "nullLabel");
  if (active) labels.true = active;
  if (inactive) labels.false = inactive;
  if (node.tristate && neutral) labels.null = neutral;
  if (labels.true || labels.false || labels.null) node.stateLabels = labels;
  else delete node.stateLabels;
}

export function saveSwitchColors(node: EditableNode, data: FormData) {
  if (node.inputType !== "checkbox" || (node.appearance !== "switch" && node.appearance !== "button")) {
    delete node.stateColors;
    return;
  }
  const colors: NonNullable<EditableNode["stateColors"]> = {};
  const inactive = optionalValue(data, "falseColor");
  const neutral = optionalValue(data, "nullColor");
  const active = optionalValue(data, "trueColor");
  if (inactive) colors.false = inactive;
  if (node.tristate && neutral) colors.null = neutral;
  if (active) colors.true = active;
  if (colors.true || colors.false || colors.null) node.stateColors = colors;
  else delete node.stateColors;
}

function readStateIcon(data: FormData, state: "true" | "false" | "null") {
  const prefix = `${state}Icon`;
  const iconClass = optionalValue(data, `${prefix}Class`);
  const text = optionalValue(data, `${prefix}Text`);
  if (!iconClass && !text) return undefined;
  return {
    ...(iconClass ? { class: iconClass } : {}),
    ...(text ? { text } : {})
  };
}

export function saveIconConfig(node: EditableNode, data: FormData) {
  if (node.inputType !== "checkbox" || node.appearance !== "icon") {
    delete node.hideCheckboxLabel;
    delete node.stateIcons;
    return;
  }
  node.hideCheckboxLabel = data.has("hideCheckboxLabel");
  const icons: NonNullable<EditableNode["stateIcons"]> = {};
  for (const state of ["true", "false", "null"] as const) {
    if (state === "null" && !node.tristate) continue;
    const icon = readStateIcon(data, state);
    if (icon) icons[state] = icon;
  }
  if (icons.true || icons.false || icons.null) node.stateIcons = icons;
  else delete node.stateIcons;
}

function saveCheckedState(node: EditableNode, data: FormData): void {
  if (node.inputType !== "checkbox" || !node.tristate) {
    node.checked = data.has("checked");
    return;
  }
  const state = data.get("checkedState");
  node.checked = state === "true" ? true : state === "false" ? false : null;
}

export function saveChoiceState(node: EditableNode, data: FormData) {
  const appearance = data.get("appearance");
  if (typeof appearance === "string" && appearance !== "" && appearance !== "native" && appearance !== "checkbox") node.appearance = appearance;
  else delete node.appearance;
  if (node.inputType === "checkbox" && data.has("tristate")) node.tristate = true;
  else delete node.tristate;
  saveCheckedState(node, data);
  if (node.inputType === "file" && node.appearance === "dropzone") node.showFileList = data.has("showFileList");
  else delete node.showFileList;
  if (node.inputType === "select" && node.appearance === "dual-list" && data.has("searchable")) node.searchable = true;
  else delete node.searchable;
}

export function saveActionLabels(node: EditableNode, data: FormData) {
  saveNamedLabel(node, data, "dualAddAllLabel", "addAllLabel");
  saveNamedLabel(node, data, "dualRemoveAllLabel", "removeAllLabel");
  saveNamedLabel(node, data, "fileRemoveLabel", "removeLabel");
}

export function optionalJson(data: FormData, name: string): unknown {
  const value = optionalValue(data, name);
  return value === undefined ? undefined : JSON.parse(value);
}

export function saveAddressConfig(node: EditableNode, data: FormData) {
  const properties = ["displayPaths", "mappings", "params", "parts", "details"] as const;
  if (node.inputType !== "address") {
    for (const property of properties) Reflect.deleteProperty(node, property);
    return;
  }
  const paths = optionalValue(data, "displayPaths");
  if (paths) node.displayPaths = paths.split(",").map(path => path.trim()).filter(Boolean);
  else delete node.displayPaths;
  for (const property of ["mappings", "params", "parts"] as const) {
    const value = optionalJson(data, property);
    if (value === undefined) Reflect.deleteProperty(node, property);
    else writeOwn(node, property, value);
  }
  const initial = optionalJson(data, "value");
  if (initial === undefined) delete node.value;
  else node.value = initial as NonNullable<EditableNode["value"]>;
  const details = data.get("details");
  node.details = details === "expanded" || details === "collapsed" ? details : "after-select";
  saveAddressLimits(node, data);
}

function saveAddressLimits(node: EditableNode, data: FormData): void {
  for (const property of ["minLength", "debounce", "limit"] as const) {
    const value = optionalValue(data, property);
    if (value !== undefined) writeOwn(node, property, Number(value));
  }
}

function saveSelectApiDisplay(node: EditableNode, data: FormData): void {
  if (node.inputType === "selectapi" && data.get("optionDisplay") === "stacked") node.optionDisplay = "stacked";
  else delete node.optionDisplay;
  const selectedDisplay = data.get("selectedDisplay");
  if (node.inputType === "selectapi" && (selectedDisplay === "stacked" || selectedDisplay === "below")) node.selectedDisplay = selectedDisplay;
  else delete node.selectedDisplay;
  const truncate = data.get("truncate");
  if (node.inputType === "selectapi" && (truncate === "all" || truncate === "choice" || truncate === "list")) node.truncate = truncate;
  else delete node.truncate;
}

export function saveField(node: EditableNode, data: FormData) {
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
  saveSelectApiDisplay(node, data);
  saveAdvancedText(node, data);
  saveDateRange(node, data);
  savePeriod(node, data);
  saveRepeatable(node, data);
  saveActionLabels(node, data);
  parseOptions(node, data);
  saveAddressConfig(node, data);
}

export function saveRow(node: EditableNode, data: FormData) {
  node.label = fieldText(data, "label");
  assignTooltip(node, data);
  assignPresentation(node, data);
}

export function saveSeparator(node: EditableNode, data: FormData) {
  const label = fieldText(data, "label");
  if (label) node.label = label;
  else delete node.label;
  const align = data.get("align");
  if (align === "left" || align === "right") node.align = align;
  else delete node.align;
  assignTooltip(node, data);
  assignPresentation(node, data);
}

export function saveBlock(node: EditableNode, data: FormData) {
  assignPresentation(node, data);
}

export function saveColumns(node: EditableNode, data: FormData) {
  const columns = Number(data.get("columns"));
  if (!Number.isSafeInteger(columns) || columns < 1) {
    throw new TypeError("columns must be a positive safe integer");
  }
  node.columns = columns;
  assignPresentation(node, data);
}

export function saveFieldset(node: EditableNode, data: FormData) {
  node.legend = fieldText(data, "legend");
  assignTooltip(node, data);
  assignPresentation(node, data);
}

export function saveRepeater(node: EditableNode, data: FormData) {
  node.label = fieldText(data, "label");
  node.name = fieldText(data, "name");
  if (!node.form) throw new TypeError("Missing repeater form");
  node.form.name = fieldText(data, "itemName");
  node.hideLabel = data.has("hideLabel");
  node.minItems = Number.parseInt(String(data.get("minItems") || ""), 10) || 0;
  const maxItems = optionalValue(data, "maxItems");
  if (maxItems === undefined) delete node.maxItems;
  else node.maxItems = Number.parseInt(maxItems, 10);
  node.addLabel = optionalValue(data, "addLabel") || "Ajouter";
  node.removeLabel = optionalValue(data, "removeLabel") || "Supprimer";
  assignTooltip(node, data);
  assignPresentation(node, data);
}

export const nodeSavers = {
  field: saveField,
  row: saveRow,
  separator: saveSeparator,
  block: saveBlock,
  columns: saveColumns,
  fieldset: saveFieldset,
  repeater: saveRepeater
};
