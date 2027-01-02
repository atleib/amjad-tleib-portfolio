"use client";

import { useEffect, useState } from "react";
import type { Project, ProjectCategory, Screenshot } from "@/data/site";
import { Carousel } from "./Carousel";
import { ProjectCard } from "./ProjectCard";
import { SectionTitle, container } from "./ui";

type Filter = "all" | ProjectCategory;

const filters: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "personal", label: "Personal" },
  { value: "work", label: "Work" },
];

/** Projects with more content get wider cards, so the cards end up closer in height. */
function cardWidth({ description, highlights = [], display }: Project) {
  const characters = [description, ...highlights].join("").length;
  const screenshot = display === "screenshot" ? 5 : 0;
  const rem = Math.min(36, Math.max(20, 14 + characters / 32 + screenshot));
  return `min(85vw, ${rem.toFixed(1)}rem)`;
}

export function Projects({ projects }: { projects: Project[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [lightbox, setLightbox] = useState<{ images: Screenshot[]; index: number } | null>(null);

  /** Moves through the open project's images, wrapping around at either end. */
  const step = (by: number) =>
    setLightbox((l) => l && { ...l, index: (l.index + by + l.images.length) % l.images.length });

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox]);

  const current = lightbox?.images[lightbox.index];
  const visible = filter === "all" ? projects : projects.filter((p) => p.category === filter);

  return (
    <section id="projects" className={`${container} pt-20 pb-10`}>
      <SectionTitle index="02">Projects</SectionTitle>

      <Carousel
        label="Projects"
        resetKey={filter}
        controls={
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter projects">
            {filters.map((f) => (
              <button
                key={f.value}
                type="button"
                aria-pressed={filter === f.value}
                onClick={() => setFilter(f.value)}
                className={`rounded-full border px-4 py-1.5 font-mono text-sm transition-colors ${
                  filter === f.value
                    ? "border-accent bg-accent text-bg"
                    : "border-line text-muted hover:border-muted hover:text-ink"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        }
      >
        {visible.map((p) => (
          <li key={p.name} className="shrink-0 snap-start" style={{ width: cardWidth(p) }}>
            <ProjectCard project={p} onOpenImages={(images) => setLightbox({ images, index: 0 })} />
          </li>
        ))}
      </Carousel>

      {lightbox && current && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={current.alt}
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#030712]/90 p-8"
        >
          <button
            type="button"
            aria-label="Close"
            onClick={() => setLightbox(null)}
            className="absolute top-4 right-6 text-4xl leading-none text-ink"
          >
            ×
          </button>
          {/* Plain <img> so the enlarged image keeps its natural size. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={current.src}
            alt={current.alt}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[95vw] rounded-lg"
          />
          {lightbox.images.length > 1 && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-4 rounded-full border border-line bg-surface px-4 py-1.5 font-mono text-sm text-ink"
            >
              <button type="button" aria-label="Previous screenshot" onClick={() => step(-1)} className="px-2 hover:text-accent">
                ←
              </button>
              <span aria-live="polite">
                {lightbox.index + 1} / {lightbox.images.length}
              </span>
              <button type="button" aria-label="Next screenshot" onClick={() => step(1)} className="px-2 hover:text-accent">
                →
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
