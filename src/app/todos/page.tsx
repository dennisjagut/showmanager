import { cookies } from "next/headers";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/ui/Card";
import { FilterChip } from "@/components/ui/Chip";
import { LoadingLink } from "@/components/ui/LoadingLink";
import { Page, PageHeader } from "@/components/ui/Page";
import { Segmented, segmentClass } from "@/components/ui/Segmented";
import { getPushStatus } from "@/features/push/api";
import { getTodos } from "@/features/todos/api";
import { COLLAPSED_PROJECTS_COOKIE, parseCollapsedProjects } from "@/features/todos/collapsed";
import { ProjectSection } from "@/features/todos/components/ProjectSection";
import { TodoRows } from "@/features/todos/components/TodoRow";
import { linkWith, param, type SearchParams } from "@/lib/search-params";

export const dynamic = "force-dynamic";

export default async function Todos({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const [list, push, store, t, tp] = await Promise.all([
    getTodos(sp),
    getPushStatus(),
    cookies(),
    getTranslations("todos"),
    getTranslations("todoProjects"),
  ]);
  const collapsed = parseCollapsedProjects(store.get(COLLAPSED_PROJECTS_COOKIE)?.value);
  const view = param(sp, "view") === "done" ? "done" : "open";
  const mine = param(sp, "mine") === "1";
  const link = (changes: Record<string, string | null>) => linkWith("/todos", sp, changes);

  return (
    <Page width="medium">
      <PageHeader
        title={t("title")}
        description={t("intro")}
        actions={
          <>
            <Link href="/todos/projects/new" className="btn-secondary pointer-coarse:min-h-11">
              {tp("new")}
            </Link>
            <Link href="/todos/new" className="btn-primary pointer-coarse:min-h-11">
              {t("new")}
            </Link>
          </>
        }
      />

      {!push.active && (
        <p className="text-sm text-zinc-500">
          {t.rich("pushHint", {
            link: (chunks) => (
              <Link href="/account#push" className="link">
                {chunks}
              </Link>
            ),
          })}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <nav aria-label={t("viewLabel")}>
          <Segmented>
            <LoadingLink href={link({ view: null })} className={segmentClass(view === "open")}>
              {t("view.open")} <span className="tabular-nums opacity-60">{list.open}</span>
            </LoadingLink>
            <LoadingLink href={link({ view: "done" })} className={segmentClass(view === "done")}>
              {t("view.done")} <span className="tabular-nums opacity-60">{list.done}</span>
            </LoadingLink>
          </Segmented>
        </nav>
        {/* Clicking it again removes the filter */}
        <FilterChip href={link({ mine: mine ? null : "1" })} active={mine}>
          {t("mine")}
          <span className="font-semibold tabular-nums">{list.mine}</span>
        </FilterChip>
      </div>

      {list.groups.length === 0 ? (
        <EmptyState>{t(`empty.${mine ? "mine" : view}`)}</EmptyState>
      ) : (
        list.groups.map(({ project, rows }) =>
          project ? (
            <ProjectSection
              key={project.id}
              project={project}
              count={rows.length}
              collapsed={collapsed.includes(String(project.id))}
            >
              {rows.length === 0 ? (
                <p className="py-2 pl-9 text-sm text-zinc-500 pointer-coarse:pl-11">{tp("empty")}</p>
              ) : (
                <TodoRows rows={rows} />
              )}
            </ProjectSection>
          ) : (
            <TodoRows key="none" rows={rows} />
          ),
        )
      )}
    </Page>
  );
}
