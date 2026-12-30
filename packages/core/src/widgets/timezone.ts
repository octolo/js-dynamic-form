import type { FormWidget } from "../types.ts";
import { pickerField } from "./picker-field.ts";

function timezoneSupported(zone: string): boolean {
  if (!zone) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

function timezoneIds(): string[] {
  const supported = Intl.supportedValuesOf?.("timeZone");
  if (supported?.length) return supported;
  return ["UTC"];
}

function zoneLabel(zone: string, locale: string): string {
  try {
    const name = new Intl.DateTimeFormat(locale, { timeZone: zone, timeZoneName: "short" })
      .formatToParts(new Date())
      .find(part => part.type === "timeZoneName")?.value;
    return name ? `${zone} (${name})` : zone;
  } catch {
    return zone;
  }
}

export const timezoneWidget: FormWidget = pickerField({
  name: "timezone",
  title: "Fuseau horaire",
  placeholder: "Choisir un fuseau horaire",
  invalid: "Le fuseau horaire n’est pas valide.",
  valueKey: "zone",
  source: (_field, locale) => ({
    values: timezoneIds(),
    resolve: value => timezoneSupported(value) ? value : undefined,
    describe: value => ({ text: zoneLabel(value, locale) }),
    words: value => [zoneLabel(value, locale)]
  })
});
