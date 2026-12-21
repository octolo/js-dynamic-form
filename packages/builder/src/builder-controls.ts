import type { FieldService } from "@octolo/js-dynamic-form";
import { writeOwn } from "./model.ts";
import type { EditableConfig, EditableNode } from "./types.ts";

function classHost(node: EditableNode): boolean {
  return node.type === "field" || node.type === "row" || node.type === "block" || node.type === "columns";
}

function applyClassNames(node: EditableNode, change: (names: string[]) => string[]): void {
  if (!classHost(node)) return;
  const names = change(String(node.class || "").split(/\s+/).filter(Boolean));
  if (names.length) node.class = names.join(" ");
  else delete node.class;
}

export function updateClasses(config: EditableConfig, render: () => void, change: (names: string[]) => string[]) {
  const visit = (fields: EditableNode[] | undefined) => {
    for (const node of fields ?? []) {
      applyClassNames(node, change);
      if (node.type === "row" || node.type === "block" || node.type === "columns" || node.type === "fieldset") visit(node.fields);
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

export function setInputFlag(config: EditableConfig, render: () => void, property: "disabled" | "required" | "clearable", enabled: boolean) {
  visitEditableNodes(config.fields, (node) => {
    if (node.type !== "field" || (node.inputType && DISPLAY_SKIPPED_INPUTS.has(node.inputType))) return;
    if (property === "clearable" && node.widget && node.widget !== "address") return;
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

const PERIOD_SKIPPED_INPUTS = new Set([
  ...DISPLAY_SKIPPED_INPUTS,
  "date-range",
  "time-range",
  "datetime-range"
]);

const injectedRepeatable = new WeakMap<EditableNode, { minItems?: boolean; addLabel?: boolean; removeLabel?: boolean }>();
const releasedExclusive = new WeakMap<FieldService, { required: boolean }>();
const releasedPeriods = new WeakMap<EditableNode, NonNullable<EditableNode["period"]>>();

function releaseExclusiveServices(node: EditableNode) {
  for (const service of node.services ?? []) {
    if (!service.exclusive) continue;
    releasedExclusive.set(service, { required: service.required === true });
    Reflect.deleteProperty(service, "exclusive");
    Reflect.deleteProperty(service, "required");
  }
}

function restoreExclusiveServices(node: EditableNode) {
  for (const service of node.services ?? []) {
    const saved = releasedExclusive.get(service);
    if (!saved) continue;
    writeOwn(service, "exclusive", true);
    if (saved.required) writeOwn(service, "required", true);
  }
}

function enableRepeatable(node: EditableNode): void {
  if (node.repeatable !== true) {
    const marks: { minItems?: boolean; addLabel?: boolean; removeLabel?: boolean } = {};
    if (node.minItems == null) {
      writeOwn(node, "minItems", 1);
      marks.minItems = true;
    }
    if (!node.addLabel) {
      writeOwn(node, "addLabel", "Ajouter");
      marks.addLabel = true;
    }
    if (!node.removeLabel) {
      writeOwn(node, "removeLabel", "Supprimer");
      marks.removeLabel = true;
    }
    injectedRepeatable.set(node, marks);
  }
  writeOwn(node, "repeatable", true);
  restoreExclusiveServices(node);
}

function disableRepeatable(node: EditableNode): void {
  Reflect.deleteProperty(node, "repeatable");
  const marks = injectedRepeatable.get(node);
  if (marks?.minItems) Reflect.deleteProperty(node, "minItems");
  if (marks?.addLabel) Reflect.deleteProperty(node, "addLabel");
  if (marks?.removeLabel) Reflect.deleteProperty(node, "removeLabel");
  if (marks) injectedRepeatable.delete(node);
  releaseExclusiveServices(node);
}

export function setRepeatable(config: EditableConfig, render: () => void, enabled: boolean) {
  visitEditableNodes(config.fields, (node) => {
    if (node.type !== "field" || (node.inputType && DISPLAY_SKIPPED_INPUTS.has(node.inputType))) return;
    if (enabled) enableRepeatable(node);
    else disableRepeatable(node);
  });
  render();
}

function unicodeServices(): FieldService[] {
  return [
    {
      type: "checkbox",
      name: "preferred",
      title: "Préféré",
      help: "Marque cette valeur comme préférée.",
      position: "left",
      stateIcons: { true: { text: "★" }, false: { text: "☆" } }
    },
    {
      type: "checkbox",
      name: "marketing",
      title: "Démarchage marketing autorisé",
      help: "Autorise l’envoi de messages commerciaux.",
      stateIcons: { true: { text: "📣" }, false: { text: "🚫" } }
    },
    {
      type: "checkbox",
      name: "verified",
      title: "Vérifié",
      help: "Indique que cette valeur a été confirmée.",
      stateIcons: { true: { text: "✓" }, false: { text: "○" } }
    }
  ];
}

interface UnicodeSnapshot {
  services?: FieldService[];
  valueKey?: string;
  hadValueKey: boolean;
}

const unicodeSnapshots = new WeakMap<EditableNode, UnicodeSnapshot>();

function enableUnicode(node: EditableNode): void {
  if (unicodeSnapshots.has(node)) return;
  const snapshot: UnicodeSnapshot = { hadValueKey: node.valueKey != null };
  if (node.services) snapshot.services = node.services;
  if (node.valueKey != null) snapshot.valueKey = node.valueKey;
  unicodeSnapshots.set(node, snapshot);
  writeOwn(node, "services", unicodeServices());
  if (!node.valueKey) writeOwn(node, "valueKey", "value");
}

function disableUnicode(node: EditableNode): void {
  const saved = unicodeSnapshots.get(node);
  if (!saved) return;
  unicodeSnapshots.delete(node);
  if (saved.services) writeOwn(node, "services", saved.services);
  else Reflect.deleteProperty(node, "services");
  if (!saved.hadValueKey) Reflect.deleteProperty(node, "valueKey");
  else if (saved.valueKey != null) writeOwn(node, "valueKey", saved.valueKey);
}

export function setUnicodeServices(config: EditableConfig, render: () => void, enabled: boolean) {
  visitEditableNodes(config.fields, (node) => {
    if (node.type !== "field" || (node.inputType && DISPLAY_SKIPPED_INPUTS.has(node.inputType))) return;
    if (enabled) enableUnicode(node);
    else disableUnicode(node);
  });
  render();
}

export function setFieldPeriod(config: EditableConfig, render: () => void, enabled: boolean) {
  visitEditableNodes(config.fields, (node) => {
    if (node.type !== "field" || (node.inputType && PERIOD_SKIPPED_INPUTS.has(node.inputType))) return;
    if (enabled) {
      if (node.period != null && node.period !== false) return;
      const saved = releasedPeriods.get(node);
      writeOwn(node, "period", saved ?? true);
      return;
    }
    if (node.period == null || node.period === false) return;
    releasedPeriods.set(node, node.period);
    Reflect.deleteProperty(node, "period");
  });
  render();
}
