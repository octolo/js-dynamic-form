import { readHexColor } from "@octolo/js-builder";
import type { RGB } from "@octolo/js-builder";

export type { RGB };
export { createSurfacePalette, toHex } from "@octolo/js-builder";
export type { SurfacePalette } from "@octolo/js-builder";

export function parseHexColor(value: string): RGB | undefined {
  return readHexColor(value);
}
