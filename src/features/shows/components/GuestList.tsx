import { useTranslations } from "next-intl";
import { DeletableRow } from "@/components/ui/DeletableRow";
import { deleteGuest } from "@/features/shows/actions";
import type { Guest } from "@/lib/api/types";

// The guest list of a show, with who put the guest on it
export function GuestList({ guests }: { guests: Guest[] }) {
  const t = useTranslations("show");
  return (
    <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
      {guests.map((g) => {
        const details = [g.addedBy && t("via", { name: g.addedBy }), g.note].filter(Boolean).join(" · ");
        return (
          <DeletableRow key={g.id} action={deleteGuest.bind(null, g.showId, g.id)} name={g.name}>
            <div className="min-w-0 flex-1 text-sm break-words">
              <span className="font-medium">{g.name}</span>
              {g.plusOnes > 0 && <span className="text-zinc-500"> +{g.plusOnes}</span>}
              {details && <div className="text-xs text-zinc-500">{details}</div>}
            </div>
          </DeletableRow>
        );
      })}
    </ul>
  );
}
