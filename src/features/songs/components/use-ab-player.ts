import { useRef, useState } from "react";
import type { RevisionDetails } from "@/lib/api/types";

export type Side = "a" | "b";

const OTHER: Record<Side, Side> = { a: "b", b: "a" };

// Seconds the two may be apart before the quiet one jumps instead of catching up
const JUMP_SECONDS = 0.5;

/**
 * Plays two revisions at the same time, one of them muted, so switching happens without a gap.
 *
 * `time` is the position in A, B is `offset` seconds further. The one that is heard is never touched while it plays: the
 * muted one follows it by playing a little faster or slower, which nobody hears.
 */
export function useAbPlayer(a: RevisionDetails, b: RevisionDetails) {
  const audioA = useRef<HTMLAudioElement>(null);
  const audioB = useRef<HTMLAudioElement>(null);
  const [heard, setHeard] = useState<Side>("a");
  const [time, setTime] = useState(0);
  const [offset, setOffset] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  const audio = (side: Side) => (side === "a" ? audioA.current : audioB.current);
  const durationOf = (side: Side) => (side === "a" ? a : b).revision.duration;
  const positionOf = (side: Side, t = time, o = offset) => (side === "a" ? t : t + o);
  const timeAt = (side: Side, position: number, o = offset) => (side === "a" ? position : position - o);

  // Brings a revision to the time. It pauses where it has nothing to play, before its start or after its end.
  function follow(side: Side, t: number, o: number, play: boolean) {
    const el = audio(side);
    if (!el) return;
    const target = positionOf(side, t, o);
    if (target < 0 || target >= durationOf(side)) {
      el.pause();
      return;
    }
    const behind = target - el.currentTime;
    if (el.paused || Math.abs(behind) > JUMP_SECONDS) {
      el.playbackRate = 1;
      if (Math.abs(behind) > 0.01) el.currentTime = target;
    } else {
      el.playbackRate = 1 + behind;
    }
    if (play && el.paused) el.play().catch(() => {});
  }

  function pause() {
    audioA.current?.pause();
    audioB.current?.pause();
  }

  function toggle() {
    const el = audio(heard);
    if (!el) return;
    if (!el.paused) return pause();
    // At the end it starts again, together with the other one
    const start = el.ended ? timeAt(heard, 0) : time;
    const position = Math.max(0, positionOf(heard, start));
    setTime(timeAt(heard, position));
    el.playbackRate = 1;
    if (Math.abs(el.currentTime - position) > 0.01) el.currentTime = position;
    el.play().catch((error: unknown) => {
      // Pausing right after starting is no error
      if (!(error instanceof DOMException && error.name === "AbortError")) setFailed(true);
    });
    // Both have to start with the tap, browsers do not allow it later
    follow(OTHER[heard], timeAt(heard, position), offset, true);
  }

  function seek(side: Side, position: number) {
    // The one that is heard cannot leave its own length
    const wanted = positionOf(heard, timeAt(side, position));
    const allowed = Math.min(Math.max(wanted, 0), durationOf(heard));
    const el = audio(heard);
    if (el) el.currentTime = allowed;
    const next = timeAt(heard, allowed);
    setTime(next);
    follow(OTHER[heard], next, offset, playing);
  }

  function listen(side: Side) {
    const from = audio(heard);
    const to = audio(side);
    if (side === heard || !from || !to) return;
    const now = playing ? timeAt(heard, from.currentTime) : time;
    const wanted = positionOf(side, now);
    const position = Math.min(Math.max(wanted, 0), durationOf(side));
    to.playbackRate = 1;
    if (Math.abs(to.currentTime - position) > 0.1) to.currentTime = position;
    if (playing && to.paused) to.play().catch(() => setFailed(true));
    to.muted = false;
    from.muted = true;
    setHeard(side);
    setTime(timeAt(side, position));
  }

  function shift(next: number) {
    // Whole tenths, without the small errors of adding them up
    const rounded = Math.round(next * 10) / 10;
    // What is heard goes on where it is
    const now = timeAt(heard, positionOf(heard), rounded);
    setOffset(rounded);
    setTime(now);
    follow(OTHER[heard], now, rounded, playing);
  }

  const audioProps = (side: Side) => ({
    ref: side === "a" ? audioA : audioB,
    muted: side !== heard,
    preload: "auto",
    // iOS only loads the file with the first tap on play, and until then ignores where it should start. The muted one
    // is brought to its position by `follow` anyway.
    onLoadedMetadata: () => {
      const el = audio(side);
      const position = Math.max(0, positionOf(side));
      if (side === heard && el && Math.abs(el.currentTime - position) > 0.5) el.currentTime = position;
    },
    onPlay: () => side === heard && setPlaying(true),
    // Also when the phone pauses it, e.g. for a call
    onPause: () => {
      if (side !== heard) return;
      setPlaying(false);
      pause();
    },
    onTimeUpdate: () => {
      const el = audio(side);
      if (side !== heard || !el) return;
      const now = timeAt(side, el.currentTime);
      setTime(now);
      if (!el.paused) follow(OTHER[side], now, offset, true);
    },
    onError: () => setFailed(true),
  });

  return { heard, offset, playing, failed, positionOf, toggle, seek, listen, shift, audioProps };
}
