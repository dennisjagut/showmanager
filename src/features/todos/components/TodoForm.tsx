import { useLocale, useTranslations } from "next-intl";
import { SelectField, TextAreaField, TextField } from "@/components/ui/Field";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { saveTodo } from "@/features/todos/actions";
import { SUBJECT_ICON, subjectValue, type SubjectRef } from "@/features/todos/subject";
import type { TodoDetails, TodoOptions, TodoSubject } from "@/lib/api/types";
import { formatDate } from "@/lib/dates";

// Form for a new to-do or, with `details`, for an existing one
export function TodoForm({
  options,
  details,
  from,
}: {
  options: TodoOptions;
  details?: TodoDetails;
  // The show or festival whose page opened the form: preselected, and the way back after saving
  from?: SubjectRef | null;
}) {
  const t = useTranslations("todoForm");
  const tt = useTranslations("todos");
  const tc = useTranslations("common");
  const locale = useLocale();

  const todo = details?.todo;
  const current = details?.subject;
  // A show in the past is not among the options anymore, but the to-do stays linked to it
  const missing = current && !options.subjects.some((s) => subjectValue(s) === subjectValue(current));
  const subjects = missing ? [current, ...options.subjects] : options.subjects;
  const selected = current ?? from;
  const label = (s: TodoSubject) =>
    `${SUBJECT_ICON[s.kind]} ${s.date ? `${formatDate(s.date, locale)} · ` : ""}${s.title}`;

  return (
    <form action={saveTodo} className="space-y-4">
      {todo && <input type="hidden" name="id" value={todo.id} />}
      {from && <input type="hidden" name="from" value={subjectValue(from)} />}
      <TextField
        label={t("title")}
        name="title"
        required
        autoFocus={!todo}
        autoComplete="off"
        defaultValue={todo?.title}
        placeholder={t("titlePlaceholder")}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField
          label={t("assignee")}
          hint={t("assigneeHint")}
          name="assigneeId"
          defaultValue={details?.assignee?.id ?? ""}
          options={[
            { value: "", label: t("nobody") },
            ...options.assignees.map((a) => ({ value: a.id, label: a.username })),
          ]}
        />
        <TextField label={t("dueDate")} name="dueDate" type="date" defaultValue={todo?.dueDate ?? ""} />
      </div>
      <SelectField
        label={t("subject")}
        name="subject"
        defaultValue={selected ? subjectValue(selected) : ""}
        options={[
          { value: "", label: t("noSubject") },
          ...subjects.map((s) => ({ value: subjectValue(s), label: label(s) })),
        ]}
      />
      <TextAreaField label={t("notes")} name="notes" defaultValue={todo?.notes ?? ""} />
      <SubmitButton className="btn-primary pointer-coarse:min-h-11">{todo ? tc("save") : tt("create")}</SubmitButton>
    </form>
  );
}
