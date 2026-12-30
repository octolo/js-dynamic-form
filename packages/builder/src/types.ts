import type {
  AddressMappings,
  AddressPartConfig,
  AddressValue,
  ColorScheme,
  DateRangeValue,
  CheckboxIcon,
  FieldOption,
  FieldPeriod,
  FieldService,
  CopyRule,
  FormConfig,
  FormLabels,
  FormMessages,
  FormOptions,
  VisibilityRule
} from "@octolo/js-dynamic-form";

export interface FormBuilderTheme {
  value: string;
  label: string;
}

export interface FormBuilderOptions {
  structureTitle?: string;
  structureTitleHref?: string;
  /** When false, the builder edits structure only. The demo Playground owns rendering. */
  preview?: boolean;
  themes?: readonly FormBuilderTheme[];
  theme?: string;
  colorScheme?: ColorScheme;
  themeColor?: string;
  themeTextColor?: string;
  tooltipColor?: string;
  formOptions?: FormOptions;
  onThemeChange?: (theme: string) => void;
  onColorSchemeChange?: (colorScheme: ColorScheme) => void;
  onThemeColorChange?: (color: string) => void;
  onThemeTextColorChange?: (color: string) => void;
  onTooltipColorChange?: (color: string) => void;
  onRadiusChange?: (radius: string | undefined) => void;
  onBorderWidthChange?: (borderWidth: string | undefined) => void;
  onPaletteChange?: (palette: FormPalette) => void;
}

export type FormPalette = Record<string, string>;

export interface FormBuilder {
  getConfig(): FormConfig;
  getRadius(): string | undefined;
  setRadius(radius?: string): void;
  getBorderWidth(): string | undefined;
  setBorderWidth(borderWidth?: string): void;
  getPalette(): FormPalette;
  setBorderClass(enabled: boolean): void;
  setLabelsVisible(visible: boolean): void;
  setHelpVisible(visible: boolean): void;
  setTooltipsVisible(visible: boolean): void;
  setInputsDisabled(enabled: boolean): void;
  setInputsRequired(enabled: boolean): void;
  setClearable(enabled: boolean): void;
  setRepeatable(enabled: boolean): void;
  setFieldPeriod(enabled: boolean): void;
  setUnicodeServices(enabled: boolean): void;
  setAppearance(options?: FormBuilderOptions): void;
  destroy(): void;
}

export type EditableOption = FieldOption;

export interface EditableForm {
  name?: string;
  messages?: Partial<FormMessages>;
  labels?: Partial<FormLabels>;
  fields: EditableNode[];
}

export interface EditableNode {
  _id?: string;
  type: string;
  inputType?: string;
  widget?: string;
  name?: string;
  label?: string;
  legend?: string;
  tooltip?: string;
  tooltipColor?: string;
  tooltipDelay?: number;
  hideTooltip?: boolean;
  help?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  clearable?: boolean;
  hideLabel?: boolean;
  hideHelp?: boolean;
  repeatable?: boolean;
  valueKey?: string;
  services?: FieldService[];
  period?: boolean | FieldPeriod;
  minItems?: number;
  maxItems?: number;
  addLabel?: string;
  removeLabel?: string;
  value?: string | number | AddressValue | DateRangeValue | readonly (string | number)[];
  format?: string;
  currency?: string;
  country?: string;
  countries?: readonly string[];
  languages?: readonly string[];
  flags?: boolean | Readonly<Record<string, string>>;
  freeValue?: boolean;
  length?: number | string;
  mode?: string;
  pattern?: string;
  min?: string | number;
  max?: string | number;
  step?: string | number;
  minLength?: number | string;
  maxLength?: number | string;
  rows?: number | string;
  previewLines?: number | string;
  moreLabel?: string;
  lessLabel?: string;
  emptyLabel?: string;
  accept?: string;
  src?: string;
  alt?: string;
  checked?: boolean | null;
  tristate?: boolean;
  appearance?: string;
  showFileList?: boolean;
  searchable?: boolean;
  dropLabel?: string;
  browseLabel?: string;
  availableLabel?: string;
  selectedLabel?: string;
  availableSearchLabel?: string;
  selectedSearchLabel?: string;
  addAllLabel?: string;
  removeAllLabel?: string;
  multiple?: boolean;
  revealable?: boolean;
  search?: boolean;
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
  class?: string;
  style?: string | Record<string, string | number>;
  radius?: string;
  borderWidth?: string;
  align?: string;
  options?: EditableOption[];
  url?: string;
  listPath?: string;
  valuePath?: string;
  displayPath?: string;
  hintPath?: string;
  optionDisplay?: "inline" | "stacked";
  selectedDisplay?: "inline" | "stacked" | "below";
  truncate?: "all" | "choice" | "list";
  searchParam?: string;
  tagColor?: string;
  resultsPath?: string;
  displayPaths?: readonly string[];
  mappings?: AddressMappings;
  params?: Record<string, string | number | boolean>;
  parts?: readonly AddressPartConfig[];
  debounce?: number;
  limit?: number;
  details?: "collapsed" | "expanded" | "after-select";
  searchLabel?: string;
  detailsLabel?: string;
  attributionLabel?: string;
  attributionUrl?: string;
  autocomplete?: string;
  sameAs?: string;
  visibleWhen?: VisibilityRule;
  copy?: CopyRule;
  fields?: EditableNode[];
  columns?: number;
  form?: EditableForm;
}

