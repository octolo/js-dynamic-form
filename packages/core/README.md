# @octolo/js-dynamic-form

Vanilla JavaScript library. It renders a form from a JSON config.
The same core is used by the builder, the Web Component, React, and Vue.

## Installation

```bash
npm install @octolo/js-dynamic-form
```

The package works in a JavaScript project as well as a TypeScript project.
`.d.ts` declarations are published with the JavaScript. The consuming
project does not need a compile step.

## Trust

Configuration is a trusted input. `class`, `style`, templates, and widgets
produce HTML, CSS, or code executed by the page. Styles reject `url()` and
layer positioning. API list and address fields call `fetch` on the given
URL. A relative URL is sent with the page cookies. A `blob:` URL is accepted
if it points to `http:`, `https:`, `file:`, or the opaque `null` origin of
`file://` pages. Do not pass a configuration written by a visitor without
checking it first.

```js
import { createField, destroyForm, readForm, renderForm, validateForm } from "@octolo/js-dynamic-form";
import type { FormConfig, FormValues } from "@octolo/js-dynamic-form";
```

The type import is erased at compile time. A `.js` file imports only the
functions.

## Usage

```js
import { renderForm, readForm } from "@octolo/js-dynamic-form";

const form = renderForm(document.querySelector("#app"), {
  name: "Contact",
  fields: [
    { type: "field", inputType: "email", name: "email", label: "Email", required: true },
    { type: "separator" },
    {
      type: "fieldset",
      legend: "Address",
      fields: [
        { type: "field", inputType: "text", name: "city", label: "City" }
      ]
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
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  console.log(readForm(form));
});
```

### Column layout

The `columns` node lays out its fields in a grid of equal-width columns.
The grid becomes a single column below 40 rem, with CSS only.
As with `row` and `block`, field names and values stay flat in the
`readForm` result.

```js
{
  type: "columns",
  columns: 2,
  fields: [
    { type: "field", inputType: "text", name: "firstName", label: "First name" },
    { type: "field", inputType: "email", name: "email", label: "Email" }
  ]
}
```

CSS is not injected. Loading stays explicit. Structure CSS is required. It
handles row layout and adapted controls such as password, radios, and
checkboxes:

```js
import "@octolo/js-dynamic-form/style.css";
import "@octolo/js-overlay/style.css";
```

`style.css` imports the structure, the default theme, and Glass. Choose the
theme with the `theme` option (`default`, `glass`, or `none`), which sets
`data-jdf-theme` on the form. Glass gives controls a translucent background,
blur, and a softer radius, modeled on js-overlay surfaces. The form stays
transparent: the theme colors the fields, not the canvas. `none` keeps the
surfaces, placement, and actions of compound controls, without the theme
radius or margins. `themeColor` and `themeTextColor` also apply to `none`.
Size is set with `size` (`small`, `normal`, `large`). Appearance colors are
passed with `themeColor`, `themeTextColor`, and `tooltipColor`.

The visual theme is distinct from the color mode.
`auto` is the default mode: it follows `prefers-color-scheme`. `light` and
`dark` replace it. CSS reacts to a system change, without JavaScript.

```js
renderForm(document.querySelector("#app"), config, { theme: "glass", colorScheme: "dark" });
```

The form receives `data-jdf-color-scheme`. `auto` leaves `color-scheme: light dark`.
A forced mode sets `color-scheme` to `light` or `dark`. Palettes live in
`@octolo/js-dynamic-form/themes/palette.css`, imported by the default and
glass themes. A third-party theme can import that palette or redefine the
same selectors. Border, focus, and hover mixes stay in each theme.

`contrastColor(color)` chooses black or white text for an explicit
hexadecimal color. `createSemanticPalette(themeColor)` only adapts
success, danger, warning, and info to a custom background color. Neither
function follows the system preference. A CSS variable set on the form
stays above the automatic palette.

