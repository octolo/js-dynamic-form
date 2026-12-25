import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";
import { browserPath, runBrowser } from "./chrome.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function page(sourceUrl) {
  return `<!doctype html>
<meta charset="utf-8">
<div id="app"></div>
<pre id="out"></pre>
<script type="module">
import { readForm, renderForm, validateForm } from "${sourceUrl}";

const requests = [];
window.fetch = async (url) => {
  requests.push(url);
  const photon = url.includes("photon");
  const body = photon ? {
    features: [{
      properties: {
        name: "Tour Eiffel",
        housenumber: "5",
        street: "Avenue Anatole France",
        postcode: "75007",
        city: "Paris",
        country: "France"
      },
      geometry: { coordinates: [2.2945, 48.8584] }
    }]
  } : [{
    display_name: "10 rue de Rivoli, 75001 Paris, France",
    address: {
      house_number: "10",
      road: "Rue de Rivoli",
      town: "Paris",
      postcode: "75001",
      country: "France"
    },
    lat: "48.855",
    lon: "2.36"
  }];
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" }
  });
};

try {
  const form = renderForm(document.querySelector("#app"), {
    fields: [
      {
        type: "field",
        inputType: "address",
        name: "shipping",
        label: "Livraison",
        url: "https://nominatim.openstreetmap.org/search",
        displayPaths: ["display_name"],
        params: { format: "json", addressdetails: 1, limit: 5 },
        mappings: {
          addressLine1: { paths: ["address.house_number", "address.road"], strategy: "join" },
          city: ["address.city", "address.town", "address.village"],
          postalCode: "address.postcode",
          country: "address.country",
          latitude: "lat",
          longitude: "lon"
        },
        debounce: 0,
        required: true,
        details: "after-select",
        value: { city: "Lyon", country: "France", text: "Lyon, France" }
      },
      {
        type: "field",
        inputType: "address",
        name: "pickup",
        label: "Retrait",
        url: "https://photon.komoot.io/api",
        resultsPath: "features",
        displayPaths: ["properties.name", "properties.city"],
        params: { limit: 5 },
        mappings: {
          addressLine1: { paths: ["properties.housenumber", "properties.street"], strategy: "join" },
          city: ["properties.city", "properties.town"],
          postalCode: "properties.postcode",
          country: "properties.country",
          latitude: "geometry.coordinates.1",
          longitude: "geometry.coordinates.0"
        },
        debounce: 0,
        details: "after-select"
      },
      {
        type: "field",
        inputType: "address",
        name: "previous",
        label: "Ancienne adresse",
        url: "https://photon.komoot.io/api",
        repeatable: true,
        minItems: 1,
        value: { city: "Nice", country: "France", text: "Nice, France" }
      }
    ]
  });
  const searches = [...form.querySelectorAll("[data-address-search]")];
  const addressOption = (search) => {
    const local = search.closest("[data-address]")?.querySelector("[data-address-option]");
    if (local) return local;
    const ids = (search.getAttribute("aria-controls") || "").split(/\\s+/).filter(Boolean);
    for (const id of ids) {
      const option = document.getElementById(id)?.querySelector("[data-address-option]");
      if (option) return option;
    }
    return null;
  };
  const waitForResult = async (search) => {
    for (let attempt = 0; attempt < 80; attempt += 1) {
      if (addressOption(search)) return;
      await new Promise(resolve => setTimeout(resolve, 25));
    }
    throw new Error("Address result timeout");
  };
  searches[0].value = "rue de rivoli";
  searches[0].dispatchEvent(new Event("input", { bubbles: true }));
  await waitForResult(searches[0]);
  searches[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
  searches[0].dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));

  searches[1].value = "tour eiffel";
  searches[1].dispatchEvent(new Event("input", { bubbles: true }));
  await waitForResult(searches[1]);
  searches[1].dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));

  const selected = readForm(form);
  const detailsExpanded = [...form.querySelectorAll("[data-address-details]")].slice(0, 2).every(element => !element.hidden);
  const shippingSections = [...form.querySelectorAll('[data-field="shipping"] [data-address-section]')];
  const sectionsCollapsed = shippingSections.length === 2 && shippingSections.every(section => !section.open);
  shippingSections[0].open = true;
  const sectionExpanded = shippingSections[0].open;
  const city = form.querySelector('[data-field="shipping"] [data-address-part="city"]');
  city.value = "Paris Centre";
  city.dispatchEvent(new Event("change", { bubbles: true }));
  const edited = readForm(form);
  form.reset();
  await new Promise(resolve => setTimeout(resolve, 10));
  const reset = readForm(form);
  const resetSectionsCollapsed = shippingSections.every(section => !section.open);

  document.querySelector("#out").textContent = JSON.stringify({
    requests,
    selected,
    edited,
    reset,
    detailsExpanded,
    sectionsCollapsed,
    sectionExpanded,
    resetSectionsCollapsed,
    valid: validateForm(form, { focus: false })
  });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`;
}

