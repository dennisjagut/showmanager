import { cn } from "@/lib/cn";
import { ActionButton } from "./ActionButton";
import { Icon } from "./Icon";

// A box to check something off. The box is small, the area for the thumb is not.
export function CheckButton({
  done,
  label,
  className,
  ...props
}: { done: boolean; label: string } & Pick<
  React.ComponentProps<typeof ActionButton>,
  "action" | "values" | "formClassName" | "className"
>) {
  return (
    <ActionButton
      {...props}
      aria-label={label}
      title={label}
      className={cn(
        "group flex h-9 w-9 items-center justify-center pointer-coarse:h-11 pointer-coarse:w-11",
        className,
      )}
    >
      <span
        className={cn(
          "flex h-4 w-4 items-center justify-center rounded border pointer-coarse:h-5 pointer-coarse:w-5",
          done
            ? "border-brand-600 bg-brand-600 text-white"
            : "border-zinc-400 text-transparent group-hover:border-brand-600 group-hover:text-brand-600 dark:border-zinc-500 dark:group-hover:border-brand-400 dark:group-hover:text-brand-400",
        )}
      >
        <Icon name="check" className="h-3 w-3 stroke-3 pointer-coarse:h-3.5 pointer-coarse:w-3.5" />
      </span>
    </ActionButton>
  );
}
