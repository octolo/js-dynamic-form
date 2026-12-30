import type { FormWidget, TemplateContext, WidgetContext } from "../types.ts";
import { disabledWithoutVisibility } from "../dom.ts";
import { flagMark } from "../flags.ts";
import { widgetSlots } from "../markup.ts";
import { escapeHtml, foldText } from "../text.ts";
import { mountPicker, pickerId, pickerMenu } from "./picker.ts";

export interface PickerChoice {
  text: string;
  /** Language of the text, when it is not the one of the page. */
  lang?: string;
  /** ISO 3166-1 alpha-2 country. */
  flag?: string;
}

export interface PickerSource {
  values: readonly string[];
  /** The known value that this one stands for, if any. */
  resolve(value: string): string | undefined;
  describe(value: string): PickerChoice;
  /** Everything a search can find this value with. */
  words(value: string): readonly string[];
}

export interface PickerFieldOptions {
  name: string;
  title: string;
  placeholder: string;
  invalid: string;
  /** Data attribute that carries the value of each choice. */
  valueKey: string;
  source(field: TemplateContext["field"], locale: string): PickerSource;
}

function fieldLocale(field: TemplateContext["field"]): string {
  if (field && "locale" in field && typeof field.locale === "string" && field.locale) return field.locale;
  return globalThis.document?.documentElement.lang || globalThis.navigator?.language || "fr-FR";
}

function paintChoice(target: HTMLElement, choice: PickerChoice): void {
  const text = document.createElement("span");
  text.className = "jdf-picker-text";
  text.textContent = choice.text;
  if (choice.lang) text.lang = choice.lang;
  target.replaceChildren(...(choice.flag ? [flagMark(choice.flag)] : []), text);
}

/** A field whose value is one entry of a list, shown by a button that opens the shared picker. */
export function pickerField(options: PickerFieldOptions): FormWidget {
  const { name } = options;

  function render(context: TemplateContext): string {
    const slots = context.renderServiceSlots ? widgetSlots(context.renderServiceSlots) : { left: "", right: "" };
    const listId = pickerId(name);
    const locale = fieldLocale(context.field);
    // A wrong configuration fails here, also when the page is rendered on a server.
    options.source(context.field, locale);
    return `<span class="jdf-picker jdf-${name} jdf-control-frame" data-${name} data-locale="${escapeHtml(locale)}">${slots.left}<input class="jdf-picker-value jdf-${name}-value" type="text" data-picker-value tabindex="-1" autocomplete="off"${context.attributes ?? ""}><button type="button" class="jdf-picker-toggle jdf-${name}-toggle" data-${name}-toggle aria-haspopup="listbox" aria-expanded="false" aria-controls="${listId}"><span class="jdf-picker-label" data-${name}-label></span><span aria-hidden="true">▾</span></button>${slots.right}${pickerMenu(name, listId, context.labels?.search || "Rechercher")}</span>`;
  }

  function mount(context: WidgetContext): () => void {
    const root = context.host.querySelector(`[data-${name}]`);
    const input = context.control;
    const toggle = context.host.querySelector(`[data-${name}-toggle]`);
    const label = context.host.querySelector(`[data-${name}-label]`);
    if (!(root instanceof HTMLElement) || !(input instanceof HTMLInputElement) || !(toggle instanceof HTMLButtonElement) || !(label instanceof HTMLElement)) {
      throw new TypeError(`The ${name} widget is missing its controls`);
    }
    const source = options.source(context.field, root.dataset.locale || "fr-FR");
    let active = true;
    let known: string | undefined;

    const paint = () => {
      known = input.value ? source.resolve(input.value) : undefined;
      input.setCustomValidity(!input.value || known !== undefined ? "" : options.invalid);
      toggle.disabled = disabledWithoutVisibility(input) || Boolean(context.field.readonly);
      const choice = known === undefined ? { text: input.placeholder || options.placeholder } : source.describe(known);
      paintChoice(label, choice);
      toggle.setAttribute("aria-label", context.field.label ? `${context.field.label}, ${choice.text}` : choice.text);
    };

    const picker = mountPicker<string>({
      name,
      root,
      toggle,
      title: context.field.label || options.title,
      items: source.values,
      matches(value, query) {
        const needle = foldText(query.trim());
        return !needle || source.words(value).some(word => foldText(word).includes(needle));
      },
      isSelected: value => value === known,
      paint(option, value) {
        option.dataset[options.valueKey] = value;
        paintChoice(option, source.describe(value));
      },
      choose(value) {
        input.value = value;
        paint();
        toggle.focus();
        context.notifyChange();
      }
    });

    const onReset = () => {
      window.setTimeout(() => {
        if (!active) return;
        picker.close();
        paint();
      }, 0);
    };

    // The value itself is invisible: a label or an error that focuses it means the button.
    const onFocus = () => toggle.focus();

    paint();
    input.addEventListener("input", paint);
    input.addEventListener("focus", onFocus);
    context.form.addEventListener("reset", onReset);
    return () => {
      active = false;
      input.removeEventListener("input", paint);
      input.removeEventListener("focus", onFocus);
      context.form.removeEventListener("reset", onReset);
      picker.destroy();
    };
  }

  return { render, mount };
}
