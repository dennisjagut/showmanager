import { useSyncExternalStore } from "react";
import { pushSupport, type PushSupport } from "@/features/push/browser";

const noUpdates = () => () => {};

// Only the browser knows it, so it is still null in the HTML from the server. Read again with every render, e.g.
// after the user was asked for permission.
export function usePushSupport(): PushSupport | null {
  return useSyncExternalStore(noUpdates, pushSupport, () => null);
}

// Whether notifications could be on but are not. The API does not notice when the permission is taken back in the
// browser, and without support there is nothing to switch on.
export function isPushOff(active: boolean, support: PushSupport | null): boolean {
  if (support === "unsupported") return false;
  return !active || (support !== null && support !== "granted");
}
