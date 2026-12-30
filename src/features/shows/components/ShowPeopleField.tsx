"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { MultiSelect, type SelectGroup, type SelectOption } from "@/components/ui/MultiSelect";
import { QuickCreateContact } from "@/features/contacts/components/QuickCreateContact";
import { CONTACT_KIND_ICON, type ContactRole } from "@/features/contacts/kinds";
import type { ShowDraft, ShowRole } from "@/features/shows/show-draft";
import type { BandMember, ContactDetails } from "@/lib/api/types";

// Role in the contact list that fits the role at the show: these contacts are suggested, and new ones get it
const FITTING: Record<ShowRole, ContactRole | null> = {
  venue: "venue",
  promoter: "promoter",
  contact: null,
  crew: "service",
  photo: "service",
  driver: "service",
};

// Contacts and band members share one list, so their IDs get a prefix
const CONTACT = "contact-";
const BAND = "band-";

function idsWith(prefix: string, ids: string[]): number[] {
  return ids.filter((id) => id.startsWith(prefix)).map((id) => Number(id.slice(prefix.length)));
}

/**
 * Everyone in one role at a show, chosen from the contact list; drivers also from the band. A missing contact is
 * created right in the list.
 */
export function ShowPeopleField({
  role,
  draft,
  changed,
  contacts,
  bandMembers,
  onChange,
  onCreated,
}: {
  role: ShowRole;
  draft: ShowDraft;
  changed: boolean;
  // The whole contact list by name
  contacts: ContactDetails[];
  // Everyone with an account
  bandMembers: BandMember[];
  onChange: (changes: Pick<ShowDraft, "contacts" | "bandDrivers">) => void;
  // A new contact, to add it to the list
  onCreated: (details: ContactDetails) => void;
}) {
  const t = useTranslations("showContacts");
  const tp = useTranslations("contactPicker");
  const tr = useTranslations("contactRole");
  const router = useRouter();
  const byId = new Map(contacts.map((d) => [d.contact.id, d]));
  const fitting = FITTING[role];
  const onlyKind = role === "venue" ? "organization" : undefined;

  function option({ contact: c, roles, links }: ContactDetails): SelectOption {
    const sub = [
      roles.map((r) => tr(r)).join(", "),
      links.map((l) => (l.position ? `${l.position} · ${l.contact.name}` : l.contact.name)).join(", "),
      c.location,
    ];
    return {
      id: `${CONTACT}${c.id}`,
      name: c.name,
      icon: CONTACT_KIND_ICON[c.kind],
      sub: sub.filter(Boolean).join(" · "),
    };
  }

  function bandOption(m: BandMember): SelectOption {
    return { id: `${BAND}${m.id}`, name: m.username, icon: "🎸" };
  }

  // Suggested first: whoever has the fitting role, for promoters also the venue (clubs often book themselves), and as
  // people to talk to those of venue and promoters
  function isSuggested(d: ContactDetails): boolean {
    if (role === "contact") {
      const organizations = [...draft.contacts.venue, ...draft.contacts.promoter];
      return d.contact.kind === "person" && d.links.some((l) => organizations.includes(l.contact.id));
    }
    if (role === "promoter" && draft.contacts.venue.includes(d.contact.id)) return true;
    return fitting !== null && d.roles.includes(fitting);
  }

  const allowed = contacts.filter((d) => !onlyKind || d.contact.kind === onlyKind);
  const suggested = allowed.filter(isSuggested);
  const rest = allowed.filter((d) => !suggested.includes(d));
  // Mostly people are looked for, except for venue and promoters
  const peopleFirst =
    role === "venue" || role === "promoter"
      ? rest
      : [...rest.filter((d) => d.contact.kind === "person"), ...rest.filter((d) => d.contact.kind !== "person")];
  const band = role === "driver" ? bandMembers : [];
  const groups: SelectGroup[] = [
    { title: t("fromBand"), options: band.map(bandOption) },
    { title: t("suggested"), options: suggested.map(option) },
    { title: band.length + suggested.length > 0 ? tp("allContacts") : undefined, options: peopleFirst.map(option) },
  ];

  const chosen = [
    ...band.filter((m) => draft.bandDrivers.includes(m.id)).map(bandOption),
    ...draft.contacts[role].flatMap((id) => byId.get(id) ?? []).map(option),
  ];

  return (
    <MultiSelect
      label={t(`roles.${role}`)}
      changed={changed}
      groups={groups}
      chosen={chosen}
      single={role === "venue"}
      searchPlaceholder={t("searchPlaceholder")}
      emptyText={tp("empty")}
      onChange={(ids) =>
        onChange({
          contacts: { ...draft.contacts, [role]: idsWith(CONTACT, ids) },
          bandDrivers: role === "driver" ? idsWith(BAND, ids) : draft.bandDrivers,
        })
      }
      create={{
        label: (search) => (search ? tp("createNamed", { name: search }) : tp("createNew")),
        form: (search, done, cancel) => (
          <QuickCreateContact
            defaultName={search}
            defaultKind={role === "venue" || role === "promoter" ? "organization" : "person"}
            onlyKind={onlyKind}
            role={fitting}
            existingNames={new Set(contacts.map((d) => d.contact.name.toLowerCase()))}
            onCreated={(details) => {
              onCreated(details);
              done(`${CONTACT}${details.contact.id}`);
              router.refresh();
            }}
            onCancel={cancel}
          />
        ),
      }}
    />
  );
}
