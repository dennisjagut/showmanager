import { getTranslations } from "next-intl/server";
import { Page, PageHeader } from "@/components/ui/Page";
import { ShowForm } from "@/features/shows/components/ShowForm";
import { getContacts } from "@/features/contacts/api";
import { getPackingLists } from "@/features/masterdata/api";
import { getBandMembers, getShow, getTours } from "@/features/shows/api";

export const dynamic = "force-dynamic";

export default async function EditShow({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [data, tourList, packingLists, contactList, bandMembers, t] = await Promise.all([
    getShow(id),
    getTours(),
    getPackingLists(),
    getContacts(),
    getBandMembers(),
    getTranslations(),
  ]);

  return (
    <Page width="medium">
      <PageHeader
        back={{ href: `/shows/${id}`, label: t("common.backToShow") }}
        title={t("show.editTitle", { title: data.show.title })}
      />
      <ShowForm
        details={data}
        tours={tourList}
        packingLists={packingLists}
        allContacts={contactList.rows}
        bandMembers={bandMembers}
      />
    </Page>
  );
}
