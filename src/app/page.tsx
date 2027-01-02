import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/ui/Card";
import { Page, PageHeader } from "@/components/ui/Page";
import { getAuthStatus } from "@/features/auth/api";
import { getPushStatus } from "@/features/push/api";
import { PushOffCard } from "@/features/push/components/PushOffCard";
import { listShows } from "@/features/shows/api";
import { LaterShows } from "@/features/shows/components/LaterShows";
import { NextShow } from "@/features/shows/components/NextShow";
import { getTodos } from "@/features/todos/api";
import { TodoRows } from "@/features/todos/components/TodoRow";

export const dynamic = "force-dynamic";

// Start page: the next three shows and the open to-dos of whoever is logged in
export default async function Dashboard() {
  const [{ shows }, todos, { user }, push, t, tt] = await Promise.all([
    listShows({}),
    getTodos({ mine: "1" }),
    getAuthStatus(),
    getPushStatus(),
    getTranslations("dashboard"),
    getTranslations("todos"),
  ]);
  const [next, ...later] = shows.filter(({ show }) => show.status !== "cancelled").slice(0, 3);

  return (
    <Page width="medium">
      <PageHeader title={t("title")} />

      {user && <PushOffCard userId={user.id} publicKey={push.publicKey} active={push.active} />}

      <Section title={t("nextShows")} link={{ href: "/shows", label: t("allShows") }}>
        {next ? <NextShow row={next} /> : <EmptyState>{t("noShow")}</EmptyState>}
        <LaterShows rows={later} />
      </Section>

      <Section title={t("myTodos")} count={todos.mine} link={{ href: "/todos", label: t("allTodos") }}>
        {todos.groups.length === 0 ? (
          <EmptyState>{tt("empty.mine")}</EmptyState>
        ) : (
          <div className="space-y-3 card p-2">
            {todos.groups.map(({ project, rows }) => (
              <div key={project?.id ?? "none"}>
                {project && <h3 className="px-2 pt-1 text-sm font-semibold break-words">{project.name}</h3>}
                <TodoRows rows={rows} />
              </div>
            ))}
          </div>
        )}
      </Section>
    </Page>
  );
}

function Section({
  title,
  count,
  link,
  children,
}: {
  title: string;
  count?: number;
  link: { href: string; label: string };
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <h2 className="section-title">
          {title}
          {!!count && <span className="ml-2 font-normal tabular-nums">{count}</span>}
        </h2>
        <Link href={link.href} className="flex items-center text-sm link pointer-coarse:min-h-11">
          {link.label}
        </Link>
      </div>
      {children}
    </section>
  );
}
