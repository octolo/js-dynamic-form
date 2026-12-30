import type { FieldConfig, FieldInstance, FormConfig, FormOptions, FormValues } from "./types.ts";
import { contrastColor, createSemanticPalette } from "./colors.ts";
import { configureForm, resetFormConfiguration } from "./config.ts";
import { escapeHtml } from "./text.ts";
import { mountTriggerFields } from "./trigger-field.ts";
import { bindFormEvents } from "./form-events.ts";
import { formHTML, renderFormMarkup } from "./render.ts";
import {
  normalizeExclusiveServices,
  updateRepeatableField,
  updateRepeater
} from "./repeatable.ts";
import { mountSelectApis, releaseSelectApi } from "./select-api.ts";
import { mountTooltips, syncTooltipText, unmountTooltips } from "./tooltips.ts";
import { nameFields, readContainer, syncClearActions } from "./read.ts";
import { applyVisibility } from "./visibility.ts";
import { applyCheckedCopies, writeForm as writeIntoForm } from "./write.ts";
import { ensureErrorUi, errorState, formStates, rememberForm } from "./validation.ts";
import { mountPeriods, releasePeriods } from "./widgets/period.ts";
import { mountWidgets, releaseWidgets } from "./widget-hosts.ts";

export { contrastColor, createSemanticPalette };
export { escapeHtml };
export type { SemanticPalette } from "./colors.ts";
export { configureForm, resetFormConfiguration };
export { clearFormErrors, setFormErrors, validateForm } from "./validation.ts";
export { formHTML };
export { isValidRadius } from "./css-length.ts";

export type {
  FieldInstance,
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
  CopyRule,
  ColorField,
  ColorScheme,
  ColumnsConfig,
  FieldConfig,
  FieldService,
  FieldButtonService,
  FieldCheckboxService,
  FieldServiceActionDetail,
  FieldOption,
  FieldPeriod,
  TriggerField,
  TriggerFieldDetail,
  FieldsetConfig,
  FileField,
  FormattedTextField,
  FormConfig,
  FormErrorAdapter,
  FormErrors,
  FormLabels,
  FormMessages,
  FormNode,
  FormOptions,
  FormSize,
  FormTemplates,
  FormTheme,
  FormValue,
  FormValues,
  FormWidget,
  HiddenField,
  ImageField,
  MeasuredField,
  CalendarField,
  TimezoneField,
  LanguageField,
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
  VisibilityRule,
  WidgetContext
} from "./types.ts";

const eventCleanups = new WeakMap<HTMLFormElement, () => void>();

/**
 * Render a form into container and return the form element.
 * Repeater "Add" / "Remove" buttons insert or delete a row.
 */
export function renderForm(container: HTMLElement, config: FormConfig = {}, options: FormOptions = {}): HTMLFormElement {
  const rendered = renderFormMarkup(config, options);
  const previous = container.querySelector("form");
  if (previous instanceof HTMLFormElement && formStates.has(previous)) destroyForm(previous);
  container.innerHTML = rendered.html;
  const form = container.querySelector("form");
  if (!(form instanceof HTMLFormElement)) throw new TypeError("Missing form");
  initializeForm(form, config, options, rendered.widgetFields);
  return form;
}

function initializeForm(form: HTMLFormElement, config: FormConfig, options: FormOptions, widgetFields: FieldConfig[]): void {
  form.noValidate = true;
  rememberForm(form, config, options);
  errorState(form).widgetFields = widgetFields;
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
  mountPeriods(form);
  mountTriggerFields(form);
  syncTooltipText(form);
  mountTooltips(form);
  applyVisibility(form);
  applyCheckedCopies(form);
  syncClearActions(form);
}

/** Create a detached single-field form instance for mounting in a non-form container. */
export function createField(field: FieldConfig, options: FormOptions = {}): FieldInstance {
  const config: FormConfig = { fields: [field] };
  const rendered = renderFormMarkup(config, options);
  const template = document.createElement("template");
  template.innerHTML = rendered.html;
  const form = template.content.querySelector("form");
  if (!(form instanceof HTMLFormElement)) throw new TypeError("Missing form");
  const control = [...form.querySelectorAll("input, select, textarea")].find(candidate =>
    !candidate.hasAttribute("data-widget-ui")
    && !candidate.hasAttribute("data-select-api-search")
    && !candidate.hasAttribute("data-field-service")
    && !candidate.hasAttribute("data-period-value")
  );
  const primaryControl = control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement
    ? control
    : null;
  let mounted = false;
  let destroyed = false;

  return {
    element: form,
    control: primaryControl,
    mount(container) {
      if (destroyed) throw new Error("Cannot mount a destroyed field");
      container.append(form);
      if (mounted) return;
      initializeForm(form, config, options, rendered.widgetFields);
      mounted = true;
    },
    destroy() {
      if (destroyed) return;
      if (mounted) destroyForm(form);
      else form.remove();
      destroyed = true;
    }
  };
}

/**
 * Remove listeners, cancel selectapi work, drop internal state and detach the form.
 * Calling it again is a no-op.
 */
export function destroyForm(form: HTMLFormElement): void {
  unmountTooltips(form);
  eventCleanups.get(form)?.();
  eventCleanups.delete(form);
  releaseSelectApi(form);
  releaseWidgets(form);
  releasePeriods(form);
  formStates.delete(form);
  form.remove();
}

/** Read current values. Fieldsets stay flat. Repeaters become arrays. Hidden conditional fields are omitted. */
export function readForm(form: HTMLFormElement): FormValues {
  return readContainer(form);
}

/** Write values into a form that is already on the page. Missing keys are left unchanged. */
export function writeForm(form: HTMLFormElement, values: FormValues): void {
  writeIntoForm(form, values);
}
