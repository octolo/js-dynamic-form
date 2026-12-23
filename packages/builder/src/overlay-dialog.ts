import {
  createDialog,
  type Dialog,
  type MenuItemStyle,
  type OverlayAppearanceOptions,
  type OverlayColorScheme,
  type OverlaySize,
  type OverlayTheme
} from "@octolo/js-overlay";
import type { FormBuilderOptions } from "./types.ts";
import { normalizeColorScheme, selectedTheme } from "./theme-bar.ts";

export interface EditorDialog {
  showModal(): void;
  close(): void;
  addEventListener(type: "close", listener: () => void): void;
  removeEventListener(type: "close", listener: () => void): void;
}

export interface BuilderOverlayAppearance extends OverlayAppearanceOptions {
  itemStyle?: MenuItemStyle;
}

export function builderOverlayAppearance(
  options: FormBuilderOptions,
  extras: {
    theme?: string;
    size?: string;
    colorScheme?: string;
    radius?: string;
    themeColor?: string;
    themeTextColor?: string;
  } = {}
): BuilderOverlayAppearance {
  const themeValue = extras.theme ?? selectedTheme(options);
  const theme: OverlayTheme =
    themeValue === "none" || themeValue === "glass" ? themeValue : "default";
  const sizeValue = extras.size ?? options.formOptions?.size;
  const size: OverlaySize =
    sizeValue === "small" || sizeValue === "large" ? sizeValue : "normal";
  const colorScheme: OverlayColorScheme = normalizeColorScheme(
    extras.colorScheme ?? options.colorScheme ?? options.formOptions?.colorScheme
  );
  const radius = extras.radius ?? options.formOptions?.radius;
  const background = extras.themeColor ?? options.themeColor ?? options.formOptions?.themeColor;
  const color = extras.themeTextColor ?? options.themeTextColor ?? options.formOptions?.themeTextColor;
  return {
    theme,
    size,
    colorScheme,
    ...(radius ? { radius } : {}),
    ...(background || color
      ? { itemStyle: { ...(background ? { background } : {}), ...(color ? { color } : {}) } }
      : {})
  };
}

export function applyOverlayAppearance(
  overlay: Dialog,
  appearance: BuilderOverlayAppearance
): void {
  if (appearance.theme) overlay.setTheme(appearance.theme);
  if (appearance.size) overlay.setSize(appearance.size);
  if (appearance.colorScheme) overlay.setColorScheme(appearance.colorScheme);
  overlay.setRadius(appearance.radius);
  if (appearance.itemStyle?.background) {
    overlay.element.style.setProperty("--jso-custom-bg", appearance.itemStyle.background);
  } else {
    overlay.element.style.removeProperty("--jso-custom-bg");
  }
  if (appearance.itemStyle?.color) {
    overlay.element.style.setProperty("--jso-item-color", appearance.itemStyle.color);
  } else {
    overlay.element.style.removeProperty("--jso-item-color");
  }
}

export function bindEditorDialog(
  content: HTMLElement,
  appearance: BuilderOverlayAppearance = {}
): { dialog: EditorDialog; overlay: Dialog } {
  const listeners = new Set<() => void>();
  const overlay = createDialog(content, {
    label: content.querySelector("[data-editor-title]")?.textContent?.trim() || "Éditeur",
    closeOnBackdrop: true,
    ...appearance,
    onOpenChange(open) {
      if (!open) for (const listener of listeners) listener();
    }
  });
  content.dataset.dialog = "";
  overlay.element.dataset.dialog = "";
  const cancel = content.querySelector('[value="cancel"]');
  if (cancel instanceof HTMLButtonElement) {
    cancel.type = "button";
    cancel.addEventListener("click", () => overlay.close());
  }
  return {
    overlay,
    dialog: {
      showModal() {
        overlay.open();
      },
      close() {
        overlay.close();
      },
      addEventListener(_type, listener) {
        listeners.add(listener);
      },
      removeEventListener(_type, listener) {
        listeners.delete(listener);
      }
    }
  };
}
