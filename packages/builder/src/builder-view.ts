import { escapeHtml } from "@octolo/js-dynamic-form";
import { readOwn } from "./model.ts";
import type { EditableConfig, EditableNode, FormBuilderOptions } from "./types.ts";

export const FIELD_TYPES = {
  text: "Texte",
  email: "E-mail",
  password: "Mot de passe",
  search: "Recherche",
  tel: "Téléphone",
  url: "URL",
  number: "Nombre",
  range: "Curseur",
  date: "Date",
  "date-range": "Intervalle de dates",
  "time-range": "Intervalle d’heures",
  "datetime-range": "Intervalle de date et heure",
  "datetime-local": "Date et heure",
  month: "Mois",
  week: "Semaine",
  time: "Heure",
  color: "Couleur",
  file: "Fichier",
  hidden: "Caché",
  radio: "Boutons radio",
  textarea: "Zone de texte",
  checkbox: "Case à cocher",
  select: "Liste",
  selectapi: "Liste API",
  address: "Adresse",
  trigger: "Trigger",
  button: "Bouton",
  submit: "Bouton d’envoi",
  reset: "Bouton de réinitialisation",
  image: "Bouton image"
};

export function queryElement(root: ParentNode, selector: string): HTMLElement {
  const found = root.querySelector(selector);
  if (!(found instanceof HTMLElement)) throw new TypeError(`Missing ${selector}`);
  return found;
}

export function clicked(event: Event, selector: string): HTMLElement | null {
  if (!(event.target instanceof Element)) return null;
  const found = event.target.closest(selector);
  return found instanceof HTMLElement ? found : null;
}

export function formControl(event: Event): HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null {
  const target = event.target;
  if (target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement) return target;
  return null;
}


export function safeHref(value: unknown) {
  const text = String(value ?? "").trim();
  if (!text || /^[\s\u0000]*(javascript|vbscript|data):/i.test(text)) return "";
  return text;
}

export function textInput(name: string, label: string, value: unknown = "", attributes: string = "") {
  return `<label>${label}<input name="${name}" value="${escapeHtml(value)}" ${attributes}></label>`;
}

export function checked(enabled: boolean | undefined) {
  return enabled ? "checked" : "";
}

export function checkboxInput(name: string, label: string, enabled: boolean | undefined, attributes: string = "") {
  return `<label><input type="checkbox" name="${name}" ${attributes} ${checked(enabled)}> ${label}</label>`;
}

export function styleText(style: EditableNode['style']) {
  if (!style) return "";
  if (typeof style === "string") return style;
  return Object.entries(style).map(([property, value]) => `${property}: ${value}`).join("; ");
}


export function tooltipInputs(node: EditableNode) {
  return [
    textInput("tooltip", "Infobulle", node.tooltip),
    textInput("tooltipColor", "Couleur", node.tooltipColor, 'placeholder="Couleur globale"'),
    textInput("tooltipDelay", "Délai d’ouverture (ms)", node.tooltipDelay ?? "", 'type="number" min="0" step="1" placeholder="100"')
  ].join("");
}

function pixelInputValue(value: string | undefined) {
  if (!value) return "";
  const pixels = /^(\d+(?:\.\d+)?)px$/.exec(value)?.[1];
  if (pixels !== undefined) return pixels;
  return /^(?:0+(?:\.0+)?|\d+(?:\.\d+)?)$/.test(value) ? value : "";
}

export function presentationInputs(node: EditableNode) {
  const appearance = `<div class="jdfb-appearance-size">${
    textInput("radius", "Arrondi (px)", pixelInputValue(node.radius), 'type="number" min="0" step="1" placeholder="Défaut"')
  }${
    textInput("borderWidth", "Bordure (px)", pixelInputValue(node.borderWidth), 'type="number" min="0" step="1" placeholder="Défaut"')
  }</div>`;
  const classInput = textInput("class", "Classe CSS", node.class);
  const styleInput = textInput("style", "Style CSS", styleText(node.style));
  return appearance + classInput + styleInput;
}


export function actionIcon(name: string, id: string | undefined, title: string, symbol: string) {
  return `<button type="button" class="jdfb-icon" data-${name}="${id}" title="${title}" aria-label="${title}">${symbol}</button>`;
}

