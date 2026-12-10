import { FiPlayCircle, FiFileText, FiBookOpen, FiEdit3 } from "react-icons/fi";
import { getJson } from "./client";

/**
 * Every searchable source in one place: how to call it, how to page it and how
 * to normalise its response. Components never talk to endpoints directly.
 */
export const SOURCES = [
  {
    key: "videos",
    label: "Videos",
    singular: "video",
    icon: FiPlayCircle,
    description: "YouTube videos ranked by views, likes and engagement.",
    async fetchPage(query, cursor, options) {
      const data = await getJson("/search", { q: query, pageToken: cursor }, options);
      const items = data.youtube || [];
      // Older API versions only put the token on each item.
      const next = data.nextPageToken ?? items[0]?.nextPageToken ?? null;
      return { items, nextCursor: next && next !== cursor ? next : null };
    },
    sorts: [
      { key: "rank", label: "Best match" },
      { key: "views", label: "Most viewed", compare: (a, b) => (b.views || 0) - (a.views || 0) },
      {
        key: "newest",
        label: "Newest",
        compare: (a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0),
      },
    ],
  },
  {
    key: "articles",
    label: "Articles",
    singular: "article",
    icon: FiFileText,
    description: "Web articles, with a boost for trusted reference sites.",
    async fetchPage(query, cursor, options) {
      const data = await getJson("/articles", { q: query, start: cursor || 1 }, options);
      const items = data.articles || [];
      return { items, nextCursor: items.length ? data.nextStartIndex ?? null : null };
    },
    sorts: [{ key: "rank", label: "Best match" }],
  },
  {
    key: "papers",
    label: "Papers",
    singular: "paper",
    icon: FiBookOpen,
    description: "Academic papers ranked by citations and recency.",
    async fetchPage(query, cursor, options) {
      const page = cursor || 1;
      const data = await getJson("/papers", { q: query, page }, options);
      const items = data.papers || [];
      const next = "nextPage" in data ? data.nextPage : null;
      return { items, nextCursor: items.length ? next : null };
    },
    sorts: [
      { key: "rank", label: "Best match" },
      { key: "cited", label: "Most cited", compare: (a, b) => (b.citations || 0) - (a.citations || 0) },
      { key: "newest", label: "Newest", compare: (a, b) => (Number(b.date) || 0) - (Number(a.date) || 0) },
    ],
  },
  {
    key: "blogs",
    label: "Blogs",
    singular: "blog post",
    icon: FiEdit3,
    description: "Blog posts and write-ups from practitioners.",
    async fetchPage(query, cursor, options) {
      const data = await getJson("/blogs", { q: query, start: cursor || 1 }, options);
      const items = data.blogs || [];
      return { items, nextCursor: data.nextStartIndex ?? null };
    },
    sorts: [{ key: "rank", label: "Best match" }],
  },
];

export const SOURCE_KEYS = SOURCES.map((source) => source.key);
export const getSource = (key) => SOURCES.find((source) => source.key === key);

export const fetchHealth = (options) => getJson("/health", {}, { timeoutMs: 70000, ...options });
