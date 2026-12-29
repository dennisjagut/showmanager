"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { SelectField } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { segmentClass, Segmented } from "@/components/ui/Segmented";
import { formatTime } from "@/features/songs/time";
import type { RevisionDetails } from "@/lib/api/types";
import { Comments } from "./Comments";
import { PlayButton } from "./PlayButton";
import { SkipButtons } from "./SkipButtons";
import { Timeline } from "./Timeline";
import { useAbPlayer, type Side } from "./use-ab-player";
import { useSelectedComments } from "./use-selected-comments";

const SIDES: Side[] = ["a", "b"];
const OFFSET_STEPS = [-1, -0.1, 0.1, 1];

// Two revisions of a song at the same position, with one tap from one to the other
export function CompareView({
  a,
  b,
  numbers,
}: {
  a: RevisionDetails;
  b: RevisionDetails;
  // Of all revisions to choose from
  numbers: number[];
}) {
  const t = useTranslations("songCompare");
  const tp = useTranslations("songPlayer");
  const ts = useTranslations("song");
  const locale = useLocale();
  const router = useRouter();
  const player = useAbPlayer(a, b);
  const { selected, select } = useSelectedComments();

  const sides = { a, b };
  const { heard } = player;
  const position = player.positionOf(heard);
  const seconds = (value: number, signDisplay: "exceptZero" | "never") =>
    new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay }).format(value);

  function choose(side: Side, number: string) {
    const current = { a: a.revision.number, b: b.revision.number };
    // Choosing the one from the other side swaps them
    const swap = Number(number) === current[side === "a" ? "b" : "a"];
    const next = swap ? { a: current.b, b: current.a } : { ...current, [side]: number };
    router.replace(`/songs/${a.revision.songId}/compare?a=${next.a}&b=${next.b}`, { scroll: false });
  }

  return (
    <>
      <Card className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {SIDES.map((side) => (
            <SelectField
              key={side}
              label={t("choose", { side: side.toUpperCase() })}
              value={sides[side].revision.number}
              onChange={(e) => choose(side, e.target.value)}
              options={numbers.map((n) => ({ value: n, label: ts("revision", { number: n }) }))}
            />
          ))}
        </div>

        {SIDES.map((side) => (
          <div key={side}>
            <audio {...player.audioProps(side)} />
            <div className="flex items-baseline gap-2 text-sm">
              <span className="font-semibold">
                {t("listen", { side: side.toUpperCase(), number: sides[side].revision.number })}
              </span>
              <span className="min-w-0 truncate text-zinc-500">{sides[side].revision.note}</span>
            </div>
            <Timeline
              details={sides[side]}
              position={player.positionOf(side)}
              onSeek={(p) => player.seek(side, p)}
              onSelect={(marker) => {
                // The list below shows the comments of the one that is heard
                if (side === heard) select(marker);
              }}
              label={tp("positionOf", { number: sides[side].revision.number })}
              dimmed={side !== heard}
            />
          </div>
        ))}

        <div className="flex flex-wrap items-center gap-3">
          <PlayButton playing={player.playing} loading={player.loading && !player.failed} onClick={player.toggle} />
          <div role="group" aria-label={t("heard")}>
            <Segmented>
              {SIDES.map((side) => (
                <button
                  key={side}
                  type="button"
                  aria-pressed={side === heard}
                  onClick={() => player.listen(side)}
                  className={`${segmentClass(side === heard)} min-h-11 min-w-20`}
                >
                  {t("listen", { side: side.toUpperCase(), number: sides[side].revision.number })}
                </button>
              ))}
            </Segmented>
          </div>
          <SkipButtons onSkip={(s) => player.seek(heard, position + s)} />
          <span className="text-sm text-zinc-500 tabular-nums">
            <span className="font-medium text-zinc-900 dark:text-zinc-100">{formatTime(position)}</span> /{" "}
            {formatTime(sides[heard].revision.duration)}
          </span>
        </div>

        <div className="border-t border-zinc-200 pt-3 dark:border-zinc-800">
          <div
            role="group"
            aria-label={t("offset", { side: "B" })}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm"
          >
            <div className="flex items-center gap-2">
              <span className="text-zinc-600 dark:text-zinc-400">{t("offset", { side: "B" })}</span>
              <span role="status" className="min-w-14 font-medium tabular-nums">
                {t("offsetValue", { seconds: seconds(player.offset, "exceptZero") })}
              </span>
            </div>
            {/* A row of their own on the phone, so none of them wraps */}
            <div className="grid w-full grid-cols-4 gap-2 sm:w-auto">
              {OFFSET_STEPS.map((step) => (
                <button
                  key={step}
                  type="button"
                  onClick={() => player.shift(player.offset + step)}
                  aria-label={t(step < 0 ? "earlier" : "later", { seconds: seconds(step, "never") })}
                  className="btn-secondary min-h-8.5 px-2.5 py-1.5 tabular-nums pointer-coarse:min-h-11"
                >
                  <span className="[text-box:trim-both_cap_alphabetic]">
                    {new Intl.NumberFormat(locale, { signDisplay: "always" }).format(step)}
                  </span>
                </button>
              ))}
            </div>
            {player.offset !== 0 && (
              <button type="button" onClick={() => player.shift(0)} className="link pointer-coarse:min-h-11">
                {t("reset")}
              </button>
            )}
          </div>
          <p className="mt-1 text-xs text-zinc-500">{t("offsetHint")}</p>
        </div>
        {player.failed && <Notice tone="danger">{tp("error")}</Notice>}
      </Card>

      {/* Both stay in the page, so switching does not lose a comment that is not sent yet */}
      {SIDES.map((side) => (
        <div key={side} hidden={side !== heard}>
          <Comments
            title={t("commentsOf", { number: sides[side].revision.number })}
            details={sides[side]}
            position={Math.min(Math.max(player.positionOf(side), 0), sides[side].revision.duration)}
            onSeek={(p) => player.seek(side, p)}
            selected={selected}
          />
        </div>
      ))}
    </>
  );
}
