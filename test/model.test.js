import assert from "node:assert/strict";
import test from "node:test";

test("cleanField keeps extensions and drops keys from another input type", async () => {
  const { cleanField } = await import("../packages/builder/dist/model.js");
  const cleaned = cleanField({
    _id: "editor",
    type: "field",
    inputType: "text",
    name: "city",
    label: "Ville",
    url: "https://example.test",
    tagColor: "#fff",
    customData: { source: "crm" }
  });
  assert.equal(cleaned._id, undefined);
  assert.equal(cleaned.url, undefined);
  assert.equal(cleaned.tagColor, undefined);
  assert.equal(cleaned.name, "city");
  assert.deepEqual(cleaned.customData, { source: "crm" });
});

test("cleanField keeps the keys that belong to the current input type", async () => {
  const { cleanField } = await import("../packages/builder/dist/model.js");
  const cleaned = cleanField({
    type: "field",
    inputType: "selectapi",
    name: "tags",
    label: "Tags",
    appearance: "tags",
    url: "/api/tags",
    tagColor: "#7c3aed"
  });
  assert.equal(cleaned.url, "/api/tags");
  assert.equal(cleaned.tagColor, "#7c3aed");
  assert.equal(cleaned.appearance, "tags");
});

test("builder saves selectapi display settings and clears them for other types", async () => {
  const { cleanField, saveField } = await import("../packages/builder/dist/model.js");
  const node = { type: "field", inputType: "selectapi" };
  const data = new FormData();
  data.set("inputType", "selectapi");
  data.set("label", "Personne");
  data.set("name", "person");
  data.set("optionDisplay", "stacked");
  data.set("selectedDisplay", "below");
  data.set("truncate", "choice");
  saveField(node, data);
  assert.equal(cleanField(node).optionDisplay, "stacked");
  assert.equal(cleanField(node).selectedDisplay, "below");
  assert.equal(cleanField(node).truncate, "choice");
  data.set("truncate", "list");
  saveField(node, data);
  assert.equal(cleanField(node).truncate, "list");
  data.set("truncate", "all");
  saveField(node, data);
  assert.equal(cleanField(node).truncate, "all");
  data.set("truncate", "on");
  saveField(node, data);
  assert.equal(cleanField(node).truncate, undefined);
  data.set("inputType", "text");
  saveField(node, data);
  assert.equal(cleanField(node).optionDisplay, undefined);
  assert.equal(cleanField(node).selectedDisplay, undefined);
  assert.equal(cleanField(node).truncate, undefined);
});

test("builder saves the clearable option without changing absent controls", async () => {
  const { cleanField, saveField } = await import("../packages/builder/dist/model.js");
  const node = { type: "field", inputType: "text", clearable: false };
  const data = new FormData();
  data.set("inputType", "text");
  data.set("label", "Nom");
  data.set("name", "name");
  saveField(node, data);
  assert.equal(cleanField(node).clearable, false);
  data.set("clearableConfigured", "1");
  data.set("clearable", "on");
  saveField(node, data);
  assert.equal(cleanField(node).clearable, true);
  data.delete("clearable");
  saveField(node, data);
  assert.equal(cleanField(node).clearable, undefined);
});

