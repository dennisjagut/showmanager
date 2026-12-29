"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { startTransition, useId, useOptimistic } from "react";
import { Icon } from "@/components/ui/Icon";
import { toggleProject } from "@/features/todos/actions";
import type { TodoProject } from "@/lib/api/types";
import { cn } from "@/lib/cn";

const ICON_LINK =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 pointer-coarse:h-11 pointer-coarse:w-11";

// A project with its to-dos under it. A tap on the name collapses it, which is saved in a cookie in the background.
export function ProjectSection({
  project,
  count,
  collapsed,
  children,
}: {
  project: TodoProject;
  count: number;
  collapsed: boolean;
  children: React.ReactNode;
}) {
  const t = useTranslations("todoProjects");
  const listId = useId();
  const [isCollapsed, collapseNow] = useOptimistic(collapsed);

  function toggle() {
    startTransition(async () => {
      collapseNow(!isCollapsed);
      await toggleProject(project.id);
    });
  }

  return (
    <section>
      <div className="flex items-center border-b border-zinc-300 dark:border-zinc-700">
        <h2 className="min-w-0 flex-1">
          <button
            type="button"
            onClick={toggle}
            aria-expanded={!isCollapsed}
            aria-controls={listId}
            className="flex min-h-9 w-full items-center pr-2 text-left text-sm font-semibold pointer-coarse:min-h-11"
          >
            <span className="flex w-9 shrink-0 justify-center text-zinc-500 pointer-coarse:w-11">
              <Icon
                name="right"
                className={cn(
                  "h-4 w-4 transition-transform motion-reduce:transition-none",
                  !isCollapsed && "rotate-90",
                )}
              />
            </span>
            <span className="min-w-0 break-words">{project.name}</span>
            <span className="ml-2 font-normal text-zinc-500 tabular-nums">{count}</span>
          </button>
        </h2>
        <Link
          href={`/todos/projects/${project.id}`}
          aria-label={t("editLabel", { name: project.name })}
          title={t("editLabel", { name: project.name })}
          className={ICON_LINK}
        >
          <Icon name="pencil" className="h-4 w-4" />
        </Link>
        <Link
          href={`/todos/new?project=${project.id}`}
          aria-label={t("addTodo", { name: project.name })}
          title={t("addTodo", { name: project.name })}
          className={ICON_LINK}
        >
          <Icon name="plus" className="h-4 w-4" />
        </Link>
      </div>
      <div id={listId} hidden={isCollapsed} className="pt-1">
        {children}
      </div>
    </section>
  );
}
