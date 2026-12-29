import { useEffect, useState } from "react";
import { audioUrl } from "@/features/songs/audio-url";

/**
 * Loads the whole audio file of a revision, so the player can jump in it without asking the server. `src` is null while
 * it is loading. The browser keeps the file, the next time it is there right away.
 */
export function useAudioFile(revisionId: number) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let url: string | null = null;

    async function load() {
      try {
        const response = await fetch(audioUrl(revisionId), { signal: controller.signal });
        if (!response.ok) throw new Error(`Audio file: ${response.status}`);
        const file = await response.blob();
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(file);
        setSrc(url);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }

    void load();
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [revisionId]);

  return { src, failed };
}
