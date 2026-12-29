"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Notice } from "@/components/ui/Notice";
import { sendTestPush } from "@/features/push/actions";
import { disablePush, enablePush } from "@/features/push/browser";
import { isPushOff, usePushSupport } from "./use-push-support";

type Result = "testSent" | "errors.enable" | "errors.disable" | "errors.test";

// Switches push notifications on and off for this device
export function PushSettings({ userId, publicKey, active }: { userId: number; publicKey: string; active: boolean }) {
  const t = useTranslations("push");
  const support = usePushSupport();
  const [result, setResult] = useState<Result | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<Result | null>, error: Result) {
    setResult(null);
    startTransition(async () => {
      try {
        setResult(await action());
      } catch {
        setResult(error);
      }
    });
  }

  function enable() {
    run(async () => {
      await enablePush(publicKey, userId);
      return null;
    }, "errors.enable");
  }

  function disable() {
    run(async () => {
      await disablePush();
      return null;
    }, "errors.disable");
  }

  function test() {
    run(async () => ((await sendTestPush()) ? "testSent" : "errors.test"), "errors.test");
  }

  return (
    <div className="space-y-3">
      {isPushOff(active, support) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium text-amber-700 dark:text-amber-400">{t("off")}</p>
          {(support === "default" || support === "granted") && (
            <button type="button" onClick={enable} disabled={pending} className="btn-primary pointer-coarse:min-h-11">
              {t("enable")}
            </button>
          )}
        </div>
      )}
      {(support === "install" || support === "unsupported" || support === "denied") && (
        <Notice tone={support === "install" ? "info" : "warning"}>{t(support)}</Notice>
      )}
      {support === "granted" && active && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-auto text-sm font-medium text-emerald-700 dark:text-emerald-400">{t("active")}</span>
          <button type="button" onClick={test} disabled={pending} className="btn-secondary pointer-coarse:min-h-11">
            {t("test")}
          </button>
          <button type="button" onClick={disable} disabled={pending} className="btn-secondary pointer-coarse:min-h-11">
            {t("disable")}
          </button>
        </div>
      )}
      {result && <Notice tone={result === "testSent" ? "success" : "danger"}>{t(result)}</Notice>}
    </div>
  );
}
