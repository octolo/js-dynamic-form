import { createServer } from "node:http";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto(pathToFileURL(resolve("test/browser/form.html")).href);
  await page.evaluate(() => {
    window.form = window.JSDynamicForm.renderForm(document.querySelector("#app"), {
      name: "Contact",
      fields: [
        { type: "field", inputType: "email", name: "email", label: "Email", required: true },
        { type: "field", inputType: "checkbox", name: "other", label: "Other" },
        { type: "field", inputType: "text", name: "detail", label: "Details", required: true, visibleWhen: { field: "other", equals: true } },
        { type: "field", inputType: "text", name: "contacts", label: "Contacts", repeatable: true, minItems: 1 },
        { type: "field", inputType: "submit", name: "send", value: "Send" }
      ]
    });
  });
});

test("native service actions use Select API slots without changing values", async ({ page }) => {
  await page.evaluate(() => {
    const app = document.querySelector("#app");
    const service = { type: "button", name: "refresh", title: "Refresh", position: "left", icon: { text: "↻" } };
    const url = URL.createObjectURL(new Blob([JSON.stringify({
      results: [{ id: "first", title: "First" }, { id: "second", title: "Second" }]
    })], { type: "application/json" }));
    window.form = window.JSDynamicForm.renderForm(app, {
      fields: [
        {
          type: "field", inputType: "selectapi", name: "preset", label: "Preset",
          value: "first", url, listPath: "results", valuePath: "id",
          displayPath: "title", services: [service]
        },
        {
          type: "field", inputType: "text", name: "locked", label: "Locked",
          disabled: true, services: [{ ...service, name: "lockedRefresh", title: "Locked refresh" }]
        }
      ]
    });
    window.serviceActions = [];
    window.submissions = 0;
    app.addEventListener("jdf-service-action", event => window.serviceActions.push(event.detail));
    window.form.addEventListener("submit", event => {
      event.preventDefault();
      window.submissions += 1;
    });
  });
  await expect(page.locator('[data-field="preset"] option[value="second"]')).toHaveCount(1);
  await page.evaluate(() => window.JSDynamicForm.writeForm(window.form, { preset: "second" }));
  const refresh = page.locator('[data-field="preset"] .jdf-combined-services-left').getByRole("button", { name: "Refresh" });
  await refresh.focus();
  await refresh.press("Enter");
  await refresh.press("Space");
  await expect(page.getByRole("button", { name: "Locked refresh" })).toBeDisabled();
  expect(await page.evaluate(() => window.serviceActions)).toEqual([
    { name: "preset", action: "refresh", value: "second" },
    { name: "preset", action: "refresh", value: "second" }
  ]);
  expect(await page.evaluate(() => window.JSDynamicForm.readForm(window.form).preset)).toBe("second");
  expect(await page.evaluate(() => window.submissions)).toBe(0);
  await page.evaluate(() => {
    document.querySelector('[data-field-service-action="lockedRefresh"]').click();
    window.JSDynamicForm.destroyForm(window.form);
    window.form.addEventListener("jdf-service-action", event => window.serviceActions.push(event.detail));
    window.form.querySelector('[data-field-service-action="refresh"]').click();
  });
  expect(await page.evaluate(() => window.serviceActions.length)).toBe(2);
});

test("native service actions work in newly added repeatable rows", async ({ page }) => {
  await page.evaluate(() => {
    const app = document.querySelector("#app");
    window.form = window.JSDynamicForm.renderForm(app, {
      fields: [{
        type: "field", inputType: "text", name: "items", label: "Items",
        repeatable: true, value: "first",
        services: [{ type: "button", name: "inspect", title: "Inspect" }]
      }]
    });
    window.serviceActions = [];
    app.addEventListener("jdf-service-action", event => window.serviceActions.push(event.detail));
  });
  await page.locator("[data-repeatable-field-add]").click();
  await page.locator('[name="items[1]"]').fill("second");
  await page.getByRole("button", { name: "Inspect", exact: true }).nth(1).click();
  expect(await page.evaluate(() => window.serviceActions)).toEqual([
    { name: "items", action: "inspect", value: "second" }
  ]);
  expect(await page.evaluate(() => window.JSDynamicForm.readForm(window.form))).toEqual({ items: ["first", "second"] });
});

