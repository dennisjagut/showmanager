import { DeletableRow } from "@/components/ui/DeletableRow";
import { deleteScheduleItem } from "@/features/shows/actions";
import type { ScheduleItem } from "@/lib/api/types";

// The running order of a show
export function ScheduleList({ items }: { items: ScheduleItem[] }) {
  return (
    <ol className="divide-y divide-zinc-100 dark:divide-zinc-800">
      {items.map((p) => (
        <DeletableRow key={p.id} action={deleteScheduleItem.bind(null, p.showId, p.id)} name={p.item}>
          <span className="w-14 font-mono font-semibold tabular-nums">{p.time}</span>
          <span className="min-w-0 flex-1 break-words">{p.item}</span>
        </DeletableRow>
      ))}
    </ol>
  );
}
