export type FormValue = string | boolean | File | null | FormValues | FormValue[];

export interface FormValues {
  [name: string]: FormValue;
}

export type StyleConfig = string | Record<string, string | number>;

export interface FormMessages {
  summary: string;
  valueMissing: string;
  typeMismatch: string;
  emailMismatch: string;
  urlMismatch: string;
  patternMismatch: string;
  tooShort: string;
  tooLong: string;
  rangeUnderflow: string;
  rangeOverflow: string;
  stepMismatch: string;
  badInput: string;
}

export interface FieldOption {
  value: string;
  label: string;
  selected?: boolean;
  checked?: boolean;
}

export interface CheckboxIcon {
  class?: string;
  text?: string;
}

export interface FieldService {
  type: "checkbox";
  name: string;
  title: string;
  help?: string;
  position?: "left" | "right";
  checked?: boolean;
  exclusive?: boolean;
  required?: boolean;
  stateIcons?: {
    true?: CheckboxIcon;
    false?: CheckboxIcon;
  };
}

export interface TemplateContext {
  field?: FieldConfig;
  type?: string;
  name?: string;
  label?: string;
  help?: string;
  attributes?: string;
  options?: string | FieldOption[];
  value?: string | number;
  widget?: string;
  initialState?: string;
  escapeHtml?: (value: unknown) => string;
  node?: FormNode;
  content?: string;
  control?: string;
}

export type TemplateFunction = (context: TemplateContext) => string;

export interface FormTemplates {
  fieldTypes?: Partial<Record<string, TemplateFunction>>;
  [name: string]: TemplateFunction | Partial<Record<string, TemplateFunction>> | undefined;
}

export interface WidgetContext {
  field: FieldConfig;
  host: HTMLElement;
  form: HTMLFormElement;
  control: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null;
  notifyChange(): void;
}

export interface FormWidget {
  render?: TemplateFunction;
  mount(context: WidgetContext): void | (() => void);
}

export type ColorScheme = "auto" | "light" | "dark";

export interface FormOptions {
  colorScheme?: ColorScheme;
  templates?: FormTemplates;
  messages?: Partial<FormMessages>;
  widgets?: Record<string, FormWidget>;
}

export interface FieldInstance {
  element: HTMLFormElement;
  control: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null;
  mount(container: HTMLElement): void;
  destroy(): void;
}

export interface FormErrors {
  form?: string | readonly string[];
  fields?: Record<string, string | readonly string[]>;
}

export interface ValidationOptions {
  focus?: boolean;
}

interface NodePresentation {
  class?: string;
  style?: StyleConfig;
}

interface TooltipConfig {
  tooltip?: string;
  tooltipColor?: string;
  tooltipDelay?: number;
  hideTooltip?: boolean;
}

interface FieldCommon extends NodePresentation, TooltipConfig {
  type: "field";
  name: string;
  widget?: string;
  label?: string;
  help?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  hideLabel?: boolean;
  hideHelp?: boolean;
  messages?: Partial<FormMessages>;
  repeatable?: boolean;
  valueKey?: string;
  services?: FieldService[];
  minItems?: number;
  maxItems?: number;
  addLabel?: string;
  removeLabel?: string;
  value?: string | number;
}

export type TextFormat = "phone" | "currency" | "percent" | "iban";

export interface TextField extends FieldCommon {
  inputType: "text" | "email" | "search" | "tel" | "url";
  pattern?: string;
  minLength?: number;
  maxLength?: number;
}

export interface AutocompleteField extends Omit<TextField, "inputType"> {
  inputType: "text" | "search";
  appearance: "autocomplete";
  freeValue?: boolean;
  options?: FieldOption[];
}

export interface OtpField extends Omit<TextField, "inputType"> {
  inputType: "text";
  appearance: "otp";
  length?: number;
  mode?: "numeric" | "text";
}

