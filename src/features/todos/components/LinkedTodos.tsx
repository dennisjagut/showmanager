import Link from "next/link";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/Card";
import { subjectValue, type SubjectRef } from "@/features/todos/subject";
import type { TodoDetails } from "@/lib/api/types";
import { TodoRows } from "./TodoRow";

// To-dos of a show or festival on its page, with a link to add another one
export function LinkedTodos({ subject, rows }: { subject: SubjectRef; rows: TodoDetails[] }) {
  const t = useTranslations("todos");
  return (
    <Card
      title={t("title")}
      actions={
        <Link href={`/todos/new?for=${subjectValue(subject)}`} className="text-sm link">
          {t("new")}
        </Link>
      }
    >
      {rows.length === 0 ? (
        <p className="text-sm text-zinc-500">{t("linkedEmpty")}</p>
      ) : (
        <div className="-mx-4 -mb-3">
          <TodoRows rows={rows} showSubject={false} />
        </div>
      )}
    </Card>
  );
}
