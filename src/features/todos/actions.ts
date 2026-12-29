"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api, formBody } from "@/lib/api/client";
import { idOf } from "@/lib/api/path";
import type { Created } from "@/lib/api/types";
import { parseSubject, subjectHref } from "./subject";

// The Server Actions only pass the forms on to the API, which validates and saves.

const TODOS = "/todos";

// Shows and festivals list their to-dos, so they are refreshed too
function refresh() {
  revalidatePath(TODOS);
  revalidatePath(`${TODOS}/[id]`, "page");
  revalidatePath("/shows/[id]", "page");
  revalidatePath("/festivals/[id]", "page");
}

export async function saveTodo(formData: FormData) {
  const subject = parseSubject(formData.get("subject"));
  const body = {
    ...formBody(formData, { omit: ["id", "subject", "from"] }),
    showId: subject?.kind === "show" ? subject.id : null,
    festivalId: subject?.kind === "festival" ? subject.id : null,
  };
  if (formData.get("id")) {
    const id = idOf(formData.get("id"));
    await api.put(`${TODOS}/${id}`, body);
    refresh();
    redirect(`${TODOS}/${id}?saved=1`);
  }
  await api.post<Created>(TODOS, body);
  refresh();
  // Back to the show or festival the form was opened from
  const from = parseSubject(formData.get("from"));
  redirect(from ? subjectHref(from) : TODOS);
}

export async function setTodoDone(formData: FormData) {
  await api.put(`${TODOS}/${idOf(formData.get("id"))}/done`, { done: formData.get("done") === "true" });
  refresh();
}

export async function deleteTodo(formData: FormData) {
  await api.delete(`${TODOS}/${idOf(formData.get("id"))}`);
  refresh();
  redirect(TODOS);
}