test("address providers normalize, edit and reset nested values", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-address-"));
  const file = resolve(directory, "address.html");
  try {
    await writeFile(file, page(pathToFileURL(resolve(root, "packages/core/dist/index.js")).href));
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.equal(result.requests.length, 2);
    assert.match(result.requests[0], /q=rue(?:\+|%20)de(?:\+|%20)rivoli/);
    assert.match(result.requests[0], /limit=5/);
    assert.equal(result.selected.shipping.addressLine1, "10 Rue de Rivoli");
    assert.equal(result.selected.shipping.city, "Paris");
    assert.equal(result.selected.pickup.addressLine1, "5 Avenue Anatole France");
    assert.equal(result.selected.pickup.latitude, "48.8584");
    assert.equal(result.selected.pickup.longitude, "2.2945");
    assert.equal(result.selected.previous[0].city, "Nice");
    assert.equal(result.edited.shipping.city, "Paris Centre");
    assert.equal(result.reset.shipping.city, "Lyon");
    assert.equal(result.reset.pickup, null);
    assert.equal(result.detailsExpanded, true);
    assert.equal(result.sectionsCollapsed, true);
    assert.equal(result.sectionExpanded, true);
    assert.equal(result.resetSectionsCollapsed, true);
    assert.equal(result.valid, true);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

function abortPage(sourceUrl) {
  return `<!doctype html>
<div id="app"></div>
<pre id="out"></pre>
<script type="module">
import { destroyForm, renderForm } from "${sourceUrl}";
let signal;
window.fetch = (_url, init) => {
  signal = init.signal;
  return new Promise(() => {});
};
const form = renderForm(document.querySelector("#app"), {
  fields: [{
    type: "field",
    inputType: "address",
    name: "address",
    label: "Adresse",
    url: "https://photon.komoot.io/api",
    debounce: 0
  }]
});
const search = form.querySelector("[data-address-search]");
search.value = "paris";
search.dispatchEvent(new Event("input", { bubbles: true }));
await new Promise(resolve => setTimeout(resolve, 10));
destroyForm(form);
document.querySelector("#out").textContent = JSON.stringify({
  hadSignal: signal instanceof AbortSignal,
  aborted: Boolean(signal?.aborted),
  connected: form.isConnected
});
</script>`;
}

test("destroyForm aborts an in-flight address request", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-address-abort-"));
  const file = resolve(directory, "abort.html");
  try {
    await writeFile(file, abortPage(pathToFileURL(resolve(root, "packages/core/dist/index.js")).href));
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.hadSignal, true);
    assert.equal(result.aborted, true);
    assert.equal(result.connected, false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

function builderPage(coreUrl, builderUrl) {
  return `<!doctype html>
<div id="builder"></div>
<pre id="out"></pre>
<script src="${coreUrl}"></script>
<script src="${builderUrl}"></script>
<script>
try {
  const api = JSDynamicFormBuilder.createFormBuilder(document.querySelector("#builder"), {
    name: "Adresses",
    fields: [{
      type: "field",
      inputType: "address",
      name: "shipping",
      label: "Adresse",
      url: "https://nominatim.openstreetmap.org/search"
    }]
  });
  document.querySelector("[data-builder] .jdfb-item [data-edit]").click();
  const dialog = document.querySelector("[data-dialog]");
  dialog.querySelector('[name="url"]').value = "https://photon.komoot.io/api";
  dialog.querySelector('[name="displayPaths"]').value = "properties.name, properties.city";
  dialog.querySelector('[name="mappings"]').value = '{"city":["properties.city","properties.town"]}';
  dialog.querySelector('[name="parts"]').value = '[{"key":"city","label":"Ville"}]';
  dialog.querySelector('[name="details"]').value = "expanded";
  dialog.querySelector('[value="save"]').click();
  document.querySelector("#out").textContent = JSON.stringify({
    field: api.getConfig().fields[0],
    preview: Boolean(document.querySelector("[data-preview] [data-address]"))
  });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`;
}

test("builder edits serializable address provider mappings", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-address-builder-"));
  const file = resolve(directory, "builder.html");
  try {
    await writeFile(file, builderPage(
      pathToFileURL(resolve(root, "packages/core/browser/js-dynamic-form.js")).href,
      pathToFileURL(resolve(root, "packages/builder/browser/js-dynamic-form-builder.js")).href
    ));
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.equal(result.field.url, "https://photon.komoot.io/api");
    assert.deepEqual(result.field.displayPaths, ["properties.name", "properties.city"]);
    assert.deepEqual(result.field.mappings.city, ["properties.city", "properties.town"]);
    assert.deepEqual(result.field.parts, [{ key: "city", label: "Ville" }]);
    assert.equal(result.field.details, "expanded");
    assert.equal(result.preview, true);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