The `radius` option sets the control radius independently of the theme.
The `borderWidth` option sets border thickness the same way.
Without these options, the theme keeps its default radii and shows no border.
A field, row, or other node can also carry `radius` and `borderWidth` to
change only that element.

```js
renderForm(document.querySelector("#app"), config, { radius: "2px", borderWidth: "1px" });
```

It accepts a single non-negative CSS length, for example `0`,
`4px`, `0.25rem`, or `50%`. Invalid values throw a `TypeError`.
`isValidRadius(value)` can check a value before using it.
Custom templates receive `FieldView` and `NodeView`, partial views of the
field or node configuration.
Without this option, default radii vary with field size.
Custom themes can use `--jdf-custom-radius` to support it.
Outer surfaces of lists, drop zones, and trigger cards also follow this
radius and the `border` class applied to the form or field.
Separators, inner borders, and widget-specific shapes stay distinct. For a
custom widget, these variables adopt the same settings without adding a
frame around the widget:

```css
.my-widget {
  border: var(--jdf-border-width, 0) solid var(--jdf-border-color, currentColor);
  border-radius: var(--jdf-custom-radius, var(--jdf-radius, 0.25rem));
}
```

`renderForm` writes the form into the given element. `readForm` reads the
values: groups stay flat, repeatable subforms become arrays. The Add button
adds a row, Remove deletes it.

`FormValue` includes `null`. `readForm` returns it for a radio group with no
choice and for an empty single file field. An empty multiple file field
returns an empty array. CSS is not changed by this read: it still has to be
loaded explicitly.

`destroyForm(form)` removes listeners added by `renderForm`, aborts still
active `selectapi` searches, cleans widgets, and removes the form. A second
call does not throw.

To create a single field, `createField` returns a detached instance. Mount
it in a container that is not already inside a form; `control` gives access
to the main native control and `destroy()` cleans the instance:

```js
const search = createField({
  type: "field",
  inputType: "search",
  name: "query",
  label: "Search"
});

search.mount(document.querySelector("#table-search"));
search.control?.focus();
// When the field is no longer used:
search.destroy();
```

`element` is a standalone one-field form, required by the lifecycle of
advanced widgets. It can be mounted in any container, for example a table
header, but not inside another `<form>`. To add a field to an existing form,
pass it through `renderForm` instead.

## Address

The `address` field searches for an address, then keeps a single object
value. Expandable subfields stay editable and resync that value.

```js
{
  type: "field",
  inputType: "address",
  name: "shipping",
  label: "Shipping address",
  url: "https://nominatim.openstreetmap.org/search",
  params: { format: "json", addressdetails: 1, limit: 5 },
  displayPaths: ["display_name"],
  mappings: {
    addressLine1: {
      paths: ["address.house_number", "address.road"],
      strategy: "join"
    },
    city: ["address.city", "address.town", "address.village"],
    postalCode: "address.postcode",
    country: "address.country",
    latitude: "lat",
    longitude: "lon"
  },
  debounce: 1000,
  details: "after-select"
}
```

`readForm(form)` returns for example:

```js
{
  shipping: {
    text: "10 rue de Rivoli, 75001 Paris, France",
    addressLine1: "10 rue de Rivoli",
    city: "Paris",
    postalCode: "75001",
    country: "France",
    latitude: "48.855",
    longitude: "2.36"
  }
}
```

The widget does not know any particular provider. The URL can target a
public API, a private instance, or a proxy. `searchParam`, `resultsPath`,
`displayPaths`, `params`, and `mappings` describe its format directly:

```js
{
  type: "field",
  inputType: "address",
  name: "address",
  label: "Address",
  url: "/api/addresses",
  searchParam: "query",
  resultsPath: "data.items",
  displayPaths: ["label"],
  params: { locale: "fr" },
  mappings: {
    text: "label",
    city: ["address.city", "address.town"],
    addressLine1: {
      paths: ["address.number", "address.street"],
      strategy: "join",
      separator: " "
    }
  }
}
```

