import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Projects } from "@/components/Projects";
import type { Project } from "@/data/site";

const projects: Project[] = [
  { name: "Personal A", category: "personal", display: "link", description: "a", tech: [] },
  { name: "Work B", category: "work", display: "text", description: "b", tech: [] },
  {
    name: "Personal C",
    category: "personal",
    display: "screenshot",
    description: "c",
    tech: [],
    images: [
      { src: "/c1.png", alt: "Screenshot C1" },
      { src: "/c2.png", alt: "Screenshot C2" },
    ],
  },
];

describe("Projects", () => {
  it("filters by category", async () => {
    render(<Projects projects={projects} />);
    expect(screen.getAllByTestId("project-card")).toHaveLength(3);

    await userEvent.click(screen.getByRole("button", { name: "Work" }));
    expect(screen.getAllByTestId("project-card")).toHaveLength(1);
    expect(screen.getByText("Work B")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Personal" }));
    expect(screen.getAllByTestId("project-card")).toHaveLength(2);

    await userEvent.click(screen.getByRole("button", { name: "All" }));
    expect(screen.getAllByTestId("project-card")).toHaveLength(3);
  });

  it("opens and closes the screenshot lightbox", async () => {
    render(<Projects projects={projects} />);
    await userEvent.click(screen.getByRole("button", { name: /enlarge screenshots of personal c/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("browses a project's screenshots with buttons and arrow keys", async () => {
    render(<Projects projects={projects} />);
    await userEvent.click(screen.getByRole("button", { name: /enlarge screenshots of personal c/i }));
    expect(screen.getByRole("dialog", { name: "Screenshot C1" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Next screenshot" }));
    expect(screen.getByRole("dialog", { name: "Screenshot C2" })).toBeInTheDocument();

    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("dialog", { name: "Screenshot C1" })).toBeInTheDocument();
  });
});
