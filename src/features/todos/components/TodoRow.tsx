import Link from "next/link";
import { useTranslations } from "next-intl";
import { ActionButton } from "@/components/ui/ActionButton";
import { Icon } from "@/components/ui/Icon";
import { SwipeToDelete } from "@/components/ui/SwipeToDelete";
import { deleteTodoInList, setTodoDone } from "@/features/todos/actions";
import type { TodoDetails } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { DueDate } from "./DueDate";

// One to-do in the list: a box to check it off, title and, if there are any, notes, due date and who does it.
// A tap anywhere else on the row opens it, a swipe to the left deletes it.
function TodoRow({ details }: { details: TodoDetails }) {
  const t = useTranslations("todos");
  const tc = useTranslations("common");
  const { todo, assignee } = details;
  const done = !!todo.doneAt;
  const label = t(done ? "uncheck" : "check", { title: todo.title });

  return (
    <li>
      <SwipeToDelete
        action={deleteTodoInList.bind(null, todo.id)}
        label={t("swipeDelete")}
        name={tc("delete", { name: todo.title })}
      >
        <div className="relative isolate flex items-start rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800/60">
          <ActionButton
            action={setTodoDone}
            values={{ id: todo.id, done: String(!done) }}
            aria-label={label}
            title={label}
            // Above the link, which covers the whole row
            formClassName="relative z-10 shrink-0"
            // The box is small, the area for the thumb is not
            className="group flex h-9 w-9 items-center justify-center pointer-coarse:h-11 pointer-coarse:w-11"
          >
            <span
              className={cn(
                "flex h-4 w-4 items-center justify-center rounded border pointer-coarse:h-5 pointer-coarse:w-5",
                done
                  ? "border-brand-600 bg-brand-600 text-white"
                  : "border-zinc-400 text-transparent group-hover:border-brand-600 group-hover:text-brand-600 dark:border-zinc-500 dark:group-hover:border-brand-400 dark:group-hover:text-brand-400",
              )}
            >
              <Icon name="check" className="h-3 w-3 stroke-3 pointer-coarse:h-3.5 pointer-coarse:w-3.5" />
            </span>
          </ActionButton>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 py-2 pr-2 text-sm pointer-coarse:py-3">
            <Link
              href={`/todos/${todo.id}`}
              draggable={false}
              className={cn(
                "min-w-0 font-medium break-words after:absolute after:inset-0 after:rounded-md",
                done && "text-zinc-500 line-through",
              )}
            >
              {todo.title}
            </Link>
            {todo.notes && (
              <span title={t("hasNotes")} className="text-zinc-400 dark:text-zinc-500">
                <Icon name="note" className="h-3.5 w-3.5" />
                <span className="sr-only">{t("hasNotes")}</span>
              </span>
            )}
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500 empty:hidden">
              <DueDate details={details} />
              {assignee && <span>👤 {assignee.username}</span>}
            </span>
          </div>
        </div>
      </SwipeToDelete>
    </li>
  );
}

export function TodoRows({ rows }: { rows: TodoDetails[] }) {
  return (
    <ul>
      {rows.map((details) => (
        <TodoRow key={details.todo.id} details={details} />
      ))}
    </ul>
  );
}
