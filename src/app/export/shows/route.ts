import { getLocale, getTranslations } from "next-intl/server";
import { PEOPLE_ROLES, bandIn, contactsOf, guestCount, venueOf } from "@/features/shows/infos";
import { allShowDetails } from "@/features/shows/api";
import { csvResponse, csvText } from "@/lib/csv";
import { formatDate } from "@/lib/dates";

export const dynamic = "force-dynamic";

const COLUMNS = [
  "date",
  "title",
  "tour",
  "status",
  "venue",
  "address",
  "promoters",
  "contacts",
  "crew",
  "photo",
  "drivers",
  "fee",
  "guestQuota",
  "guests",
  "hotel",
  "travel",
  "tech",
  "notes",
  "schedule",
  "guestList",
] as const;

// All shows, one row per show. Schedule and guest list each go into one cell with line breaks.
export async function GET() {
  const [list, t, ts, locale] = await Promise.all([
    allShowDetails(),
    getTranslations("csv.shows"),
    getTranslations("showStatus"),
    getLocale(),
  ]);

  const content = list.map(({ show: s, schedule, guests, contacts, bandDrivers }) => {
    return [
      formatDate(s.date, locale),
      s.title,
      s.tour,
      ts(s.status),
      venueOf(contacts)?.name,
      [venueOf(contacts)?.street, venueOf(contacts)?.location].filter(Boolean).join(", "),
      ...PEOPLE_ROLES.map((role) =>
        [
          ...bandIn(bandDrivers, role).map((m) => m.username),
          ...contactsOf(contacts, role).map((d) =>
            [d.contact.name, d.contact.phone, d.contact.email].filter(Boolean).join(", "),
          ),
        ].join("\n"),
      ),
      s.fee,
      s.guestQuota,
      guestCount(guests),
      s.hotel,
      s.travel,
      s.tech,
      s.notes,
      schedule.map((p) => `${p.time} ${p.item}`).join("\n"),
      guests
        .map((g) =>
          [
            g.name,
            g.plusOnes > 0 ? ` +${g.plusOnes}` : "",
            g.addedBy ? ` (${t("addedBy", { name: g.addedBy })})` : "",
            g.note ? `: ${g.note}` : "",
          ].join(""),
        )
        .join("\n"),
    ];
  });

  return csvResponse(
    csvText(
      COLUMNS.map((c) => t(`columns.${c}`)),
      content,
    ),
    t("filename"),
  );
}
