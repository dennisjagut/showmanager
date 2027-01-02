"use client";

import { useTranslations } from "next-intl";
import { ToneSelect } from "@/components/ui/ToneSelect";
import { setSongStatus } from "@/features/songs/actions";
import { SONG_STATUSES, SONG_STATUS_TONE } from "@/features/songs/status";
import type { Song } from "@/lib/api/types";

// Status as a colored select: changes are saved right away
export function SongStatusSelect({ song }: { song: Song }) {
  const t = useTranslations();
  return (
    <ToneSelect
      label={t("song.statusSelect", { title: song.title })}
      value={song.status}
      options={SONG_STATUSES.map((s) => ({ value: s, label: t(`songStatus.${s}`) }))}
      tones={SONG_STATUS_TONE}
      save={(next) => setSongStatus(song.id, next)}
      size="large"
    />
  );
}
