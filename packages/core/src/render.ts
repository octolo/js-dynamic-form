import type {
  BlockConfig,
  CheckboxIcon,
  ColumnsConfig,
  FieldConfig,
  FieldOption,
  FieldService,
  FieldView,
  FieldsetConfig,
  FormConfig,
  FormLabels,
  FormNode,
  FormOptions,
  FormSize,
  FormTheme,
  FormTemplates,
  NodeView,
  RepeaterConfig,
  RowConfig,
  SeparatorConfig,
  StyleConfig,
  TemplateContext,
  TemplateFunction
} from "./types.ts";
import { globalLabels, globalTemplates, globalWidgets } from "./config.ts";
import { resolveLabels } from "./labels.ts";
import { attribute, flag, optionalAttribute, present, safeColor, safeImageUrl, widgetSlots } from "./markup.ts";
import { MESSAGE_KEYS, messageAttributeName } from "./messages.ts";
import { resolveIcon } from "@octolo/js-ui";
import { contrastColor, createSemanticPalette } from "./colors.ts";
import { isValidCssLength } from "./css-length.ts";
import { isTagsField, selectApiControl } from "./select-api.ts";
import { plainText, triggerLabel, triggerPreviewLines } from "./trigger-field.ts";
import { escapeHtml } from "./text.ts";
import { readOwn } from "./path.ts";
import { labelledText, requiredMark, shownLabel } from "./tooltips.ts";
import { activePeriod, renderFieldPeriod } from "./widgets/period.ts";
import { fieldWidgetName, initialCheckboxState, widgetFor } from "./widgets/registry.ts";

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
  rawControl?: string;
  renderServiceSlots?: () => { left: string; right: string };
  servicesRendered?: boolean;
  combinedChrome?: boolean;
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
  labels: FormLabels;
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
  servicesRendered: boolean;
  widgetField?: number;
}

let fieldLabelSerial = 0;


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

function renderColumns(node: ColumnsConfig, templates: FormOptions, session: RenderSession): string {
  if (!Number.isSafeInteger(node.columns) || node.columns < 1) {
    throw new TypeError("columns must be a positive safe integer");
  }
  const columns = String(node.columns);
  return `<div${elementAttributes(node, "jdf-columns", `--jdf-columns: ${columns}`)} data-columns="${columns}">${renderNodes(node.fields, templates, session)}</div>`;
}

function renderFieldset(node: FieldsetConfig, templates: FormOptions, session: RenderSession): string {
  return `<fieldset${elementAttributes(node)}><legend>${labelledText(node.legend, node)}</legend>${renderNodes(node.fields, templates, session)}</fieldset>`;
}

