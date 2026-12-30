import { escapeHtml } from "@octolo/js-dynamic-form";
import {
  canOwnChildren,
  fieldText,
  insertNode,
  listOwner,
  moveNode,
  nodeSavers,
  readOwn,
  saveField,
  saveRepeater
} from "./model.ts";
import type { BuilderApi, EditableConfig, EditableNode, EditSession } from "./types.ts";
import { createPopover } from "@octolo/js-overlay";
import {
  FIELD_TYPES,
  checkboxInput,
  clicked,
  presentationInputs,
  textInput,
  tooltipInputs
} from "./builder-view.ts";

export function typeSelect(node: EditableNode) {
  const options = Object.entries(FIELD_TYPES).map(([value, label]) => {
    const selected = node.inputType === value ? "selected" : "";
    return `<option value="${value}" ${selected}>${label}</option>`;
  }).join("");
  return `<label>Type<select name="inputType" data-input-type>${options}</select></label>`;
}

export function commonFieldInputs(node: EditableNode) {
  const services = node.services?.length ? JSON.stringify(node.services, null, 2) : "";
  return [
    typeSelect(node),
    textInput("label", "Label", node.label, "required"),
    textInput("name", "Clé des données", node.name, 'required pattern="[A-Za-z_][A-Za-z0-9_]*"'),
    textInput("help", "Texte d’aide", node.help),
    tooltipInputs(node),
    checkboxInput("required", "Obligatoire", node.required),
    checkboxInput("disabled", "Désactivé", node.disabled),
    `<input type="hidden" name="clearableConfigured" value="1">`,
    checkboxInput("clearable", "Effaçable", node.clearable === true),
    periodInputs(node),
    checkboxInput("repeatable", "Plusieurs valeurs", node.repeatable, "data-repeatable-toggle"),
    `<div data-repeatable-options>`,
    textInput("minItems", "Nombre minimum", node.minItems ?? 1, 'type="number" min="0"'),
    textInput("maxItems", "Nombre maximum", node.maxItems, 'type="number" min="1"'),
    textInput("addLabel", "Texte du bouton d’ajout", node.addLabel || "Ajouter"),
    textInput("removeLabel", "Texte du bouton de suppression", node.removeLabel || "Supprimer"),
    textInput("valueKey", "Clé de la valeur principale", node.valueKey || "value", 'pattern="[A-Za-z_][A-Za-z0-9_]*"'),
    `<label>Services iconiques (JSON)<textarea name="services" rows="10" placeholder='[{
  "type": "checkbox",
  "name": "preferred",
  "title": "Adresse préférée",
  "help": "Une seule adresse peut être préférée.",
  "position": "left",
  "exclusive": true,
  "required": true
}]'>${escapeHtml(services)}</textarea></label>`,
    `</div>`,
    presentationInputs(node),
    `<div data-type-options></div>`
  ].join("");
}

function periodValue(node: EditableNode) {
  const period = node.period;
  if (!period || typeof period !== "object") return { start: "", end: "", min: "", max: "", required: false };
  return {
    start: period.start || "",
    end: period.end || "",
    min: period.min || "",
    max: period.max || "",
    required: period.required === true
  };
}

export function periodInputs(node: EditableNode) {
  const period = periodValue(node);
  const enabled = node.period === true || typeof node.period === "object";
  return [
    checkboxInput("period", "Période", enabled, "data-period-toggle"),
    `<div data-period-options>`,
    textInput("periodStart", "Début de période", period.start, 'type="date"'),
    textInput("periodEnd", "Fin de période", period.end, 'type="date"'),
    textInput("periodMin", "Minimum de la période", period.min, 'type="date"'),
    textInput("periodMax", "Maximum de la période", period.max, 'type="date"'),
    checkboxInput("periodRequired", "Début obligatoire", period.required),
    `</div>`
  ].join("");
}

export function readonlyBox(node: EditableNode) {
  return checkboxInput("readonly", "Lecture seule", node.readonly);
}

export function selectedOption(value: string, current: string | undefined, label: string) {
  return `<option value="${value}"${current === value ? " selected" : ""}>${label}</option>`;
}

function advancedAppearance(node: EditableNode): string {
  return node.appearance === "autocomplete" || node.appearance === "otp" ? node.appearance : "";
}

function autocompleteForm(node: EditableNode, appearance: string): string {
  if (appearance !== "autocomplete") return "";
  return [
    `<label>Options (valeur|label|selected)<textarea name="options" rows="5" placeholder="paris|Paris|selected&#10;lyon|Lyon">${escapeHtml(optionLines(node))}</textarea></label>`,
    checkboxInput("freeValue", "Autoriser une valeur libre", node.freeValue)
  ].join("");
}

function otpForm(node: EditableNode, appearance: string): string {
  if (appearance !== "otp") return "";
  return [
    textInput("otpLength", "Nombre de cases", node.length || 6, 'type="number" min="4" max="8"'),
    `<label>Mode<select name="mode">${selectedOption("numeric", node.mode || "numeric", "Chiffres")}${selectedOption("text", node.mode, "Texte")}</select></label>`
  ].join("");
}

