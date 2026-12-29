import { api } from "@/lib/api/client";
import type { PushStatus } from "@/lib/api/types";

// Whether notifications are switched on for this device, and the key the browser needs for that
export function getPushStatus() {
  return api.get<PushStatus>("/push/subscription");
}
