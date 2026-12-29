import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/Card";
import { Page, PageHeader } from "@/components/ui/Page";
import { ProjectForm } from "@/features/todos/components/ProjectForm";

export default async function NewProject() {
  const [t, tt] = await Promise.all([getTranslations("todoProjects"), getTranslations("todos")]);
  return (
    <Page width="narrow">
      <PageHeader back={{ href: "/todos", label: tt("all") }} title={t("newTitle")} />
      <Card>
        <ProjectForm />
      </Card>
    </Page>
  );
}