function formatForm(node: EditableNode, canFormat: boolean, appearance: string): string {
  if (!canFormat || appearance) return "";
  return [
    `<label>Format<select name="format" data-format><option value="">Aucun</option>${selectedOption("phone", node.format, "Téléphone")}${selectedOption("currency", node.format, "Montant")}${selectedOption("percent", node.format, "Pourcentage")}${selectedOption("iban", node.format, "IBAN")}</select></label>`,
    node.format === "phone" ? textInput("country", "Pays ISO", node.country || "", 'placeholder="FR" maxlength="2" autocapitalize="characters"') : "",
    node.format === "phone" ? textInput("countries", "Pays proposés", node.countries?.join(", "), 'placeholder="FR, BE, CH ou vide = tous"') : "",
    node.format === "currency" ? textInput("currency", "Devise", node.currency || "EUR", 'placeholder="EUR"') : ""
  ].join("");
}

export function advancedTextForm(node: EditableNode, type: string) {
  const canAutocomplete = type === "text" || type === "search";
  const canFormat = type === "text" || type === "tel";
  if (!canAutocomplete && !canFormat) return "";
  const appearance = advancedAppearance(node);
  const appearanceSelect = canAutocomplete
    ? `<label>Apparence<select name="appearance" data-appearance><option value="">Standard</option>${selectedOption("autocomplete", appearance, "Autocomplétion")}${type === "text" ? selectedOption("otp", appearance, "Code") : ""}</select></label>`
    : "";
  return [appearanceSelect, autocompleteForm(node, appearance), otpForm(node, appearance), formatForm(node, canFormat, appearance)].join("");
}

export function textFieldForm(node: EditableNode, type: string) {
  const reveal = type === "password"
    ? checkboxInput("revealable", "Bouton afficher/masquer", node.revealable !== false)
    : "";
  return [
    textInput("placeholder", "Placeholder", node.placeholder),
    textInput("value", "Valeur initiale", node.value),
    advancedTextForm(node, type),
    textInput("pattern", "Expression régulière", node.pattern, 'placeholder="Ex. [A-Za-z]+"'),
    textInput("minLength", "Longueur minimale", node.minLength, 'type="number" min="0"'),
    textInput("maxLength", "Longueur maximale", node.maxLength, 'type="number" min="0"'),
    readonlyBox(node),
    reveal
  ].join("");
}

export function measuredLimitType(type: string) {
  if (type === "number" || type === "range") return "number";
  return type;
}

export function dateRangeParts(node: EditableNode) {
  const value = node.value;
  if (!value || typeof value !== "object" || Array.isArray(value) || !("start" in value)) return { start: "", end: "" };
  return {
    start: value.start ? String(value.start) : "",
    end: value.end ? String(value.end) : ""
  };
}

function unitFormatForm(node: EditableNode): string {
  return [
    `<label>Format<select name="format" data-format><option value="">Aucun</option>${selectedOption("currency", node.format, "Montant")}${selectedOption("percent", node.format, "Pourcentage")}</select></label>`,
    node.format === "currency" ? textInput("currency", "Devise", node.currency || "EUR", 'placeholder="EUR"') : ""
  ].join("");
}

export function measuredFieldForm(node: EditableNode, type: string) {
  const limitAttributes = `type="${measuredLimitType(type)}" step="any"`;
  return [
    textInput("placeholder", "Placeholder", node.placeholder),
    textInput("value", "Valeur initiale", node.value),
    type === "number" ? unitFormatForm(node) : "",
    textInput("min", "Minimum", node.min, limitAttributes),
    textInput("max", "Maximum", node.max, limitAttributes),
    textInput("step", "Pas", node.step, 'placeholder="1 ou any"')
  ].join("");
}

export function intervalControlType(type: string) {
  if (type === "time-range") return "time";
  if (type === "datetime-range") return "datetime-local";
  return "date";
}

export function dateRangeFieldForm(node: EditableNode, type = "date-range") {
  const dates = dateRangeParts(node);
  const limit = `type="${intervalControlType(type)}"`;
  return [
    textInput("placeholder", "Placeholder", node.placeholder),
    textInput("rangeStart", "Début", dates.start, limit),
    textInput("rangeEnd", "Fin", dates.end, limit),
    textInput("min", "Minimum", node.min, limit),
    textInput("max", "Maximum", node.max, limit)
  ].join("");
}

export function textareaFieldForm(node: EditableNode) {
  return [
    textInput("placeholder", "Placeholder", node.placeholder),
    textInput("value", "Valeur initiale", node.value),
    textInput("minLength", "Longueur minimale", node.minLength, 'type="number" min="0"'),
    textInput("maxLength", "Longueur maximale", node.maxLength, 'type="number" min="0"'),
    textInput("rows", "Nombre de lignes", node.rows, 'type="number" min="1"'),
    readonlyBox(node)
  ].join("");
}

export function optionLines(node: EditableNode) {
  return (node.options || []).map(option => {
    const selected = option.selected || option.checked ? "selected" : "";
    return `${option.value}|${option.label}|${selected}`;
  }).join("\n");
}

