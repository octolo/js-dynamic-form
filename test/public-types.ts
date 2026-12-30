import type {
  ColorScheme,
  FormOptions,
  FormWidget,
  TemplateContext,
  AddressField,
  AddressValue,
  BlockConfig,
  ButtonField,
  CheckboxField,
  ColumnsConfig,
  ColorField,
  FieldsetConfig,
  FileField,
  FormConfig,
  FieldInstance,
  FormValue,
  HiddenField,
  ImageField,
  AutocompleteField,
  DateRangeField,
  DateTimeRangeField,
  TimeRangeField,
  FormattedTextField,
  MeasuredField,
  CalendarField,
  TimezoneField,
  LanguageField,
  OtpField,
  PasswordField,
  RadioField,
  RepeaterConfig,
  RowConfig,
  SelectApiField,
  SelectField,
  SeparatorConfig,
  TriggerField,
  TextareaField,
  TextField
} from "@octolo/js-dynamic-form";
import { createSemanticPalette, setFormErrors } from "@octolo/js-dynamic-form";

declare const errorForm: HTMLFormElement;
setFormErrors(errorForm, { issues: [{ name: "email", message: "Invalid" }] }, response => ({
  fields: Object.fromEntries(response.issues.map(issue => [issue.name, issue.message]))
}));

const triggerField = {
  type: "field",
  inputType: "trigger",
  name: "body",
  label: "Corps",
  previewLines: 3,
  moreLabel: "Lire la suite",
  value: "<p>Bonjour</p>"
} satisfies TriggerField;

const text = {
  type: "field",
  inputType: "text",
  name: "title",
  label: "Titre",
  required: true,
  pattern: "[A-Z]+",
  minLength: 1,
  maxLength: 20
} satisfies TextField;

const email = {
  type: "field",
  inputType: "email",
  name: "email",
  label: "E-mail"
} satisfies TextField;

const datedRole = {
  type: "field",
  inputType: "text",
  name: "role",
  label: "Fonction",
  value: "Directrice",
  repeatable: true,
  orderPosition: "left",
  removePosition: "right",
  orderVerticalPosition: "top",
  removeVerticalPosition: "bottom",
  services: [{ type: "checkbox", name: "favorite", title: "Favorite", verticalPosition: "bottom" }],
  period: { start: "2024-01-01", end: null, required: false }
} satisfies TextField;

const password = {
  type: "field",
  inputType: "password",
  name: "password",
  label: "Mot de passe",
  revealable: true
} satisfies PasswordField;

const search = { type: "field", inputType: "search", name: "q", label: "Recherche" } satisfies TextField;
const tel = { type: "field", inputType: "tel", name: "phone", label: "Téléphone" } satisfies TextField;
const autocomplete = {
  type: "field",
  inputType: "search",
  name: "city",
  label: "Ville",
  appearance: "autocomplete",
  freeValue: true,
  options: [{ value: "paris", label: "Paris" }]
} satisfies AutocompleteField;
const otp = {
  type: "field",
  inputType: "text",
  name: "code",
  label: "Code",
  appearance: "otp",
  length: 6,
  mode: "numeric"
} satisfies OtpField;
const formattedPhone = {
  type: "field",
  inputType: "tel",
  name: "formattedPhone",
  label: "Téléphone formaté",
  format: "phone",
  country: "FR"
} satisfies FormattedTextField;
const currency = {
  type: "field",
  inputType: "text",
  name: "amount",
  label: "Montant",
  format: "currency",
  currency: "EUR",
  unitPosition: "left"
} satisfies FormattedTextField;
const percent = {
  type: "field",
  inputType: "text",
  name: "share",
  label: "Part",
  format: "percent"
} satisfies FormattedTextField;
const priced = {
  type: "field",
  inputType: "number",
  name: "price",
  label: "Prix",
  format: "currency",
  currency: "EUR",
  min: 0,
  step: "0.01",
  value: 42
} satisfies FormattedTextField;
const iban = {
  type: "field",
  inputType: "text",
  name: "iban",
  label: "IBAN",
  format: "iban"
} satisfies FormattedTextField;
const url = { type: "field", inputType: "url", name: "site", label: "Site" } satisfies TextField;

const number = {
  type: "field",
  inputType: "number",
  name: "age",
  label: "Âge",
  min: 0,
  max: 120,
  step: 1
} satisfies MeasuredField;

