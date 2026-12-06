import type { TextFormat } from "./types.ts";

const FORMATS = new Set<TextFormat>(["phone", "currency", "percent", "iban"]);

export function textFormat(value: string | undefined): TextFormat | undefined {
  return value && FORMATS.has(value as TextFormat) ? value as TextFormat : undefined;
}

function decimalCanonical(text: string): string {
  const negative = /^\s*-/.test(text);
  const cleaned = text.replace(/[^\d,.-]/g, "");
  const decimalIndex = Math.max(cleaned.lastIndexOf(","), cleaned.lastIndexOf("."));
  const whole = (decimalIndex >= 0 ? cleaned.slice(0, decimalIndex) : cleaned).replace(/\D/g, "");
  const fraction = decimalIndex >= 0 ? cleaned.slice(decimalIndex + 1).replace(/\D/g, "").slice(0, 2) : "";
  if (!whole && !fraction) return "";
  const number = `${whole || "0"}${fraction ? `.${fraction}` : ""}`;
  return negative && number !== "0" ? `-${number}` : number;
}

export function canonicalFormat(format: TextFormat, text: string): string {
  if (format === "phone") {
    const trimmed = text.trim();
    const prefix = trimmed.startsWith("+") ? "+" : "";
    return prefix + trimmed.replace(/\D/g, "");
  }
  if (format === "currency" || format === "percent") return decimalCanonical(text);
  return text.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

export function formatUnit(format: TextFormat, currency = "EUR"): { symbol: string; side: "start" | "end" } | undefined {
  if (format !== "currency" && format !== "percent") return undefined;
  const kind = format === "percent" ? "percentSign" : "currency";
  const options: Intl.NumberFormatOptions = format === "percent"
    ? { style: "percent", maximumFractionDigits: 0 }
    : { style: "currency", currency };
  let parts: Intl.NumberFormatPart[];
  try {
    parts = new Intl.NumberFormat("fr-FR", options).formatToParts(format === "percent" ? 0.12 : 1);
  } catch {
    parts = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).formatToParts(1);
  }
  const symbolIndex = parts.findIndex(part => part.type === kind);
  const numberIndex = parts.findIndex(part => part.type === "integer");
  const fallback = format === "percent" ? "%" : "€";
  return {
    symbol: parts[symbolIndex]?.value || fallback,
    side: symbolIndex >= 0 && numberIndex >= 0 && symbolIndex < numberIndex ? "start" : "end"
  };
}

export function displayFormat(format: TextFormat, canonical: string): string {
  if (!canonical) return "";
  if (format === "phone") {
    const prefix = canonical.startsWith("+") ? "+" : "";
    const digits = canonical.replace(/\D/g, "");
    return prefix + digits.replace(/(\d{2})(?=\d)/g, "$1 ").trim();
  }
  if (format === "iban") return canonical.replace(/(.{4})(?=.)/g, "$1 ").trim();
  const amount = Number(canonical);
  if (!Number.isFinite(amount)) return canonical;
  if (format === "percent") return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(amount);
  return new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
}

export function formatCaret(format: TextFormat, previous: string, next: string, caret: number): number {
  if (format === "currency" || format === "percent") return next.length;
  const digitsBefore = canonicalFormat(format, previous.slice(0, caret)).length;
  let seen = 0;
  for (let index = 0; index < next.length; index += 1) {
    if (canonicalFormat(format, next[index] ?? "").length) seen += 1;
    if (seen >= digitsBefore) return index + 1;
  }
  return next.length;
}