`parts` replaces the displayed structured fields and can choose their key,
label, group, and type. `minLength`, `debounce`, `limit`, and `details`
control search and expansion.

The clear action is off by default for compatible fields;
`clearable: true` enables it and it appears when a value exists. For an
address, it also clears the structured components. Disabled or read-only
fields are not clearable. Custom widgets keep their own behavior.

The examples provide two complete mappings for Nominatim and Photon; they
are not built-in providers. They call the public services directly only
after typing. The Nominatim example waits for 3 characters and one second,
limits results, and uses the widget memory cache. In production, respect
the provider terms; a proxy or dedicated instance is preferable for
sustained traffic. The examples configure OpenStreetMap attribution with
`attributionLabel` and `attributionUrl`. It appears as © next to the label:
the text is visible on hover or focus and the icon opens the link when an
HTTP(S) URL is provided. If the label is hidden, attribution stays visible
above the control.

## Appearances

Appearance changes rendering without changing the type or the value
contract. None of them upload a file to a server.

```js
{ type: "field", inputType: "checkbox", name: "enabled", label: "Enabled", appearance: "switch" }
{ type: "field", inputType: "checkbox", name: "state", label: "State", tristate: true, checked: null }
{ type: "field", inputType: "checkbox", name: "state", label: "State", appearance: "switch", tristate: true }
{ type: "field", inputType: "checkbox", name: "published", label: "Publication", appearance: "button", tristate: true, stateLabels: { true: "Active", false: "Inactive", null: "Neutral" } }
{ type: "field", inputType: "radio", name: "size", label: "Size", appearance: "button", options: [{ value: "s", label: "S" }, { value: "l", label: "L", checked: true }] }
{ type: "field", inputType: "checkbox", name: "preferred", label: "Preferred", appearance: "icon", hideCheckboxLabel: true }
{ type: "field", inputType: "file", name: "documents", label: "Documents", appearance: "dropzone", multiple: true }
{ type: "field", inputType: "select", name: "cities", label: "Cities", multiple: true, appearance: "dual-list", searchable: true, options: [] }
{ type: "field", inputType: "select", name: "places", label: "Places", multiple: true, appearance: "tree", options: [{ value: "fr", label: "France", count: 2, children: [{ value: "paris", label: "Paris", selected: true }] }] }
{ type: "field", inputType: "select", name: "steps", label: "Steps", multiple: true, appearance: "order", options: [{ value: "one", label: "One", selected: true }, { value: "two", label: "Two", selected: true }] }
{ type: "field", inputType: "select", name: "layers", label: "Layers", multiple: true, appearance: "toggles", options: [{ value: "work", label: "Work", selected: true, help: "Loaded", color: "#216b64" }] }
{ type: "field", inputType: "selectapi", name: "skills", label: "Skills", appearance: "tags", options: [{ value: "design", label: "Design", selected: true }, { value: "api", label: "API" }] }
{ type: "field", inputType: "selectapi", name: "people", label: "People", appearance: "tags", url: "/api/people", listPath: "results", valuePath: "id", displayPath: "name", search: true }
```

A binary checkbox or switch returns `true` or `false`. With
`tristate: true`, both stay a single control and return `true`, `false`, or
`null`. The switch then places its thumb on the left, center, or right.
The button, checkbox or radio, uses the same colors: white at rest, solid
green for the active state. A neutral checkbox stays grey and italic, an
inactive checkbox stays struck through. `stateLabels` can replace the text
for each state. The button has the same height as an `input type="button"`.
The cycle is neutral, active, then inactive. The dual list requires
`multiple: true` and returns values in option order. Tags
(`appearance: "tags"`) add each choice in the field and remove it with the
cross. Without `url`, `options` is the already loaded list. With `url`, the
list comes from the API, with local filtering or remote search. The read
value is an array of strings. Without `tagColor`, the background follows
theme contrast. With `tagColor: "#7c3aed"`, the background takes that color
and the text stays readable. `freeValue: true` accepts a tag missing from
the list. `limit` caps the number of tags. Enter adds the typed value,
Backspace or Delete removes the last one when the search field is empty.

