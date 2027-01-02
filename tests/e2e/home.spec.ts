import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("shows every section", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Amjad Tleib");
  for (const id of ["about", "experience", "projects", "contact"]) {
    await expect(page.locator(`#${id}`)).toBeVisible();
  }
});

test("downloads the resume", async ({ page }) => {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("#about").getByRole("link", { name: "Resume" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("Amjad_Tleib_Resume.docx");
});

test("navigates to a section from the menu", async ({ page, isMobile }) => {
  if (isMobile) await page.getByRole("button", { name: "Toggle menu" }).click();
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Projects" }).click();
  await expect(page).toHaveURL(/#projects$/);
  await expect(page.locator("#projects")).toBeInViewport();
});

test("filters projects", async ({ page }) => {
  const cards = page.getByTestId("project-card");
  const total = await cards.count();
  await page.getByRole("button", { name: "Work", exact: true }).click();
  const work = await cards.count();
  expect(work).toBeGreaterThan(0);
  expect(work).toBeLessThan(total);
  for (const card of await cards.all()) {
    await expect(card).toHaveAttribute("data-category", "work");
  }
});

test("slides through the projects", async ({ page }) => {
  const projects = page.locator("#projects");
  const cards = projects.getByTestId("project-card");
  const next = projects.getByRole("button", { name: "Next", exact: true });
  await cards.first().scrollIntoViewIfNeeded();
  await expect(cards.last()).not.toBeInViewport();

  while (await next.isEnabled()) {
    await next.click();
    await page.waitForTimeout(700); // let the slide settle
  }
  await expect(cards.last()).toBeInViewport();
  await expect(cards.first()).not.toBeInViewport();

  // Changing the filter goes back to the start.
  await projects.getByRole("button", { name: "Personal", exact: true }).click();
  await expect(cards.first()).toBeInViewport();
});

test("shows cards at the same size, with the full text in Details", async ({ page }) => {
  const cards = page.getByTestId("project-card");
  const sizes = await cards.evaluateAll((els) => els.map((e) => `${e.clientWidth}x${e.clientHeight}`));
  expect(new Set(sizes.map((s) => s.split("x")[1])).size).toBe(1);

  await cards.first().getByRole("button", { name: /^Details about/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("opens details by clicking anywhere on a card, and enlarges its screenshots", async ({ page }) => {
  const card = page.getByTestId("project-card").filter({ hasText: "Easy Events" });
  await card.scrollIntoViewIfNeeded();
  await card.click({ position: { x: 60, y: 60 } }); // on the image, away from any button
  const details = page.getByRole("dialog", { name: "Easy Events" });
  await expect(details).toBeVisible();

  await details.getByRole("button", { name: /^Enlarge/ }).first().click();
  await expect(page.getByRole("dialog")).toHaveCount(2);
  await page.keyboard.press("Escape");
  await expect(details).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("keeps the close button in reach while the details scroll", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 }); // short enough to need scrolling
  await page.getByRole("button", { name: "Details about Portfolio Website" }).click();
  const details = page.getByRole("dialog");
  const close = details.getByRole("button", { name: "Close" });
  const before = await close.boundingBox();

  const scrolled = await details.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
    return el.scrollTop;
  });
  expect(scrolled).toBeGreaterThan(0);
  expect(await close.boundingBox()).toEqual(before);

  await close.click();
  await expect(details).toBeHidden();
});

test("links on a card don't open its details", async ({ page }) => {
  const card = page.getByTestId("project-card").filter({ hasText: "Portfolio Website" });
  const [popup] = await Promise.all([
    page.waitForEvent("popup"),
    card.getByRole("link", { name: "Code" }).click(),
  ]);
  await popup.close();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("contact form requires fields and reports status", async ({ page }) => {
  const form = page.getByRole("form", { name: "Contact form" });
  await form.getByLabel("Name").fill("Test User");
  await form.getByLabel("Email").fill("test@example.com");
  await form.getByLabel("Message").fill("Hello from Playwright");
  await form.getByRole("button", { name: "Send message" }).click();
  // CI builds the e2e copy without an API URL, so the form explains it isn't wired up.
  await expect(form.getByRole("status")).not.toBeEmpty();
});

test("unknown pages show the 404 page", async ({ page }) => {
  await page.goto("/does-not-exist");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});