const range = { type: "field", inputType: "range", name: "level", label: "Niveau", min: 0, max: 10 } satisfies MeasuredField;
const date = { type: "field", inputType: "date", name: "day", label: "Jour", min: "2026-01-01" } satisfies MeasuredField;
const calendar = { type: "field", inputType: "calendar", name: "visit", label: "Visite", value: "2026-11-09", weekStartsOn: 1 } satisfies CalendarField;
const timezone = { type: "field", inputType: "timezone", name: "zone", label: "Fuseau", value: "Europe/Paris" } satisfies TimezoneField;
const language = { type: "field", inputType: "language", name: "language", label: "Langue", languages: ["fr", "en"], flags: { en: "GB" } } satisfies LanguageField;
const dateRange = {
  type: "field",
  inputType: "date-range",
  name: "stay",
  label: "Séjour",
  min: "2026-01-01",
  max: "2026-12-31",
  value: { start: "2026-11-09", end: "2026-11-16" }
} satisfies DateRangeField;
const timeRange = {
  type: "field",
  inputType: "time-range",
  name: "shift",
  label: "Horaire",
  min: "08:00",
  max: "18:00",
  value: { start: "09:00", end: "12:30" }
} satisfies TimeRangeField;
const dateTimeRange = {
  type: "field",
  inputType: "datetime-range",
  name: "slot",
  label: "Créneau",
  min: "2026-11-09T08:00",
  max: "2026-11-09T18:00",
  value: { start: "2026-11-09T09:00", end: "2026-11-09T12:30" }
} satisfies DateTimeRangeField;
const dateTime = { type: "field", inputType: "datetime-local", name: "at", label: "Quand" } satisfies MeasuredField;
const month = { type: "field", inputType: "month", name: "month", label: "Mois" } satisfies MeasuredField;
const week = { type: "field", inputType: "week", name: "week", label: "Semaine" } satisfies MeasuredField;
const time = { type: "field", inputType: "time", name: "time", label: "Heure" } satisfies MeasuredField;
const color = { type: "field", inputType: "color", name: "color", label: "Couleur", value: "#000000" } satisfies ColorField;

const file = {
  type: "field",
  inputType: "file",
  name: "files",
  label: "Fichiers",
  accept: "image/*",
  multiple: true
} satisfies FileField;

const hidden = { type: "field", inputType: "hidden", name: "token", label: "Jeton", value: "abc" } satisfies HiddenField;

const radio = {
  type: "field",
  inputType: "radio",
  name: "size",
  label: "Taille",
  options: [{ value: "s", label: "S" }, { value: "l", label: "L", checked: true }]
} satisfies RadioField;

const checkbox = {
  type: "field",
  inputType: "checkbox",
  name: "ok",
  label: "Accord",
  checkboxLabel: "J’accepte",
  checked: true
} satisfies CheckboxField;

const publication = {
  type: "field",
  inputType: "checkbox",
  name: "state",
  label: "État",
  appearance: "switch",
  tristate: true,
  checked: null
} satisfies CheckboxField;

const published = {
  type: "field",
  inputType: "checkbox",
  name: "published",
  label: "Publication",
  appearance: "button",
  tristate: true,
  checked: null,
  stateLabels: { true: "Actif", false: "Inactif", null: "Neutre" }
} satisfies CheckboxField;

const select = {
  type: "field",
  inputType: "select",
  name: "country",
  label: "Pays",
  multiple: true,
  appearance: "dual-list",
  searchable: true,
  options: [{ value: "fr", label: "France", selected: true }]
} satisfies SelectField;

const selectApi = {
  type: "field",
  inputType: "selectapi",
  name: "person",
  label: "Personne",
  url: "https://exemple.fr/people",
  listPath: "data.results",
  valuePath: "id",
  displayPath: "name",
  hintPath: "email",
  optionDisplay: "stacked",
  selectedDisplay: "below",
  search: true,
  searchParam: "q"
} satisfies SelectApiField;

const address = {
  type: "field",
  inputType: "address",
  name: "shipping",
  label: "Adresse",
  url: "https://photon.komoot.io/api",
  resultsPath: "features",
  displayPaths: ["properties.name", "properties.city"],
  mappings: {
    city: ["properties.city", "properties.town"],
    addressLine1: {
      paths: ["properties.housenumber", "properties.street"],
      strategy: "join"
    }
  },
  parts: [{ key: "city", label: "Ville", group: "Essentiels" }],
  value: { city: "Paris", country: "France" }
} satisfies AddressField;

const addressValue = { city: "Paris", country: "France" } satisfies AddressValue;

const textarea = {
  type: "field",
  inputType: "textarea",
  name: "body",
  label: "Message",
  rows: 4
} satisfies TextareaField;

const button = { type: "field", inputType: "button", name: "extra", label: "Extra", value: "Plus" } satisfies ButtonField;
const submit = { type: "field", inputType: "submit", name: "send", label: "Envoyer", value: "Envoyer" } satisfies ButtonField;
const reset = { type: "field", inputType: "reset", name: "reset", label: "Effacer" } satisfies ButtonField;

const image = {
  type: "field",
  inputType: "image",
  name: "send",
  label: "Envoyer",
  src: "/send.png",
  alt: "Envoyer"
} satisfies ImageField;

const separator = { type: "separator", label: "Adresse", align: "left" } satisfies SeparatorConfig;
const row = {
  type: "row",
  label: "Nom",
  fields: [
    { type: "field", inputType: "text", name: "first", label: "Prénom" },
    { type: "field", inputType: "text", name: "last", label: "Nom" }
  ]
} satisfies RowConfig;
const block = {
  type: "block",
  fields: [{ type: "field", inputType: "text", name: "city", label: "Ville" }]
} satisfies BlockConfig;
const columns = {
  type: "columns",
  columns: 2,
  fields: [{ type: "field", inputType: "text", name: "city", label: "Ville" }]
} satisfies ColumnsConfig;
const fieldset = {
  type: "fieldset",
  legend: "Adresse",
  fields: [{ type: "field", inputType: "text", name: "city", label: "Ville" }]
} satisfies FieldsetConfig;
const repeater = {
  type: "repeater",
  name: "contacts",
  label: "Contacts",
  form: {
    name: "Contact",
    fields: [{ type: "field", inputType: "text", name: "name", label: "Nom" }]
  }
} satisfies RepeaterConfig;

