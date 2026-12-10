// Deterministic test fixtures. These are used ONLY by the Playwright tests and
// screenshot script to mock the API; the application never ships them.
const API = process.env.E2E_API_BASE_URL || "https://poc-backend-waps.onrender.com";

const COLORS = ["#24345c", "#b23a2a", "#2c7353", "#7f4f96", "#2b5a9b", "#8a6a1f"];
const image = (i, label) =>
  `https://fixtures.test/img/${i}.svg?label=${encodeURIComponent(label)}`;

function svg(i, label) {
  const color = COLORS[i % COLORS.length];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="#161a24"/></linearGradient></defs><rect width="320" height="180" fill="url(#g)"/><circle cx="262" cy="40" r="70" fill="#fff" opacity=".07"/><text x="22" y="150" font-family="Georgia, serif" font-size="22" fill="#fff" opacity=".9">${label}</text></svg>`;
}

const topics = [
  "Neural networks, explained visually",
  "Gradient descent in 10 minutes",
  "Backpropagation from scratch",
  "Transformers and attention, intuitively",
  "Training your first image classifier",
  "Overfitting and regularisation",
  "Decision trees vs random forests",
  "How recommendation systems work",
];
const channels = ["3Blue1Brown", "StatQuest", "Two Minute Papers", "freeCodeCamp.org", "Computerphile", "Sentdex"];

function videos(query, page = 1) {
  return topics.map((title, i) => {
    const n = i + (page - 1) * topics.length;
    return {
      id: `vid${n}`,
      title: page > 1 ? `${title} — part ${page}` : title,
      url: `https://www.youtube.com/watch?v=vid${n}`,
      thumbnail: image(n, title.split(" ").slice(0, 2).join(" ")),
      channel: channels[n % channels.length],
      publishedAt: new Date(Date.now() - (n + 1) * 86400000 * 37).toISOString(),
      duration: `PT${8 + n}M${(n * 7) % 60}S`,
      views: Math.round(4200000 / (n + 1)),
      likes: Math.round(98000 / (n + 1)),
    };
  });
}

const articleSites = [
  ["developer.mozilla.org", "A practical guide"],
  ["en.wikipedia.org", "Overview and history"],
  ["towardsdatascience.com", "A beginner-friendly walkthrough"],
  ["ibm.com", "What it is and how it works"],
  ["cs.stanford.edu", "Lecture notes"],
  ["geeksforgeeks.org", "Tutorial with examples"],
];

const articles = (query, start = 1) =>
  articleSites.map(([source, suffix], i) => ({
    title: `${cap(query)}: ${suffix}${start > 1 ? ` (${start + i})` : ""}`,
    url: `https://${source}/${slug(query)}-${start + i}`,
    snippet: `An accessible introduction to ${query}, covering the core ideas, common pitfalls and how practitioners apply them in real projects today.`,
    source,
  }));

const papers = (query, page = 1) =>
  [
    ["Deep learning", "Y LeCun, Y Bengio, G Hinton", "Nature", 2015, 78000],
    ["Attention is all you need", "A Vaswani, N Shazeer, N Parmar et al.", "NeurIPS", 2017, 120000],
    ["A survey of methods and open problems", "J Smith, A Kumar", "ACM Computing Surveys", 2021, 940],
    ["Scaling laws for neural language models", "J Kaplan, S McCandlish et al.", "arXiv", 2020, 3100],
  ].map(([title, authors, venue, year, citations], i) => ({
    title: page > 1 ? `${title} (page ${page})` : title,
    url: `https://doi.org/10.0000/fixture.${page}.${i}`,
    summary: `We study ${query} and present results that clarify when and why these approaches work, with experiments across several benchmark datasets.`,
    authors,
    venue,
    date: String(year),
    citations,
    provider: "OpenAlex",
  }));

const blogs = (query) =>
  [
    ["Lessons learned shipping " + query, "engineering.atspotify.com", true],
    ["My notes on " + query, "karpathy.github.io", true],
    ["Why " + query + " matters for product teams", "blog.example.dev", false],
  ].map(([title, source, img], i) => ({
    title,
    url: `https://${source}/post/${slug(query)}-${i}`,
    snippet: `A hands-on write-up about ${query}: what worked, what didn't, and what I'd do differently next time.`,
    source,
    imageUrl: img ? image(20 + i, source.split(".")[0]) : "",
  }));

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/**
 * Install API mocks on a Playwright page.
 * `overrides` maps endpoint name (search|articles|papers|blogs|health) to
 * { status, body } or a function(url) returning that, for error scenarios.
 */
async function mockApi(page, overrides = {}) {
  const calls = [];
  await page.route("https://fixtures.test/img/**", (route) => {
    const url = new URL(route.request().url());
    const i = parseInt(url.pathname.split("/").pop(), 10) || 0;
    route.fulfill({ contentType: "image/svg+xml", body: svg(i, url.searchParams.get("label") || "") });
  });
  await page.route(`${API}/**`, async (route) => {
    const url = new URL(route.request().url());
    const endpoint = url.pathname.replace(/^\//, "");
    const q = url.searchParams.get("q") || "";
    calls.push({ endpoint, params: Object.fromEntries(url.searchParams) });

    const override = overrides[endpoint];
    if (override) {
      const { status = 200, body = {}, delay = 0 } = typeof override === "function" ? override(url) : override;
      if (delay) await new Promise((r) => setTimeout(r, delay));
      return route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    }

    let body;
    if (endpoint === "health") body = { status: "ok", sources: { videos: true, articles: true, papers: true, blogs: true } };
    else if (endpoint === "search") {
      const token = url.searchParams.get("pageToken");
      const pageNo = token ? Number(token.replace("PAGE", "")) : 1;
      body = { youtube: videos(q, pageNo), nextPageToken: pageNo < 2 ? `PAGE${pageNo + 1}` : null };
    } else if (endpoint === "articles") {
      const start = Number(url.searchParams.get("start") || 1);
      body = { articles: articles(q, start), nextStartIndex: start < 11 ? start + 10 : null };
    } else if (endpoint === "papers") {
      const pageNo = Number(url.searchParams.get("page") || 1);
      body = { papers: papers(q, pageNo), nextPage: pageNo < 2 ? pageNo + 1 : null };
    } else if (endpoint === "blogs") body = { blogs: blogs(q), nextStartIndex: null };
    else return route.fulfill({ status: 404, contentType: "application/json", body: '{"error":"Not found"}' });

    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  });
  return calls;
}

module.exports = { mockApi, API };