For a list from an API, `displayPath` is the title and `hintPath` is the
subtitle. By default they are shown on one line, separated by a dash.
`optionDisplay: "stacked"` shows them on two lines in the list.
`selectedDisplay` sets the selection separately: `"inline"` (default),
`"stacked"` for two lines in the field, or `"below"` for the title in the
field and the subtitle underneath. `truncate` cuts long text instead of
wrapping it. `"all"` cuts the active choice and the list, `"choice"` only
the selected value, `"list"` only the open list. The full text stays
available on hover of the truncated area. In tags mode, subtitles shown
below the field are preceded by each selection title. These options do not
change returned values; without `hintPath`, only the title is shown.

```js
{
  type: "field", inputType: "selectapi", name: "person", label: "Person",
  url: "/api/people", listPath: "results", valuePath: "id",
  displayPath: "name", hintPath: "email",
  optionDisplay: "stacked", selectedDisplay: "below", truncate: "choice"
}
```

```js
{ type: "field", inputType: "text", name: "city", label: "City", appearance: "autocomplete", options: [{ value: "paris", label: "Paris" }] }
{ type: "field", inputType: "text", name: "code", label: "Code", appearance: "otp", length: 6, mode: "numeric" }
{ type: "field", inputType: "tel", name: "phone", label: "Phone", format: "phone", country: "FR", value: "+33612345678" }
{ type: "field", inputType: "text", name: "amount", label: "Amount", format: "currency", currency: "EUR" }
{ type: "field", inputType: "text", name: "share", label: "Share", format: "percent" }
{ type: "field", inputType: "text", name: "iban", label: "IBAN", format: "iban" }
{ type: "field", inputType: "calendar", name: "visit", label: "Visit", value: "2026-11-09", weekStartsOn: 1 }
{ type: "field", inputType: "timezone", name: "zone", label: "Time zone", value: "Europe/Paris" }
{ type: "field", inputType: "language", name: "language", label: "Language", value: "en", languages: ["en", "fr"] }
{ type: "field", inputType: "date-range", name: "stay", label: "Stay", value: { start: "2026-11-09", end: "2026-11-16" } }
{ type: "field", inputType: "time-range", name: "shift", label: "Hours", value: { start: "09:00", end: "12:30" } }
{ type: "field", inputType: "datetime-range", name: "slot", label: "Slot", value: { start: "2026-11-09T09:00", end: "2026-11-09T12:30" } }
```

Autocomplete returns `string` or `null`. Without `freeValue`, a value
missing from the options is cleared. The one-time code returns a single
string. `mode: "text"` accepts more than digits. Formats display readable
input and `readForm` returns the canonical value.
For `currency` and `percent`, `unitPosition: "left"` or `"right"` chooses
the symbol side; without this option, the usual placement is kept.
`format: "phone"` adds a searchable country picker (ISO 3166-1 alpha-2,
emoji flag) and normalizes the number to E.164: with FR +33,
`06 12 34 56 78` becomes `+33612345678`. `country` sets the default
country, otherwise `FR`. `countries: ["FR", "BE"]` limits the picker to these
countries, in this order; a number from another one is then invalid. Countries
that share a calling code are not told apart: with `["US"]`, a Canadian
number (+1) is accepted. An unknown code throws a `TypeError`. The other formats return a decimal amount, a
decimal percentage, or an uppercase IBAN without spaces. `calendar` opens a
Gregorian month grid and `readForm` returns a civil date `YYYY-MM-DD`.
`timezone` chooses an IANA zone and `readForm` returns the identifier, for
example `Europe/Paris`. `language` chooses a BCP 47 language tag. Each language is
written in its own name ("Français", "English"), with its region only when
the tag has one: `fr-CA` gives "Français (Canada)". `languages` limits the
choices and sets their order; without it, the field offers the common languages that the
browser can name. An invalid tag throws a `TypeError`. `readForm` returns the tag as it is written in `languages`.
`flags: true` adds the flag of the main country of each language, and
`flags: { en: "GB" }` chooses it. Flags are emojis: Windows usually
shows two letters instead. The phone, time zone, and language pickers show
their search box from 8 choices. `date-range`, `time-range`, and `datetime-range`
are first-class types. Their value is `{ start, end }`, and each side can
be `null`. `min` and `max` bound both sides, and the end must follow the
start.

