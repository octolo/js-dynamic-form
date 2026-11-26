import { defineComponent, h, onBeforeUnmount, onMounted, ref, watch } from "vue";
import type { PropType } from "vue";
import { destroyForm, readForm, renderForm } from "@octolo/js-dynamic-form";
import type { FormConfig, FormOptions, FormValues } from "@octolo/js-dynamic-form";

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