export interface EditableConfig {
  name: string;
  fields: EditableNode[];
  class?: string;
  style?: string | Record<string, string | number>;
  radius?: string;
  borderWidth?: string;
  messages?: Partial<FormMessages>;
  labels?: Partial<FormLabels>;
}

export interface ThemeColors {
  themeColor: string;
  themeTextColor: string;
  tooltipColor: string;
  themeContrast?: string;
  themeColorCustom: boolean;
  themeTextCustom: boolean;
  tooltipColorCustom: boolean;
  colorScheme: ColorScheme;
}

export interface EditTarget {
  node?: EditableNode;
  owner?: string | null | undefined;
  afterId?: string;
  isNew?: boolean;
  root?: boolean;
}

export interface InsertTarget {
  owner: string;
  afterId?: string;
}

export interface EditSession {
  editing: EditTarget | null;
  insert: InsertTarget | null;
  dialog: import("./overlay-dialog.ts").EditorDialog;
  editorForm: HTMLFormElement;
  editorFields: HTMLElement;
  container: HTMLElement;
  addPopover?: import("@octolo/js-overlay").Popover;
  addButton?: HTMLElement;
  overlayAppearance?: () => import("./overlay-dialog.ts").BuilderOverlayAppearance;
}

export interface BuilderView {
  config: EditableConfig;
  options: FormBuilderOptions;
  colors: ThemeColors;
  radius: string | undefined;
  borderWidth: string | undefined;
  palette: FormPalette;
  container: HTMLElement;
  builder: HTMLElement;
  preview: HTMLElement;
  output: HTMLElement;
  formData: HTMLElement;
  checkBuiltIn?: boolean;
  errorForm?: HTMLFormElement;
  previewMount?: { destroy(): void };
  redraw?: () => void;
  refreshPalette?: () => void;
}

export interface BuilderApi {
  config: EditableConfig;
  findNode: (id: string | null | undefined) => EditableNode | null;
  getList: (owner: string | null | undefined) => EditableNode[];
  removeNode: (id: string | null | undefined) => EditableNode | null;
  render: () => void;
  nextNodeId: () => string;
  setBorderClass: (enabled: boolean) => void;
  setSizeClass: (size: string) => void;
  setRadius: (radius?: string) => void;
  setBorderWidth: (borderWidth?: string) => void;
  setLabelsVisible: (visible: boolean) => void;
  setHelpVisible: (visible: boolean) => void;
  setTooltipsVisible: (visible: boolean) => void;
  setInputsDisabled: (enabled: boolean) => void;
  setInputsRequired: (enabled: boolean) => void;
  setClearable: (enabled: boolean) => void;
  setRepeatable: (enabled: boolean) => void;
  setFieldPeriod: (enabled: boolean) => void;
  setUnicodeServices: (enabled: boolean) => void;
}

export interface DragState {
  id: string | null;
}

export interface DropPoint {
  id: string;
  before: boolean;
  horizontal: boolean;
}

export interface ErrorPreset {
  id: string;
  label: string;
  message: string;
  type?: string;
  name?: RegExp;
  global?: boolean;
}
