"use client";

import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useMediaQuery } from "@/lib/use-media-query";
import { Drawer } from "./Drawer";
import { Field } from "./Field";
import { Icon } from "./Icon";

export type SelectOption = {
  id: string;
  name: string;
  // Second line in the list, also found by the search
  sub?: string;
  icon?: string;
};
export type SelectGroup = { title?: string; options: SelectOption[] };

// Creating a missing entry right in the list: `form` replaces the list until it calls onCreated or onCancel
export type SelectCreate = {
  label: (search: string) => string;
  form: (search: string, onCreated: (id: string) => void, onCancel: () => void) => React.ReactNode;
};

type ListProps = {
  label: string;
  groups: SelectGroup[];
  // IDs in the order they were picked
  selected: string[];
  onToggle: (id: string) => void;
  onCreated: (id: string) => void;
  searchPlaceholder: string;
  emptyText: string;
  create?: SelectCreate;
};

/**
 * Select field with a search, for one or several entries. The chosen ones are shown in the field, each with a ✕. The
 * list opens below the field, on the phone as a sheet from the bottom. With `single`, picking another one replaces it.
 */
export function MultiSelect({
  label,
  changed,
  chosen,
  single = false,
  onChange,
  ...list
}: Omit<ListProps, "selected" | "onToggle" | "onCreated"> & {
  changed?: boolean;
  // In the order they were picked
  chosen: SelectOption[];
  single?: boolean;
  onChange: (ids: string[]) => void;
}) {
  const t = useTranslations("select");
  const tc = useTranslations("common");
  const [open, setOpen] = useState(false);
  const phone = useMediaQuery("(width < 48rem)");
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const selected = chosen.map((o) => o.id);
  const below = open && !phone;

  useEffect(() => {
    if (!below) return;
    popup.current?.scrollIntoView({ block: "nearest" });
    const onPointerDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [below]);

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  function pick(ids: string[]) {
    onChange(ids);
    if (single) close();
  }

  function toggle(id: string) {
    if (selected.includes(id)) pick(selected.filter((x) => x !== id));
    else pick(single ? [id] : [...selected, id]);
  }

  const panel = (
    <OptionList
      {...list}
      label={label}
      selected={selected}
      onToggle={toggle}
      onCreated={(id) => pick(single ? [id] : [...selected, id])}
    />
  );

  return (
    <Field as="div" label={label} changed={changed}>
      <div
        ref={root}
        className="relative"
        onBlur={(e) => {
          // Tabbing on to the next field closes the list
          if (below && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && below) close();
        }}
      >
        <div className="flex input flex-wrap items-center gap-1.5 p-1 focus-within:border-brand-500">
          {chosen.map((o) => (
            <span
              key={o.id}
              className="flex max-w-full items-center rounded bg-brand-50 pl-2 text-brand-800 dark:bg-brand-950 dark:text-brand-200"
            >
              <span className="truncate">{o.name}</span>
              <button
                type="button"
                onClick={() => onChange(selected.filter((id) => id !== o.id))}
                aria-label={tc("remove", { name: o.name })}
                title={tc("remove", { name: o.name })}
                className="flex items-center justify-center rounded p-1.5 hover:bg-brand-100 dark:hover:bg-brand-900 pointer-coarse:min-h-11 pointer-coarse:min-w-11"
              >
                <Icon name="cross" className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
          <button
            ref={trigger}
            type="button"
            onClick={() => setOpen(!open)}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-label={`${label}: ${t("choose")}`}
            className="flex min-w-28 flex-1 items-center justify-between gap-2 rounded px-2 py-1 text-left text-zinc-500 outline-none pointer-coarse:min-h-11"
          >
            {t(chosen.length === 0 ? "choose" : single ? "change" : "more")}
            <Icon name="right" className="h-4 w-4 rotate-90" />
          </button>
        </div>

        {below && (
          <div
            ref={popup}
            role="dialog"
            aria-label={label}
            className="absolute inset-x-0 top-full z-30 mt-1 scroll-mb-24 rounded-lg border border-zinc-200 bg-white p-3 shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
          >
            {panel}
          </div>
        )}
        {phone && (
          <Drawer
            open={open}
            onClose={() => setOpen(false)}
            title={label}
            footer={
              <button type="button" onClick={close} className="btn-primary w-full pointer-coarse:min-h-11">
                {tc("done")}
              </button>
            }
          >
            {open && panel}
          </Drawer>
        )}
      </div>
    </Field>
  );
}

// Search and list. The focus stays in the search: arrow keys move through the list, Enter picks.
function OptionList({ label, groups, selected, onToggle, onCreated, searchPlaceholder, emptyText, create }: ListProps) {
  const t = useTranslations("select");
  const id = useId();
  const [search, setSearch] = useState("");
  const [active, setActive] = useState(0);
  // Name to start with while the form for a new entry is open
  const [newName, setNewName] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);

  const query = search.trim().toLowerCase();
  const shown = groups
    .map((g) => ({ ...g, options: g.options.filter((o) => `${o.name} ${o.sub ?? ""}`.toLowerCase().includes(query)) }))
    .filter((g) => g.options.length > 0);
  const options = shown.flatMap((g) => g.options);
  const optionId = (o: SelectOption | undefined) => (o ? `${id}-${o.id}` : undefined);

  if (create && newName !== null) {
    return create.form(
      newName,
      (created) => {
        setNewName(null);
        setSearch("");
        onCreated(created);
      },
      () => setNewName(null),
    );
  }

  function move(to: number) {
    const next = Math.max(0, Math.min(options.length - 1, to));
    setActive(next);
    list.current?.querySelectorAll('[role="option"]')[next]?.scrollIntoView({ block: "nearest" });
  }

  function toggle(o: SelectOption) {
    onToggle(o.id);
    // Ready for the next name
    if (search) setSearch("");
    setActive(search ? 0 : options.indexOf(o));
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      move(active + (e.key === "ArrowDown" ? 1 : -1));
    } else if (e.key === "Enter") {
      // The field sits inside a form, which Enter must not submit
      e.preventDefault();
      if (options[active]) toggle(options[active]);
      else if (create && search.trim()) setNewName(search.trim());
    }
  }

  return (
    <div className="space-y-2">
      <input
        type="search"
        role="combobox"
        aria-expanded
        aria-controls={id}
        aria-activedescendant={optionId(options[active])}
        aria-autocomplete="list"
        aria-label={t("search", { label })}
        placeholder={searchPlaceholder}
        autoComplete="off"
        autoFocus
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
        className="input py-1.5"
      />
      <div
        ref={list}
        id={id}
        role="listbox"
        aria-label={label}
        aria-multiselectable
        className="-mx-1 space-y-2 md:max-h-64 md:overflow-y-auto md:overscroll-contain"
      >
        {shown.map((g, i) => (
          <div key={g.title ?? i} role="group" aria-label={g.title}>
            {g.title && <div className="px-2 pt-1 pb-0.5 section-title">{g.title}</div>}
            {g.options.map((o) => {
              const checked = selected.includes(o.id);
              return (
                <div
                  key={o.id}
                  id={optionId(o)}
                  role="option"
                  aria-selected={checked}
                  // Keeps the focus in the search
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => toggle(o)}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 pointer-coarse:min-h-11",
                    o === options[active] && "pointer-fine:bg-zinc-100 pointer-fine:dark:bg-zinc-800",
                  )}
                >
                  {o.icon && <span aria-hidden>{o.icon}</span>}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{o.name}</span>
                    {o.sub && <span className="block truncate text-xs text-zinc-500">{o.sub}</span>}
                  </span>
                  {checked && <Icon name="check" className="h-4 w-4 text-brand-700 dark:text-brand-400" />}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {options.length === 0 && <p className="px-1 text-sm text-zinc-500">{query ? t("noResults") : emptyText}</p>}
      {create && (
        <button
          type="button"
          onClick={() => setNewName(search.trim())}
          className="btn-secondary w-full py-1.5 pointer-coarse:min-h-11"
        >
          {create.label(search.trim())}
        </button>
      )}
    </div>
  );
}
