// iOS drops a jump to another position while the audio is not playing yet, and starts from the beginning. So the
// position a player should have is kept here until it has really played from there for a moment.

// Seconds between where it should be and where it is that do not matter
const TOLERANCE = 1;
// Right after starting, the position it reports is not reliable
const CONFIRM_MS = 1500;
// Between two jumps, so one has time to work
const RETRY_MS = 250;
// Then it stays where it is instead of jumping forever
const MAX_TRIES = 20;

type Target = {
  position: number;
  // When it started to play from there
  arrivedAt: number | null;
  tries: number;
  triedAt: number;
};

const targets = new WeakMap<HTMLMediaElement, Target>();

function remember(audio: HTMLMediaElement, position: number) {
  targets.set(audio, { position, arrivedAt: null, tries: 0, triedAt: performance.now() });
}

function isOnCourse(audio: HTMLMediaElement, { position, arrivedAt }: Target) {
  const played = arrivedAt === null ? 0 : (performance.now() - arrivedAt) / 1000;
  const ahead = audio.currentTime - position;
  return ahead >= -TOLERANCE && ahead <= played + TOLERANCE;
}

// Play starts again from the beginning there. `ended` of the audio is not enough, going back from the end can get lost too
export function isAtEnd(position: number, duration: number) {
  return position >= duration - 0.5;
}

export function jump(audio: HTMLMediaElement, position: number) {
  remember(audio, position);
  audio.currentTime = position;
}

// Starts to play, `onError` if that fails. Pausing right after starting is no error.
export function play(audio: HTMLMediaElement, onError: () => void) {
  audio.play().catch((error: unknown) => {
    if (!(error instanceof DOMException && error.name === "AbortError")) onError();
  });
}

// Remembers where it was paused, to go on from there
export function hold(audio: HTMLMediaElement) {
  const target = targets.get(audio);
  // At the end, play starts again from the beginning
  if (audio.ended) targets.delete(audio);
  // Paused before it got to where it should be, so that still counts
  else if (!target || isOnCourse(audio, target)) remember(audio, audio.currentTime);
}

/** Jumps again if the last jump got lost. False as long as the audio is not where it should be. */
export function arrive(audio: HTMLMediaElement): boolean {
  const target = targets.get(audio);
  if (!target) return true;
  const now = performance.now();
  const plays = !audio.paused && !audio.seeking && audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA;

  if (isOnCourse(audio, target)) {
    // While it is paused or still loading, the position can get lost later on
    if (plays) {
      target.arrivedAt ??= now;
      if (now - target.arrivedAt >= CONFIRM_MS) targets.delete(audio);
    }
    return true;
  }

  target.arrivedAt = null;
  if (target.tries >= MAX_TRIES) {
    targets.delete(audio);
    return true;
  }
  if (plays && now - target.triedAt >= RETRY_MS) {
    target.tries++;
    target.triedAt = now;
    audio.currentTime = target.position;
  }
  return false;
}