function renderNode(node: FormNode | null | undefined, templates: FormOptions, session: RenderSession): string {
  if (!node) return "";
  switch (node.type) {
    case "separator": return renderSeparator(node);
    case "field": return renderField(node, templates, session);
    case "row": return renderRow(node, templates, session);
    case "block": return renderBlock(node, templates, session);
    case "columns": return renderColumns(node, templates, session);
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

const UNSAFE_STYLE = /url\s*\(|expression\s*\(|@import|javascript:|vbscript:|behavior\s*:|-moz-binding/i;
const BLOCKED_STYLE_PROPERTIES = new Set([
  "position",
  "inset",
  "inset-block",
  "inset-block-start",
  "inset-block-end",
  "inset-inline",
  "inset-inline-start",
  "inset-inline-end",
  "top",
  "right",
  "bottom",
  "left",
  "z-index"
]);

function safeStyleProperty(property: string): boolean {
  return /^-{0,2}[A-Za-z][A-Za-z0-9-]*$/.test(property) && !BLOCKED_STYLE_PROPERTIES.has(property.toLowerCase());
}

function safeStyleValue(value: string): string {
  const next = value.replace(/[;<>]/g, "").trim();
  return next && !UNSAFE_STYLE.test(next) ? next : "";
}

function cssDeclaration(property: string, value: string): string {
  const next = safeStyleValue(value);
  return safeStyleProperty(property) && next ? `${property}: ${next}` : "";
}

function cssText(style: StyleConfig | undefined): string {
  if (!style) return "";
  if (typeof style === "string") {
    return style.split(";").map(part => {
      const colon = part.indexOf(":");
      if (colon < 0) return "";
      return cssDeclaration(part.slice(0, colon).trim(), part.slice(colon + 1));
    }).filter(Boolean).join("; ");
  }
  return Object.entries(style)
    .filter(([, value]) => value != null && value !== "")
    .map(([property, value]) => cssDeclaration(property, String(value)))
    .filter(Boolean)
    .join("; ");
}

function colorSchemeAttribute(value: unknown): string {
  const scheme = value === "light" || value === "dark" ? value : "auto";
  return ` data-jdf-color-scheme="${scheme}"`;
}

function formTheme(value: unknown): FormTheme {
  if (value === undefined) return "default";
  if (
    value === "none" ||
    value === "default" ||
    value === "glass" ||
    value === "octolo" ||
    value === "octolo-primary" ||
    value === "octolo-secondary"
  ) {
    return value;
  }
  throw new TypeError(`Invalid form theme: ${String(value)}`);
}

function formSize(value: unknown): FormSize {
  if (value === undefined) return "normal";
  if (value === "small" || value === "normal" || value === "large") return value;
  throw new TypeError(`Invalid form size: ${String(value)}`);
}

function themeAttribute(value: unknown): string {
  return ` data-jdf-theme="${formTheme(value)}"`;
}

function isCssColor(value: string): boolean {
  const color = value.trim();
  if (!color || color.length > 100 || /[;<>{}]|url\s*\(|expression\s*\(/i.test(color)) return false;
  if (typeof CSS !== "undefined" && typeof CSS.supports === "function") return CSS.supports("color", color);
  return /^[#(),.%+\-\w\s]+$/.test(color);
}

function requireCssColor(value: string, name: string): void {
  if (!isCssColor(value)) throw new TypeError(`Invalid CSS color for ${name}: ${value}`);
}

function appearanceStyle(options: FormOptions): string {
  const parts: string[] = [];
  if (options.radius !== undefined) parts.push(`--jdf-custom-radius: ${options.radius}`);
  if (options.borderWidth !== undefined) parts.push(`--jdf-custom-border-width: ${options.borderWidth}`);
  if (options.themeColor) {
    requireCssColor(options.themeColor, "themeColor");
    parts.push(`--jdf-theme-color: ${options.themeColor}`);
    parts.push(`--jdf-theme-contrast: ${contrastColor(options.themeColor)}`);
    if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(options.themeColor.trim())) {
      for (const [property, value] of Object.entries(createSemanticPalette(options.themeColor))) {
        parts.push(`${property}: ${value}`);
      }
    }
  }
  if (options.themeTextColor) {
    requireCssColor(options.themeTextColor, "themeTextColor");
    parts.push(`--jdf-theme-text: ${options.themeTextColor}`);
    parts.push(`--jdf-content-color: ${options.themeTextColor}`);
  }
  if (options.tooltipColor) {
    requireCssColor(options.tooltipColor, "tooltipColor");
    parts.push(`--jdf-tooltip-color: ${options.tooltipColor}`);
    parts.push(`--jdf-tooltip-text: ${contrastColor(options.tooltipColor)}`);
  }
  return parts.join("; ");
}

function behaviorAttributes(node: NodeView | null | undefined): string {
  if (!node) return "";
  const parts: string[] = [];
  const rule = node.visibleWhen;
  if (rule && typeof rule.field === "string" && rule.field) {
    const payload: { field: string; equals?: string | number | boolean | null; in?: readonly (string | number | boolean | null)[] } = { field: rule.field };
    if (rule.equals !== undefined) payload.equals = rule.equals;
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

function nodeAppearanceStyle(node: NodeView | null | undefined): string {
  if (!node) return "";
  const parts: string[] = [];
  if (node.radius !== undefined) {
    if (!isValidCssLength(node.radius)) throw new TypeError(`Invalid CSS radius: ${node.radius}`);
    parts.push(`--jdf-custom-radius: ${node.radius}`);
  }
  if (node.borderWidth !== undefined) {
    if (!isValidCssLength(node.borderWidth)) throw new TypeError(`Invalid CSS border width: ${node.borderWidth}`);
    // Set the resolved width on the node: the form already computed --jdf-border-width.
    parts.push(`--jdf-border-width: ${node.borderWidth}`);
  }
  return parts.join("; ");
}

function elementAttributes(node: NodeView | null | undefined, className = "", extraStyle = ""): string {
  const classes = [className, node?.class].filter(Boolean).join(" ");
  const classAttr = classes ? ` class="${escapeHtml(classes)}"` : "";
  const style = [cssText(node?.style), nodeAppearanceStyle(node), extraStyle].filter(Boolean).join("; ");
  const styleAttr = style ? ` style="${escapeHtml(style)}"` : "";
  return `${classAttr}${styleAttr}${behaviorAttributes(node)}`;
}

function moveButtons(upLabel: string, downLabel: string, upName: string, downName: string, verticalPosition?: "top" | "bottom", hidden = false): string {
  const up = escapeHtml(upLabel);
  const down = escapeHtml(downLabel);
  const caret = `<span class="jdf-move-caret" aria-hidden="true"></span>`;
  return `<span class="jdf-move"${optionalAttribute("data-vertical-position", verticalPosition)}${flag("hidden", hidden)}><button type="button" data-${upName} aria-label="${up}" title="${up}">${caret}</button><button type="button" data-${downName} aria-label="${down}" title="${down}">${caret}</button></span>`;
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

function valueKeyAttribute(field: FieldView | undefined): string {
  if (!field || (!field.services?.some(service => service.type === "checkbox") && !activePeriod(field))) return "";
  return ` data-value-key="${escapeHtml(field.valueKey || "value")}"`;
}

function periodMarkup(field: FieldView | undefined): string {
  return field ? renderFieldPeriod(field) : "";
}

function withoutTrailingPeriod(markup: string, period: string): string {
  if (!period) return markup;
  const index = markup.lastIndexOf(period);
  if (index < 0) return markup;
  return markup.slice(0, index) + markup.slice(index + period.length);
}

const builtInField: WideTemplate = ({ field, name, label, control, help, widget, initialState, widgetField, combinedChrome }) => {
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
const builtInRow: TemplateFunction = ({ node, content }) => {
  const rowLabel = node && "label" in node && typeof node.label === "string" ? node.label : "";
  const label = rowLabel ? `<span class="jdf-row-label">${labelledText(rowLabel, node)}</span>` : "";
  return `<div${elementAttributes(node, "jdf-row")} data-row>${label}<div class="jdf-row-fields" data-row-fields>${content ?? ""}</div></div>`;
};

const builtInTemplates: WideTemplates = {
  input: builtInInput as WideTemplate,
  password: ({ field, attributes, renderServiceSlots }) => {
    if (!field?.revealable) return `<input type="password"${attributes}>`;
    const slots = renderServiceSlots ? widgetSlots(renderServiceSlots) : undefined;
    const toggle = `<button class="jdf-password-toggle" type="button" data-password-toggle aria-label="Afficher le mot de passe" aria-pressed="false"><span class="jdf-password-show" aria-hidden="true">👁</span><span class="jdf-password-hide" aria-hidden="true">🙈</span></button>`;
    return `<span class="jdf-password-control jdf-control-frame">${slots?.left ?? ""}<input type="password"${attributes}>${toggle}${slots?.right ?? ""}</span>`;
  },
  textarea: ({ attributes, value }) => `<textarea${attributes}>${escapeHtml(value || "")}</textarea>`,
  select: ({ field, label, attributes, options, renderServiceSlots }) => {
    const accessibleLabel = field?.multiple && renderServiceSlots && !field.hideLabel && label ? ` aria-label="${label}"` : "";
    const select = `<select${attributes}${accessibleLabel}>${options}</select>`;
    if (!field?.multiple || !renderServiceSlots) return select;
    const slots = renderServiceSlots();
    return `<span class="jdf-multiselect jdf-list-surface">${slots.left}${select}${slots.right}</span>`;
  },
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
    checkbox: context => checkboxGroupMarkup(context),
    radio: ({ field, name, label, control, help, widget, widgetField, servicesRendered }) => {
      const legend = field?.hideLabel ? "" : `<legend>${shownLabel(field, label ?? "")}</legend>`;
      const appearance = field?.appearance === "button" ? ` data-appearance="button"` : "";
      const options = servicesRendered ? (control ?? "") : `<div class="jdf-radio-options">${control}</div>`;
      const content = field && !servicesRendered ? servicesControl(field, options, "", false, false) : options;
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
      const heading = title || servicesLeft || servicesRight
        ? `<div class="jdf-trigger-heading">${servicesLeft}${title}${servicesRight}</div>`
        : "";
      return triggerMarkup({ field, name: name ?? "", label, control, help, widget, initialState, widgetField, heading });
    }
  }
};

function triggerMarkup(input: {
  field: FieldView | undefined;
  name: string;
  label: string | undefined;
  control: string | undefined;
  help: string | undefined;
  widget: string | undefined;
  initialState: string | undefined;
  widgetField: number | undefined;
  heading: string;
}): string {
  const { field, name, label, control, help, widget, initialState, widgetField, heading } = input;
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
  return `<div${elementAttributes(field, "jdf-trigger")} data-field="${name}" data-trigger-field data-preview-lines="${lines}" data-more-label="${more}" data-less-label="${less}"${emptyAttr}${valueKeyAttribute(field)}${widgetHost({ widget, initialState, widgetField })}><div class="jdf-trigger-frame" style="--jdf-trigger-lines: ${lines}">${heading}${help ?? ""}<button type="button" class="jdf-trigger-open" data-trigger-open${named}${disabled}><span class="jdf-trigger-preview${emptyClass}" data-trigger-preview${emptyState}>${preview}</span></button><button type="button" class="jdf-trigger-more" data-trigger-more hidden aria-expanded="false"${disabled}>${more}</button>${control ?? ""}</div>${periodMarkup(field)}</div>`;
}

function checkboxOptionMarkup(field: FieldView | undefined, control: string | undefined, helpText: string, legend: string, servicesRendered: boolean | undefined): string {
  const button = field?.appearance === "button";
  const option = servicesRendered ? (control ?? "") : checkboxOption(field, control ?? "", !legend && !button ? helpText : "");
  return field && !servicesRendered ? servicesControl(field, option, "", false, false) : option;
}

function checkboxGroupMarkup(context: WideContext): string {
  const { field, name, label, control, help, widget, initialState, widgetField, servicesRendered } = context;
  const legend = field?.hideLabel ? "" : `<legend>${shownLabel(field, label ?? "")}</legend>`;
  const styledAppearance = field?.appearance === "button" || field?.appearance === "icon";
  const appearance = styledAppearance ? ` data-appearance="${field.appearance}"` : "";
  const helpText = help ?? "";
  const content = checkboxOptionMarkup(field, control, helpText, legend, servicesRendered);
  const beforeControl = legend ? helpText : "";
  const afterControl = !legend && field?.appearance === "button" ? helpText : "";
  return `<fieldset${elementAttributes(field, "jdf-checkbox-group")} data-field="${name}"${appearance}${valueKeyAttribute(field)}${widgetHost({ widget, initialState, widgetField })}>${legend}${beforeControl}${content}${afterControl}${periodMarkup(field)}</fieldset>`;
}

function resolvedIconText(icon: CheckboxIcon | undefined, fallback: string): { className: string; text: string } {
  if (!icon) return { className: "", text: fallback };
  return resolveIcon(icon) ?? { className: "", text: "" };
}

function checkboxIcon(state: "true" | "false" | "null", icon: CheckboxIcon | undefined, fallback: string): string {
  const resolved = resolvedIconText(icon, fallback);
  const className = ["jdf-checkbox-icon", `jdf-checkbox-icon-${state}`, resolved.className].filter(Boolean).join(" ");
  return `<span class="${escapeHtml(className)}" aria-hidden="true">${escapeHtml(resolved.text)}</span>`;
}

function checkboxIcons(field: FieldView): string {
  return `<span class="jdf-checkbox-icons">${checkboxIcon("false", field.stateIcons?.false, "☆")}${checkboxIcon("true", field.stateIcons?.true, "★")}${field.tristate ? checkboxIcon("null", field.stateIcons?.null, "−") : ""}</span>`;
}

function serviceIcon(state: "true" | "false" | null, icon: CheckboxIcon | undefined, fallback: string): string {
  const resolved = resolvedIconText(icon, fallback);
  const className = ["jdf-service-icon", state ? `jdf-service-icon-${state}` : "", resolved.className].filter(Boolean).join(" ");
  return `<span class="${escapeHtml(className)}" aria-hidden="true">${escapeHtml(resolved.text)}</span>`;
}

function triggerServiceGroup(field: FieldView | undefined, side: "left" | "right"): string {
  const services = (field?.services ?? []).filter(service => side === "left" ? service.position === "left" : service.position !== "left");
  if (!services.length) return "";
  return `<span class="jdf-trigger-services jdf-trigger-services-${side}">${services.map(service => serviceMarkup(service, field?.disabled)).join("")}</span>`;
}

function serviceMarkup(service: FieldService, disabled = false): string {
  if (service.type === "button") {
    const title = escapeHtml(service.title);
    const help = escapeHtml(service.help || service.title);
    const icon = serviceIcon(null, service.icon, service.title);
    return `<button type="button" class="jdf-service-action" data-field-service-action="${escapeHtml(service.name)}" aria-label="${title}" title="${help}"${optionalAttribute("data-vertical-position", service.verticalPosition)}${flag("disabled", disabled)}>${icon}</button>`;
  }
  const checked = service.checked ? " checked" : "";
  const exclusive = service.exclusive ? " data-service-exclusive" : "";
  const required = service.required ? " data-service-required" : "";
  const icons = `${serviceIcon("false", service.stateIcons?.false, "○")}${serviceIcon("true", service.stateIcons?.true, "●")}`;
  const title = escapeHtml(service.title);
  const help = escapeHtml(service.help || service.title);
  return `<label class="jdf-field-service" title="${help}"${optionalAttribute("data-vertical-position", service.verticalPosition)}><input type="checkbox" data-field-service="${escapeHtml(service.name)}" aria-label="${title}"${checked}${exclusive}${required}${flag("disabled", disabled)}><span class="jdf-service-icons" title="${help}">${icons}</span></label>`;
}

interface PositionedAction {
  position?: "left" | "right" | undefined;
  verticalPosition?: "top" | "bottom" | undefined;
  markup: string;
}

function supportsClearAction(field: FieldView): boolean {
  const clearableTypes = [
    "text", "email", "search", "tel", "url", "password", "number", "date",
    "datetime-local", "month", "week", "time", "textarea", "select", "selectapi",
    "address", "date-range", "time-range", "datetime-range", "file", "trigger"
  ];
  return (!field.widget || field.widget === "address") && clearableTypes.includes(field.inputType ?? "");
}

function hasServiceChrome(field: FieldView, actions: PositionedAction[]): boolean {
  return Boolean(field.services?.length || actions.length);
}

function fieldActions(field: FieldView, labels: FormLabels): PositionedAction[] {
  const actions: PositionedAction[] = [];
  if (field.clearable === true && supportsClearAction(field)) {
    const disabled = field.disabled || field.readonly ? " disabled" : "";
    const label = escapeHtml(labels.clear);
    actions.push({ markup: `<button type="button" class="jdf-service-action" data-field-clear aria-label="${label}" title="${label}" hidden${disabled}><span aria-hidden="true">⌫</span></button>` });
  }
  if (field.inputType === "address" && (!field.widget || field.widget === "address")) {
    const label = escapeHtml(field.detailsLabel || "Détails de l’adresse");
    const expanded = field.details === "expanded" ? "true" : "false";
    const disabled = field.disabled ? " disabled" : "";
    actions.unshift({ markup: `<button type="button" class="jdf-service-action" data-address-toggle aria-expanded="${expanded}" aria-label="${label}" title="${label}"${disabled}><span class="jdf-address-caret" aria-hidden="true"></span></button>` });
  }
  return actions;
}

function serviceGroups(field: FieldView, actions: PositionedAction[] = []): { left: string; right: string } {
  const entries = [
    ...(field.services ?? []).map(service => ({
      position: service.position,
      verticalPosition: service.verticalPosition,
      markup: serviceMarkup(service, field.disabled)
    })),
    ...actions
  ];
  const group = (side: "left" | "right") => {
    const sideEntries = entries.filter(entry => side === "left" ? entry.position === "left" : entry.position !== "left");
    const content = [
      ...sideEntries.filter(entry => entry.verticalPosition !== "bottom"),
      ...sideEntries.filter(entry => entry.verticalPosition === "bottom")
    ].map(entry => entry.markup).join("");
    return content ? `<span class="jdf-combined-services jdf-combined-services-${side}">${content}</span>` : "";
  };
  return { left: group("left"), right: group("right") };
}

function releaseInnerFrame(control: string): string {
  return control.replace(/ class="([^"]*)"/g, (_, classes: string) => {
    const next = classes.split(/\s+/).filter(name => name && name !== "jdf-control-frame").join(" ");
    return next ? ` class="${next}"` : "";
  });
}

function servicesControl(field: FieldView, control: string, label: string, showLabel: boolean, framed = true, help = "", actions: PositionedAction[] = [], repeatable = false, servicesRendered = false, labelFor = ""): string {
  if (!hasServiceChrome(field, actions)) return control;
  const title = showLabel && !field.hideLabel
    ? labelFor
      ? `<label class="jdf-combined-label" for="${labelFor}">${shownLabel(field, label)}</label>`
      : `<span class="jdf-combined-label">${shownLabel(field, label)}</span>`
    : "";
  const note = showLabel ? help : "";
  if (servicesRendered) return showLabel ? `<span class="jdf-combined">${title}${note}${control}</span>` : control;
  const { left, right } = serviceGroups(field, actions);
  const frame = framed ? " jdf-control-frame" : "";
  const repeatableClass = repeatable ? " jdf-repeatable-control-frame" : "";
  const body = framed ? releaseInnerFrame(control) : control;
  return `<span class="jdf-combined">${title}${note}<span class="jdf-combined-row${frame}${repeatableClass}">${left}<span class="jdf-combined-main">${body}</span>${right}</span></span>`;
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
  const style = entries
    .map(([name, value]) => {
      const color = safeColor(value);
      return color ? `${name}: ${color}` : "";
    })
    .filter(Boolean)
    .join("; ");
  return style ? attribute("style", style) : "";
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
  const captionMark = field?.hideLabel ? requiredMark(field.required) : "";
  return `<label class="jdf-checkbox-option"${colors}>${control}${icons}<span class="jdf-checkbox-copy"><span${labelClass}${stateAttributes}>${escapeHtml(checkboxCaption(field, field?.label))}${captionMark}</span>${captionHelp}</span></label>`;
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
    if (service.type !== "checkbox" && service.type !== "button") {
      throw new TypeError("Field services must be checkbox or button");
    }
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

function validatePosition(position: unknown, name: string): void {
  if (position !== undefined && position !== "left" && position !== "right") {
    throw new TypeError(`${name} must be "left" or "right"`);
  }
}

function validateVerticalPosition(position: unknown, name: string): void {
  if (position !== undefined && position !== "top" && position !== "bottom") {
    throw new TypeError(`${name} must be "top" or "bottom"`);
  }
}

function validateFieldPeriod(field: FieldView): void {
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

function renderField(source: FieldConfig, templates: FormOptions, session: RenderSession): string {
  // Widened so input-specific properties can be read without a separate branch per variant.
  const field = source as FieldView;
  validatePosition(field.removePosition, "removePosition");
  validatePosition(field.orderPosition, "orderPosition");
  validatePosition(field.unitPosition, "unitPosition");
  validateVerticalPosition(field.removeVerticalPosition, "removeVerticalPosition");
  validateVerticalPosition(field.orderVerticalPosition, "orderVerticalPosition");
  validateFieldServices(field);
  validateFieldPeriod(field);
  if (!field.repeatable) return renderSingleField(field, templates, session);

  const minItems = positiveInteger(field.minItems, 1);
  const parsedMax = field.maxItems === undefined ? null : positiveInteger(field.maxItems, null);
  const maxItems = parsedMax === null ? null : Math.max(minItems, parsedMax);
  const removeLabel = escapeHtml(field.removeLabel || "Remove");
  const moves = moveButtons(session.labels.moveUp, session.labels.moveDown, "repeatable-field-up", "repeatable-field-down", field.orderVerticalPosition, minItems <= 1);
  const removeButton = `<button type="button" class="jdf-service-action" data-repeatable-field-remove aria-label="${removeLabel}" title="${removeLabel}"${optionalAttribute("data-vertical-position", field.removeVerticalPosition)}>×</button>`;
  const actions: PositionedAction[] = [
    { position: field.orderPosition, verticalPosition: field.orderVerticalPosition, markup: moves },
    { position: field.removePosition, verticalPosition: field.removeVerticalPosition ?? "bottom", markup: removeButton },
    ...fieldActions(field, session.labels)
  ];
  const configured = createFieldRendering({ ...field, repeatable: false }, templates, session, actions);
  const emptyField: FieldView = {
    ...field,
    repeatable: false,
    value: "",
    checked: false
  };
  if (field.services) emptyField.services = field.services.map(service =>
    service.type === "checkbox" ? { ...service, checked: false } : service
  );
  if (typeof field.period === "object" && field.period) emptyField.period = { ...field.period, start: null, end: null };
  if (field.options) {
    emptyField.options = field.options.map((option) => {
      const copy: FieldOption = { ...option };
      delete copy.selected;
      delete copy.checked;
      return copy;
    });
  }
  const empty = createFieldRendering(emptyField, templates, session, actions);

  function repeatableNativeControl(rendering: FieldRendering, itemField: FieldView): string {
    if (rendering.servicesRendered) return rendering.control;
    if (itemField.inputType === "checkbox") {
      return itemField.appearance === "button"
        ? checkboxOption(itemField, rendering.control, "")
        : `<label class="jdf-checkbox-option">${rendering.control}<span>${escapeHtml(itemField.checkboxLabel || itemField.label)}</span></label>`;
    }
    if (itemField.inputType === "radio") return `<div class="jdf-radio-options">${rendering.control}</div>`;
    return rendering.control;
  }

  function renderRepeatableTrigger(rendering: FieldRendering, itemField: FieldView): string {
    const fieldTemplate = resolveFieldTemplate("trigger", rendering.local);
    const builtInTrigger = fieldTemplate === builtInTemplates.fieldTypes?.trigger;
    const cardContext: WideContext = {
      ...rendering.context,
      field: builtInTrigger ? { ...itemField, services: [] } : itemField,
      servicesRendered: rendering.servicesRendered,
      rawControl: rendering.control,
      control: rendering.control,
      ...(rendering.widgetField != null ? { widgetField: rendering.widgetField } : {})
    };
    if (builtInTrigger || rendering.servicesRendered) delete cardContext.renderServiceSlots;
    const period = periodMarkup(itemField);
    const card = withoutTrailingPeriod(fieldTemplate(cardContext as TemplateContext), period);
    const content = servicesControl(builtInTrigger ? itemField : { ...itemField, services: [] }, card, "", false, false, "", actions, true, rendering.servicesRendered);
    return `<div class="jdf-repeatable-field-item" data-repeatable-field-item${valueKeyAttribute(field)}>${content}${period}</div>`;
  }

  function renderItem(rendering: FieldRendering): string {
    const itemField = rendering.context.field as FieldView;
    if (itemField.inputType === "trigger") return renderRepeatableTrigger(rendering, itemField);
    const buttonCheckbox = itemField.inputType === "checkbox" && itemField.appearance === "button";
    const radioGroup = itemField.inputType === "radio";
    const dropzone = itemField.inputType === "file" && itemField.appearance === "dropzone";
    const nativeControl = repeatableNativeControl(rendering, itemField);
    const period = periodMarkup(itemField);
    const appearance = buttonCheckbox ? ` data-appearance="button"` : "";
    const framed = !radioGroup && !dropzone && itemField.inputType !== "checkbox"
      && itemField.inputType !== "textarea" && !(itemField.inputType === "select" && itemField.multiple)
      && itemField.appearance !== "otp";
    const content = servicesControl(itemField, nativeControl, "", false, framed, "", actions, true, rendering.servicesRendered);
    return `<div class="jdf-repeatable-field-item" data-repeatable-field-item data-field="${rendering.context.name}"${valueKeyAttribute(field)}${appearance}${widgetHost(rendering)}>${content}${period}</div>`;
  }

  const configuredItem = renderItem(configured);
  const emptyItem = renderItem(empty);
  const initialItems = Array.from(
    { length: minItems },
    (_, index) => index === 0 ? configuredItem : emptyItem
  ).join("");
  const maxAttr = maxItems === null ? "" : ` data-max-items="${maxItems}"`;

  const legend = field.hideLabel ? "" : `<legend>${shownLabel(field, configured.context.label ?? "")}</legend>`;
  const locked = field.disabled ? " data-disabled" : "";
  const addDisabled = field.disabled ? " disabled" : "";
  return `<fieldset${elementAttributes(field, "jdf-repeatable-field")} data-repeatable-field="${configured.context.name}" data-min-items="${minItems}"${maxAttr}${locked}${flag("data-required", field.required)}>${legend}${configured.context.help}<div class="jdf-repeatable-field-items" data-repeatable-field-items>${initialItems}</div><template>${emptyItem}</template><button type="button" data-repeatable-field-add${addDisabled}>${escapeHtml(field.addLabel || "Add")}</button></fieldset>`;
}


function inputAttributes(field: FieldView): string {
  const placeholder = field.inputType === "checkbox" ? undefined : present(field.placeholder);
  const value = typeof field.value === "string" || typeof field.value === "number" ? field.value : undefined;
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
    attribute("src", present(safeImageUrl(field.src))),
    attribute("alt", present(field.alt)),
    attribute("autocomplete", present(field.autocomplete)),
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
    const text = `${attribute("placeholder", present(field.placeholder))}${attribute("minlength", field.minLength)}${attribute("maxlength", field.maxLength)}${attribute("rows", field.rows)}${attribute("autocomplete", present(field.autocomplete))}`;
    return { attributes: ` name="${name}"${text}${required}${disabled}${flag("readonly", field.readonly)}${messages}` };
  }
  if (field.inputType === "select") {
    const count = field.options?.length || 0;
    const size = field.multiple ? attribute("size", field.size ?? Math.max(count, 2)) : "";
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

function namedControlAttributes(field: FieldView, actions: PositionedAction[], label: string, attributes: string): string {
  const labeled = label && (
    field.hideLabel ||
    (field.inputType === "select" && !field.multiple) ||
    (hasServiceChrome(field, actions)
      && field.inputType !== "address" && field.inputType !== "selectapi" && field.inputType !== "trigger"
      && !(field.inputType === "select" && field.multiple))
  );
  return labeled ? `${attributes} aria-label="${label}"` : attributes;
}

function assignControlContext(context: TemplateContext, field: FieldView, markup: ReturnType<typeof controlMarkup>): void {
  if (field.inputType !== undefined) context.type = field.inputType;
  if (markup.options !== undefined) context.options = markup.options;
  if (typeof field.value === "string" || typeof field.value === "number") context.value = field.value;
}

function registerWidgetField(context: TemplateContext, field: FieldView, widget: string, session: RenderSession): number | undefined {
  if (!widget) return undefined;
  context.widget = widget;
  const widgetField = session.widgetFields.length;
  session.widgetFields.push(field as FieldConfig);
  return widgetField;
}

function createFieldRendering(field: FieldView, templates: FormOptions, session: RenderSession, actions: PositionedAction[] = [], labelFor = ""): FieldRendering {
  const name = escapeHtml(field.name);
  const label = escapeHtml(field.label);
  const help = field.help && !field.hideHelp ? `<small>${escapeHtml(field.help)}</small>` : "";
  const local = localTemplates(templates);
  const widget = fieldWidgetName(field);
  const registered = widgetFor(widget, templates, globalWidgets);
  if (widget && !registered) throw new TypeError(`Missing widget ${widget}`);
  const template = registered?.render ?? resolveControlTemplate(field.inputType ?? "", local);
  const markup = controlMarkup(field, name);
  const namedAttributes = namedControlAttributes(field, actions, label, markup.attributes);
  const attributes = labelFor ? `${namedAttributes} id="${labelFor}"` : namedAttributes;
  const context: TemplateContext = {
    field: field as FieldConfig,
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
  assignControlContext(context, field, markup);
  const widgetField = registerWidgetField(context, field, widget, session);
  const initialState = widget.startsWith("checkbox-") ? initialCheckboxState(field) : "";
  if (initialState) context.initialState = initialState;
  const control = template(context);
  return {
    context,
    control,
    local,
    widget,
    initialState,
    get servicesRendered() { return servicesRendered; },
    ...(widgetField != null ? { widgetField } : {})
  };
}

function renderSingleField(field: FieldView, templates: FormOptions, session: RenderSession): string {
  const actions = fieldActions(field, session.labels);
  const ownChrome = field.inputType === "checkbox" || field.inputType === "radio" || field.inputType === "selectapi" || field.inputType === "address" || field.inputType === "trigger";
  const labelFor = !ownChrome && !field.hideLabel && field.label && hasServiceChrome(field, actions)
    ? `jdf-control-${++fieldLabelSerial}` : "";
  const rendering = createFieldRendering(field, templates, session, actions, labelFor);
  const { context, control, local } = rendering;
  const helpInServices = !ownChrome && hasServiceChrome(field, actions) ? (context.help ?? "") : "";
  const fieldTemplate = resolveFieldTemplate(field.inputType ?? "", local);
  const builtInGroup = fieldTemplate === builtInTemplates.fieldTypes?.checkbox
    || fieldTemplate === builtInTemplates.fieldTypes?.radio;
  const fieldContext: WideContext = {
    ...context,
    rawControl: control,
    servicesRendered: rendering.servicesRendered,
    combinedChrome: !ownChrome && hasServiceChrome(field, actions),
    ...(helpInServices ? { help: "" } : {}),
    ...(rendering.widgetField != null ? { widgetField: rendering.widgetField } : {}),
    control: field.inputType === "trigger" || builtInGroup
      ? control
      : servicesControl(field, control, context.label ?? "", !ownChrome, field.appearance !== "otp", helpInServices, actions, false, rendering.servicesRendered, labelFor)
  };
  if (rendering.servicesRendered) delete fieldContext.renderServiceSlots;
  return fieldTemplate(fieldContext as TemplateContext);
}

function renderRepeater(node: RepeaterConfig, templates: FormOptions, session: RenderSession): string {
  validatePosition(node.removePosition, "removePosition");
  validatePosition(node.orderPosition, "orderPosition");
  validateVerticalPosition(node.removeVerticalPosition, "removeVerticalPosition");
  validateVerticalPosition(node.orderVerticalPosition, "orderVerticalPosition");
  const minItems = positiveInteger(node.minItems, 0);
  const parsedMax = node.maxItems === undefined ? null : positiveInteger(node.maxItems, null);
  const maxItems = parsedMax === null ? null : Math.max(minItems, parsedMax);
  const title = node.form?.name ? `<p>${escapeHtml(node.form.name)}</p>` : "";
  const removeLabel = escapeHtml(node.removeLabel || "Remove");
  const moves = moveButtons(session.labels.moveUp, session.labels.moveDown, "repeater-up", "repeater-down", node.orderVerticalPosition, minItems <= 1);
  const body = `<div class="jdf-repeater-body" data-row-fields>${title}${renderNodes(node.form?.fields, templates, session)}</div>`;
  const remove = `<button type="button" class="jdf-service-action" data-repeater-remove aria-label="${removeLabel}" title="${removeLabel}"${optionalAttribute("data-vertical-position", node.removeVerticalPosition)}>×</button>`;
  const groups = serviceGroups({}, [
    { position: node.orderPosition, verticalPosition: node.orderVerticalPosition, markup: moves },
    { position: node.removePosition, verticalPosition: node.removeVerticalPosition ?? "bottom", markup: remove }
  ]);
  const item = `<div data-repeater-item>${groups.left}${body}${groups.right}</div>`;
  const legend = !node.hideLabel && node.label ? `<legend>${labelledText(node.label, node)}</legend>` : "";
  const initialItems = Array.from({ length: minItems }, () => item).join("");
  const maxAttr = maxItems === null ? "" : ` data-max-items="${maxItems}"`;

  return `<fieldset${elementAttributes(node)} data-repeater="${escapeHtml(node.name)}" data-min-items="${minItems}"${maxAttr}>${legend}<div data-repeater-items>${initialItems}</div><template>${item}</template><button type="button" data-repeater-add>${escapeHtml(node.addLabel || "Add")}</button></fieldset>`;
}

export function renderFormMarkup(config: FormConfig = {}, options: FormOptions = {}): RenderedForm {
  if (options.radius !== undefined && !isValidCssLength(options.radius)) {
    throw new TypeError(`Invalid CSS radius: ${options.radius}`);
  }
  if (options.borderWidth !== undefined && !isValidCssLength(options.borderWidth)) {
    throw new TypeError(`Invalid CSS border width: ${options.borderWidth}`);
  }
  const session: RenderSession = { widgetFields: [], labels: resolveLabels(config, options, globalLabels) };
  const name = config.name ? ` name="${escapeHtml(config.name)}"` : "";
  const size = formSize(options.size);
  const className = size === "normal" ? "jdf-form" : `jdf-form ${size}`;
  const html = `<form${name}${elementAttributes(config, className, appearanceStyle(options))}${themeAttribute(options.theme)}${colorSchemeAttribute(options.colorScheme)}>${renderNodes(config.fields, options, session)}</form>`;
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
