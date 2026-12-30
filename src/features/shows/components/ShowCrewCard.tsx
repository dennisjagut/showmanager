"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useOptimistic, useState, useTransition } from "react";
import { Card } from "@/components/ui/Card";
import { ToggleChip } from "@/components/ui/ToggleChip";
import { ContactPicker } from "@/features/contacts/components/ContactPicker";
import { setShowCrew } from "@/features/shows/actions";
import { CREW_ROLES, type CrewRole, contactsOf } from "@/features/shows/infos";
import type { BandMember, ContactDetails, ShowContact } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { ContactRoleSection } from "./ContactRoleSection";

// IDs per role: contacts, and the band members who drive
type Ids = Record<CrewRole, number[]> & { band: number[] };

/**
 * Crew, photographers and drivers of a show. They come from the contact list like the other contacts of the show;
 * band members can drive too and are switched on with a tap. Every change saves right away.
 */
export function ShowCrewCard({
  showId,
  contacts,
  bandDrivers,
  allContacts,
  bandMembers,
}: {
  showId: number;
  contacts: ShowContact[];
  bandDrivers: BandMember[];
  // The whole contact list, to pick from
  allContacts: ContactDetails[];
  // Everyone with an account
  bandMembers: BandMember[];
}) {
  const t = useTranslations("showContacts");
  const tr = useTranslations("contactRole");
  const router = useRouter();
  const [picking, setPicking] = useState(false);
  // Stays while the drawer closes, so it keeps its content
  const [role, setRole] = useState<CrewRole>("crew");
  const [saving, startSaving] = useTransition();
  const contactIds = (r: CrewRole) => contactsOf(contacts, r).map((d) => d.contact.id);
  const [ids, setOptimistic] = useOptimistic<Ids>({
    crew: contactIds("crew"),
    photo: contactIds("photo"),
    driver: contactIds("driver"),
    band: bandDrivers.map((m) => m.id),
  });
  const details = new Map(allContacts.map((d) => [d.contact.id, d]));
  const promoterIds = contactsOf(contacts, "promoter").map((d) => d.contact.id);

  function save(changes: Partial<Ids>, then?: () => void) {
    const next = { ...ids, ...changes };
    startSaving(async () => {
      setOptimistic(next);
      await setShowCrew(showId, {
        crew: next.crew,
        photo: next.photo,
        drivers: next.driver,
        bandDrivers: next.band,
      });
      then?.();
    });
  }

  function open(r: CrewRole) {
    setRole(r);
    setPicking(true);
    // Contacts added in another tab meanwhile show up in the list
    router.refresh();
  }

  const without = (list: number[], id: number) => list.filter((x) => x !== id);
  // Sound, light, photo, transport … are most likely the ones to pick
  const services = allContacts.filter((d) => d.roles.includes("service")).map((d) => d.contact.id);

  return (
    <Card title={t("crewTitle")} className={cn("space-y-4", saving && "opacity-70 transition-opacity")}>
      {CREW_ROLES.map((r) => (
        <ContactRoleSection
          key={r}
          role={r}
          contacts={ids[r].flatMap((id) => details.get(id) ?? [])}
          promoterIds={promoterIds}
          addLabel={t(`add.${r}`)}
          saving={saving}
          onAdd={() => open(r)}
          onRemove={(id) => save({ [r]: without(ids[r], id) })}
          empty={ids[r].length === 0 && (r !== "driver" || ids.band.length === 0)}
        >
          {r === "driver" && bandMembers.length > 0 && (
            <fieldset disabled={saving} className="py-1">
              <legend className="label">{t("fromBand")}</legend>
              <div className="flex flex-wrap gap-2">
                {bandMembers.map((m) => (
                  <ToggleChip
                    key={m.id}
                    checked={ids.band.includes(m.id)}
                    onChange={(e) => save({ band: e.target.checked ? [...ids.band, m.id] : without(ids.band, m.id) })}
                  >
                    {m.username}
                  </ToggleChip>
                ))}
              </div>
            </fieldset>
          )}
        </ContactRoleSection>
      ))}

      <ContactPicker
        open={picking}
        onClose={() => setPicking(false)}
        title={t(`pick.${role}`)}
        description={t("pickHint")}
        contacts={allContacts}
        selected={ids[role]}
        defaults={{ kind: "person", role: null }}
        suggested={{ label: tr("service"), ids: services }}
        saving={saving}
        onConfirm={(picked) => save({ [role]: picked }, () => setPicking(false))}
      />
    </Card>
  );
}
