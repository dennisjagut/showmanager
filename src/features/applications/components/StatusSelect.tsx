"use client";

import { useTranslations } from "next-intl";
import { ToneSelect } from "@/components/ui/ToneSelect";
import { setStatus } from "@/features/applications/actions";
import { APPLICATION_STATUSES, APPLICATION_STATUS_TONE, type ApplicationStatus } from "@/features/applications/status";

// Status as a colored select: changes are saved right away
export function StatusSelect({
  festivalId,
  season,
  status,
  festivalName,
}: {
  festivalId: number;
  season: number;
  status: ApplicationStatus;
  festivalName: string;
}) {
  const t = useTranslations();
  return (
    <ToneSelect
      label={t("applications.statusSelect", { festival: festivalName, season })}
      value={status}
      options={APPLICATION_STATUSES.map((s) => ({ value: s, label: t(`applicationStatus.${s}`) }))}
      tones={APPLICATION_STATUS_TONE}
      save={(next) => setStatus(festivalId, season, next)}
      size="small"
    />
  );
}
