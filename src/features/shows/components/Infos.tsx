import { useTranslations } from "next-intl";
import { PhoneLink } from "@/features/contacts/components/ContactChannels";
import type { BandMember, Show, ShowContact } from "@/lib/api/types";
import { PEOPLE_ROLES, logisticsBlocks, peopleOf } from "@/features/shows/infos";

export function InfoBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="section-title">{title}</h3>
      <div className="mt-1 text-sm whitespace-pre-line">{children}</div>
    </div>
  );
}

// Promoters, people to talk to and crew with phone and email, for the daysheet
export function ContactsInfo({ contacts, bandDrivers }: { contacts: ShowContact[]; bandDrivers: BandMember[] }) {
  const t = useTranslations("showContacts");
  return (
    <>
      {peopleOf(PEOPLE_ROLES, contacts, bandDrivers).map(({ role, band, contacts: list }) => {
        if (list.length === 0 && band.length === 0) return null;
        return (
          <InfoBlock key={role} title={t(`roles.${role}`)}>
            <ul className="space-y-2 whitespace-normal">
              {band.map((m) => (
                <li key={`band-${m.id}`} className="font-medium">
                  {m.username}
                </li>
              ))}
              {list.map(({ details: { contact }, position }) => (
                <li key={contact.id}>
                  <div className="font-medium">{contact.name}</div>
                  {position && <div className="text-zinc-500">{position}</div>}
                  {contact.phone && <PhoneLink phone={contact.phone} className="block" />}
                  {contact.email && (
                    <a href={`mailto:${contact.email}`} className="block link">
                      {contact.email}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </InfoBlock>
        );
      })}
    </>
  );
}

export function LogisticsInfo({ show }: { show: Show }) {
  const t = useTranslations("showInfo");
  return (
    <>
      {logisticsBlocks(show).map(([field, text]) => (
        <InfoBlock key={field} title={t(field)}>
          {text}
        </InfoBlock>
      ))}
    </>
  );
}