test("columns layout collapses to one column at narrow viewport widths", async ({ page }) => {
  await page.evaluate(() => {
    window.form = window.JSDynamicForm.renderForm(document.querySelector("#app"), {
      fields: [{
        type: "columns",
        columns: 2,
        fields: [
          { type: "field", inputType: "text", name: "first", label: "First" },
          { type: "field", inputType: "text", name: "second", label: "Second" }
        ]
      }]
    });
  });
  const columns = page.locator("[data-columns]");
  await page.setViewportSize({ width: 1000, height: 800 });
  const wideTracks = await columns.evaluate((element) =>
    getComputedStyle(element).gridTemplateColumns.split(" ").filter(Boolean).length
  );
  await page.setViewportSize({ width: 600, height: 800 });
  const narrowTracks = await columns.evaluate((element) =>
    getComputedStyle(element).gridTemplateColumns.split(" ").filter(Boolean).length
  );

  expect(wideTracks).toBe(2);
  expect(narrowTracks).toBe(1);
});

test("validates conditional fields and reads repeatable values", async ({ page }) => {
  const detail = page.getByLabel("Details");
  await expect(detail).toBeHidden();
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");

  await page.getByLabel("Email").fill("user@example.com");
  await page.getByLabel("Other").check();
  await expect(detail).toBeVisible();
  await detail.fill("Additional details");
  await page.locator('[name="contacts[0]"]').fill("First");
  await page.locator("[data-repeatable-field-add]").click();
  await page.locator('[name="contacts[1]"]').fill("Second");

  const result = await page.evaluate(() => ({
    valid: window.JSDynamicForm.validateForm(window.form, { focus: false }),
    values: window.JSDynamicForm.readForm(window.form)
  }));
  expect(result.valid).toBe(true);
  expect(result.values).toMatchObject({
    email: "user@example.com",
    other: true,
    detail: "Additional details",
    contacts: ["First", "Second"]
  });
});

