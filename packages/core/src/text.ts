export { escapeHtml } from "@octolo/js-ui";

/** Lowercase text without accents, so that a search ignores both. */
export function foldText(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("fr");
}
