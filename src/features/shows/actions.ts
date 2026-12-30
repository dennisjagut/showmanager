"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api, formBody } from "@/lib/api/client";
import { idOf } from "@/lib/api/path";
import type { Created, ScheduleTemplate, ShowContacts, ShowCrew, TemplatesSave } from "@/lib/api/types";

// The Server Actions only pass the forms on to the API, which validates and saves.

function refresh(showId: string) {
  // The dashboard shows the next one
  revalidatePath("/");
  revalidatePath("/shows");
  revalidatePath(`/shows/${showId}`);
  revalidatePath(`/shows/${showId}/daysheet`);
}

export async function saveShow(formData: FormData) {
  const body = formBody(formData, { omit: ["id"] });
  let id: string;
  if (formData.get("id")) {
    id = idOf(formData.get("id"));
    await api.put(`/shows/${id}`, body);
  } else {
    id = String((await api.post<Created>("/shows", body)).id);
  }
  refresh(id);
  redirect(`/shows/${id}`);
}

export async function deleteShow(formData: FormData) {
  await api.delete(`/shows/${idOf(formData.get("id"))}`);
  revalidatePath("/");
  revalidatePath("/shows");
  redirect("/shows");
}

export async function addScheduleItem(formData: FormData) {
  const showId = idOf(formData.get("showId"));
  await api.post(`/shows/${showId}/schedule`, formBody(formData, { omit: ["showId"] }));
  refresh(showId);
}

export async function deleteScheduleItem(formData: FormData) {
  const showId = idOf(formData.get("showId"));
  await api.delete(`/shows/${showId}/schedule/${idOf(formData.get("id"))}`);
  refresh(showId);
}

export async function addGuest(formData: FormData) {
  const showId = idOf(formData.get("showId"));
  await api.post(`/shows/${showId}/guests`, formBody(formData, { omit: ["showId"] }));
  refresh(showId);
}

export async function deleteGuest(formData: FormData) {
  const showId = idOf(formData.get("showId"));
  await api.delete(`/shows/${showId}/guests/${idOf(formData.get("id"))}`);
  refresh(showId);
}

// Links venue, promoters and people to talk to from the contact list, all of them at once in their order. The contacts
// show their shows, so their pages are refreshed too.
export async function setShowContacts(showId: number, body: ShowContacts) {
  const id = idOf(String(showId));
  await api.put(`/shows/${id}/contacts`, body);
  refresh(id);
  revalidatePath("/contacts/[id]", "page");
}

// Sets crew, photographers and drivers, all of them at once like the contacts
export async function setShowCrew(showId: number, body: ShowCrew) {
  const id = idOf(String(showId));
  await api.put(`/shows/${id}/crew`, body);
  refresh(id);
  revalidatePath("/contacts/[id]", "page");
}

// Picks the show's packing list right on the show page, without the edit form
export async function setPackingList(formData: FormData) {
  const showId = idOf(formData.get("showId"));
  await api.put(`/shows/${showId}/packing-list`, formBody(formData, { omit: ["showId"] }));
  refresh(showId);
}

// Checks an item of the show's packing list off (or not): stage "packed" before the trip, "repacked" after the show
export async function setPackingMark(formData: FormData) {
  const showId = idOf(formData.get("showId"));
  await api.put(`/shows/${showId}/packing/${idOf(formData.get("itemId"))}`, {
    stage: formData.get("stage"),
    done: formData.get("done") === "true",
  });
  refresh(showId);
}

// --- Templates for the running order ---

function refreshTemplates() {
  revalidatePath("/shows/templates");
  revalidatePath("/shows/[id]", "page");
}

// The editor sends the whole list; the answer has the IDs of new templates
export async function saveTemplates(body: TemplatesSave): Promise<ScheduleTemplate[]> {
  const list = await api.put<ScheduleTemplate[]>("/templates", body);
  refreshTemplates();
  return list;
}
