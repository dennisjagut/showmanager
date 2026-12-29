"use client";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { markersOf, type Marker } from "@/features/songs/markers";
import { formatTime } from "@/features/songs/time";
import type { RevisionDetails } from "@/lib/api/types";
import { cn } from "@/lib/cn";

// Seconds an arrow key jumps
const KEY_STEP = 5;

// The bars of the waveform as one path, in a drawing that is as wide as there are bars and 100 high
function barsPath(waveform: number[]): string {
  return waveform
    .map((level, i) => {
      // Silence stays visible as a thin line
      const height = Math.max(3, level);
      return `M${i + 0.15} ${(100 - height) / 2}h.7v${height}h-.7z`;
    })
    .join("");
}

/**
 * Waveform of a revision with its comments as dots above it. A tap or drag moves the position, on the phone the page
 * still scrolls up and down over it.
 */
export function Timeline({
  details,
  position,
  onSeek,
  onSelect,
  label,
  dimmed = false,
}: {
  details: RevisionDetails;
  // Seconds; may lie outside the revision in the comparison
  position: number;
  onSeek: (position: number) => void;
  onSelect?: (marker: Marker) => void;
  label: string;
  dimmed?: boolean;
}) {
  const t = useTranslations("songPlayer");
  const dragging = useRef(false);
  // Where the finger is while dragging, it only counts when it is lifted
  const [dragged, setDragged] = useState<number | null>(null);
  const { duration, waveform } = details.revision;
  const shown = Math.min(Math.max(dragged ?? position, 0), duration);
  const percent = (seconds: number) => `${(100 * seconds) / duration}%`;
  const path = barsPath(waveform);

  function at(e: React.PointerEvent<HTMLElement>): number {
    const box = e.currentTarget.getBoundingClientRect();
    return Math.min(Math.max((e.clientX - box.left) / box.width, 0), 1) * duration;
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const target = {
      ArrowLeft: shown - KEY_STEP,
      ArrowDown: shown - KEY_STEP,
      ArrowRight: shown + KEY_STEP,
      ArrowUp: shown + KEY_STEP,
      Home: 0,
      End: duration,
    }[e.key];
    if (target === undefined) return;
    e.preventDefault();
    onSeek(Math.min(Math.max(target, 0), duration));
  }

  return (
    <div className={cn("transition-opacity", dimmed && "opacity-50")}>
      <div className="relative h-7">
        {markersOf(details.comments).map((marker) => (
          <button
            key={marker.comments[0].comment.id}
            type="button"
            onClick={() => {
              onSeek(marker.position);
              onSelect?.(marker);
            }}
            title={marker.comments.map((c) => c.comment.text).join("\n")}
            aria-label={t("marker", { count: marker.open, time: formatTime(marker.position) })}
            className={cn(
              "absolute inset-y-0 flex w-7 -translate-x-1/2 items-center justify-center",
              marker.open > 0 && "z-10",
            )}
            style={{ left: percent(marker.position) }}
          >
            <span
              className={cn(
                "flex items-center justify-center rounded-full",
                marker.open > 1 && "h-5 min-w-5 px-1 text-xs font-semibold tabular-nums",
                marker.open <= 1 && "h-3 w-3",
                marker.open > 0 ? "bg-brand-600 text-white" : "bg-zinc-300 dark:bg-zinc-700",
              )}
            >
              {marker.open > 1 && marker.open}
            </span>
          </button>
        ))}
      </div>
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(shown)}
        aria-valuetext={t("time", { position: formatTime(shown), duration: formatTime(duration) })}
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          dragging.current = true;
          setDragged(at(e));
        }}
        onPointerMove={(e) => dragging.current && setDragged(at(e))}
        onPointerUp={(e) => {
          if (!dragging.current) return;
          dragging.current = false;
          onSeek(at(e));
          setDragged(null);
        }}
        // The browser took over to scroll the page
        onPointerCancel={() => {
          dragging.current = false;
          setDragged(null);
        }}
        className="relative h-20 cursor-pointer touch-pan-y rounded outline-none select-none focus-visible:ring-2 focus-visible:ring-brand-500"
      >
        <svg viewBox={`0 0 ${waveform.length} 100`} preserveAspectRatio="none" aria-hidden className="h-full w-full">
          <path d={path} className="fill-zinc-300 dark:fill-zinc-700" />
        </svg>
        {/* The same bars again in color, cut off at the position */}
        <svg
          viewBox={`0 0 ${waveform.length} 100`}
          preserveAspectRatio="none"
          aria-hidden
          className="absolute inset-0 h-full w-full"
          style={{ clipPath: `inset(0 ${100 - (100 * shown) / duration}% 0 0)` }}
        >
          <path d={path} className="fill-brand-500" />
        </svg>
        <span
          aria-hidden
          className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-brand-700 dark:bg-brand-300"
          style={{ left: percent(shown) }}
        />
      </div>
    </div>
  );
}