`period` adds that same interval to any other field. The end stays
optional. `readForm` then returns an object, as with services: the field
value is under `valueKey` (or `value`), with `start` and `end`.
`end` is `null` while it is empty. `min` and `max` are set in `period`,
separately from the field ones. If the field is required, the start is too,
unless `period.required: false`. An end without a start is rejected, and
the end must follow the start. `start` and `end` cannot be used as
`valueKey` or as a service name.

```js
{
  type: "field",
  inputType: "text",
  name: "role",
  label: "Role",
  value: "Director",
  period: { start: "2024-01-01", end: null }
}
```

`readForm` returns `{ role: { value: "Director", start: "2024-01-01", end: null } }`.
The same addition applies to a repeatable field. `start` and `end` join the
services in each object:

```js
{
  type: "field",
  inputType: "email",
  name: "roles",
  label: "Roles",
  repeatable: true,
  valueKey: "label",
  minItems: 1,
  value: "Director",
  period: { start: "2024-01-01", end: null },
  services: [
    { type: "checkbox", name: "preferred", title: "Preferred", position: "left" }
  ]
}
```

`readForm` returns `{ roles: [{ label: "Director", preferred: false, start: "2024-01-01", end: null }] }`.

## Trigger field

`inputType: "trigger"` does not edit its value. It shows a frame: the title,
the help text, then a truncated preview of the content. A click on the
frame emits `jdf-trigger`, with `detail.name` and `detail.value`. The
application then opens its own editor, for example rich text, writes the
result into `[data-trigger-value]`, and emits `input`. The preview follows.
“Read more” only expands the preview. `previewLines` defaults to 3.
`moreLabel`, `lessLabel`, and `emptyLabel` replace the labels. `readForm`
returns the raw string.

```js
{ type: "field", inputType: "trigger", name: "body", label: "Body", help: "Visible in the preview.", previewLines: 3, value: "<p>Hello</p>" }

form.addEventListener("jdf-trigger", (event) => {
  const input = event.target.closest("[data-trigger-field]")?.querySelector("[data-trigger-value]");
  if (!(input instanceof HTMLInputElement)) return;
  input.value = editOutside(event.detail.value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
});
```

`createSemanticPalette(themeColor)` computes semantic colors from a custom
color. It does not choose the system light or dark mode:

```js
import { createSemanticPalette } from "@octolo/js-dynamic-form";

for (const [property, value] of Object.entries(createSemanticPalette("#ffffff"))) {
  form.style.setProperty(property, value);
}
```

The palette provides `--jdf-success`, `--jdf-danger`, `--jdf-warning`, and
`--jdf-info`. The builder applies it automatically when its theme color
changes. The switch and button are red for `false` and green for `true`.
The three-state version adds grey for `null`. `stateColors` replaces those
colors on both appearances, for example
`{ false: "#7c3aed", null: "#ca8a04", true: "#0369a1" }`. These CSS
variables remain overridable.

`configureForm({ widgets })` registers a global widget. The same name in
`renderForm` options replaces it. `mount()` can return a cleanup function,
called when the element is removed or by `destroyForm()`. Built-in widgets
are selected automatically by `appearance`.

