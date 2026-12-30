import Link from "next/link";
import { useTranslations } from "next-intl";
import { PhoneLink } from "@/features/contacts/components/ContactChannels";
import { LOGISTICS_FIELDS, bandIn, contactsOf, mapsLink, positionAt } from "@/features/shows/infos";
import type { ShowField, ShowRole } from "@/features/shows/show-draft";
import type { BandMember, ContactDetails, Show, ShowContact } from "@/lib/api/types";

// Rows of the read view of a show, each with its label on the left, also the empty ones.

function Rows({ children }: { children: React.ReactNode }) {
  return <dl className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800">{children}</dl>;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-2 py-2">
      <dt className="text-zinc-500">{label}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  );
}

function Missing() {
  const t = useTranslations("show");
  return <span className="text-zinc-500">{t("open")}</span>;
}

function Person({ details, role, promoterIds }: { details: ContactDetails; role: ShowRole; promoterIds: number[] }) {
  const t = useTranslations("common");
  const c = details.contact;
  const position = positionAt(details, promoterIds);
  const address = role === "venue" ? [c.street, c.location].filter(Boolean).join(", ") : "";
  const mapUrl = role === "venue" ? mapsLink(c) : null;
  return (
    <li>
      <Link href={`/contacts/${c.id}`} className="font-medium hover:underline">
        {c.name}
      </Link>
      {(address || mapUrl) && (
        <div className="text-zinc-500">
          {address}{" "}
          {mapUrl && (
            <a href={mapUrl} target="_blank" rel="noreferrer" className="whitespace-nowrap link">
              {t("map")}
            </a>
          )}
        </div>
      )}
      {position && <div className="text-zinc-500">{position}</div>}
      {(c.phone || c.email) && (
        <div className="flex flex-wrap gap-x-3">
          {c.phone && <PhoneLink phone={c.phone} />}
          {c.email && (
            <a href={`mailto:${c.email}`} className="min-w-0 truncate link">
              {c.email}
            </a>
          )}
        </div>
      )}
    </li>
  );
}

export function PeopleRows({
  roles,
  contacts,
  bandDrivers,
}: {
  roles: readonly ShowRole[];
  contacts: ShowContact[];
  bandDrivers: BandMember[];
}) {
  const t = useTranslations("showContacts");
  const promoterIds = contactsOf(contacts, "promoter").map((d) => d.contact.id);
  return (
    <Rows>
      {roles.map((role) => {
        const list = contactsOf(contacts, role);
        const band = bandIn(bandDrivers, role);
        return (
          <Row key={role} label={t(`roles.${role}`)}>
            {list.length + band.length === 0 ? (
              <Missing />
            ) : (
              <ul className="space-y-1.5">
                {band.map((m) => (
                  <li key={`band-${m.id}`}>
                    <span className="font-medium">{m.username}</span>{" "}
                    <span className="text-zinc-500">({t("band")})</span>
                  </li>
                ))}
                {list.map((d) => (
                  <Person key={d.contact.id} details={d} role={role} promoterIds={promoterIds} />
                ))}
              </ul>
            )}
          </Row>
        );
      })}
    </Rows>
  );
}

// All other fields of the form that are not in the header or in a card of their own, also the empty ones
export function InfoRows({ show }: { show: Show }) {
  const t = useTranslations("showInfo");
  const tf = useTranslations("showForm");
  const rows: { field: ShowField; label: string; value: string | number | null }[] = [
    { field: "tour", label: tf("tour"), value: show.tour },
    { field: "guestQuota", label: tf("guestQuota"), value: show.guestQuota },
    ...LOGISTICS_FIELDS.map((field) => ({ field, label: t(field), value: show[field] })),
  ];
  return (
    <Rows>
      {rows.map(({ field, label, value }) => (
        <Row key={field} label={label}>
          {value === null ? <Missing /> : <span className="whitespace-pre-line">{value}</span>}
        </Row>
      ))}
    </Rows>
  );
}
