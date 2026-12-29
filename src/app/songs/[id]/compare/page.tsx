import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Page, PageHeader } from "@/components/ui/Page";
import { getSong } from "@/features/songs/api";
import { CompareView } from "@/features/songs/components/CompareView";
import { param, type SearchParams } from "@/lib/search-params";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
};

// Compares the revisions with the numbers in ?a=1&b=3, without them the two latest ones
export default async function CompareSong({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const [{ song, revisions }, t, ts] = await Promise.all([
    getSong(id),
    getTranslations("songCompare"),
    getTranslations("song"),
  ]);
  // There is nothing to compare with, e.g. after deleting a revision
  if (revisions.length < 2) redirect(`/songs/${song.id}`);
  const find = (key: string) => revisions.find((r) => String(r.revision.number) === param(sp, key));
  const b = find("b") ?? revisions[0];
  const chosen = find("a");
  const a = chosen && chosen !== b ? chosen : (revisions.find((r) => r !== b) ?? revisions[1]);

  return (
    <Page width="medium">
      <PageHeader
        back={{ href: `/songs/${song.id}`, label: ts("back") }}
        title={t("title")}
        description={
          <>
            <p className="font-medium text-zinc-900 dark:text-zinc-100">{song.title}</p>
            <p>{t("intro")}</p>
          </>
        }
      />
      <CompareView
        key={`${a.revision.id}-${b.revision.id}`}
        a={a}
        b={b}
        numbers={revisions.map((r) => r.revision.number)}
      />
    </Page>
  );
}
