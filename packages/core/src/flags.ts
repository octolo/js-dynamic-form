/** Emoji flag of an ISO 3166-1 alpha-2 country. Systems without these emojis, such as Windows, show its two letters. */
export function flagEmoji(iso: string): string {
  const code = iso.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return "";
  return String.fromCodePoint(...[...code].map(letter => 127397 + letter.charCodeAt(0)));
}

export function flagMark(iso: string): HTMLSpanElement {
  const mark = document.createElement("span");
  mark.className = "jdf-flag";
  mark.setAttribute("aria-hidden", "true");
  mark.textContent = flagEmoji(iso);
  return mark;
}
