import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/ui/Card";
import { FilterChip } from "@/components/ui/Chip";
import { LoadingLink } from "@/components/ui/LoadingLink";
import { Page, PageHeader } from "@/components/ui/Page";
import { Segmented, segmentClass } from "@/components/ui/Segmented";
import { NextShow } from "@/features/shows/components/NextShow";
import { ShowTable } from "@/features/shows/components/ShowTable";
import { listShows } from "@/features/shows/api";
import { linkWith, param, type SearchParams } from "@/lib/search-params";

export const dynamic = "force-dynamic";

const VIEWS = ["upcoming", "past", "all"] as const;

export default async function ShowOverview({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const view = VIEWS.find((v) => v === param(sp, "view")) ?? "upcoming";
  const tour = param(sp, "tour");
  const [{ next, confirmed, options, tours: tourList, shows: visible }, t] = await Promise.all([
    listShows(sp),
    getTranslations("shows"),
  ]);
  const link = (changes: Record<string, string | null>) => linkWith("/shows", sp, changes);

  return (
    <Page>
      <PageHeader
        title={t("title")}
        description={t("summary", { confirmed, options })}
        actions={
          <>
            <Link href="/shows/templates" className="btn-secondary">
              {t("templates")}
            </Link>
            <Link href="/shows/new" className="btn-primary">
              {t("newShow")}
            </Link>
          </>
        }
      />

      {next && <NextShow row={next} />}

      <div className="flex flex-wrap items-center gap-3">
        <Segmented>
          {VIEWS.map((key) => (
            <LoadingLink key={key} href={link({ view: key })} className={segmentClass(view === key)}>
              {t(`views.${key}`)}
            </LoadingLink>
          ))}
        </Segmented>
        {tourList.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <FilterChip href={link({ tour: null })} active={!tour}>
              {t("allTours")}
            </FilterChip>
            {tourList.map((name) => (
              <FilterChip key={name} href={link({ tour: name })} active={tour === name} dimmed={!!tour}>
                {name}
              </FilterChip>
            ))}
          </div>
        )}
      </div>

      <ShowTable rows={visible} />

      {visible.length === 0 && (
        <EmptyState>
          {view === "upcoming" ? t("emptyUpcoming") : t("empty")}{" "}
          <Link href="/shows/new" className="link">
            {t("create")}
          </Link>
        </EmptyState>
      )}
    </Page>
  );
}
