import type { FormConfig, FormNode, FormValues } from "@octolo/js-dynamic-form";
import { createDemoSettingsFormConfig } from "@octolo/js-builder";

export const formFlagDefaults = {
  labels: true,
  help: true,
  tooltips: true,
  clearable: false,
  repeatable: false,
  period: false,
  unicode: false,
  inputsDisabled: false,
  inputsRequired: false
} as const;

export type FormFlagName = keyof typeof formFlagDefaults;

export const formFlagNames = Object.keys(formFlagDefaults) as FormFlagName[];

function flagChecked(values: FormValues, name: FormFlagName): boolean {
  return typeof values[name] === "boolean" ? values[name] : formFlagDefaults[name];
}

function flagField(
  name: FormFlagName,
  label: string,
  checkboxLabel: string,
  values: FormValues
): FormNode {
  return {
    type: "field",
    inputType: "checkbox",
    name,
    label,
    hideLabel: true,
    appearance: "button",
    checkboxLabel,
    checked: flagChecked(values, name)
  };
}

export function createSettingsFormConfig(values: FormValues): FormConfig {
  return createDemoSettingsFormConfig(values, [
    {
      type: "fieldset",
      legend: "Fields",
      fields: [
        {
          type: "row",
          class: "jdf-fit demo-settings-flags",
          fields: [
            flagField("labels", "Label", "label", values),
            flagField("help", "Help", "help", values),
            flagField("tooltips", "Tooltip", "tooltip", values),
            flagField("clearable", "Clearable", "clearable", values),
            flagField("repeatable", "Repeatable", "repeatable", values),
            flagField("period", "Period", "period", values),
            flagField("unicode", "Unicode", "unicode", values),
            flagField("inputsDisabled", "Disabled", "disabled", values),
            flagField("inputsRequired", "Required", "required", values)
          ]
        }
      ]
    }
  ]) as FormConfig;
}
