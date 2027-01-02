import type { BandMember, Contact, Show, ShowContact, ShowRow } from "@/lib/api/types";
import { mapsSearchUrl } from "@/lib/maps";

// Free-text infos in a fixed order, empty fields are left out (web page and PDF).
// The keys are the headings in the messages under "showInfo".
export const LOGISTICS_FIELDS = ["fee", "travel", "hotel", "tech", "notes"] as const;
export type LogisticsField = (typeof LOGISTICS_FIELDS)[number];

export function logisticsBlocks(show: Show): [field: LogisticsField, text: string][] {
  return LOGISTICS_FIELDS.flatMap((field) => {
    const text = show[field];
    return text ? [[field, text] as [LogisticsField, string]] : [];
  });
}

type Venue = Pick<Contact, "name" | "street" | "location">;

// Venue and its address in one line, e.g. "Moritzbastei, Kurt-Masur-Platz 1, 04109 Leipzig"
export function place(venue: Venue | null | undefined): string {
  return venue ? [venue.name, venue.street, venue.location].filter(Boolean).join(", ") : "";
}

export function mapsLink(venue: Venue | null | undefined): string | null {
  return place(venue) ? mapsSearchUrl(place(venue)) : null;
}

// The venue of a show, an organization from the contacts
export function venueOf(contacts: ShowContact[]): Contact | null {
  return contactsOf(contacts, "venue")[0]?.contact ?? null;
}

// Guests including their plus-ones
export function guestCount(guests: { plusOnes: number }[]): number {
  return guests.reduce((sum, g) => sum + 1 + g.plusOnes, 0);
}

// Who comes along to a show, in this order everywhere. Drivers can also be band members, see bandDrivers of a show.
export const CREW_ROLES = ["crew", "photo", "driver"] as const satisfies readonly ShowContact["role"][];
export type CrewRole = (typeof CREW_ROLES)[number];

// Who is there already: where the show takes place, who runs it and who to talk to
export const ON_SITE_ROLES = ["venue", "promoter", "contact"] as const satisfies readonly ShowContact["role"][];

// The people of a show for the daysheet and the export; the venue has a place of its own there. The labels are in the
// messages under "showContacts.roles".
export const PEOPLE_ROLES = ["promoter", "contact", ...CREW_ROLES] as const satisfies readonly ShowContact["role"][];
export type PeopleRole = (typeof PEOPLE_ROLES)[number];

// The contacts of a show in one role, in their order
export function contactsOf(contacts: ShowContact[], role: ShowContact["role"]): ShowContact["details"][] {
  return contacts.filter((c) => c.role === role).map((c) => c.details);
}

// Band members who have a role at a show, they can only be drivers
function bandIn(bandDrivers: BandMember[], role: ShowContact["role"]): BandMember[] {
  return role === "driver" ? bandDrivers : [];
}

// Who has a role at a show in the list, band members first. Only contacts have a contactId.
export function crewOf(row: ShowRow, role: CrewRole): { key: string; name: string; contactId: number | null }[] {
  const contacts = { crew: row.crew, photo: row.photo, driver: row.drivers }[role];
  return [
    ...bandIn(row.bandDrivers, role).map((m) => ({ key: `band-${m.id}`, name: m.username, contactId: null })),
    ...contacts.map((c) => ({ key: `contact-${c.id}`, name: c.name, contactId: c.id })),
  ];
}

// What a person does, preferably at one of the show's promoters, e.g. "Booking · Conne Island"
function positionAt(details: ShowContact["details"], promoterIds: number[]): string | null {
  const links = details.contact.kind === "person" ? details.links : [];
  const link = links.find((l) => promoterIds.includes(l.contact.id)) ?? links[0];
  if (!link) return null;
  return link.position ? `${link.position} · ${link.contact.name}` : link.contact.name;
}

// Everyone who has one role at a show: the band members, who are listed first everywhere, and the contacts in their
// order, each with what they do (see positionAt)
type RolePeople<R extends ShowContact["role"]> = {
  role: R;
  band: BandMember[];
  contacts: { details: ShowContact["details"]; position: string | null }[];
};

// The people of a show for each of the roles, also for roles that nobody has
export function peopleOf<R extends ShowContact["role"]>(
  roles: readonly R[],
  contacts: ShowContact[],
  bandDrivers: BandMember[],
): RolePeople<R>[] {
  const promoterIds = contactsOf(contacts, "promoter").map((d) => d.contact.id);
  return roles.map((role) => ({
    role,
    band: bandIn(bandDrivers, role),
    contacts: contactsOf(contacts, role).map((details) => ({ details, position: positionAt(details, promoterIds) })),
  }));
}
