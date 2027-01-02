import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { Page } from "./Page";

// Placeholders that appear immediately when the page changes, until the data from the server arrives

export function Bar({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-zinc-200 dark:bg-zinc-800 ${className}`} />;
}

export function ListSkeleton({ rows = 6, height = "h-16" }: { rows?: number; height?: string }) {
  const t = useTranslations("common");
  return (
    <div className="space-y-2" aria-busy aria-label={t("loading")}>
      {Array.from({ length: rows }, (_, i) => (
        <Bar key={i} className={`${height} w-full`} />
      ))}
    </div>
  );
}

export function PageSkeleton({ rows = 6, height }: { rows?: number; height?: string }) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Bar className="h-7 w-64" />
        <Bar className="h-4 w-80 max-w-full" />
      </div>
      <ListSkeleton rows={rows} height={height} />
    </div>
  );
}

// For the narrow pages with a few large cards, e.g. the account
export function NarrowPageSkeleton() {
  return (
    <Page width="narrow">
      <PageSkeleton rows={2} height="h-56" />
    </Page>
  );
}

// For the page of one entry: its heading above two columns. `lead` stands before the heading, `columns` are the
// grid classes of the columns from lg, `heights` the heights of the two placeholders.
export function DetailSkeleton({
  lead,
  columns = "lg:grid-cols-[3fr_2fr]",
  heights = ["h-72", "h-96"],
}: {
  lead?: React.ReactNode;
  columns?: string;
  heights?: [left: string, right: string];
}) {
  const t = useTranslations("common");
  const heading = (
    <div className="space-y-2">
      <Bar className="h-7 w-64" />
      <Bar className="h-4 w-48" />
    </div>
  );
  return (
    <div className="space-y-6" aria-busy aria-label={t("loading")}>
      {lead ? (
        <div className="flex items-center gap-4">
          {lead}
          {heading}
        </div>
      ) : (
        heading
      )}
      <div className={cn("grid gap-6", columns)}>
        <Bar className={heights[0]} />
        <Bar className={heights[1]} />
      </div>
    </div>
  );
}
