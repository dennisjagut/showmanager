import { useTranslations } from "next-intl";
import { RemoveButton } from "./ActionButton";
import { SwipeToDelete } from "./SwipeToDelete";

// Row of a list on a page: a swipe to the left deletes the entry, with a mouse the ✕ at the end of the row
export function DeletableRow({
  action,
  name,
  children,
}: {
  action: () => Promise<void>;
  // The entry, for screen readers
  name: string;
  children: React.ReactNode;
}) {
  const t = useTranslations("common");
  const label = t("delete", { name });
  return (
    <li>
      <SwipeToDelete action={action} label={t("swipeDelete")} name={label}>
        <div className="group flex min-h-11 items-center gap-4 py-1">
          {children}
          {/* Not visible for touch, but still there for screen readers, which cannot swipe */}
          <div className="opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:sr-only">
            <RemoveButton action={action} values={{}} label={label} />
          </div>
        </div>
      </SwipeToDelete>
    </li>
  );
}
