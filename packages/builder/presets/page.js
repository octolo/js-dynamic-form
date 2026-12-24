import {
  createClassicDocument,
  ensureFrameworkPreview,
  initializePresetPage as mountPresetPage,
  initializeSourceSwitch as bindSourceSwitch,
  isRecord,
  validatePresetRecords
} from "@octolo/js-builder";
import { applyPlaygroundOptions } from "../src/builder-controls.ts";

export const formDemoCodeSources = [
  { id: "js", label: "JavaScript", panelId: "demo-js-panel", codeId: "demo-code" },
  { id: "html", label: "HTML", panelId: "demo-html-panel", codeId: "demo-html" },
  { id: "formdata", label: "FormData", panelId: "demo-formdata-panel", codeId: "demo-formdata" }
];

function frameworkPreviewApi(framework) {
  return framework === "react"
    ? globalThis.JSDynamicFormReactPreview
    : globalThis.JSDynamicFormVuePreview;
}

async function ensureFormPreview(framework) {
  await ensureFrameworkPreview({
    framework,
    previewApi: frameworkPreviewApi,
    bundleUrl: (name) => new URL(
      `../browser/js-dynamic-form-${name}-preview.js`,
      document.baseURI
    ).href
  });
}

export function validatePresets(value) {
  return validatePresetRecords(value, (preset) =>
    typeof preset.kind === "string" && isRecord(preset.config)
  );
}

