import {
  activateTriggerField,
  releaseTriggerFields,
  syncTriggerField,
  syncTriggerFields,
  toggleTriggerPreview
} from "./trigger-field.ts";
import {
  addFreeSelectApiTag,
  chooseSelectApi,
  closeSelectApi,
  isTagsWidget,
  openSelectApi,
  querySelectApi,
  removeLastTag,
  removeSelectApiTag,
  syncSelectApi,
  toggleSelectApi
} from "./select-api.ts";
import {
  addRepeatableItem,
  addRepeaterItem,
  moveRepeatableItem,
  moveRepeaterItem,
  normalizeExclusiveService,
  normalizeExclusiveServices,
  removeRepeatableItem,
  removeRepeaterItem
} from "./repeatable.ts";
import { togglePassword } from "./widgets/password.ts";
import { closeTooltips } from "./tooltips.ts";
import { applyValidation, clearEditedFieldError, errorState, validateSubmission } from "./validation.ts";
import { applyVisibility } from "./visibility.ts";
import { applyCheckedCopies, clearFieldElement, syncCopies } from "./write.ts";
import { readFieldElement, syncClearActions } from "./read.ts";
import { panelOwner } from "./panels.ts";
import type { FieldServiceActionDetail } from "./types.ts";

function activateServiceAction(target: Element): boolean {
  const button = target.closest("[data-field-service-action]");
  if (!(button instanceof HTMLButtonElement)) return false;
  if (button.disabled) return true;
  const field = button.closest("[data-field]");
  const action = button.dataset.fieldServiceAction;
  if (!(field instanceof HTMLElement) || !field.dataset.field || !action) {
    throw new TypeError("Service actions require a named field and action");
  }
  const item = button.closest("[data-repeatable-field-item]") ?? field;
  button.dispatchEvent(new CustomEvent<FieldServiceActionDetail>("jdf-service-action", {
    bubbles: true,
    composed: true,
    detail: {
      name: field.dataset.field,
      action,
      value: readFieldElement(item)
    }
  }));
  return true;
}