test("native submission omits hidden fields and restores their values", async ({ page }) => {
  const detail = page.getByLabel("Details");
  await page.getByLabel("Email").fill("user@example.com");
  await page.getByLabel("Other").check();
  await detail.fill("Saved value");
  await page.getByLabel("Other").uncheck();
  await expect(detail).toBeDisabled();
  expect(await page.evaluate(() => new FormData(window.form).has("detail"))).toBe(false);
  await page.getByLabel("Other").check();
  await expect(detail).toBeEnabled();
  await expect(detail).toHaveValue("Saved value");
  expect(await page.evaluate(() => new FormData(window.form).get("detail"))).toBe("Saved value");
  await page.getByLabel("Other").uncheck();

  let resolveBody;
  const bodyReceived = new Promise(resolve => { resolveBody = resolve; });
  const server = createServer((request, response) => {
    let body = "";
    request.setEncoding("utf8");
    request.on("data", chunk => { body += chunk; });
    request.on("end", () => {
      resolveBody(body);
      response.writeHead(200, { "content-type": "text/plain" }).end("ok");
    });
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  try {
    const url = `http://127.0.0.1:${server.address().port}/submit`;
    await page.evaluate(action => {
      window.form.action = action;
      window.form.method = "post";
    }, url);
    await Promise.all([page.waitForURL(url), page.getByRole("button", { name: "Send" }).click()]);
    const body = new URLSearchParams(await bodyReceived);
    expect(body.get("email")).toBe("user@example.com");
    expect(body.has("detail")).toBe(false);
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});

test("nested visibility and newly added rows preserve disabled states", async ({ page }) => {
  await page.evaluate(() => {
    window.form = window.JSDynamicForm.renderForm(document.querySelector("#app"), {
      fields: [
        { type: "field", inputType: "checkbox", name: "parent", label: "Parent" },
        { type: "field", inputType: "checkbox", name: "child", label: "Child" },
        {
          type: "fieldset", legend: "Group", visibleWhen: { field: "parent", equals: true }, fields: [
            { type: "field", inputType: "text", name: "locked", label: "Locked", disabled: true, value: "kept" },
            { type: "field", inputType: "text", name: "nested", label: "Nested", value: "remembered", visibleWhen: { field: "child", equals: true } }
          ]
        },
        {
          type: "repeater", name: "rows", label: "Rows", minItems: 0,
          form: { fields: [
            { type: "field", inputType: "text", name: "item", label: "Item", value: "row value", visibleWhen: { field: "child", equals: true } }
          ] }
        }
      ]
    });
  });
  await page.getByLabel("Parent").check();
  const nested = page.getByLabel("Nested");
  await expect(nested).toBeDisabled();
  await page.getByLabel("Parent").uncheck();
  await page.getByLabel("Parent").check();
  await expect(nested).toBeDisabled();
  await expect(page.getByLabel("Locked")).toBeDisabled();

  await page.locator("[data-repeater-add]").click();
  const item = page.locator('[name="rows[0].item"]');
  await expect(item).toBeDisabled();
  expect(await page.evaluate(() => new FormData(window.form).has("rows[0].item"))).toBe(false);
  await page.getByLabel("Child").check();
  await expect(nested).toBeEnabled();
  await expect(nested).toHaveValue("remembered");
  await expect(item).toBeEnabled();
  await expect(item).toHaveValue("row value");
  await expect(page.getByLabel("Locked")).toBeDisabled();
  await page.getByLabel("Child").uncheck();
  await page.evaluate(() => window.JSDynamicForm.writeForm(window.form, { rows: [{ item: "written while hidden" }] }));
  await expect(item).toBeDisabled();
  await page.getByLabel("Child").check();
  await expect(item).toBeEnabled();
  await expect(item).toHaveValue("written while hidden");
});

test("advanced widgets remain usable after writing values while hidden", async ({ page }) => {
  await page.evaluate(() => {
    window.form = window.JSDynamicForm.renderForm(document.querySelector("#app"), {
      fields: [
        { type: "field", inputType: "checkbox", name: "show", label: "Show" },
        { type: "field", inputType: "tel", name: "phone", label: "Phone", format: "phone", visibleWhen: { field: "show", equals: true } },
        { type: "field", inputType: "selectapi", name: "tags", label: "Tags", appearance: "tags", options: [{ value: "a", label: "A" }], visibleWhen: { field: "show", equals: true } },
        { type: "field", inputType: "select", name: "cities", label: "Cities", multiple: true, appearance: "dual-list", options: [{ value: "a", label: "A" }], visibleWhen: { field: "show", equals: true } }
      ]
    });
    window.JSDynamicForm.writeForm(window.form, { phone: "+33612345678", tags: ["a"], cities: ["a"] });
  });
  await page.getByLabel("Show").check();
  await expect(page.locator("[data-phone-toggle]")).toBeEnabled();
  await expect(page.locator("[data-select-api-search]")).toBeEnabled();
  await expect(page.locator("[data-dual-list] select").first()).toBeEnabled();
});

test("supports keyboard navigation and has no detectable form accessibility violations", async ({ page, browserName }) => {
  const nextControl = browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
  await page.keyboard.press(nextControl);
  await expect(page.getByLabel("Email")).toBeFocused();
  await page.keyboard.press(nextControl);
  await expect(page.getByLabel("Other")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(page.getByLabel("Details")).toBeVisible();

  const results = await new AxeBuilder({ page }).include("form").analyze();
  expect(results.violations).toEqual([]);
});

const renderFields = (page, fields) => page.evaluate((config) => {
  window.form = window.JSDynamicForm.renderForm(document.querySelector("#app"), { fields: config });
}, fields);
const readFields = page => page.evaluate(() => window.JSDynamicForm.readForm(window.form));

test("language field offers only the configured languages, without a search", async ({ page }) => {
  await renderFields(page, [
    { type: "field", inputType: "language", name: "language", label: "Language", value: "fr", languages: ["fr", "en", "fr-CA"], required: true }
  ]);
  const toggle = page.locator("[data-language-toggle]");
  await expect(toggle).toHaveAccessibleName("Language, Français");
  await toggle.click();
  await expect(page.getByRole("option")).toHaveText(["Français", "English", "Français (Canada)"]);
  await expect(page.locator("[data-language-search]")).toBeHidden();
  await expect(page.getByRole("option", { selected: true })).toHaveText("Français");

  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter(({ id }) => !["page-has-heading-one", "region"].includes(id))).toEqual([]);

  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAccessibleName("Language, English");
  await expect(toggle).toBeFocused();
  expect(await readFields(page)).toEqual({ language: "en" });

  await toggle.click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("option")).toHaveCount(0);
  await expect(toggle).toBeFocused();
});

test("language field follows written values and rejects the ones it does not offer", async ({ page }) => {
  await renderFields(page, [
    { type: "field", inputType: "language", name: "language", label: "Language", languages: ["fr-ca", "en"], required: true }
  ]);
  const label = page.locator("[data-language-label]");
  const state = () => page.evaluate(() => window.JSDynamicForm.validateForm(window.form));
  const write = language => page.evaluate(value => window.JSDynamicForm.writeForm(window.form, { language: value }), language);
  expect(await state()).toBe(false);
  await write("fr-CA");
  await expect(label).toHaveText("Français (Canada)");
  expect(await state()).toBe(true);
  await write("de");
  expect(await state()).toBe(false);
});

test("language field without a list searches own and translated names", async ({ page }) => {
  await renderFields(page, [
    { type: "field", inputType: "language", name: "language", label: "Language", locale: "en", flags: { en: "GB" }, value: "en" }
  ]);
  await expect(page.locator("[data-language-label]")).toHaveText("🇬🇧English");
  await page.locator("[data-language-toggle]").click();
  const search = page.locator("[data-language-search]");
  await expect(search).toBeFocused();
  // Browsers do not all name the same languages: this word must match a single one.
  await search.fill("japanese");
  await expect(page.getByRole("option")).toHaveText(["🇯🇵日本語"]);
  await search.fill("francais");
  await page.getByRole("option").first().click();
  expect(await readFields(page)).toEqual({ language: "fr" });
});

test("language flags ignore the case of the tags", async ({ page }) => {
  await renderFields(page, [
    { type: "field", inputType: "language", name: "language", label: "Language", languages: ["fr-ca"], flags: { "fr-CA": "BE" }, value: "fr-ca" }
  ]);
  await expect(page.locator("[data-language-label]")).toHaveText("🇧🇪Français (Canada)");
});

test("phone field can be limited to some countries", async ({ page }) => {
  await renderFields(page, [
    { type: "field", inputType: "tel", name: "phone", label: "Phone", format: "phone", countries: ["BE", "FR"], value: "+33612345678" }
  ]);
  const number = page.locator('[name="phone"]');
  await page.locator("[data-phone-toggle]").click();
  await expect(page.locator("[data-phone-search]")).toBeHidden();
  await expect(page.locator(".jdf-phone-name")).toHaveText(["Belgique", "France"]);
  await expect(page.locator(".jdf-phone-option .jdf-phone-flag")).toHaveCount(2);
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await number.fill("0470 12 34 56");
  expect(await readFields(page)).toEqual({ phone: "+32470123456" });
  await number.fill("+44 7911 123456");
  expect(await number.evaluate(input => input.validationMessage)).toBe("Ce pays n’est pas proposé.");
});

test("time zone field rejects an unknown zone and stays usable after being hidden", async ({ page }) => {
  await renderFields(page, [
    { type: "field", inputType: "checkbox", name: "show", label: "Show", checked: true },
    { type: "field", inputType: "timezone", name: "zone", label: "Zone", value: "Europe/Paris", visibleWhen: { field: "show", equals: true } }
  ]);
  const toggle = page.locator("[data-timezone-toggle]");
  const valid = () => page.evaluate(() => window.JSDynamicForm.validateForm(window.form));
  const write = zone => page.evaluate(value => window.JSDynamicForm.writeForm(window.form, { zone: value }), zone);
  expect(await valid()).toBe(true);
  await write("Mars/Olympus");
  expect(await valid()).toBe(false);

  await page.getByLabel("Show").uncheck();
  await expect(toggle).toBeHidden();
  await write("Europe/London");
  await page.getByLabel("Show").check();
  await expect(toggle).toBeEnabled();
  await expect(page.locator("[data-timezone-label]")).toContainText("Europe/London");
  await toggle.click();
  await page.locator("[data-timezone-search]").fill("tokyo");
  await page.getByRole("option").first().click();
  expect(await readFields(page)).toEqual({ show: true, zone: "Asia/Tokyo" });
  expect(await valid()).toBe(true);
});