function choiceAppearance(node: EditableNode, type: string): string {
  if (type === "radio") {
    const radioButton = node.appearance === "button";
    return `<label>Apparence<select name="appearance" data-appearance><option value="native"${radioButton ? "" : " selected"}>Native</option><option value="button"${radioButton ? " selected" : ""}>Bouton</option></select></label>`;
  }
  if (type !== "select") return "";
  const dual = node.appearance === "dual-list" && node.multiple;
  return `<label>Apparence<select name="appearance" data-appearance><option value="native"${dual ? "" : " selected"}>Native</option>${node.multiple ? `<option value="dual-list"${node.appearance === "dual-list" ? " selected" : ""}>Deux listes</option>` : ""}</select></label>`;
}

function dualListForm(node: EditableNode, type: string): string {
  if (type !== "select" || !node.multiple || node.appearance !== "dual-list") return "";
  return [
    checkboxInput("searchable", "Recherche", node.searchable),
    textInput("availableLabel", "Liste disponible", node.availableLabel || "Disponibles"),
    textInput("selectedLabel", "Liste sélectionnée", node.selectedLabel || "Sélectionnés"),
    textInput("availableSearchLabel", "Recherche disponible", node.availableSearchLabel || ""),
    textInput("selectedSearchLabel", "Recherche sélectionnée", node.selectedSearchLabel || ""),
    textInput("dualAddAllLabel", "Tout vers la droite", node.addAllLabel || "Tout vers la droite"),
    textInput("dualRemoveAllLabel", "Tout vers la gauche", node.removeAllLabel || "Tout vers la gauche")
  ].join("");
}

export function choiceFieldForm(node: EditableNode, type: string) {
  const multiple = type === "select"
    ? checkboxInput("multiple", "Sélection multiple", node.multiple, "data-multiple")
    : "";
  const invalidDual = type === "select" && node.appearance === "dual-list" && !node.multiple;
  const warning = invalidDual ? `<p data-config-error>La double liste nécessite une sélection multiple. L’aperçu utilise la liste native.</p>` : "";
  return [
    warning,
    `<label>Options (valeur|label|selected)<textarea name="options" rows="6" placeholder="fr|France|selected&#10;be|Belgique">${escapeHtml(optionLines(node))}</textarea></label>`,
    multiple,
    choiceAppearance(node, type),
    dualListForm(node, type)
  ].join("");
}

export function tagValueLines(node: EditableNode): string {
  if (Array.isArray(node.value)) return node.value.map(item => String(item)).join("\n");
  if (typeof node.value === "string" || typeof node.value === "number") return String(node.value);
  return "";
}

function selectApiTagFields(node: EditableNode, tags: boolean): string[] {
  if (!tags) return [textInput("value", "Valeur initiale", node.value)];
  return [
    `<label>Options locales (valeur|label|selected)<textarea name="options" rows="6" placeholder="design|Design|selected&#10;api|API">${escapeHtml(optionLines(node))}</textarea></label>`,
    `<p>Sans URL, les options locales sont utilisées. Avec une URL, la liste vient de l’API.</p>`,
    textInput("tagColor", "Couleur des étiquettes", node.tagColor, 'placeholder="#7c3aed, vide = contraste automatique"'),
    checkboxInput("freeValue", "Autoriser une valeur libre", node.freeValue),
    textInput("tagLimit", "Nombre maximum", node.limit, 'type="number" min="1" placeholder="Illimité"'),
    `<label>Valeurs initiales<textarea name="tagValues" rows="3" placeholder="Une valeur par ligne">${escapeHtml(tagValueLines(node))}</textarea></label>`
  ];
}

export function selectApiFieldForm(node: EditableNode) {
  const tags = node.appearance === "tags";
  const tagFields = selectApiTagFields(node, tags);
  return [
    `<label>Apparence<select name="appearance" data-appearance><option value="native"${tags ? "" : " selected"}>Liste</option><option value="tags"${tags ? " selected" : ""}>Étiquettes</option></select></label>`,
    ...tagFields.slice(0, 2),
    textInput("url", "URL de l’API", node.url, 'placeholder="https://dummyjson.com/users/search"'),
    checkboxInput("search", "Recherche", node.search),
    textInput("searchParam", "Paramètre de recherche", node.searchParam, 'placeholder="q, vide = recherche locale"'),
    textInput("listPath", "Chemin de la liste", node.listPath, 'placeholder="response.data.results"'),
    textInput("valuePath", "Chemin de la valeur", node.valuePath, 'placeholder="data.id"'),
    textInput("displayPath", "Chemin d’affichage", node.displayPath, 'placeholder="data.fullname"'),
    textInput("hintPath", "Chemin de distinction", node.hintPath, 'placeholder="data.email, facultatif"'),
    `<label>Affichage des choix<select name="optionDisplay"><option value="inline"${node.optionDisplay !== "stacked" ? " selected" : ""}>Sur une ligne</option><option value="stacked"${node.optionDisplay === "stacked" ? " selected" : ""}>Titre et sous-titre sur deux lignes</option></select></label>`,
    `<label>Affichage de la sélection<select name="selectedDisplay"><option value="inline"${!node.selectedDisplay || node.selectedDisplay === "inline" ? " selected" : ""}>Sur une ligne</option><option value="stacked"${node.selectedDisplay === "stacked" ? " selected" : ""}>Titre et sous-titre sur deux lignes</option><option value="below"${node.selectedDisplay === "below" ? " selected" : ""}>Sous-titre sous le champ</option></select></label>`,
    `<label>Troncature<select name="truncate"><option value=""${!node.truncate ? " selected" : ""}>Aucune</option><option value="all"${node.truncate === "all" ? " selected" : ""}>Choix et liste</option><option value="choice"${node.truncate === "choice" ? " selected" : ""}>Choix actif</option><option value="list"${node.truncate === "list" ? " selected" : ""}>Liste ouverte</option></select></label>`,
    textInput("placeholder", "Placeholder", node.placeholder),
    ...tagFields.slice(tags ? 2 : 0)
  ].join("");
}

