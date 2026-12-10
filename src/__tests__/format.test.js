import { formatCount, formatDuration, formatRelativeDate, hostname, pluralize, safeHref } from "../utils/format";
import { describeError } from "../utils/errors";

test("formatCount uses compact notation", () => {
  expect(formatCount(1530)).toBe("1.5K");
  expect(formatCount(0)).toBe("0");
  expect(formatCount(undefined)).toBe("0");
});

test("pluralize", () => {
  expect(pluralize(1, "view")).toBe("1 view");
  expect(pluralize(2400000, "view")).toBe("2.4M views");
  expect(pluralize(3, "blog post")).toBe("3 blog posts");
});

test("formatDuration parses ISO 8601 durations", () => {
  expect(formatDuration("PT4M5S")).toBe("4:05");
  expect(formatDuration("PT1H2M10S")).toBe("1:02:10");
  expect(formatDuration("P0D")).toBe("");
  expect(formatDuration(null)).toBe("");
});

test("formatRelativeDate", () => {
  const now = new Date("2026-06-01T00:00:00Z").getTime();
  expect(formatRelativeDate("2026-05-31T00:00:00Z", now)).toBe("yesterday");
  expect(formatRelativeDate("2024-06-01T00:00:00Z", now)).toBe("2 years ago");
  expect(formatRelativeDate("not a date", now)).toBe("");
});

test("hostname and safeHref", () => {
  expect(hostname("https://www.example.com/a")).toBe("example.com");
  // eslint-disable-next-line no-script-url
  expect(safeHref("javascript:alert(1)")).toBeUndefined();
  expect(safeHref("https://ok.dev/x")).toBe("https://ok.dev/x");
});

test("describeError maps codes to actionable copy", () => {
  expect(describeError({ code: "SOURCE_NOT_CONFIGURED" }, "Videos")).toMatchObject({
    title: "Videos isn't connected",
    retryable: false,
  });
  expect(describeError({ code: "NETWORK" }).retryable).toBe(true);
  expect(describeError({ code: "WHATEVER", message: "Boom" }, "Blogs").detail).toBe("Boom");
});
