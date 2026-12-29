import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ActionButton } from "@/components/ui/ActionButton";
import { Card } from "@/components/ui/Card";
import { Facts } from "@/components/ui/Facts";
import { Notice } from "@/components/ui/Notice";
import { Page, PageHeader } from "@/components/ui/Page";
import { deleteTodo, setTodoDone } from "@/features/todos/actions";
import { getTodo } from "@/features/todos/api";
import { DueDate } from "@/features/todos/components/DueDate";
import { SUBJECT_ICON, subjectHref } from "@/features/todos/subject";
import { param, type SearchParams } from "@/lib/search-params";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
};

// A tap on a notification opens this page
export default async function TodoPage({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const [details, t, tf, tc] = await Promise.all([
    getTodo(id),
    getTranslations("todos"),
    getTranslations("todoForm"),
    getTranslations("common"),
  ]);
  const { todo, assignee, subject } = details;
  const done = !!todo.doneAt;

  return (
    <Page width="narrow">
      <PageHeader
        back={{ href: "/todos", label: t("all") }}
        title={todo.title}
        description={
          <div className="mt-1">
            <DueDate details={details} />
          </div>
        }
        actions={
          <>
            {param(sp, "saved") && <Notice>{tc("saved")}</Notice>}
            <Link href={`/todos/${todo.id}/edit`} className="btn-secondary pointer-coarse:min-h-11">
              {tc("edit")}
            </Link>
            <ActionButton
              action={setTodoDone}
              values={{ id: todo.id, done: String(!done) }}
              className={`${done ? "btn-secondary" : "btn-primary"} pointer-coarse:min-h-11`}
            >
              {t(done ? "reopen" : "markDone")}
            </ActionButton>
          </>
        }
      />
      <Card>
        <Facts
          items={[
            { label: tf("assignee"), value: assignee?.username ?? t("everybody") },
            {
              label: tf("subject"),
              value: subject && (
                <Link href={subjectHref(subject)} className="link">
                  {SUBJECT_ICON[subject.kind]} {subject.title}
                </Link>
              ),
            },
            { label: tf("notes"), value: todo.notes && <span className="whitespace-pre-line">{todo.notes}</span> },
          ]}
        />
      </Card>
      <ActionButton
        action={deleteTodo}
        values={{ id: todo.id }}
        confirm={t("deleteConfirm", { title: todo.title })}
        formClassName="text-right"
        className="btn-danger text-xs"
      >
        {t("delete")}
      </ActionButton>
    </Page>
  );
}
