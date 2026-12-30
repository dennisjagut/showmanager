"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { SelectField, TextField } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { createRevision, createSong } from "@/features/songs/actions";
import { SONG_STATUSES } from "@/features/songs/status";
import { UploadError, uploadFile, type UploadErrorCode } from "@/features/songs/upload";
import type { SongStatus } from "@/lib/api/types";

// Uploads an audio file as a new song or, with `songId`, as a new revision of a song
export function UploadForm({ songId }: { songId?: number }) {
  const t = useTranslations("songUpload");
  const ts = useTranslations("songStatus");
  const [title, setTitle] = useState("");
  // Sent share from 0 to 1, null while nothing is uploading
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<UploadErrorCode | null>(null);
  const [saving, startSaving] = useTransition();
  const busy = progress !== null || saving;

  async function submit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const file = form.get("file");
    if (busy || !(file instanceof File)) return;
    setError(null);
    setProgress(0);
    try {
      const uploadId = await uploadFile(file, setProgress);
      const body = { uploadId, fileName: file.name, note: String(form.get("note") ?? "") };
      startSaving(async () => {
        // Leaves the page if it worked
        const code =
          songId === undefined
            ? await createSong({ ...body, title, status: form.get("status") as SongStatus })
            : await createRevision(songId, body);
        setError(code);
      });
    } catch (e) {
      setError(e instanceof UploadError ? e.code : "failed");
    } finally {
      setProgress(null);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <TextField
        label={t("file")}
        hint={t("fileHint")}
        name="file"
        type="file"
        // iOS only knows the types, others go by the ending
        accept="audio/mpeg,audio/wav,audio/x-wav,.mp3,.wav"
        required
        disabled={busy}
        onChange={(e) => {
          setError(null);
          const name = e.target.files?.[0]?.name;
          // A suggestion, only as long as nothing was typed
          if (name && !title) setTitle(name.replace(/\.[^.]+$/, "").replaceAll("_", " "));
        }}
      />
      {songId === undefined && (
        <>
          <TextField
            label={t("title")}
            name="title"
            required
            autoComplete="off"
            disabled={busy}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t("titlePlaceholder")}
          />
          <SelectField
            label={t("status")}
            name="status"
            disabled={busy}
            options={SONG_STATUSES.map((s) => ({ value: s, label: ts(s) }))}
          />
        </>
      )}
      {songId !== undefined && (
        <TextField
          label={t("note")}
          name="note"
          autoComplete="off"
          disabled={busy}
          placeholder={t("notePlaceholder")}
        />
      )}
      {error && <Notice tone="danger">{t(`errors.${error}`)}</Notice>}
      {busy ? (
        <div role="status" className="space-y-1.5">
          <div className="h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div
              className={`h-full rounded-full bg-brand-600 transition-[width] ${saving ? "animate-pulse" : ""}`}
              style={{ width: `${100 * (progress ?? 1)}%` }}
            />
          </div>
          <p className="text-sm text-zinc-500">
            {progress === null ? t("converting") : t("uploading", { percent: Math.round(100 * progress) })}{" "}
            {t("keepOpen")}
          </p>
        </div>
      ) : (
        <button type="submit" className="btn-primary pointer-coarse:min-h-11">
          {t(songId === undefined ? "createSong" : "createRevision")}
        </button>
      )}
    </form>
  );
}
