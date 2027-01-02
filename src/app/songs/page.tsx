import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/Card";
import { FilterChip } from "@/components/ui/Chip";
import { Page, PageHeader } from "@/components/ui/Page";
import { getSongs } from "@/features/songs/api";
import { SONG_STATUS_TONE } from "@/features/songs/status";
import { formatTimestampDate } from "@/lib/dates";
import { param, type SearchParams } from "@/lib/search-params";

export const dynamic = "force-dynamic";

export default async function Songs({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const [list, locale, t, ts] = await Promise.all([
    getSongs(sp),
    getLocale(),
    getTranslations("songs"),
    getTranslations("songStatus"),
  ]);
  const active = list.counts.find((c) => c.status === param(sp, "status"))?.status;

  return (
    <Page width="medium">
      <PageHeader
        title={t("title")}
        description={t("intro")}
        actions={
          <Link href="/songs/new" className="btn-primary pointer-coarse:min-h-11">
            {t("new")}
          </Link>
        }
      />

      {list.total > 0 && (
        <nav aria-label={t("filterLabel")} className="flex flex-wrap gap-2">
          <FilterChip href="/songs" active={!active}>
            {t("allStatuses")}
            <span className="font-semibold tabular-nums">{list.total}</span>
          </FilterChip>
          {list.counts.map(({ status, count }) => (
            // Clicking it again removes the filter
            <FilterChip
              key={status}
              href={status === active ? "/songs" : `/songs?status=${status}`}
              tone={SONG_STATUS_TONE[status]}
              active={status === active}
              dimmed={!!active}
            >
              {ts(status)}
              <span className="font-semibold tabular-nums">{count}</span>
            </FilterChip>
          ))}
        </nav>
      )}

      {list.rows.length === 0 ? (
        <EmptyState>{t(active ? "emptyStatus" : "empty")}</EmptyState>
      ) : (
        <ul className="space-y-2">
          {list.rows.map(({ song, revisions, openComments }) => (
            <li key={song.id}>
              <Link
                href={`/songs/${song.id}`}
                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 card py-3 transition hover:border-zinc-300 dark:hover:border-zinc-700"
              >
                <span className="min-w-0">
                  <span className="block font-medium break-words">{song.title}</span>
                  <span className="block text-xs text-zinc-500">
                    {[
                      t("revisions", { count: revisions }),
                      openComments > 0 && t("openComments", { count: openComments }),
                      t("updated", { date: formatTimestampDate(song.lastModifiedDate, locale) }),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <Badge tone={SONG_STATUS_TONE[song.status]}>{ts(song.status)}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
