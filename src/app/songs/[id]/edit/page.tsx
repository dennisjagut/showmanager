import { getTranslations } from "next-intl/server";
import { ActionButton } from "@/components/ui/ActionButton";
import { Card } from "@/components/ui/Card";
import { TextField } from "@/components/ui/Field";
import { Page, PageHeader } from "@/components/ui/Page";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { deleteSong, renameSong } from "@/features/songs/actions";
import { getSong } from "@/features/songs/api";

export const dynamic = "force-dynamic";

export default async function EditSong({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [{ song }, t, tc] = await Promise.all([getSong(id), getTranslations("song"), getTranslations("common")]);

  return (
    <Page width="narrow">
      <PageHeader back={{ href: `/songs/${song.id}`, label: t("back") }} title={t("editTitle")} />
      <Card>
        <form action={renameSong} className="space-y-4">
          <input type="hidden" name="id" value={song.id} />
          <TextField label={t("titleLabel")} name="title" required autoComplete="off" defaultValue={song.title} />
          <SubmitButton className="btn-primary pointer-coarse:min-h-11">{tc("save")}</SubmitButton>
        </form>
      </Card>
      <ActionButton
        action={deleteSong}
        values={{ id: song.id }}
        confirm={t("deleteConfirm", { title: song.title })}
        formClassName="text-right"
        className="btn-danger text-xs"
      >
        {t("delete")}
      </ActionButton>
    </Page>
  );
}