test("saveField serializes autocomplete, formats, date range and tag limits", async () => {
  const { cleanField, saveField } = await import("../packages/builder/dist/model.js");
  const city = { type: "field", inputType: "text" };
  const cityData = new FormData();
  cityData.set("inputType", "text");
  cityData.set("label", "Ville");
  cityData.set("name", "city");
  cityData.set("appearance", "autocomplete");
  cityData.set("options", "paris|Paris|selected\nlyon|Lyon");
  cityData.set("freeValue", "on");
  saveField(city, cityData);
  assert.equal(city.appearance, "autocomplete");
  assert.equal(city.freeValue, true);
  assert.equal(city.value, "paris");
  assert.equal(cleanField(city).options[1].label, "Lyon");

  const amount = { type: "field", inputType: "text" };
  const amountData = new FormData();
  amountData.set("inputType", "text");
  amountData.set("label", "Montant");
  amountData.set("name", "amount");
  amountData.set("format", "currency");
  amountData.set("currency", "EUR");
  saveField(amount, amountData);
  assert.equal(amount.format, "currency");
  assert.equal(amount.currency, "EUR");
  assert.equal(cleanField(amount).format, "currency");

  const price = { type: "field", inputType: "number" };
  const priceData = new FormData();
  priceData.set("inputType", "number");
  priceData.set("label", "Prix");
  priceData.set("name", "price");
  priceData.set("format", "currency");
  priceData.set("currency", "EUR");
  priceData.set("min", "0");
  saveField(price, priceData);
  assert.equal(price.format, "currency");
  assert.equal(price.currency, "EUR");
  assert.equal(cleanField(price).format, "currency");
  priceData.set("format", "phone");
  saveField(price, priceData);
  assert.equal(price.format, undefined);

  const phone = { type: "field", inputType: "tel" };
  const phoneData = new FormData();
  phoneData.set("inputType", "tel");
  phoneData.set("label", "Téléphone");
  phoneData.set("name", "phone");
  phoneData.set("format", "phone");
  phoneData.set("country", "uk");
  saveField(phone, phoneData);
  assert.equal(phone.country, "GB");
  assert.equal(cleanField(phone).country, "GB");
  phoneData.set("countries", "FR, BE");
  saveField(phone, phoneData);
  assert.deepEqual(cleanField(phone).countries, ["FR", "BE"]);

  const language = { type: "field", inputType: "language" };
  const languageData = new FormData();
  languageData.set("inputType", "language");
  languageData.set("label", "Langue");
  languageData.set("name", "language");
  languageData.set("languages", "fr, en");
  languageData.set("flags", "on");
  saveField(language, languageData);
  assert.equal(cleanField(language).flags, true);
  languageData.set("flagCountries", "en:gb, pt-BR: BR");
  saveField(language, languageData);
  assert.deepEqual(cleanField(language).languages, ["fr", "en"]);
  assert.deepEqual(cleanField(language).flags, { en: "GB", "pt-BR": "BR" });
  languageData.delete("flags");
  languageData.set("languages", "");
  saveField(language, languageData);
  assert.equal(cleanField(language).languages, undefined);
  assert.equal(cleanField(language).flags, undefined);

  const stay = { type: "field", inputType: "date-range" };
  const stayData = new FormData();
  stayData.set("inputType", "date-range");
  stayData.set("label", "Séjour");
  stayData.set("name", "stay");
  stayData.set("rangeStart", "2024-05-01");
  stayData.set("rangeEnd", "2024-05-03");
  stayData.set("period", "on");
  stayData.set("periodStart", "2024-01-01");
  saveField(stay, stayData);
  assert.deepEqual(stay.value, { start: "2024-05-01", end: "2024-05-03" });
  assert.equal(stay.period, undefined);
  assert.equal(cleanField({ type: "field", inputType: "date-range", name: "stay", period: true }).period, undefined);

  const role = { type: "field", inputType: "text" };
  const roleData = new FormData();
  roleData.set("inputType", "text");
  roleData.set("label", "Fonction");
  roleData.set("name", "role");
  roleData.set("period", "on");
  roleData.set("periodStart", "2024-01-01");
  saveField(role, roleData);
  assert.deepEqual(role.period, { start: "2024-01-01" });
  assert.deepEqual(cleanField(role).period, { start: "2024-01-01" });

  const shift = { type: "field", inputType: "time-range" };
  const shiftData = new FormData();
  shiftData.set("inputType", "time-range");
  shiftData.set("label", "Horaire");
  shiftData.set("name", "shift");
  shiftData.set("rangeStart", "09:00");
  shiftData.set("rangeEnd", "12:30");
  saveField(shift, shiftData);
  assert.deepEqual(shift.value, { start: "09:00", end: "12:30" });
  assert.deepEqual(cleanField(shift).value, { start: "09:00", end: "12:30" });

  const slot = { type: "field", inputType: "datetime-range" };
  const slotData = new FormData();
  slotData.set("inputType", "datetime-range");
  slotData.set("label", "Créneau");
  slotData.set("name", "slot");
  slotData.set("rangeStart", "2024-05-01T09:00");
  slotData.set("rangeEnd", "2024-05-01T12:30");
  saveField(slot, slotData);
  assert.deepEqual(slot.value, { start: "2024-05-01T09:00", end: "2024-05-01T12:30" });

  const tags = { type: "field", inputType: "selectapi" };
  const tagsData = new FormData();
  tagsData.set("inputType", "selectapi");
  tagsData.set("label", "Tags");
  tagsData.set("name", "tags");
  tagsData.set("appearance", "tags");
  tagsData.set("freeValue", "on");
  tagsData.set("tagLimit", "3");
  tagsData.set("options", "design|Design");
  saveField(tags, tagsData);
  assert.equal(tags.freeValue, true);
  assert.equal(tags.limit, 3);
  assert.equal(cleanField(tags).limit, 3);
});
