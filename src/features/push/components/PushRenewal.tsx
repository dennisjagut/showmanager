"use client";

import { useEffect } from "react";
import { renewPush } from "@/features/push/browser";

// Keeps notifications on after a new login, see renewPush
export function PushRenewal({ userId }: { userId: number }) {
  useEffect(() => {
    // Without a connection it works the next time
    renewPush(userId).catch(() => {});
  }, [userId]);
  return null;
}
