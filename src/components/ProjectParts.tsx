import type { Project, ProjectIconName } from "@/data/site";
import {
  CalendarIcon,
  DeliveryIcon,
  ExternalIcon,
  GitHubIcon,
  GlobeIcon,
  MusicIcon,
  ReceiptIcon,
} from "./icons";

/** Pieces shared by the project card and its Details pop-up. */

export const projectIcons: Record<ProjectIconName, typeof GlobeIcon> = {
  calendar: CalendarIcon,
  delivery: DeliveryIcon,
  globe: GlobeIcon,
  music: MusicIcon,
  receipt: ReceiptIcon,
};

export function CategoryBadge({ category }: Pick<Project, "category">) {
  const isWork = category === "work";
  return (
    <span
      className={`self-start rounded px-2 py-0.5 font-mono text-[0.7rem] font-medium tracking-wider uppercase ${
        isWork ? "bg-work/10 text-work" : "bg-accent/10 text-accent"
      }`}
    >
      {isWork ? "Work Project" : "Personal Project"}
    </span>
  );
}

const link = "inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-accent";

export function ProjectLinks({ links }: Pick<Project, "links">) {
  return (
    <>
      {links?.live && (
        <a href={links.live} target="_blank" rel="noopener noreferrer" className={link}>
          <ExternalIcon className="h-4.5 w-4.5" /> Live site
        </a>
      )}
      {links?.github && (
        <a href={links.github} target="_blank" rel="noopener noreferrer" className={link}>
          <GitHubIcon className="h-4.5 w-4.5" /> Code
        </a>
      )}
    </>
  );
}
