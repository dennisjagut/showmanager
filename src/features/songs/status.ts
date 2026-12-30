import type { Tone } from "@/components/ui/tones";
import type { SongStatus } from "@/lib/api/types";

// From the first idea to the finished song. The labels are in the messages under "songStatus".
export const SONG_STATUSES = [
  "demo",
  "pre_production",
  "production_ready",
  "finished",
] as const satisfies readonly SongStatus[];

export const SONG_STATUS_TONE: Record<SongStatus, Tone> = {
  demo: "neutral",
  pre_production: "warning",
  production_ready: "info",
  finished: "success",
};
