"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api, formBody } from "@/lib/api/client";
import { idOf } from "@/lib/api/path";
import type { Created, ScheduleTemplate, ShowSave, TemplatesSave } from "@/lib/api/types";

// The Server Actions only pass the forms on to the API, which validates and saves.

function refresh(showId: string) {
  // The dashboard shows the next one
  revalidatePath("/");
  revalidatePath("/shows");
  revalidatePath(`/shows/${showId}`);
  revalidatePath(`/shows/${showId}/daysheet`);
}

// The form sends the whole show with its contacts and crew, null for a new one; the answer is its ID
export async function saveShow(showId: number | null, body: ShowSave): Promise<number> {
  let id = showId;
  if (id === null) id = (await api.post<Created>("/shows", body)).id;
  else await api.put(`/shows/${idOf(String(id))}`, body);
  refresh(String(id));
  // The contacts show their shows
  revalidatePath("/contacts/[id]", "page");
  return id;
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
