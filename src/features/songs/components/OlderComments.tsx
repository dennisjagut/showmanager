import Link from "next/link";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/Card";
import { formatTime } from "@/features/songs/time";
import type { RevisionDetails } from "@/lib/api/types";
import { CommentItem } from "./CommentItem";

// What is still open from an earlier revision. The same time may be another part of the song now, so these comments are
// not in the timeline; their time opens the revision they belong to.
export function OlderComments({ details }: { details: RevisionDetails }) {
  const t = useTranslations("songComments");
  const { number, songId } = details.revision;
  const open = details.comments.filter((c) => !c.comment.doneAt);
  if (open.length === 0) return null;

  return (
    <Card title={t("openFrom", { number })}>
      <ul className="space-y-1">
        {open.map((c) => {
          const time = formatTime(c.comment.position);
          return (
            <CommentItem
              key={c.comment.id}
              details={c}
              time={
                <Link
                  href={`/songs/${songId}?rev=${number}&t=${Math.floor(c.comment.position)}`}
                  aria-label={t("jumpIn", { time, number })}
                  title={t("jumpIn", { time, number })}
                  className="font-medium link tabular-nums"
                >
                  {time}
                </Link>
              }
            />
          );
        })}
      </ul>
    </Card>
  );
}
