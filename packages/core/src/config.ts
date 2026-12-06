import type { FormLabels, FormMessages, FormOptions, FormTemplates, FormWidget } from "./types.ts";
import { assignLabels } from "./labels.ts";
import { assignMessages } from "./messages.ts";

export let globalTemplates: FormTemplates = {};
export let globalMessages: Partial<FormMessages> = {};
export let globalLabels: Partial<FormLabels> = {};
export let globalWidgets: Record<string, FormWidget> = {};

/**
 * Configure templates, labels and validation messages used by every form.
 * Calling it again merges templates, labels and messages.
 * A template is a function receiving a render context and returning HTML.
 */
export function configureForm({ templates = {}, messages = {}, labels = {}, widgets = {} }: FormOptions = {}): void {
  globalTemplates = {
    ...globalTemplates,
    ...templates,
    fieldTypes: {
      ...(globalTemplates.fieldTypes ?? {}),
      ...(templates.fieldTypes ?? {})
    }
  };
  globalWidgets = { ...globalWidgets, ...widgets };
  assignMessages(globalMessages, messages);
  assignLabels(globalLabels, labels);
}

/** Restore the built-in templates, labels and validation messages. */
export function resetFormConfiguration(): void {
  globalTemplates = {};
  globalMessages = {};
  globalLabels = {};
  globalWidgets = {};
}
