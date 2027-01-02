"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type { Project } from "@/data/site";
import { LockIcon } from "./icons";
import { CategoryBadge, ProjectLinks } from "./ProjectParts";
import { Bullets, Tags } from "./ui";

interface Props {
  project: Project;
  onClose: () => void;
  /** Called with the position of the screenshot that was clicked, to enlarge it. */
  onOpenImage?: (index: number) => void;
  /** True while an enlarged screenshot is on top, so Escape closes that first. */
  covered?: boolean;
}

/** Pop-up with a project's screenshots and full description. */
export function ProjectDetails({ project: p, onClose, onOpenImage, covered = false }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const latest = useRef({ onClose, covered });

  useEffect(() => {
    latest.current = { onClose, covered };
  });

  useEffect(() => {
    const openedFrom = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    panel.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (latest.current.covered) return;
      if (e.key === "Escape") latest.current.onClose();
      if (e.key !== "Tab" || !panel.current) return;

      // Keep Tab inside the pop-up.
      const items = panel.current.querySelectorAll<HTMLElement>("a[href], button");
      const first = items[0];
      const last = items[items.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === panel.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && at === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      openedFrom?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#030712]/90 p-4 sm:p-8"
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-details-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-full w-full max-w-2xl flex-col overflow-y-auto rounded-xl border border-line bg-surface p-6 outline-none sm:p-8"
      >
        {/* Stays at the top while the rest scrolls under it. The negative margins
            and offsets cancel out the pop-up's padding. */}
        <header className="sticky -top-6 z-10 -mx-6 -mt-6 flex shrink-0 items-start justify-between gap-4 border-b border-line bg-surface px-6 py-4 sm:-top-8 sm:-mx-8 sm:-mt-8 sm:px-8">
          <div className="flex flex-col">
            <CategoryBadge category={p.category} />
            <h3 id="project-details-title" className="mt-2 text-2xl font-semibold">
              {p.name}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="-mr-2 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center text-3xl leading-none text-muted transition-colors hover:text-ink"
          >
            ×
          </button>
        </header>

        {p.images && (
          <div className="mt-5 flex h-28 shrink-0 gap-3 sm:h-44">
            {p.images.map((image, i) => (
              <button
                key={image.src}
                type="button"
                aria-label={`Enlarge: ${image.alt}`}
                onClick={() => onOpenImage?.(i)}
                className="flex-1 cursor-zoom-in overflow-hidden rounded-lg border border-line transition-colors first:flex-2 hover:border-accent"
              >
                <Image
                  src={image.src}
                  alt={image.alt}
                  width={1280}
                  height={720}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
        <p className="mt-4 text-muted">{p.description}</p>
        <Bullets items={p.highlights} />
        <Tags items={p.tech} />

        {p.note && (
          <p className="mt-5 flex items-center gap-2 text-sm text-muted italic">
            <LockIcon className="h-4 w-4 shrink-0 text-work" />
            <span>{p.note}</span>
          </p>
        )}
        {p.links && (
          <div className="mt-5 flex gap-4.5">
            <ProjectLinks links={p.links} />
          </div>
        )}
      </div>
    </div>
  );
}
