import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/Card";
import { Page, PageHeader } from "@/components/ui/Page";
import { getTodo, getTodoOptions } from "@/features/todos/api";
import { TodoForm } from "@/features/todos/components/TodoForm";

export const dynamic = "force-dynamic";

export default async function EditTodo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [details, options, t] = await Promise.all([getTodo(id), getTodoOptions(), getTranslations("todos")]);

  return (
    <Page width="narrow">
      <PageHeader back={{ href: `/todos/${id}`, label: t("back") }} title={t("editTitle")} />
      <Card>
        <TodoForm options={options} details={details} />
      </Card>
    </Page>
  );
}
