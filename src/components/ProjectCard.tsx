import Image from "next/image";
import type { Project, Screenshot } from "@/data/site";
import { CategoryBadge, ProjectLinks, projectIcons } from "./ProjectParts";
import { Tags } from "./ui";

interface Props {
  project: Project;
  /** Called when the screenshot is clicked, to browse the project's images enlarged. */
  onOpenImages?: (images: Screenshot[]) => void;
  /** Called when Details is clicked, to show the full description. */
  onOpenDetails?: () => void;
}

const TECH_ON_CARD = 4;

/** A short summary of a project. Fills its container, so cards in a row match in size. */
export function ProjectCard({ project: p, onOpenImages, onOpenDetails }: Props) {
  const images = p.display === "screenshot" ? (p.images ?? []) : [];
  const cover = images[0];
  const Icon = projectIcons[p.icon];

  return (
    <article
      data-testid="project-card"
      data-category={p.category}
      className="flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface transition hover:-translate-y-1 hover:border-[#33476e]"
    >
      {cover ? (
        <button
          type="button"
          onClick={() => onOpenImages?.(images)}
          aria-label={`Enlarge ${images.length > 1 ? "screenshots" : "screenshot"} of ${p.name}`}
          className="block shrink-0 cursor-zoom-in border-b border-line bg-surface-2"
        >
          <Image
            src={cover.src}
            alt={cover.alt}
            width={1280}
            height={720}
            className="h-40 w-full object-cover object-top transition-opacity hover:opacity-85"
          />
        </button>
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
        <h3 className="mt-2.5 text-xl font-semibold">{p.name}</h3>
        <p className="mt-2.5 text-muted">{p.summary}</p>

        <div className="mt-auto">
          <Tags items={p.tech.slice(0, TECH_ON_CARD)} />
          <div className="mt-4.5 flex flex-wrap items-center gap-4.5">
            <button
              type="button"
              onClick={onOpenDetails}
              aria-label={`Details about ${p.name}`}
              className="rounded-md border border-line px-3 py-1 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent"
            >
              Details
            </button>
            <ProjectLinks links={p.links} />
          </div>
        </div>
      </div>
    </article>
  );
}
