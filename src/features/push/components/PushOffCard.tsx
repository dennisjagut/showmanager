"use client";

import { Card } from "@/components/ui/Card";
import { PushSettings } from "./PushSettings";
import { isPushOff, usePushSupport } from "./use-push-support";

// The settings as a reminder on the dashboard, only there while notifications are off on this device
export function PushOffCard(props: React.ComponentProps<typeof PushSettings>) {
  const support = usePushSupport();
  if (!isPushOff(props.active, support)) return null;
  return (
    <Card>
      <PushSettings {...props} />
    </Card>
  );
}
