import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/Badge";
import type { Tone } from "@/components/ui/tones";
import { RelativeDay } from "@/features/shows/components/RelativeDay";
import type { TodoDetails } from "@/lib/api/types";
import { formatDate, formatTimestampDate } from "@/lib/dates";

const DUE_TONE: Record<NonNullable<TodoDetails["due"]>, Tone> = {
  overdue: "danger",
  today: "warning",
  soon: "info",
  later: "neutral",
};

// Due date of an open to-do, colored by how urgent it is, or the day a done one was checked off
export function DueDate({ details: { todo, due } }: { details: TodoDetails }) {
  const t = useTranslations("todos");
  const locale = useLocale();
  if (todo.doneAt) return <>{t("done", { date: formatTimestampDate(todo.doneAt, locale) })}</>;
  if (!todo.dueDate || !due) return null;
  return (
    <Badge tone={DUE_TONE[due]}>
      {formatDate(todo.dueDate, locale)} · {due === "overdue" ? t("overdue") : <RelativeDay date={todo.dueDate} />}
    </Badge>
  );
}
