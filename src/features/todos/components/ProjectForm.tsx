import { useTranslations } from "next-intl";
import { TextField } from "@/components/ui/Field";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { saveProject } from "@/features/todos/actions";
import type { TodoProject } from "@/lib/api/types";

// Form for a new project or, with `project`, to rename an existing one
export function ProjectForm({ project }: { project?: TodoProject }) {
  const t = useTranslations("todoProjects");
  const tc = useTranslations("common");
  return (
    <form action={saveProject} className="space-y-4">
      {project && <input type="hidden" name="id" value={project.id} />}
      <TextField
        label={tc("name")}
        name="name"
        required
        autoFocus={!project}
        autoComplete="off"
        defaultValue={project?.name}
        placeholder={t("namePlaceholder")}
      />
      <SubmitButton className="btn-primary pointer-coarse:min-h-11">{project ? tc("save") : t("create")}</SubmitButton>
    </form>
  );
}
