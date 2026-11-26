import { useEffect, useRef } from "react";
import type { Ref } from "react";
import { destroyForm, readForm, renderForm } from "@octolo/js-dynamic-form";
import type { FormConfig, FormOptions, FormValues } from "@octolo/js-dynamic-form";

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
