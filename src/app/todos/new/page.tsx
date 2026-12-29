import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/Card";
import { Page, PageHeader } from "@/components/ui/Page";
import { getTodoOptions } from "@/features/todos/api";
import { TodoForm } from "@/features/todos/components/TodoForm";
import { param, type SearchParams } from "@/lib/search-params";

export const dynamic = "force-dynamic";

// With ?project=3 that project is preselected
export default async function NewTodo({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const [options, t] = await Promise.all([getTodoOptions(), getTranslations("todos")]);

  return (
    <Page width="narrow">
      <PageHeader back={{ href: "/todos", label: t("all") }} title={t("newTitle")} />
      <Card>
        <TodoForm options={options} projectId={param(sp, "project")} />
      </Card>
    </Page>
  );
}
