export function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    if (character === "&") return "&amp;";
    if (character === "<") return "&lt;";
    if (character === ">") return "&gt;";
    if (character === "\"") return "&quot;";
    return "&#39;";
  });
}

export function readOwn(object: object | null | undefined, key: string): unknown {
  if (!object || typeof key !== "string") return undefined;
  return Object.getOwnPropertyDescriptor(object, key)?.value;
}

export function pathValue(source: unknown, path: string | undefined): unknown {
  if (!path) return source;
  let current = source;
  for (const key of path.split(".")) {
    if (!key) continue;
    if (current == null || typeof current !== "object") return undefined;
    current = readOwn(current, key);
  }
  return current;
}
