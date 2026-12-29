import { getTranslations } from "next-intl/server";
import { ActionButton } from "@/components/ui/ActionButton";
import { Card } from "@/components/ui/Card";
import { Page, PageHeader } from "@/components/ui/Page";
import { deleteProject } from "@/features/todos/actions";
import { getProject } from "@/features/todos/api";
import { ProjectForm } from "@/features/todos/components/ProjectForm";

export const dynamic = "force-dynamic";

export default async function EditProject({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [project, t, tt] = await Promise.all([
    getProject(id),
    getTranslations("todoProjects"),
    getTranslations("todos"),
  ]);

  return (
    <Page width="narrow">
      <PageHeader back={{ href: "/todos", label: tt("all") }} title={t("editTitle")} />
      <Card>
        <ProjectForm project={project} />
      </Card>
      <ActionButton
        action={deleteProject}
        values={{ id: project.id }}
        confirm={t("deleteConfirm", { name: project.name })}
        formClassName="text-right"
        className="btn-danger text-xs"
      >
        {t("delete")}
      </ActionButton>
    </Page>
  );
}