function onFormSubmit(event: SubmitEvent): void {
  const form = event.currentTarget;
  if (!(form instanceof HTMLFormElement)) return;
  if (validateSubmission(form)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}


function syncEditedControl(target: EventTarget | null): void {
  if (target instanceof HTMLInputElement && target.hasAttribute("data-service-exclusive")) {
    const repeatable = target.closest("[data-repeatable-field]");
    const name = target.dataset.fieldService;
    if (repeatable instanceof HTMLElement && name) normalizeExclusiveService(repeatable, name, target, true);
  }
  if (target instanceof HTMLInputElement && target.hasAttribute("data-trigger-value")) {
    const field = target.closest("[data-trigger-field]");
    if (field instanceof HTMLElement) syncTriggerField(field);
  }
  const search = target instanceof Element ? target.closest("[data-select-api-search]") : null;
  if (!search) return;
  const widget = search.closest("[data-select-api]") ?? ownerOfSelectApiPanel(search);
  querySelectApi(widget instanceof HTMLElement ? widget : null);
}

function ownerOfSelectApiPanel(target: Element): HTMLElement | null {
  const panel = target.closest("[data-select-api-panel]");
  if (!(panel instanceof HTMLElement)) return null;
  const owner = panelOwner(panel);
  return owner ?? null;
}

function eventBelongsToForm(form: HTMLFormElement, target: EventTarget | null): boolean {
  if (!(target instanceof Node)) return false;
  if (form.contains(target)) return true;
  if (!(target instanceof Element)) return false;
  const owner = ownerOfSelectApiPanel(target);
  return Boolean(owner && form.contains(owner));
}

function onFormEdit(event: Event): void {
  const form = event.currentTarget;
  if (!(form instanceof HTMLFormElement) || form.hasAttribute("data-jdf-writing")) return;
  const target = event.target;
  syncEditedControl(target);
  const cleared = target instanceof Element && clearEditedFieldError(form, target);
  if (target instanceof Element) syncCopies(form, target);
  syncClearActions(form);
  applyVisibility(form);
  if (!cleared && !errorState(form).showBuiltIn) return;
  applyValidation(form);
}

function onFormReset(event: Event): void {
  const form = event.currentTarget;
  if (!(form instanceof HTMLFormElement)) return;
  setTimeout(() => {
    for (const repeatable of form.querySelectorAll("[data-repeatable-field]")) {
      if (repeatable instanceof HTMLElement) normalizeExclusiveServices(repeatable, true);
    }
    for (const widget of form.querySelectorAll("[data-select-api]")) {
      if (widget instanceof HTMLElement) syncSelectApi(widget);
    }
    syncTriggerFields(form);
    applyVisibility(form);
    applyCheckedCopies(form);
    syncClearActions(form);
    if (errorState(form).showBuiltIn) applyValidation(form);
  }, 0);
}


function onRenderedClick(event: MouseEvent): void {
  const form = event.currentTarget;
  if (!(form instanceof HTMLFormElement)) return;
  if (event.target instanceof Element && activateServiceAction(event.target)) {
    event.preventDefault();
    return;
  }
  onFormClick(form, event);
}

function tagSearchWidget(event: KeyboardEvent): HTMLElement | null {
  const search = event.target;
  if (!(search instanceof HTMLInputElement) || !search.hasAttribute("data-select-api-search")) return null;
  const widget = search.closest("[data-select-api]");
  return widget instanceof HTMLElement && isTagsWidget(widget) ? widget : null;
}

function onPortaledFormEvent(form: HTMLFormElement, event: Event): void {
  if (!eventBelongsToForm(form, event.target) || (event.target instanceof Node && form.contains(event.target))) {
    return;
  }
  if (event instanceof MouseEvent && event.type === "click") {
    onFormClick(form, event);
    return;
  }
  if (event instanceof KeyboardEvent && event.type === "keydown") {
    const tags = tagSearchWidget(event);
    if (tags && handleTagKey(event, tags)) return;
    if (event.key === "Escape") closeOnEscape(form);
    return;
  }
  if (event.type === "input" || event.type === "change") {
    if (form.hasAttribute("data-jdf-writing")) return;
    syncEditedControl(event.target);
    const cleared = event.target instanceof Element && clearEditedFieldError(form, event.target);
    if (event.target instanceof Element) syncCopies(form, event.target);
    syncClearActions(form);
    applyVisibility(form);
    if (!cleared && !errorState(form).showBuiltIn) return;
    applyValidation(form);
  }
}

function handleTagKey(event: KeyboardEvent, tags: HTMLElement): boolean {
  if (event.key === "Enter" && addFreeSelectApiTag(tags)) {
    event.preventDefault();
    return true;
  }
  if (event.key !== "Backspace" && event.key !== "Delete") return false;
  const search = event.target;
  if (search instanceof HTMLInputElement && search.value === "") removeLastTag(tags);
  return true;
}

function closeOnEscape(form: HTMLFormElement): void {
  for (const widget of form.querySelectorAll("[data-select-api]")) {
    if (widget instanceof HTMLElement) closeSelectApi(widget);
  }
  const active = document.activeElement;
  if (active instanceof HTMLElement && form.contains(active) && active.classList.contains("jdf-tooltip-trigger")) {
    active.blur();
  }
  closeTooltips(form);
}

function onFormKeydown(event: KeyboardEvent): void {
  const form = event.currentTarget;
  if (!(form instanceof HTMLFormElement)) return;
  const tags = tagSearchWidget(event);
  if (tags && handleTagKey(event, tags)) return;
  if (event.key === "Backspace" || event.key !== "Escape") return;
  closeOnEscape(form);
}

function clearClickedField(target: Element): boolean {
  const clear = target.closest("[data-field-clear]");
  if (!(clear instanceof HTMLButtonElement)) return false;
  if (clear.hidden || clear.matches(":disabled")) return true;
  const field = clear.closest("[data-repeatable-field-item], [data-field]");
  if (!(field instanceof HTMLElement)) throw new TypeError("Missing clearable field");
  clearFieldElement(field);
  return true;
}

function selectApiWidget(target: Element): HTMLElement | null {
  const nested = target.closest("[data-select-api]");
  if (nested instanceof HTMLElement) return nested;
  const panel = target.closest("[data-select-api-panel]");
  if (!(panel instanceof HTMLElement)) return null;
  const owner = panelOwner(panel) ?? [...document.querySelectorAll("[data-select-api]")].find(widget =>
    widget instanceof HTMLElement && widget.contains(panel)
  );
  return owner instanceof HTMLElement ? owner : null;
}

function closeOtherSelectApis(form: HTMLFormElement, target: Element): void {
  const clickedWidget = selectApiWidget(target);
  for (const widget of form.querySelectorAll("[data-select-api]")) {
    if (widget !== clickedWidget && widget instanceof HTMLElement) closeSelectApi(widget);
  }
}

function handleSelectApiClick(target: Element, event: MouseEvent): boolean {
  const selectApiRemove = target.closest("[data-select-api-remove]");
  if (selectApiRemove instanceof HTMLElement) {
    event.preventDefault();
    const widget = selectApiRemove.closest("[data-select-api]");
    if (widget instanceof HTMLElement) removeSelectApiTag(widget, selectApiRemove.dataset.selectApiRemove);
    return true;
  }
  const selectApiToggle = target.closest("[data-select-api-toggle]");
  if (selectApiToggle) {
    const widget = selectApiToggle.closest("[data-select-api]");
    if (widget instanceof HTMLElement) toggleSelectApi(widget);
    return true;
  }
  const selectApiOption = target.closest("[data-select-api-option]");
  if (selectApiOption instanceof HTMLElement) {
    const widget = selectApiWidget(selectApiOption);
    if (widget) chooseSelectApi(widget, selectApiOption.dataset.selectApiOption);
    return true;
  }
  const tagsControl = target.closest("[data-tags-control]");
  if (!tagsControl) return false;
  const widget = tagsControl.closest("[data-select-api]");
  if (widget instanceof HTMLElement) openSelectApi(widget);
  return true;
}

function handleRepeatableClick(form: HTMLFormElement, target: Element): boolean {
  const addFieldButton = target.closest("[data-repeatable-field-add]");
  if (addFieldButton instanceof HTMLElement) {
    addRepeatableItem(form, addFieldButton);
    return true;
  }
  const repeatableUp = target.closest("[data-repeatable-field-up]");
  if (repeatableUp instanceof HTMLElement) {
    moveRepeatableItem(form, repeatableUp, -1);
    return true;
  }
  const repeatableDown = target.closest("[data-repeatable-field-down]");
  if (repeatableDown instanceof HTMLElement) {
    moveRepeatableItem(form, repeatableDown, 1);
    return true;
  }
  const removeFieldButton = target.closest("[data-repeatable-field-remove]");
  if (removeFieldButton instanceof HTMLElement) {
    removeRepeatableItem(form, removeFieldButton);
    return true;
  }
  const addButton = target.closest("[data-repeater-add]");
  if (addButton instanceof HTMLElement) {
    addRepeaterItem(form, addButton);
    return true;
  }
  const repeaterUp = target.closest("[data-repeater-up]");
  if (repeaterUp instanceof HTMLElement) {
    moveRepeaterItem(form, repeaterUp, -1);
    return true;
  }
  const repeaterDown = target.closest("[data-repeater-down]");
  if (repeaterDown instanceof HTMLElement) {
    moveRepeaterItem(form, repeaterDown, 1);
    return true;
  }
  const removeButton = target.closest("[data-repeater-remove]");
  if (!(removeButton instanceof HTMLElement)) return false;
  removeRepeaterItem(form, removeButton);
  return true;
}

function onFormClick(form: HTMLFormElement, event: MouseEvent): void {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const tooltipTrigger = target.closest(".jdf-tooltip-trigger");
  if (tooltipTrigger instanceof HTMLButtonElement) {
    event.preventDefault();
    return;
  }
  if (clearClickedField(target)) return;
  closeOtherSelectApis(form, target);
  if (handleSelectApiClick(target, event)) return;
  const triggerMore = target.closest("[data-trigger-more]");
  if (triggerMore instanceof HTMLButtonElement) {
    event.preventDefault();
    toggleTriggerPreview(triggerMore);
    return;
  }
  if (activateTriggerField(target)) return;
  const passwordButton = target.closest("[data-password-toggle]");
  if (passwordButton instanceof HTMLElement) {
    togglePassword(passwordButton);
    return;
  }
  handleRepeatableClick(form, target);
}

export function bindFormEvents(form: HTMLFormElement): () => void {
  const onPortaled = (event: Event) => onPortaledFormEvent(form, event);
  form.addEventListener("click", onRenderedClick);
  form.addEventListener("keydown", onFormKeydown);
  form.addEventListener("submit", onFormSubmit);
  form.addEventListener("input", onFormEdit);
  form.addEventListener("change", onFormEdit);
  form.addEventListener("reset", onFormReset);
  form.ownerDocument.addEventListener("click", onPortaled);
  form.ownerDocument.addEventListener("keydown", onPortaled);
  form.ownerDocument.addEventListener("input", onPortaled);
  form.ownerDocument.addEventListener("change", onPortaled);
  return () => {
    releaseTriggerFields(form);
    form.removeEventListener("click", onRenderedClick);
    form.removeEventListener("keydown", onFormKeydown);
    form.removeEventListener("submit", onFormSubmit);
    form.removeEventListener("input", onFormEdit);
    form.removeEventListener("change", onFormEdit);
    form.removeEventListener("reset", onFormReset);
    form.ownerDocument.removeEventListener("click", onPortaled);
    form.ownerDocument.removeEventListener("keydown", onPortaled);
    form.ownerDocument.removeEventListener("input", onPortaled);
    form.ownerDocument.removeEventListener("change", onPortaled);
  };
}
