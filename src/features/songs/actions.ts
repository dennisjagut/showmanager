"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api, ApiError, formBody } from "@/lib/api/client";
import { idOf } from "@/lib/api/path";
import type { Created, RevisionCreate, SongCreate, SongStatus } from "@/lib/api/types";
import { uploadErrorCode, type UploadErrorCode } from "./upload";

// The Server Actions only pass the input on to the API, which validates and saves.

const SONGS = "/songs";

function refresh() {
  // The list, the pages of the songs and the comparison
  revalidatePath(SONGS, "layout");
}

// --- Songs and revisions, from a finished upload (upload.ts) ---

async function create(path: string, body: RevisionCreate): Promise<Created | { error: UploadErrorCode }> {
  try {
    return await api.post<Created>(path, body);
  } catch (error) {
    if (error instanceof ApiError) return { error: uploadErrorCode(error.detail) };
    throw error;
  }
}

// Opens the new song. Only returns if the file cannot be used.
export async function createSong(body: SongCreate): Promise<UploadErrorCode> {
  const result = await create(SONGS, body);
  if ("error" in result) return result.error;
  refresh();
  redirect(`${SONGS}/${result.id}`);
}

// Opens the song with the new revision. Only returns if the file cannot be used.
export async function createRevision(songId: number, body: RevisionCreate): Promise<UploadErrorCode> {
  const id = idOf(String(songId));
  const result = await create(`${SONGS}/${id}/revisions`, body);
  if ("error" in result) return result.error;
  refresh();
  redirect(`${SONGS}/${id}`);
}

export async function renameSong(formData: FormData) {
  const id = idOf(formData.get("id"));
  await api.put(`${SONGS}/${id}`, formBody(formData, { omit: ["id"] }));
  refresh();
  redirect(`${SONGS}/${id}`);
}

export async function setSongStatus(songId: number, status: SongStatus) {
  await api.put(`${SONGS}/${idOf(String(songId))}/status`, { status });
  refresh();
}

export async function deleteSong(formData: FormData) {
  await api.delete(`${SONGS}/${idOf(formData.get("id"))}`);
  refresh();
  redirect(SONGS);
}

export async function deleteRevision(formData: FormData) {
  await api.delete(`${SONGS}/revisions/${idOf(formData.get("id"))}`);
  refresh();
  redirect(`${SONGS}/${idOf(formData.get("songId"))}`);
}

// --- Comments ---

export async function addComment(revisionId: number, position: number, text: string) {
  await api.post<Created>(`${SONGS}/revisions/${idOf(String(revisionId))}/comments`, { position, text });
  refresh();
}

export async function setCommentDone(formData: FormData) {
  await api.put(`${SONGS}/comments/${idOf(formData.get("id"))}/done`, { done: formData.get("done") === "true" });
  refresh();
}

export async function deleteComment(formData: FormData) {
  await api.delete(`${SONGS}/comments/${idOf(formData.get("id"))}`);
  refresh();
}

export async function addReply(commentId: number, text: string) {
  await api.post<Created>(`${SONGS}/comments/${idOf(String(commentId))}/replies`, { text });
  refresh();
}

export async function deleteReply(formData: FormData) {
  await api.delete(`${SONGS}/replies/${idOf(formData.get("id"))}`);
  refresh();
}
