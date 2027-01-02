import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ActionButton } from "@/components/ui/ActionButton";
import { Icon } from "@/components/ui/Icon";
import { LoadingLink } from "@/components/ui/LoadingLink";
import { Page, PageHeader } from "@/components/ui/Page";
import { Segmented, segmentClass } from "@/components/ui/Segmented";
import { deleteRevision } from "@/features/songs/actions";
import { getSong } from "@/features/songs/api";
import { downloadUrl } from "@/features/songs/audio-url";
import { OlderComments } from "@/features/songs/components/OlderComments";
import { SongPlayer } from "@/features/songs/components/SongPlayer";
import { SongStatusSelect } from "@/features/songs/components/SongStatusSelect";
import { formatTimestampDate } from "@/lib/dates";
import { param, type SearchParams } from "@/lib/search-params";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
};

// Shows the latest revision, or the one with the number in ?rev=2. With &t=83 it starts at that second.
export default async function SongPage({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const [{ song, revisions }, locale, t, ts, tc] = await Promise.all([
    getSong(id),
    getLocale(),
    getTranslations("song"),
    getTranslations("songs"),
    getTranslations("common"),
  ]);
  const details = revisions.find((r) => String(r.revision.number) === param(sp, "rev")) ?? revisions[0];
  const { revision, uploader } = details;
  const start = /^\d+$/.test(param(sp, "t")) ? Number(param(sp, "t")) : 0;
  const date = formatTimestampDate(revision.createdDate, locale);

  return (
    <Page width="medium">
      <PageHeader
        back={{ href: "/songs", label: ts("all") }}
        title={song.title}
        actions={
          <>
            <SongStatusSelect song={song} />
            <Link href={`/songs/${song.id}/edit`} className="btn-secondary pointer-coarse:min-h-11">
              {tc("edit")}
            </Link>
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label={t("revisionLabel")}>
          <Segmented className="flex-wrap">
            {revisions.map(({ revision: r }) => (
              <LoadingLink
                key={r.id}
                href={`/songs/${song.id}?rev=${r.number}`}
                aria-current={r.id === revision.id ? "true" : undefined}
                className={segmentClass(r.id === revision.id)}
              >
                {t("revision", { number: r.number })}
              </LoadingLink>
            ))}
          </Segmented>
        </nav>
        <div className="flex flex-wrap gap-2">
          {revisions.length > 1 && (
            <Link href={`/songs/${song.id}/compare`} className="btn-secondary pointer-coarse:min-h-11">
              {t("compare")}
            </Link>
          )}
          <Link href={`/songs/${song.id}/revisions/new`} className="btn-primary pointer-coarse:min-h-11">
            {t("newRevision")}
          </Link>
        </div>
      </div>

      <SongPlayer key={`${revision.id}-${start}`} details={details} startAt={start}>
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-t border-zinc-200 pt-3 text-xs text-zinc-500 dark:border-zinc-800">
          <div className="min-w-0 space-y-0.5">
            {revision.note && <p className="text-sm break-words text-zinc-900 dark:text-zinc-100">{revision.note}</p>}
            <p className="break-words">
              {uploader
                ? t("uploadedBy", { fileName: revision.fileName, date, name: uploader })
                : t("uploaded", { fileName: revision.fileName, date })}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <a href={downloadUrl(revision.id)} className="inline-flex items-center gap-1 link pointer-coarse:min-h-11">
              <Icon name="download" className="h-4 w-4" />
              {t("download")}
            </a>
            {revisions.length > 1 && (
              <ActionButton
                action={deleteRevision}
                values={{ id: revision.id, songId: song.id }}
                confirm={t("deleteRevisionConfirm", { number: revision.number })}
                className="text-rose-700 underline-offset-2 hover:underline dark:text-rose-400 pointer-coarse:min-h-11"
              >
                {t("deleteRevision")}
              </ActionButton>
            )}
          </div>
        </div>
      </SongPlayer>

      {revisions
        .filter((r) => r.revision.number < revision.number)
        .map((r) => (
          <OlderComments key={r.revision.id} details={r} />
        ))}
    </Page>
  );
}
