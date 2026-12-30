"use client";

import { useTranslations } from "next-intl";
import { ToggleChip } from "@/components/ui/ToggleChip";
import type { ContactRole } from "@/features/contacts/kinds";

/**
 * The roles of a contact as round checkboxes. Controlled with `selected` and `onToggle` (editor), or as plain form
 * fields named "roles" with `defaultSelected` (form of a new contact).
 */
export function RoleToggles({
  roles,
  selected,
  defaultSelected,
  onToggle,
}: {
  roles: ContactRole[];
  selected?: ContactRole[];
  defaultSelected?: ContactRole[];
  onToggle?: (role: ContactRole) => void;
}) {
  const t = useTranslations("contactRole");
  const th = useTranslations("contactRoleHint");

  return (
    <div className="flex flex-wrap gap-2">
      {roles.map((role) => (
        <ToggleChip
          key={role}
          title={th(role)}
          name={onToggle ? undefined : "roles"}
          value={role}
          checked={selected ? selected.includes(role) : undefined}
          defaultChecked={defaultSelected ? defaultSelected.includes(role) : undefined}
          onChange={onToggle ? () => onToggle(role) : undefined}
        >
          {t(role)}
        </ToggleChip>
      ))}
    </div>
  );
}
