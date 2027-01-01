import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/Badge";
import { CREW_ROLES, crewOf } from "@/features/shows/infos";
import { SHOW_STATUS_TONE } from "@/features/shows/status";
import type { ShowRow } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { dateParts, formatDate } from "@/lib/dates";
import { DateBlock } from "./DateBlock";

/** The shows with venue, crew and guests at a glance: a table from medium width, cards on the phone. */
export function ShowTable({ rows }: { rows: ShowRow[] }) {
  const t = useTranslations("shows");
  const locale = useLocale();
  if (rows.length === 0) return null;

  return (
    <>
      <div className="hidden overflow-hidden card p-0 md:block">
        <table className="w-full table-fixed text-sm">
          <thead className="bg-zinc-50 text-left text-xs tracking-wide text-zinc-500 uppercase dark:bg-zinc-800/50">
            <tr>
              <th className="w-[14%] px-3 py-2">{t("columns.date")}</th>
              <th className="w-[20%] px-3 py-2">{t("columns.show")}</th>
              <th className="w-[17%] px-3 py-2">{t("columns.venue")}</th>
              {CREW_ROLES.map((role) => (
                <th key={role} className="w-[13%] px-3 py-2">
                  {t(`columns.${role}`)}
                </th>
              ))}
              <th className="w-[10%] px-3 py-2">{t("columns.guests")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {rows.map((row) => {
              const { show: s, venue, showtime } = row;
              return (
                <tr key={s.id} className={cn("align-top", s.status === "cancelled" && "opacity-60")}>
                  <td className="px-3 py-2.5">
                    <div className="font-medium tabular-nums">{formatDate(s.date, locale)}</div>
                    <div className="text-xs text-zinc-500">
                      {[dateParts(s.date, locale).weekday, showtime && t("time", { time: showtime })]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 break-words">
                    <Link
                      href={`/shows/${s.id}`}
                      className={cn("font-medium hover:underline", s.status === "cancelled" && "line-through")}
                    >
                      {s.title}
                    </Link>
                    {s.tour && <div className="text-xs text-zinc-500">{s.tour}</div>}
                    <StatusBadge status={s.status} className="mt-1" />
                  </td>
                  <td className="px-3 py-2.5 break-words">
                    {venue ? (
                      <Link href={`/contacts/${venue.id}`} className="hover:underline">
                        {venue.name}
                      </Link>
                    ) : (
                      <span className="text-zinc-500">{t("venueOpen")}</span>
                    )}
                    {venue?.location && <div className="text-xs text-zinc-500">{venue.location}</div>}
                  </td>
                  {CREW_ROLES.map((role) => (
                    <td key={role} className="px-3 py-2.5 break-words hyphens-auto">
                      <Names row={row} role={role} />
                    </td>
                  ))}
                  <td className="px-3 py-2.5 whitespace-nowrap tabular-nums">{guests(row) ?? <Nothing />}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul className="space-y-2 md:hidden">
        {rows.map((row) => (
          <li key={row.show.id}>
            <ShowCard row={row} />
          </li>
        ))}
      </ul>
    </>
  );
}

function ShowCard({ row }: { row: ShowRow }) {
  const t = useTranslations("shows");
  const { show: s, venue, showtime } = row;
  const people = CREW_ROLES.flatMap((role) => {
    const names = crewOf(row, role).map((p) => p.name);
    return names.length > 0 ? [{ role, names: names.join(", ") }] : [];
  });
  const guestText = guests(row);

  return (
    <Link
      href={`/shows/${s.id}`}
      className={cn(
        "flex items-start gap-4 card p-3 transition hover:border-brand-300 dark:hover:border-brand-700",
        s.status === "cancelled" && "opacity-60",
      )}
    >
      <DateBlock date={s.date} />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn("font-medium", s.status === "cancelled" && "line-through")}>{s.title}</span>
          <StatusBadge status={s.status} />
          {s.tour && <span className="text-xs text-zinc-500">{s.tour}</span>}
        </div>
        <div className="truncate text-sm text-zinc-500">
          {[venue?.name, venue?.location].filter(Boolean).join(" · ") || t("venueOpen")}
        </div>
        {(showtime || guestText) && (
          <div className="text-xs text-zinc-500">
            {[showtime && t("showtime", { time: showtime }), guestText && t("guests", { count: guestText })]
              .filter(Boolean)
              .join(" · ")}
          </div>
        )}
        {people.length > 0 && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-2 text-xs">
            {people.map(({ role, names }) => (
              <div key={role} className="contents">
                <dt className="text-zinc-500">{t(`columns.${role}`)}</dt>
                <dd className="min-w-0 break-words">{names}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </Link>
  );
}

function StatusBadge({ status, className }: { status: ShowRow["show"]["status"]; className?: string }) {
  const ts = useTranslations("showStatus");
  return (
    <Badge tone={SHOW_STATUS_TONE[status]} className={className}>
      {ts(status)}
    </Badge>
  );
}

// One name per line, those from the contact list as links
function Names({ row, role }: { row: ShowRow; role: (typeof CREW_ROLES)[number] }) {
  const people = crewOf(row, role);
  if (people.length === 0) return <Nothing />;
  return (
    <ul className="space-y-0.5">
      {people.map((p) => (
        <li key={p.key}>
          {p.contactId ? (
            <Link href={`/contacts/${p.contactId}`} className="hover:underline">
              {p.name}
            </Link>
          ) : (
            p.name
          )}
        </li>
      ))}
    </ul>
  );
}

function Nothing() {
  const t = useTranslations("shows");
  return (
    <span className="text-zinc-400">
      <span aria-hidden>–</span>
      <span className="sr-only">{t("nothing")}</span>
    </span>
  );
}

// "3 / 10" with a quota, "3" without; null if there are neither guests nor a quota
function guests({ show, guestCount }: ShowRow): string | null {
  if (show.guestQuota) return `${guestCount} / ${show.guestQuota}`;
  return guestCount > 0 ? String(guestCount) : null;
}
