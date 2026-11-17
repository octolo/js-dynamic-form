export type FormControl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export function isFormControl(value: unknown): value is FormControl {
  return value instanceof HTMLInputElement
    || value instanceof HTMLTextAreaElement
    || value instanceof HTMLSelectElement;
}

export function mustElement(root: ParentNode, selector: string): HTMLElement {
  const found = root.querySelector(selector);
  if (!(found instanceof HTMLElement)) throw new TypeError(`Missing element ${selector}`);
  return found;
}

export function mustButton(root: ParentNode, selector: string): HTMLButtonElement {
  const found = root.querySelector(selector);
  if (!(found instanceof HTMLButtonElement)) throw new TypeError(`Missing button ${selector}`);
  return found;
}

export function controlsOf(root: ParentNode): FormControl[] {
  return [...root.querySelectorAll("input, textarea, select")].filter(isFormControl);
}

export function childElements(root: ParentNode): HTMLElement[] {
  return [...root.children].filter((element): element is HTMLElement => element instanceof HTMLElement);
}
