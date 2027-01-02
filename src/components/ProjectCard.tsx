import Image from "next/image";
import type { Project } from "@/data/site";
import { CategoryBadge, ProjectLinks, projectIcons } from "./ProjectParts";
import { Tags } from "./ui";

interface Props {
  project: Project;
  /** Called when the card is clicked, to show the full description. */
  onOpenDetails?: () => void;
}

const TECH_ON_CARD = 4;

/** A short summary of a project. Fills its container, so cards in a row match in size. */
export function ProjectCard({ project: p, onOpenDetails }: Props) {
  const cover = p.display === "screenshot" ? p.images?.[0] : undefined;
  const Icon = projectIcons[p.icon];

  return (
    <article
      data-testid="project-card"
      data-category={p.category}
      className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface transition focus-within:border-accent hover:-translate-y-1 hover:border-accent"
    >
      {cover ? (
        <Image
          src={cover.src}
          alt={cover.alt}
          width={1280}
          height={720}
          className="h-40 w-full shrink-0 border-b border-line object-cover object-top"
        />
      ) : (
        <div
          className={`flex h-40 shrink-0 items-center justify-center border-b border-line bg-linear-to-br to-surface-2 ${
            p.category === "work" ? "from-work/20 text-work" : "from-accent/20 text-accent"
          }`}
        >
          <Icon className="h-14 w-14" />
        </div>
      )}

      <div className="flex flex-1 flex-col p-5.5">
        <CategoryBadge category={p.category} />
        <h3 className="mt-2.5 text-xl font-semibold transition-colors group-hover:text-accent">{p.name}</h3>
        <p className="mt-2.5 text-muted">{p.summary}</p>

        <div className="mt-auto">
          <Tags items={p.tech.slice(0, TECH_ON_CARD)} />
          <div className="mt-4.5 flex flex-wrap items-center justify-between gap-x-4.5 gap-y-2">
            {/* after:inset-0 stretches the button over the whole card, so clicking anywhere opens it. */}
            <button
              type="button"
              onClick={onOpenDetails}
              aria-label={`Details about ${p.name}`}
              className="cursor-pointer text-sm font-medium text-accent outline-none after:absolute after:inset-0"
            >
              Details{" "}
              <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-1">
                →
              </span>
            </button>
            {/* Above the stretched button, so the links stay clickable. */}
            <div className="relative z-10 flex gap-4.5">
              <ProjectLinks links={p.links} />
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