export const validConfig = {
  name: "Contact",
  fields: [
    text, email, password, search, tel, url, autocomplete, otp,
    formattedPhone, currency, percent, priced, iban,
    number, range, date, dateRange, timeRange, dateTimeRange, dateTime, month, week, time, color,
    file, hidden, radio, checkbox, publication, published, select, selectApi, address, textarea,
    button, submit, reset, image,
    separator, row, block, columns, fieldset, repeater
  ]
} satisfies FormConfig;

const revealableOnText: FormConfig = {
  fields: [
    // @ts-expect-error revealable belongs only on password fields
    { type: "field", inputType: "text", name: "name", revealable: true }
  ]
};

const rowsOnText: FormConfig = {
  fields: [
    // @ts-expect-error rows belongs only on textarea fields
    { type: "field", inputType: "text", name: "name", rows: 3 }
  ]
};

const optionsOnText: FormConfig = {
  fields: [
    // @ts-expect-error options belong only on radio and select fields
    { type: "field", inputType: "email", name: "email", options: [] }
  ]
};

const multipleOnText: FormConfig = {
  fields: [
    // @ts-expect-error multiple belongs only on select and file fields
    { type: "field", inputType: "text", name: "name", multiple: true }
  ]
};

const checkboxLabelOnSelect: FormConfig = {
  fields: [
    // @ts-expect-error checkboxLabel belongs only on checkbox fields
    { type: "field", inputType: "select", name: "country", checkboxLabel: "Pays" }
  ]
};

const checkedOnRadio: FormConfig = {
  fields: [
    // @ts-expect-error checked belongs only on checkbox fields
    { type: "field", inputType: "radio", name: "size", checked: true }
  ]
};

const urlOnSelect: FormConfig = {
  fields: [
    // @ts-expect-error url belongs only on selectapi fields
    { type: "field", inputType: "select", name: "country", url: "https://exemple.fr" }
  ]
};

const srcOnButton: FormConfig = {
  fields: [
    // @ts-expect-error src belongs only on image fields
    { type: "field", inputType: "button", name: "go", src: "/go.png" }
  ]
};

const formatOnEmail: FormConfig = {
  fields: [
    // @ts-expect-error format belongs only on text, tel and number fields
    { type: "field", inputType: "email", name: "email", format: "phone" }
  ]
};

const autocompleteOnEmail: FormConfig = {
  fields: [
    // @ts-expect-error autocomplete belongs only on text and search fields
    { type: "field", inputType: "email", name: "email", appearance: "autocomplete" }
  ]
};

const otpOnSearch: FormConfig = {
  fields: [
    // @ts-expect-error otp belongs only on text fields
    { type: "field", inputType: "search", name: "q", appearance: "otp" }
  ]
};

const unknownInput: FormConfig = {
  fields: [
    // @ts-expect-error unknown input types are rejected
    { type: "field", inputType: "constructor", name: "bad" }
  ]
};

const unknownNode: FormConfig = {
  fields: [
    // @ts-expect-error unknown node types are rejected
    { type: "widget", name: "bad" }
  ]
};

const emptyRadioValue = null satisfies FormValue;
const emptyFileValue = null satisfies FormValue;
const semanticPalette = createSemanticPalette("#ffffff");
const colorScheme: ColorScheme = "auto";
const formOptions: FormOptions = { colorScheme };
void formOptions;
const serviceWidget: FormWidget = {
  render: ({ attributes, renderServiceSlots }: TemplateContext) => {
    const slots = renderServiceSlots?.() ?? { left: "", right: "" };
    return `${slots.left}<input${attributes}>${slots.right}`;
  },
  mount: () => {}
};
const customField: FormOptions = {
  templates: {
    field: ({ control, rawControl, renderServiceSlots }) => {
      if (!renderServiceSlots) return control ?? "";
      const { left, right } = renderServiceSlots();
      return `${left}${rawControl ?? ""}${right}`;
    }
  },
  widgets: { serviceWidget }
};
void customField;
declare const fieldInstance: FieldInstance;
void fieldInstance;

// @ts-expect-error a number is not a form value
const numericValue = 1 satisfies FormValue;

void emptyRadioValue;
void emptyFileValue;
void semanticPalette;
void addressValue;
void numericValue;
void revealableOnText;
void rowsOnText;
void optionsOnText;
void multipleOnText;
void checkboxLabelOnSelect;
void checkedOnRadio;
void urlOnSelect;
void srcOnButton;
void formatOnEmail;
void autocompleteOnEmail;
void otpOnSearch;
void triggerField;
void calendar;
void timezone;
void language;
void datedRole;
void unknownInput;
void unknownNode;