export function jsonEditor(name: string, label: string, value: unknown, placeholder: string) {
  const content = value === undefined ? "" : JSON.stringify(value, null, 2);
  return `<label>${label}<textarea name="${name}" rows="6" placeholder="${escapeHtml(placeholder)}">${escapeHtml(content)}</textarea></label>`;
}

export function addressFieldForm(node: EditableNode) {
  const details = node.details || "after-select";
  return [
    textInput("url", "URL de l’API ou du proxy", node.url, 'required placeholder="https://api.exemple.fr/search"'),
    textInput("searchParam", "Paramètre de recherche", node.searchParam, 'placeholder="q"'),
    textInput("resultsPath", "Chemin des résultats", node.resultsPath, 'placeholder="features ou vide"'),
    textInput("displayPaths", "Chemins d’affichage", node.displayPaths?.join(", "), 'placeholder="properties.name, properties.city"'),
    textInput("minLength", "Longueur minimale", node.minLength, 'type="number" min="1"'),
    textInput("debounce", "Délai (ms)", node.debounce, 'type="number" min="0"'),
    textInput("limit", "Nombre de résultats", node.limit, 'type="number" min="1"'),
    `<label>Dépliage<select name="details"><option value="collapsed"${details === "collapsed" ? " selected" : ""}>Replié</option><option value="after-select"${details === "after-select" ? " selected" : ""}>Après sélection</option><option value="expanded"${details === "expanded" ? " selected" : ""}>Déplié</option></select></label>`,
    textInput("searchLabel", "Libellé de recherche", node.searchLabel),
    textInput("detailsLabel", "Libellé des détails", node.detailsLabel),
    textInput("attributionLabel", "Texte d’attribution", node.attributionLabel),
    textInput("attributionUrl", "URL d’attribution", node.attributionUrl, 'type="url"'),
    jsonEditor("params", "Paramètres statiques (JSON)", node.params, '{"lang":"fr"}'),
    jsonEditor("mappings", "Associations des champs (JSON)", node.mappings, '{"city":["address.city","address.town"]}'),
    jsonEditor("parts", "Champs affichés (JSON)", node.parts, '[{"key":"city","label":"Ville","group":"Adresse"}]'),
    jsonEditor("value", "Valeur initiale (JSON)", typeof node.value === "object" ? node.value : undefined, '{"city":"Paris","country":"France"}'),
    readonlyBox(node)
  ].join("");
}

export function fileFieldForm(node: EditableNode) {
  const dropzone = node.appearance === "dropzone";
  const details = dropzone ? [
    textInput("dropLabel", "Texte de dépôt", node.dropLabel || "Déposer un fichier"),
    textInput("browseLabel", "Texte de parcours", node.browseLabel || "Parcourir"),
    textInput("fileRemoveLabel", "Texte de suppression", node.removeLabel || "Retirer"),
    checkboxInput("showFileList", "Afficher les fichiers", node.showFileList !== false)
  ].join("") : "";
  return [
    `<label>Apparence<select name="appearance" data-appearance><option value="native"${dropzone ? "" : " selected"}>Natif</option><option value="dropzone"${dropzone ? " selected" : ""}>Glisser-déposer</option></select></label>`,
    textInput("accept", "Formats acceptés", node.accept, 'placeholder="image/*,.pdf"'),
    checkboxInput("multiple", "Plusieurs fichiers", node.multiple),
    details
  ].join("");
}

function checkboxAppearance(node: EditableNode): string {
  return node.appearance === "switch" || node.appearance === "button" || node.appearance === "icon"
    ? node.appearance
    : "checkbox";
}

function checkboxInitial(node: EditableNode, tristate: boolean): string {
  if (!tristate) return checkboxInput("checked", "Cochée par défaut", node.checked === true);
  const checkedState = node.checked === true ? "true" : node.checked === false ? "false" : "null";
  return `<label>État initial<select name="checkedState"><option value="null"${checkedState === "null" ? " selected" : ""}>Neutre</option><option value="true"${checkedState === "true" ? " selected" : ""}>Actif</option><option value="false"${checkedState === "false" ? " selected" : ""}>Inactif</option></select></label>`;
}

