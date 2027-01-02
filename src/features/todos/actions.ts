"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api, formBody } from "@/lib/api/client";
import { idOf } from "@/lib/api/path";
import type { Created } from "@/lib/api/types";
import { changeIdList, toggled } from "@/lib/view-cookie";
import { COLLAPSED_PROJECTS_COOKIE, parseCollapsedProjects } from "./collapsed";

// The Server Actions only pass the forms on to the API, which validates and saves.

const TODOS = "/todos";
const PROJECTS = `${TODOS}/projects`;

function refresh() {
  // The dashboard shows them as well
  revalidatePath("/");
  revalidatePath(TODOS);
  revalidatePath(`${TODOS}/[id]`, "page");
}

export async function saveTodo(formData: FormData) {
  const body = formBody(formData, { omit: ["id"] });
  if (formData.get("id")) {
    const id = idOf(formData.get("id"));
    await api.put(`${TODOS}/${id}`, body);
    refresh();
    redirect(`${TODOS}/${id}?saved=1`);
  }
  await api.post<Created>(TODOS, body);
  refresh();
  redirect(TODOS);
}

export async function setTodoDone(formData: FormData) {
  await api.put(`${TODOS}/${idOf(formData.get("id"))}/done`, { done: formData.get("done") === "true" });
  refresh();
}

// From the list, which stays open with its filters
export async function deleteTodoInList(id: number) {
  await api.delete(`${TODOS}/${idOf(String(id))}`);
  refresh();
}

// From the page of the to-do, which is gone afterwards
export async function deleteTodo(formData: FormData) {
  await deleteTodoInList(Number(formData.get("id")));
  redirect(TODOS);
}

export async function saveProject(formData: FormData) {
  const body = formBody(formData, { omit: ["id"] });
  if (formData.get("id")) await api.put(`${PROJECTS}/${idOf(formData.get("id"))}`, body);
  else await api.post<Created>(PROJECTS, body);
  refresh();
  redirect(TODOS);
}

async function changeCollapsed(change: (ids: string[]) => string[]) {
  changeIdList(await cookies(), COLLAPSED_PROJECTS_COOKIE, parseCollapsedProjects, change);
}

export async function deleteProject(formData: FormData) {
  const id = idOf(formData.get("id"));
  await api.delete(`${PROJECTS}/${id}`);
  await changeCollapsed((ids) => ids.filter((i) => i !== id));
  refresh();
  redirect(TODOS);
}

// Toggles one project. Toggling instead of sending the whole list, so quick taps in a row all arrive.
export async function toggleProject(projectId: number) {
  const id = idOf(String(projectId));
  await changeCollapsed((ids) => toggled(ids, id));
}
