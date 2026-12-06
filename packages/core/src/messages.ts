import type { FormMessages } from "./types.ts";
import { readOwn } from "./text.ts";

export const MESSAGE_KEYS = [
  "summary",
  "valueMissing",
  "typeMismatch",
  "emailMismatch",
  "urlMismatch",
  "patternMismatch",
  "tooShort",
  "tooLong",
  "rangeUnderflow",
  "rangeOverflow",
  "stepMismatch",
  "badInput",
  "sameAsMismatch"
] as const;

export type MessageKey = (typeof MESSAGE_KEYS)[number];

export function assignMessages(target: Partial<FormMessages>, source: Partial<FormMessages> | undefined): void {
  for (const key of MESSAGE_KEYS) {
    const value = readOwn(source, key);
    if (typeof value === "string") target[key] = value;
  }
}

export function messageAttributeName(key: MessageKey): string {
  const kebab = key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
  return `data-jdf-${kebab}`;
}
