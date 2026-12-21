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
  if (/url\s*\(|expression\s*\(/i.test(color)) return "";
  return color;
}

const URL_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

function isRelativeUrl(text: string): boolean {
  return !URL_SCHEME.test(text) && !text.startsWith("//");
}

function resolvedUrl(text: string): URL | null {
  const base = globalThis.location?.href;
  try {
    if (base) return new URL(text, base);
    if (URL_SCHEME.test(text)) return new URL(text);
    if (text.startsWith("//")) return null;
    return new URL(text, "https://relative.invalid");
  } catch {
    return null;
  }
}

function allowedBlobUrl(url: URL): boolean {
  if (url.protocol !== "blob:") return false;
  // file:// pages serialize createObjectURL origins as null.
  if (url.pathname.startsWith("null/")) return url.pathname.length > "null/".length;
  try {
    const inner = new URL(url.pathname);
    return inner.protocol === "http:" || inner.protocol === "https:" || inner.protocol === "file:";
  } catch {
    return false;
  }
}

function allowedFetchUrl(text: string): boolean {
  const url = resolvedUrl(text);
  if (!url) return false;
  if (url.protocol === "http:" || url.protocol === "https:") return true;
  if (allowedBlobUrl(url)) return true;
  return isRelativeUrl(text) && url.protocol === "file:";
}

export function safeFetchUrl(value: unknown): string {
  const text = String(value ?? "").trim();
  return text && allowedFetchUrl(text) ? text : "";
}

export function safeImageUrl(value: unknown): string {
  const text = String(value ?? "").trim();
  if (/^data:image\/(?:png|jpe?g|gif|webp|avif|svg\+xml)[;,]/i.test(text)) return text;
  return safeFetchUrl(text);
}

export function safeResourceUrl(value: unknown): string {
  return safeImageUrl(value);
}

export function safeHttpUrl(value: string): string {
  const text = value.trim();
  if (!text) return "";
  const url = resolvedUrl(text);
  if (!url) return "";
  if (url.protocol === "http:" || url.protocol === "https:") {
    return globalThis.location?.href ? url.href : text;
  }
  if (allowedBlobUrl(url)) return text;
  return isRelativeUrl(text) && url.protocol === "file:" ? (globalThis.location?.href ? url.href : text) : "";
}

export function isHttpRequestUrl(value: string): boolean {
  return Boolean(safeFetchUrl(value));
}

export function widgetSlots(render?: () => { left: string; right: string }): { left: string; right: string } {
  return render?.() ?? { left: "", right: "" };
}
