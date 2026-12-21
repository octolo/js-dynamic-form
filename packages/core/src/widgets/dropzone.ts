import type { FieldConfig, TemplateContext, WidgetContext } from "../types.ts";
import { widgetSlots } from "../markup.ts";
import { escapeHtml } from "../text.ts";

interface AppearanceField {
  dropLabel?: string;
  browseLabel?: string;
  removeLabel?: string;
  showFileList?: boolean;
}

function appearanceField(field: FieldConfig | undefined): AppearanceField {
  return (field ?? {}) as AppearanceField;
}

function acceptedFile(file: File, accept: string): boolean {
  const tokens = accept.split(",").map(token => token.trim().toLowerCase()).filter(Boolean);
  if (!tokens.length) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return tokens.some((token) => {
    if (token.startsWith(".")) return name.endsWith(token);
    if (token.endsWith("/*")) return type.startsWith(token.slice(0, -1));
    return type === token;
  });
}

function assignFiles(input: HTMLInputElement, files: readonly File[]): void {
  const transfer = new DataTransfer();
  for (const file of files) transfer.items.add(file);
  input.files = transfer.files;
}

export function renderDropzone(context: TemplateContext): string {
  const field = appearanceField(context.field);
  const list = field.showFileList === false ? "" : `<ul data-dropzone-list></ul>`;
  const slots = context.renderServiceSlots ? widgetSlots(context.renderServiceSlots) : undefined;
  const surface = slots ? " jdf-list-surface" : "";
  return `<span class="jdf-dropzone${surface}" data-dropzone data-remove-label="${escapeHtml(field.removeLabel || "Retirer")}">${slots?.left ?? ""}<input class="jdf-dropzone-input" type="file"${context.attributes ?? ""} data-dropzone-input tabindex="-1"><span class="jdf-dropzone-surface" tabindex="0" role="button" data-dropzone-open><span data-dropzone-label>${escapeHtml(field.dropLabel || "Déposer un fichier")}</span><span data-dropzone-browse>${escapeHtml(field.browseLabel || "Parcourir")}</span></span>${list}${slots?.right ?? ""}</span>`;
}

export function mountDropzone(context: WidgetContext): () => void {
  const input = context.control;
  if (!(input instanceof HTMLInputElement) || input.type !== "file") throw new TypeError("Missing file input");
  const zone = context.host.querySelector("[data-dropzone]");
  const surface = context.host.querySelector("[data-dropzone-open]");
  if (!(zone instanceof HTMLElement) || !(surface instanceof HTMLElement)) throw new TypeError("Missing dropzone");
  if (input.disabled) surface.tabIndex = -1;
  const removeLabel = zone.dataset.removeLabel || "Retirer";
  let dragDepth = 0;

  const paint = () => {
    const list = zone.querySelector("[data-dropzone-list]");
    if (!(list instanceof HTMLElement)) return;
    list.replaceChildren();
    const files = [...(input.files ?? [])];
    for (const file of files) {
      const item = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = file.name;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = removeLabel;
      remove.addEventListener("click", () => {
        assignFiles(input, files.filter(candidate => candidate !== file));
        paint();
        context.notifyChange();
      });
      item.append(name, remove);
      list.append(item);
    }
    if (input.multiple && files.length > 1) {
      const clear = document.createElement("button");
      clear.type = "button";
      clear.textContent = "Tout retirer";
      clear.addEventListener("click", () => {
        assignFiles(input, []);
        paint();
        context.notifyChange();
      });
      list.append(clear);
    }
  };

  const open = () => {
    if (!input.disabled) input.click();
  };
  const onClick = (event: Event) => {
    if (event.target instanceof Element && event.target.closest("[data-dropzone-list] button")) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (input.closest("label")) return;
    open();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    open();
  };
  const onDragEnter = (event: DragEvent) => {
    event.preventDefault();
    if (input.disabled) return;
    dragDepth += 1;
    zone.dataset.drag = "true";
  };
  const onDragOver = (event: DragEvent) => event.preventDefault();
  const onDragLeave = (event: DragEvent) => {
    event.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
    if (!dragDepth) delete zone.dataset.drag;
  };
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    dragDepth = 0;
    delete zone.dataset.drag;
    if (input.disabled) return;
    const files = [...(event.dataTransfer?.files ?? [])].filter(file => acceptedFile(file, input.accept));
    const next = input.multiple ? files : files.slice(0, 1);
    assignFiles(input, next);
    paint();
    context.notifyChange();
  };
  const onChange = () => paint();
  const onReset = () => setTimeout(paint, 0);
  zone.addEventListener("click", onClick);
  surface.addEventListener("keydown", onKeyDown);
  zone.addEventListener("dragenter", onDragEnter);
  zone.addEventListener("dragover", onDragOver);
  zone.addEventListener("dragleave", onDragLeave);
  zone.addEventListener("drop", onDrop);
  input.addEventListener("change", onChange);
  context.form.addEventListener("reset", onReset);
  paint();
  return () => {
    zone.removeEventListener("click", onClick);
    surface.removeEventListener("keydown", onKeyDown);
    zone.removeEventListener("dragenter", onDragEnter);
    zone.removeEventListener("dragover", onDragOver);
    zone.removeEventListener("dragleave", onDragLeave);
    zone.removeEventListener("drop", onDrop);
    input.removeEventListener("change", onChange);
    context.form.removeEventListener("reset", onReset);
    delete zone.dataset.drag;
  };
}
