import type { FormattedTextField, FormWidget, TemplateContext, WidgetContext } from "../types.ts";
import { widgetSlots } from "../markup.ts";
import { escapeHtml } from "../text.ts";
import { canonicalFormat, displayFormat, formatCaret, formatUnit, textFormat } from "../format.ts";
import { bindReset } from "./reset.ts";

function formattedField(field: TemplateContext["field"]): FormattedTextField | undefined {
  if (!field || !("format" in field) || !field.format) return undefined;
  if (field.inputType === "text" || field.inputType === "tel") return field;
  if (field.inputType === "number" && (field.format === "currency" || field.format === "percent")) return field;
  return undefined;
}

function renderFormat(context: TemplateContext): string {
  const field = formattedField(context.field);
  const format = textFormat(field?.format);
  const currency = field?.currency || "EUR";
  const input = `<input type="${escapeHtml(context.field?.inputType || "text")}" data-format="${format ?? ""}" data-currency="${escapeHtml(currency)}"${context.attributes ?? ""}>`;
  const unit = format ? formatUnit(format, currency) : undefined;
  if (!unit) return input;
  const side = field?.unitPosition === "left" ? "start" : field?.unitPosition === "right" ? "end" : unit.side;
  const slots = context.renderServiceSlots ? widgetSlots(context.renderServiceSlots) : { left: "", right: "" };
  return `<span class="jdf-unit jdf-unit-${side} jdf-control-frame">${slots.left}${input}<span class="jdf-unit-mark">${escapeHtml(unit.symbol)}</span>${slots.right}</span>`;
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

export const formatWidget: FormWidget = { render: renderFormat, mount: mountFormat };

export function readFormattedValue(input: HTMLInputElement): string | undefined {
  return input.hasAttribute("data-format") ? input.dataset.canonical ?? "" : undefined;
}
