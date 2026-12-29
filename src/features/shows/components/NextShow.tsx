import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ShowRow } from "@/lib/api/types";
import { Countdown } from "./Countdown";

// The next show as a colored box with a countdown, a tap opens it
export function NextShow({ row: { show, venue, showtime } }: { row: ShowRow }) {
  const t = useTranslations("shows");
  return (
    <Link
      href={`/shows/${show.id}`}
      className="flex items-center gap-4 rounded-xl bg-gradient-to-br from-brand-600 to-fuchsia-600 p-4 text-white shadow-sm transition hover:opacity-95"
    >
      <Countdown date={show.date} />
      <div className="min-w-0">
        <div className="truncate text-lg font-semibold">{show.title}</div>
        <div className="truncate text-sm opacity-90">{[venue?.name, venue?.location].filter(Boolean).join(" · ")}</div>
        <div className="mt-1 text-sm opacity-90">
          {showtime ? `${t("showtime", { time: showtime })} · ` : ""}
          {t("toShow")}
        </div>
      </div>
    </Link>
  );
}
