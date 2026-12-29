import { deletePushSubscription, savePushSubscription } from "./actions";
import type { PushSubscriptionSave } from "@/lib/api/types";

// Push notifications in the browser: asking for permission, subscribing and unsubscribing. Only for client components.

const SERVICE_WORKER = "/sw.js";

// Account that switched notifications on in this browser, see renewPush
const USER_KEY = "showmanager_push_user";

// install: iPhone and iPad only offer push notifications to apps on the home screen
export type PushSupport = "install" | "unsupported" | NotificationPermission;

export function pushSupport(): PushSupport {
  if ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window) {
    return Notification.permission;
  }
  // iPads pretend to be a Mac, but no Mac has a touchscreen
  const ios =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
  return ios ? "install" : "unsupported";
}

// Base64 for URLs → bytes, not every browser takes the key as text
function keyBytes(base64: string): Uint8Array<ArrayBuffer> {
  const text = atob(base64.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(text, (c) => c.charCodeAt(0));
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration(SERVICE_WORKER);
  return (await registration?.pushManager.getSubscription()) ?? null;
}

// Must be called directly from a click, otherwise Safari does not ask. False if the user does not allow it.
export async function enablePush(publicKey: string, userId: number): Promise<boolean> {
  if ((await Notification.requestPermission()) !== "granted") return false;
  await navigator.serviceWorker.register(SERVICE_WORKER);
  const registration = await navigator.serviceWorker.ready;
  // An old subscription may belong to another key
  await (await registration.pushManager.getSubscription())?.unsubscribe();
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: keyBytes(publicKey),
  });
  await savePushSubscription(subscription.toJSON() as PushSubscriptionSave);
  localStorage.setItem(USER_KEY, String(userId));
  return true;
}

export async function disablePush() {
  localStorage.removeItem(USER_KEY);
  await deletePushSubscription();
  await (await currentSubscription())?.unsubscribe();
}

/**
 * The API forgets the device when the login ends (logout, 90 days, new password). After the next login of the same
 * account it is registered again, so notifications stay on. Another account has to switch them on itself.
 */
export async function renewPush(userId: number) {
  if (pushSupport() !== "granted" || localStorage.getItem(USER_KEY) !== String(userId)) return;
  const subscription = await currentSubscription();
  if (subscription) await savePushSubscription(subscription.toJSON() as PushSubscriptionSave);
}
