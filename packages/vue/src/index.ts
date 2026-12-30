import { defineComponent, getCurrentInstance, h, onBeforeUnmount, onMounted, onUpdated, ref, useAttrs, watch } from "vue";
import type { App, PropType } from "vue";
import { createField, destroyForm, readForm, renderForm } from "@octolo/js-dynamic-form";
import type { FieldConfig, FieldInstance, FormConfig, FormOptions, FormValue, FormValues } from "@octolo/js-dynamic-form";
import { createTooltipPlugin } from "@octolo/js-overlay-vue";

const tooltipApps = new WeakSet<App>();

function installOverlayTooltips(): void {
  const app = getCurrentInstance()?.appContext.app;
  if (!app || tooltipApps.has(app)) return;
  app.use(createTooltipPlugin());
  tooltipApps.add(app);
}

export const DynamicForm = defineComponent({
  name: "DynamicForm",
  props: {
    config: { type: Object as PropType<FormConfig>, required: true },
    options: { type: Object as PropType<FormOptions>, required: false }
  },
  emits: {
    change: (_values: FormValues) => true,
    submit: (_values: FormValues, _event: SubmitEvent) => true
  },
  setup(props, { emit }) {
    const host = ref<HTMLElement | null>(null);
    let form: HTMLFormElement | null = null;

    function onEdit(): void {
      if (form) emit("change", readForm(form));
    }

    function onSubmit(event: Event): void {
      if (!(event instanceof SubmitEvent) || !form) return;
      event.preventDefault();
      emit("submit", readForm(form), event);
    }

    function release(): void {
      if (!form) return;
      form.removeEventListener("input", onEdit);
      form.removeEventListener("change", onEdit);
      form.removeEventListener("click", onEdit);
      form.removeEventListener("submit", onSubmit);
      const current = form;
      form = null;
      destroyForm(current);
    }

    function mount(): void {
      if (!host.value) return;
      installOverlayTooltips();
      release();
      form = props.options
        ? renderForm(host.value, props.config, props.options)
        : renderForm(host.value, props.config);
      form.addEventListener("input", onEdit);
      form.addEventListener("change", onEdit);
      form.addEventListener("click", onEdit);
      form.addEventListener("submit", onSubmit);
    }

    onMounted(mount);
    watch(() => props.config, mount);
    watch(() => props.options, mount);
    onBeforeUnmount(release);

    return () => h("div", { ref: host });
  }
});

const fieldTypes = new Set([
  "text", "email", "search", "tel", "url", "password", "number", "range", "date",
  "datetime-local", "month", "week", "time", "date-range", "time-range",
  "datetime-range", "calendar", "timezone", "language", "color", "file", "hidden", "radio", "checkbox", "select",
  "selectapi", "address", "textarea", "button", "submit", "reset", "trigger", "image"
]);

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

export const DynamicField = defineComponent({
  name: "DynamicField",
  inheritAttrs: false,
  props: {
    field: { type: Object as PropType<FieldConfig>, required: false },
    formOptions: { type: Object as PropType<FormOptions>, required: false }
  },
  emits: {
    change: (_value: FormValue) => true
  },
  setup(props, { emit }) {
    const host = ref<HTMLElement | null>(null);
    const attributes = useAttrs();
    let instance: FieldInstance | null = null;
    let renderedField: FieldConfig | null = null;
    let renderedOptions: FormOptions | undefined;

    function onEdit(): void {
      if (!instance) return;
      const name = instance.control?.name;
      if (!name) return;
      const values = readForm(instance.element);
      emit("change", values[name] ?? null);
    }

    function release(): void {
      if (!instance) return;
      instance.element.removeEventListener("input", onEdit);
      instance.element.removeEventListener("change", onEdit);
      instance.destroy();
      instance = null;
    }

    function refresh(): void {
      if (!host.value) return;
      installOverlayTooltips();
      const field = resolveField(props.field, attributes);
      if (sameConfig(renderedField, field) && renderedOptions === props.formOptions) return;
      release();
      instance = createField(field, props.formOptions);
      instance.mount(host.value);
      instance.element.addEventListener("input", onEdit);
      instance.element.addEventListener("change", onEdit);
      renderedField = field;
      renderedOptions = props.formOptions;
    }

    onMounted(refresh);
    onUpdated(refresh);
    watch(() => props.field, refresh);
    watch(() => props.formOptions, refresh);
    onBeforeUnmount(release);

    return () => h("div", { ref: host });
  }
});
