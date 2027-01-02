import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ProjectCard } from "@/components/ProjectCard";
import { ProjectDetails } from "@/components/ProjectDetails";
import type { Project } from "@/data/site";

const base: Project = {
  name: "Test Project",
  icon: "globe",
  category: "personal",
  display: "link",
  summary: "A short summary.",
  description: "The full description.",
  highlights: ["Did a thing"],
  tech: ["One", "Two", "Three", "Four", "Five"],
};

describe("ProjectCard", () => {
  it("shows the summary, main tech and links, and leaves the rest to Details", async () => {
    const onOpenDetails = vi.fn();
    render(
      <ProjectCard
        project={{ ...base, links: { live: "https://example.com", github: "https://github.com/x/y" } }}
        onOpenDetails={onOpenDetails}
      />,
    );
    expect(screen.getByText("Personal Project")).toBeInTheDocument();
    expect(screen.getByText("A short summary.")).toBeInTheDocument();
    expect(screen.getByText("Four")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /live site/i })).toHaveAttribute("href", "https://example.com");
    expect(screen.getByRole("link", { name: /code/i })).toHaveAttribute("href", "https://github.com/x/y");

    for (const hidden of ["The full description.", "Did a thing", "Five"]) {
      expect(screen.queryByText(hidden)).not.toBeInTheDocument();
    }
    await userEvent.click(screen.getByRole("button", { name: "Details about Test Project" }));
    expect(onOpenDetails).toHaveBeenCalledTimes(1);
  });

  it("shows a clickable screenshot for a screenshot project", async () => {
    const images = [{ src: "/shot.png", alt: "A screenshot" }];
    const onOpenImages = vi.fn();
    render(<ProjectCard project={{ ...base, display: "screenshot", images }} onOpenImages={onOpenImages} />);
    expect(screen.getByAltText("A screenshot")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /enlarge screenshot/i }));
    expect(onOpenImages).toHaveBeenCalledWith(images);
  });

  it("shows no links or images for a text-only work project", () => {
    render(<ProjectCard project={{ ...base, category: "work", display: "text" }} />);
    expect(screen.getByText("Work Project")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});

describe("ProjectDetails", () => {
  it("shows the full description, highlights, tech and note", () => {
    render(<ProjectDetails project={{ ...base, note: "Internal project." }} onClose={() => {}} />);
    for (const text of ["The full description.", "Did a thing", "Five", "Internal project."]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });
});
