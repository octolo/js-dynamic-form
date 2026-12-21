export interface AppearanceColorPreset {
  id: string;
  title: string;
  description: string;
  theme: "none" | "default" | "glass";
  colorScheme?: "auto" | "light" | "dark";
  radius?: string;
  primaryColor: string;
  secondaryColor: string;
}

export const appearanceColorPresets: AppearanceColorPreset[] = [
  {
    id: "frosted",
    title: "Frosted glass",
    description: "Classic frosted panel with soft hover fills.",
    theme: "glass",
    colorScheme: "light",
    radius: "12px",
    primaryColor: "#ffffff",
    secondaryColor: "#1c1917"
  },
  {
    id: "midnight",
    title: "Midnight glass",
    description: "Dark frosted surface with bright text.",
    theme: "glass",
    colorScheme: "dark",
    radius: "12px",
    primaryColor: "#201d1a",
    secondaryColor: "#f6f3ee"
  },
  {
    id: "ocean",
    title: "Ocean mist",
    description: "Cool blue tint over glass blur.",
    theme: "glass",
    colorScheme: "light",
    radius: "16px",
    primaryColor: "#dbeafe",
    secondaryColor: "#0c4a6e"
  },
  {
    id: "rose",
    title: "Rose glass",
    description: "Warm rose frost with soft hover.",
    theme: "glass",
    colorScheme: "light",
    radius: "14px",
    primaryColor: "#ffe4e6",
    secondaryColor: "#9f1239"
  },
  {
    id: "ink",
    title: "Ink panel",
    description: "Opaque high-contrast panel without glass blur.",
    theme: "default",
    colorScheme: "light",
    radius: "6px",
    primaryColor: "#0f172a",
    secondaryColor: "#f8fafc"
  },
  {
    id: "citrus",
    title: "Citrus",
    description: "Opaque warm orange styling on the default theme.",
    theme: "default",
    colorScheme: "light",
    radius: "2px",
    primaryColor: "#fff0dd",
    secondaryColor: "#8a3600"
  }
];

export function appearanceColorPreset(
  id: string
): AppearanceColorPreset | undefined {
  return appearanceColorPresets.find((preset) => preset.id === id);
}

const rootFontSizePx = 16;

export function appearancePresetRadiusPx(
  radius: string | number | undefined
): number | undefined {
  if (typeof radius === "number") {
    return Number.isFinite(radius) && radius >= 0 ? radius : undefined;
  }
  if (typeof radius !== "string" || radius.trim() === "") return undefined;
  const trimmed = radius.trim();
  const px = /^(\d*\.?\d+)\s*px$/i.exec(trimmed);
  if (px?.[1]) {
    const value = Number(px[1]);
    return Number.isFinite(value) ? value : undefined;
  }
  const rem = /^(\d*\.?\d+)\s*rem$/i.exec(trimmed);
  if (rem?.[1]) {
    const value = Number(rem[1]);
    return Number.isFinite(value) ? value * rootFontSizePx : undefined;
  }
  return undefined;
}

function sameColor(actual: string | undefined, expected: string): boolean {
  return actual?.toLowerCase() === expected.toLowerCase();
}

function presetRadiusMatches(
  radiusPx: number | undefined,
  presetRadius: string | undefined
): boolean {
  const presetRadiusPx = appearancePresetRadiusPx(presetRadius);
  if (presetRadiusPx === undefined) return radiusPx === undefined;
  return radiusPx !== undefined && Math.abs(radiusPx - presetRadiusPx) < 0.001;
}

export function matchAppearanceColorPreset(options: {
  theme?: string | undefined;
  radius?: string | number | undefined;
  primaryColor?: string | undefined;
  secondaryColor?: string | undefined;
}): string {
  const radiusPx = appearancePresetRadiusPx(options.radius);
  for (const preset of appearanceColorPresets) {
    if (preset.theme !== (options.theme ?? "default")) continue;
    if (!presetRadiusMatches(radiusPx, preset.radius)) continue;
    if (!sameColor(options.primaryColor, preset.primaryColor)) continue;
    if (!sameColor(options.secondaryColor, preset.secondaryColor)) continue;
    return preset.id;
  }
  return "";
}
