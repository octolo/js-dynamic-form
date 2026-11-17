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
  normalizeExclusiveService,
  normalizeExclusiveServices,
  removeRepeatableItem,
  removeRepeaterItem,
  togglePassword
} from "./repeatable.ts";
import { closeTooltips, syncTooltipDismiss } from "./tooltips.ts";
import { applyValidation, errorState, validateForm } from "./validation.ts";

function onFormSubmit(event: SubmitEvent): void {
  const form = event.currentTarget;
  if (!(form instanceof HTMLFormElement)) return;
  if (validateForm(form)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}


function onFormEdit(event: Event): void {
  const target = event.target;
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
  if (search) {
    const widget = search.closest("[data-select-api]");
    querySelectApi(widget instanceof HTMLElement ? widget : null);
  }
  const form = event.currentTarget;
  if (!(form instanceof HTMLFormElement) || !errorState(form).showBuiltIn) return;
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
  }, 0);
}


function onRenderedClick(event: MouseEvent): void {
  const form = event.currentTarget;
  if (!(form instanceof HTMLFormElement)) return;
  onFormClick(form, event);
}

function tagSearchWidget(event: KeyboardEvent): HTMLElement | null {
  const search = event.target;
  if (!(search instanceof HTMLInputElement) || !search.hasAttribute("data-select-api-search")) return null;
  const widget = search.closest("[data-select-api]");
  return widget instanceof HTMLElement && isTagsWidget(widget) ? widget : null;
}

function onFormKeydown(event: KeyboardEvent): void {
  const form = event.currentTarget;
  if (!(form instanceof HTMLFormElement)) return;
  const tags = tagSearchWidget(event);
  if (event.key === "Enter" && tags && addFreeSelectApiTag(tags)) {
    event.preventDefault();
    return;
  }
  if ((event.key === "Backspace" || event.key === "Delete") && tags) {
    const search = event.target;
    if (search instanceof HTMLInputElement && search.value === "") removeLastTag(tags);
    return;
  }
  if (event.key === "Backspace") return;
  if (event.key !== "Escape") return;
  for (const widget of form.querySelectorAll("[data-select-api]")) {
    if (widget instanceof HTMLElement) closeSelectApi(widget);
  }
  const active = document.activeElement;
  if (active instanceof HTMLElement && form.contains(active) && active.classList.contains("jdf-tooltip-trigger")) {
    active.blur();
  }
  closeTooltips(form);
  syncTooltipDismiss();
}

function onFormClick(form: HTMLFormElement, event: MouseEvent): void {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const tooltipTrigger = target.closest(".jdf-tooltip-trigger");
  if (tooltipTrigger instanceof HTMLButtonElement) {
    event.preventDefault();
    const open = tooltipTrigger.getAttribute("aria-expanded") === "true";
    closeTooltips(form);
    if (!open) tooltipTrigger.setAttribute("aria-expanded", "true");
    syncTooltipDismiss();
    return;
  }
  closeTooltips(form);
  syncTooltipDismiss();
  const clickedWidget = target.closest("[data-select-api]");
  for (const widget of form.querySelectorAll("[data-select-api]")) {
    if (widget !== clickedWidget && widget instanceof HTMLElement) closeSelectApi(widget);
  }
  const selectApiRemove = target.closest("[data-select-api-remove]");
  if (selectApiRemove instanceof HTMLElement) {
    event.preventDefault();
    const widget = selectApiRemove.closest("[data-select-api]");
    if (widget instanceof HTMLElement) removeSelectApiTag(widget, selectApiRemove.dataset.selectApiRemove);
    return;
  }
  const selectApiToggle = target.closest("[data-select-api-toggle]");
  if (selectApiToggle) {
    const widget = selectApiToggle.closest("[data-select-api]");
    if (widget instanceof HTMLElement) toggleSelectApi(widget);
    return;
  }
  const selectApiOption = target.closest("[data-select-api-option]");
  if (selectApiOption instanceof HTMLElement) {
    const widget = selectApiOption.closest("[data-select-api]");
    if (widget instanceof HTMLElement) chooseSelectApi(widget, selectApiOption.dataset.selectApiOption);
    return;
  }
  const tagsControl = target.closest("[data-tags-control]");
  if (tagsControl) {
    const widget = tagsControl.closest("[data-select-api]");
    if (widget instanceof HTMLElement) openSelectApi(widget);
    return;
  }
  const triggerMore = target.closest("[data-trigger-more]");
  if (triggerMore instanceof HTMLButtonElement) {
    event.preventDefault();
    toggleTriggerPreview(triggerMore);
    return;
  }
  if (activateTriggerField(target)) return;
  const passwordButton = target.closest("[data-password-toggle]");
  if (passwordButton instanceof HTMLElement) return togglePassword(passwordButton);
  const addFieldButton = target.closest("[data-repeatable-field-add]");
  if (addFieldButton instanceof HTMLElement) return addRepeatableItem(form, addFieldButton);
  const removeFieldButton = target.closest("[data-repeatable-field-remove]");
  if (removeFieldButton instanceof HTMLElement) return removeRepeatableItem(form, removeFieldButton);
  const addButton = target.closest("[data-repeater-add]");
  if (addButton instanceof HTMLElement) return addRepeaterItem(form, addButton);
  const removeButton = target.closest("[data-repeater-remove]");
  if (removeButton instanceof HTMLElement) removeRepeaterItem(form, removeButton);
}

export function bindFormEvents(form: HTMLFormElement): () => void {
  form.addEventListener("click", onRenderedClick);
  form.addEventListener("keydown", onFormKeydown);
  form.addEventListener("submit", onFormSubmit);
  form.addEventListener("input", onFormEdit);
  form.addEventListener("change", onFormEdit);
  form.addEventListener("reset", onFormReset);
  return () => {
    releaseTriggerFields(form);
    form.removeEventListener("click", onRenderedClick);
    form.removeEventListener("keydown", onFormKeydown);
    form.removeEventListener("submit", onFormSubmit);
    form.removeEventListener("input", onFormEdit);
    form.removeEventListener("change", onFormEdit);
    form.removeEventListener("reset", onFormReset);
  };
}
