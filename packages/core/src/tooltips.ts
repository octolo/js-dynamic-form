import { createTooltip, type Tooltip } from "@octolo/js-overlay";
import { overlayAppearanceFrom } from "./overlay-appearance.ts";
import { contrastColor } from "./colors.ts";
import { safeColor, safeHttpUrl } from "./markup.ts";
import { escapeHtml } from "./text.ts";

const formTooltips = new WeakMap<HTMLFormElement, Tooltip[]>();
const formTooltipScheme = new WeakMap<HTMLFormElement, () => void>();

function tooltipControl(text: string | undefined): string {
  const content = text?.trim() ?? "";
  if (!content) return "";
  return `<button type="button" class="jdf-tooltip-trigger" aria-label="Information" data-jdf-tooltip="${escapeHtml(content)}"><span class="jdf-tooltip-icon" aria-hidden="true">i</span></button>`;
}

function tooltipDelay(source: object | null | undefined): number | undefined {
  if (!source || !("tooltipDelay" in source)) return undefined;
  const value = source.tooltipDelay;
  const number = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isFinite(number) || number < 0) return undefined;
  return Math.round(number);
}

function tooltipTextColor(color: string): string {
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color) ? contrastColor(color) : "";
}

export function syncTooltipText(form: HTMLElement): void {
  if (typeof getComputedStyle !== "function") return;
  const paint = (element: HTMLElement) => {
    const color = getComputedStyle(element).getPropertyValue("--jdf-tooltip-color").trim();
    const text = tooltipTextColor(color);
    if (text) element.style.setProperty("--jdf-tooltip-text", text);
  };
  if (form.style.getPropertyValue("--jdf-tooltip-color").trim()) paint(form);
  for (const node of form.querySelectorAll(".jdf-labelled")) {
    if (!(node instanceof HTMLElement) || !node.style.getPropertyValue("--jdf-tooltip-color").trim()) continue;
    paint(node);
  }
}

function tooltipVars(color: string | undefined, delay: number | undefined): string {
  const parts: string[] = [];
  const chosen = safeColor(color);
  if (chosen) {
    parts.push(`--jdf-tooltip-color: ${chosen}`);
    const text = tooltipTextColor(chosen);
    if (text) parts.push(`--jdf-tooltip-text: ${text}`);
  }
  if (delay !== undefined) parts.push(`--jdf-tooltip-delay: ${delay}ms`);
  if (!parts.length) return "";
  return ` style="${escapeHtml(parts.join("; "))}"`;
}

function withTooltip(escapedLabel: string, text: string | undefined, color: string | undefined, delay: number | undefined): string {
  const tip = tooltipControl(text);
  if (!tip) return escapedLabel;
  return `<span class="jdf-labelled"${tooltipVars(color, delay)}>${escapedLabel}${tip}</span>`;
}

function readTooltip(source: object | null | undefined): { tooltip?: string; tooltipColor?: string; tooltipDelay?: number } {
  if (source && "hideTooltip" in source && source.hideTooltip === true) return {};
  const tooltip = source && "tooltip" in source && typeof source.tooltip === "string" ? source.tooltip : "";
  const tooltipColor = source && "tooltipColor" in source && typeof source.tooltipColor === "string" ? source.tooltipColor : "";
  const delay = tooltipDelay(source);
  return {
    ...(tooltip ? { tooltip } : {}),
    ...(tooltipColor ? { tooltipColor } : {}),
    ...(delay !== undefined ? { tooltipDelay: delay } : {})
  };
}

export function requiredMark(required: boolean | undefined): string {
  return required ? `<span class="jdf-required" aria-hidden="true">*</span>` : "";
}

function sourceRequired(source: object | null | undefined): boolean {
  return Boolean(source && "required" in source && source.required === true);
}

export function labelledText(text: string | undefined, source: object | null | undefined): string {
  const tip = readTooltip(source);
  return withTooltip(escapeHtml(text ?? ""), tip.tooltip, tip.tooltipColor, tip.tooltipDelay);
}

export function shownLabel(source: object | null | undefined, escapedLabel: string): string {
  const tip = readTooltip(source);
  const marked = `${escapedLabel}${requiredMark(sourceRequired(source))}`;
  // Grid labels treat each element as a row, so keep the mark with the text.
  const text = !tip.tooltip && sourceRequired(source) ? `<span>${marked}</span>` : marked;
  const label = withTooltip(text, tip.tooltip, tip.tooltipColor, tip.tooltipDelay);
  const attribution = addressAttribution(source);
  return attribution ? `<span class="jdf-labelled">${label}${attribution}</span>` : label;
}

