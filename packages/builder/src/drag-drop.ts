import type { BuilderApi, DragState, DropPoint, EditableNode } from "./types.ts";
import { clicked } from "./builder-view.ts";

export function clearDropHint(builder: HTMLElement) {
  for (const element of builder.querySelectorAll(".jdfb-drop-before, .jdfb-drop-after, .jdfb-drop-target")) {
    element.classList.remove("jdfb-drop-before", "jdfb-drop-after", "jdfb-drop-horizontal", "jdfb-drop-target");
  }
}

export function dropAllowed(listElement: HTMLElement | null, draggedId: string | null, find: (id: string) => EditableNode | null) {
  if (!draggedId || !listElement || listElement.closest(`[data-node-id="${draggedId}"]`)) return false;
  return Boolean(find(draggedId));
}

export function insertionPoint(listElement: HTMLElement | null, draggedId: string | null, x: number, y: number): DropPoint | null {
  if (!listElement) return null;
  const items = [...listElement.querySelectorAll(":scope > [data-node-id]")].filter(
    (item): item is HTMLElement => item instanceof HTMLElement && item.dataset.nodeId !== draggedId
  );
  let best = null;
  let bestDistance = Infinity;
  for (const item of items) {
    const rect = item.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const distance = (x - centerX) ** 2 + (y - centerY) ** 2;
    if (distance >= bestDistance) continue;
    bestDistance = distance;
    const horizontal = Math.abs(x - centerX) / rect.width > Math.abs(y - centerY) / rect.height;
    const before = horizontal ? x < centerX : y < centerY;
    best = { id: item.dataset.nodeId ?? "", before, horizontal };
  }
  return best;
}

export function showDropHint(builder: HTMLElement, listElement: HTMLElement | null, point: DropPoint | null) {
  clearDropHint(builder);
  if (!listElement) return;
  listElement.classList.add("jdfb-drop-target");
  if (!point) return;
  const target = listElement.querySelector(`:scope > [data-node-id="${point.id}"]`);
  if (!target) return;
  target.classList.add(point.before ? "jdfb-drop-before" : "jdfb-drop-after");
  target.classList.toggle("jdfb-drop-horizontal", point.horizontal);
}

export function onDragStart(event: DragEvent, drag: DragState) {
  const handle = clicked(event, ".jdfb-handle");
  const item = handle?.closest("[data-node-id]");
  if (!handle || !(item instanceof HTMLElement)) return;
  event.stopPropagation();
  drag.id = item.dataset.nodeId ?? null;
  if (!drag.id || !event.dataTransfer) return;
  event.dataTransfer.setData("text/plain", drag.id);
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setDragImage(item, 16, 16);
  item.classList.add("jdfb-dragging");
}

export function onDragOver(event: DragEvent, drag: DragState, builder: HTMLElement, api: BuilderApi) {
  const listElement = clicked(event, "[data-list]");
  if (!dropAllowed(listElement, drag.id, api.findNode)) {
    clearDropHint(builder);
    return;
  }
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  showDropHint(builder, listElement, insertionPoint(listElement, drag.id, event.clientX, event.clientY));
}

export function onDrop(event: DragEvent, drag: DragState, builder: HTMLElement, api: BuilderApi) {
  const listElement = clicked(event, "[data-list]");
  if (!dropAllowed(listElement, drag.id, api.findNode)) return;
  event.preventDefault();
  const point = insertionPoint(listElement, drag.id, event.clientX, event.clientY);
  const node = api.removeNode(drag.id);
  if (!node || !listElement) return;
  const list = api.getList(listElement.dataset.list);
  let index = list.length;
  if (point) {
    const targetIndex = list.findIndex(item => item._id === point.id);
    if (targetIndex >= 0) index = point.before ? targetIndex : targetIndex + 1;
  }
  list.splice(index, 0, node);
  drag.id = null;
  clearDropHint(builder);
  api.render();
}

export function onDragEnd(drag: DragState, builder: HTMLElement) {
  drag.id = null;
  clearDropHint(builder);
  for (const element of builder.querySelectorAll(".jdfb-dragging")) {
    element.classList.remove("jdfb-dragging");
  }
}

export function bindDrag(builder: HTMLElement, api: BuilderApi): () => void {
  const drag: DragState = { id: null };
  const start = (event: DragEvent) => onDragStart(event, drag);
  const over = (event: DragEvent) => onDragOver(event, drag, builder, api);
  const drop = (event: DragEvent) => onDrop(event, drag, builder, api);
  const end = () => onDragEnd(drag, builder);
  builder.addEventListener("dragstart", start);
  builder.addEventListener("dragover", over);
  builder.addEventListener("drop", drop);
  builder.addEventListener("dragend", end);
  return () => {
    builder.removeEventListener("dragstart", start);
    builder.removeEventListener("dragover", over);
    builder.removeEventListener("drop", drop);
    builder.removeEventListener("dragend", end);
  };
}
