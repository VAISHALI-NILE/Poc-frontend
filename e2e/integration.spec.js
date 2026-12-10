// @ts-check
// Full-stack check against a real running backend (no mocks).
// Run with: E2E_BACKEND_URL=http://localhost:4000 and a build made with
// REACT_APP_API_BASE_URL set to the same URL. Skipped otherwise.
const { test, expect } = require("@playwright/test");

const backend = process.env.E2E_BACKEND_URL;

test.describe("full stack", () => {
  test.skip(!backend, "E2E_BACKEND_URL not set");

  test("backend health is reachable and unconfigured sources are reported clearly", async ({ page, request }) => {
    const health = await request.get(`${backend}/health`);
    expect(health.ok()).toBe(true);
    const { sources } = await health.json();

    await page.goto("/?q=photosynthesis");
    for (const [key, label] of [
      ["videos", "Videos"],
      ["articles", "Articles"],
      ["blogs", "Blogs"],
    ]) {
      const section = page.locator(`.section--${key}`);
      if (!sources[key]) {
        await expect(section.getByText(`${label} isn't connected`)).toBeVisible({ timeout: 20000 });
      } else {
        await expect(section.locator(".card, .state").first()).toBeVisible({ timeout: 20000 });
      }
    }
    // Papers need no key: they either load or show a specific, retryable error.
    await expect(page.locator(".section--papers").locator(".card, .state").first()).toBeVisible({ timeout: 30000 });
  });
});
