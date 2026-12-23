export function showInitializationError(error) {
  const message = document.createElement("pre");
  message.className = "demo-error";
  message.textContent =
    `Demo initialization failed: ${error instanceof Error ? error.message : String(error)}`;
  document.body.prepend(message);
  document.documentElement.dataset.demoError = "true";
  console.error(error);
}

const demoScriptLoads = new Map();

function loadDemoScript(url) {
  const existing = demoScriptLoads.get(url);
  if (existing) return existing;
  const pending = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = url;
    script.addEventListener("load", resolve, { once: true });
    script.addEventListener(
      "error",
      () => reject(new Error(`Unable to load ${url}`)),
      { once: true }
    );
    document.head.append(script);
  });
  demoScriptLoads.set(url, pending);
  pending.catch(() => demoScriptLoads.delete(url));
  return pending;
}

function frameworkPreviewApi(framework) {
  return framework === "react"
    ? globalThis.JSDynamicFormReactPreview
    : globalThis.JSDynamicFormVuePreview;
}

async function ensureFrameworkPreview(framework) {
  if (framework !== "react" && framework !== "vue") return;
  const existing = frameworkPreviewApi(framework);
  if (existing && typeof existing.mountPreview === "function") return;
  const bundleUrl = new URL(
    `../browser/js-dynamic-form-${framework}-preview.js`,
    document.baseURI
  ).href;
  await loadDemoScript(bundleUrl);
  const loaded = frameworkPreviewApi(framework);
  if (!loaded || typeof loaded.mountPreview !== "function") {
    throw new TypeError(`${framework} preview bundle did not expose mountPreview`);
  }
}

function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function validatePresets(value) {
  if (!Array.isArray(value)) throw new TypeError("Invalid preset catalog");
  const ids = new Set();
  for (const preset of value) {
    if (
      !isRecord(preset) ||
      typeof preset.id !== "string" ||
      !preset.id ||
      typeof preset.title !== "string" ||
      typeof preset.description !== "string" ||
      typeof preset.category !== "string" ||
      typeof preset.kind !== "string" ||
      !isRecord(preset.config)
    ) {
      throw new TypeError("Invalid preset record");
    }
    if (ids.has(preset.id)) throw new TypeError(`Duplicate preset id: ${preset.id}`);
    ids.add(preset.id);
  }
  return value;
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

function createClassicDocument(script, title) {
  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    `  <title>${title.replaceAll("<", "&lt;")}</title>`,
    '  <link rel="stylesheet"',
    '    href="./node_modules/@octolo/js-overlay/src/style.css">',
    '  <link rel="stylesheet"',
    '    href="./node_modules/@octolo/js-dynamic-form/src/style.css">',
    "</head>",
    "<body>",
    '  <div id="app"></div>',
    "  <script",
    '    src="./node_modules/@octolo/js-overlay/browser/js-overlay.js">',
    "  </script>",
    "  <script",
    '    src="./node_modules/@octolo/js-dynamic-form/browser/js-dynamic-form.js">',
    "  </script>",
    "  <script>",
    ...script.replaceAll("<", "\\u003c").split("\n")
      .map((line) => line ? `    ${line}` : ""),
    "  </script>",
    "</body>",
    "</html>"
  ].join("\n");
}

