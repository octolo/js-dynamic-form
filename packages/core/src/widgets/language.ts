import type { FormWidget, TemplateContext } from "../types.ts";
import { pickerField, type PickerSource } from "./picker-field.ts";

// ISO 639-1 languages, then the three-letter ones that browsers commonly name. The browser gives their names, and leaves out those it does not know.
const CODES = "aa ab af ak am an ar as av ay az ba be bg bi bm bn bo br bs ca ce ch co cs cv cy da de dv dz ee el en eo es et eu fa ff fi fj fo fr fy ga gd gl gn gu gv ha he hi hr ht hu hy ia id ig is it iu ja jv ka kg ki kk kl km kn ko ks ku kv kw ky la lb lg li ln lo lt lu lv mg mh mi mk ml mn mr ms mt my nb ne nl nn no nr nv ny oc om or os pa pl ps pt qu rm rn ro ru rw sa sc sd se sg si sk sl sm sn so sq sr ss st su sv sw ta te tg th ti tk tn to tr ts tt ty ug uk ur uz ve vi vo wa wo xh yi yo za zh zu ast bho ceb chr ckb doi dsb fil gsw haw hsb kab kok mai mni nds pcm sah sat smn szl vec yue";

function canonicalTag(tag: string): string | undefined {
  try {
    return Intl.getCanonicalLocales(tag)[0];
  } catch {
    return undefined;
  }
}

/** Name of a language, in the language `locale`. The region appears only when the tag has one: "Français (Canada)". */
function languageName(tag: string, locale: string): string {
  const name = new Intl.DisplayNames([locale], { type: "language", languageDisplay: "standard" }).of(tag) ?? tag;
  const [first = ""] = name;
  return first.toLocaleUpperCase(locale) + name.slice(first.length);
}

let known: readonly string[] | undefined;

function knownLanguages(): readonly string[] {
  known ??= Intl.DisplayNames.supportedLocalesOf(CODES.split(" "))
    .sort((left, right) => languageName(left, left).localeCompare(languageName(right, right)));
  return known;
}

function languageFlag(tag: string, flags: unknown): string {
  if (!flags) return "";
  if (typeof flags === "object") {
    const chosen = Object.entries(flags).find(([key]) => canonicalTag(key) === canonicalTag(tag));
    if (typeof chosen?.[1] === "string") return chosen[1];
  }
  return new Intl.Locale(tag).maximize().region ?? "";
}

function languageSource(field: TemplateContext["field"], locale: string): PickerSource {
  const config = field?.inputType === "language" ? field : undefined;
  // Values stay as written in the configuration: some servers expect "fr-ca", not "fr-CA".
  const offered = config?.languages ?? [];
  for (const tag of offered) {
    if (!canonicalTag(tag)) throw new TypeError(`Invalid language tag ${tag}`);
  }
  const values = offered.length ? [...new Set(offered)] : knownLanguages();
  const nameLocale = canonicalTag(locale) ?? "en";
  return {
    values,
    resolve(value) {
      const tag = canonicalTag(value);
      return tag && (values.find(candidate => canonicalTag(candidate) === tag) ?? (offered.length ? undefined : value));
    },
    describe: value => ({ text: languageName(value, value), lang: value, flag: languageFlag(value, config?.flags) }),
    words: value => [value, languageName(value, value), languageName(value, nameLocale)]
  };
}

export const languageWidget: FormWidget = pickerField({
  name: "language",
  title: "Langue",
  placeholder: "Choisir une langue",
  invalid: "La langue n’est pas valide.",
  valueKey: "language",
  source: languageSource
});
