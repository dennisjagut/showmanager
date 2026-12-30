import type { BandMember, Show, ShowContact, ShowSave } from "@/lib/api/types";
import { contactsOf } from "./infos";

// The show while it is being created or edited. Nothing is saved until "Speichern", then the show is sent with everyone
// linked to it at once.

export const SHOW_FIELDS = [
  "date",
  "title",
  "status",
  "tour",
  "fee",
  "guestQuota",
  "travel",
  "hotel",
  "tech",
  "notes",
  "packingListId",
] as const;
export type ShowField = (typeof SHOW_FIELDS)[number];

export type ShowRole = ShowContact["role"];

export type ShowDraft = {
  fields: Record<ShowField, string>;
  // Contact IDs per role, in their order
  contacts: Record<ShowRole, number[]>;
  // Account IDs of the band members who drive
  bandDrivers: number[];
};

export function draftFrom(details?: { show: Show; contacts: ShowContact[]; bandDrivers: BandMember[] }): ShowDraft {
  const ids = (role: ShowRole) => contactsOf(details?.contacts ?? [], role).map((d) => d.contact.id);
  const fields = Object.fromEntries(SHOW_FIELDS.map((k) => [k, String(details?.show[k] ?? "")])) as Record<
    ShowField,
    string
  >;
  return {
    fields: { ...fields, status: details?.show.status ?? "option" },
    contacts: {
      venue: ids("venue"),
      promoter: ids("promoter"),
      contact: ids("contact"),
      crew: ids("crew"),
      photo: ids("photo"),
      driver: ids("driver"),
    },
    bandDrivers: details?.bandDrivers.map((m) => m.id) ?? [],
  };
}

export function saveBody({ fields, contacts, bandDrivers }: ShowDraft): ShowSave {
  return {
    ...fields,
    status: fields.status as Show["status"],
    guestQuota: fields.guestQuota ? Number(fields.guestQuota) : null,
    packingListId: fields.packingListId ? Number(fields.packingListId) : null,
    people: {
      venue: contacts.venue[0] ?? null,
      promoters: contacts.promoter,
      contacts: contacts.contact,
      crew: contacts.crew,
      photo: contacts.photo,
      drivers: contacts.driver,
      bandDrivers,
    },
  };
}

export function isFieldChanged(draft: ShowDraft, saved: ShowDraft, field: ShowField): boolean {
  return draft.fields[field].trim() !== saved.fields[field];
}

function sameIds(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((id, i) => id === b[i]);
}

// Band members are always listed by name, so their order does not count
function sorted(ids: number[]): number[] {
  return [...ids].sort((a, b) => a - b);
}

export function isRoleChanged(draft: ShowDraft, saved: ShowDraft, role: ShowRole): boolean {
  return (
    !sameIds(draft.contacts[role], saved.contacts[role]) ||
    (role === "driver" && !sameIds(sorted(draft.bandDrivers), sorted(saved.bandDrivers)))
  );
}

/** Changed fields, and each role with changed people as one change */
export function countChanges(draft: ShowDraft, saved: ShowDraft): number {
  const fields = SHOW_FIELDS.filter((k) => isFieldChanged(draft, saved, k)).length;
  const roles = (Object.keys(draft.contacts) as ShowRole[]).filter((r) => isRoleChanged(draft, saved, r)).length;
  return fields + roles;
}
