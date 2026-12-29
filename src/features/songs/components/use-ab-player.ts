import { useRef, useState } from "react";
import { arrive, hold, isAtEnd, jump } from "@/features/songs/jump";
import type { RevisionDetails } from "@/lib/api/types";
import { useAudioFile } from "./use-audio-file";

export type Side = "a" | "b";

const OTHER: Record<Side, Side> = { a: "b", b: "a" };

/**
 * Plays two revisions in turns: switching goes on in the other one at the same position.
 *
 * `time` is the position in A, B is `offset` seconds further. Only the one that is heard plays, phones have trouble with
 * two at the same time. Both files are loaded completely, so the other one starts right away.
 */
export function useAbPlayer(a: RevisionDetails, b: RevisionDetails) {
  const audioA = useRef<HTMLAudioElement>(null);
  const audioB = useRef<HTMLAudioElement>(null);
  const fileA = useAudioFile(a.revision.id);
  const fileB = useAudioFile(b.revision.id);
  const [heard, setHeard] = useState<Side>("a");
  const [time, setTime] = useState(0);
  const [offset, setOffset] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  const audio = (side: Side) => (side === "a" ? audioA.current : audioB.current);
  const durationOf = (side: Side) => (side === "a" ? a : b).revision.duration;
  const positionOf = (side: Side, t = time, o = offset) => (side === "a" ? t : t + o);
  const timeAt = (side: Side, position: number, o = offset) => (side === "a" ? position : position - o);
  // Nothing can be played before the start or after the end
  const clamp = (side: Side, position: number) => Math.min(Math.max(position, 0), durationOf(side));

  function start(side: Side, position: number) {
    const el = audio(side);
    if (!el) return;
    setTime(timeAt(side, position));
    jump(el, position);
    el.play().catch((error: unknown) => {
      // Pausing right after starting is no error
      if (!(error instanceof DOMException && error.name === "AbortError")) setFailed(true);
    });
  }

  function toggle() {
    const el = audio(heard);
    if (!el) return;
    if (!el.paused) return el.pause();
    const position = clamp(heard, positionOf(heard));
    start(heard, isAtEnd(position, durationOf(heard)) ? 0 : position);
  }

  function seek(side: Side, position: number) {
    // The one that is heard cannot leave its own length
    const allowed = clamp(heard, positionOf(heard, timeAt(side, position)));
    const el = audio(heard);
    if (el) jump(el, allowed);
    setTime(timeAt(heard, allowed));
  }

  function listen(side: Side) {
    const from = audio(OTHER[side]);
    const to = audio(side);
    if (side === heard || !from || !to) return;
    // Until it has arrived after a jump, the time is more reliable than the audio
    const now = playing && arrive(from) ? timeAt(heard, from.currentTime) : time;
    const position = clamp(side, positionOf(side, now));
    setHeard(side);
    from.pause();
    if (playing) {
      start(side, position);
    } else {
      jump(to, position);
      setTime(timeAt(side, position));
    }
  }

  function shift(next: number) {
    // Whole tenths, without the small errors of adding them up
    const rounded = Math.round(next * 10) / 10;
    setOffset(rounded);
    // What is heard goes on where it is
    setTime(timeAt(heard, positionOf(heard), rounded));
  }

  // The handlers of the other one do nothing, it still reports that it was paused after switching
  const audioProps = (side: Side) => ({
    ref: side === "a" ? audioA : audioB,
    src: (side === "a" ? fileA : fileB).src ?? undefined,
    preload: "auto",
    onLoadedMetadata: () => {
      const el = audio(side);
      if (side === heard && el && time !== 0) jump(el, clamp(side, positionOf(side)));
    },
    onPlay: () => side === heard && setPlaying(true),
    onPlaying: () => {
      const el = audio(side);
      if (side === heard && el) arrive(el);
    },
    // Also when the phone pauses it, e.g. for a call
    onPause: () => {
      const el = audio(side);
      if (side !== heard || !el) return;
      hold(el);
      setPlaying(false);
    },
    onTimeUpdate: () => {
      const el = audio(side);
      if (side === heard && el && arrive(el)) setTime(timeAt(side, el.currentTime));
    },
    onError: () => setFailed(true),
  });

  return {
    heard,
    offset,
    playing,
    loading: !fileA.src || !fileB.src,
    failed: failed || fileA.failed || fileB.failed,
    positionOf,
    toggle,
    seek,
    listen,
    shift,
    audioProps,
  };
}
