import type {
  MenuItemStyle,
  OverlayAppearanceOptions,
  OverlayColorScheme,
  OverlaySize,
  OverlayTheme
} from "@octolo/js-overlay";

export interface FormOverlayAppearance extends OverlayAppearanceOptions {
  itemStyle?: MenuItemStyle;
}

function overlayTheme(value: string | undefined): OverlayTheme | undefined {
  return value === "none" ||
    value === "default" ||
    value === "glass" ||
    value === "octolo" ||
    value === "octolo-primary" ||
    value === "octolo-secondary"
    ? value
    : undefined;
}

function overlayScheme(value: string | undefined): OverlayColorScheme {
  return value === "light" || value === "dark" ? value : "auto";
}

function overlaySize(form: HTMLElement): OverlaySize {
  if (form.classList.contains("small")) return "small";
  if (form.classList.contains("large")) return "large";
  return "normal";
}

/** Appearance copied from the host form onto js-overlay surfaces. */
export function overlayAppearanceFrom(element: HTMLElement): FormOverlayAppearance {
  const form = element.closest(".jdf-form");
  if (!(form instanceof HTMLElement)) return {};
  const theme = overlayTheme(form.dataset.jdfTheme);
  const radius = form.style.getPropertyValue("--jdf-custom-radius").trim();
  const background = form.style.getPropertyValue("--jdf-theme-color").trim();
  const color = form.style.getPropertyValue("--jdf-theme-text").trim();
  return {
    ...(theme ? { theme } : {}),
    size: overlaySize(form),
    colorScheme: overlayScheme(form.dataset.jdfColorScheme),
    ...(radius ? { radius } : {}),
    ...(background || color
      ? { itemStyle: { ...(background ? { background } : {}), ...(color ? { color } : {}) } }
      : {})
  };
}
