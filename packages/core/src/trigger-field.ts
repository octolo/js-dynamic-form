const observers = new WeakMap<HTMLFormElement, ResizeObserver>();

export function triggerLabel(value: unknown, fallback: string): string {
  const text = typeof value === "string" ? value.trim() : "";
  return text || fallback;
}

export function triggerPreviewLines(value: unknown): number {
  const number = Number.parseInt(String(value ?? ""), 10);
  if (!Number.isFinite(number) || number < 1) return 3;
  return Math.min(number, 12);
}

export function plainText(value: string): string {
  const withBreaks = value
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<\s*br\s*\/?\s*>/gi, "\n")
    .replace(/<\s*\/\s*(?:p|div|li|h[1-6]|tr|blockquote)\s*>/gi, "\n");
  return withBreaks
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/gi, "&")
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, "\"")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function lineHeightOf(element: HTMLElement): number {
  const parsed = Number.parseFloat(getComputedStyle(element).lineHeight);
  if (Number.isFinite(parsed) && parsed > 0) return parsed;
  const fontSize = Number.parseFloat(getComputedStyle(element).fontSize);
  return (Number.isFinite(fontSize) ? fontSize : 16) * 1.4;
}

function previewOverflows(preview: HTMLElement, lines: number): boolean {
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

export function syncTriggerField(field: HTMLElement): void {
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
  const lessLabel = field.dataset.lessLabel || "Réduire";
  more.textContent = expanded ? lessLabel : moreLabel;
}

export function syncTriggerFields(root: ParentNode): void {
  if (root instanceof HTMLElement && root.matches("[data-trigger-field]")) syncTriggerField(root);
  for (const field of root.querySelectorAll("[data-trigger-field]")) {
    if (field instanceof HTMLElement) syncTriggerField(field);
  }
}

export function toggleTriggerPreview(button: HTMLButtonElement): void {
  const frame = button.closest(".jdf-trigger-frame");
  const field = button.closest("[data-trigger-field]");
  if (!(frame instanceof HTMLElement) || !(field instanceof HTMLElement)) return;
  if (frame.dataset.expanded === "true") delete frame.dataset.expanded;
  else frame.dataset.expanded = "true";
  syncTriggerField(field);
}

export function openTriggerField(opener: HTMLElement): void {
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

export function activateTriggerField(target: Element): boolean {
  if (target.closest("[data-trigger-more], .jdf-tooltip-trigger, .jdf-tooltip, .jdf-field-service, [data-repeatable-field-remove], [data-repeatable-field-up], [data-repeatable-field-down]")) return false;
  const frame = target.closest(".jdf-trigger-frame");
  if (!(frame instanceof HTMLElement)) return false;
  const opener = frame.querySelector("[data-trigger-open]");
  if (!(opener instanceof HTMLElement)) return false;
  openTriggerField(opener);
  return true;
}

export function mountTriggerFields(form: HTMLFormElement): void {
  releaseTriggerFields(form);
  syncTriggerFields(form);
  if (typeof ResizeObserver === "undefined") return;
  const observer = new ResizeObserver(() => syncTriggerFields(form));
  observer.observe(form);
  observers.set(form, observer);
}

export function releaseTriggerFields(form: HTMLFormElement): void {
  observers.get(form)?.disconnect();
  observers.delete(form);
}
