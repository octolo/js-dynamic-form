import { defaultAddressParts, resolveAddressApi } from "./providers.ts";
import { bindAddressSession } from "./session.ts";
import type { AddressField, AddressPartConfig, AddressValue, FormWidget, TemplateContext, WidgetContext } from "../types.ts";
import { escapeHtml } from "../text.ts";
import { addressAttribution, requiredMark } from "../tooltips.ts";

function isAddressPart(value: unknown): value is AddressPartConfig {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const part = value as AddressPartConfig;
  return typeof part.key === "string" && typeof part.label === "string";
}

function addressConfig(value: unknown): AddressField | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const field = value as AddressField;
  if (field.inputType !== "address" || typeof field.name !== "string" || typeof field.url !== "string") return undefined;
  if (field.parts != null && (!Array.isArray(field.parts) || !field.parts.every(isAddressPart))) return undefined;
  return field;
}

function addressField(context: TemplateContext | WidgetContext): AddressField {
  if (context.field?.inputType === "address") return context.field;
  if ("host" in context) {
    const root = context.host.querySelector("[data-address-config]");
    if (root instanceof HTMLElement && root.dataset.addressConfig) {
      const parsed = addressConfig(JSON.parse(root.dataset.addressConfig));
      if (parsed) return parsed;
    }
  }
  throw new TypeError("Missing address configuration");
}

function addressMountConfig(field: AddressField): AddressField {
  return {
    type: "field",
    inputType: "address",
    name: field.name,
    url: field.url,
    ...(field.searchParam ? { searchParam: field.searchParam } : {}),
    ...(field.resultsPath != null ? { resultsPath: field.resultsPath } : {}),
    ...(field.displayPaths ? { displayPaths: field.displayPaths } : {}),
    ...(field.mappings ? { mappings: field.mappings } : {}),
    ...(field.params ? { params: field.params } : {}),
    ...(field.parts ? { parts: field.parts.map(part => ({
      key: part.key,
      label: part.label,
      ...(part.group ? { group: part.group } : {}),
      ...(part.inputType === "number" ? { inputType: "number" as const } : {}),
      ...(part.required ? { required: true } : {}),
      ...(part.readonly ? { readonly: true } : {})
    })) } : {}),
    ...(field.minLength != null ? { minLength: field.minLength } : {}),
    ...(field.debounce != null ? { debounce: field.debounce } : {}),
    ...(field.limit != null ? { limit: field.limit } : {}),
    ...(field.details ? { details: field.details } : {}),
    ...(field.attributionLabel ? { attributionLabel: field.attributionLabel } : {}),
    ...(field.attributionUrl ? { attributionUrl: field.attributionUrl } : {})
  };
}

function addressValue(value: unknown): AddressValue {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return { ...(value as AddressValue) };
}

function jsonValue(value: AddressValue): string {
  return JSON.stringify(value);
}

function partGroups(parts: readonly AddressPartConfig[]): Map<string, AddressPartConfig[]> {
  const groups = new Map<string, AddressPartConfig[]>();
  for (const part of parts) {
    const group = part.group || "Adresse";
    const entries = groups.get(group) ?? [];
    entries.push(part);
    groups.set(group, entries);
  }
  return groups;
}

function partInputType(value: unknown): "text" | "number" {
  return value === "number" ? "number" : "text";
}

function partMarkup(part: AddressPartConfig, value: AddressValue, disabled: boolean, readonly: boolean): string {
  const type = partInputType(part.inputType);
  const current = typeof value[part.key] === "string" ? value[part.key] : "";
  const flags = [
    disabled ? " disabled" : "",
    readonly || part.readonly ? " readonly" : "",
    part.required ? " required" : "",
    type === "number" ? ' step="any"' : ""
  ].join("");
  return `<label class="jdf-address-part"><span>${escapeHtml(part.label)}${requiredMark(part.required)}</span><input type="${type}" value="${escapeHtml(current)}" data-widget-ui data-address-part="${escapeHtml(part.key)}"${flags}></label>`;
}

function groupMarkup(
  group: string,
  entries: readonly AddressPartConfig[],
  value: AddressValue,
  disabled: boolean,
  readonly: boolean,
  collapsible: boolean
): string {
  const parts = `<div class="jdf-address-parts">${entries.map(part => partMarkup(part, value, disabled, readonly)).join("")}</div>`;
  const label = escapeHtml(group);
  if (collapsible) {
    return `<details class="jdf-address-group" data-address-section><summary><span>${label}</span><span class="jdf-address-section-caret" aria-hidden="true"></span></summary>${parts}</details>`;
  }
  return `<div class="jdf-address-group jdf-address-group-primary"><span class="jdf-address-group-title">${label}</span>${parts}</div>`;
}

export function renderAddress(context: TemplateContext): string {
  const field = addressField(context);
  const value = addressValue(field.value);
  const parts = field.parts ?? defaultAddressParts;
  const disabled = field.disabled === true;
  const readonly = field.readonly === true;
  const expanded = field.details === "expanded";
  const searchLabel = field.searchLabel || context.labels?.searchAddress || "Rechercher une adresse";
  resolveAddressApi(field);
  const groups = [...partGroups(parts)].map(([group, entries], index) =>
    groupMarkup(group, entries, value, disabled, readonly, index > 0)
  ).join("");
  const attribution = field.hideLabel ? addressAttribution(field) : "";
  const hiddenValue = escapeHtml(jsonValue(value));
  const searchValue = escapeHtml(typeof value.text === "string" ? value.text : "");
  const inputFlags = `${disabled ? " disabled" : ""}${readonly ? " readonly" : ""}`;
  const slots = context.renderServiceSlots?.();
  if (!slots) throw new TypeError("Missing address service slots");
  const config = escapeHtml(JSON.stringify(addressMountConfig(field)));
  return `<span class="jdf-address" data-address data-address-config="${config}" data-address-required="${field.required ? "true" : "false"}">${attribution}<input type="hidden"${context.attributes ?? ""} data-address-value value="${hiddenValue}"><span class="jdf-address-search jdf-control-frame">${slots.left}<input type="search" data-widget-ui data-address-search role="combobox" aria-autocomplete="list" aria-expanded="false" autocomplete="off" placeholder="${escapeHtml(searchLabel)}" aria-label="${escapeHtml(searchLabel)}" value="${searchValue}"${inputFlags}>${slots.right}</span><span class="jdf-address-results" data-address-results hidden><span class="jdf-address-status" data-address-status aria-live="polite"></span><span class="jdf-address-options" data-address-options role="listbox"></span></span><span class="jdf-address-details" data-address-details${expanded ? "" : " hidden"}>${groups}</span></span>`;
}

export function mountAddress(context: WidgetContext): () => void {
  return bindAddressSession(context, addressField(context));
}

export const addressWidget: FormWidget = {
  render: renderAddress,
  mount: mountAddress
};
