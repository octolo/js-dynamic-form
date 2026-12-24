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

function fitPanel(panel: HTMLElement): void {
  const popover = panelPopovers.get(panel);
  const mount = panelMounts.get(panel);
  if (!popover || !mount) return;
  const width = mount.getBoundingClientRect().width;
  if (width <= 0) return;
  popover.setWidth(`${width}px`);
}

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
    mount,
    offset: 0,
    manual: true,
    ...overlayAppearanceFrom(mount)
  });
  panel.hidden = true;
  panelPopovers.set(panel, popover);
  panelMounts.set(panel, mount);
  return popover;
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
}
