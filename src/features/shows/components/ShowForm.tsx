"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { DataList, SelectField, TextAreaField, TextField } from "@/components/ui/Field";
import { SaveBar } from "@/components/ui/SaveBar";
import { useDraft } from "@/components/ui/use-draft";
import { saveShow } from "@/features/shows/actions";
import { ON_SITE_ROLES, CREW_ROLES } from "@/features/shows/infos";
import {
  countChanges,
  draftFrom,
  isFieldChanged,
  isRoleChanged,
  saveBody,
  type ShowField,
  type ShowRole,
} from "@/features/shows/show-draft";
import { SHOW_STATUSES } from "@/features/shows/status";
import type { BandMember, ContactDetails, PackingListSummary, ShowDetails } from "@/lib/api/types";
import { ShowPeopleField } from "./ShowPeopleField";

/**
 * Everything about a show that is set once, for a new show and to edit one: details, contacts, crew and logistics in
 * one draft, saved with one button. What changes all the time (running order, guest list, packing) is on its page.
 */
export function ShowForm({
  details,
  tours,
  packingLists,
  allContacts,
  bandMembers,
}: {
  // Without it, a new show
  details?: ShowDetails;
  tours: string[];
  packingLists: PackingListSummary[];
  // The whole contact list, to pick from
  allContacts: ContactDetails[];
  // Everyone with an account, they can be drivers
  bandMembers: BandMember[];
}) {
  const t = useTranslations("showForm");
  const ts = useTranslations("showStatus");
  const ti = useTranslations("showInfo");
  const tp = useTranslations("showContacts");
  const tc = useTranslations("common");
  const router = useRouter();
  const showId = details?.show.id ?? null;

  // The loading state of the show page is shorter than the form, and the browser would keep the position at its end
  function leave(href: string) {
    window.scrollTo(0, 0);
    router.push(href);
  }

  const editor = useDraft({
    initial: draftFrom(details),
    save: async (draft) => {
      const id = await saveShow(showId, saveBody(draft));
      leave(`/shows/${id}`);
      return draft;
    },
    compare: countChanges,
  });
  const { draft, saved, update } = editor;

  // Contacts created here are in the list right away, before the page has them too
  const [created, setCreated] = useState<ContactDetails[]>([]);
  const known = new Set(allContacts.map((d) => d.contact.id));
  const contacts = [...created.filter((d) => !known.has(d.contact.id)), ...allContacts];

  function field(name: ShowField) {
    return {
      name,
      value: draft.fields[name],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
        update({ ...draft, fields: { ...draft.fields, [name]: e.target.value } }),
      changed: showId !== null && isFieldChanged(draft, saved, name),
    };
  }

  function people(roles: readonly ShowRole[]) {
    return roles.map((role) => (
      <ShowPeopleField
        key={role}
        role={role}
        draft={draft}
        changed={showId !== null && isRoleChanged(draft, saved, role)}
        contacts={contacts}
        bandMembers={bandMembers}
        onChange={(changes) => update((current) => ({ ...current, ...changes }))}
        onCreated={(contact) => setCreated((list) => [contact, ...list])}
      />
    ));
  }

  return (
    <form {...editor.form} className="space-y-6">
      <fieldset disabled={editor.saving} className="space-y-6">
        <Card title={t("show")}>
          <div className="grid gap-3 sm:grid-cols-[auto_1fr_auto]">
            <TextField label={t("date")} type="date" required inputClassName="w-44" {...field("date")} />
            <TextField
              label={t("title")}
              required
              placeholder={t("titlePlaceholder")}
              {...field("title")}
              autoFocus={showId === null}
            />
            <SelectField
              label={t("status")}
              options={SHOW_STATUSES.map((s) => ({ value: s, label: ts(s) }))}
              {...field("status")}
            />
          </div>
          <TextField label={t("tour")} list="tours" placeholder={t("tourPlaceholder")} {...field("tour")} />
          <DataList id="tours" values={tours} />
        </Card>

        <Card title={tp("onSite")}>
          <div className="grid gap-3 sm:grid-cols-2">{people(ON_SITE_ROLES)}</div>
        </Card>

        <Card title={tp("comingAlong")}>
          <div className="grid gap-3 sm:grid-cols-2">{people(CREW_ROLES)}</div>
        </Card>

        <Card title={t("deal")}>
          <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
            <TextField label={ti("fee")} placeholder={t("feePlaceholder")} {...field("fee")} />
            <TextField label={t("guestQuota")} type="number" min={0} inputMode="numeric" {...field("guestQuota")} />
          </div>
        </Card>

        <Card title={t("logistics")}>
          <div className="grid gap-3 sm:grid-cols-2">
            <TextAreaField label={ti("travel")} placeholder={t("travelPlaceholder")} {...field("travel")} />
            <TextAreaField label={ti("hotel")} placeholder={t("hotelPlaceholder")} {...field("hotel")} />
            <TextAreaField label={ti("tech")} placeholder={t("techPlaceholder")} {...field("tech")} />
            <TextAreaField label={ti("notes")} placeholder={t("notesPlaceholder")} {...field("notes")} />
          </div>
          <SelectField
            label={t("packingList")}
            hint={t("packingListHint")}
            className="sm:max-w-xs"
            options={[
              { value: "", label: t("noPackingList") },
              ...packingLists.map((p) => ({ value: p.packingList.id, label: p.packingList.name })),
            ]}
            {...field("packingListId")}
          />
        </Card>
      </fieldset>

      <SaveBar
        status={editor.status}
        changes={showId === null ? undefined : editor.changes}
        saveLabel={showId === null ? t("create") : undefined}
        onDiscard={() => leave(showId === null ? "/shows" : `/shows/${showId}`)}
        discardLabel={tc("cancel")}
        alwaysVisible
      />
    </form>
  );
}
