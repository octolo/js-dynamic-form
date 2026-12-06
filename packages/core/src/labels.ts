import type { FormConfig, FormLabels, FormOptions } from "./types.ts";
import { readOwn } from "./text.ts";

export const LABEL_KEYS = [
  "search",
  "searchCountry",
  "countryPlaceholder",
  "searchAddress",
  "moveUp",
  "moveDown",
  "clear"
] as const;

export const defaultLabels: FormLabels = {
  search: "Rechercher",
  searchCountry: "Rechercher un pays",
  countryPlaceholder: "Pays, FR ou +33",
  searchAddress: "Rechercher une adresse",
  moveUp: "Monter",
  moveDown: "Descendre",
  clear: "Effacer"
};

export function assignLabels(target: Partial<FormLabels>, source: Partial<FormLabels> | undefined): void {
  for (const key of LABEL_KEYS) {
    const value = readOwn(source, key);
    if (typeof value === "string") target[key] = value;
  }
}

export function resolveLabels(config: FormConfig = {}, options: FormOptions = {}, inherited: Partial<FormLabels> = {}): FormLabels {
  const labels: FormLabels = { ...defaultLabels };
  assignLabels(labels, inherited);
  assignLabels(labels, config.labels);
  assignLabels(labels, options.labels);
  return labels;
}
