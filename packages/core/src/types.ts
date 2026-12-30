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
  sameAsMismatch: string;
}

export interface FormLabels {
  search: string;
  searchCountry: string;
  countryPlaceholder: string;
  searchAddress: string;
  moveUp: string;
  moveDown: string;
  clear: string;
}

export interface VisibilityRule {
  field: string;
  equals?: string | number | boolean | null;
  in?: readonly (string | number | boolean | null)[];
}

export interface CopyRule {
  from: string;
  to: string;
}

export interface FieldOption {
  value: string;
  label: string;
  selected?: boolean;
  checked?: boolean;
  /** Optional count shown beside a tree or list choice. */
  count?: number;
  /** Secondary text for a toggle or list choice. */
  help?: string;
  /** CSS color used as a swatch on a toggle choice. */
  color?: string;
  /** Nested choices for `appearance: "tree"`. Parent values stay visual only. */
  children?: FieldOption[];
}

export interface CheckboxIcon {
  class?: string;
  text?: string;
}

interface FieldServiceBase {
  name: string;
  title: string;
  help?: string;
  position?: "left" | "right";
  /** Vertical alignment when services are stacked beside a tall control. */
  verticalPosition?: "top" | "bottom";
}

export interface FieldCheckboxService extends FieldServiceBase {
  type: "checkbox";
  checked?: boolean;
  exclusive?: boolean;
  required?: boolean;
  stateIcons?: {
    true?: CheckboxIcon;
    false?: CheckboxIcon;
  };
}

export interface FieldButtonService extends FieldServiceBase {
  type: "button";
  icon?: CheckboxIcon;
  checked?: never;
  exclusive?: never;
  required?: never;
  stateIcons?: never;
}

export type FieldService = FieldCheckboxService | FieldButtonService;

export interface FieldServiceActionDetail {
  name: string;
  action: string;
  value: FormValue;
}

export interface FieldPeriod {
  start?: string | null;
  end?: string | null;
  min?: string;
  max?: string;
  /** Requires the start date. The end date stays optional. Defaults to the field required flag. */
  required?: boolean;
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
  labels?: FormLabels;
  escapeHtml?: (value: unknown) => string;
  node?: FormNode;
  content?: string;
  control?: string;
  /** Render the left and right service zones inside a control or widget template. */
  renderServiceSlots?: () => { left: string; right: string };
  /** The control before the default field template adds its service wrapper. */
  rawControl?: string;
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
export type FormTheme =
  | "none"
  | "default"
  | "glass"
  | "octolo"
  | "octolo-primary"
  | "octolo-secondary";
export type FormSize = "small" | "normal" | "large";

export interface FormOptions {
  /** Visual theme selected by `data-jdf-theme`; default: `default`. */
  theme?: FormTheme;
  /** Control size. Default: `normal`. */
  size?: FormSize;
  colorScheme?: ColorScheme;
  /** Non-negative CSS length or percentage for control corners. */
  radius?: string;
  /** Non-negative CSS length for control borders. Theme default is none. */
  borderWidth?: string;
  /** Hex color applied to control surfaces. */
  themeColor?: string;
  /** Hex color applied to labels and supporting text. */
  themeTextColor?: string;
  /** Hex color applied to tooltip icons. */
  tooltipColor?: string;
  templates?: FormTemplates;
  messages?: Partial<FormMessages>;
  labels?: Partial<FormLabels>;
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

export type FormErrorAdapter<T> = (source: T) => FormErrors;

export interface ValidationOptions {
  focus?: boolean;
}

interface NodePresentation {
  class?: string;
  style?: StyleConfig;
  /** Non-negative CSS length for this node’s control corners. */
  radius?: string;
  /** Non-negative CSS length for this node’s control borders. */
  borderWidth?: string;
  visibleWhen?: VisibilityRule;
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
  /** Show a clear action for compatible fields. Defaults to false. */
  clearable?: boolean;
  hideLabel?: boolean;
  hideHelp?: boolean;
  autocomplete?: string;
  sameAs?: string;
  messages?: Partial<FormMessages>;
  repeatable?: boolean;
  valueKey?: string;
  services?: FieldService[];
  /** Adds a date interval. The end date is optional. The field value becomes an object. */
  period?: boolean | FieldPeriod;
  minItems?: number;
  maxItems?: number;
  addLabel?: string;
  removeLabel?: string;
  /** Side of the remove action for repeatable fields. Defaults to right. */
  removePosition?: "left" | "right";
  /** Side of the move actions for repeatable fields. Defaults to right. */
  orderPosition?: "left" | "right";
  /** Vertical alignment of the remove action when actions are stacked. */
  removeVerticalPosition?: "top" | "bottom";
  /** Vertical alignment of the move actions when actions are stacked. */
  orderVerticalPosition?: "top" | "bottom";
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
  inputType: "text" | "tel" | "number";
  format: TextFormat;
  currency?: string;
  /** Side of the currency or percent symbol. Defaults to the locale placement. */
  unitPosition?: "left" | "right";
  /** ISO 3166-1 alpha-2 country used when format is "phone". Defaults to FR. */
  country?: string;
  /** Countries offered when format is "phone", in this order. Defaults to all of them. */
  countries?: readonly string[];
  min?: string | number;
  max?: string | number;
  step?: string | number;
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

export interface CalendarField extends FieldCommon {
  inputType: "calendar";
  min?: string;
  max?: string;
  locale?: string;
  weekStartsOn?: number;
}

export interface TimezoneField extends FieldCommon {
  inputType: "timezone";
  locale?: string;
}

export interface LanguageField extends FieldCommon {
  inputType: "language";
  /** BCP 47 tags offered, in this order, such as "fr", "en" or "fr-CA". Defaults to every language the browser can name. */
  languages?: readonly string[];
  /** Show a flag. `true` uses the main country of each language; an object chooses it, such as `{ en: "GB" }`. */
  flags?: boolean | Readonly<Record<string, string>>;
  /** Language in which names can also be searched. The names shown are always in their own language. */
  locale?: string;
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
  copy?: CopyRule;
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
  appearance?: "native" | "dual-list" | "tree" | "order" | "toggles";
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
  /** Clip overflowing title and subtitle text. `all` covers the selection and the open list. */
  truncate?: "all" | "choice" | "list";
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
  | CalendarField
  | TimezoneField
  | LanguageField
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

export interface ColumnsConfig extends NodePresentation {
  type: "columns";
  /** Number of equal-width grid columns. */
  columns: number;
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
  removePosition?: "left" | "right";
  orderPosition?: "left" | "right";
  removeVerticalPosition?: "top" | "bottom";
  orderVerticalPosition?: "top" | "bottom";
  form?: FormConfig;
}

export type FormNode =
  | FieldConfig
  | RowConfig
  | BlockConfig
  | ColumnsConfig
  | SeparatorConfig
  | RepeaterConfig
  | FieldsetConfig;

export interface FormConfig extends NodePresentation {
  name?: string;
  messages?: Partial<FormMessages>;
  labels?: Partial<FormLabels>;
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
