// @ts-check
const { test, expect } = require("@playwright/test");
const { mockApi } = require("./fixtures");

const searchCalls = (calls) => calls.filter((c) => c.endpoint !== "health");

test.describe("Resource Search", () => {
  test("home page explains the product and validates empty searches", async ({ page }) => {
    const calls = await mockApi(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Find the best");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page.getByRole("alert")).toHaveText("Type a topic to search for.");
    expect(searchCalls(calls)).toHaveLength(0);
  });

  test("a search loads every source, ranks them side by side and updates the URL", async ({ page }) => {
    const calls = await mockApi(page);
    await page.goto("/");
    await page.getByRole("button", { name: "React hooks" }).click();

    await expect(page).toHaveURL(/\?q=React\+hooks$/);
    for (const name of ["Videos", "Articles", "Papers", "Blogs"]) {
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    }
    await expect(page.locator(".card--video")).toHaveCount(4);
    await expect(page.locator(".card--paper").first()).toContainText("citations");
    expect(new Set(searchCalls(calls).map((c) => c.endpoint))).toEqual(
      new Set(["search", "articles", "papers", "blogs"])
    );
    expect(calls.find((c) => c.endpoint === "search")?.params.q).toBe("React hooks");
  });

  test("source tabs filter results and paginate with Load more", async ({ page }) => {
    const calls = await mockApi(page);
    await page.goto("/?q=graph+theory");
    await page.getByRole("tab", { name: /Videos/ }).click();
    await expect(page).toHaveURL(/type=videos/);
    await expect(page.locator(".card--video")).toHaveCount(8);
    await expect(page.getByRole("heading", { level: 2, name: "Articles" })).toHaveCount(0);

    await page.getByRole("button", { name: "Load more videos" }).click();
    await expect(page.locator(".card--video")).toHaveCount(16);
    expect(calls.some((c) => c.endpoint === "search" && c.params.pageToken === "PAGE2")).toBe(true);
    await expect(page.getByText("You've reached the end of the videos.")).toBeVisible();
  });

  test("sorting and in-results filtering work on a single source", async ({ page }) => {
    await mockApi(page);
    await page.goto("/?q=deep+learning&type=papers");
    const titles = page.locator(".card--paper .card__title");
    await expect(titles).toHaveCount(4);

    await page.getByLabel("Sort").selectOption("cited");
    await expect(titles.first()).toHaveText(/Attention is all you need/);
    await page.getByLabel("Sort").selectOption("newest");
    await expect(titles.first()).toHaveText(/survey of methods/);

    await page.getByPlaceholder("Filter papers…").fill("scaling");
    await expect(titles).toHaveCount(1);
    await expect(page.getByText("Showing 1 of 4 papers")).toBeVisible();
    await page.getByPlaceholder("Filter papers…").fill("zzz");
    await expect(page.getByText("Nothing matches that filter")).toBeVisible();
  });

  test("deep links fetch only the requested source; back button restores the overview", async ({ page }) => {
    const calls = await mockApi(page);
    await page.goto("/?q=compilers&type=papers");
    await expect(page.locator(".card--paper")).toHaveCount(4);
    expect(searchCalls(calls).map((c) => c.endpoint)).toEqual(["papers"]);

    await page.getByRole("tab", { name: /All/ }).click();
    await expect(page.locator(".card--video").first()).toBeVisible();
    expect(searchCalls(calls).filter((c) => c.endpoint === "papers")).toHaveLength(1);
  });

  test("one failing source shows a clear message without breaking the others", async ({ page }) => {
    let fail = true;
    await mockApi(page, {
      articles: { status: 503, body: { error: "Articles search is not configured on the server.", code: "SOURCE_NOT_CONFIGURED" } },
      papers: () =>
        fail ? { status: 502, body: { error: "Could not fetch academic papers.", code: "UPSTREAM_ERROR" } } : { body: { papers: [], nextPage: null } },
    });
    await page.goto("/?q=rust");
    await expect(page.locator(".card--video").first()).toBeVisible();
    await expect(page.getByText("Articles isn't connected")).toBeVisible();
    await expect(page.getByText("Could not fetch academic papers.")).toBeVisible();

    fail = false;
    await page.locator(".section--papers").getByRole("button", { name: "Try again" }).click();
    await expect(page.getByText("No papers found")).toBeVisible();
  });

  test("network failures are explained and retryable", async ({ page }) => {
    await mockApi(page);
    await page.route("https://poc-backend-waps.onrender.com/blogs**", (route) => route.abort("failed"));
    await page.goto("/?q=kotlin");
    await expect(page.getByText("Can't reach the search server")).toBeVisible();
    await expect(page.locator(".card--video").first()).toBeVisible();
  });

  test("saving a resource persists it in the Saved panel", async ({ page }) => {
    await mockApi(page);
    await page.goto("/?q=databases");
    const firstVideo = page.locator(".card--video").first();
    await firstVideo.getByRole("button", { name: /^Save/ }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved for later" })).toBeVisible();
    await expect(page.getByLabel("1 saved")).toBeVisible();

    await page.reload();
    await page.getByRole("button", { name: /Saved/ }).click();
    const dialog = page.getByRole("dialog", { name: "Saved resources" });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator(".saved-item")).toHaveCount(1);
    await expect(dialog).toContainText("Neural networks, explained visually");

    await dialog.getByRole("button", { name: /^Remove “/ }).click();
    await expect(dialog.getByText("Nothing saved yet")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("recent searches are remembered and can be removed", async ({ page }) => {
    await mockApi(page);
    await page.goto("/");
    const box = page.getByRole("searchbox");
    await box.fill("  operating   systems ");
    await box.press("Enter");
    await expect(page).toHaveURL(/q=operating\+systems/);
    await page.getByRole("link", { name: "Resource Search" }).click();
    const recent = page.getByRole("region", { name: "Recent searches" });
    await expect(recent.getByRole("button", { name: "operating systems", exact: true })).toBeVisible();
    await recent.getByRole("button", { name: /Remove “operating systems”/ }).click();
    await expect(recent).toHaveCount(0);
  });

  test("tabs are keyboard accessible and the page has no horizontal overflow", async ({ page }) => {
    await mockApi(page);
    await page.goto("/?q=typography");
    await expect(page.locator(".card--video").first()).toBeVisible();
    await page.getByRole("tab", { name: /All/ }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: /Videos/ })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tab", { name: /Videos/ })).toBeFocused();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