## Errors

On submit, the library checks the fields and shows the result: a summary at
the top of the form, and the message under the affected field. The summary
shows the error count, then separates general errors from field errors.
An invalid submit is cancelled before other `submit` listeners.

The checks already described in the config are enough:

- empty required field, including an unchecked box;
- invalid email or web address;
- regular expression (`pattern`);
- minimum or maximum length;
- minimum, maximum, or step.

A message can replace the default text:

```js
{
  type: "field",
  inputType: "text",
  name: "code",
  label: "Code",
  required: true,
  pattern: "[A-Z]+",
  messages: {
    valueMissing: "Enter a code.",
    patternMismatch: "Use uppercase letters only."
  }
}
```

`messages.summary` on the form config adds a sentence under the error
count. `configureForm({ messages })` changes the texts of every form.

An error from elsewhere, for example an email already in use, is added with
`setFormErrors`. It stays visible with input errors. Changing a field
removes only its external error; general errors and other field errors stay
visible. External errors do not block a new submit: the server can then
check the data again.

```js
import { renderForm, readForm, setFormErrors } from "@octolo/js-dynamic-form";

const form = renderForm(document.querySelector("#app"), config);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const response = await fetch("/signup", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(readForm(form))
  });
  if (response.ok) return;
  setFormErrors(form, {
    form: "Could not save.",
    fields: { email: "This email address is already in use." }
  });
});
```

For another format, provide an adapter function. It receives the response
and returns `{ form, fields }`; `fields` keys are the form control names,
including nested field indexes.

```js
setFormErrors(form, responseData, data => ({
  form: data.message,
  fields: Object.fromEntries(data.issues.map(issue => [issue.path, issue.messages]))
}));
```

For example, an error on the first row of a repeatable form can use
`rows[0].email`. The adapter must convert paths and messages from the
system in use. An invalid response or adapter result throws a `TypeError`.

`clearFormErrors(form)` removes external errors and input errors.
`validateForm(form)` reruns validation and returns `true` when everything is
valid, including when there are no external errors. On submit, only local
validation errors block the `submit` handler.

A password can offer to reveal its value:

```js
{
  type: "field",
  inputType: "password",
  name: "password",
  label: "Password",
  revealable: true
}
```

A separator can stay a simple line, or carry optional text.
`align` is `left`, `center`, or `right`. Without a value, the text is
centered.

```js
{ type: "separator", label: "Address", align: "left" }
```

Fields can share a line with a `row` node:

```js
{
  type: "row",
  fields: [
    { type: "field", inputType: "text", name: "firstName", label: "First name" },
    { type: "field", inputType: "text", name: "lastName", label: "Last name" }
  ]
}
```

A field can produce an array of values directly:

```js
{
  type: "field",
  inputType: "email",
  name: "emails",
  label: "Email addresses",
  repeatable: true,
  minItems: 1,
  maxItems: 5,
  addLabel: "Add an email",
  removeLabel: "Remove"
}
```

`readForm` then returns `{ emails: ["a@example.com", "b@example.com"] }`.
`required` stays the same flag as for other fields. On a repeatable field,
it means at least one value is required.
Remove and move actions are placed independently with `removePosition` and
`orderPosition` (`"left"` or `"right"`, right by default). The move-up and
move-down buttons stay stacked and appear only from two items. These
options also apply to `repeater` nodes. The period stays under the control.
In a vertical layout, `removeVerticalPosition` and `orderVerticalPosition`
accept `"top"` or `"bottom"`. By default, order buttons are at the top and
remove is at the bottom. These options also stack `repeater` actions on the
chosen side.

### Native service actions

Any field, including Select API, can expose a native button in its left or right
service slot. Button services use `icon: { text, class }`, the same positioning
options as checkbox services, and the field's disabled state:

