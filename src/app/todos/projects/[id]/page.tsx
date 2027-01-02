import { getTranslations } from "next-intl/server";
import { DeleteButton } from "@/components/ui/ActionButton";
import { Card } from "@/components/ui/Card";
import { Page, PageHeader } from "@/components/ui/Page";
import { deleteProject } from "@/features/todos/actions";
import { getProject } from "@/features/todos/api";
import { ProjectForm } from "@/features/todos/components/ProjectForm";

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
      <DeleteButton action={deleteProject} id={project.id} confirm={t("deleteConfirm", { name: project.name })}>
        {t("delete")}
      </DeleteButton>
    </Page>
  );
}
