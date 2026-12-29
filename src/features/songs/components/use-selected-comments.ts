import { useState } from "react";
import type { Marker } from "@/features/songs/markers";

export function commentElementId(id: number): string {
  return `comment-${id}`;
}

// The comments of the marker that was tapped last: they are highlighted in the list, which scrolls to them
export function useSelectedComments() {
  const [selected, setSelected] = useState<number[]>([]);

  function select(marker: Marker) {
    const ids = marker.comments.map((c) => c.comment.id);
    setSelected(ids);
    document.getElementById(commentElementId(ids[0]))?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  return { selected, select };
}
