const CSS_LENGTH = /^(?:0+(?:\.0+)?|\.0+|(?:\d+(?:\.\d+)?|\.\d+)(?:px|em|rem|ex|rex|ch|rch|cap|rcap|ic|ric|lh|rlh|vw|vh|vi|vb|vmin|vmax|svw|svh|svi|svb|svmin|svmax|lvw|lvh|lvi|lvb|lvmin|lvmax|dvw|dvh|dvi|dvb|dvmin|dvmax|cm|mm|q|in|pt|pc|%))$/i;

export function isValidCssLength(value: unknown): value is string {
  return typeof value === "string" && CSS_LENGTH.test(value);
}

export function isValidRadius(value: unknown): value is string {
  return isValidCssLength(value);
}
