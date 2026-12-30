import Link from "next/link";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/Icon";
import { PhoneLink } from "@/features/contacts/components/ContactChannels";
import { CONTACT_KIND_ICON } from "@/features/contacts/kinds";
import { positionAt } from "@/features/shows/infos";
import type { ContactDetails, ShowContact } from "@/lib/api/types";

/** The contacts of a show in one role with phone and email, a button to add some and ✕ to remove one. */
export function ContactRoleSection({
  role,
  contacts,
  promoterIds,
  addLabel,
  saving,
  onAdd,
  onRemove,
  empty = contacts.length === 0,
  children,
}: {
  role: ShowContact["role"];
  contacts: ContactDetails[];
  promoterIds: number[];
  addLabel: string;
  saving: boolean;
  onAdd: () => void;
  onRemove: (contactId: number) => void;
  // Whether to say that nobody is entered yet
  empty?: boolean;
  // Between the heading and the contacts
  children?: React.ReactNode;
}) {
  const t = useTranslations("showContacts");
  return (
    <section className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">{t(`roles.${role}`)}</h3>
        <button type="button" onClick={onAdd} className="btn-secondary px-2.5 py-1 text-xs pointer-coarse:min-h-11">
          {addLabel}
        </button>
      </div>
      {empty && <p className="text-sm text-zinc-500">{t(`empty.${role}`)}</p>}
      {children}
      <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {contacts.map((d) => {
          const c = d.contact;
          const position = positionAt(d, promoterIds);
          const address = role === "venue" ? [c.street, c.location].filter(Boolean).join(", ") : null;
          return (
            <li key={c.id} className="flex items-start gap-2 py-2 text-sm">
              <span aria-hidden>{CONTACT_KIND_ICON[c.kind]}</span>
              <div className="min-w-0 flex-1">
                <Link href={`/contacts/${c.id}`} className="font-medium hover:underline">
                  {c.name}
                </Link>
                {address && <div className="text-xs text-zinc-500">{address}</div>}
                {position && <div className="text-xs text-zinc-500">{position}</div>}
                <div className="flex flex-wrap gap-x-3 text-xs">
                  {c.phone && <PhoneLink phone={c.phone} />}
                  {c.email && (
                    <a href={`mailto:${c.email}`} className="truncate link">
                      {c.email}
                    </a>
                  )}
                </div>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => onRemove(c.id)}
                aria-label={t("remove", { name: c.name })}
                title={t("remove", { name: c.name })}
                className="btn-danger shrink-0 px-2 py-1.5 pointer-coarse:min-h-11 pointer-coarse:min-w-11"
              >
                <Icon name="cross" className="h-4 w-4" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
