"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

interface Props {
  /** Accessible name for the row, e.g. "Projects". */
  label: string;
  /** Shown on the left, in line with the arrows. */
  controls?: ReactNode;
  /** Changing this slides the row back to the start, e.g. when a filter changes. */
  resetKey?: string;
  /** The slides, as <li> elements. */
  children: ReactNode;
}

const arrow =
  "flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted transition-colors enabled:hover:border-muted enabled:hover:text-ink disabled:opacity-30";

/**
 * A single row that slides sideways by arrow, swipe, trackpad or keyboard.
 * Slides set their own width and stretch to the same height.
 */
export function Carousel({ label, controls, resetKey, children }: Props) {
  const row = useRef<HTMLUListElement>(null);
  const [canGo, setCanGo] = useState({ back: false, forward: false });

  const update = useCallback(() => {
    const el = row.current;
    if (!el) return;
    setCanGo({
      back: el.scrollLeft > 1,
      forward: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
    });
  }, []);

  useEffect(() => {
    if (row.current) row.current.scrollLeft = 0;
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [resetKey, update]);

  /** Slides to the next or previous card, whatever its width. */
  const go = (direction: 1 | -1) => {
    const el = row.current;
    if (!el) return;
    const starts = Array.from(el.children, (c) => (c as HTMLElement).offsetLeft);
    const target =
      direction === 1 ? starts.find((x) => x > el.scrollLeft + 1) : starts.findLast((x) => x < el.scrollLeft - 1);
    if (target !== undefined) el.scrollLeft = target;
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        {controls}
        {(canGo.back || canGo.forward) && (
          <div className="flex gap-2">
            <button type="button" aria-label="Previous" disabled={!canGo.back} onClick={() => go(-1)} className={arrow}>
              ←
            </button>
            <button type="button" aria-label="Next" disabled={!canGo.forward} onClick={() => go(1)} className={arrow}>
              →
            </button>
          </div>
        )}
      </div>

      <ul
        ref={row}
        onScroll={update}
        aria-label={label}
        tabIndex={0}
        className="relative flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth py-2 [scrollbar-width:none] motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </ul>
    </div>
  );
}
