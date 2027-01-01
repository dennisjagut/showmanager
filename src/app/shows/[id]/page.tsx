import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ActionButton } from "@/components/ui/ActionButton";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EditableCard } from "@/components/ui/EditableCard";
import { BackLink, Page } from "@/components/ui/Page";
import { deleteShow } from "@/features/shows/actions";
import { DateBlock } from "@/features/shows/components/DateBlock";
import { InfoRows, PeopleRows } from "@/features/shows/components/DetailRows";
import { GuestInput } from "@/features/shows/components/GuestInput";
import { GuestList } from "@/features/shows/components/GuestList";
import { RelativeDay } from "@/features/shows/components/RelativeDay";
import { getPackingLists } from "@/features/masterdata/api";
import { PackingListCard } from "@/features/shows/components/PackingListCard";
import { ScheduleInput } from "@/features/shows/components/ScheduleInput";
import { ScheduleList } from "@/features/shows/components/ScheduleList";
import { formatLongDate } from "@/lib/dates";
import { CREW_ROLES, ON_SITE_ROLES, guestCount } from "@/features/shows/infos";
import { getShow } from "@/features/shows/api";
import { SHOW_STATUS_TONE } from "@/features/shows/status";

export const dynamic = "force-dynamic";

export default async function ShowPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [data, packingLists, t, tc, ts, tp, locale] = await Promise.all([
    getShow(id),
    getPackingLists(),
    getTranslations("show"),
    getTranslations("common"),
    getTranslations("showStatus"),
    getTranslations("showContacts"),
    getLocale(),
  ]);
  const { show: s, schedule, guests, packing, contacts, bandDrivers } = data;

  const people = guestCount(guests);
  const full = s.guestQuota !== null && people >= s.guestQuota;

  return (
    <Page>
      <BackLink href="/shows">{tc("allShows")}</BackLink>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <DateBlock date={s.date} large />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{s.title}</h1>
              <Badge tone={SHOW_STATUS_TONE[s.status]}>{ts(s.status)}</Badge>
            </div>
            <p className="text-sm text-zinc-500">
              {formatLongDate(s.date, locale)} · <RelativeDay date={s.date} />
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/shows/${s.id}/daysheet`} className="btn-secondary">
            {t("daysheet")}
          </Link>
          <Link href={`/shows/${s.id}/edit`} className="btn-primary">
            {tc("edit")}
          </Link>
        </div>
      </div>

      {/* Two columns from lg. On the phone they dissolve into one: the first card of each column, then all the others */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="contents lg:block lg:space-y-6">
          <Card title={tp("onSite")}>
            <PeopleRows roles={ON_SITE_ROLES} contacts={contacts} bandDrivers={bandDrivers} />
          </Card>

          <div className="space-y-6 max-lg:order-1">
            <Card title={tp("comingAlong")}>
              <PeopleRows roles={CREW_ROLES} contacts={contacts} bandDrivers={bandDrivers} />
            </Card>

            <EditableCard
              title={t("guestList")}
              info={
                <span className={`text-sm ${full ? "font-medium text-rose-600" : "text-zinc-500"}`}>
                  {s.guestQuota !== null
                    ? t("peopleOfQuota", { count: people, quota: s.guestQuota })
                    : t("people", { count: people })}
                </span>
              }
              editLabel={t("addGuest")}
              form={<GuestInput showId={s.id} />}
            >
              {guests.length === 0 && <p className="text-sm text-zinc-500">{t("noGuests")}</p>}
              {guests.length > 0 && <GuestList guests={guests} />}
            </EditableCard>
          </div>
        </div>

        <div className="contents lg:block lg:space-y-6">
          <Card title={t("infos")}>
            <InfoRows show={s} />
          </Card>

          <div className="space-y-6 max-lg:order-1">
            <EditableCard title={t("schedule")} editLabel={t("addScheduleItem")} form={<ScheduleInput showId={s.id} />}>
              {schedule.length === 0 && <p className="text-sm text-zinc-500">{t("noSchedule")}</p>}
              {schedule.length > 0 && <ScheduleList items={schedule} />}
            </EditableCard>

            <PackingListCard showId={s.id} packing={packing} packingLists={packingLists} />
          </div>
        </div>
      </div>

      <ActionButton
        action={deleteShow}
        values={{ id: s.id }}
        confirm={t("deleteConfirm", { title: s.title })}
        formClassName="text-right"
        className="btn-danger text-xs"
      >
        {t("delete")}
      </ActionButton>
    </Page>
  );
}