export function stackedActions(label: string, buttons: string) {
  return `<span class="jdfb-stack" role="group" aria-label="${label}">${buttons}</span>`;
}

export function editAddActions(id: string | undefined) {
  return stackedActions("Modifier et ajouter", `${actionIcon("edit", id, "Modifier", "⚙")}${actionIcon("add", id, "Ajouter", "+")}`);
}

export function moveActions(id: string | undefined) {
  return `<span class="jdfb-stack jdfb-move" role="group" aria-label="Déplacer">${actionIcon("up", id, "Monter", "▴")}${actionIcon("down", id, "Descendre", "▾")}</span>`;
}

export function nodeActions(id: string | undefined) {
  return `<span class="jdfb-actions">${editAddActions(id)}${moveActions(id)}${actionIcon("delete", id, "Supprimer", "×")}</span>`;
}

export function nestedActions(id: string | undefined, removable: boolean | undefined = true) {
  if (!removable) return `<span class="jdfb-actions">${editAddActions(id)}</span>`;
  return nodeActions(id);
}

export function addMenu() {
  const kinds = [
    ["field", "Input"],
    ["block", "Bloc"],
    ["columns", "Colonnes"],
    ["fieldset", "Fieldset"],
    ["form", "Formulaire"],
    ["row", "Ligne"],
    ["separator", "Séparateur"]
  ];
  const buttons = kinds.map(([kind, label]) =>
    `<button type="button" data-add-${kind}>${label}</button>`
  ).join("");
  return `<div class="jdfb-add-menu" data-add-menu hidden>${buttons}</div>`;
}

export function fieldTypeLabel(type: string | undefined) {
  return String(readOwn(FIELD_TYPES, type ?? "") || type || "");
}

export function renderFieldNode(node: EditableNode) {
  const typeLabel = escapeHtml(fieldTypeLabel(node.inputType));
  const label = escapeHtml(node.label);
  return `<div class="jdfb-item" data-node-id="${node._id}"><b class="jdfb-handle" draggable="true">☰</b><span class="jdfb-name" title="${label} (${typeLabel})">${label} <small>(${typeLabel})</small></span>${nodeActions(node._id)}</div>`;
}

export function renderSeparatorNode(node: EditableNode) {
  const label = escapeHtml(node.label || "Séparateur");
  return `<div class="jdfb-item" data-node-id="${node._id}"><b class="jdfb-handle" draggable="true">☰</b><span class="jdfb-name">${label} <small>(séparateur)</small></span>${nodeActions(node._id)}</div>`;
}

export function componentHeading(title: string | undefined, type: string) {
  const text = String(title || "").trim();
  const shown = escapeHtml(text || "Sans titre");
  return `<strong class="jdfb-name" title="${shown}"><span class="jdfb-title">${shown}</span><small>${escapeHtml(type)}</small></strong>`;
}

export function renderRowNode(node: EditableNode) {
  const list = renderList(node.fields, node._id, "row");
  return `<div class="jdfb-row" data-node-id="${node._id}"><div class="jdfb-nested-header"><b class="jdfb-handle" draggable="true">☰</b>${componentHeading(node.label, "row")}${nestedActions(node._id)}</div>${list}</div>`;
}

export function renderBlockNode(node: EditableNode) {
  const list = renderList(node.fields, node._id, "block");
  return `<div class="jdfb-block" data-node-id="${node._id}"><div class="jdfb-nested-header"><b class="jdfb-handle" draggable="true">☰</b>${componentHeading("", "bloc")}${nestedActions(node._id)}</div>${list}</div>`;
}

export function renderColumnsNode(node: EditableNode) {
  const title = `${node.columns ?? 2} colonnes`;
  const list = renderList(node.fields, node._id);
  return `<div class="jdfb-nested" data-node-id="${node._id}"><div class="jdfb-nested-header"><b class="jdfb-handle" draggable="true">☰</b>${componentHeading(title, "colonnes")}${nestedActions(node._id)}</div>${list}</div>`;
}

export function renderFieldsetNode(node: EditableNode) {
  const list = renderList(node.fields, node._id);
  return `<div class="jdfb-nested" data-node-id="${node._id}"><div class="jdfb-nested-header"><b class="jdfb-handle" draggable="true">☰</b>${componentHeading(node.legend, "fieldset")}${nestedActions(node._id)}</div>${list}</div>`;
}

