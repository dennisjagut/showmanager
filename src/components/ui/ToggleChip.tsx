import { cn } from "@/lib/cn";

// Round checkbox with a label, to choose several of a few things
export function ToggleChip({
  title,
  children,
  ...props
}: { title?: string; children: React.ReactNode } & Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type" | "className" | "title"
>) {
  return (
    <label
      title={title}
      className={cn(
        "flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-sm ring-1 ring-zinc-300 transition ring-inset hover:bg-zinc-100 dark:ring-zinc-700 dark:hover:bg-zinc-800 pointer-coarse:min-h-11",
        "has-checked:bg-brand-50 has-checked:font-medium has-checked:text-brand-800 has-checked:ring-brand-400 dark:has-checked:bg-brand-950 dark:has-checked:text-brand-200 dark:has-checked:ring-brand-700",
        "has-focus-visible:ring-2 has-focus-visible:ring-brand-500",
      )}
    >
      <input {...props} type="checkbox" className="h-3.5 w-3.5 accent-brand-600" />
      {children}
    </label>
  );
}
