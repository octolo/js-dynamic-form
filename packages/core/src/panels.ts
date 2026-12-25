import {
  createPopover,
  type OverlayColorScheme,
  type OverlaySize,
  type OverlayTheme,
  type Popover
} from "@octolo/js-overlay";
import { overlayAppearanceFrom } from "./overlay-appearance.ts";

const panelPopovers = new WeakMap<HTMLElement, Popover>();
const panelMounts = new WeakMap<HTMLElement, HTMLElement>();
const panelOwners = new WeakMap<HTMLElement, HTMLElement>();

function fitPanel(panel: HTMLElement): void {
  const popover = panelPopovers.get(panel);
  const mount = panelMounts.get(panel);
  if (!popover || !mount) return;
  const width = mount.getBoundingClientRect().width;
  if (width <= 0) return;
  popover.setWidth(`${width}px`);
}

const formTokens = [
  "--jdf-border-width",
  "--jdf-color",
  "--jdf-background",
  "--jdf-muted",
  "--jdf-border-color",
  "--jdf-border-soft",
  "--jdf-focus-color",
  "--jdf-hover",
  "--jdf-hover-text",
  "--jdf-radius",
  "--jdf-padding-block",
  "--jdf-padding-inline",
  "--jdf-control-height",
  "--jdf-content-color",
  "--jdf-theme-color",
  "--jdf-theme-text",
  "--jdf-theme-contrast",
  "--jdf-custom-radius"
] as const;

function syncPanelAppearance(panel: HTMLElement): void {
  const popover = panelPopovers.get(panel);
  const mount = panelMounts.get(panel);
  if (!popover || !mount) return;
  const appearance = overlayAppearanceFrom(mount);
  if (appearance.theme) popover.setTheme(appearance.theme as OverlayTheme);
  if (appearance.size) popover.setSize(appearance.size as OverlaySize);
  if (appearance.colorScheme) {
    popover.setColorScheme(appearance.colorScheme as OverlayColorScheme);
  }
  popover.setRadius(appearance.radius);
  popover.setItemStyle(appearance.itemStyle);
  const form = mount.closest(".jdf-form");
  const view = mount.ownerDocument.defaultView;
  if (!(form instanceof HTMLElement) || !view) return;
  const computed = view.getComputedStyle(form);
  for (const name of formTokens) {
    const value = computed.getPropertyValue(name).trim();
    if (value) popover.element.style.setProperty(name, value);
  }
  popover.element.style.color = computed.color;
  popover.element.style.font = computed.font;
}

export function mountPanel(
  panel: HTMLElement,
  label: string,
  mount: HTMLElement,
  trigger: HTMLElement
): Popover {
  panelPopovers.get(panel)?.destroy();
  const popover = createPopover(trigger, panel, {
    label,
    offset: 0,
    manual: true,
    ...overlayAppearanceFrom(mount)
  });
  panel.hidden = true;
  if (mount.dataset.truncate) panel.dataset.truncate = mount.dataset.truncate;
  panelPopovers.set(panel, popover);
  panelMounts.set(panel, mount);
  panelOwners.set(panel, mount);
  return popover;
}

export function panelOwner(panel: HTMLElement): HTMLElement | undefined {
  return panelOwners.get(panel);
}

export function panelPopover(panel: HTMLElement): Popover | undefined {
  return panelPopovers.get(panel);
}

export function openPanel(panel: HTMLElement): void {
  panel.hidden = false;
  fitPanel(panel);
  syncPanelAppearance(panel);
  panelPopovers.get(panel)?.open();
}

export function closePanel(panel: HTMLElement): void {
  panelPopovers.get(panel)?.close();
  panel.hidden = true;
}

export function destroyPanel(panel: HTMLElement): void {
  panelPopovers.get(panel)?.destroy();
  panelPopovers.delete(panel);
  panelMounts.delete(panel);
  panelOwners.delete(panel);
}
