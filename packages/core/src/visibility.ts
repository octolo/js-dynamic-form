import type { FormValue, VisibilityRule } from "./types.ts";
import { setVisibilityDisabled } from "./dom.ts";
import { findNamedField, readFieldElement } from "./values.ts";

function ruleOf(node: HTMLElement): VisibilityRule | null {
  const raw = node.getAttribute("data-visible-when");
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const field = (value as { field?: unknown }).field;
    if (typeof field !== "string" || !field) return null;
    return value as VisibilityRule;
  } catch {
    return null;
  }
}

function filled(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (value == null) return false;
  if (typeof value === "string") return value.trim() !== "";
  if (Array.isArray(value)) return value.length > 0;
  if (value instanceof File) return true;
  if (typeof value === "object") return Object.values(value).some(entry => filled(entry));
  return true;
}

function sameScalar(actual: FormValue | undefined, expected: unknown): boolean {
  if (typeof expected === "boolean" || expected === null) return actual === expected;
  if (actual == null) return expected === "";
  return String(actual) === String(expected);
}

function matches(actual: FormValue | undefined, rule: VisibilityRule): boolean {
  const hasEquals = Object.hasOwn(rule, "equals");
  const list = Array.isArray(rule.in) ? rule.in : undefined;
  if (!hasEquals && !list) return filled(actual);
  if (hasEquals && sameScalar(actual, rule.equals)) return true;
  return list?.some(item => sameScalar(actual, item)) ?? false;
}

function watched(node: HTMLElement, fieldName: string): FormValue | undefined {
  const field = findNamedField(node, fieldName);
  return field ? readFieldElement(field) : undefined;
}

export function applyVisibility(form: HTMLFormElement): void {
  for (const node of form.querySelectorAll("[data-visible-when]")) {
    if (!(node instanceof HTMLElement)) continue;
    const rule = ruleOf(node);
    const show = rule ? matches(watched(node, rule.field), rule) : true;
    node.hidden = !show;
    if (show) node.removeAttribute("data-jdf-hidden");
    else node.setAttribute("data-jdf-hidden", "");
  }
  for (const control of form.querySelectorAll("input[name], select[name], textarea[name], button[name]")) {
    if (!(control instanceof HTMLInputElement || control instanceof HTMLSelectElement
      || control instanceof HTMLTextAreaElement || control instanceof HTMLButtonElement)) continue;
    setVisibilityDisabled(control, Boolean(control.closest("[data-jdf-hidden]")));
  }
}