export function renderRepeaterNode(node: EditableNode) {
  const list = renderList(node.form?.fields, node._id, "form");
  return `<div class="jdfb-nested" data-node-id="${node._id}"><div class="jdfb-nested-header"><b class="jdfb-handle" draggable="true">☰</b>${componentHeading(node.label, "form")}${nestedActions(node._id)}</div>${list}</div>`;
}

export function renderStructureNode(node: EditableNode): string {
  const render = readOwn(structureViews, node.type);
  if (typeof render === "function") return (render as (item: EditableNode) => string)(node);
  return renderRepeaterNode(node);
}

const structureViews = {
  field: renderFieldNode,
  separator: renderSeparatorNode,
  row: renderRowNode,
  block: renderBlockNode,
  columns: renderColumnsNode,
  fieldset: renderFieldsetNode
};

export function listClass(mode: string) {
  if (mode === "row") return " jdfb-row-list";
  if (mode === "block") return " jdfb-block-list";
  return "";
}

export function renderList(fields: EditableNode[] | undefined, owner: string | undefined, mode: string = "form") {
  const items = (fields ?? []).length
    ? (fields ?? []).map(renderStructureNode).join("")
    : `<button type="button" class="jdfb-empty-add" data-add="${escapeHtml(owner)}" aria-label="Ajouter">+</button>`;
  return `<div class="jdfb-list${listClass(mode)}" data-list="${owner}">${items}</div>`;
}

export function renderRoot(config: EditableConfig) {
  const list = renderList(config.fields, "root");
  return `<div class="jdfb-nested jdfb-root"><div class="jdfb-nested-header">${componentHeading(config.name, "form")}${nestedActions("root", false)}</div>${list}</div>`;
}


export function structureHeading(options: FormBuilderOptions, name: string) {
  const href = safeHref(options.structureTitleHref);
  if (href) {
    const title = escapeHtml(options.structureTitle || name);
    return `<h2><a href="${escapeHtml(href)}" title="Retour aux préréglages">‹ ${title}</a></h2>`;
  }
  return `<h2>${escapeHtml(options.structureTitle || "Structure")}</h2>`;
}

export function builderShell(options: FormBuilderOptions, name: string) {
  const heading = structureHeading(options, name);
  const formName = escapeHtml(name);
  return `<div class="jdfb">
      <div class="jdfb-layout">
        <div class="jdfb-section-heading jdfb-structure-heading">${heading}</div>
        <div class="jdfb-section-heading jdfb-preview-heading">
          <h2>Aperçu</h2>
          <span class="jdfb-preview-name" data-preview-name>${formName}</span>
        </div>
        <div class="jdfb-preview-bar jdfb-theme-bar" data-theme-select></div>
        <div class="jdfb-preview-bar jdfb-error-presets">
          <div data-error-presets></div>
          <div class="jdfb-error-actions">
            <button type="button" data-check-form>Vérifier les saisies</button>
            <button type="button" data-reset-values disabled>Reset avec valeurs</button>
            <button type="button" data-reset-form disabled>Reset complet</button>
          </div>
          <p class="jdfb-error-note">Les cases simulent une réponse du serveur. « Reset avec valeurs » remet les exemples après vérification. « Reset complet » efface les valeurs, pas la structure, dès qu’il y a une donnée ou une erreur.</p>
        </div>
        <div class="jdfb-structure" data-builder></div>
        <div class="jdfb-preview-column">
          <div data-preview></div>
          <details>
            <summary>Données du formulaire</summary>
            <pre class="jdfb-json" data-form-json></pre>
          </details>
        </div>
      </div>
      <details>
        <summary>Configuration JSON</summary>
        <pre class="jdfb-json" data-json></pre>
      </details>
      <details>
        <summary>Palette CSS JSON</summary>
        <pre class="jdfb-json" data-palette-json>{}</pre>
      </details>
      <dialog class="jdfb-dialog" data-dialog>
        <form method="dialog" data-editor-form>
          <h2 data-editor-title></h2>
          <div data-editor-fields></div>
          <menu>
            <button value="cancel">Annuler</button>
            <button value="save">Enregistrer</button>
          </menu>
        </form>
      </dialog>
      ${addMenu()}
    </div>`;
}
