// iOS drops a jump to another position while the audio is not playing yet, and starts from the beginning. So the
// position a player should have is kept here until it really plays from there.

// Seconds between where it should be and where it is that do not matter
const TOLERANCE = 1;
// Then it stays where it is instead of jumping forever
const MAX_TRIES = 12;

type Target = { position: number; tries: number };

const targets = new WeakMap<HTMLMediaElement, Target>();

export function jump(audio: HTMLMediaElement, position: number) {
  targets.set(audio, { position, tries: 0 });
  audio.currentTime = position;
}

// Remembers where it was paused, to go on from there
export function hold(audio: HTMLMediaElement) {
  // At the end, play starts again from the beginning
  if (audio.ended) targets.delete(audio);
  else if (!targets.has(audio)) targets.set(audio, { position: audio.currentTime, tries: 0 });
}

export function release(audio: HTMLMediaElement) {
  targets.delete(audio);
}

/** Jumps again if the last jump got lost. False as long as the audio is not where it should be. */
export function arrive(audio: HTMLMediaElement): boolean {
  const target = targets.get(audio);
  if (!target) return true;
  if (Math.abs(audio.currentTime - target.position) <= TOLERANCE) {
    // While it is paused or still loading, the position can get lost later on
    if (!audio.paused && !audio.seeking && audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) targets.delete(audio);
    return true;
  }
  if (target.tries >= MAX_TRIES) {
    targets.delete(audio);
    return true;
  }
  if (!audio.seeking) {
    target.tries++;
    audio.currentTime = target.position;
  }
  return false;
}
