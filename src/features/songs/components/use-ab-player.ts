import { useRef, useState } from "react";
import { arrive, hold, jump, release } from "@/features/songs/jump";
import type { RevisionDetails } from "@/lib/api/types";
import { useAudioFile } from "./use-audio-file";

export type Side = "a" | "b";

const OTHER: Record<Side, Side> = { a: "b", b: "a" };

// Seconds the two may be apart before the muted one is corrected
const TOLERANCE = 0.06;
// Up to here switching goes on without a jump, a gap would be more annoying
const SWITCH_TOLERANCE = 0.5;
// After a jump it takes a moment until the position can be trusted
const SETTLE_MS = 1200;

/**
 * Plays two revisions at the same time, one of them muted, so switching happens without a gap.
 *
 * `time` is the position in A, B is `offset` seconds further. The one that is heard is never touched while it plays: the
 * muted one jumps to where it should be, which nobody hears. Playing it faster or slower instead does not work in Safari,
 * every change of the speed throws it back.
 */
export function useAbPlayer(a: RevisionDetails, b: RevisionDetails) {
  const audioA = useRef<HTMLAudioElement>(null);
  const audioB = useRef<HTMLAudioElement>(null);
  const fileA = useAudioFile(a.revision.id);
  const fileB = useAudioFile(b.revision.id);
  // Safari goes on almost half a second late after a jump, so the muted one jumps ahead by what was missing last time
  const lead = useRef(0);
  const lastJump = useRef({ at: 0, checked: true });
  const [heard, setHeard] = useState<Side>("a");
  const [time, setTime] = useState(0);
  const [offset, setOffset] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  const audio = (side: Side) => (side === "a" ? audioA.current : audioB.current);
  const durationOf = (side: Side) => (side === "a" ? a : b).revision.duration;
  const positionOf = (side: Side, t = time, o = offset) => (side === "a" ? t : t + o);
  const timeAt = (side: Side, position: number, o = offset) => (side === "a" ? position : position - o);

  // Brings the muted revision to the time. It pauses where it has nothing to play, before its start or after its end.
  function follow(side: Side, t: number, o: number, play: boolean) {
    const el = audio(side);
    if (!el) return;
    // It is corrected all the time, so there is no need to remember where it should be
    release(el);
    const target = positionOf(side, t, o);
    if (target < 0 || target >= durationOf(side)) {
      el.pause();
      return;
    }
    const jumping = !el.paused;
    el.currentTime = jumping ? Math.max(0, target + lead.current) : target;
    lastJump.current = { at: performance.now(), checked: !jumping };
    if (play && el.paused) el.play().catch(() => {});
  }

  // Corrects the muted revision while both play
  function correct(side: Side, t: number) {
    const el = audio(side);
    if (!el) return;
    const target = positionOf(side, t);
    const inside = target >= 0 && target < durationOf(side);
    if (el.paused || !inside) {
      if (el.paused !== !inside) follow(side, t, offset, true);
      return;
    }
    if (el.seeking || performance.now() - lastJump.current.at < SETTLE_MS) return;
    const behind = target - el.currentTime;
    if (Math.abs(behind) > TOLERANCE) {
      // More than a second is a jump that got lost, that says nothing about the delay
      if (!lastJump.current.checked && Math.abs(behind) < 1) lead.current += behind;
      follow(side, t, offset, true);
    } else {
      lastJump.current.checked = true;
    }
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
    const position = el.ended ? 0 : Math.max(0, positionOf(heard));
    const start = timeAt(heard, position);
    setTime(start);
    jump(el, position);
    el.play().catch((error: unknown) => {
      // Pausing right after starting is no error
      if (!(error instanceof DOMException && error.name === "AbortError")) setFailed(true);
    });
    // Both have to start with the tap, browsers do not allow it later
    follow(OTHER[heard], start, offset, true);
  }

  function seek(side: Side, position: number) {
    // The one that is heard cannot leave its own length
    const wanted = positionOf(heard, timeAt(side, position));
    const allowed = Math.min(Math.max(wanted, 0), durationOf(heard));
    const el = audio(heard);
    if (el) jump(el, allowed);
    const next = timeAt(heard, allowed);
    setTime(next);
    follow(OTHER[heard], next, offset, playing);
  }

  function listen(side: Side) {
    const from = audio(heard);
    const to = audio(side);
    if (side === heard || !from || !to) return;
    // Until it has arrived after a jump, the time is more reliable than the audio
    const now = playing && arrive(from) ? timeAt(heard, from.currentTime) : time;
    const wanted = positionOf(side, now);
    const position = Math.min(Math.max(wanted, 0), durationOf(side));
    if (to.paused || Math.abs(to.currentTime - position) > SWITCH_TOLERANCE) jump(to, position);
    if (playing && to.paused) to.play().catch(() => setFailed(true));
    release(from);
    lastJump.current = { at: performance.now(), checked: true };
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

  // Runs whenever the audio could have lost its position
  function check(side: Side) {
    const el = audio(side);
    if (side === heard && el) arrive(el);
  }

  const audioProps = (side: Side) => ({
    ref: side === "a" ? audioA : audioB,
    src: (side === "a" ? fileA : fileB).src ?? undefined,
    muted: side !== heard,
    preload: "auto",
    onLoadedMetadata: () => {
      const el = audio(side);
      if (side === heard && el && time !== 0) jump(el, Math.max(0, positionOf(side)));
    },
    onPlay: () => side === heard && setPlaying(true),
    onPlaying: () => check(side),
    onSeeked: () => check(side),
    // Also when the phone pauses it, e.g. for a call
    onPause: () => {
      const el = audio(side);
      if (side !== heard || !el) return;
      hold(el);
      setPlaying(false);
      pause();
    },
    onTimeUpdate: () => {
      const el = audio(side);
      if (side !== heard || !el || !arrive(el)) return;
      const now = timeAt(side, el.currentTime);
      setTime(now);
      if (!el.paused) correct(OTHER[side], now);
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
