import { useTranslations } from "next-intl";
import { SelectField, TextAreaField, TextField } from "@/components/ui/Field";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { saveTodo } from "@/features/todos/actions";
import type { TodoDetails, TodoOptions } from "@/lib/api/types";

// Form for a new to-do or, with `details`, for an existing one
export function TodoForm({
  options,
  details,
  projectId = "",
}: {
  options: TodoOptions;
  details?: TodoDetails;
  // Preselected for a new one
  projectId?: string;
}) {
  const t = useTranslations("todoForm");
  const tt = useTranslations("todos");
  const tc = useTranslations("common");

  const todo = details?.todo;

  return (
    <form action={saveTodo} className="space-y-4">
      {todo && <input type="hidden" name="id" value={todo.id} />}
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
        label={t("project")}
        name="projectId"
        defaultValue={details ? (details.project?.id ?? "") : projectId}
        options={[
          { value: "", label: t("noProject") },
          ...options.projects.map((p) => ({ value: p.id, label: p.name })),
        ]}
      />
      <TextAreaField label={t("notes")} name="notes" defaultValue={todo?.notes ?? ""} />
      <SubmitButton className="btn-primary pointer-coarse:min-h-11">{todo ? tc("save") : tt("create")}</SubmitButton>
    </form>
  );
}