function checkboxIcons(node: EditableNode, appearance: string, tristate: boolean): string {
  if (appearance !== "icon") return "";
  return [
    checkboxInput("hideCheckboxLabel", "Masquer visuellement le texte", node.hideCheckboxLabel),
    textInput("trueIconClass", "Classe de l’icône active", node.stateIcons?.true?.class, 'placeholder="fa-solid fa-star"'),
    textInput("trueIconText", "Texte de l’icône active", node.stateIcons?.true?.text, 'placeholder="star"'),
    textInput("falseIconClass", "Classe de l’icône inactive", node.stateIcons?.false?.class),
    textInput("falseIconText", "Texte de l’icône inactive", node.stateIcons?.false?.text, 'placeholder="star_border"'),
    tristate ? textInput("nullIconClass", "Classe de l’icône neutre", node.stateIcons?.null?.class) : "",
    tristate ? textInput("nullIconText", "Texte de l’icône neutre", node.stateIcons?.null?.text) : ""
  ].join("");
}

function checkboxStateFields(node: EditableNode, appearance: string, tristate: boolean): string[] {
  const colored = appearance === "switch" || appearance === "button";
  return [
    appearance === "button" ? textInput("trueLabel", "Texte actif", node.stateLabels?.true, 'placeholder="Actif"') : "",
    appearance === "button" ? textInput("falseLabel", "Texte inactif", node.stateLabels?.false, 'placeholder="Inactif"') : "",
    appearance === "button" && tristate ? textInput("nullLabel", "Texte neutre", node.stateLabels?.null, 'placeholder="Neutre"') : "",
    colored ? textInput("falseColor", "Couleur inactive", node.stateColors?.false, 'placeholder="#cf222e"') : "",
    colored && tristate ? textInput("nullColor", "Couleur neutre", node.stateColors?.null, 'placeholder="#949494"') : "",
    colored ? textInput("trueColor", "Couleur active", node.stateColors?.true, 'placeholder="#1a7f37"') : ""
  ];
}

export function checkboxFieldForm(node: EditableNode) {
  const tristate = node.tristate === true;
  const appearance = checkboxAppearance(node);
  return [
    `<label>Apparence<select name="appearance" data-appearance><option value="checkbox"${appearance === "checkbox" ? " selected" : ""}>Case</option><option value="switch"${appearance === "switch" ? " selected" : ""}>Interrupteur</option><option value="button"${appearance === "button" ? " selected" : ""}>Bouton</option><option value="icon"${appearance === "icon" ? " selected" : ""}>Icône</option></select></label>`,
    checkboxInput("tristate", "Trois états", tristate, "data-tristate"),
    textInput("checkboxLabel", "Texte à côté de la case", node.checkboxLabel || node.label, "required"),
    ...checkboxStateFields(node, appearance, tristate),
    checkboxIcons(node, appearance, tristate),
    checkboxInitial(node, tristate),
    textInput("value", "Valeur HTML", node.value || "on")
  ].join("");
}

export function colorFieldForm(node: EditableNode) {
  return textInput("value", "Couleur initiale", node.value || "#000000", 'type="color"');
}

export function languageFieldForm(node: EditableNode) {
  const countries = typeof node.flags === "object" ? Object.entries(node.flags).map(([tag, country]) => `${tag}:${country}`).join(", ") : "";
  return [
    textInput("placeholder", "Placeholder", node.placeholder),
    textInput("value", "Valeur initiale", node.value, 'placeholder="fr"'),
    textInput("languages", "Langues proposées", node.languages?.join(", "), 'placeholder="fr, en, fr-CA ou vide = toutes"'),
    checkboxInput("flags", "Afficher un drapeau", Boolean(node.flags)),
    textInput("flagCountries", "Pays des drapeaux", countries, 'placeholder="en:GB, ou vide = pays principal"'),
    readonlyBox(node)
  ].join("");
}

export function imageFieldForm(node: EditableNode) {
  return [
    textInput("src", "URL de l’image", node.src, 'type="url" required'),
    textInput("alt", "Texte alternatif", node.alt, "required")
  ].join("");
}

export function triggerFieldForm(node: EditableNode) {
  return [
    textInput("value", "Valeur", node.value),
    textInput("previewLines", "Lignes d’aperçu", node.previewLines ?? 3, 'type="number" min="1"'),
    textInput("moreLabel", "Texte « lire la suite »", node.moreLabel || "Lire la suite"),
    textInput("lessLabel", "Texte « réduire »", node.lessLabel || "Réduire"),
    textInput("emptyLabel", "Texte si vide", node.emptyLabel)
  ].join("");
}

export function valueFieldForm(node: EditableNode) {
  return textInput("value", "Valeur", node.value);
}

export function emptyFieldForm(): string {
  return "";
}

export const typeForms = {
  text: textFieldForm,
  email: textFieldForm,
  password: textFieldForm,
  search: textFieldForm,
  tel: textFieldForm,
  url: textFieldForm,
  number: measuredFieldForm,
  range: measuredFieldForm,
  date: measuredFieldForm,
  "date-range": dateRangeFieldForm,
  "time-range": dateRangeFieldForm,
  "datetime-range": dateRangeFieldForm,
  "datetime-local": measuredFieldForm,
  month: measuredFieldForm,
  week: measuredFieldForm,
  time: measuredFieldForm,
  textarea: textareaFieldForm,
  select: choiceFieldForm,
  selectapi: selectApiFieldForm,
  address: addressFieldForm,
  trigger: triggerFieldForm,
  radio: choiceFieldForm,
  file: fileFieldForm,
  checkbox: checkboxFieldForm,
  color: colorFieldForm,
  language: languageFieldForm,
  image: imageFieldForm,
  hidden: valueFieldForm,
  button: valueFieldForm,
  submit: valueFieldForm,
  reset: valueFieldForm
};

