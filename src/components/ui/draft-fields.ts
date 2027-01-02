// Helpers for the drafts of useDraft that keep the text fields of an entity as strings under `fields`, and for the
// rows of a draft that are not saved yet.

type FieldsDraft<F extends string> = { fields: Record<F, string> };

// The fields of an entity as the text of their inputs, empty for what is not set
export function fieldsFrom<F extends string>(
  names: readonly F[],
  entity: Partial<Record<F, string | number | null>> | undefined,
): Record<F, string> {
  return Object.fromEntries(names.map((k) => [k, String(entity?.[k] ?? "")])) as Record<F, string>;
}

// Whether a field differs from the saved one; spaces around the text are dropped when saving and do not count
export function isFieldChanged<F extends string>(draft: FieldsDraft<F>, saved: FieldsDraft<F>, field: F): boolean {
  return draft.fields[field].trim() !== saved.fields[field];
}

/** What binds an input, text area or select to `draft.fields[name]`, with the mark for a changed value */
export function fieldProps<F extends string, T extends FieldsDraft<F>>(
  { draft, saved, update }: { draft: T; saved: T; update: (next: T) => void },
  name: F,
) {
  return {
    name,
    value: draft.fields[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      update({ ...draft, fields: { ...draft.fields, [name]: e.target.value } }),
    changed: isFieldChanged(draft, saved, name),
  };
}

let counter = 0;
// Key for a row that is only created when saving and so has no ID yet
export function newKey(): string {
  counter += 1;
  return `new-${counter}`;
}
