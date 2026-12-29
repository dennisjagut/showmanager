"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/lib/api/client";
import type { PushSubscriptionSave, PushTestResult } from "@/lib/api/types";

// The API keeps one subscription per login, i.e. per device. Which one is meant comes from the session cookie.
const SUBSCRIPTION = "/push/subscription";

function refresh() {
  revalidatePath("/");
  revalidatePath("/account");
  revalidatePath("/todos");
}

export async function savePushSubscription(subscription: PushSubscriptionSave) {
  await api.put(SUBSCRIPTION, subscription);
  refresh();
}

export async function deletePushSubscription() {
  await api.delete(SUBSCRIPTION);
  refresh();
}

// Whether the push service accepted the notification
export async function sendTestPush(): Promise<boolean> {
  const { sent } = await api.post<PushTestResult>(`${SUBSCRIPTION}/test`);
  refresh();
  return sent;
}