export function renderTypeOptions(editorFields: HTMLElement, node: EditableNode) {
  const typeSelect = editorFields.querySelector("[data-input-type]");
  if (!(typeSelect instanceof HTMLSelectElement)) return;
  const type = typeSelect.value;
  const form = readOwn(typeForms, type);
  const render = typeof form === "function"
    ? form as (field: EditableNode, inputType: string) => string
    : emptyFieldForm;
  const options = editorFields.querySelector("[data-type-options]");
  if (options) options.innerHTML = render(node, type);
}

export function updateRepeatableOptions(editorFields: HTMLElement) {
  const toggle = editorFields.querySelector("[data-repeatable-toggle]");
  const options = editorFields.querySelector("[data-repeatable-options]");
  if (toggle instanceof HTMLInputElement && options instanceof HTMLElement) options.hidden = !toggle.checked;
}

export function updatePeriodOptions(editorFields: HTMLElement) {
  const toggle = editorFields.querySelector("[data-period-toggle]");
  const options = editorFields.querySelector("[data-period-options]");
  const type = editorFields.querySelector("[data-input-type]");
  const interval = type instanceof HTMLSelectElement
    && (type.value === "date-range" || type.value === "time-range" || type.value === "datetime-range");
  const label = toggle?.closest("label");
  if (label instanceof HTMLElement) label.hidden = interval;
  if (options instanceof HTMLElement) options.hidden = interval || !(toggle instanceof HTMLInputElement && toggle.checked);
}

export function editorTitle(session: EditSession, isNew: boolean, createLabel: string, editLabel: string) {
  const title = session.editorForm.querySelector("[data-editor-title]");
  if (title) title.textContent = isNew ? createLabel : editLabel;
}

export function openSeparatorEditor(session: EditSession, node: EditableNode, owner: string | null | undefined, isNew: boolean) {
  session.editing = { node, owner, isNew, ...(session.insert?.afterId ? { afterId: session.insert.afterId } : {}) };
  editorTitle(session, isNew, "Ajouter un séparateur", "Modifier le séparateur");
  const title = textInput("label", "Texte", node.label, 'placeholder="Facultatif"');
  const align = node.align === "left" || node.align === "right" ? node.align : "center";
  const position = `<label>Position<select name="align"><option value="left"${align === "left" ? " selected" : ""}>Gauche</option><option value="center"${align === "center" ? " selected" : ""}>Milieu</option><option value="right"${align === "right" ? " selected" : ""}>Droite</option></select></label>`;
  session.editorFields.innerHTML = title + position + tooltipInputs(node) + presentationInputs(node);
  session.dialog.showModal();
}

export function openRowEditor(session: EditSession, node: EditableNode) {
  session.editing = { node, isNew: false };
  editorTitle(session, false, "", "Modifier la ligne");
  const label = textInput("label", "Label", node.label);
  session.editorFields.innerHTML = label + tooltipInputs(node) + presentationInputs(node);
  session.dialog.showModal();
}

export function openBlockEditor(session: EditSession, node: EditableNode) {
  session.editing = { node, isNew: false };
  editorTitle(session, false, "", "Modifier le bloc");
  session.editorFields.innerHTML = presentationInputs(node);
  session.dialog.showModal();
}

export function openColumnsEditor(
  session: EditSession,
  node: EditableNode,
  owner: string | null | undefined,
  isNew: boolean
) {
  session.editing = { node, owner, isNew, ...(session.insert?.afterId ? { afterId: session.insert.afterId } : {}) };
  editorTitle(session, isNew, "Ajouter des colonnes", "Modifier les colonnes");
  session.editorFields.innerHTML = textInput(
    "columns",
    "Nombre de colonnes",
    node.columns ?? 2,
    'type="number" min="1" step="1" required'
  ) + presentationInputs(node);
  session.dialog.showModal();
}

export function openFieldsetEditor(session: EditSession, node: EditableNode) {
  session.editing = { node, isNew: false };
  editorTitle(session, false, "", "Modifier le fieldset");
  session.editorFields.innerHTML = textInput("legend", "Légende", node.legend) + tooltipInputs(node) + presentationInputs(node);
  session.dialog.showModal();
}

function currentInsert(session: EditSession) {
  return session.insert ?? { owner: "root" };
}

function addMenu(session: EditSession) {
  const menu = session.container.querySelector("[data-add-menu]");
  if (!(menu instanceof HTMLElement)) throw new TypeError("Missing add menu");
  return menu;
}

export function hideAddMenu(session: EditSession) {
  session.addPopover?.close();
  addMenu(session).hidden = true;
}

export function closeAddMenu(session: EditSession) {
  hideAddMenu(session);
  session.insert = null;
}

