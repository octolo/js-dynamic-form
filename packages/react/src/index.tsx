import { useEffect, useRef, useState } from "react";
import type { Ref } from "react";
import { createField, destroyForm, readForm, renderForm } from "@octolo/js-dynamic-form";
import type { FieldConfig, FormConfig, FormOptions, FormValue, FormValues } from "@octolo/js-dynamic-form";
import { useTooltipDiscovery } from "@octolo/js-overlay-react";

export interface DynamicFormProps {
  config: FormConfig;
  options?: FormOptions;
  className?: string;
  onChange?: (values: FormValues) => void;
  onSubmit?: (values: FormValues, event: SubmitEvent) => void;
  formRef?: Ref<HTMLFormElement>;
}

function assignRef(ref: Ref<HTMLFormElement> | undefined, form: HTMLFormElement | null): void {
  if (typeof ref === "function") ref(form);
  else if (ref) ref.current = form;
}

export function DynamicForm({ config, options, className, onChange, onSubmit, formRef }: DynamicFormProps) {
  const host = useRef<HTMLDivElement>(null);
  useTooltipDiscovery(host);
  const onChangeRef = useRef(onChange);
  const onSubmitRef = useRef(onSubmit);
  const formRefRef = useRef(formRef);
  const formElementRef = useRef<HTMLFormElement | null>(null);
  onChangeRef.current = onChange;
  onSubmitRef.current = onSubmit;

  useEffect(() => {
    const previous = formRefRef.current;
    if (previous === formRef) return;
    assignRef(previous, null);
    formRefRef.current = formRef;
    assignRef(formRef, formElementRef.current);
  }, [formRef]);

  useEffect(() => {
    const container = host.current;
    if (!container) return undefined;
    const form = options ? renderForm(container, config, options) : renderForm(container, config);
    formElementRef.current = form;
    assignRef(formRefRef.current, form);
    const emitChange = () => onChangeRef.current?.(readForm(form));
    const emitSubmit = (event: Event) => {
      if (!(event instanceof SubmitEvent)) return;
      event.preventDefault();
      onSubmitRef.current?.(readForm(form), event);
    };
    form.addEventListener("input", emitChange);
    form.addEventListener("change", emitChange);
    form.addEventListener("click", emitChange);
    form.addEventListener("submit", emitSubmit);
    return () => {
      form.removeEventListener("input", emitChange);
      form.removeEventListener("change", emitChange);
      form.removeEventListener("click", emitChange);
      form.removeEventListener("submit", emitSubmit);
      assignRef(formRefRef.current, null);
      formElementRef.current = null;
      destroyForm(form);
    };
  }, [config, options]);

  return <div ref={host} {...(className ? { className } : {})} />;
}

const fieldTypes = new Set([
  "text", "email", "search", "tel", "url", "password", "number", "range", "date",
  "datetime-local", "month", "week", "time", "date-range", "time-range",
  "datetime-range", "calendar", "timezone", "language", "color", "file", "hidden", "radio", "checkbox", "select",
  "selectapi", "address", "textarea", "button", "submit", "reset", "trigger", "image"
]);

const reservedFieldProps = new Set(["field", "formOptions", "className", "onChange", "children", "ref"]);

export interface DynamicFieldProps {
  field?: FieldConfig;
  formOptions?: FormOptions;
  className?: string;
  onChange?: (value: FormValue) => void;
  [key: string]: unknown;
}

interface MountedField {
  field: FieldConfig;
  formOptions: FormOptions | undefined;
}

function isFieldConfig(value: Record<string, unknown>): value is Record<string, unknown> & FieldConfig {
  if (value.type !== "field" || typeof value.name !== "string" || typeof value.inputType !== "string" || !fieldTypes.has(value.inputType)) {
    return false;
  }
  if (value.inputType === "address" && typeof value.url !== "string") return false;
  if (value.inputType === "text" && value.appearance === "otp" && value.length != null && typeof value.length !== "number") return false;
  if ((value.inputType === "text" || value.inputType === "tel") && value.format != null
    && !["phone", "currency", "percent", "iban"].includes(String(value.format))) return false;
  return true;
}

function resolveField(field: FieldConfig | undefined, attributes: Record<string, unknown>): FieldConfig {
  const config: Record<string, unknown> = { ...field, ...attributes };
  const type = typeof attributes.inputType === "string"
    ? attributes.inputType
    : typeof attributes.type === "string" && attributes.type !== "field"
      ? attributes.type
      : config.inputType ?? (config.type === "field" ? field?.inputType : config.type);
  if (typeof config.name !== "string" || typeof type !== "string" || !fieldTypes.has(type)) {
    throw new TypeError("DynamicField requires a valid input type and name");
  }
  config.type = "field";
  config.inputType = type;
  if (!isFieldConfig(config)) throw new TypeError("DynamicField requires a valid field configuration");
  return config;
}

function sameConfig(left: FieldConfig | null, right: FieldConfig): boolean {
  if (!left) return false;
  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);
  return leftKeys.length === rightKeys.length
    && rightKeys.every(key => Object.is(left[key as keyof FieldConfig], right[key as keyof FieldConfig]));
}

function fieldAttributes(props: DynamicFieldProps): Record<string, unknown> {
  const attributes: Record<string, unknown> = {};
  for (const key of Object.keys(props)) {
    if (!reservedFieldProps.has(key)) attributes[key] = props[key];
  }
  return attributes;
}

/** Single field mounted through createField. A new field or formOptions reference recreates it. */
export function DynamicField(props: DynamicFieldProps) {
  const { className, onChange } = props;
  const field = props.field;
  const formOptions = props.formOptions;
  const host = useRef<HTMLDivElement>(null);
  useTooltipDiscovery(host);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const resolved = resolveField(field, fieldAttributes(props));
  const [mounted, setMounted] = useState<MountedField>(() => ({ field: resolved, formOptions }));
  if (!sameConfig(mounted.field, resolved) || mounted.formOptions !== formOptions) {
    setMounted({ field: resolved, formOptions });
  }

  useEffect(() => {
    const container = host.current;
    if (!container) return undefined;
    const instance = mounted.formOptions ? createField(mounted.field, mounted.formOptions) : createField(mounted.field);
    instance.mount(container);
    const onEdit = () => {
      const name = instance.control?.name;
      if (!name) return;
      onChangeRef.current?.(readForm(instance.element)[name] ?? null);
    };
    instance.element.addEventListener("input", onEdit);
    instance.element.addEventListener("change", onEdit);
    return () => {
      instance.element.removeEventListener("input", onEdit);
      instance.element.removeEventListener("change", onEdit);
      instance.destroy();
    };
  }, [mounted]);

  return <div ref={host} {...(className ? { className } : {})} />;
}
