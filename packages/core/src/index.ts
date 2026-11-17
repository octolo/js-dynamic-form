import type { FormConfig, FormOptions, FormValues } from "./types.ts";
import { contrastColor, createSemanticPalette } from "./colors.ts";
import { configureForm, resetFormConfiguration } from "./config.ts";
import { escapeHtml } from "./text.ts";
import { mountTriggerFields } from "./trigger-field.ts";
import { bindFormEvents } from "./form-events.ts";
import { formHTML, renderFormMarkup } from "./render-html.ts";
import {
  normalizeExclusiveServices,
  updateRepeatableField,
  updateRepeater
} from "./repeatable.ts";
import { mountSelectApis, releaseSelectApi } from "./select-api.ts";
import { closeTooltips, syncTooltipDismiss, syncTooltipText } from "./tooltips.ts";
import { nameFields, readContainer } from "./values.ts";
import { ensureErrorUi, errorState, formStates, rememberForm } from "./validation.ts";
import { mountWidgets, releaseWidgets } from "./widget-hosts.ts";

export { contrastColor, createSemanticPalette };
export { escapeHtml };
export type { SemanticPalette } from "./colors.ts";
export { configureForm, resetFormConfiguration };
export { clearFormErrors, setFormErrors, validateForm } from "./validation.ts";
export { formHTML };

export type {
  FieldView,
  NodeView,
  AddressField,
  AutocompleteField,
  AddressMappingSource,
  AddressMappings,
  AddressPartConfig,
  AddressValue,
  BlockConfig,
  ButtonField,
  BinaryCheckboxField,
  CheckboxIcon,
  CheckboxField,
  ColorField,
  ColorScheme,
  FieldConfig,
  FieldService,
  FieldOption,
  TriggerField,
  TriggerFieldDetail,
  FieldsetConfig,
  FileField,
  FormattedTextField,
  FormConfig,
  FormErrors,
  FormMessages,
  FormNode,
  FormOptions,
  FormTemplates,
  FormValue,
  FormValues,
  FormWidget,
  HiddenField,
  ImageField,
  MeasuredField,
  OtpField,
  PasswordField,
  RadioField,
  RepeaterConfig,
  RowConfig,
  SelectApiField,
  SelectField,
  SingleSelectField,
  MultipleSelectField,
  SeparatorConfig,
  StyleConfig,
  TemplateContext,
  TextField,
  TextFormat,
  TextareaField,
  DateRangeField,
  DateRangeValue,
  DateTimeRangeField,
  TimeRangeField,
  TristateCheckboxField,
  ValidationOptions,
  WidgetContext
} from "./types.ts";

const eventCleanups = new WeakMap<HTMLFormElement, () => void>();

/**
 * Render a form into container and return the form element.
 * Repeater "Add" / "Remove" buttons insert or delete a row.
 */
export function renderForm(container: HTMLElement, config: FormConfig = {}, options: FormOptions = {}): HTMLFormElement {
  const previous = container.querySelector("form");
  if (previous instanceof HTMLFormElement && formStates.has(previous)) destroyForm(previous);
  const rendered = renderFormMarkup(config, options);
  container.innerHTML = rendered.html;
  syncTooltipDismiss();
  const form = container.querySelector("form");
  if (!(form instanceof HTMLFormElement)) throw new TypeError("Missing form");
  form.noValidate = true;
  rememberForm(form, config, options);
  errorState(form).widgetFields = rendered.widgetFields;
  ensureErrorUi(form);
  eventCleanups.set(form, bindFormEvents(form));

  nameFields(form);
  for (const repeatable of form.querySelectorAll("[data-repeatable-field]")) {
    if (repeatable instanceof HTMLElement) {
      updateRepeatableField(repeatable);
      normalizeExclusiveServices(repeatable);
    }
  }
  for (const repeater of form.querySelectorAll("[data-repeater]")) {
    if (repeater instanceof HTMLElement) updateRepeater(repeater);
  }
  mountSelectApis(form);
  mountWidgets(form);
  mountTriggerFields(form);
  syncTooltipText(form);

  return form;
}

/**
 * Remove listeners, cancel selectapi work, drop internal state and detach the form.
 * Calling it again is a no-op.
 */
export function destroyForm(form: HTMLFormElement): void {
  closeTooltips(form);
  eventCleanups.get(form)?.();
  eventCleanups.delete(form);
  releaseSelectApi(form);
  releaseWidgets(form);
  formStates.delete(form);
  form.remove();
  syncTooltipDismiss();
}

/** Read current values. Fieldsets stay flat. Repeaters become arrays. */
export function readForm(form: HTMLFormElement): FormValues {
  return readContainer(form);
}
