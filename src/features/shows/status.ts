import type { Tone } from "@/components/ui/tones";
import type { Show } from "@/lib/api/types";

// The labels are in the messages under "showStatus"
export const SHOW_STATUSES = ["option", "confirmed", "cancelled"] as const satisfies readonly ShowStatus[];

export type ShowStatus = Show["status"];

export const SHOW_STATUS_TONE: Record<ShowStatus, Tone> = {
  option: "warning",
  confirmed: "success",
  cancelled: "danger",
};