export interface FormattedTextField extends Omit<TextField, "inputType"> {
  inputType: "text" | "tel";
  format: TextFormat;
  currency?: string;
  /** ISO 3166-1 alpha-2 country used when format is "phone". Defaults to FR. */
  country?: string;
}

export interface PasswordField extends FieldCommon {
  inputType: "password";
  pattern?: string;
  minLength?: number;
  maxLength?: number;
  revealable?: boolean;
}

export interface DateRangeValue {
  start: string | null;
  end: string | null;
}

export interface MeasuredField extends FieldCommon {
  inputType: "number" | "range" | "date" | "datetime-local" | "month" | "week" | "time";
  min?: string | number;
  max?: string | number;
  step?: string | number;
}

export interface DateRangeField extends Omit<FieldCommon, "value"> {
  inputType: "date-range";
  value?: DateRangeValue | null;
  min?: string | number;
  max?: string | number;
}

export interface TimeRangeField extends Omit<DateRangeField, "inputType"> {
  inputType: "time-range";
}

export interface DateTimeRangeField extends Omit<DateRangeField, "inputType"> {
  inputType: "datetime-range";
}

export interface ColorField extends FieldCommon {
  inputType: "color";
}

export interface FileField extends FieldCommon {
  inputType: "file";
  accept?: string;
  multiple?: boolean;
  appearance?: "native" | "dropzone";
  dropLabel?: string;
  browseLabel?: string;
  showFileList?: boolean;
}

export interface HiddenField extends FieldCommon {
  inputType: "hidden";
}

export interface RadioField extends FieldCommon {
  inputType: "radio";
  options?: FieldOption[];
  appearance?: "native" | "button";
}

interface CheckboxCommon extends FieldCommon {
  inputType: "checkbox";
  checkboxLabel?: string;
  hideCheckboxLabel?: boolean;
  stateLabels?: {
    true?: string;
    false?: string;
    null?: string;
  };
  stateColors?: {
    true?: string;
    false?: string;
    null?: string;
  };
  stateIcons?: {
    true?: CheckboxIcon;
    false?: CheckboxIcon;
    null?: CheckboxIcon;
  };
}

export interface BinaryCheckboxField extends CheckboxCommon {
  appearance?: "checkbox" | "switch" | "button" | "icon";
  tristate?: false;
  checked?: boolean;
}

export interface TristateCheckboxField extends CheckboxCommon {
  appearance?: "checkbox" | "switch" | "button" | "icon";
  tristate: true;
  checked?: boolean | null;
}

export type CheckboxField = BinaryCheckboxField | TristateCheckboxField;

interface SelectCommon extends FieldCommon {
  inputType: "select";
  options?: FieldOption[];
  size?: number;
}

export interface SingleSelectField extends SelectCommon {
  multiple?: false;
  appearance?: "native";
}

export interface MultipleSelectField extends SelectCommon {
  multiple: true;
  appearance?: "native" | "dual-list";
  availableLabel?: string;
  selectedLabel?: string;
  availableSearchLabel?: string;
  selectedSearchLabel?: string;
  addLabel?: string;
  addAllLabel?: string;
  removeLabel?: string;
  removeAllLabel?: string;
  searchable?: boolean;
}

export type SelectField = SingleSelectField | MultipleSelectField;

export interface SelectApiField extends Omit<FieldCommon, "value"> {
  inputType: "selectapi";
  appearance?: "tags";
  tagColor?: string;
  freeValue?: boolean;
  limit?: number;
  options?: FieldOption[];
  value?: string | number | readonly (string | number)[];
  url?: string;
  listPath?: string;
  valuePath?: string;
  displayPath?: string;
  hintPath?: string;
  optionDisplay?: "inline" | "stacked";
  selectedDisplay?: "inline" | "stacked" | "below";
  search?: boolean;
  searchParam?: string;
}