export function openAddMenu(session: EditSession, button: HTMLElement, api: BuilderApi) {
  const id = button.dataset.add;
  if (!id) return;
  if (id === "root") session.insert = { owner: "root" };
  else {
    const node = api.findNode(id);
    if (canOwnChildren(node)) session.insert = { owner: id };
    else {
      const owner = listOwner(api.config, id);
      if (!owner) return;
      session.insert = { owner, afterId: id };
    }
  }
  const menu = addMenu(session);
  session.addPopover?.destroy();
  menu.hidden = false;
  session.addButton = button;
  session.addPopover = createPopover(button, menu, {
    label: "Ajouter",
    mount: session.container,
    ...session.overlayAppearance?.()
  });
  session.addPopover.open();
  const first = menu.querySelector("button");
  if (first instanceof HTMLElement) first.focus();
}

export function openFieldEditor(session: EditSession, node: EditableNode, owner: string | null | undefined, isNew: boolean) {
  session.editing = { node, owner, isNew, ...(session.insert?.afterId ? { afterId: session.insert.afterId } : {}) };
  editorTitle(session, isNew, "Ajouter un input", "Modifier l’input");
  session.editorFields.innerHTML = commonFieldInputs(node);
  updateRepeatableOptions(session.editorFields);
  updatePeriodOptions(session.editorFields);
  renderTypeOptions(session.editorFields, node);
  session.editorFields.querySelector("[data-input-type]")?.addEventListener("change", () => {
    renderTypeOptions(session.editorFields, node);
    updatePeriodOptions(session.editorFields);
  });
  session.editorFields.querySelector("[data-period-toggle]")?.addEventListener("change", () => {
    updatePeriodOptions(session.editorFields);
  });
  session.editorFields.querySelector("[data-repeatable-toggle]")?.addEventListener("change", () => {
    updateRepeatableOptions(session.editorFields);
  });
  if (session.editorFields.dataset.appearanceBound !== "true") {
    session.editorFields.dataset.appearanceBound = "true";
    session.editorFields.addEventListener("change", (event) => {
      const target = event.target;
      const current = session.editing?.node;
      if (!(target instanceof Element) || !current || !target.matches("[data-appearance], [data-tristate], [data-multiple], [data-format]")) return;
      const form = session.editorFields.closest("form");
      if (!(form instanceof HTMLFormElement)) return;
      const draft = JSON.parse(JSON.stringify(current)) as EditableNode;
      try {
        saveField(draft, new FormData(form));
      } catch {
        return;
      }
      renderTypeOptions(session.editorFields, draft);
    });
  }
  session.dialog.showModal();
}

export function repeaterEditor(node: EditableNode) {
  return [
    textInput("label", "Label", node.label, "required"),
    textInput("name", "Clé des données", node.name, 'required pattern="[A-Za-z_][A-Za-z0-9_]*"'),
    textInput("itemName", "Nom d’un élément", node.form?.name ?? ""),
    checkboxInput("hideLabel", "Masquer le label", node.hideLabel),
    textInput("minItems", "Nombre minimum", node.minItems ?? 0, 'type="number" min="0"'),
    textInput("maxItems", "Nombre maximum", node.maxItems, 'type="number" min="1"'),
    textInput("addLabel", "Texte du bouton d’ajout", node.addLabel || "Ajouter"),
    textInput("removeLabel", "Texte du bouton de suppression", node.removeLabel || "Supprimer"),
    tooltipInputs(node),
    presentationInputs(node)
  ].join("");
}

export function openFormEditor(session: EditSession, node: EditableNode, owner: string | null | undefined, isNew: boolean) {
  session.editing = { node, owner, isNew, ...(session.insert?.afterId ? { afterId: session.insert.afterId } : {}) };
  editorTitle(session, isNew, "Ajouter un formulaire", "Modifier le formulaire");
  session.editorFields.innerHTML = repeaterEditor(node);
  session.dialog.showModal();
}

export function openRootEditor(session: EditSession, config: EditableConfig) {
  session.editing = { root: true };
  editorTitle(session, false, "", "Modifier le formulaire");
  session.editorFields.innerHTML = textInput("name", "Nom", config.name);
  session.dialog.showModal();
}

export function openEditor(session: EditSession, node: EditableNode | null) {
  if (!node) return;
  if (node.type === "field") return openFieldEditor(session, node, null, false);
  if (node.type === "row") return openRowEditor(session, node);
  if (node.type === "block") return openBlockEditor(session, node);
  if (node.type === "columns") return openColumnsEditor(session, node, null, false);
  if (node.type === "fieldset") return openFieldsetEditor(session, node);
  if (node.type === "separator") return openSeparatorEditor(session, node, null, false);
  return openFormEditor(session, node, null, false);
}


export function submitEditor(event: SubmitEvent, session: EditSession, api: BuilderApi) {
  if (!(event.submitter instanceof HTMLButtonElement) || event.submitter.value !== "save") return;
  event.preventDefault();
  if (!session.editorForm.reportValidity()) return;
  const data = new FormData(session.editorForm);
  const editing = session.editing;
  if (editing?.root) {
    const name = fieldText(data, "name");
    if (name) api.config.name = name;
    session.dialog.close();
    api.render();
    return;
  }
  if (!editing?.node) return;
  const save = readOwn(nodeSavers, editing.node.type);
  const apply = typeof save === "function"
    ? save as (node: EditableNode, formData: FormData) => void
    : saveRepeater;
  apply(editing.node, data);
  if (editing.isNew) insertNode(api.getList(editing.owner), editing.node, editing.afterId);
  session.insert = null;
  session.dialog.close();
  api.render();
}

