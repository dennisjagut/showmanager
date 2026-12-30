import type { CommentDetails } from "@/lib/api/types";

// Comments that are at most this many seconds apart share one marker in the timeline
const GROUP_SECONDS = 5;

export type Marker = {
  // Seconds, where its first open comment is; without an open one its first comment
  position: number;
  comments: CommentDetails[];
  open: number;
};

// The markers of the timeline. `comments` are in the order of the song, as they come from the API.
export function markersOf(comments: CommentDetails[]): Marker[] {
  const groups: CommentDetails[][] = [];
  for (const details of comments) {
    const group = groups.at(-1);
    const previous = group?.at(-1);
    if (group && previous && details.comment.position - previous.comment.position <= GROUP_SECONDS) group.push(details);
    else groups.push([details]);
  }
  return groups.map((group) => {
    const open = group.filter((c) => !c.comment.doneAt);
    return { position: (open[0] ?? group[0]).comment.position, comments: group, open: open.length };
  });
}
