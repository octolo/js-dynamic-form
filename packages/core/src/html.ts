import { escapeHtml } from "./text.ts";

export function attribute(name: string, value: string | number | undefined | null): string {
  if (value === undefined || value === null) return "";
  return ` ${name}="${escapeHtml(value)}"`;
}

export function flag(name: string, enabled: boolean | null | undefined): string {
  return enabled ? ` ${name}` : "";
}

export function present(value: string | undefined): string | undefined {
  return value ? value : undefined;
}

export function optionalAttribute(name: string, value: string | number | undefined | null): string {
  if (value == null || value === "") return "";
  return attribute(name, value);
}

export function safeColor(value: string | undefined): string {
  const color = value?.trim() ?? "";
  if (!color || color.length > 100 || !/^[#(),.%+\-\w\s]+$/.test(color)) return "";
  return color;
}

export function safeResourceUrl(value: unknown): string {
  const text = String(value ?? "").trim();
  if (!text || /^[\s\u0000]*(javascript|vbscript):/i.test(text)) return "";
  return text;
}
