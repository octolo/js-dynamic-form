import type {
  BlockConfig,
  CheckboxIcon,
  FieldConfig,
  FieldOption,
  FieldService,
  FieldView,
  FieldsetConfig,
  FormConfig,
  FormNode,
  FormOptions,
  FormTemplates,
  NodeView,
  RepeaterConfig,
  RowConfig,
  SeparatorConfig,
  StyleConfig,
  TemplateContext,
  TemplateFunction
} from "./types.ts";
import { globalTemplates, globalWidgets } from "./config.ts";
import { attribute, flag, optionalAttribute, present, safeResourceUrl } from "./html.ts";
import { MESSAGE_KEYS, messageAttributeName } from "./messages.ts";
import { isTagsField, selectApiControl } from "./select-api.ts";
import { plainText, triggerLabel, triggerPreviewLines } from "./trigger-field.ts";
import { escapeHtml, readOwn } from "./text.ts";
import { labelledText, shownLabel } from "./tooltips.ts";
import { fieldWidgetName, initialCheckboxState, widgetFor } from "./widgets.ts";

function positiveInteger(value: unknown, fallback: number): number;
function positiveInteger(value: unknown, fallback: null): number | null;
function positiveInteger(value: unknown, fallback: number | null): number | null {
  const number = Number.parseInt(String(value), 10);
  return Number.isFinite(number) && number >= 0 ? number : fallback;
}

interface WideContext {
  field?: FieldView;
  type?: string;
  name?: string;
  label?: string;
  help?: string;
  attributes?: string;
  options?: string | FieldOption[];
  value?: string | number;
  escapeHtml?: (value: unknown) => string;
  node?: NodeView;
  content?: string;
  control?: string;
  widget?: string;
  initialState?: string;
  widgetField?: number;
}

type WideTemplate = (context: WideContext) => string;

interface WideTemplates {
  input?: WideTemplate;
  password?: WideTemplate;
  textarea?: WideTemplate;
  select?: WideTemplate;
  selectapi?: WideTemplate;
  radio?: WideTemplate;
  trigger?: WideTemplate;
  row?: WideTemplate;
  field?: WideTemplate;
  fieldTypes?: Partial<Record<string, WideTemplate>>;
}

interface ControlMarkup {
  attributes: string;
  options?: string | FieldOption[];
}

interface RenderSession {
  widgetFields: FieldConfig[];
}

interface RenderedForm {
  html: string;
  widgetFields: FieldConfig[];
}

interface FieldRendering {
  context: TemplateContext;
  control: string;
  local: FormTemplates;
  widget: string;
  initialState: string;
  widgetField?: number;
}



function isTemplate(value: unknown): value is TemplateFunction {
  return typeof value === "function";
}

function pickTemplate(fallback: TemplateFunction, ...candidates: unknown[]): TemplateFunction {
  for (const candidate of candidates) {
    if (isTemplate(candidate)) return candidate;
  }
  return fallback;
}


function renderNodes(nodes: readonly FormNode[] | undefined, templates: FormOptions, session: RenderSession): string {
  return (nodes ?? []).map(node => renderNode(node, templates, session)).join("");
}

function separatorClass(node: SeparatorConfig): string {
  if (node.label && node.align === "left") return "jdf-separator jdf-separator-left";
  if (node.label && node.align === "right") return "jdf-separator jdf-separator-right";
  return "jdf-separator";
}

function renderSeparator(node: SeparatorConfig): string {
  const title = node.label ? `<span class="jdf-separator-title">${labelledText(node.label, node)}</span>` : "";
  return `<div${elementAttributes(node, separatorClass(node))} data-separator role="separator">${title}</div>`;
}

function renderRow(node: RowConfig, templates: FormOptions, session: RenderSession): string {
  const content = renderNodes(node.fields, templates, session);
  const local = localTemplates(templates);
  const template = pickTemplate(builtInRow, readOwn(local, "row"), readOwn(globalTemplates, "row"));
  return template({ node, content });
}

