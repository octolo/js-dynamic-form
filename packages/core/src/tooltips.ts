import { contrastColor } from "./colors.ts";
import { safeColor } from "./html.ts";
import { escapeHtml } from "./text.ts";

let tooltipSerial = 0;
let tooltipDismissBound = false;


function tooltipControl(text: string | undefined): string {
  const content = text?.trim() ?? "";
  if (!content) return "";
  tooltipSerial += 1;
  const id = `jdf-tooltip-${tooltipSerial}`;
  return `<button type="button" class="jdf-tooltip-trigger" aria-label="Information" aria-expanded="false" aria-describedby="${id}"><span class="jdf-tooltip-icon" aria-hidden="true"></span></button><span class="jdf-tooltip" id="${id}" role="tooltip">${escapeHtml(content)}</span>`;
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
  paint(form);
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

export function labelledText(text: string | undefined, source: object | null | undefined): string {
  const tip = readTooltip(source);
  return withTooltip(escapeHtml(text ?? ""), tip.tooltip, tip.tooltipColor, tip.tooltipDelay);
}

export function shownLabel(source: object | null | undefined, escapedLabel: string): string {
  const tip = readTooltip(source);
  return withTooltip(escapedLabel, tip.tooltip, tip.tooltipColor, tip.tooltipDelay);
}

export function closeTooltips(root: ParentNode): void {
  for (const trigger of root.querySelectorAll(".jdf-tooltip-trigger[aria-expanded='true']")) {
    trigger.setAttribute("aria-expanded", "false");
  }
}

export function syncTooltipDismiss(): void {
  const open = document.querySelector(".jdf-form .jdf-tooltip-trigger[aria-expanded='true']");
  if (open && !tooltipDismissBound) {
    document.addEventListener("pointerdown", onTooltipDismiss);
    tooltipDismissBound = true;
  } else if (!open && tooltipDismissBound) {
    document.removeEventListener("pointerdown", onTooltipDismiss);
    tooltipDismissBound = false;
  }
}

function onTooltipDismiss(event: Event): void {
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
