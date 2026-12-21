import type { FormConfig, FormNode, FormValues } from "@octolo/js-dynamic-form";
import { appearanceColorPresets } from "../src/appearance-presets.ts";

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

function colorFields(
  name: string,
  label: string,
  values: FormValues
): FormNode {
  const enabled = values[`${name}Enabled`] === true;
  const value = enabled ? values[name] : values[`${name}Default`];
  return {
    type: "field",
    inputType: "color",
    class: enabled
      ? "demo-settings-color"
      : "demo-settings-color demo-settings-color-unset",
    name,
    label,
    value: typeof value === "string" ? value : "#cbd5e1"
  };
}

export function createSettingsFormConfig(values: FormValues): FormConfig {
  return {
    name: "Global appearance",
    fields: [
      {
        type: "fieldset",
        legend: "Preset",
        fields: [
          {
            type: "field",
            inputType: "select",
            class: "demo-settings-color-preset",
            name: "colorPreset",
            label: "Preset",
            value: typeof values.colorPreset === "string" ? values.colorPreset : "",
            services: [{
              type: "checkbox",
              name: "resetPreset",
              title: "Reset preset",
              position: "left",
              stateIcons: {
                false: { text: "↻" },
                true: { text: "↻" }
              }
            }],
            options: [
              { value: "", label: "Custom / none" },
              ...appearanceColorPresets.map((preset) => ({
                value: preset.id,
                label: preset.title
              }))
            ]
          }
        ]
      },
      {
        type: "fieldset",
        legend: "Colors",
        fields: [
          {
            type: "row",
            class: "demo-settings-colors",
            fields: [
              colorFields("primaryColor", "Primary", values),
              colorFields("secondaryColor", "Secondary", values)
            ]
          }
        ]
      },
      {
        type: "fieldset",
        legend: "Appearance",
        fields: [
          {
            type: "row",
            class: "demo-settings-dimensions",
            fields: [
              {
                type: "field",
                inputType: "select",
                name: "theme",
                label: "Theme",
                value: typeof values.theme === "string" ? values.theme : "default",
                options: [
                  { value: "none", label: "No theme" },
                  { value: "default", label: "Default" },
                  { value: "glass", label: "Glass" }
                ]
              },
              {
                type: "field",
                inputType: "select",
                name: "size",
                label: "Size",
                value: typeof values.size === "string" ? values.size : "normal",
                options: [
                  { value: "small", label: "Small" },
                  { value: "normal", label: "Normal" },
                  { value: "large", label: "Large" }
                ]
              },
              {
                type: "field",
                inputType: "number",
                name: "radius",
                label: "Radius (px)",
                min: 0,
                step: 1,
                placeholder: "Theme default",
                value: typeof values.radius === "number" ? values.radius : ""
              },
              {
                type: "field",
                inputType: "number",
                name: "borderWidth",
                label: "Border (px)",
                min: 0,
                step: 1,
                placeholder: "Theme default",
                value: typeof values.borderWidth === "number" ? values.borderWidth : ""
              }
            ]
          }
        ]
      },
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
    ]
  };
}
