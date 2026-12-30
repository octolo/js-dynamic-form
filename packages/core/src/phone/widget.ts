import type { FormWidget, TemplateContext, WidgetContext } from "../types.ts";
import { disabledWithoutVisibility } from "../dom.ts";
import { widgetSlots } from "../markup.ts";
import { flagEmoji, flagMark } from "../flags.ts";
import { mountPicker, pickerId, pickerMenu } from "../widgets/picker.ts";
import {
  countryByIso,
  countryMatches,
  defaultPhoneCountry,
  offeredCountries,
  parsePhone,
  phoneCanonical,
  phoneDisplay,
  phoneValidity,
  type PhoneCountry
} from "./countries.ts";

function fieldCountries(field: TemplateContext["field"]): readonly PhoneCountry[] {
  return offeredCountries(field && "countries" in field ? field.countries : undefined);
}

function configuredCountry(field: TemplateContext["field"]): PhoneCountry {
  const offered = fieldCountries(field);
  const country = field && "country" in field && typeof field.country === "string" ? countryByIso(field.country) : undefined;
  const wanted = country ?? defaultPhoneCountry();
  return offered.includes(wanted) ? wanted : offered[0] ?? wanted;
}

function renderPhone(context: TemplateContext): string {
  const country = configuredCountry(context.field);
  const listId = pickerId("phone");
  const countryLabel = context.labels?.searchCountry || "Rechercher un pays";
  const countryPlaceholder = context.labels?.countryPlaceholder || "Pays, FR ou +33";
  const autocomplete = context.attributes?.includes("autocomplete=") ? "" : ` autocomplete="tel-national"`;
  const slots = context.renderServiceSlots ? widgetSlots(context.renderServiceSlots) : { left: "", right: "" };
  return `<span class="jdf-phone jdf-control-frame" data-phone data-default-country="${country.iso}">${slots.left}<input class="jdf-phone-number" type="tel" inputmode="tel"${autocomplete} data-format="phone"${context.attributes ?? ""}><button type="button" class="jdf-phone-toggle" data-phone-toggle aria-haspopup="listbox" aria-expanded="false" aria-controls="${listId}"><span class="jdf-flag jdf-phone-flag" data-phone-flag aria-hidden="true"></span><span data-phone-iso></span><span data-phone-dial></span></button>${slots.right}${pickerMenu("phone", listId, countryLabel, countryPlaceholder)}</span>`;
}

function digitsBefore(raw: string, caret: number, selected: PhoneCountry, offered: readonly PhoneCountry[]): number {
  const parts = parsePhone(raw.slice(0, Math.max(0, caret)), selected, offered);
  if (parts.pending) return parts.pending.length + 1;
  return parts.nsn.length;
}

function placeCaret(formatted: string, count: number, pending: boolean): number {
  if (pending) return Math.min(formatted.length, Math.max(0, count));
  if (count <= 0) return 0;
  let seen = 0;
  for (let index = 0; index < formatted.length; index += 1) {
    if (/\d/.test(formatted[index] ?? "")) seen += 1;
    if (seen >= count) return index + 1;
  }
  return formatted.length;
}

function paintCountry(option: HTMLElement, country: PhoneCountry): void {
  option.dataset.iso = country.iso;
  const part = (className: string, text: string) => {
    const span = document.createElement("span");
    span.className = className;
    span.textContent = text;
    return span;
  };
  const flag = flagMark(country.iso);
  flag.classList.add("jdf-phone-flag");
  option.append(
    flag,
    part("jdf-phone-name", country.name),
    part("jdf-phone-iso", country.iso),
    part("jdf-phone-dial", `+${country.dial}`)
  );
}

function mountPhone(context: WidgetContext): () => void {
  const root = context.host.querySelector("[data-phone]");
  const input = root?.querySelector(".jdf-phone-number");
  const button = root?.querySelector("[data-phone-toggle]");
  const flag = root?.querySelector("[data-phone-flag]");
  const iso = root?.querySelector("[data-phone-iso]");
  const dial = root?.querySelector("[data-phone-dial]");
  if (!(root instanceof HTMLElement) || !(input instanceof HTMLInputElement) || !(button instanceof HTMLButtonElement) || !(flag instanceof HTMLElement) || !(iso instanceof HTMLElement) || !(dial instanceof HTMLElement)) {
    return () => undefined;
  }

  const offered = fieldCountries(context.field);
  let selected = countryByIso(root.dataset.defaultCountry) ?? defaultPhoneCountry();
  let active = true;
  let openTimer = 0;

  const paintToggle = () => {
    flag.textContent = flagEmoji(selected.iso);
    iso.textContent = selected.iso;
    dial.textContent = `+${selected.dial}`;
    button.setAttribute("aria-label", `${selected.name}, +${selected.dial}`);
    button.disabled = disabledWithoutVisibility(input) || input.readOnly;
  };

  const paint = (caret: number | null) => {
    const raw = input.value;
    const before = caret == null ? null : digitsBefore(raw, caret, selected, offered);
    const parts = parsePhone(raw, selected, offered);
    selected = parts.country;
    root.dataset.country = selected.iso;
    input.dataset.country = selected.iso;
    input.dataset.canonical = phoneCanonical(parts);
    input.setCustomValidity(phoneValidity(parts));
    paintToggle();
    const next = phoneDisplay(parts);
    if (next === raw) return;
    input.value = next;
    if (before == null) return;
    const position = placeCaret(next, before, parts.pending !== "");
    input.setSelectionRange(position, position);
  };

  const picker = mountPicker<PhoneCountry>({
    name: "phone",
    root,
    toggle: button,
    title: "Pays",
    items: offered,
    matches: countryMatches,
    isSelected: country => country.iso === selected.iso,
    paint: paintCountry,
    choose(country) {
      selected = country;
      paint(null);
      input.focus();
      context.notifyChange();
    }
  });

  const onNumber = () => paint(input.selectionStart);
  const onReset = () => {
    window.clearTimeout(openTimer);
    openTimer = window.setTimeout(() => {
      if (!active) return;
      selected = countryByIso(root.dataset.defaultCountry) ?? defaultPhoneCountry();
      picker.close();
      paint(null);
    }, 0);
  };

  paint(null);
  input.addEventListener("input", onNumber);
  context.form.addEventListener("reset", onReset);
  return () => {
    active = false;
    window.clearTimeout(openTimer);
    input.removeEventListener("input", onNumber);
    context.form.removeEventListener("reset", onReset);
    picker.destroy();
  };
}

export const phoneWidget: FormWidget = { render: renderPhone, mount: mountPhone };
