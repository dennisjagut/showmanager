"use client";

import { useTranslations } from "next-intl";
import { useOptimistic, useTransition } from "react";
import { TONES } from "@/components/ui/tones";
import { setSongStatus } from "@/features/songs/actions";
import { SONG_STATUSES, SONG_STATUS_TONE } from "@/features/songs/status";
import type { Song, SongStatus } from "@/lib/api/types";
import { cn } from "@/lib/cn";

// Status as a colored select: changes are saved right away
export function SongStatusSelect({ song }: { song: Song }) {
  const t = useTranslations();
  const [pending, startTransition] = useTransition();
  const [status, setStatusNow] = useOptimistic(song.status);

  return (
    <div className="relative">
      <select
        aria-label={t("song.statusSelect", { title: song.title })}
        value={status}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value as SongStatus;
          startTransition(async () => {
            setStatusNow(next);
            await setSongStatus(song.id, next);
          });
        }}
        className={cn(
          "cursor-pointer appearance-none rounded-full py-1.5 pr-7 pl-3.5 text-sm font-medium ring-1 outline-none ring-inset focus:ring-2 disabled:cursor-wait pointer-coarse:min-h-11",
          TONES[SONG_STATUS_TONE[status]],
        )}
      >
        {SONG_STATUSES.map((s) => (
          <option key={s} value={s}>
            {t(`songStatus.${s}`)}
          </option>
        ))}
      </select>
      <span
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[10px] opacity-60"
      >
        ▼
      </span>
    </div>
  );
}
