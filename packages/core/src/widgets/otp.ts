import type { FormWidget, OtpField, TemplateContext, WidgetContext } from "../types.ts";
import { widgetSlots } from "../markup.ts";
import { escapeHtml } from "../text.ts";
import { bindReset } from "./reset.ts";

function fieldText(value: unknown): string {
  return value == null ? "" : String(value);
}

function otpField(field: TemplateContext["field"]): OtpField | undefined {
  if (!field || !("appearance" in field) || field.appearance !== "otp" || field.inputType !== "text") return undefined;
  return field;
}

function otpLength(field: TemplateContext["field"]): number {
  const text = otpField(field);
  const value = typeof text?.length === "number" ? text.length : 6;
  return Math.min(8, Math.max(4, Math.trunc(value)));
}

function renderOtp(context: TemplateContext): string {
  const field = context.field;
  const length = otpLength(field);
  const mode = otpField(field)?.mode === "text" ? "text" : "numeric";
  const value = fieldText(field?.value).slice(0, length);
  const inputMode = mode === "numeric" ? "numeric" : "text";
  const boxes = Array.from({ length }, (_, index) => `<input class="jdf-otp-box" data-widget-ui data-otp-box inputmode="${inputMode}" maxlength="1" autocomplete="one-time-code" aria-label="Caractère ${index + 1}" value="${escapeHtml(value[index] ?? "")}">`).join("");
  const slots = context.renderServiceSlots ? widgetSlots(context.renderServiceSlots) : { left: "", right: "" };
  return `<span class="jdf-otp" data-otp data-otp-length="${length}" data-otp-mode="${mode}">${slots.left}${boxes}<input class="jdf-otp-native"${context.attributes ?? ""} maxlength="${length}" inputmode="${inputMode}" autocomplete="one-time-code">${slots.right}</span>`;
}

function otpBoxes(root: HTMLElement): HTMLInputElement[] {
  return [...root.querySelectorAll("[data-otp-box]")].filter((item): item is HTMLInputElement => item instanceof HTMLInputElement);
}

function otpNative(root: HTMLElement): HTMLInputElement | null {
  const native = root.querySelector(".jdf-otp-native");
  return native instanceof HTMLInputElement ? native : null;
}

function syncOtp(root: HTMLElement, notify: () => void): void {
  const native = otpNative(root);
  if (!native) return;
  native.value = otpBoxes(root).map(box => box.value).join("");
  notify();
}

function paintOtp(root: HTMLElement): void {
  const native = otpNative(root);
  if (!native) return;
  otpBoxes(root).forEach((box, index) => {
    box.value = native.value[index] ?? "";
  });
}

function moveOtpFocus(event: KeyboardEvent, boxes: HTMLInputElement[], index: number): boolean {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return false;
  const next = boxes[index + (event.key === "ArrowRight" ? 1 : -1)];
  if (!next) return true;
  event.preventDefault();
  next.focus();
  return true;
}

function mountOtp(context: WidgetContext): () => void {
  const root = context.host.querySelector("[data-otp]");
  if (!(root instanceof HTMLElement)) return () => undefined;
  const numeric = root.dataset.otpMode !== "text";
  const onInput = (event: Event) => {
    const box = event.target;
    if (!(box instanceof HTMLInputElement) || !box.hasAttribute("data-otp-box")) return;
    const raw = numeric ? box.value.replace(/\D/g, "") : box.value;
    box.value = raw.slice(-1);
    const boxes = otpBoxes(root);
    const index = boxes.indexOf(box);
    if (box.value && boxes[index + 1]) boxes[index + 1]?.focus();
    syncOtp(root, () => context.notifyChange());
  };
  const onKeydown = (event: KeyboardEvent) => {
    const box = event.target;
    if (!(box instanceof HTMLInputElement) || !box.hasAttribute("data-otp-box")) return;
    const boxes = otpBoxes(root);
    const index = boxes.indexOf(box);
    if (moveOtpFocus(event, boxes, index)) return;
    if (event.key !== "Backspace" || box.value) return;
    const previous = boxes[index - 1];
    if (!previous) return;
    previous.value = "";
    previous.focus();
    syncOtp(root, () => context.notifyChange());
  };
  const onPaste = (event: ClipboardEvent) => {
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

export const otpWidget: FormWidget = { render: renderOtp, mount: mountOtp };
