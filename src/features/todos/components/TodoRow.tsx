import Link from "next/link";
import { useTranslations } from "next-intl";
import { ActionButton } from "@/components/ui/ActionButton";
import { Icon } from "@/components/ui/Icon";
import { setTodoDone } from "@/features/todos/actions";
import { SUBJECT_ICON, subjectHref } from "@/features/todos/subject";
import type { TodoDetails } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { DueDate } from "./DueDate";

// One to-do in a list: a round button to check it off, title, due date, who does it and what it is about
export function TodoRow({ details, showSubject = true }: { details: TodoDetails; showSubject?: boolean }) {
  const t = useTranslations("todos");
  const { todo, assignee, subject } = details;
  const done = !!todo.doneAt;
  const label = t(done ? "uncheck" : "check", { title: todo.title });

  return (
    <li className="flex items-start gap-1 py-1.5 pr-4 pl-1.5">
      <ActionButton
        action={setTodoDone}
        values={{ id: todo.id, done: String(!done) }}
        aria-label={label}
        title={label}
        formClassName="shrink-0"
        // The circle is small, the area for the thumb is not
        className="group flex h-11 w-11 items-center justify-center rounded-full"
      >
        <span
          className={cn(
            "flex h-6 w-6 items-center justify-center rounded-full border-2",
            done
              ? "border-emerald-600 bg-emerald-600 text-white"
              : "border-zinc-400 text-transparent group-hover:border-emerald-600 group-hover:text-emerald-600 dark:border-zinc-500",
          )}
        >
          <Icon name="check" className="h-4 w-4" />
        </span>
      </ActionButton>
      <div className="min-w-0 flex-1 space-y-1 py-2.5 text-sm">
        <Link
          href={`/todos/${todo.id}`}
          className={cn("font-medium break-words hover:underline", done && "text-zinc-500 line-through")}
        >
          {todo.title}
        </Link>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
          <DueDate details={details} />
          <span>👤 {assignee?.username ?? t("everybody")}</span>
          {showSubject && subject && (
            <Link href={subjectHref(subject)} className="link">
              {SUBJECT_ICON[subject.kind]} {subject.title}
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}

export function TodoRows({ rows, showSubject }: { rows: TodoDetails[]; showSubject?: boolean }) {
  return (
    <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
      {rows.map((details) => (
        <TodoRow key={details.todo.id} details={details} showSubject={showSubject} />
      ))}
    </ul>
  );
}
