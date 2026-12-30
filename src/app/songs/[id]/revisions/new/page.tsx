import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/Card";
import { Page, PageHeader } from "@/components/ui/Page";
import { getSong } from "@/features/songs/api";
import { UploadForm } from "@/features/songs/components/UploadForm";

export const dynamic = "force-dynamic";

export default async function NewRevision({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [{ song }, t] = await Promise.all([getSong(id), getTranslations("song")]);
  return (
    <Page width="narrow">
      <PageHeader
        back={{ href: `/songs/${song.id}`, label: t("back") }}
        title={t("newRevisionTitle", { title: song.title })}
      />
      <Card>
        <UploadForm songId={song.id} />
      </Card>
    </Page>
  );
}
