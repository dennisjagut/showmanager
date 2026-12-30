"use client";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { arrive, hold, isAtEnd, jump } from "@/features/songs/jump";
import { formatTime } from "@/features/songs/time";
import type { RevisionDetails } from "@/lib/api/types";
import { Comments } from "./Comments";
import { PlayButton } from "./PlayButton";
import { SkipButtons } from "./SkipButtons";
import { Timeline } from "./Timeline";
import { useAudioFile } from "./use-audio-file";
import { useSelectedComments } from "./use-selected-comments";

// Plays one revision, with its comments in the timeline and below it
export function SongPlayer({
  details,
  startAt = 0,
  children,
}: {
  details: RevisionDetails;
  // Seconds
  startAt?: number;
  // Shown in the box of the player, below the timeline
  children?: React.ReactNode;
}) {
  const t = useTranslations("songPlayer");
  const { revision } = details;
  const file = useAudioFile(revision.id);
  const audio = useRef<HTMLAudioElement>(null);
  const [position, setPosition] = useState(Math.min(startAt, revision.duration));
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const { selected, select } = useSelectedComments();

  function seek(next: number) {
    setPosition(next);
    if (audio.current) jump(audio.current, next);
  }

  function toggle() {
    const a = audio.current;
    if (!a) return;
    if (!a.paused) return a.pause();
    jump(a, isAtEnd(position, revision.duration) ? 0 : position);
    a.play().catch((error: unknown) => {
      // Pausing right after starting is no error
      if (!(error instanceof DOMException && error.name === "AbortError")) setFailed(true);
    });
  }

  return (
    <>
      <Card>
        <audio
          ref={audio}
          src={file.src ?? undefined}
          preload="auto"
          onLoadedMetadata={(e) => position > 0 && jump(e.currentTarget, position)}
          onPlay={() => setPlaying(true)}
          onPlaying={(e) => arrive(e.currentTarget)}
          onPause={(e) => {
            hold(e.currentTarget);
            setPlaying(false);
          }}
          onTimeUpdate={(e) => {
            if (arrive(e.currentTarget)) setPosition(e.currentTarget.currentTime);
          }}
          onError={() => setFailed(true)}
        />
        <Timeline details={details} position={position} onSeek={seek} onSelect={select} label={t("position")} />
        <div className="flex flex-wrap items-center gap-3">
          <PlayButton playing={playing} loading={!file.src && !file.failed} onClick={toggle} />
          <span className="text-sm text-zinc-500 tabular-nums">
            <span className="font-medium text-zinc-900 dark:text-zinc-100">{formatTime(position)}</span> /{" "}
            {formatTime(revision.duration)}
          </span>
          <SkipButtons onSkip={(s) => seek(Math.min(Math.max(position + s, 0), revision.duration))} />
        </div>
        {(failed || file.failed) && <Notice tone="danger">{t("error")}</Notice>}
        {children}
      </Card>
      <Comments details={details} position={position} onSeek={seek} selected={selected} />
    </>
  );
}