export function createField(id: string) {
  return {
    _id: id,
    type: "field",
    inputType: "text",
    name: "",
    label: "Nouveau champ",
    placeholder: "",
    help: "",
    required: false
  };
}

export function createRepeater(id: string) {
  return {
    _id: id,
    type: "repeater",
    name: "",
    label: "Nouveau sous-formulaire",
    form: { name: "Élément", fields: [] }
  };
}

export function createSeparator(id: string) {
  return { _id: id, type: "separator", label: "" };
}

export function createRow(id: string) {
  return { _id: id, type: "row", label: "", fields: [] };
}

export function createBlock(id: string) {
  return { _id: id, type: "block", fields: [] };
}

export function createColumns(id: string) {
  return { _id: id, type: "columns", columns: 2, fields: [] };
}

export function createFieldset(id: string) {
  return { _id: id, type: "fieldset", legend: "", fields: [] };
}

export function addEmptyNode(
  api: BuilderApi,
  owner: string | null | undefined,
  create: (id: string) => EditableNode,
  afterId?: string | null
) {
  insertNode(api.getList(owner), create(api.nextNodeId()), afterId);
  api.render();
}

export function removeClickedNode(event: MouseEvent, api: BuilderApi) {
  const remove = clicked(event, "[data-delete]");
  if (!remove || !window.confirm("Supprimer cet élément ?")) return;
  api.removeNode(remove.dataset.delete);
  api.render();
}

function addFromMenu(session: EditSession, open: (owner: string) => void) {
  const target = currentInsert(session);
  hideAddMenu(session);
  open(target.owner);
}

export function onBuilderClick(event: MouseEvent, session: EditSession, api: BuilderApi) {
  const add = clicked(event, "[data-add]");
  if (add) return openAddMenu(session, add, api);
  const addField = clicked(event, "[data-add-field]");
  if (addField) return addFromMenu(session, (owner) => openFieldEditor(session, createField(api.nextNodeId()), owner, true));
  const addForm = clicked(event, "[data-add-form]");
  if (addForm) return addFromMenu(session, (owner) => openFormEditor(session, createRepeater(api.nextNodeId()), owner, true));
  const addRow = clicked(event, "[data-add-row]");
  if (addRow) {
    return addFromMenu(session, (owner) => {
      addEmptyNode(api, owner, createRow, session.insert?.afterId);
      session.insert = null;
    });
  }
  const addBlock = clicked(event, "[data-add-block]");
  if (addBlock) {
    return addFromMenu(session, (owner) => {
      addEmptyNode(api, owner, createBlock, session.insert?.afterId);
      session.insert = null;
    });
  }
  const addColumns = clicked(event, "[data-add-columns]");
  if (addColumns) {
    return addFromMenu(session, (owner) => openColumnsEditor(session, createColumns(api.nextNodeId()), owner, true));
  }
  const addFieldset = clicked(event, "[data-add-fieldset]");
  if (addFieldset) {
    return addFromMenu(session, (owner) => {
      addEmptyNode(api, owner, createFieldset, session.insert?.afterId);
      session.insert = null;
    });
  }
  const addSeparator = clicked(event, "[data-add-separator]");
  if (addSeparator) {
    return addFromMenu(session, (owner) => openSeparatorEditor(session, createSeparator(api.nextNodeId()), owner, true));
  }
  if (!clicked(event, "[data-add-menu]")) closeAddMenu(session);
  const up = clicked(event, "[data-up]");
  if (up) {
    moveNode(up.dataset.up, api.config.fields, -1);
    api.render();
    return;
  }
  const down = clicked(event, "[data-down]");
  if (down) {
    moveNode(down.dataset.down, api.config.fields, 1);
    api.render();
    return;
  }
  const edit = clicked(event, "[data-edit]");
  if (edit?.dataset.edit === "root") return openRootEditor(session, api.config);
  if (edit) return openEditor(session, api.findNode(edit.dataset.edit));
  removeClickedNode(event, api);
}


export function bindEditor(view: { builder: HTMLElement }, session: EditSession, api: BuilderApi): () => void {
  const onClick = (event: MouseEvent) => onBuilderClick(event, session, api);
  const onSubmit = (event: SubmitEvent) => submitEditor(event, session, api);
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Escape") closeAddMenu(session);
  };
  const onClose = () => {
    session.insert = null;
  };
  session.container.addEventListener("click", onClick);
  session.editorForm.addEventListener("submit", onSubmit);
  session.dialog.addEventListener("close", onClose);
  session.container.addEventListener("keydown", onKey);
  return () => {
    session.container.removeEventListener("click", onClick);
    session.editorForm.removeEventListener("submit", onSubmit);
    session.dialog.removeEventListener("close", onClose);
    session.container.removeEventListener("keydown", onKey);
  };
}
