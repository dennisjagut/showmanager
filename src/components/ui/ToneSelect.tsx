"use client";

import { useOptimistic, useTransition } from "react";
import { cn } from "@/lib/cn";
import { TONES, type Tone } from "./tones";

const SIZES = {
  // For a column of a table, which it fills
  small: { select: "w-full py-1 pr-6 pl-3 text-xs", arrow: "right-2.5" },
  large: { select: "py-1.5 pr-7 pl-3.5 text-sm pointer-coarse:min-h-11", arrow: "right-3" },
};

/**
 * A value as a colored select, e.g. a status: a change is shown right away and saved with `save`, a Server Action.
 * `label` says what is chosen, it is only read out.
 */
export function ToneSelect<T extends string>({
  value,
  options,
  tones,
  label,
  save,
  size,
}: {
  value: T;
  options: { value: T; label: string }[];
  tones: Record<T, Tone>;
  label: string;
  save: (next: T) => Promise<void>;
  size: keyof typeof SIZES;
}) {
  const [pending, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(value);

  return (
    <div className="relative">
      <select
        aria-label={label}
        value={optimistic}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value as T;
          startTransition(async () => {
            setOptimistic(next);
            await save(next);
          });
        }}
        className={cn(
          "cursor-pointer appearance-none rounded-full font-medium ring-1 outline-none ring-inset focus:ring-2 disabled:cursor-wait",
          SIZES[size].select,
          TONES[tones[optimistic]],
        )}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute top-1/2 -translate-y-1/2 text-[10px] opacity-60",
          SIZES[size].arrow,
        )}
      >
        ▼
      </span>
    </div>
  );
}
