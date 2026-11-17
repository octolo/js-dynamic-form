import type {
  AddressField,
  AddressMappingSource,
  AddressMappings,
  AddressPartConfig,
  AddressValue
} from "./types.ts";
import { pathValue } from "./text.ts";

export interface ResolvedAddressApi {
  url: string;
  searchParam: string;
  resultsPath: string;
  displayPaths: readonly string[];
  mappings: AddressMappings;
  params: Record<string, string | number | boolean>;
  attributionLabel: string;
  attributionUrl: string;
  minLength: number;
  debounce: number;
  limit: number;
}

export const defaultAddressParts: readonly AddressPartConfig[] = [
  { key: "addressLine1", label: "Adresse", group: "Essentiels" },
  { key: "addressLine2", label: "Complément", group: "Essentiels" },
  { key: "addressLine3", label: "Complément 2", group: "Essentiels" },
  { key: "city", label: "Ville", group: "Essentiels" },
  { key: "postalCode", label: "Code postal", group: "Essentiels" },
  { key: "state", label: "Région", group: "Essentiels" },
  { key: "country", label: "Pays", group: "Essentiels" },
  { key: "organization", label: "Organisation", group: "Optionnels" },
  { key: "number", label: "Numéro", group: "Optionnels" },
  { key: "street", label: "Rue", group: "Optionnels" },
  { key: "locality", label: "Lieu-dit", group: "Optionnels" },
  { key: "municipality", label: "Municipalité", group: "Optionnels" },
  { key: "neighbourhood", label: "Quartier", group: "Optionnels" },
  { key: "county", label: "Département", group: "Optionnels" },
  { key: "stateCode", label: "Code région", group: "Optionnels" },
  { key: "countryCode", label: "Code pays", group: "Optionnels" },
  { key: "poBox", label: "Boîte postale", group: "Optionnels" },
  { key: "sortingCode", label: "Code de tri", group: "Optionnels" },
  { key: "latitude", label: "Latitude", group: "Coordonnées", inputType: "number" },
  { key: "longitude", label: "Longitude", group: "Coordonnées", inputType: "number" }
];

function numberOption(value: number | undefined, fallback: number, minimum = 0): number {
  return Number.isFinite(value) ? Math.max(minimum, Number(value)) : fallback;
}

function safeHttpUrl(value: string): string {
  const text = value.trim();
  if (!text) return "";
  try {
    const base = globalThis.location?.href;
    const url = base ? new URL(text, base) : new URL(text);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

export function resolveAddressApi(field: AddressField): ResolvedAddressApi {
  if (!field.url) throw new TypeError("An address API URL is required");
  return {
    url: field.url,
    searchParam: field.searchParam || "q",
    resultsPath: field.resultsPath ?? "",
    displayPaths: field.displayPaths ?? [],
    mappings: field.mappings ?? {},
    params: field.params ?? {},
    attributionLabel: field.attributionLabel || "",
    attributionUrl: safeHttpUrl(field.attributionUrl || ""),
    minLength: numberOption(field.minLength, 3, 1),
    debounce: numberOption(field.debounce, 500),
    limit: numberOption(field.limit, 5, 1)
  };
}

function textValue(value: unknown): string {
  if (value === undefined || value === null) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return "";
}

function mappedValue(source: unknown, mapping: AddressMappingSource): string {
  if (typeof mapping === "string") return textValue(pathValue(source, mapping));
  const configured = "paths" in mapping ? mapping : undefined;
  const paths: readonly string[] = configured?.paths ?? mapping as readonly string[];
  const values = paths.map(path => textValue(pathValue(source, path))).filter(Boolean);
  if (configured?.strategy === "join") {
    return [...new Set(values)].join(configured.separator ?? " ");
  }
  return values[0] ?? "";
}

export function addressResults(payload: unknown, api: ResolvedAddressApi): unknown[] {
  const result = pathValue(payload, api.resultsPath);
  return Array.isArray(result) ? result.slice(0, api.limit) : [];
}

export function addressDisplay(source: unknown, api: ResolvedAddressApi): string {
  const values = api.displayPaths
    .map(path => textValue(pathValue(source, path)))
    .filter(Boolean);
  return [...new Set(values)].join(", ");
}

export function normalizeAddress(source: unknown, api: ResolvedAddressApi): AddressValue {
  const value: AddressValue = {};
  for (const [key, mapping] of Object.entries(api.mappings)) {
    const normalized = mappedValue(source, mapping);
    if (normalized) value[key] = normalized;
  }
  value.text = addressDisplay(source, api) || textValue(value.text);
  return value;
}

export function addressRequestUrl(api: ResolvedAddressApi, query: string): string {
  const url = new URL(api.url, globalThis.location?.href);
  for (const [name, value] of Object.entries(api.params)) url.searchParams.set(name, String(value));
  url.searchParams.set(api.searchParam, query);
  return url.toString();
}