const fillSamples = {
  "form/fill": {
    givenName: "Camille",
    familyName: "Martin",
    email: "camille@exemple.fr",
    newsletter: true,
    lines: [{ label: "Première ligne" }, { label: "Deuxième ligne" }]
  },
  "form/behaviors": {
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

function formOptionsFrom(appearance) {
  return {
    theme: appearance.theme,
    colorScheme: appearance.colorScheme,
    ...(appearance.size && appearance.size !== "normal" ? { size: appearance.size } : {}),
    ...(appearance.radius ? { radius: appearance.radius } : {}),
    ...(appearance.borderWidth ? { borderWidth: appearance.borderWidth } : {}),
    ...(appearance.primaryColor ? { themeColor: appearance.primaryColor } : {}),
    ...(appearance.secondaryColor ? { themeTextColor: appearance.secondaryColor } : {})
  };
}

function classicDocument(script, title) {
  return createClassicDocument({
    title,
    stylesheets: [
      "./node_modules/@octolo/js-overlay/src/style.css",
      "./node_modules/@octolo/js-dynamic-form/src/style.css"
    ],
    scripts: [
      "./node_modules/@octolo/js-overlay/browser/js-overlay.js",
      "./node_modules/@octolo/js-dynamic-form/browser/js-dynamic-form.js"
    ],
    inlineScript: script
  });
}

function createFrameworkCode(framework, title, config, options) {
  const configJson = JSON.stringify(config, null, 2);
  const optionsJson = JSON.stringify(options, null, 2);
  if (framework === "vanilla-classic") {
    return classicDocument([
      `const config = ${configJson};`,
      `const options = ${optionsJson};`,
      'JSDynamicForm.renderForm(document.querySelector("#app"), config, options);'
    ].join("\n"), title);
  }
  if (framework === "react") {
    return [
      'import { DynamicForm } from "@octolo/js-dynamic-form-react";',
      'import "@octolo/js-dynamic-form/style.css";',
      'import "@octolo/js-overlay/style.css";',
      'import { createRoot } from "react-dom/client";',
      "",
      `const config = ${configJson};`,
      `const options = ${optionsJson};`,
      "",
      'createRoot(document.querySelector("#app")).render(',
      "  <DynamicForm config={config} options={options} />",
      ");"
    ].join("\n");
  }
  if (framework === "vue") {
    return [
      'import { createApp } from "vue";',
      'import { DynamicForm } from "@octolo/js-dynamic-form-vue";',
      'import { createTooltipPlugin } from "@octolo/js-overlay-vue";',
      'import "@octolo/js-dynamic-form/style.css";',
      'import "@octolo/js-overlay/style.css";',
      "",
      `const config = ${configJson};`,
      `const options = ${optionsJson};`,
      "",
      "createApp({",
      "  components: { DynamicForm },",
      '  template: `<DynamicForm :config="config" :options="options" />`,',
      "  data: () => ({ config, options })",
      "}).use(createTooltipPlugin()).mount(\"#app\");"
    ].join("\n");
  }
  return [
    'import { renderForm } from "@octolo/js-dynamic-form";',
    'import "@octolo/js-dynamic-form/style.css";',
    'import "@octolo/js-overlay/style.css";',
    "",
    `const config = ${configJson};`,
    `const options = ${optionsJson};`,
    "",
    'renderForm(document.querySelector("#app"), config, options);'
  ].join("\n");
}

function playgroundForm() {
  const form = document.querySelector("#preset-renderer form");
  return form instanceof HTMLFormElement ? form : null;
}

function renderedFormHTML() {
  const form = playgroundForm() ?? document.querySelector("#preset-renderer .jdf-form");
  return form ? form.outerHTML : "";
}

function formDataValue(_key, value) {
  if (typeof File !== "undefined" && value instanceof File) return value.name;
  return value;
}

function renderedFormData() {
  const form = playgroundForm();
  if (!form || typeof globalThis.JSDynamicForm?.readForm !== "function") return "";
  return JSON.stringify(globalThis.JSDynamicForm.readForm(form), formDataValue, 2);
}

function initializeSourceSwitch(panel) {
  const html = panel.querySelector("#demo-html");
  const formData = panel.querySelector("#demo-formdata");
  const htmlPanel = panel.querySelector("#demo-html-panel");
  const formDataPanel = panel.querySelector("#demo-formdata-panel");
  if (!(html instanceof HTMLElement) ||
    !(formData instanceof HTMLElement) ||
    !(htmlPanel instanceof HTMLElement) ||
    !(formDataPanel instanceof HTMLElement)) {
    throw new TypeError("Missing code source panels");
  }
  const updateSources = () => {
    if (!htmlPanel.hidden) {
      const source = [
        "<!-- Last rendered DOM: interact with the preview to update it. -->",
        renderedFormHTML()
      ].filter(Boolean).join("\n\n");
      if (html.textContent !== source) html.textContent = source;
    }
    if (!formDataPanel.hidden) {
      const source = renderedFormData();
      if (formData.textContent !== source) formData.textContent = source;
    }
  };
  bindSourceSwitch(panel, formDemoCodeSources, updateSources);
  document.addEventListener("input", updateSources);
  document.addEventListener("change", updateSources);
  document.addEventListener("click", updateSources);
}

function storageKey(id) {
  return `jdf-demo-preset:${id}`;
}

export function initializePresetPage(demoShell, presets) {
  const components = globalThis.JSDynamicFormComponentCatalog;
  const presetsByComponent = new Map(components.map((component) => [
    component.id,
    presets.filter((preset) => preset.kind === component.id)
  ]));
  let builder;
  let builderMount;
  let frameworkPreview;
  let currentPreset;
  let refreshPlayground = () => {};
  const onBuilderChange = () => {
    if (!builder || !currentPreset) return;
    localStorage.setItem(storageKey(currentPreset.id), JSON.stringify(builder.getConfig()));
    refreshPlayground();
  };

  function currentConfig() {
    return builder ? builder.getConfig() : currentPreset.config;
  }

  function playgroundConfig() {
    const config = structuredClone(currentConfig());
    applyPlaygroundOptions(config, demoShell.getBuilderOptions());
    return config;
  }

  function disposePlayground(rendererRoot) {
    frameworkPreview?.destroy();
    frameworkPreview = undefined;
    const form = rendererRoot.querySelector("form");
    if (form instanceof HTMLFormElement) globalThis.JSDynamicForm.destroyForm(form);
    rendererRoot.replaceChildren();
  }

  function bindPlaygroundBehaviors(rendererRoot, presetId) {
    rendererRoot.addEventListener("jdf-trigger", (event) => {
      const target = event.target;
      const field = target instanceof Element ? target.closest("[data-trigger-field]") : null;
      const input = field?.querySelector("[data-trigger-value]");
      if (!(input instanceof HTMLInputElement)) return;
      const next = window.prompt("Content", input.value);
      if (next == null) return;
      input.value = next;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
    rendererRoot.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement) || target.type !== "button" || target.name !== "fill") return;
      const sample = fillSamples[presetId];
      if (!sample || !target.form) return;
      event.preventDefault();
      globalThis.JSDynamicForm.writeForm(target.form, sample);
    });
  }

  function mountVanillaPlayground(rendererRoot, presetId) {
    const appearance = demoShell.getBuilderOptions();
    const host = document.createElement("div");
    host.dataset.preview = "";
    rendererRoot.append(host);
    globalThis.JSDynamicForm.renderForm(
      host,
      playgroundConfig(),
      formOptionsFrom(appearance)
    );
    bindPlaygroundBehaviors(rendererRoot, presetId);
  }

  function mountFrameworkPlayground(rendererRoot) {
    const previewApi = frameworkPreviewApi(currentFramework);
    if (!previewApi || typeof previewApi.mountPreview !== "function") {
      throw new TypeError(`${currentFramework} preview bundle is unavailable`);
    }
    const appearance = demoShell.getBuilderOptions();
    const host = document.createElement("div");
    host.className = "demo-framework-preview";
    host.dataset.preview = "";
    rendererRoot.append(host);
    frameworkPreview = previewApi.mountPreview(host, {
      config: playgroundConfig(),
      options: formOptionsFrom(appearance)
    });
  }

  function writeCode(code) {
    code.textContent = createFrameworkCode(
      currentFramework,
      currentPreset.title,
      playgroundConfig(),
      formOptionsFrom(demoShell.getBuilderOptions())
    );
  }

  mountPresetPage({
    demoShell,
    presets,
    productName: "js-dynamic-form",
    defaultPresetId: "form/contact",
    sources: formDemoCodeSources,
    kindOf: (preset) => preset.kind,
    components,
    presetsFor: (kind) => presetsByComponent.get(kind),
    presetId: (preset) => preset.id,
    presetTitle: (preset) => preset.title,
    findPreset: (id) => presets.find((preset) => preset.id === id),
    bindSourceSwitch: initializeSourceSwitch,
    clearWorkspace() {
      builderMount?.removeEventListener("formbuilder:change", onBuilderChange);
      builder?.destroy();
      builder = undefined;
      builderMount = undefined;
      const rendererRoot = document.querySelector("#preset-renderer");
      if (rendererRoot instanceof HTMLElement) disposePlayground(rendererRoot);
    },
    renderPreset(preset, reset, hosts, refreshFramework) {
      currentPreset = preset;
      const editor = hosts.builderRoot.querySelector(".demo-mixed-editor");
      const saved = reset ? null : localStorage.getItem(storageKey(preset.id));
      const initial = saved ? JSON.parse(saved) : preset.config;
      if (reset) localStorage.removeItem(storageKey(preset.id));
      const mount = document.createElement("div");
      editor.append(demoShell.settingsButton, mount);
      builderMount = mount;
      builder = globalThis.JSDynamicFormBuilder.createFormBuilder(mount, initial, {
        preview: false,
        structureTitle: preset.title,
        colorScheme: document.documentElement.dataset.demoScheme ?? "auto"
      });
      builderMount.addEventListener("formbuilder:change", onBuilderChange);
      refreshPlayground = () => {
        disposePlayground(hosts.rendererRoot);
        if (currentFramework === "react" || currentFramework === "vue") {
          mountFrameworkPlayground(hosts.rendererRoot);
        } else {
          mountVanillaPlayground(hosts.rendererRoot, preset.id);
        }
        writeCode(hosts.code);
      };
      refreshFramework(() => refreshPlayground());
      refreshPlayground();
    },
    onFrameworkChange(framework, refresh) {
      currentFramework = framework;
      return ensureFormPreview(framework).then(refresh);
    },
    extraInit() {
      document.addEventListener("jdf-demo:defaultschange", () => {
        if (!currentPreset) return;
        refreshPlayground();
      });
      document.addEventListener("jdf-demo:schemechange", () => {
        if (currentPreset) refreshPlayground();
        if (!builder) return;
        builder.setAppearance({
          colorScheme: document.documentElement.dataset.demoScheme ?? "auto"
        });
      });
    }
  });
}

let currentFramework = "vanilla";