```js
services: [{
  type: "button",
  name: "refresh",
  title: "Refresh",
  position: "left",
  icon: { text: "↻" }
}]
```

Activation emits the bubbling, composed `jdf-service-action` event from the
button. Its `FieldServiceActionDetail` contains `name` (the field name), `action`
(the service name), and `value` (the current field or repeatable item value).
The application handles the action; button services do not submit the form,
change values, or turn scalar values into objects. Destroying the form removes
the action listener.

A repeatable field can keep a simple row while adding icon services on the
left or right of the control. `valueKey` names the main value in each
object:

```js
{
  type: "field",
  inputType: "email",
  name: "emails",
  label: "Email addresses",
  repeatable: true,
  valueKey: "email",
  minItems: 1,
  services: [
    {
      type: "checkbox",
      name: "preferred",
      title: "Preferred address",
      help: "Choose this address as the main address. Only one can be preferred.",
      position: "left",
      exclusive: true,
      required: true,
      stateIcons: {
        true: { text: "★" },
        false: { text: "☆" }
      }
    },
    {
      type: "checkbox",
      name: "verified",
      title: "Verified address",
      help: "Indicates that this address has been confirmed.",
      position: "right",
      stateIcons: {
        true: { class: "fa-solid fa-circle-check" },
        false: { class: "fa-regular fa-circle" }
      }
    }
  ]
}
```

The resulting value is
`{ emails: [{ email: "a@example.com", preferred: true, verified: false }] }`.
An `exclusive` service can be active on only one row. With `required`, one
row always stays active. Each service shows only its icon.
The default position is `"right"`. On a tall control, services stack on
their side. For native multiple selects and dual lists, services and
repeatable actions are integrated in the list surface, without a second
background. Other widgets use the same layout around their rendering by
default; a custom widget can also integrate these zones in its own surface.
Services and order or remove actions share the theme hover colors
(`--jdf-hover` and `--jdf-hover-text`) when they are active.
Each service can set `verticalPosition: "top"` or `"bottom"` to align it at
the top or bottom of its side. Items without a vertical position join the
top group when a position is set. Item order in each group is kept; the top
group comes before the bottom group, including when the control stays on
one line. Without a vertical option, the previous service layout is kept.
In a non-repeatable `trigger`, services stay on one line in the header; for
a repeatable `trigger`, they share the side zones with the actions.

```js
{
  type: "field", inputType: "textarea", name: "notes", label: "Notes",
  repeatable: true, rows: 8,
  orderPosition: "left", orderVerticalPosition: "top",
  removePosition: "left", removeVerticalPosition: "bottom",
  services: [
    { type: "checkbox", name: "important", title: "Important", position: "right", verticalPosition: "top" },
    { type: "checkbox", name: "verified", title: "Verified", position: "right", verticalPosition: "bottom" }
  ]
}
```

`title` is the accessible name. `help` is the help text: it becomes the
tooltip on hover. Without `help`, the tooltip reuses `title`.

`stateIcons` accepts a CSS class and text per state. Material Symbols,
Font Awesome, or a private library are loaded by the application, never by
`@octolo/js-dynamic-form`. Text and classes are escaped; arbitrary HTML or
SVG must go through a custom widget or template.

## Behaviors

`visibleWhen` shows a field, row, block, fieldset, separator, or repeater
according to another field. Without `equals` or `in`, the block appears
when the value is not empty. A checked box is `true`.

```js
{ type: "field", inputType: "text", name: "detail", label: "Please specify", visibleWhen: { field: "other", equals: true } }
```

A hidden field is neither validated nor returned by `readForm`. Its named
controls are temporarily disabled: a classic HTML submit does not send them
either. Their values and initial disabled state are kept when the field
becomes visible again. The server must still check received data.

`writeForm(form, values)` fills an already rendered form. Missing keys stay
unchanged. Repeaters adjust to the array length. A file cannot be copied
from JSON.

