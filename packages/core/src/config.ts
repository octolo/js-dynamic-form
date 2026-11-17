import type { FormMessages, FormOptions, FormTemplates, FormWidget } from "./types.ts";
import { assignMessages } from "./messages.ts";

export let globalTemplates: FormTemplates = {};
export let globalMessages: Partial<FormMessages> = {};
export let globalWidgets: Record<string, FormWidget> = {};

/**
 * Configure templates and validation messages used by every form.
 * Calling it again merges templates and messages.
 * A template is a function receiving a render context and returning HTML.
 */
export function configureForm({ templates = {}, messages = {}, widgets = {} }: FormOptions = {}): void {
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
}

/** Restore the built-in templates and validation messages. */
export function resetFormConfiguration(): void {
  globalTemplates = {};
  globalMessages = {};
  globalWidgets = {};
}
