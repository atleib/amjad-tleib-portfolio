import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Projects } from "@/components/Projects";
import type { Project } from "@/data/site";

const projects: Project[] = [
  { name: "Personal A", icon: "globe", category: "personal", display: "link", summary: "a", description: "Full text A", tech: [] },
  { name: "Work B", icon: "briefcase", category: "work", display: "text", summary: "b", description: "Full text B", tech: [] },
  {
    name: "Personal C",
    icon: "calendar",
    summary: "c",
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

  it("opens a project's details, closes with Escape and returns focus", async () => {
    render(<Projects projects={projects} />);
    const open = screen.getByRole("button", { name: "Details about Work B" });
    await userEvent.click(open);
    expect(screen.getByRole("dialog", { name: "Work B" })).toHaveTextContent("Full text B");

    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(open).toHaveFocus();
  });

  it("opens and closes the screenshot lightbox", async () => {
    render(<Projects projects={projects} />);
    await userEvent.click(screen.getByRole("button", { name: "Details about Personal C" }));
    await userEvent.click(screen.getByRole("button", { name: "Enlarge: Screenshot C1" }));
    expect(screen.getByRole("dialog", { name: "Screenshot C1" })).toBeInTheDocument();

    // Escape closes the screenshot first, then the details behind it.
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Screenshot C1" })).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Personal C" })).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("browses a project's screenshots with buttons and arrow keys", async () => {
    render(<Projects projects={projects} />);
    await userEvent.click(screen.getByRole("button", { name: "Details about Personal C" }));
    await userEvent.click(screen.getByRole("button", { name: "Enlarge: Screenshot C1" }));
    expect(screen.getByRole("dialog", { name: "Screenshot C1" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Next screenshot" }));
    expect(screen.getByRole("dialog", { name: "Screenshot C2" })).toBeInTheDocument();

    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("dialog", { name: "Screenshot C1" })).toBeInTheDocument();
  });
});
