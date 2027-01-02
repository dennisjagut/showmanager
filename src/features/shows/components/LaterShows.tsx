import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { ShowRow } from "@/lib/api/types";
import { dateParts, formatDate } from "@/lib/dates";
import { RelativeDay } from "./RelativeDay";

// The shows after the next one as plain rows below its colored box, a tap opens them
export function LaterShows({ rows }: { rows: ShowRow[] }) {
  const t = useTranslations("shows");
  const locale = useLocale();
  if (rows.length === 0) return null;

  return (
    <ul className="divide-y divide-zinc-100 overflow-hidden card p-0 dark:divide-zinc-800">
      {rows.map(({ show, venue }) => (
        <li key={show.id}>
          <Link
            href={`/shows/${show.id}`}
            className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm transition hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
          >
            <div className="min-w-0">
              <div className="truncate font-medium">{show.title}</div>
              <div className="truncate text-xs text-zinc-500">
                {[venue?.name, venue?.location].filter(Boolean).join(" · ") || t("venueOpen")}
              </div>
            </div>
            <div className="shrink-0 text-right text-xs text-zinc-500 tabular-nums">
              <div>
                {dateParts(show.date, locale).weekday}, {formatDate(show.date, locale)}
              </div>
              <div>
                <RelativeDay date={show.date} />
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
