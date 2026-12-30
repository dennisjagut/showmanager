"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { cn } from "@/lib/cn";
import { Spinner } from "./Spinner";

// Movement in pixels from which a touch is a swipe and not a tap
const SWIPE_START = 10;
// Width of the button that a short swipe uncovers
const BUTTON_WIDTH = 88;

type Touch = { x: number; y: number; from: number; width: number };

/**
 * List row that is deleted by swiping it to the left, like in the apps of the iPhone: a short swipe uncovers a delete
 * button, a swipe over more than half of the row deletes right away. Only for touch, so there has to be another way to
 * delete, e.g. on the page of the entry or with a button for the mouse.
 */
export function SwipeToDelete({
  action,
  label,
  name,
  children,
}: {
  action: () => Promise<void>;
  // Text on the button, and what it is called for screen readers
  label: string;
  name: string;
  children: React.ReactNode;
}) {
  const container = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const touch = useRef<Touch | null>(null);
  const swiped = useRef(false);
  // 0 is closed, negative values are how far the row is moved to the left
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [deleting, startDeleting] = useTransition();
  const open = offset < 0 && !dragging && !deleting;

  // A touch anywhere else closes the row again
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!container.current?.contains(e.target as Node)) setOffset(0);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  function remove() {
    setOffset(-(container.current?.offsetWidth ?? 0));
    startDeleting(action);
  }

  function offsetAt(e: React.PointerEvent, { x, from, width }: Touch) {
    return Math.min(0, Math.max(-width, from + e.clientX - x));
  }

  function start(e: React.PointerEvent<HTMLDivElement>) {
    swiped.current = false;
    if (e.pointerType === "mouse" || !e.isPrimary || deleting) return;
    touch.current = { x: e.clientX, y: e.clientY, from: offset, width: e.currentTarget.offsetWidth };
  }

  function move(e: React.PointerEvent<HTMLDivElement>) {
    if (!touch.current || !e.isPrimary) return;
    if (!swiped.current) {
      const x = Math.abs(e.clientX - touch.current.x);
      if (x < SWIPE_START || x <= Math.abs(e.clientY - touch.current.y)) return;
      swiped.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragging(true);
    }
    setOffset(offsetAt(e, touch.current));
  }

  function end(e: React.PointerEvent<HTMLDivElement>) {
    const current = touch.current;
    if (!current || !e.isPrimary) return;
    touch.current = null;
    setDragging(false);
    if (!swiped.current) return;
    const distance = -offsetAt(e, current);
    if (distance > current.width / 2) remove();
    else setOffset(distance > BUTTON_WIDTH / 2 ? -BUTTON_WIDTH : 0);
  }

  // The browser took over, e.g. to scroll
  function cancel() {
    if (touch.current) setOffset(touch.current.from);
    touch.current = null;
    setDragging(false);
  }

  // A swipe is not a tap on the row, and a tap on an open row only closes it, unless it is on the button
  function click(e: React.MouseEvent) {
    if (!swiped.current && (offset === 0 || button.current?.contains(e.target as Node))) return;
    e.preventDefault();
    e.stopPropagation();
    if (!swiped.current && !deleting) setOffset(0);
  }

  const animation = !dragging && "duration-200 ease-out motion-reduce:transition-none";

  return (
    <div
      ref={container}
      // The browser only scrolls up and down here, sideways is ours
      className="relative touch-pan-y touch-pinch-zoom overflow-hidden"
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={cancel}
      onClickCapture={click}
    >
      <div
        className={cn(animation, !dragging && "transition-transform")}
        style={{ transform: offset ? `translateX(${offset}px)` : undefined }}
      >
        {children}
      </div>
      <button
        ref={button}
        type="button"
        onClick={remove}
        disabled={deleting}
        aria-label={name}
        className={cn(
          "absolute inset-y-0 right-0 flex items-center justify-center overflow-hidden bg-rose-600 text-sm font-medium whitespace-nowrap text-white",
          animation,
          !dragging && "transition-[width,visibility]",
          // Also out of reach for the keyboard and screen readers
          offset === 0 && "invisible",
        )}
        style={{ width: -offset }}
      >
        {deleting ? <Spinner /> : label}
      </button>
    </div>
  );
}
