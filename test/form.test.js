import assert from "node:assert/strict";
import test from "node:test";
import * as api from "../packages/core/dist/index.js";
import { configureForm, formHTML, resetFormConfiguration } from "../packages/core/dist/index.js";

const config = {
  name: "Contact",
  fields: [
    {
      type: "field",
      inputType: "email",
      name: "email",
      label: "Email <work>",
      placeholder: "a@b.c",
      help: "Used to reply",
      required: true
    },
    { type: "separator" },
    {
      type: "fieldset",
      legend: "Address",
      fields: [
        { type: "field", inputType: "text", name: "city", label: "City" }
      ]
    },
    {
      type: "field",
      inputType: "checkbox",
      name: "ok",
      label: "Agree"
    },
    {
      type: "repeater",
      name: "contacts",
      label: "Contacts",
      form: {
        name: "Contact",
        fields: [
          { type: "field", inputType: "text", name: "name", label: "Name" }
        ]
      }
    }
  ]
};

test("public api renders and validates a form", () => {
  assert.deepEqual(Object.keys(api).sort(), [
    "clearFormErrors",
    "configureForm",
    "contrastColor",
    "createField",
    "createSemanticPalette",
    "destroyForm",
    "escapeHtml",
    "formHTML",
    "isValidRadius",
    "readForm",
    "renderForm",
    "resetFormConfiguration",
    "setFormErrors",
    "validateForm",
    "writeForm"
  ]);
});

test("formHTML validates and applies a CSS length radius without losing styles", () => {
  for (const radius of ["0", "0.125rem", "4px", "50%"]) {
    const html = formHTML({ style: { color: "red" } }, { radius });
    assert.ok(html.includes(`style="color: red; --jdf-custom-radius: ${radius}"`));
  }
  for (const radius of ["-1px", "4", "1px 2px", "calc(2px)", "red", "1px; color: red"]) {
    assert.throws(() => formHTML({}, { radius }), /Invalid CSS radius/);
  }
});

test("formHTML validates and applies a CSS border width", () => {
  assert.match(formHTML({}, { borderWidth: "2px" }), /--jdf-custom-border-width: 2px/);
  assert.throws(() => formHTML({}, { borderWidth: "2" }), /Invalid CSS border width/);
});

test("formHTML applies field radius and border width overrides", () => {
  const html = formHTML({
    fields: [{ type: "field", inputType: "text", name: "city", radius: "8px", borderWidth: "2px" }]
  });
  assert.match(html, /--jdf-custom-radius: 8px/);
  assert.match(html, /--jdf-border-width: 2px/);
  assert.throws(
    () => formHTML({ fields: [{ type: "field", inputType: "text", name: "city", radius: "8" }] }),
    /Invalid CSS radius/
  );
  assert.throws(
    () => formHTML({ fields: [{ type: "field", inputType: "text", name: "city", borderWidth: "2" }] }),
    /Invalid CSS border width/
  );
});

test("formHTML records theme, size and appearance colors", () => {
  assert.match(formHTML({}, { theme: "glass" }), /data-jdf-theme="glass"/);
  assert.match(formHTML({}, { theme: "octolo" }), /data-jdf-theme="octolo"/);
  assert.match(formHTML({}, { theme: "none" }), /data-jdf-theme="none"/);
  assert.match(formHTML({}, { size: "small" }), /<form class="jdf-form small"/);
  assert.match(formHTML({}, { size: "large" }), /<form class="jdf-form large"/);
  assert.match(
    formHTML({}, { themeColor: "#112233", themeTextColor: "#abcdef", tooltipColor: "#445566" }),
    /--jdf-theme-color: #112233/
  );
  assert.throws(() => formHTML({}, { theme: "frost" }), /Invalid form theme/);
  assert.throws(() => formHTML({}, { size: "huge" }), /Invalid form size/);
});

test("createSemanticPalette adapts semantic colors to the theme", () => {
  const light = api.createSemanticPalette("#ffffff");
  const dark = api.createSemanticPalette("#111111");
  assert.deepEqual(Object.keys(light).sort(), [
    "--jdf-danger",
    "--jdf-info",
    "--jdf-success",
    "--jdf-warning"
  ]);
  assert.notEqual(light["--jdf-success"], dark["--jdf-success"]);
  assert.throws(() => api.createSemanticPalette("red"), /hexadecimal color/);
  assert.equal(api.contrastColor("#ffffff"), "#000000");
  assert.equal(api.contrastColor("#0969da"), "#ffffff");
  assert.equal(api.contrastColor("#000000"), "#ffffff");
  assert.equal(api.contrastColor("red"), "#000000");
});

test("formHTML renders the config", () => {
  const html = formHTML(config);

  assert.match(html, /^<form name="Contact" class="jdf-form" data-jdf-theme="default" data-jdf-color-scheme="auto">/);
  assert.match(html, /<div data-field="email"><label><span>Email &lt;work&gt;<span class="jdf-required" aria-hidden="true">\*<\/span><\/span><small>Used to reply<\/small><input type="email" name="email" placeholder="a@b.c" required/);
  assert.match(html, /<div class="jdf-separator" data-separator role="separator"><\/div>/);
  assert.match(html, /<fieldset><legend>Address<\/legend><div data-field="city"><label>City<input type="text" name="city"/);
  assert.match(html, /<fieldset class="jdf-checkbox-group" data-field="ok"><legend>Agree<\/legend><label class="jdf-checkbox-option"><input type="checkbox" name="ok"><span class="jdf-checkbox-copy"><span>Agree<\/span><\/span><\/label><\/fieldset>/);
  assert.match(html, /<fieldset data-repeater="contacts" data-min-items="0"><legend>Contacts<\/legend>/);
  assert.match(html, /class="jdf-repeater-body" data-row-fields><p>Contact<\/p><div data-field="name"><label>Name<input type="text" name="name"/);
  assert.match(html, /data-repeater-up aria-label="Monter"/);
  assert.match(html, /data-repeater-down aria-label="Descendre"/);
  assert.match(html, /class="jdf-move" hidden/);
  assert.match(html, /data-repeater-remove aria-label="Remove" title="Remove">×<\/button>/);
});

test("formHTML records conditional rules, comparison, copy, autocomplete and replacement labels", () => {
  const html = formHTML({
    labels: {
      search: "Search",
      searchCountry: "Search a country",
      countryPlaceholder: "Country, FR or +33",
      searchAddress: "Search an address",
      moveUp: "Up",
      moveDown: "Down"
    },
    fields: [
      { type: "field", inputType: "checkbox", name: "other", label: "Autre" },
      { type: "field", inputType: "text", name: "detail", label: "Précisez", visibleWhen: { field: "other", equals: true }, required: true },
      { type: "field", inputType: "email", name: "email", label: "E-mail", autocomplete: "email" },
      { type: "field", inputType: "password", name: "password", label: "Mot de passe" },
      { type: "field", inputType: "password", name: "confirm", label: "Confirmation", sameAs: "password" },
      { type: "field", inputType: "text", name: "billing", label: "Facturation" },
      { type: "field", inputType: "checkbox", name: "same", label: "Identique", copy: { from: "billing", to: "shipping" } },
      { type: "field", inputType: "tel", name: "phone", label: "Téléphone", format: "phone" },
      {
        type: "field",
        inputType: "selectapi",
        name: "city",
        label: "Ville",
        search: true,
        url: "https://example.test/cities"
      },
      {
        type: "field",
        inputType: "address",
        name: "address",
        label: "Adresse",
        url: "https://example.test/address"
      }
    ]
  });
  assert.match(html, /data-visible-when="\{&quot;field&quot;:&quot;other&quot;,&quot;equals&quot;:true\}"/);
  assert.match(html, /autocomplete="email"/);
  assert.match(html, /data-same-as="password"/);
  assert.match(html, /data-copy-from="billing"/);
  assert.match(html, /data-copy-to="shipping"/);
  assert.match(html, /aria-label="Search a country"/);
  assert.match(html, /placeholder="Country, FR or \+33"/);
  assert.match(html, /placeholder="Search"/);
  assert.match(html, /aria-label="Search an address"|placeholder="Search an address"/);
});

