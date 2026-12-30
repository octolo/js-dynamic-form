import { closePanel, destroyPanel, mountPanel, openPanel, panelPopover } from "../panels.ts";
import { escapeHtml } from "../text.ts";

/** From this number of choices, the menu has a search box. */
const SEARCH_FROM = 8;

export interface PickerOptions<Item> {
  /** Prefix of the classes and data attributes of this picker, for example "phone". */
  name: string;
  root: HTMLElement;
  toggle: HTMLButtonElement;
  title: string;
  items: readonly Item[];
  matches(item: Item, query: string): boolean;
  isSelected(item: Item): boolean;
  paint(option: HTMLElement, item: Item): void;
  choose(item: Item): void;
}

export interface Picker {
  close(): void;
  destroy(): void;
}

export function pickerId(name: string): string {
  return `jdf-${name}-${Math.random().toString(36).slice(2, 8)}`;
}

/** The menu that `mountPicker` drives: a search box and a list. */
export function pickerMenu(name: string, listId: string, searchLabel: string, placeholder = searchLabel): string {
  return `<span class="jdf-picker-menu jdf-${name}-menu" data-${name}-menu hidden><input type="search" class="jdf-picker-search jdf-${name}-search" data-widget-ui data-${name}-search autocomplete="off" aria-label="${escapeHtml(searchLabel)}" aria-autocomplete="list" aria-controls="${listId}" aria-expanded="false" placeholder="${escapeHtml(placeholder)}"><span class="jdf-picker-list jdf-${name}-list" id="${listId}" role="listbox" tabindex="-1" data-${name}-list></span></span>`;
}

/** Opens a list under a button, filters it and returns the chosen item. Knows nothing about what it lists. */
export function mountPicker<Item>(options: PickerOptions<Item>): Picker {
  const { name, root, toggle, items } = options;
  const menu = root.querySelector(`[data-${name}-menu]`);
  const search = root.querySelector(`[data-${name}-search]`);
  const list = root.querySelector(`[data-${name}-list]`);
  if (!(menu instanceof HTMLElement) || !(search instanceof HTMLInputElement) || !(list instanceof HTMLElement)) {
    throw new TypeError(`The ${name} picker is missing its menu`);
  }
  const searchable = items.length >= SEARCH_FROM;
  // The focus stays here while the arrows move through the list.
  const focused = searchable ? search : list;
  let shown: { item: Item; option: HTMLElement }[] = [];
  let active = -1;

  search.hidden = !searchable;
  list.setAttribute("aria-label", options.title);
  mountPanel(menu, options.title, root, toggle);

  const highlight = (index: number) => {
    if (active >= 0) delete shown[active]?.option.dataset.active;
    active = shown.length ? (index + shown.length) % shown.length : -1;
    const option = shown[active]?.option;
    if (!option) {
      focused.removeAttribute("aria-activedescendant");
      return;
    }
    option.dataset.active = "true";
    focused.setAttribute("aria-activedescendant", option.id);
    option.scrollIntoView({ block: "nearest" });
  };

  const renderList = (query: string) => {
    active = -1;
    shown = items.filter(item => options.matches(item, query)).map((item, index) => {
      const option = document.createElement("button");
      option.type = "button";
      option.tabIndex = -1;
      option.className = `jdf-picker-option jdf-${name}-option`;
      option.id = `${list.id}-${index}`;
      option.setAttribute("role", "option");
      if (options.isSelected(item)) option.setAttribute("aria-selected", "true");
      options.paint(option, item);
      return { item, option };
    });
    list.replaceChildren(...shown.map(({ option }) => option));
  };

  const setExpanded = (expanded: boolean) => {
    toggle.setAttribute("aria-expanded", String(expanded));
    search.setAttribute("aria-expanded", String(expanded));
  };

  const close = () => {
    closePanel(menu);
    setExpanded(false);
    shown = [];
    list.replaceChildren();
    highlight(-1);
  };

  const isOpen = () => panelPopover(menu)?.isOpen() ?? false;

  const open = () => {
    if (toggle.disabled) return;
    openPanel(menu);
    setExpanded(true);
    search.value = "";
    renderList("");
    highlight(Math.max(0, items.findIndex(options.isSelected)));
    focused.focus();
  };

  const choose = (item: Item) => {
    close();
    options.choose(item);
  };

  const onToggle = () => {
    if (isOpen()) close();
    else open();
  };
  const onToggleKey = (event: KeyboardEvent) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    if (!isOpen()) open();
  };
  const onSearch = () => {
    renderList(search.value);
    highlight(0);
  };
  const onMenuKey = (event: KeyboardEvent) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      highlight(event.key === "ArrowDown" ? active + 1 : active - 1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const current = shown[active];
      if (current) choose(current.item);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
      toggle.focus();
    }
  };
  const onListMouseDown = (event: MouseEvent) => {
    const target = event.target;
    const chosen = target instanceof Node ? shown.find(({ option }) => option.contains(target)) : undefined;
    if (!chosen) return;
    event.preventDefault();
    choose(chosen.item);
  };

  toggle.addEventListener("click", onToggle);
  toggle.addEventListener("keydown", onToggleKey);
  search.addEventListener("input", onSearch);
  menu.addEventListener("keydown", onMenuKey);
  list.addEventListener("mousedown", onListMouseDown);

  return {
    close,
    destroy() {
      toggle.removeEventListener("click", onToggle);
      toggle.removeEventListener("keydown", onToggleKey);
      search.removeEventListener("input", onSearch);
      menu.removeEventListener("keydown", onMenuKey);
      list.removeEventListener("mousedown", onListMouseDown);
      close();
      destroyPanel(menu);
    }
  };
}
