import {
  createPopover,
  type OverlayColorScheme,
  type OverlaySize,
  type OverlayTheme,
  type Popover
} from "@octolo/js-overlay";
import { overlayAppearanceFrom, type FormOverlayAppearance } from "./overlay-appearance.ts";

const panelPopovers = new WeakMap<HTMLElement, Popover>();
const panelMounts = new WeakMap<HTMLElement, HTMLElement>();

function silentTrigger(panel: HTMLElement, mount: HTMLElement): HTMLButtonElement {
  const trigger = mount.ownerDocument.createElement("button");
  trigger.type = "button";
  trigger.hidden = true;
  trigger.tabIndex = -1;
  trigger.setAttribute("aria-hidden", "true");
  mount.append(trigger);
  return trigger;
}

function fitPanel(panel: HTMLElement): void {
  const popover = panelPopovers.get(panel);
  const mount = panelMounts.get(panel);
  if (!popover || !mount) return;
  const width = mount.getBoundingClientRect().width;
  if (width <= 0) return;
  popover.element.style.width = `${width}px`;
  popover.element.style.setProperty("--jso-width", `${width}px`);
}

function applyItemStyle(element: HTMLElement, appearance: FormOverlayAppearance): void {
  const background = appearance.itemStyle?.background;
  const color = appearance.itemStyle?.color;
  if (background) element.style.setProperty("--jso-custom-bg", background);
  else element.style.removeProperty("--jso-custom-bg");
  if (color) element.style.setProperty("--jso-item-color", color);
  else element.style.removeProperty("--jso-item-color");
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
  applyItemStyle(popover.element, appearance);
}

export function mountPanel(
  panel: HTMLElement,
  label: string,
  mount: HTMLElement,
  trigger?: HTMLElement
): Popover {
  panelPopovers.get(panel)?.destroy();
  const host = trigger ?? silentTrigger(panel, mount);
  const popover = createPopover(host, panel, {
    label,
    mount,
    offset: 0,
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