export function addressAttribution(source: object | null | undefined): string {
  if (!source || !("inputType" in source) || source.inputType !== "address"
    || !("attributionLabel" in source) || typeof source.attributionLabel !== "string") return "";
  const text = source.attributionLabel.trim();
  if (!text) return "";
  const url = "attributionUrl" in source && typeof source.attributionUrl === "string" ? safeHttpUrl(source.attributionUrl) : "";
  const label = escapeHtml(text);
  const icon = `<span aria-hidden="true">&copy;</span>`;
  const trigger = url
    ? `<a class="jdf-attribution-trigger" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" aria-label="${label}" data-jdf-tooltip="${label}">${icon}</a>`
    : `<button type="button" class="jdf-tooltip-trigger jdf-attribution-trigger" aria-label="${label}" data-jdf-tooltip="${label}">${icon}</button>`;
  return `<span class="jdf-labelled">${trigger}</span>`;
}

function delayFrom(element: HTMLElement, form: HTMLElement): number {
  const labelled = element.closest(".jdf-labelled");
  const source = labelled instanceof HTMLElement ? labelled : form;
  const raw = getComputedStyle(source).getPropertyValue("--jdf-tooltip-delay").trim()
    || getComputedStyle(form).getPropertyValue("--jdf-tooltip-delay").trim();
  const match = /^(\d+(?:\.\d+)?)ms$/.exec(raw);
  if (match) return Math.round(Number(match[1]));
  const seconds = /^(\d+(?:\.\d+)?)s$/.exec(raw);
  if (seconds) return Math.round(Number(seconds[1]) * 1000);
  return 100;
}

function colorFrom(element: HTMLElement, form: HTMLElement): { background?: string; color?: string } {
  const labelled = element.closest(".jdf-labelled");
  const source = labelled instanceof HTMLElement ? labelled : form;
  const background = getComputedStyle(source).getPropertyValue("--jdf-tooltip-color").trim()
    || getComputedStyle(form).getPropertyValue("--jdf-tooltip-color").trim();
  if (!background) return {};
  const color = tooltipTextColor(background) || getComputedStyle(source).getPropertyValue("--jdf-tooltip-text").trim();
  return color ? { background, color } : { background };
}

function watchTooltipScheme(form: HTMLFormElement): void {
  if (formTooltipScheme.has(form) || typeof matchMedia !== "function") return;
  const media = matchMedia("(prefers-color-scheme: dark)");
  const refresh = () => {
    if (form.isConnected) mountTooltips(form);
  };
  media.addEventListener("change", refresh);
  formTooltipScheme.set(form, () => media.removeEventListener("change", refresh));
}

export function mountTooltips(form: HTMLFormElement): void {
  unmountTooltips(form);
  if (typeof document === "undefined") return;
  const tooltips: Tooltip[] = [];
  for (const trigger of form.querySelectorAll(".jdf-tooltip-trigger, .jdf-attribution-trigger")) {
    if (!(trigger instanceof HTMLElement)) continue;
    const text = trigger.dataset.jdfTooltip?.trim() ?? "";
    if (!text) continue;
    const appearance = overlayAppearanceFrom(trigger);
    const itemStyle = {
      ...appearance.itemStyle,
      ...colorFrom(trigger, form)
    };
    tooltips.push(createTooltip(trigger, text, {
      delay: delayFrom(trigger, form),
      ...appearance,
      ...(itemStyle.background || itemStyle.color ? { itemStyle } : {})
    }));
  }
  formTooltips.set(form, tooltips);
  watchTooltipScheme(form);
}

export function unmountTooltips(form: HTMLFormElement): void {
  for (const tooltip of formTooltips.get(form) ?? []) tooltip.destroy();
  formTooltips.delete(form);
  formTooltipScheme.get(form)?.();
  formTooltipScheme.delete(form);
}

export function closeTooltips(_root: ParentNode): void {
  const active = document.activeElement;
  if (active instanceof HTMLElement && active.matches(".jdf-tooltip-trigger, .jdf-attribution-trigger")) {
    active.blur();
  }
}

export function syncTooltipDismiss(): void {
  // Overlay tooltips dismiss themselves.
}
