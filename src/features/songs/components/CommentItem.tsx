"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { ActionButton, RemoveButton } from "@/components/ui/ActionButton";
import { CheckButton } from "@/components/ui/CheckButton";
import { Notice } from "@/components/ui/Notice";
import { Spinner } from "@/components/ui/Spinner";
import { addReply, deleteComment, deleteReply, setCommentDone } from "@/features/songs/actions";
import type { CommentDetails } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { formatTimestampDate } from "@/lib/dates";
import { submitOnShortcut } from "./submit-on-shortcut";
import { commentElementId } from "./use-selected-comments";

// One comment with its replies: check it off, answer or delete it
export function CommentItem({
  details,
  time,
  highlighted = false,
}: {
  details: CommentDetails;
  // Jumps to the comment
  time: React.ReactNode;
  highlighted?: boolean;
}) {
  const t = useTranslations("songComments");
  const locale = useLocale();
  const [replying, setReplying] = useState(false);
  const { comment, author, replies } = details;
  const done = !!comment.doneAt;

  return (
    <li
      id={commentElementId(comment.id)}
      className={cn(
        "flex scroll-my-4 items-start rounded-md transition-colors",
        highlighted && "bg-brand-50 dark:bg-brand-950/40",
      )}
    >
      <CheckButton
        action={setCommentDone}
        values={{ id: comment.id, done: String(!done) }}
        done={done}
        label={t(done ? "uncheck" : "check", { text: comment.text })}
        formClassName="shrink-0"
      />
      <div className="min-w-0 flex-1 space-y-1 py-2 pr-2 text-sm">
        <div className="flex flex-wrap items-baseline gap-x-2 text-xs text-zinc-500">
          <span className="text-sm">{time}</span>
          <span className="font-medium text-zinc-700 dark:text-zinc-300">{author ?? t("formerMember")}</span>
          <span>{formatTimestampDate(comment.createdDate, locale)}</span>
        </div>
        <p className={cn("break-words whitespace-pre-line", done && "text-zinc-500 line-through")}>{comment.text}</p>
        {replies.length > 0 && (
          <ul className="space-y-1 border-l-2 border-zinc-200 pl-3 dark:border-zinc-700">
            {replies.map(({ reply, author: replyAuthor }) => (
              <li key={reply.id} className="flex items-start gap-2">
                <div className="min-w-0 flex-1 py-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 text-xs text-zinc-500">
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">
                      {replyAuthor ?? t("formerMember")}
                    </span>
                    <span>{formatTimestampDate(reply.createdDate, locale)}</span>
                  </div>
                  <p className="break-words whitespace-pre-line">{reply.text}</p>
                </div>
                <RemoveButton
                  action={deleteReply}
                  values={{ id: reply.id }}
                  label={t("deleteReply", { text: reply.text })}
                  confirm={t("deleteReplyConfirm")}
                />
              </li>
            ))}
          </ul>
        )}
        {replying ? (
          <ReplyForm commentId={comment.id} close={() => setReplying(false)} />
        ) : (
          <div className="flex gap-4 text-xs">
            <button type="button" onClick={() => setReplying(true)} className="link pointer-coarse:min-h-9">
              {t("reply")}
            </button>
            <ActionButton
              action={deleteComment}
              values={{ id: comment.id }}
              confirm={t("deleteConfirm", { count: replies.length })}
              className="text-rose-700 underline-offset-2 hover:underline dark:text-rose-400 pointer-coarse:min-h-9"
            >
              {t("delete")}
            </ActionButton>
          </div>
        )}
      </div>
    </li>
  );
}

function ReplyForm({ commentId, close }: { commentId: number; close: () => void }) {
  const t = useTranslations("songComments");
  const tc = useTranslations("common");
  const [text, setText] = useState("");
  const [failed, setFailed] = useState(false);
  const [saving, startSaving] = useTransition();

  function submit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving || !text.trim()) return;
    setFailed(false);
    startSaving(async () => {
      try {
        await addReply(commentId, text);
        close();
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <textarea
        rows={2}
        required
        autoFocus
        aria-label={t("replyLabel")}
        value={text}
        readOnly={saving}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={submitOnShortcut}
        className="input"
      />
      <div className="flex gap-2">
        <button type="submit" disabled={saving || !text.trim()} className="btn-primary pointer-coarse:min-h-11">
          {saving && <Spinner />}
          {t("sendReply")}
        </button>
        <button type="button" onClick={close} disabled={saving} className="btn-secondary pointer-coarse:min-h-11">
          {tc("cancel")}
        </button>
      </div>
      {failed && <Notice tone="danger">{t("error")}</Notice>}
    </form>
  );
}