`sameAs` requires the same value as another field. The message is replaced
with `messages.sameAsMismatch`. `copy` on a checkbox copies `from` to `to`
while it is checked, then leaves the copy editable.

`autocomplete` is the browser HTML attribute (`email`, `street-address`,
`new-password`). Move-up and move-down buttons reorder a repeater and a
repeatable field.

`labels` replaces interface texts, on the form or with
`configureForm({ labels })`. Validation texts stay in `messages`.

```js
labels: {
  search: "Search",
  searchCountry: "Search for a country",
  countryPlaceholder: "Country, FR, or +33",
  searchAddress: "Search for an address",
  moveUp: "Move up",
  moveDown: "Move down",
  clear: "Clear"
}
```

## Tooltip

`tooltip` places a js-overlay tooltip on the label. It opens on hover,
focus, or touch of the icon shown beside it. The wait before opening is
`--jdf-tooltip-delay`, 100 ms by default.

The color is global, like the field color. It paints the icon and the
tooltip background. `--jdf-tooltip-color` is `--jdf-info` until it is
replaced. Text becomes black or white according to that color’s luminance,
with the same calculation as `contrastColor`.
`tooltipColor` and `tooltipDelay` set a specific tooltip. The delay is
given in milliseconds.

```js
form.style.setProperty("--jdf-tooltip-color", "#7c3aed");
form.style.setProperty("--jdf-tooltip-delay", "200ms");

{
  type: "field",
  inputType: "email",
  name: "email",
  label: "Email",
  tooltip: "We use this address to reply to you.",
  tooltipColor: "#0969da",
  tooltipDelay: 400
}
```

The same setting applies to the text of a separator, row, group, and
subform. `hideLabel` hides the label and the icon together.
`hideTooltip` removes the icon and keeps the label.

## Overriding templates

`input` is the fallback for every native type. A template named after the
type takes priority. `textarea`, `select`, and `radio` have a dedicated
template, because their structure is not that of a simple `input`.

```js
import { configureForm, renderForm } from "@octolo/js-dynamic-form";

configureForm({
  templates: {
    input: ({ type, attributes }) =>
      `<input class="control" type="${type}"${attributes}>`,
    textarea: ({ attributes, value, escapeHtml }) =>
      `<textarea class="control"${attributes}>${escapeHtml(value)}</textarea>`
  }
});

renderForm(element, config, {
  templates: {
    text: ({ attributes }) =>
      `<input class="text-control" type="text"${attributes}>`
  }
});
```

Resolution is: local type, local `input`, global type, global `input`, then
the internal template. `field` overrides the wrapper of every field and
`fieldTypes.checkbox` or `fieldTypes.radio` a particular wrapper.

A control template or a custom widget `render` can call
`renderServiceSlots()` to place services and repeatable actions in its own
surface. The function is optional and is provided only when there are
services or actions. Insert both returned zones, even if one is empty, and
call it at most once; otherwise an error is thrown. Without a call, the
generic rendering places them around the control.

```js
const widget = {
  render: ({ attributes, renderServiceSlots }) => {
    const slots = renderServiceSlots?.() ?? { left: "", right: "" };
    return `<div class="my-widget">${slots.left}<input${attributes}>${slots.right}</div>`;
  },
  mount: ({ host }) => { /* initialize the widget */ }
};
```

A `field` or `fieldTypes` template can also use this function if the
control has not already called it. In that case, use `rawControl` with the
returned zones, rather than `control`, which already contains the generic
service wrapper. If the control integrated the zones, `renderServiceSlots`
is no longer provided to the field template and `control` contains that
integrated rendering.

## Browser

`@octolo/js-dynamic-form/browser.js` exposes the same functions on
`JSDynamicForm`. The script can be loaded by a `file://` page. Also load
`@octolo/js-overlay/style.css`. The browser bundle already includes the
js-overlay JavaScript.
