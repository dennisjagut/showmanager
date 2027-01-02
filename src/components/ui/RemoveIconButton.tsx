import { cn } from "@/lib/cn";
import { Icon } from "./Icon";

// Small ✕ button that takes a row out of a draft in the browser; to remove something with a Server Action, see
// RemoveButton. `label` names what is removed, for screen readers and as the tooltip.
export function RemoveIconButton({
  label,
  onClick,
  className,
}: {
  label: string;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn("btn-danger shrink-0 px-2 py-1.5 pointer-coarse:min-h-11 pointer-coarse:min-w-11", className)}
    >
      <Icon name="cross" className="h-4 w-4" />
    </button>
  );
}
