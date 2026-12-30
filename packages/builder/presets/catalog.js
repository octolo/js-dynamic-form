globalThis.JSDynamicFormComponentCatalog = [
  {
    id: "form",
    title: "Form",
    description: "Complete form layouts and behaviors.",
    category: "Component"
  },
  {
    id: "input",
    title: "Input",
    description: "One input type with the options that change its display.",
    category: "Component"
  }
];

globalThis.JSDynamicFormPresetIndex = [
  ["form/structure", "form", "structure", "Structure", "Rows, blocks, nested forms and separators."],
  ["form/fieldset", "form", "fieldset", "Fieldsets", "Grouped fields with a legend."],
  ["form/allInputs", "form", "allInputs", "All inputs", "One example of every input type."],
  ["form/email", "form", "email", "Email", "Message, recipients and attachments."],
  ["form/contact", "form", "contact", "Contact", "Identity, request and consent."],
  ["form/registration", "form", "registration", "Registration", "Account, password and terms."],
  ["form/survey", "form", "survey", "Survey", "Rating, multiple list and follow-up."],
  ["form/preferences", "form", "preferences", "Services", "Unlimited icons on the left or right."],
  ["form/behaviors", "form", "behaviors", "Behaviors", "Visibility, fill, copy, order, autocomplete and labels."],
  ["form/visibility", "form", "visibility", "Conditional display", "Show a field or block from another value."],
  ["form/fill", "form", "fill", "Fill", "Write values into an already rendered form."],
  ["form/same-as", "form", "same-as", "Confirmation", "Two fields must match."],
  ["form/copy", "form", "copy", "Copy", "A checkbox copies one field onto another."],
  ["form/reorder", "form", "reorder", "Reorder", "Move a repeated row up or down."],
  ["form/autocomplete", "form", "autocomplete", "Autocomplete", "Browser suggestions."],
  ["form/labels", "form", "labels", "Labels", "Replaceable search labels."],
  ["input/text", "input", "text", "Text", "Free text and autocomplete variants."],
  ["input/email", "input", "email", "Email", "Email address."],
  ["input/password", "input", "password", "Password", "Masked input with an optional reveal button."],
  ["input/search", "input", "search", "Search", "Filter as you type."],
  ["input/tel", "input", "tel", "Phone", "Phone number and international format."],
  ["input/url", "input", "url", "URL", "Address starting with https://."],
  ["input/textarea", "input", "textarea", "Textarea", "Multiline text."],
  ["input/trigger", "input", "trigger", "Trigger", "Truncated preview with an external editor."],
  ["input/number", "input", "number", "Number", "Numeric values and formatted amounts."],
  ["input/range", "input", "range", "Range", "Slider."],
  ["input/color", "input", "color", "Color", "Color picker."],
  ["input/date", "input", "date", "Date", "Day, month and year."],
  ["input/calendar", "input", "calendar", "Calendar", "Civil date chosen from a month grid."],
  ["input/timezone", "input", "timezone", "Time zone", "IANA geographic time zone."],
  ["input/language", "input", "language", "Language", "Language written in its own name, from all or a few."],
  ["input/date-range", "input", "date-range", "Date range", "Start and end dates."],
  ["input/time-range", "input", "time-range", "Time range", "Start and end times."],
  ["input/datetime-range", "input", "datetime-range", "Date-time range", "Start and end date-times."],
  ["input/time", "input", "time", "Time", "24-hour time."],
  ["input/datetime-local", "input", "datetime-local", "Date and time", "Local date and time."],
  ["input/month", "input", "month", "Month", "Month and year."],
  ["input/week", "input", "week", "Week", "Week number."],
  ["input/select", "input", "select", "Select", "Native list."],
  ["input/selectapi", "input", "selectapi", "Select API", "Searchable remote or local list."],
  ["input/address", "input", "address", "Address", "Address search."],
  ["input/file", "input", "file", "File", "File input."],
  ["input/radio", "input", "radio", "Radio", "Exclusive choices."],
  ["input/checkbox", "input", "checkbox", "Checkbox", "Switches, buttons and icons."],
  ["input/button", "input", "button", "Button", "Action without submit."],
  ["input/submit", "input", "submit", "Submit", "Submit the form."],
  ["input/reset", "input", "reset", "Reset", "Clear values."],
  ["input/image", "input", "image", "Image button", "Submit with an image."],
  ["input/hidden", "input", "hidden", "Hidden", "Value sent without display."]
].map(([id, kind, key, title, description]) => ({
  id, kind, key, title, description, category: kind === "form" ? "Form" : "Input"
}));

const formPresets = globalThis.JSDynamicFormFormPresets;
const inputPresets = globalThis.JSDynamicFormInputPresets;
if (!formPresets || !inputPresets) {
  throw new TypeError("Missing preset configuration data");
}

globalThis.JSDynamicFormPresetCatalog = globalThis.JSDynamicFormPresetIndex.map((preset) => {
  const source = preset.kind === "form" ? formPresets : inputPresets;
  const config = source[preset.key];
  if (!config) throw new TypeError(`Missing preset config: ${preset.id}`);
  return { ...preset, config };
});
