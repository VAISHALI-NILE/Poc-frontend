import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { ToastProvider } from "../components/Toast";
import { mockFetch } from "../testUtils";

const renderApp = () =>
  render(
    <ToastProvider>
      <App />
    </ToastProvider>
  );

beforeEach(() => {
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
  window.scrollTo = jest.fn();
});

afterEach(() => {
  delete global.fetch;
});

test("searching shows results per source and isolates a failing source", async () => {
  mockFetch((url) => {
    switch (url.pathname) {
      case "/search":
        return { body: { youtube: [{ id: "1", title: "Intro video", url: "https://y/1", views: 10 }], nextPageToken: null } };
      case "/articles":
        return { status: 503, body: { error: "Not configured", code: "SOURCE_NOT_CONFIGURED" } };
      case "/papers":
        return { body: { papers: [], nextPage: null } };
      case "/blogs":
        return { body: { blogs: [{ title: "A blog", url: "https://b/1" }], nextStartIndex: null } };
      default:
        return { body: {} };
    }
  });

  renderApp();
  await userEvent.type(screen.getByRole("searchbox"), "physics{enter}");

  expect(await screen.findByText("Intro video")).toBeInTheDocument();
  expect(await screen.findByText("A blog")).toBeInTheDocument();
  expect(await screen.findByText("Articles isn't connected")).toBeInTheDocument();
  expect(await screen.findByText("No papers found")).toBeInTheDocument();
  expect(window.location.search).toBe("?q=physics");
});

test("saving a result updates the header count and the saved panel", async () => {
  mockFetch((url) =>
    url.pathname === "/search"
      ? { body: { youtube: [{ id: "1", title: "Keep me", url: "https://y/keep" }] } }
      : { body: {} }
  );
  renderApp();
  await userEvent.type(screen.getByRole("searchbox"), "keep{enter}");
  await userEvent.click(await screen.findByRole("button", { name: "Save “Keep me”" }));

  expect(screen.getByLabelText("1 saved")).toBeInTheDocument();
  expect(JSON.parse(window.localStorage.getItem("resource-search.saved.v1"))[0].url).toBe("https://y/keep");

  await userEvent.click(screen.getByRole("button", { name: /Saved/ }));
  const dialog = screen.getByRole("dialog", { hidden: true });
  expect(within(dialog).getByText("Keep me")).toBeInTheDocument();
});

test("empty searches are rejected client-side", async () => {
  const calls = mockFetch(() => ({ body: {} }));
  renderApp();
  await userEvent.click(screen.getByRole("button", { name: "Search" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Type a topic to search for.");
  expect(calls.filter((u) => u.pathname !== "/health")).toHaveLength(0);
});
