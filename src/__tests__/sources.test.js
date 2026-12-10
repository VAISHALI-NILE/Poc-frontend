import { getSource } from "../api/sources";
import { getJson, ApiRequestError } from "../api/client";
import { mockFetch } from "../testUtils";

afterEach(() => {
  delete global.fetch;
});

test("videos read nextPageToken from the new top-level field", async () => {
  mockFetch(() => ({ body: { youtube: [{ url: "u1" }], nextPageToken: "T2" } }));
  const result = await getSource("videos").fetchPage("q", null);
  expect(result).toEqual({ items: [{ url: "u1" }], nextCursor: "T2" });
});

test("videos stay compatible with the original API's per-item token", async () => {
  mockFetch(() => ({ body: { youtube: [{ url: "u1", nextPageToken: "OLD" }] } }));
  const result = await getSource("videos").fetchPage("q", null);
  expect(result.nextCursor).toBe("OLD");
});

test("query parameters are URL-encoded", async () => {
  const calls = mockFetch(() => ({ body: { articles: [] } }));
  await getSource("articles").fetchPage("c++ & rust", 11);
  expect(calls[0].pathname).toBe("/articles");
  expect(calls[0].searchParams.get("q")).toBe("c++ & rust");
  expect(calls[0].searchParams.get("start")).toBe("11");
});

test("the original API's 404 'No papers found' is treated as an empty result", async () => {
  mockFetch(() => ({ status: 404, body: { error: "No papers found" } }));
  const result = await getSource("papers").fetchPage("q", null);
  expect(result).toEqual({ items: [], nextCursor: null });
});

test("API errors keep the server message and code", async () => {
  mockFetch(() => ({ status: 503, body: { error: "Not configured", code: "SOURCE_NOT_CONFIGURED" } }));
  await expect(getJson("/blogs", { q: "x" })).rejects.toMatchObject({
    message: "Not configured",
    code: "SOURCE_NOT_CONFIGURED",
    status: 503,
  });
});

test("network failures become a NETWORK error", async () => {
  global.fetch = jest.fn(() => Promise.reject(new TypeError("Failed to fetch")));
  const error = await getJson("/blogs", { q: "x" }).catch((e) => e);
  expect(error).toBeInstanceOf(ApiRequestError);
  expect(error.code).toBe("NETWORK");
});
