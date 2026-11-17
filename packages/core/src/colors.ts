export interface SemanticPalette {
  "--jdf-success": string;
  "--jdf-danger": string;
  "--jdf-warning": string;
  "--jdf-info": string;
}

function parseHexColor(value: string): [number, number, number] {
  const hex = value.trim().replace(/^#/, "");
  const normalized = hex.length === 3
    ? [...hex].map(character => character + character).join("")
    : hex;
  if (!/^[0-9a-f]{6}$/i.test(normalized)) {
    throw new TypeError("themeColor must be a three- or six-digit hexadecimal color");
  }
  return [
    Number.parseInt(normalized.slice(0, 2), 16),
    Number.parseInt(normalized.slice(2, 4), 16),
    Number.parseInt(normalized.slice(4, 6), 16)
  ];
}

function relativeLuminance([red, green, blue]: [number, number, number]): number {
  const channel = (value: number) => {
    const normalized = value / 255;
    return normalized <= 0.04045
      ? normalized / 12.92
      : ((normalized + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);
}

export function contrastColor(color: string): string {
  try {
    return relativeLuminance(parseHexColor(color)) > 0.179 ? "#000000" : "#ffffff";
  } catch {
    return "#000000";
  }
}

export function createSemanticPalette(themeColor: string): SemanticPalette {
  const dark = relativeLuminance(parseHexColor(themeColor)) < 0.35;
  return dark
    ? {
        "--jdf-success": "#56D364",
        "--jdf-danger": "#FF7B72",
        "--jdf-warning": "#E3B341",
        "--jdf-info": "#79C0FF"
      }
    : {
        "--jdf-success": "#1A7F37",
        "--jdf-danger": "#CF222E",
        "--jdf-warning": "#9A6700",
        "--jdf-info": "#0969DA"
      };
}
