import { writeOwn } from "./model.ts";
import type { EditableConfig, EditableNode } from "./types.ts";

export function updateClasses(config: EditableConfig, render: () => void, change: (names: string[]) => string[]) {
  const visit = (fields: EditableNode[] | undefined) => {
    for (const node of fields ?? []) {
      if (node.type === "field" || node.type === "row" || node.type === "block") {
        const names = change(String(node.class || "").split(/\s+/).filter(Boolean));
        if (names.length) node.class = names.join(" ");
        else delete node.class;
      }
      if (node.type === "row" || node.type === "block") visit(node.fields);
      if (node.type === "repeater") visit(node.form?.fields);
    }
  };
  visit(config.fields);
  render();
}

export function setBorderClass(config: EditableConfig, render: () => void, enabled: boolean) {
  updateClasses(config, render, (names) => {
    const next = names.filter(name => name !== "border");
    if (enabled) next.push("border");
    return next;
  });
}

export function setSizeClass(config: EditableConfig, render: () => void, size: string) {
  updateClasses(config, render, (names) => {
    const next = names.filter(name => name !== "small" && name !== "large");
    if (size) next.push(size);
    return next;
  });
}

const DISPLAY_SKIPPED_INPUTS = new Set(["button", "submit", "reset", "image", "hidden"]);

export function visitEditableNodes(fields: EditableNode[] | undefined, visit: (node: EditableNode) => void) {
  for (const node of fields ?? []) {
    visit(node);
    visitEditableNodes(node.fields, visit);
    visitEditableNodes(node.form?.fields, visit);
  }
}

export function setInputFlag(config: EditableConfig, render: () => void, property: "disabled" | "required", enabled: boolean) {
  visitEditableNodes(config.fields, (node) => {
    if (node.type !== "field" || (node.inputType && DISPLAY_SKIPPED_INPUTS.has(node.inputType))) return;
    if (enabled) writeOwn(node, property, true);
    else Reflect.deleteProperty(node, property);
  });
  render();
}

export function setLabelsVisible(config: EditableConfig, render: () => void, visible: boolean) {
  visitEditableNodes(config.fields, (node) => {
    if (node.type !== "field" && node.type !== "repeater") return;
    if (node.inputType === "hidden") return;
    if (visible) Reflect.deleteProperty(node, "hideLabel");
    else writeOwn(node, "hideLabel", true);
  });
  render();
}

export function setHelpVisible(config: EditableConfig, render: () => void, visible: boolean) {
  visitEditableNodes(config.fields, (node) => {
    if (node.type !== "field") return;
    if (visible) Reflect.deleteProperty(node, "hideHelp");
    else writeOwn(node, "hideHelp", true);
  });
  render();
}

export function setTooltipsVisible(config: EditableConfig, render: () => void, visible: boolean) {
  visitEditableNodes(config.fields, (node) => {
    if (node.inputType === "hidden") return;
    if (visible) Reflect.deleteProperty(node, "hideTooltip");
    else writeOwn(node, "hideTooltip", true);
  });
  render();
}
