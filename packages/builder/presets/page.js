const presetName = document.body.dataset.preset;
const presets = globalThis.JSDynamicFormPresets;
const preset = presets ? Object.getOwnPropertyDescriptor(presets, presetName)?.value : undefined;
if (!preset) {
  throw new Error(`Unknown form preset: ${presetName}`);
}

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
const samples = {
  fill: {
    givenName: "Camille",
    familyName: "Martin",
    email: "camille@exemple.fr",
    newsletter: true,
    lines: [{ label: "Première ligne" }, { label: "Deuxième ligne" }]
  },
  behaviors: {
    other: true,
    detail: "Livraison en point relais",
    delivery: "other",
    deliveryStreet: "12 rue des Lilas",
    password: "secret12",
    confirm: "secret12",
    billing: "1 place Bellecour",
    sameAddress: true,
    shipping: "1 place Bellecour",
    lines: [{ label: "Première" }, { label: "Deuxième" }],
    givenName: "Camille",
    email: "camille@exemple.fr",
    phone: "+33612345678"
  }
};

builderRoot.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || target.type !== "button" || target.name !== "fill") return;
  const sample = Object.getOwnPropertyDescriptor(samples, presetName)?.value;
  if (!sample || !target.form) return;
  event.preventDefault();
  globalThis.JSDynamicForm.writeForm(target.form, sample);
});

globalThis.JSDynamicFormBuilder.createFormBuilder(
  document.querySelector("#builder"),
  preset,
  {
    structureTitle: preset.name,
    structureTitleHref: "../index.html"
  }
);
