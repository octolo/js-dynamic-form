const presetName = document.body.dataset.preset;
const presets = globalThis.JSDynamicFormPresets;
const preset = presets ? Object.getOwnPropertyDescriptor(presets, presetName)?.value : undefined;
const themes = [
  { value: "default", label: "Défaut" },
  { value: "underline", label: "Ligne" }
];
const selectedTheme = new URLSearchParams(location.search).get("theme")
  || (presetName === "email" ? "underline" : "default");
const themeLink = document.querySelector("#form-theme");

if (!preset) {
  throw new Error(`Unknown form preset: ${presetName}`);
}

function applyTheme(theme) {
  const selected = themes.some(candidate => candidate.value === theme) ? theme : "default";
  themeLink.href = `../../../core/src/themes/${selected}.css`;
}

applyTheme(selectedTheme);
document.title = `${preset.name} — js-dynamic-form`;
const builderRoot = document.querySelector("#builder");
builderRoot.addEventListener("formbuilder:colorschemechange", (event) => {
  document.documentElement.dataset.jdfColorScheme = event.detail;
});
builderRoot.addEventListener("jdf-trigger", (event) => {
  const target = event.target;
  const field = target instanceof Element ? target.closest("[data-trigger-field]") : null;
  const input = field?.querySelector("[data-trigger-value]");
  if (!(input instanceof HTMLInputElement)) return;
  const next = window.prompt("Contenu", input.value);
  if (next == null) return;
  input.value = next;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
});
globalThis.JSDynamicFormBuilder.createFormBuilder(
  document.querySelector("#builder"),
  preset,
  {
    structureTitle: preset.name,
    structureTitleHref: "../index.html",
    themes,
    theme: selectedTheme,
    onThemeChange: applyTheme
  }
);