test("fieldset renders its presentation attributes", () => {
  const html = formHTML({ fields: [{ type: "fieldset", legend: "Adresse", class: "address", style: "padding: 1rem" }] });
  assert.match(html, /<fieldset class="address" style="padding: 1rem"><legend>Adresse<\/legend><\/fieldset>/);
});

test("formHTML records auto, light or dark and ignores an unknown scheme", () => {
  assert.match(formHTML({}, { colorScheme: "dark" }), /<form class="jdf-form" data-jdf-theme="default" data-jdf-color-scheme="dark">/);
  assert.match(formHTML({}, { colorScheme: "light" }), /<form class="jdf-form" data-jdf-theme="default" data-jdf-color-scheme="light">/);
  assert.match(formHTML({}, { colorScheme: "nope" }), /<form class="jdf-form" data-jdf-theme="default" data-jdf-color-scheme="auto">/);
});

test("help text sits under the label except on a bare action", () => {
  const labeledAction = formHTML({
    fields: [{ type: "field", inputType: "submit", name: "send", label: "Send", value: "Send", help: "Posts the form" }]
  });
  assert.match(labeledAction, /<span class="jdf-field-label">Send<\/span><small>Posts the form<\/small><input type="submit"/);

  const bareAction = formHTML({
    fields: [{ type: "field", inputType: "submit", name: "send", label: "Send", hideLabel: true, value: "Send", help: "Posts the form" }]
  });
  assert.match(bareAction, /<input type="submit" name="send" value="Send" aria-label="Send"><\/label><small>Posts the form<\/small>/);

  const captionOnly = formHTML({
    fields: [{
      type: "field",
      inputType: "checkbox",
      name: "terms",
      label: "Terms",
      hideLabel: true,
      checkboxLabel: "Accept",
      help: "Required"
    }]
  });
  assert.match(captionOnly, /<span>Accept<\/span><small>Required<\/small>/);

  const withServices = formHTML({
    fields: [{
      type: "field",
      inputType: "email",
      name: "email",
      label: "Email",
      help: "Used to reply",
      services: [{ type: "checkbox", name: "preferred", title: "Preferred" }]
    }]
  });
  assert.match(withServices, /<label class="jdf-combined-label"[^>]*>Email<\/label><small>Used to reply<\/small><span class="jdf-combined-row/);
});

test("formHTML omits help text when hideHelp is set", () => {
  const html = formHTML({
    fields: [{ type: "field", inputType: "text", name: "city", label: "City", help: "Optional", hideHelp: true }]
  });
  assert.match(html, /name="city"/);
  assert.doesNotMatch(html, /<small>/);
});

test("formHTML renders a separator with an optional title", () => {
  const html = formHTML({
    fields: [
      { type: "separator" },
      { type: "separator", label: "Adresse", class: "section" },
      { type: "separator", label: "Gauche", align: "left" },
      { type: "separator", label: "Droite", align: "right" },
      { type: "separator", label: "Milieu", align: "center" }
    ]
  });

  assert.match(html, /<div class="jdf-separator" data-separator role="separator"><\/div>/);
  assert.match(html, /<div class="jdf-separator section" data-separator role="separator"><span class="jdf-separator-title">Adresse<\/span><\/div>/);
  assert.match(html, /<div class="jdf-separator jdf-separator-left" data-separator role="separator"><span class="jdf-separator-title">Gauche<\/span><\/div>/);
  assert.match(html, /<div class="jdf-separator jdf-separator-right" data-separator role="separator"><span class="jdf-separator-title">Droite<\/span><\/div>/);
  assert.match(html, /<div class="jdf-separator" data-separator role="separator"><span class="jdf-separator-title">Milieu<\/span><\/div>/);
});

test("formHTML renders advanced field options", () => {
  const html = formHTML({
    fields: [
      { type: "field", inputType: "text", name: "code", label: "Code", pattern: "[A-Z]+" },
      { type: "field", inputType: "number", name: "age", label: "Age", min: 0, max: 120, step: 1 },
      {
        type: "field",
        inputType: "select",
        name: "country",
        label: "Country",
        options: [{ value: "fr", label: "France" }]
      }
    ]
  });

  assert.match(html, /name="code" pattern="\[A-Z\]\+"/);
  assert.match(html, /name="age" min="0" max="120" step="1"/);
  assert.match(html, /<select name="country"[^>]*><option value="fr">France<\/option><\/select>/);
});

test("formHTML renders time and datetime intervals", () => {
  const html = formHTML({
    fields: [
      { type: "field", inputType: "time-range", name: "shift", label: "Horaire", min: "08:00", max: "18:00", value: { start: "09:00", end: "12:30" } },
      { type: "field", inputType: "datetime-range", name: "slot", label: "Créneau", value: { start: "2026-11-09T09:00", end: "2026-11-09T12:30" } }
    ]
  });

  assert.match(html, /data-widget="time-range"/);
  assert.match(html, /data-interval="time"/);
  assert.match(html, /type="time" data-widget-ui data-range-start aria-label="Début" value="09:00" min="08:00" max="18:00"/);
  assert.match(html, /type="time" data-widget-ui data-range-end aria-label="Fin" value="12:30"/);
  assert.match(html, /data-widget="datetime-range"/);
  assert.match(html, /data-interval="datetime-local"/);
  assert.match(html, /type="datetime-local" data-widget-ui data-range-start aria-label="Début" value="2026-11-09T09:00"/);
  assert.match(html, /type="datetime-local" data-widget-ui data-range-end aria-label="Fin" value="2026-11-09T12:30"/);
});

test("formHTML renders an address with one canonical control", () => {
  const html = formHTML({
    fields: [{
      type: "field",
      inputType: "address",
      name: "shipping",
      label: "Adresse",
      url: "https://photon.komoot.io/api",
      attributionLabel: "OpenStreetMap contributors",
      attributionUrl: "https://www.openstreetmap.org/copyright",
      value: { city: "Paris", country: "France" },
      parts: [{ key: "city", label: "Ville" }]
    }]
  });

  assert.match(html, /data-widget="address"/);
  assert.match(html, /type="hidden" name="shipping"[^>]*data-address-value/);
  assert.match(html, /data-address-search/);
  assert.match(html, /href="https:\/\/www.openstreetmap.org\/copyright"/);
  assert.match(html, /<span class="jdf-field-label">.*Adresse.*<a class="jdf-attribution-trigger"[^>]*aria-label="OpenStreetMap contributors"[^>]* data-jdf-tooltip="OpenStreetMap contributors"><span aria-hidden="true">&copy;<\/span><\/a>/);
  assert.match(html, /data-address-part="city"/);
  assert.doesNotMatch(html, /data-address-part="city"[^>]* name=/);
});

test("formHTML keeps only http attribution links clickable", () => {
  const html = formHTML({
    fields: [{
      type: "field",
      inputType: "address",
      name: "shipping",
      label: "Adresse",
      url: "https://photon.komoot.io/api",
      attributionLabel: "Source",
      attributionUrl: " javascript:alert(1)"
    }]
  });

  assert.match(html, /<button type="button" class="jdf-tooltip-trigger jdf-attribution-trigger"[^>]* data-jdf-tooltip="Source"><span aria-hidden="true">&copy;<\/span><\/button>/);
  assert.doesNotMatch(html, /<a[^>]*jdf-attribution-trigger/);
  assert.doesNotMatch(html, /href="javascript:/);
});

test("address attribution remains visible when the label is hidden or repeatable", () => {
  const field = {
    type: "field", inputType: "address", name: "address", label: "Adresse",
    url: "https://example.test/search", attributionLabel: 'Source <&"',
    attributionUrl: "https://example.test/copyright"
  };
  const hidden = formHTML({ fields: [{ ...field, hideLabel: true }] });
  assert.match(hidden, /data-address[^>]*><span class="jdf-labelled"><a class="jdf-attribution-trigger"/);
  assert.match(hidden, /Source &lt;&amp;&quot;/);
  const repeat = formHTML({ fields: [{ ...field, repeatable: true, minItems: 2 }] });
  assert.match(repeat, /<legend>.*Adresse.*jdf-attribution-trigger.*<\/legend>/);
  assert.equal((repeat.match(/class="jdf-attribution-trigger"/g) ?? []).length, 1);
});

test("formHTML renders fields in a row", () => {
  const html = formHTML({
    fields: [{
      type: "row",
      label: "From",
      fields: [
        { type: "field", inputType: "text", name: "firstName", label: "First name" },
        { type: "field", inputType: "text", name: "lastName", label: "Last name" }
      ]
    }]
  });

  assert.match(html, /<div class="jdf-row" data-row><span class="jdf-row-label">From<\/span><div class="jdf-row-fields" data-row-fields>/);
  assert.match(html, /data-field="firstName"/);
  assert.match(html, /data-field="lastName"/);
});

test("formHTML renders responsive columns and validates their count", () => {
  const html = formHTML({
    fields: [{
      type: "columns",
      columns: 2,
      fields: [
        { type: "field", inputType: "text", name: "name", label: "Name" },
        { type: "field", inputType: "email", name: "email", label: "Email" }
      ]
    }]
  });

  assert.match(html, /class="jdf-columns" style="--jdf-columns: 2" data-columns="2"/);
  assert.match(html, /data-field="name"/);
  assert.match(html, /data-field="email"/);
  assert.throws(
    () => formHTML({ fields: [{ type: "columns", columns: 0, fields: [] }] }),
    /columns must be a positive safe integer/
  );
});

test("formHTML stacks a block beside a field in a row", () => {
  const html = formHTML({
    fields: [{
      type: "row",
      fields: [
        {
          type: "block",
          class: "group",
          fields: [
            { type: "field", inputType: "file", name: "file", label: "File" },
            { type: "field", inputType: "select", name: "kind", label: "Kind", options: [{ value: "a", label: "A" }] }
          ]
        },
        { type: "field", inputType: "select", name: "tags", label: "Tags", multiple: true, options: [{ value: "a", label: "A" }] }
      ]
    }]
  });

  assert.match(html, /<div class="jdf-row" data-row><div class="jdf-row-fields" data-row-fields><div class="jdf-block group" data-block><div data-field="file">/);
  assert.match(html, /data-field="kind"/);
  assert.match(html, /<select name="tags" multiple size="2"[^>]*>/);
});

test("formHTML applies class and style on each element", () => {
  const html = formHTML({
    fields: [
      {
        type: "row",
        label: "From",
        class: "people",
        style: "gap: 2rem",
        fields: [
          { type: "field", inputType: "text", name: "fromName", label: "Nom", class: "name", style: { flex: "2" } },
          { type: "field", inputType: "email", name: "to", label: "E-mail", class: "emails", style: "flex: 1", repeatable: true, hideLabel: true }
        ]
      },
      {
        type: "repeater",
        name: "cc",
        label: "Cc",
        class: "copies",
        style: "margin-top: 1rem",
        form: { fields: [] }
      }
    ]
  });

  assert.match(html, /<div class="jdf-row people" style="gap: 2rem" data-row>/);
  assert.match(html, /<div class="name" style="flex: 2" data-field="fromName">/);
  assert.match(html, /<fieldset class="jdf-repeatable-field emails" style="flex: 1" data-repeatable-field="to"/);
  assert.match(html, /<fieldset class="copies" style="margin-top: 1rem" data-repeater="cc"/);
});

test("formHTML can hide a field label", () => {
  const html = formHTML({
    fields: [{ type: "field", inputType: "text", name: "fromName", label: "Nom", hideLabel: true }]
  });

  assert.match(html, /<div data-field="fromName">.*<input type="text" name="fromName" aria-label="Nom">/);
});

test("formHTML renders a revealable password control", () => {
  const html = formHTML({
    fields: [{
      type: "field",
      inputType: "password",
      name: "password",
      label: "Password",
      revealable: true
    }]
  });

  assert.match(html, /class="jdf-password-control jdf-control-frame"/);
  assert.match(html, /type="password" name="password"/);
  assert.match(html, /data-password-toggle/);
  assert.match(html, /aria-label="Afficher le mot de passe"/);
});

test("formHTML renders a repeatable field", () => {
  const html = formHTML({
    fields: [{
      type: "field",
      inputType: "email",
      name: "emails",
      label: "Emails",
      help: "Add every address",
      repeatable: true,
      minItems: 2,
      maxItems: 3,
      addLabel: "Add email",
      removeLabel: "Remove"
    }]
  });

  assert.match(html, /data-repeatable-field="emails"/);
  assert.match(html, /data-min-items="2" data-max-items="3"/);
  assert.equal((html.match(/<legend>Emails<\/legend>/g) ?? []).length, 1);
  assert.equal((html.match(/<small>Add every address<\/small>/g) ?? []).length, 1);
  assert.equal((html.match(/data-repeatable-field-item(?:\s|>)/g) ?? []).length, 3);
  assert.match(html, /data-repeatable-field-add>Add email<\/button>/);
  assert.match(html, /data-repeatable-field-remove aria-label="Remove" title="Remove">×<\/button>/);
  assert.doesNotMatch(html, /class="jdf-move"[^>]* hidden/);
});

test("formHTML marks a required repeatable field on the group", () => {
  const html = formHTML({
    fields: [{
      type: "field",
      inputType: "email",
      name: "emails",
      label: "Emails",
      repeatable: true,
      required: true,
      minItems: 0
    }]
  });
  assert.match(html, /data-repeatable-field="emails" data-min-items="0"[^>]* data-required/);
  assert.match(html, /<legend><span>Emails<span class="jdf-required" aria-hidden="true">\*<\/span><\/span><\/legend>/);
  assert.equal((html.match(/data-repeatable-field-item(?:\s|>)/g) ?? []).length, 1);
});

test("formHTML hides order arrows until a repeatable field has two items", () => {
  const html = formHTML({
    fields: [{ type: "field", inputType: "email", name: "emails", label: "Emails", repeatable: true, minItems: 1 }]
  });
  assert.match(html, /class="jdf-move" hidden/);
});

test("formHTML renders icon services around one repeatable control", () => {
  const html = formHTML({
    fields: [{
      type: "field",
      inputType: "email",
      name: "emails",
      label: "Emails",
      repeatable: true,
      valueKey: "email",
      minItems: 1,
      services: [
        {
          type: "checkbox",
          name: "preferred",
          title: "Preferred",
          help: "Only one address can be preferred.",
          position: "left",
          exclusive: true,
          required: true,
          stateIcons: {
            true: { class: 'material-symbols-outlined" onclick="bad', text: "<star>" },
            false: { class: "fa-regular fa-star" }
          }
        },
        {
          type: "checkbox",
          name: "verified",
          title: "Verified",
          position: "right",
            stateIcons: {
              true: { text: "✓" },
              false: { text: "○" }
            }
        }
      ]
    }]
  });

  assert.match(html, /data-repeatable-field="emails"/);
  assert.match(html, /data-value-key="email"/);
  assert.match(html, /class="jdf-combined-services jdf-combined-services-left"/);
  assert.match(html, /data-field-service="preferred" aria-label="Preferred" data-service-exclusive data-service-required/);
  assert.match(html, /class="jdf-field-service" title="Only one address can be preferred."/);
  assert.match(html, /class="jdf-service-icons" title="Only one address can be preferred."/);
  assert.match(html, /class="jdf-combined-services jdf-combined-services-right"/);
  assert.match(html, /material-symbols-outlined&quot; onclick=&quot;bad/);
  assert.match(html, /&lt;star&gt;/);
  assert.match(html, /jdf-service-icon-false fa-regular fa-star" aria-hidden="true"><\/span>/);
  assert.doesNotMatch(html, /<star>/);
});

test("formHTML renders native action services without checkbox value metadata", () => {
  const html = formHTML({
    fields: [{
      type: "field", inputType: "text", name: "items", label: "Items",
      repeatable: true, minItems: 1, disabled: true,
      services: [{
        type: "button", name: "refresh", title: "Refresh",
        position: "left", icon: { text: "<refresh>" }
      }]
    }]
  });
  assert.match(html, /jdf-combined-services-left"><button type="button" class="jdf-service-action"/);
  assert.match(html, /data-field-service-action="refresh" aria-label="Refresh" title="Refresh" disabled/);
  assert.match(html, /&lt;refresh&gt;/);
  assert.doesNotMatch(html, /data-value-key|data-field-service=|<refresh>/);
});

test("period adds an optional-end date interval to a field", () => {
  const html = formHTML({
    fields: [{
      type: "field",
      inputType: "text",
      name: "role",
      label: "Fonction",
      required: true,
      value: "Directrice",
      period: { start: "2024-01-01", min: "2020-01-01", max: "2030-01-01" }
    }]
  });
  assert.match(html, /data-value-key="value"/);
  assert.match(html, /data-period data-optional-end/);
  assert.match(html, /type="text" required data-period-value/);
  assert.match(html, /data-range-start[^>]*value="2024-01-01"/);
  assert.match(html, /data-range-end aria-label="Fin"/);
  assert.doesNotMatch(html, /data-interval-value/);
  assert.doesNotMatch(html, /data-range-end[^>]*required/);

  const optionalEnd = formHTML({
    fields: [{
      type: "field",
      inputType: "text",
      name: "role",
      label: "Fonction",
      required: true,
      period: { required: false }
    }]
  });
  assert.match(optionalEnd, /name="role"[^>]*required/);
  assert.match(optionalEnd, /type="text" data-period-value/);
  assert.doesNotMatch(optionalEnd, /type="text" required data-period-value/);

  assert.throws(() => formHTML({
    fields: [{ type: "field", inputType: "date-range", name: "stay", period: true }]
  }), /interval field/);
  assert.throws(() => formHTML({
    fields: [{ type: "field", inputType: "text", name: "role", period: true, valueKey: "start" }]
  }), /reserved by period/);
  assert.throws(() => formHTML({
    fields: [{
      type: "field",
      inputType: "email",
      name: "emails",
      repeatable: true,
      period: true,
      services: [{ type: "checkbox", name: "end", title: "Fin" }]
    }]
  }), /reserved by period/);
});

test("field services reject invalid configurations", () => {
  assert.throws(() => formHTML({
    fields: [{
      type: "field",
      inputType: "email",
      name: "items",
      repeatable: true,
      valueKey: "preferred",
      services: [{ type: "checkbox", name: "preferred", title: "Preferred" }]
    }]
  }), /must be unique/);
  assert.throws(() => formHTML({
    fields: [{
      type: "field",
      inputType: "email",
      name: "items",
      repeatable: true,
      services: [{ type: "checkbox", name: "choice", title: "Choice", required: true }]
    }]
  }), /must be exclusive/);
  assert.throws(() => formHTML({
    fields: [{
      type: "field",
      inputType: "email",
      name: "item",
      services: [{ type: "checkbox", name: "choice", title: "Choice", exclusive: true }]
    }]
  }), /requires a repeatable field/);
});

test("position options reject invalid values", () => {
  for (const [option, value] of [["removePosition", "top"], ["orderPosition", "bottom"], ["unitPosition", "center"]]) {
    assert.throws(() => formHTML({ fields: [{ type: "field", inputType: "text", name: "item", [option]: value }] }), new RegExp(option));
  }
  assert.throws(() => formHTML({ fields: [{ type: "repeater", name: "items", removePosition: "top" }] }), /removePosition/);
  assert.throws(() => formHTML({ fields: [{
    type: "field", inputType: "text", name: "item",
    services: [{ type: "checkbox", name: "choice", title: "Choice", position: "top" }]
  }] }), /service position/);
  assert.throws(() => formHTML({ fields: [{
    type: "field", inputType: "text", name: "item", orderVerticalPosition: "middle"
  }] }), /orderVerticalPosition/);
  assert.throws(() => formHTML({ fields: [{
    type: "field", inputType: "text", name: "item",
    services: [{ type: "checkbox", name: "choice", title: "Choice", verticalPosition: "middle" }]
  }] }), /service verticalPosition/);
  assert.throws(() => formHTML({ fields: [{ type: "repeater", name: "items", removeVerticalPosition: "middle" }] }), /removeVerticalPosition/);
});

test("a disabled repeatable field cannot add items", () => {
  const html = formHTML({
    fields: [{
      type: "field",
      inputType: "text",
      name: "tags",
      label: "Tags",
      repeatable: true,
      disabled: true,
      addLabel: "Ajouter"
    }]
  });

  assert.match(html, /data-repeatable-field="tags"[^>]*data-disabled/);
  assert.match(html, /data-repeatable-field-add disabled>Ajouter<\/button>/);
});

test("switch colors default in CSS and can be overridden per state", () => {
  const plain = formHTML({
    fields: [{ type: "field", inputType: "checkbox", name: "enabled", label: "Enabled", appearance: "switch" }]
  });
  assert.doesNotMatch(plain, /--jdf-switch-/);
  const html = formHTML({
    fields: [{
      type: "field",
      inputType: "checkbox",
      name: "state",
      label: "State",
      appearance: "switch",
      tristate: true,
      checked: null,
      stateColors: { false: "#112233", null: "gray", true: "blue" }
    }]
  });
  assert.match(html, /style="--jdf-switch-false: #112233; --jdf-switch-null: gray; --jdf-switch-true: blue"/);
  const button = formHTML({
    fields: [{
      type: "field",
      inputType: "checkbox",
      name: "published",
      label: "Published",
      appearance: "button",
      stateColors: { false: "#7c3aed", true: "#0369a1" }
    }]
  });
  assert.match(button, /<label class="jdf-checkbox-option" style="--jdf-switch-false: #7c3aed; --jdf-switch-true: #0369a1">/);
  const unsafe = formHTML({
    fields: [{
      type: "field",
      inputType: "checkbox",
      name: "bad",
      label: "Bad",
      appearance: "switch",
      stateColors: { false: "url(https://evil.example/f)", true: "#0369a1" }
    }]
  });
  assert.doesNotMatch(unsafe, /url\(/);
  assert.match(unsafe, /--jdf-switch-true: #0369a1/);
});

test("checkbox button help stays outside the button", () => {
  const html = formHTML({
    fields: [{
      type: "field",
      inputType: "checkbox",
      name: "published",
      label: "Published",
      appearance: "button",
      help: "Visible state",
      checkboxLabel: "Live",
      checked: true
    }]
  });
  assert.match(html, /<legend>Published<\/legend><small>Visible state<\/small><label class="jdf-checkbox-option"><input type="checkbox" name="published" checked><span class="jdf-checkbox-copy"><span data-checkbox-label>Live<\/span><\/span><\/label>/);
  assert.doesNotMatch(html, /jdf-checkbox-copy">[\s\S]*<small>Visible state<\/small>/);
});

test("a repeatable checkbox button uses the button markup", () => {
  const html = formHTML({
    fields: [{
      type: "field",
      inputType: "checkbox",
      name: "published",
      label: "Published",
      appearance: "button",
      checkboxLabel: "Live",
      repeatable: true,
      checked: true
    }]
  });
  assert.match(html, /class="jdf-repeatable-field-item" data-repeatable-field-item data-field="published" data-appearance="button" data-widget="checkbox-button"/);
  assert.match(html, /<span class="jdf-checkbox-copy"><span data-checkbox-label>Live<\/span><\/span>/);
  assert.match(html, /data-repeatable-field-remove aria-label="Remove" title="Remove">×<\/button>/);
  assert.doesNotMatch(html, /jdf-combined-row jdf-control-frame/);
});

test("repeatable native checkbox and radio drop the white control frame", () => {
  const html = formHTML({
    fields: [
      {
        type: "field",
        inputType: "checkbox",
        name: "terms",
        label: "Terms",
        checkboxLabel: "Accept",
        repeatable: true
      },
      {
        type: "field",
        inputType: "checkbox",
        name: "enabled",
        label: "Enabled",
        appearance: "switch",
        repeatable: true
      },
      {
        type: "field",
        inputType: "radio",
        name: "size",
        label: "Size",
        removeLabel: "Supprimer",
        repeatable: true,
        options: [{ value: "s", label: "Small" }]
      }
    ]
  });
  assert.match(html, /data-field="terms"[^>]*>[\s\S]*data-repeatable-field-remove[^>]*>×<\/button>/);
  assert.match(html, /data-field="enabled"[^>]*>[\s\S]*data-repeatable-field-remove[^>]*>×<\/button>/);
  assert.match(html, /data-field="size"[^>]*>[\s\S]*<div class="jdf-radio-options">/);
  assert.match(html, /data-field="size"[^>]*>[\s\S]*data-repeatable-field-remove aria-label="Supprimer"[^>]*>×<\/button>/);
  assert.doesNotMatch(html, /jdf-combined-row jdf-control-frame/);
});

test("a repeatable radio button uses service actions without a control frame", () => {
  const html = formHTML({
    fields: [{
      type: "field",
      inputType: "radio",
      name: "size",
      label: "Size",
      appearance: "button",
      removeLabel: "Supprimer",
      repeatable: true,
      options: [{ value: "s", label: "Small" }, { value: "l", label: "Large", checked: true }]
    }]
  });
  assert.match(html, /data-widget="radio-button"/);
  assert.match(html, /<div class="jdf-radio-options"><label class="jdf-radio-option">/);
  assert.match(html, /class="jdf-service-action" data-repeatable-field-remove aria-label="Supprimer" title="Supprimer">×<\/button>/);
  assert.doesNotMatch(html, /jdf-combined-row jdf-control-frame/);
});

test("formHTML renders radio buttons", () => {
  const html = formHTML({
    fields: [{
      type: "field",
      inputType: "radio",
      name: "size",
      label: "Size",
      appearance: "button",
      options: [
        { value: "s", label: "Small" },
        { value: "l", label: "Large", checked: true }
      ]
    }]
  });
  assert.match(html, /data-widget="radio-button"/);
  assert.match(html, /data-appearance="button"/);
  assert.match(html, /<label class="jdf-radio-option"><input type="radio" name="size" value="l" checked><span>Large<\/span><\/label>/);
});

test("formHTML renders radio, checkbox, file and native attributes", () => {
  const html = formHTML({
    fields: [
      {
        type: "field",
        inputType: "radio",
        name: "size",
        label: "Size",
        required: true,
        options: [
          { value: "s", label: "Small" },
          { value: "l", label: "Large", checked: true }
        ]
      },
      {
        type: "field",
        inputType: "checkbox",
        name: "terms",
        label: "Confirmation",
        checkboxLabel: "Accept terms",
        help: "Required to continue",
        checked: true
      },
      { type: "field", inputType: "file", name: "files", label: "Files", accept: "image/*", multiple: true },
      { type: "field", inputType: "date", name: "start", label: "Start", min: "2026-01-01", max: "2026-12-31" },
      { type: "field", inputType: "image", name: "send", label: "Send", src: "/send.png", alt: "Send" }
    ]
  });

  assert.match(html, /<fieldset class="jdf-radio-group" data-field="size"><legend><span>Size<span class="jdf-required" aria-hidden="true">\*<\/span><\/span><\/legend><div class="jdf-radio-options">/);
  assert.match(html, /type="radio" name="size" required value="l" checked><span>Large<\/span>/);
  assert.match(html, /<fieldset class="jdf-checkbox-group" data-field="terms"><legend>Confirmation<\/legend><small>Required to continue<\/small>/);
  assert.match(html, /type="checkbox" name="terms" checked><span class="jdf-checkbox-copy"><span>Accept terms<\/span><\/span>/);
  assert.match(html, /type="file" name="files" accept="image\/\*" multiple[^>]*>/);
  assert.match(html, /type="date" name="start" min="2026-01-01" max="2026-12-31"/);
  assert.match(html, /type="image" name="send" src="\/send.png" alt="Send"/);
});

test("templates use local type, local input and global fallbacks", () => {
  configureForm({
    templates: {
      input: ({ type, attributes }) => `<input data-global type="${type}"${attributes}>`,
      text: ({ attributes }) => `<input data-global-text type="text"${attributes}>`,
      textarea: ({ attributes }) => `<textarea data-global-area${attributes}></textarea>`
    }
  });

  const html = formHTML({
    fields: [
      { type: "field", inputType: "text", name: "title", label: "Title" },
      { type: "field", inputType: "email", name: "email", label: "Email" },
      { type: "field", inputType: "textarea", name: "body", label: "Body" }
    ]
  }, {
    templates: {
      input: ({ type, attributes }) => `<input data-local type="${type}"${attributes}>`,
      text: ({ attributes }) => `<input data-local-text type="text"${attributes}>`
    }
  });

  assert.match(html, /data-local-text type="text"/);
  assert.match(html, /data-local type="email"/);
  assert.match(html, /data-global-area/);
  assert.doesNotMatch(html, /data-global-text/);
  resetFormConfiguration();
});

test("field templates can place service slots around the raw control", () => {
  const field = {
    type: "field", inputType: "text", name: "title", label: "Title",
    services: [{ type: "checkbox", name: "preferred", title: "Preferred" }]
  };
  const html = formHTML({ fields: [field] }, {
    templates: {
      field: ({ rawControl, renderServiceSlots }) => {
        const { left, right } = renderServiceSlots();
        return `<div data-custom-field>${left}${rawControl}${right}</div>`;
      }
    }
  });
  assert.match(html, /data-custom-field[\s\S]*<input type="text" name="title"[^>]*>[\s\S]*jdf-combined-services-right[\s\S]*data-field-service="preferred"/);
  assert.doesNotMatch(html, /jdf-combined-services-left/);
  assert.equal((html.match(/data-field-service="preferred"/g) ?? []).length, 1);
  assert.doesNotMatch(html, /jdf-combined-row/);

  assert.throws(() => formHTML({ fields: [field] }, {
    templates: {
      text: ({ attributes, renderServiceSlots }) => {
        renderServiceSlots();
        renderServiceSlots();
        return `<input${attributes}>`;
      }
    }
  }), /service slots.*once/i);

  let slotsAvailable;
  formHTML({ fields: [{ ...field, inputType: "select", multiple: true, options: [] }] }, {
    templates: {
      field: ({ control, renderServiceSlots }) => {
        slotsAvailable = Boolean(renderServiceSlots);
        return control;
      }
    }
  });
  assert.equal(slotsAvailable, false);
});

test("repeatable trigger field templates can own their service slots", () => {
  const html = formHTML({
    fields: [{
      type: "field", inputType: "trigger", name: "body", label: "Body", repeatable: true,
      services: [{ type: "checkbox", name: "preferred", title: "Preferred" }]
    }]
  }, {
    templates: {
      fieldTypes: {
        trigger: ({ rawControl, renderServiceSlots }) => {
          const { left, right } = renderServiceSlots();
          return `<div data-custom-trigger>${left}${rawControl}${right}</div>`;
        }
      }
    }
  });
  const firstItem = html.split("<template>")[0];
  assert.match(firstItem, /data-custom-trigger[\s\S]*jdf-combined-services-right[\s\S]*data-field-service="preferred"[\s\S]*data-repeatable-field-remove/);
  assert.doesNotMatch(firstItem, /jdf-combined-services-left/);
  assert.equal((firstItem.match(/data-field-service="preferred"/g) ?? []).length, 1);
  assert.equal((firstItem.match(/data-repeatable-field-remove/g) ?? []).length, 1);
});

test("formHTML keeps custom validation messages on the control", () => {
  const html = formHTML({
    fields: [{
      type: "field",
      inputType: "text",
      name: "code",
      label: "Code",
      required: true,
      pattern: "[A-Z]+",
      messages: {
        valueMissing: "Code requis.",
        patternMismatch: "Lettres uniquement.",
        summary: "Ignoré sur le champ."
      }
    }]
  });

  assert.match(html, /data-jdf-value-missing="Code requis\."/);
  assert.match(html, /data-jdf-pattern-mismatch="Lettres uniquement\."/);
  assert.doesNotMatch(html, /data-jdf-summary/);
});

test("formHTML escapes text and ignores unsafe urls and inherited names", () => {
  const html = formHTML({
    name: "A&B",
    fields: [
      {
        type: "field",
        inputType: "constructor",
        name: "a<b",
        label: "a\"b<c>",
        value: "x\"y"
      },
      {
        type: "field",
        inputType: "image",
        name: "send",
        label: "Send",
        src: "javascript:alert(1)",
        alt: "Send"
      },
      {
        type: "field",
        inputType: "text",
        name: "color",
        label: "Color",
        style: { "color;background:url(https://evil)": "x", color: "blue;red" }
      }
    ]
  });

  assert.match(html, /<form name="A&amp;B" class="jdf-form" data-jdf-theme="default" data-jdf-color-scheme="auto">/);
  assert.match(html, /<input type="constructor" name="a&lt;b" value="x&quot;y"/);
  assert.match(html, /a&quot;b&lt;c&gt;/);
  assert.doesNotMatch(html, /javascript:/);
  assert.match(html, /style="color: bluered"/);
  assert.doesNotMatch(html, /https:\/\/evil/);
});

test("advanced appearances keep their value contracts", () => {
  assert.throws(
    () => formHTML({ fields: [{ type: "field", inputType: "select", name: "cities", label: "Cities", appearance: "dual-list", options: [] }] }),
    /dual-list requires multiple/
  );
  assert.throws(
    () => formHTML({ fields: [{ type: "field", inputType: "select", name: "places", label: "Places", appearance: "tree", options: [] }] }),
    /tree requires multiple/
  );
  assert.throws(
    () => formHTML({ fields: [{ type: "field", inputType: "select", name: "steps", label: "Steps", appearance: "order", options: [] }] }),
    /order list requires multiple/
  );
  assert.throws(
    () => formHTML({ fields: [{ type: "field", inputType: "select", name: "layers", label: "Layers", appearance: "toggles", options: [] }] }),
    /toggle list requires multiple/
  );
  const html = formHTML({
    fields: [
      { type: "field", inputType: "checkbox", name: "enabled", label: "Enabled", appearance: "switch" },
      { type: "field", inputType: "checkbox", name: "state", label: "State", tristate: true, checked: null, appearance: "switch" },
      { type: "field", inputType: "checkbox", name: "published", label: "Published", appearance: "button", tristate: true, checked: null, checkboxLabel: "Live", stateLabels: { true: "Actif", false: "Inactif", null: "Neutre" } },
      { type: "field", inputType: "file", name: "document", label: "Document", appearance: "dropzone", accept: ".pdf" },
      { type: "field", inputType: "select", name: "cities", label: "Cities", multiple: true, appearance: "dual-list", options: [{ value: "paris", label: "Paris" }] },
      { type: "field", inputType: "select", name: "places", label: "Places", multiple: true, appearance: "tree", options: [{ value: "fr", label: "France", count: 1, children: [{ value: "paris", label: "Paris", selected: true }] }] },
      { type: "field", inputType: "select", name: "steps", label: "Steps", multiple: true, appearance: "order", options: [{ value: "one", label: "One", selected: true }] },
      { type: "field", inputType: "select", name: "layers", label: "Layers", multiple: true, appearance: "toggles", options: [{ value: "work", label: "Work", selected: true, help: "Ready", color: "#216b64" }] }
    ]
  });
  assert.match(html, /data-widget="checkbox-switch"/);
  assert.match(html, /data-widget="checkbox-tristate"/);
  assert.match(html, /data-appearance="button"/);
  assert.match(html, /data-true-label="Actif"[^>]*>Neutre</);
  assert.match(html, /role="switch"/);
  assert.doesNotMatch(html, /role="radiogroup"/);
  assert.match(html, /data-widget="file-dropzone"/);
  assert.match(html, /data-dropzone/);
  assert.match(html, /accept="\.pdf"/);
  assert.match(html, /data-widget="select-dual-list"/);
  assert.match(html, /data-widget="select-tree"/);
  assert.match(html, /data-tree-leaf="paris"/);
  assert.match(html, /data-widget="select-order"/);
  assert.match(html, /data-order-value="one"/);
  assert.match(html, /data-widget="select-toggles"/);
  assert.match(html, /data-toggle-value="work"/);
  const withServices = formHTML({
    fields: [{
      type: "field",
      inputType: "select",
      name: "cities",
      label: "Cities",
      multiple: true,
      appearance: "dual-list",
      options: [{ value: "paris", label: "Paris" }],
      services: [
        { type: "checkbox", name: "preferred", title: "Preferred", position: "left" },
        { type: "checkbox", name: "verified", title: "Verified" }
      ]
    }]
  });
  assert.match(withServices, /jdf-combined-services-left[\s\S]*data-field-service="preferred"[\s\S]*jdf-dual[\s\S]*jdf-combined-services-right[\s\S]*data-field-service="verified"/);
  const multi = formHTML({
    fields: [{
      type: "field",
      inputType: "select",
      name: "cities",
      label: "Cities",
      multiple: true,
      options: [{ value: "paris", label: "Paris" }],
      services: [
        { type: "checkbox", name: "preferred", title: "Preferred", position: "left" },
        { type: "checkbox", name: "verified", title: "Verified" }
      ]
    }]
  });
  assert.match(multi, /<select[^>]* multiple/);
  assert.match(multi, /jdf-combined-services-left[\s\S]*data-field-service="preferred"[\s\S]*<select[\s\S]*jdf-combined-services-right[\s\S]*data-field-service="verified"/);
  assert.match(html, /data-available-list/);
  assert.match(html, /data-selected-list/);
});

test("formHTML renders a selectapi field", () => {
  const html = formHTML({
    fields: [
      {
        type: "field",
        inputType: "selectapi",
        name: "person",
        label: "Personne",
        url: "https://exemple.fr/people",
        search: true,
        searchParam: "q",
        listPath: "response.data.results",
        valuePath: "data.id",
        displayPath: "data.fullname",
        hintPath: "data.email",
        truncate: "list",
        placeholder: "Choisir",
        value: "ada",
        required: true
      },
      {
        type: "field",
        inputType: "selectapi",
        name: "city",
        label: "Ville",
        url: "javascript:alert(1)",
        listPath: "data"
      }
    ]
  });

  assert.match(html, /data-select-api data-url="https:\/\/exemple.fr\/people"/);
  assert.match(html, /data-list-path="response.data.results"/);
  assert.match(html, /data-value-path="data.id"/);
  assert.match(html, /data-display-path="data.fullname"/);
  assert.match(html, /data-hint-path="data.email"/);
  assert.match(html, /data-truncate="list"/);
  assert.match(html, /data-search-param="q"/);
  assert.match(html, /data-selected="ada"/);
  assert.match(html, /data-select-api-search/);
  assert.match(html, /<select class="jdf-select-api-native" name="person" required tabindex="-1" aria-hidden="true"><option value="">Choisir<\/option><\/select>/);
  assert.match(html, /data-select-api-toggle aria-label="Personne" aria-expanded="false"/);
  assert.match(html, /data-select-api-panel hidden/);
  assert.match(html, /data-select-api-options role="listbox"/);
  assert.match(html, /data-field="city"/);
  assert.doesNotMatch(html, /javascript:/);
  assert.equal(html.match(/data-select-api-search/g).length, 1);
});

test("formHTML renders selectapi tags from a local list and from an API", () => {
  const html = formHTML({
    fields: [
      {
        type: "field",
        inputType: "selectapi",
        name: "skills",
        label: "Compétences",
        appearance: "tags",
        placeholder: "Ajouter",
        removeLabel: "Enlever",
        value: ["api"],
        options: [
          { value: "design", label: "Design", selected: true },
          { value: "api", label: "API" }
        ]
      },
      {
        type: "field",
        inputType: "selectapi",
        name: "people",
        label: "Personnes",
        appearance: "tags",
        url: "https://exemple.fr/people",
        search: true,
        searchParam: "q",
        listPath: "results",
        valuePath: "id",
        displayPath: "name",
        value: ["ada", "grace"]
      },
      {
        type: "field",
        inputType: "selectapi",
        name: "violet",
        label: "Violet",
        appearance: "tags",
        tagColor: "#7c3aed",
        options: [{ value: "design", label: "Design", selected: true }]
      },
      {
        type: "field",
        inputType: "selectapi",
        name: "amber",
        label: "Ambre",
        appearance: "tags",
        tagColor: "#fde68a",
        options: [{ value: "css", label: "CSS", selected: true }]
      },
      {
        type: "field",
        inputType: "selectapi",
        name: "unsafe",
        label: "Invalide",
        appearance: "tags",
        tagColor: "red; background: url(1)",
        options: [{ value: "x", label: "X" }]
      }
    ]
  });

  assert.match(html, /data-placeholder="Ajouter" data-remove-label="Enlever" data-appearance="tags" data-select-api-state="ready"/);
  assert.match(html, /<select class="jdf-select-api-native" name="skills" multiple tabindex="-1" aria-hidden="true"><option value="design" selected>Design<\/option><option value="api" selected>API<\/option><\/select>/);
  assert.match(html, /data-tags-control/);
  assert.match(html, /data-select-api-tags/);
  assert.match(html, /role="combobox" aria-autocomplete="list" aria-expanded="false" placeholder="Ajouter"/);
  assert.match(html, /data-url="https:\/\/exemple.fr\/people"/);
  assert.match(html, /data-search-param="q"/);
  assert.match(html, /data-selected="\[&quot;ada&quot;,&quot;grace&quot;\]"/);
  assert.match(html, /<select class="jdf-select-api-native" name="people" multiple tabindex="-1" aria-hidden="true"><\/select>/);
  assert.equal(html.match(/data-select-api-state="ready"/g).length, 4);
  assert.doesNotMatch(html, /data-select-api-toggle/);
  assert.match(html, /style="--jdf-tag-color: #7c3aed; --jdf-tag-contrast: #ffffff"/);
  assert.match(html, /style="--jdf-tag-color: #fde68a; --jdf-tag-contrast: #000000"/);
  assert.doesNotMatch(html, /url\(1\)/);
  assert.equal(html.match(/--jdf-tag-color/g).length, 2);
});

function tooltipMarkup(label, text, style = "") {
  const styleAttr = style ? ` style="${style}"` : "";
  return new RegExp(`<span class="jdf-labelled"${styleAttr}>${label}<button type="button" class="jdf-tooltip-trigger" aria-label="Information" data-jdf-tooltip="${text}"><span class="jdf-tooltip-icon" aria-hidden="true">i<\\/span><\\/button><\\/span>`);
}

test("formHTML renders a tooltip beside each label", () => {
  const html = formHTML({
    fields: [
      { type: "field", inputType: "text", name: "code", label: "Code <a>", tooltip: "Majuscules uniquement", tooltipColor: "#0969da", tooltipDelay: 250 },
      { type: "field", inputType: "text", name: "plain", label: "Plain", tooltip: "   " },
      { type: "field", inputType: "text", name: "light", label: "Light", tooltip: "Clair", tooltipColor: "#ffffff" },
      { type: "field", inputType: "text", name: "quiet", label: "Quiet", tooltip: "Muted", hideTooltip: true },
      { type: "field", inputType: "text", name: "hidden", label: "Hidden", tooltip: "Secret", hideLabel: true },
      { type: "field", inputType: "text", name: "bad", label: "Bad", tooltip: "Nope", tooltipColor: "red; background: url(x)" },
      { type: "separator", label: "Section", tooltip: "Détail" },
      { type: "row", label: "Identité", tooltip: "Nom complet", tooltipColor: "var(--jdf-info)", fields: [] },
      { type: "fieldset", legend: "Adresse", tooltip: "Livraison", fields: [] },
      {
        type: "field",
        inputType: "checkbox",
        name: "ok",
        label: "Accord",
        tooltip: "Requis"
      },
      {
        type: "field",
        inputType: "email",
        name: "email",
        label: "E-mail",
        tooltip: "Contact",
        services: [{ type: "checkbox", name: "verified", title: "Vérifié" }]
      },
      {
        type: "repeater",
        name: "items",
        label: "Lignes",
        tooltip: "Ajoutez une ligne",
        form: { fields: [] }
      }
    ]
  });

  assert.match(html, tooltipMarkup("Code &lt;a&gt;", "Majuscules uniquement", "--jdf-tooltip-color: #0969da; --jdf-tooltip-text: #ffffff; --jdf-tooltip-delay: 250ms"));
  assert.match(html, /<label>Plain<input type="text" name="plain"/);
  assert.match(html, tooltipMarkup("Light", "Clair", "--jdf-tooltip-color: #ffffff; --jdf-tooltip-text: #000000"));
  assert.match(html, /<label>Quiet<input type="text" name="quiet"/);
  assert.doesNotMatch(html, /Muted/);
  assert.match(html, /name="hidden" aria-label="Hidden"/);
  assert.doesNotMatch(html, /Secret/);
  const bad = html.match(/data-field="bad">([\s\S]*?)<\/div>/);
  assert.ok(bad);
  assert.match(bad[1], tooltipMarkup("Bad", "Nope"));
  assert.doesNotMatch(bad[1], /tooltip-color/);
  assert.match(html, tooltipMarkup("Section", "Détail"));
  assert.match(html, tooltipMarkup("Identité", "Nom complet", "--jdf-tooltip-color: var\\(--jdf-info\\)"));
  assert.match(html, new RegExp(`<legend>${tooltipMarkup("Adresse", "Livraison").source}<\\/legend>`));
  assert.match(html, new RegExp(`<legend>${tooltipMarkup("Accord", "Requis").source}<\\/legend>`));
  assert.match(html, tooltipMarkup("E-mail", "Contact"));
  assert.match(html, new RegExp(`<legend>${tooltipMarkup("Lignes", "Ajoutez une ligne").source}<\\/legend>`));
  assert.equal(html.match(/Ajoutez une ligne/g).length, 1);
});

test("formHTML renders a trigger field as a preview", () => {
  const html = formHTML({
    fields: [{
      type: "field",
      inputType: "trigger",
      name: "body",
      label: "Corps",
      help: "Aide",
      previewLines: 2,
      moreLabel: "Lire la suite",
      value: "<p>Bonjour <strong>monde</strong></p>"
    }]
  });
  assert.match(html, /class="jdf-trigger" data-field="body" data-trigger-field data-preview-lines="2"/);
  assert.match(html, /data-more-label="Lire la suite" data-less-label="Réduire"/);
  assert.match(html, /<div class="jdf-trigger-heading">.*<span class="jdf-field-label">Corps<\/span>.*<\/div><small>Aide<\/small>/);
  assert.match(html, /data-trigger-preview>Bonjour monde<\/span>/);
  assert.match(html, /data-trigger-more hidden aria-expanded="false">Lire la suite<\/button>/);
  assert.match(html, /data-trigger-value tabindex="-1" autocomplete="off" aria-label="Corps" name="body"/);
  assert.match(html, /value="&lt;p&gt;Bonjour &lt;strong&gt;monde&lt;\/strong&gt;&lt;\/p&gt;"/);
  assert.doesNotMatch(html, /<strong>/);
});

test("a repeatable trigger field keeps its card and uses service actions", () => {
  const html = formHTML({
    fields: [{
      type: "field",
      inputType: "trigger",
      name: "notes",
      label: "Notes",
      help: "Aide",
      repeatable: true,
      removeLabel: "Supprimer",
      value: "<p>Bonjour</p>",
      services: [
        { type: "checkbox", name: "preferred", title: "Préféré", position: "left" },
        { type: "checkbox", name: "verified", title: "Vérifié" }
      ]
    }]
  });
  assert.match(html, /jdf-combined-services-left[\s\S]*data-field-service="preferred"[\s\S]*class="jdf-trigger-heading"/);
  assert.match(html, /class="jdf-field-label">Notes<\/span>[\s\S]*jdf-combined-services-right[\s\S]*data-field-service="verified"/);
  assert.match(html, /data-trigger-preview>Bonjour<\/span>/);
  assert.match(html, /class="jdf-service-action" data-repeatable-field-remove aria-label="Supprimer" title="Supprimer">×<\/button>/);
  assert.match(html, /jdf-combined-row jdf-repeatable-control-frame/);
});

test("formHTML sanitizes string styles, fetch URLs and address config", () => {
  const styled = formHTML({
    fields: [{ type: "fieldset", legend: "Box", style: "padding: 1rem; color: red</style>; gap: 1rem" }]
  });
  assert.match(styled, /style="padding: 1rem; color: red\/style; gap: 1rem"/);
  assert.doesNotMatch(styled, /<\/style>/);

  const dashed = formHTML({
    fields: [{ type: "fieldset", legend: "Box", style: "padding: 0.75rem; border: 1px dashed var(--jdf-border-color, currentColor); border-radius: 0.25rem" }]
  });
  assert.match(dashed, /border: 1px dashed var\(--jdf-border-color, currentColor\)/);

  const remote = formHTML({
    fields: [
      { type: "field", inputType: "selectapi", name: "people", label: "People", url: "/api/people" },
      { type: "field", inputType: "selectapi", name: "blocked", label: "Blocked", url: "data:application/json,{}" },
      { type: "field", inputType: "image", name: "ok", alt: "Ok", src: "data:image/png;base64,aaa" },
      { type: "field", inputType: "image", name: "bad", alt: "Bad", src: "data:text/html,hi" }
    ]
  });
  assert.match(remote, /data-url="\/api\/people"/);
  assert.doesNotMatch(remote, /data:application\/json/);
  assert.match(remote, /src="data:image\/png;base64,aaa"/);
  assert.doesNotMatch(remote, /data:text\/html/);

  assert.throws(
    () => formHTML({ fields: [{ type: "field", inputType: "address", name: "place", label: "Place", url: "javascript:alert(1)" }] }),
    /http\(s\) or relative/
  );

  const address = formHTML({
    fields: [{
      type: "field",
      inputType: "address",
      name: "place",
      label: "Secret label",
      help: "Do not dump",
      url: "https://example.test/search",
      searchParam: "q"
    }]
  });
  const config = address.match(/data-address-config="([^"]*)"/)?.[1] ?? "";
  assert.match(config, /https:\/\/example.test\/search/);
  assert.doesNotMatch(config, /Secret label|Do not dump|help|label/);

  const injected = formHTML({
    fields: [{
      type: "field",
      inputType: "address",
      name: "place",
      label: "Place",
      url: "https://example.test/search",
      parts: [{ key: "city", label: "Ville", inputType: 'image" src="x" onerror="alert(1)' }]
    }]
  });
  assert.match(injected, /<input type="text" value="" data-widget-ui data-address-part="city">/);
  assert.doesNotMatch(injected, /<input[^>]*onerror|<input[^>]*type="image"/);

  const overlay = formHTML({
    style: "background-image: url(https://evil.example/x); position: fixed; inset: 0; padding: 1rem"
  });
  assert.match(overlay, /padding: 1rem/);
  assert.doesNotMatch(overlay, /url\(|position:|inset:/);

  const blob = formHTML({
    fields: [{ type: "field", inputType: "selectapi", name: "catalog", label: "Catalog", url: "blob:http://localhost:4190/abc" }]
  });
  assert.match(blob, /data-url="blob:http:\/\/localhost:4190\/abc"/);
  const fileBlob = formHTML({
    fields: [{ type: "field", inputType: "selectapi", name: "catalog", label: "Catalog", url: "blob:null/17e7c37e-df94-473b-8421-e49a81fbaf3d" }]
  });
  assert.match(fileBlob, /data-url="blob:null\/17e7c37e-df94-473b-8421-e49a81fbaf3d"/);
  const emptyBlob = formHTML({
    fields: [{ type: "field", inputType: "selectapi", name: "catalog", label: "Catalog", url: "blob:null/" }]
  });
  assert.doesNotMatch(emptyBlob, /data-url=/);

  assert.throws(
    () => formHTML({}, { themeColor: "red; background:url(https://evil.example)" }),
    /Invalid CSS color/
  );
});

test("formHTML renders calendar and timezone fields without a DOM", () => {
  const html = formHTML({
    fields: [
      { type: "field", inputType: "calendar", name: "visit", label: "Visite", value: "2026-11-09", locale: "fr-FR", weekStartsOn: 1 },
      { type: "field", inputType: "timezone", name: "zone", label: "Fuseau", value: "Europe/Paris", locale: "fr-FR" }
    ]
  });
  assert.match(html, /data-widget="calendar"/);
  assert.match(html, /data-calendar-toggle/);
  assert.match(html, /value="2026-11-09"/);
  assert.match(html, /data-widget="timezone"/);
  assert.match(html, /data-timezone-toggle/);
  assert.match(html, /value="Europe\/Paris"/);
});

test("service chrome keeps one frame and omits empty slots", () => {
  const html = formHTML({
    fields: [{
      type: "field",
      inputType: "password",
      name: "secret",
      label: "Secret",
      revealable: true,
      clearable: true
    }]
  });
  assert.match(html, /class="jdf-password-control jdf-control-frame"/);
  assert.doesNotMatch(html, /jdf-combined-row/);
  assert.doesNotMatch(html, /jdf-combined-services-left/);
  assert.match(html, /jdf-combined-services-right/);
});

test("a mistyped country or language is reported instead of removing the limit", () => {
  const phone = countries => formHTML({ fields: [{ type: "field", inputType: "tel", name: "phone", label: "Phone", format: "phone", countries }] });
  const language = languages => formHTML({ fields: [{ type: "field", inputType: "language", name: "language", label: "Language", languages }] });
  assert.throws(() => phone(["FR", "ZZ"]), /Unknown phone country ZZ/);
  assert.throws(() => language(["fr_FR"]), /Invalid language tag fr_FR/);
  assert.match(phone([]), /data-default-country="FR"/);
  assert.match(phone(["be"]), /data-default-country="BE"/);
  assert.match(language(["fr", "en"]), /data-widget="language"/);
});