export type AddressMappingSource =
  | string
  | readonly string[]
  | {
      paths: readonly string[];
      strategy?: "first" | "join";
      separator?: string;
    };

export type AddressMappings = Record<string, AddressMappingSource>;

export interface AddressPartConfig {
  key: string;
  label: string;
  group?: string;
  inputType?: "text" | "number";
  required?: boolean;
  readonly?: boolean;
}

export interface AddressValue extends FormValues {
  text?: string;
  addressLine1?: string;
  addressLine2?: string;
  addressLine3?: string;
  city?: string;
  postalCode?: string;
  state?: string;
  country?: string;
  latitude?: string;
  longitude?: string;
}

export interface AddressField extends Omit<FieldCommon, "value"> {
  inputType: "address";
  value?: AddressValue | null;
  url: string;
  searchParam?: string;
  resultsPath?: string;
  displayPaths?: readonly string[];
  mappings?: AddressMappings;
  params?: Record<string, string | number | boolean>;
  parts?: readonly AddressPartConfig[];
  minLength?: number;
  debounce?: number;
  limit?: number;
  details?: "collapsed" | "expanded" | "after-select";
  searchLabel?: string;
  detailsLabel?: string;
  attributionLabel?: string;
  attributionUrl?: string;
}

export interface TextareaField extends FieldCommon {
  inputType: "textarea";
  rows?: number;
  minLength?: number;
  maxLength?: number;
}

export interface ButtonField extends FieldCommon {
  inputType: "button" | "submit" | "reset";
}

export interface TriggerFieldDetail {
  name: string;
  value: string;
}

export interface TriggerField extends FieldCommon {
  inputType: "trigger";
  previewLines?: number;
  moreLabel?: string;
  lessLabel?: string;
  emptyLabel?: string;
}

export interface ImageField extends FieldCommon {
  inputType: "image";
  src?: string;
  alt?: string;
}

export type FieldConfig =
  | TextField
  | AutocompleteField
  | OtpField
  | FormattedTextField
  | PasswordField
  | MeasuredField
  | DateRangeField
  | TimeRangeField
  | DateTimeRangeField
  | ColorField
  | FileField
  | HiddenField
  | RadioField
  | CheckboxField
  | SelectField
  | SelectApiField
  | AddressField
  | TextareaField
  | ButtonField
  | TriggerField
  | ImageField;

export interface SeparatorConfig extends NodePresentation, TooltipConfig {
  type: "separator";
  label?: string;
  align?: "left" | "center" | "right";
}

export interface RowConfig extends NodePresentation, TooltipConfig {
  type: "row";
  label?: string;
  fields?: FormNode[];
}

export interface BlockConfig extends NodePresentation {
  type: "block";
  fields?: FormNode[];
}

export interface FieldsetConfig extends NodePresentation, TooltipConfig {
  type: "fieldset";
  legend?: string;
  fields?: FormNode[];
}

export interface RepeaterConfig extends NodePresentation, TooltipConfig {
  type: "repeater";
  name?: string;
  label?: string;
  hideLabel?: boolean;
  minItems?: number;
  maxItems?: number;
  addLabel?: string;
  removeLabel?: string;
  form?: FormConfig;
}

export type FormNode =
  | FieldConfig
  | RowConfig
  | BlockConfig
  | SeparatorConfig
  | RepeaterConfig
  | FieldsetConfig;

export interface FormConfig extends NodePresentation {
  name?: string;
  messages?: Partial<FormMessages>;
  fields?: FormNode[];
}

type DistributedKey<T> = T extends unknown ? keyof T : never;
type DistributedValue<T, K extends PropertyKey> = T extends unknown
  ? K extends keyof T ? T[K] : never
  : never;

export type FieldView = {
  [K in DistributedKey<FieldConfig>]?: DistributedValue<FieldConfig, K>;
};

export type NodeView = {
  [K in DistributedKey<FormNode>]?: DistributedValue<FormNode, K>;
};