function renderBlock(node: BlockConfig, templates: FormOptions, session: RenderSession): string {
  return `<div${elementAttributes(node, "jdf-block")} data-block>${renderNodes(node.fields, templates, session)}</div>`;
}

function renderFieldset(node: FieldsetConfig, templates: FormOptions, session: RenderSession): string {
  return `<fieldset><legend>${labelledText(node.legend, node)}</legend>${renderNodes(node.fields, templates, session)}</fieldset>`;
}

function renderNode(node: FormNode | null | undefined, templates: FormOptions, session: RenderSession): string {
  if (!node) return "";
  switch (node.type) {
    case "separator": return renderSeparator(node);
    case "field": return renderField(node, templates, session);
    case "row": return renderRow(node, templates, session);
    case "block": return renderBlock(node, templates, session);
    case "fieldset": return renderFieldset(node, templates, session);
    case "repeater": return renderRepeater(node, templates, session);
    default: return "";
  }
}

function localTemplates(options: FormOptions | undefined): FormTemplates {
  return options?.templates ?? {};
}

function resolveControlTemplate(type: string, local: FormTemplates): TemplateFunction {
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

function resolveFieldTemplate(type: string, local: FormTemplates): TemplateFunction {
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

function cssText(style: StyleConfig | undefined): string {
  if (!style) return "";
  if (typeof style === "string") return style.trim();
  return Object.entries(style)
    .filter(([property, value]) => /^-{0,2}[A-Za-z][A-Za-z0-9-]*$/.test(property) && value != null && value !== "")
    .map(([property, value]) => `${property}: ${String(value).replace(/[;<>]/g, "")}`)
    .join("; ");
}

function colorSchemeAttribute(value: unknown): string {
  const scheme = value === "light" || value === "dark" ? value : "auto";
  return ` data-jdf-color-scheme="${scheme}"`;
}

function elementAttributes(node: NodeView | null | undefined, className = ""): string {
  const classes = [className, node?.class].filter(Boolean).join(" ");
  const classAttr = classes ? ` class="${escapeHtml(classes)}"` : "";
  const style = cssText(node?.style);
  const styleAttr = style ? ` style="${escapeHtml(style)}"` : "";
  return `${classAttr}${styleAttr}`;
}

const builtInInput: TemplateFunction = ({ type, attributes }) => `<input type="${escapeHtml(type)}"${attributes}>`;
function widgetHost({ widget, initialState, widgetField }: { widget?: string | undefined; initialState?: string | undefined; widgetField?: number | undefined }): string {
  const widgetAttr = widget ? ` data-widget="${escapeHtml(widget)}"` : "";
  const fieldAttr = widget && widgetField != null ? ` data-widget-field="${widgetField}"` : "";
  const stateAttr = initialState ? ` data-initial-state="${escapeHtml(initialState)}"` : "";
  return `${widgetAttr}${fieldAttr}${stateAttr}`;
}

function isActionInput(type: string | undefined): boolean {
  return type === "button" || type === "submit" || type === "reset" || type === "image";
}

const builtInField: WideTemplate = ({ field, name, label, control, help, widget, initialState, widgetField }) => {
  const valueKey = field?.services?.length ? ` data-value-key="${escapeHtml(field.valueKey || "value")}"` : "";
  const host = `<div${elementAttributes(field)} data-field="${name}"${valueKey}${widgetHost({ widget, initialState, widgetField })}>`;
  const note = help ?? "";
  if (field?.services?.length) return `${host}${control}${note}</div>`;
  const text = field?.hideLabel ? "" : shownLabel(field, label ?? "");
  if (isActionInput(field?.inputType)) {
    if (!text) return `${host}<label>${control}</label>${note}</div>`;
    return `${host}<span class="jdf-field-label">${text}</span>${note}${control}</div>`;
  }
  return `${host}<label>${text}${note}${control}</label></div>`;
};
const builtInRow: TemplateFunction = ({ node, content }) => {
  const rowLabel = node && "label" in node && typeof node.label === "string" ? node.label : "";
  const label = rowLabel ? `<span class="jdf-row-label">${labelledText(rowLabel, node)}</span>` : "";
  return `<div${elementAttributes(node, "jdf-row")} data-row>${label}<div class="jdf-row-fields" data-row-fields>${content ?? ""}</div></div>`;
};

const builtInTemplates: WideTemplates = {
  input: builtInInput as WideTemplate,
  password: ({ field, attributes }) => field?.revealable
    ? `<span class="jdf-password-control jdf-control-frame"><input type="password"${attributes}><button class="jdf-password-toggle" type="button" data-password-toggle aria-label="Afficher le mot de passe" aria-pressed="false"><span class="jdf-password-show" aria-hidden="true">👁</span><span class="jdf-password-hide" aria-hidden="true">🙈</span></button></span>`
    : `<input type="password"${attributes}>`,
  textarea: ({ attributes, value }) => `<textarea${attributes}>${escapeHtml(value || "")}</textarea>`,
  select: ({ attributes, options }) => `<select${attributes}>${options}</select>`,
  selectapi: selectApiControl,
  radio: ({ attributes, options }) => Array.isArray(options) ? options.map((option) =>
    `<label class="jdf-radio-option"><input type="radio"${attributes} value="${escapeHtml(option.value)}"${option.checked ? " checked" : ""}><span>${escapeHtml(option.label)}</span></label>`
  ).join("") : "",
  trigger: ({ attributes, label }) => {
    const named = attributes?.includes("aria-label=") || !label ? "" : ` aria-label="${label}"`;
    return `<input class="jdf-trigger-value jdf-visually-hidden" type="text" data-trigger-value tabindex="-1" autocomplete="off"${named}${attributes ?? ""}>`;
  },
  row: builtInRow as WideTemplate,
  field: builtInField as WideTemplate,
  fieldTypes: {
    checkbox: ({ field, name, label, control, help, widget, initialState, widgetField }) => {
      const legend = field?.hideLabel ? "" : `<legend>${shownLabel(field, label ?? "")}</legend>`;
      const styledAppearance = field?.appearance === "button" || field?.appearance === "icon";
      const appearance = styledAppearance ? ` data-appearance="${field.appearance}"` : "";
      const helpText = help ?? "";
      const button = field?.appearance === "button";
      const helpInCaption = !legend && !button;
      const beforeControl = legend ? helpText : "";
      const afterControl = !legend && button ? helpText : "";
      return `<fieldset${elementAttributes(field, "jdf-checkbox-group")} data-field="${name}"${appearance}${widgetHost({ widget, initialState, widgetField })}>${legend}${beforeControl}${checkboxOption(field, control ?? "", helpInCaption ? helpText : "")}${afterControl}</fieldset>`;
    },
    radio: ({ field, name, label, control, help, widget, widgetField }) => {
      const legend = field?.hideLabel ? "" : `<legend>${shownLabel(field, label ?? "")}</legend>`;
      const appearance = field?.appearance === "button" ? ` data-appearance="button"` : "";
      return `<fieldset${elementAttributes(field, "jdf-radio-group")} data-field="${name}"${appearance}${widgetHost({ widget, widgetField })}>${legend}${help ?? ""}<div class="jdf-radio-options">${control}</div></fieldset>`;
    },
    selectapi: ({ field, name, label, control, help }) => {
      const title = field?.hideLabel ? "" : `<span class="jdf-field-label">${shownLabel(field, label ?? "")}</span>`;
      return `<div${elementAttributes(field)} data-field="${name}">${title}${help ?? ""}${control}</div>`;
    },
    address: ({ field, name, label, control, help, widget, widgetField }) => {
      const title = field?.hideLabel ? "" : `<span class="jdf-field-label">${shownLabel(field, label ?? "")}</span>`;
      return `<div${elementAttributes(field)} data-field="${name}"${widgetHost({ widget, widgetField })}>${title}${help ?? ""}${control}</div>`;
    },
    trigger: ({ field, name, label, control, help, widget, initialState, widgetField }) => {
      const title = field?.hideLabel ? "" : `<span class="jdf-field-label">${shownLabel(field, label ?? "")}</span>`;
      const servicesLeft = triggerServiceGroup(field, "left");
      const servicesRight = triggerServiceGroup(field, "right");
      const heading = title || servicesLeft || servicesRight
        ? `<div class="jdf-trigger-heading">${servicesLeft}${title}${servicesRight}</div>`
        : "";
      const lines = triggerPreviewLines(field?.previewLines);
      const more = escapeHtml(triggerLabel(field?.moreLabel, "Lire la suite"));
      const less = escapeHtml(triggerLabel(field?.lessLabel, "Réduire"));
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
      const valueKey = field?.services?.length ? ` data-value-key="${escapeHtml(field.valueKey || "value")}"` : "";
      return `<div${elementAttributes(field, "jdf-trigger")} data-field="${name}" data-trigger-field data-preview-lines="${lines}" data-more-label="${more}" data-less-label="${less}"${emptyAttr}${valueKey}${widgetHost({ widget, initialState, widgetField })}><div class="jdf-trigger-frame" style="--jdf-trigger-lines: ${lines}">${heading}${help ?? ""}<button type="button" class="jdf-trigger-open" data-trigger-open${named}${disabled}><span class="jdf-trigger-preview${emptyClass}" data-trigger-preview${emptyState}>${preview}</span></button><button type="button" class="jdf-trigger-more" data-trigger-more hidden aria-expanded="false"${disabled}>${more}</button>${control ?? ""}</div></div>`;
    }
  }
};

function checkboxIcon(state: "true" | "false" | "null", icon: CheckboxIcon | undefined, fallback: string): string {
  const className = ["jdf-checkbox-icon", `jdf-checkbox-icon-${state}`, icon?.class].filter(Boolean).join(" ");
  const text = icon ? (icon.text ?? "") : fallback;
  return `<span class="${escapeHtml(className)}" aria-hidden="true">${escapeHtml(text)}</span>`;
}

function checkboxIcons(field: FieldView): string {
  return `<span class="jdf-checkbox-icons">${checkboxIcon("false", field.stateIcons?.false, "☆")}${checkboxIcon("true", field.stateIcons?.true, "★")}${field.tristate ? checkboxIcon("null", field.stateIcons?.null, "−") : ""}</span>`;
}

function serviceIcon(state: "true" | "false", icon: CheckboxIcon | undefined, fallback: string): string {
  const className = ["jdf-service-icon", `jdf-service-icon-${state}`, icon?.class].filter(Boolean).join(" ");
  const text = icon ? (icon.text ?? "") : fallback;
  return `<span class="${escapeHtml(className)}" aria-hidden="true">${escapeHtml(text)}</span>`;
}

function triggerServiceGroup(field: FieldView | undefined, side: "left" | "right"): string {
  const services = (field?.services ?? []).filter(service => side === "left" ? service.position === "left" : service.position !== "left");
  if (!services.length) return "";
  return `<span class="jdf-trigger-services jdf-trigger-services-${side}">${services.map(serviceMarkup).join("")}</span>`;
}

function serviceMarkup(service: FieldService): string {
  const checked = service.checked ? " checked" : "";
  const exclusive = service.exclusive ? " data-service-exclusive" : "";
  const required = service.required ? " data-service-required" : "";
  const icons = `${serviceIcon("false", service.stateIcons?.false, "○")}${serviceIcon("true", service.stateIcons?.true, "●")}`;
  const title = escapeHtml(service.title);
  const help = escapeHtml(service.help || service.title);
  return `<label class="jdf-field-service" title="${help}"><input type="checkbox" data-field-service="${escapeHtml(service.name)}" aria-label="${title}"${checked}${exclusive}${required}><span class="jdf-service-icons" title="${help}">${icons}</span></label>`;
}

function servicesControl(field: FieldView, control: string, label: string, showLabel: boolean, framed = true, help = ""): string {
  if (!field.services?.length) return control;
  const left = field.services.filter(service => service.position === "left").map(serviceMarkup).join("");
  const right = field.services.filter(service => service.position !== "left").map(serviceMarkup).join("");
  const title = showLabel && !field.hideLabel ? `<span class="jdf-combined-label">${shownLabel(field, label)}</span>` : "";
  const note = showLabel ? help : "";
  const frame = framed ? " jdf-control-frame" : "";
  return `<span class="jdf-combined">${title}${note}<span class="jdf-combined-row${frame}"><span class="jdf-combined-services jdf-combined-services-left">${left}</span><label class="jdf-combined-main">${control}</label><span class="jdf-combined-services jdf-combined-services-right">${right}</span></span></span>`;
}

function switchColorStyle(field: FieldView): string {
  const colors = field.stateColors;
  if (!colors) return "";
  const entries = [
    ["--jdf-switch-false", colors.false],
    ["--jdf-switch-null", colors.null],
    ["--jdf-switch-true", colors.true]
  ].filter((entry): entry is [string, string] => typeof entry[1] === "string" && entry[1].trim() !== "");
  if (!entries.length) return "";
  const style = entries.map(([name, value]) => `${name}: ${value.replace(/[;<>]/g, "")}`).join("; ");
  return attribute("style", style);
}

function checkboxOption(field: FieldView | undefined, control: string, help: string): string {
  const button = field?.appearance === "button";
  const labels = button ? field.stateLabels : undefined;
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

function checkboxCaption(field: FieldView | undefined, label: string | undefined): string {
  const fallback = field?.checkboxLabel || label || "";
  const labels = field?.appearance === "button" ? field.stateLabels : undefined;
  if (!labels) return fallback;
  if (field?.tristate) {
    if (field.checked === true) return labels.true || fallback;
    if (field.checked === false) return labels.false || fallback;
    return labels.null || fallback;
  }
  return field?.checked ? (labels.true || fallback) : (labels.false || fallback);
}


function validateFieldServices(field: FieldView): void {
  if (!field.services?.length) return;
  const valueKey = field.valueKey?.trim() || "value";
  const names = new Set<string>();
  for (const service of field.services) {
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

function renderField(source: FieldConfig, templates: FormOptions, session: RenderSession): string {
  // Widened so input-specific properties can be read without a separate branch per variant.
  const field = source as FieldView;
  validateFieldServices(field);
  if (!field.repeatable) return renderSingleField(field, templates, session);

  const minItems = positiveInteger(field.minItems, 1);
  const parsedMax = field.maxItems === undefined ? null : positiveInteger(field.maxItems, null);
  const maxItems = parsedMax === null ? null : Math.max(minItems, parsedMax);
  const configured = createFieldRendering({ ...field, repeatable: false }, templates, session);
  const emptyField: FieldView = {
    ...field,
    repeatable: false,
    value: "",
    checked: false
  };
  if (field.services) emptyField.services = field.services.map(service => ({ ...service, checked: false }));
  if (field.options) {
    emptyField.options = field.options.map((option) => {
      const copy: FieldOption = { ...option };
      delete copy.selected;
      delete copy.checked;
      return copy;
    });
  }
  const empty = createFieldRendering(emptyField, templates, session);
  const removeLabel = escapeHtml(field.removeLabel || "Remove");

  function renderItem(rendering: FieldRendering): string {
    const itemField = rendering.context.field as FieldView;
    const buttonCheckbox = itemField.inputType === "checkbox" && itemField.appearance === "button";
    const looseCheckbox = itemField.inputType === "checkbox" && !buttonCheckbox;
    const radioGroup = itemField.inputType === "radio";
    const dropzone = itemField.inputType === "file" && itemField.appearance === "dropzone";
    const nativeControl = itemField.inputType === "checkbox"
      ? buttonCheckbox
        ? checkboxOption(itemField, rendering.control, "")
        : `<label class="jdf-checkbox-option">${rendering.control}<span>${escapeHtml(itemField.checkboxLabel || itemField.label)}</span></label>`
      : radioGroup
        ? `<div class="jdf-radio-options">${rendering.control}</div>`
        : rendering.control;
    if (itemField.inputType === "trigger") {
      const fieldTemplate = resolveFieldTemplate("trigger", rendering.local);
      const cardContext: WideContext = {
        ...rendering.context,
        control: rendering.control,
        ...(rendering.widgetField != null ? { widgetField: rendering.widgetField } : {})
      };
      const card = fieldTemplate(cardContext as TemplateContext);
      const remove = `<button type="button" class="jdf-repeatable-corner-remove" data-repeatable-field-remove aria-label="${removeLabel}" title="${removeLabel}">${removeLabel}</button>`;
      const valueKey = field.services?.length ? ` data-value-key="${escapeHtml(field.valueKey || "value")}"` : "";
      return `<div class="jdf-repeatable-field-item" data-repeatable-field-item${valueKey}>${card}${remove}</div>`;
    }
    const itemControl = servicesControl(rendering.context.field as FieldView, nativeControl, rendering.context.label ?? "", false, false);
    const cornerRemove = radioGroup || dropzone || field.inputType === "textarea" || (field.inputType === "select" && (field.multiple || field.appearance === "dual-list"));
    const removeClass = cornerRemove ? ` class="jdf-repeatable-corner-remove"` : "";
    const removeText = cornerRemove ? removeLabel : "×";
    const valueKey = field.services?.length ? ` data-value-key="${escapeHtml(field.valueKey || "value")}"` : "";
    const appearance = buttonCheckbox ? ` data-appearance="button"` : "";
    const remove = `<button type="button"${removeClass} data-repeatable-field-remove aria-label="${removeLabel}" title="${removeLabel}">${removeText}</button>`;
    const content = cornerRemove || buttonCheckbox || looseCheckbox
      ? `<div class="jdf-repeatable-field-control">${itemControl}</div>${remove}`
      : `<div class="jdf-repeatable-control-frame jdf-control-frame"><div class="jdf-repeatable-field-control">${itemControl}</div>${remove}</div>`;
    return `<div class="jdf-repeatable-field-item" data-repeatable-field-item data-field="${rendering.context.name}"${valueKey}${appearance}${widgetHost(rendering)}>${content}</div>`;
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


function inputAttributes(field: FieldView): string {
  const placeholder = field.inputType === "checkbox" ? undefined : present(field.placeholder);
  const value = typeof field.value === "string" || typeof field.value === "number" ? field.value : undefined;
  return [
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
    attribute("value", value)
  ].join("");
}

function selectOptions(field: FieldView): string {
  return (field.options ?? []).map(option =>
    `<option value="${escapeHtml(option.value)}"${option.selected ? " selected" : ""}>${escapeHtml(option.label)}</option>`
  ).join("");
}


function controlMarkup(field: FieldView, name: string): ControlMarkup {
  const required = flag("required", field.required);
  const disabled = flag("disabled", field.disabled);
  const messages = messageAttributes(field);
  if (field.inputType === "textarea") {
    const text = `${attribute("placeholder", present(field.placeholder))}${attribute("minlength", field.minLength)}${attribute("maxlength", field.maxLength)}${attribute("rows", field.rows)}`;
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

function createFieldRendering(field: FieldView, templates: FormOptions, session: RenderSession): FieldRendering {
  const name = escapeHtml(field.name);
  const label = escapeHtml(field.label);
  const help = field.help && !field.hideHelp ? `<small>${escapeHtml(field.help)}</small>` : "";
  const local = localTemplates(templates);
  const widget = fieldWidgetName(field);
  const registered = widgetFor(widget, templates, globalWidgets);
  if (widget && !registered) throw new TypeError(`Missing widget ${widget}`);
  const template = registered?.render ?? resolveControlTemplate(field.inputType ?? "", local);
  const markup = controlMarkup(field, name);
  const attributes = field.hideLabel && label
    ? `${markup.attributes} aria-label="${label}"`
    : markup.attributes;
  const context: TemplateContext = {
    field: field as FieldConfig,
    name,
    label,
    help,
    attributes,
    escapeHtml
  };
  if (field.inputType !== undefined) context.type = field.inputType;
  if (markup.options !== undefined) context.options = markup.options;
  if (typeof field.value === "string" || typeof field.value === "number") context.value = field.value;
  let widgetField: number | undefined;
  if (widget) {
    context.widget = widget;
    widgetField = session.widgetFields.length;
    session.widgetFields.push(field as FieldConfig);
  }
  const initialState = widget.startsWith("checkbox-") ? initialCheckboxState(field) : "";
  if (initialState) context.initialState = initialState;
  return {
    context,
    control: template(context),
    local,
    widget,
    initialState,
    ...(widgetField != null ? { widgetField } : {})
  };
}

function renderSingleField(field: FieldView, templates: FormOptions, session: RenderSession): string {
  const rendering = createFieldRendering(field, templates, session);
  const { context, control, local } = rendering;
  const ownChrome = field.inputType === "checkbox" || field.inputType === "radio" || field.inputType === "selectapi" || field.inputType === "address" || field.inputType === "trigger";
  const helpInServices = !ownChrome && field.services?.length ? (context.help ?? "") : "";
  const fieldTemplate = resolveFieldTemplate(field.inputType ?? "", local);
  const fieldContext: WideContext = {
    ...context,
    ...(helpInServices ? { help: "" } : {}),
    ...(rendering.widgetField != null ? { widgetField: rendering.widgetField } : {}),
    control: field.inputType === "trigger" ? control : servicesControl(field, control, context.label ?? "", true, true, helpInServices)
  };
  return fieldTemplate(fieldContext as TemplateContext);
}

function renderRepeater(node: RepeaterConfig, templates: FormOptions, session: RenderSession): string {
  const minItems = positiveInteger(node.minItems, 0);
  const parsedMax = node.maxItems === undefined ? null : positiveInteger(node.maxItems, null);
  const maxItems = parsedMax === null ? null : Math.max(minItems, parsedMax);
  const title = node.form?.name ? `<p>${escapeHtml(node.form.name)}</p>` : "";
  const removeLabel = escapeHtml(node.removeLabel || "Remove");
  const body = `<div class="jdf-repeater-body" data-row-fields>${title}${renderNodes(node.form?.fields, templates, session)}</div>`;
  const item = `<div data-repeater-item>${body}<button type="button" data-repeater-remove aria-label="${removeLabel}" title="${removeLabel}">×</button></div>`;
  const legend = !node.hideLabel && node.label ? `<legend>${labelledText(node.label, node)}</legend>` : "";
  const initialItems = Array.from({ length: minItems }, () => item).join("");
  const max = maxItems === null ? "" : String(maxItems);

  return `<fieldset${elementAttributes(node)} data-repeater="${escapeHtml(node.name)}" data-min-items="${minItems}" data-max-items="${max}">${legend}<div data-repeater-items>${initialItems}</div><template>${item}</template><button type="button" data-repeater-add>${escapeHtml(node.addLabel || "Add")}</button></fieldset>`;
}

export function renderFormMarkup(config: FormConfig = {}, options: FormOptions = {}): RenderedForm {
  const session: RenderSession = { widgetFields: [] };
  const name = config.name ? ` name="${escapeHtml(config.name)}"` : "";
  const html = `<form${name}${elementAttributes(config, "jdf-form")}${colorSchemeAttribute(options.colorScheme)}>${renderNodes(config.fields, options, session)}</form>`;
  return { html, widgetFields: session.widgetFields };
}

/** HTML markup for a form config. Repeater rows are added by renderForm. */
export function formHTML(config: FormConfig = {}, options: FormOptions = {}): string {
  return renderFormMarkup(config, options).html;
}


function messageAttributes(field: FieldView): string {
  const messages = field.messages;
  if (!messages || typeof messages !== "object") return "";
  return MESSAGE_KEYS.map(key => {
    if (key === "summary") return "";
    const value = readOwn(messages, key);
    return typeof value === "string" && value ? attribute(messageAttributeName(key), value) : "";
  }).join("");
}
