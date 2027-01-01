import { getTranslations } from "next-intl/server";
import { Page, PageHeader } from "@/components/ui/Page";
import { ShowForm } from "@/features/shows/components/ShowForm";
import { getContacts } from "@/features/contacts/api";
import { getPackingLists } from "@/features/masterdata/api";
import { getBandMembers, getTours } from "@/features/shows/api";

export const dynamic = "force-dynamic";

export default async function NewShow() {
  const [tourList, packingLists, contactList, bandMembers, t] = await Promise.all([
    getTours(),
    getPackingLists(),
    getContacts(),
    getBandMembers(),
    getTranslations(),
  ]);
  return (
    <Page width="medium">
      <PageHeader back={{ href: "/shows", label: t("common.allShows") }} title={t("show.newTitle")} />
      <ShowForm tours={tourList} packingLists={packingLists} allContacts={contactList.rows} bandMembers={bandMembers} />
    </Page>
  );
}
