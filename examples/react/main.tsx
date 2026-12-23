import { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { DynamicForm } from "@octolo/js-dynamic-form-react";
import type { ColorScheme, FormConfig, FormValue, FormValues } from "@octolo/js-dynamic-form";
import "@octolo/js-dynamic-form/base.css";
import "@octolo/js-dynamic-form/themes/default.css";
import "@octolo/js-overlay/style.css";

const config: FormConfig = {
  name: "contact",
  class: "border",
  fields: [
    {
      type: "row",
      label: "Identité",
      tooltip: "Indiquez votre prénom et votre nom.",
      fields: [
        { type: "field", inputType: "text", name: "name", label: "Nom", help: "Nom tel qu’il doit apparaître.", tooltip: "Nom de famille, tel qu’il figure sur une pièce d’identité.", required: true },
        { type: "field", inputType: "text", name: "firstName", label: "Prénom", help: "Prénom usuel." }
      ]
    },
    {
      type: "row",
      label: "Coordonnées",
      tooltip: "Indiquez comment vous joindre.",
      fields: [
        { type: "field", inputType: "email", name: "email", label: "E-mail", help: "Adresse utilisée pour la réponse.", tooltip: "Nous utilisons cette adresse pour vous répondre.", tooltipColor: "#7c3aed", tooltipDelay: 400, required: true },
        { type: "field", inputType: "tel", name: "phone", label: "Téléphone", help: "Numéro joignable en journée.", placeholder: "06 00 00 00 00", value: "06 12 34 56 78" },
        { type: "field", inputType: "tel", name: "mobile", label: "Mobile", help: "Pays ISO et numéro E.164.", format: "phone", country: "FR", value: "+33612345678" }
      ]
    },
    {
      type: "field",
      inputType: "select",
      name: "subject",
      label: "Sujet",
      help: "Choisissez le motif du message.",
      options: [
        { value: "question", label: "Question", selected: true },
        { value: "quote", label: "Demande de devis" },
        { value: "support", label: "Assistance" }
      ]
    },
    {
      type: "fieldset",
      legend: "Message",
      tooltip: "Précisez votre demande.",
      fields: [
        { type: "field", inputType: "textarea", name: "message", label: "Message", help: "Décrivez votre demande.", rows: 4 },
        {
          type: "field",
          inputType: "radio",
          name: "reply",
          label: "Réponse souhaitée",
          help: "Indiquez comment vous recontacter.",
          options: [
            { value: "email", label: "E-mail" },
            { value: "phone", label: "Téléphone" }
          ]
        },
        { type: "field", inputType: "checkbox", name: "consent", label: "Consentement", help: "Nécessaire pour envoyer le formulaire.", checkboxLabel: "J'accepte d'être recontacté" }
      ]
    },
    {
      type: "repeater",
      name: "links",
      label: "Liens",
      tooltip: "Ajoutez les pages à consulter.",
      minItems: 1,
      addLabel: "Ajouter un lien",
      removeLabel: "Supprimer",
      form: {
        fields: [
          { type: "field", inputType: "url", name: "url", label: "URL", help: "Lien commençant par https://.", placeholder: "https://exemple.fr" }
        ]
      }
    },
    { type: "field", inputType: "file", name: "attachment", label: "Pièce jointe", help: "Un seul fichier." },
    { type: "field", inputType: "checkbox", name: "enabled", label: "Activation", help: "Active ou coupe l’option.", appearance: "switch" },
    { type: "field", inputType: "checkbox", name: "publication", label: "Publication", help: "Trois états : oui, non ou indécis.", tristate: true, checked: null, appearance: "switch" },
    { type: "field", inputType: "file", name: "documents", label: "Documents", help: "Déposez un ou plusieurs fichiers.", multiple: true, appearance: "dropzone" },
    {
      type: "field",
      inputType: "select",
      name: "cities",
      label: "Villes",
      help: "Plusieurs villes possibles.",
      multiple: true,
      appearance: "dual-list",
      searchable: true,
      options: [
        { value: "paris", label: "Paris", selected: true },
        { value: "lyon", label: "Lyon" },
        { value: "lille", label: "Lille" }
      ]
    },
    { type: "field", inputType: "text", name: "city", label: "Ville", appearance: "autocomplete", options: [
      { value: "paris", label: "Paris" },
      { value: "lyon", label: "Lyon" },
      { value: "lille", label: "Lille" }
    ] },
    { type: "field", inputType: "selectapi", name: "skills", label: "Compétences", appearance: "tags", freeValue: true, limit: 3, options: [
      { value: "design", label: "Design", selected: true },
      { value: "api", label: "API" }
    ] },
    { type: "field", inputType: "text", name: "amount", label: "Montant", format: "currency", currency: "EUR" },
    { type: "field", inputType: "text", name: "share", label: "Part", format: "percent" },
    { type: "field", inputType: "text", name: "iban", label: "IBAN", format: "iban" },
    { type: "field", inputType: "date-range", name: "stay", label: "Séjour" },
    { type: "field", inputType: "time-range", name: "shift", label: "Horaire" },
    { type: "field", inputType: "datetime-range", name: "slot", label: "Créneau" },
    { type: "field", inputType: "text", name: "code", label: "Code", appearance: "otp", length: 6, mode: "numeric" },
    { type: "field", inputType: "submit", name: "send", label: "Envoi", help: "Envoie les données saisies.", hideLabel: true, value: "Envoyer" }
  ]
};

const tools: FormConfig = {
  fields: [{
    type: "row",
    fields: [
      {
        type: "field",
        inputType: "checkbox",
        name: "tooltips",
        label: "Infobulle",
        hideLabel: true,
        appearance: "button",
        checkboxLabel: "infobulle",
        checked: true
      },
      {
        type: "field",
        inputType: "select",
        name: "colorScheme",
        label: "Mode",
        options: [
          { value: "auto", label: "Automatique", selected: true },
          { value: "light", label: "Clair" },
          { value: "dark", label: "Sombre" }
        ]
      }
    ]
  }]
};

function readScheme(value: FormValue | undefined): ColorScheme {
  return value === "light" || value === "dark" ? value : "auto";
}

function paintTooltips(node: unknown, enabled: boolean): void {
  if (!node || typeof node !== "object") return;
  const item = node as {
    tooltip?: string;
    help?: string;
    hideLabel?: boolean;
    hideTooltip?: boolean;
    fields?: unknown[];
    form?: unknown;
  };
  if (!item.hideLabel && !item.tooltip && item.help?.trim()) item.tooltip = item.help;
  if (item.tooltip) {
    if (enabled) delete item.hideTooltip;
    else item.hideTooltip = true;
  }
  item.fields?.forEach((child) => {
    paintTooltips(child, enabled);
  });
  paintTooltips(item.form, enabled);
}

function contactWithTooltips(enabled: boolean): FormConfig {
  const copy = structuredClone(config);
  copy.fields?.forEach((field) => {
    paintTooltips(field, enabled);
  });
  return copy;
}

function App() {
  const [tooltipsOn, setTooltipsOn] = useState(true);
  const [colorScheme, setColorScheme] = useState<ColorScheme>("auto");
  const [values, setValues] = useState<FormValues>({});
  const shown = useMemo(() => contactWithTooltips(tooltipsOn), [tooltipsOn]);
  const formOptions = useMemo(() => ({ colorScheme }), [colorScheme]);
  return (
    <>
      <div style={{ marginBottom: "1rem" }}>
        <DynamicForm
          config={tools}
          onChange={(next) => {
            setTooltipsOn(next.tooltips !== false);
            setColorScheme(readScheme(next.colorScheme));
            document.documentElement.dataset.jdfColorScheme = readScheme(next.colorScheme);
          }}
        />
      </div>
      <DynamicForm
        config={shown}
        options={formOptions}
        onChange={setValues}
        onSubmit={(next) => setValues(next)}
      />
      <pre>{JSON.stringify(values, null, 2)}</pre>
    </>
  );
}

const app = document.querySelector("#app");
if (app) createRoot(app).render(<App />);
