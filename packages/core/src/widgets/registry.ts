import type { FormOptions, FormWidget } from "../types.ts";
import { addressWidget } from "../address/widget.ts";
import { phoneWidget } from "../phone/widget.ts";
import { autocompleteWidget } from "./autocomplete.ts";
import { mountButton, mountSwitch, mountTristate } from "./checkbox.ts";
import { renderDropzone, mountDropzone } from "./dropzone.ts";
import { renderDualList, mountDualList } from "./dual-list.ts";
import { renderOrderList, mountOrderList } from "./order.ts";
import { renderToggleList, mountToggleList } from "./toggles.ts";
import { renderTree, mountTree } from "./tree.ts";
import { formatWidget } from "./format.ts";
import { dateRangeWidget } from "./interval.ts";
import { otpWidget } from "./otp.ts";
import { calendarWidget } from "./calendar.ts";
import { languageWidget } from "./language.ts";
import { timezoneWidget } from "./timezone.ts";

interface AppearanceField {
  widget?: string;
  inputType?: string;
  appearance?: string;
  tristate?: boolean;
  multiple?: boolean;
  checked?: boolean | null;
  label?: string;
  name?: string;
  disabled?: boolean;
  dropLabel?: string;
  browseLabel?: string;
  removeLabel?: string;
  showFileList?: boolean;
  availableLabel?: string;
  selectedLabel?: string;
  availableSearchLabel?: string;
  selectedSearchLabel?: string;
  addLabel?: string;
  addAllLabel?: string;
  removeAllLabel?: string;
  searchable?: boolean;
  format?: string;
}

/** Input types drawn by the widget of the same name. */
const OWN_WIDGET = new Set(["address", "calendar", "timezone", "language", "date-range", "time-range", "datetime-range"]);

function checkboxWidgetName(field: AppearanceField): string {
  if (field.inputType !== "checkbox") return "";
  if (field.tristate) return "checkbox-tristate";
  if (field.appearance === "switch") return "checkbox-switch";
  if (field.appearance === "button") return "checkbox-button";
  return "";
}

function textWidgetName(field: AppearanceField): string {
  if ((field.inputType === "text" || field.inputType === "search") && field.appearance === "autocomplete") return "text-autocomplete";
  if (field.inputType === "text" && field.appearance === "otp") return "text-otp";
  if ((field.inputType === "text" || field.inputType === "tel") && field.format === "phone") return "phone";
  if (field.inputType === "number" && (field.format === "currency" || field.format === "percent")) return "text-format";
  if ((field.inputType === "text" || field.inputType === "tel") && field.format) return "text-format";
  return "";
}

export function fieldWidgetName(field: AppearanceField): string {
  if (field.widget) return field.widget;
  if (field.inputType === "select" && field.appearance === "dual-list" && !field.multiple) {
    throw new TypeError("A dual-list requires multiple selection");
  }
  if (field.inputType === "select" && field.appearance === "tree" && !field.multiple) {
    throw new TypeError("A tree requires multiple selection");
  }
  if (field.inputType === "select" && field.appearance === "order" && !field.multiple) {
    throw new TypeError("An order list requires multiple selection");
  }
  if (field.inputType === "select" && field.appearance === "toggles" && !field.multiple) {
    throw new TypeError("A toggle list requires multiple selection");
  }
  const checkbox = checkboxWidgetName(field);
  if (checkbox) return checkbox;
  if (field.inputType === "radio" && field.appearance === "button") return "radio-button";
  if (field.inputType && OWN_WIDGET.has(field.inputType)) return field.inputType;
  const text = textWidgetName(field);
  if (text) return text;
  if (field.inputType === "file" && field.appearance === "dropzone") return "file-dropzone";
  if (field.inputType === "select" && field.appearance === "dual-list") return "select-dual-list";
  if (field.inputType === "select" && field.appearance === "tree") return "select-tree";
  if (field.inputType === "select" && field.appearance === "order") return "select-order";
  if (field.inputType === "select" && field.appearance === "toggles") return "select-toggles";
  return "";
}

export function initialCheckboxState(field: AppearanceField): string {
  if (field.tristate) {
    if (field.checked === true) return "true";
    if (field.checked === false) return "false";
    return "null";
  }
  return field.checked ? "true" : "false";
}

export function widgetFor(name: string, options: FormOptions, globalWidgets: Record<string, FormWidget>): FormWidget | undefined {
  if (!name) return undefined;
  return options.widgets?.[name] ?? globalWidgets[name] ?? builtInWidgets[name];
}

function mountRadioButton(): void {}

export const builtInWidgets: Record<string, FormWidget> = {
  address: addressWidget,
  calendar: calendarWidget,
  timezone: timezoneWidget,
  language: languageWidget,
  "date-range": dateRangeWidget,
  "time-range": dateRangeWidget,
  "datetime-range": dateRangeWidget,
  "text-autocomplete": autocompleteWidget,
  "text-otp": otpWidget,
  "text-format": formatWidget,
  phone: phoneWidget,
  "checkbox-switch": { mount: mountSwitch },
  "checkbox-button": { mount: mountButton },
  "checkbox-tristate": { mount: mountTristate },
  "radio-button": { mount: mountRadioButton },
  "file-dropzone": { render: renderDropzone, mount: mountDropzone },
  "select-dual-list": { render: renderDualList, mount: mountDualList },
  "select-tree": { render: renderTree, mount: mountTree },
  "select-order": { render: renderOrderList, mount: mountOrderList },
  "select-toggles": { render: renderToggleList, mount: mountToggleList }
};