function createFrameworkCode(framework, title, config, options) {
  const configJson = JSON.stringify(config, null, 2);
  const optionsJson = JSON.stringify(options, null, 2);
  if (framework === "vanilla-classic") {
    return createClassicDocument([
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

function createWorkspaceTitle(text) {
  const heading = document.createElement("h2");
  heading.className = "demo-workspace-panel-title";
  heading.textContent = text;
  return heading;
}

function wrapWorkspacePanel(panel, className, title) {
  const wrapper = document.createElement("section");
  wrapper.className = `demo-workspace-panel ${className}`;
  panel.replaceWith(wrapper);
  wrapper.append(
    typeof title === "string" ? createWorkspaceTitle(title) : title,
    panel
  );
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
  const jsPanel = panel.querySelector("#demo-js-panel");
  const htmlPanel = panel.querySelector("#demo-html-panel");
  const formDataPanel = panel.querySelector("#demo-formdata-panel");
  if (!(html instanceof HTMLElement) ||
    !(formData instanceof HTMLElement) ||
    !(jsPanel instanceof HTMLElement) ||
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
  const observer = new MutationObserver(updateSources);
  const buttons = panel.querySelectorAll("[data-demo-source]");
  for (const button of buttons) {
    button.addEventListener("click", () => {
      const source = button.getAttribute("data-demo-source");
      for (const candidate of buttons) {
        candidate.setAttribute("aria-pressed", String(candidate === button));
      }
      jsPanel.hidden = source !== "js";
      htmlPanel.hidden = source !== "html";
      formDataPanel.hidden = source !== "formdata";
      updateSources();
    });
  }
  document.addEventListener("input", updateSources);
  document.addEventListener("change", updateSources);
  document.addEventListener("click", updateSources);
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true
  });
}

function storageKey(id) {
  return `jdf-demo-preset:${id}`;
}

export function initializePresetPage(demoShell, presets) {
  const componentSelectHost = document.querySelector(".demo-component-select-host");
  const presetSelectHost = document.createElement("div");
  presetSelectHost.className = "demo-preset-select-host demo-workspace-panel-title";
  const frameworkSelectHost = document.querySelector(".demo-framework-select-host");
  const builderRoot = document.querySelector("#builder");
  const rendererRoot = document.querySelector("#preset-renderer");
  const codePanel = document.querySelector("#demo-code-panel");
  const code = document.querySelector("#demo-code");
  if (
    !(componentSelectHost instanceof HTMLElement) ||
    !(frameworkSelectHost instanceof HTMLElement) ||
    !(builderRoot instanceof HTMLElement) ||
    !(rendererRoot instanceof HTMLElement) ||
    !(codePanel instanceof HTMLElement) ||
    !(code instanceof HTMLElement)
  ) {
    throw new TypeError("Missing preset browser elements");
  }
  initializeSourceSwitch(codePanel);

  const components = globalThis.JSDynamicFormComponentCatalog;
  const presetsByComponent = new Map(components.map((component) => [
    component.id,
    presets.filter((preset) => preset.kind === component.id)
  ]));
  const selectedPresets = new Map();
  let presetSelector;
  let presetComponent;
  let selectedId = "";
  let selectedFramework = "vanilla";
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

  const DISPLAY_SKIPPED_INPUTS = new Set(["button", "submit", "reset", "image", "hidden"]);
  const PERIOD_SKIPPED_INPUTS = new Set([
    ...DISPLAY_SKIPPED_INPUTS,
    "date-range",
    "time-range",
    "datetime-range"
  ]);

  function visitConfigNodes(fields, visit) {
    for (const node of fields ?? []) {
      visit(node);
      visitConfigNodes(node.fields, visit);
      visitConfigNodes(node.form?.fields, visit);
    }
  }

  function unicodeServices() {
    return [
      {
        type: "checkbox",
        name: "preferred",
        title: "Préféré",
        help: "Marque cette valeur comme préférée.",
        position: "left",
        stateIcons: { true: { text: "★" }, false: { text: "☆" } }
      },
      {
        type: "checkbox",
        name: "marketing",
        title: "Démarchage marketing autorisé",
        help: "Autorise l’envoi de messages commerciaux.",
        stateIcons: { true: { text: "📣" }, false: { text: "🚫" } }
      },
      {
        type: "checkbox",
        name: "verified",
        title: "Vérifié",
        help: "Indique que cette valeur a été confirmée.",
        stateIcons: { true: { text: "✓" }, false: { text: "○" } }
      }
    ];
  }

  function setHiddenFlag(node, key, hidden) {
    if (hidden) node[key] = true;
    else delete node[key];
  }

  function applyDisplayOptions(node, options) {
    if (typeof options.labels === "boolean" && (node.type === "field" || node.type === "repeater") && node.inputType !== "hidden") {
      setHiddenFlag(node, "hideLabel", !options.labels);
    }
    if (typeof options.help === "boolean" && node.type === "field") {
      setHiddenFlag(node, "hideHelp", !options.help);
    }
    if (typeof options.tooltips === "boolean" && node.inputType !== "hidden") {
      setHiddenFlag(node, "hideTooltip", !options.tooltips);
    }
  }

  function applyInputFlag(node, key, enabled) {
    if (enabled) node[key] = true;
    else delete node[key];
  }

  function applyRepeatableOption(node, enabled) {
    if (!enabled) {
      delete node.repeatable;
      return;
    }
    node.repeatable = true;
    if (node.minItems == null) node.minItems = 1;
    if (!node.addLabel) node.addLabel = "Ajouter";
    if (!node.removeLabel) node.removeLabel = "Supprimer";
  }

  function applyPeriodOption(node, enabled) {
    if (node.inputType && PERIOD_SKIPPED_INPUTS.has(node.inputType)) return;
    if (enabled) {
      if (node.period == null || node.period === false) node.period = true;
    } else if (node.period != null && node.period !== false) {
      delete node.period;
    }
  }

  function applyUnicodeOption(node, options) {
    if (options.unicode !== true) return;
    node.services = unicodeServices();
    if (!node.valueKey) node.valueKey = "value";
  }

  function applyClearableOption(node, options) {
    if (typeof options.clearable !== "boolean" || (node.widget && node.widget !== "address")) return;
    applyInputFlag(node, "clearable", options.clearable);
  }

  function applyFieldOptions(node, options) {
    if (node.type !== "field" || (node.inputType && DISPLAY_SKIPPED_INPUTS.has(node.inputType))) return;
    applyClearableOption(node, options);
    if (typeof options.inputsDisabled === "boolean") applyInputFlag(node, "disabled", options.inputsDisabled);
    if (typeof options.inputsRequired === "boolean") applyInputFlag(node, "required", options.inputsRequired);
    if (typeof options.repeatable === "boolean") applyRepeatableOption(node, options.repeatable);
    if (typeof options.period === "boolean") applyPeriodOption(node, options.period);
    applyUnicodeOption(node, options);
  }

  function revealTooltip(node) {
    if (node.hideTooltip === true || node.hideLabel === true || node.tooltip) return;
    const help = typeof node.help === "string" ? node.help.trim() : "";
    if (help) node.tooltip = help;
  }

  function playgroundConfig() {
    const config = structuredClone(currentConfig());
    const options = demoShell.getBuilderOptions();
    visitConfigNodes(config.fields, (node) => {
      applyDisplayOptions(node, options);
      applyFieldOptions(node, options);
      revealTooltip(node);
    });
    return config;
  }

  function disposePlayground() {
    frameworkPreview?.destroy();
    frameworkPreview = undefined;
    const form = rendererRoot.querySelector("form");
    if (form instanceof HTMLFormElement) globalThis.JSDynamicForm.destroyForm(form);
    rendererRoot.replaceChildren();
  }

  function bindPlaygroundBehaviors(presetId) {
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

  function mountVanillaPlayground(presetId) {
    const appearance = demoShell.getBuilderOptions();
    const host = document.createElement("div");
    host.dataset.preview = "";
    rendererRoot.append(host);
    globalThis.JSDynamicForm.renderForm(
      host,
      playgroundConfig(),
      formOptionsFrom(appearance)
    );
    bindPlaygroundBehaviors(presetId);
  }

  function mountFrameworkPlayground() {
    const previewApi = frameworkPreviewApi(selectedFramework);
    if (!previewApi || typeof previewApi.mountPreview !== "function") {
      throw new TypeError(`${selectedFramework} preview bundle is unavailable`);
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

  function writeCode() {
    code.textContent = createFrameworkCode(
      selectedFramework,
      currentPreset.title,
      playgroundConfig(),
      formOptionsFrom(demoShell.getBuilderOptions())
    );
  }

  function clearPreset() {
    builderMount?.removeEventListener("formbuilder:change", onBuilderChange);
    builder?.destroy();
    builder = undefined;
    builderMount = undefined;
    disposePlayground();
    presetSelectHost.remove();
    const previewWrapper = rendererRoot.closest(".demo-playground-panel");
    if (previewWrapper) previewWrapper.replaceWith(rendererRoot);
    const builderWrapper = builderRoot.closest(".demo-builder-panel");
    if (builderWrapper) builderWrapper.replaceWith(builderRoot);
    builderRoot.replaceChildren();
    rendererRoot.replaceChildren();
    codePanel.hidden = true;
    code.textContent = "";
    document.body.removeAttribute("data-demo-preset-kind");
    demoShell.setWorkspaceEnabled(false);
  }

  function syncSelection(preset) {
    componentSelector.setValue(preset.kind);
    selectedPresets.set(preset.kind, preset.id);
    if (!presetSelector || presetComponent !== preset.kind) {
      presetSelector?.destroy();
      presetSelector = demoShell.createSelector(
        presetSelectHost,
        "Preset",
        presetsByComponent.get(preset.kind),
        preset.id,
        selectPreset,
        () => selectPreset(selectedId, true)
      );
      presetComponent = preset.kind;
    } else {
      presetSelector.setValue(preset.id);
    }
    selectedId = preset.id;
    document.title = `${preset.title} — js-dynamic-form`;
    document.body.dataset.demoPreset = preset.id;
    history.replaceState(null, "", `#${preset.id}`);
  }

  function renderPreset(preset, reset = false) {
    clearPreset();
    currentPreset = preset;
    syncSelection(preset);
    document.body.dataset.demoPresetKind = preset.kind;
    demoShell.setWorkspaceEnabled(true);
    builderRoot.hidden = false;
    rendererRoot.hidden = false;
    codePanel.hidden = false;
    const editor = document.createElement("div");
    editor.className = "demo-mixed-editor";
    builderRoot.append(editor);
    wrapWorkspacePanel(editor, "demo-builder-panel", presetSelectHost);
    wrapWorkspacePanel(rendererRoot, "demo-playground-panel", "Playground");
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
      disposePlayground();
      if (selectedFramework === "react" || selectedFramework === "vue") {
        mountFrameworkPlayground();
      } else {
        mountVanillaPlayground(preset.id);
      }
      writeCode();
    };
    refreshPlayground();
  }

  function selectPreset(id, reset = false) {
    const preset = presets.find((entry) => entry.id === id);
    if (!preset) throw new TypeError(`Unknown preset: ${id}`);
    try {
      renderPreset(preset, reset);
    } catch (error) {
      showInitializationError(error);
    }
  }

  function selectComponent(id) {
    const options = presetsByComponent.get(id);
    if (!options?.length) throw new TypeError(`Unknown component: ${id}`);
    const previousId = selectedPresets.get(id);
    const preset = options.find((entry) => entry.id === previousId) ?? options[0];
    selectPreset(preset.id);
  }

  const requestedId = decodeURIComponent(location.hash.slice(1));
  const initialPreset = presets.find((preset) => preset.id === requestedId)
    ?? presets.find((preset) => preset.id === "form/contact")
    ?? presets[0];
  if (!initialPreset) throw new TypeError("Preset catalog is empty");
  selectedId = initialPreset.id;
  const componentSelector = demoShell.createSelector(
    componentSelectHost,
    "Component",
    components,
    initialPreset.kind,
    selectComponent
  );
  demoShell.createFrameworkSelector(
    frameworkSelectHost,
    selectedFramework,
    (framework) => {
      selectedFramework = framework;
      void ensureFrameworkPreview(framework)
        .then(() => {
          if (selectedFramework === framework) refreshPlayground();
        })
        .catch((error) => {
          if (selectedFramework === framework) showInitializationError(error);
        });
    }
  );
  window.addEventListener("hashchange", () => {
    const hashId = decodeURIComponent(location.hash.slice(1));
    if (hashId && hashId !== selectedId) selectPreset(hashId);
  });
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
  try {
    renderPreset(initialPreset);
    document.documentElement.dataset.demoReady = "true";
  } catch (error) {
    showInitializationError(error);
  }
}
