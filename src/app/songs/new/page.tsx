import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/Card";
import { Page, PageHeader } from "@/components/ui/Page";
import { UploadForm } from "@/features/songs/components/UploadForm";

export default async function NewSong() {
  const t = await getTranslations("songs");
  return (
    <Page width="narrow">
      <PageHeader back={{ href: "/songs", label: t("all") }} title={t("newTitle")} />
      <Card>
        <UploadForm />
      </Card>
    </Page>
  );
}
