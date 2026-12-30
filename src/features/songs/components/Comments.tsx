"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { Spinner } from "@/components/ui/Spinner";
import { addComment } from "@/features/songs/actions";
import { formatTime } from "@/features/songs/time";
import type { RevisionDetails } from "@/lib/api/types";
import { CommentItem } from "./CommentItem";
import { submitOnShortcut } from "./submit-on-shortcut";

// The comments of a revision, with a field to add one at the current position
export function Comments({
  title,
  details,
  position,
  onSeek,
  selected,
}: {
  title?: string;
  details: RevisionDetails;
  position: number;
  onSeek: (position: number) => void;
  // IDs of the highlighted comments
  selected: number[];
}) {
  const t = useTranslations("songComments");
  return (
    <Card title={title ?? t("title")}>
      <CommentForm revisionId={details.revision.id} position={position} />
      {details.comments.length === 0 ? (
        <p className="text-sm text-zinc-500">{t("empty")}</p>
      ) : (
        <ul className="space-y-1">
          {details.comments.map((c) => (
            <CommentItem
              key={c.comment.id}
              details={c}
              highlighted={selected.includes(c.comment.id)}
              time={
                <button
                  type="button"
                  onClick={() => onSeek(c.comment.position)}
                  aria-label={t("jump", { time: formatTime(c.comment.position) })}
                  className="font-medium link tabular-nums"
                >
                  {formatTime(c.comment.position)}
                </button>
              }
            />
          ))}
        </ul>
      )}
    </Card>
  );
}

function CommentForm({ revisionId, position }: { revisionId: number; position: number }) {
  const t = useTranslations("songComments");
  const [text, setText] = useState("");
  // The song may go on while typing: the comment belongs to where it was when the field was tapped
  const [held, setHeld] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [saving, startSaving] = useTransition();
  const at = held ?? position;

  function submit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving || !text.trim()) return;
    setFailed(false);
    startSaving(async () => {
      try {
        await addComment(revisionId, at, text);
        setText("");
        setHeld(null);
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <label className="block">
        <span className="label tabular-nums">{t("new", { time: formatTime(at) })}</span>
        <textarea
          rows={2}
          required
          value={text}
          readOnly={saving}
          onChange={(e) => {
            setText(e.target.value);
            // After sending, the field is still focused
            setHeld(at);
          }}
          onFocus={() => setHeld(at)}
          onBlur={() => !text.trim() && setHeld(null)}
          onKeyDown={submitOnShortcut}
          placeholder={t("placeholder")}
          className="input"
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={saving || !text.trim()} className="btn-primary pointer-coarse:min-h-11">
          {saving && <Spinner />}
          {t("send")}
        </button>
        {text.trim() !== "" && formatTime(position) !== formatTime(at) && (
          <button
            type="button"
            onClick={() => setHeld(position)}
            className="btn-secondary tabular-nums pointer-coarse:min-h-11"
          >
            {t("moveTo", { time: formatTime(position) })}
          </button>
        )}
      </div>
      {failed && <Notice tone="danger">{t("error")}</Notice>}
    </form>
  );
}
