import { useCallback, useEffect, useRef, useState } from "react";
import Header from "./components/Header";
import SearchBar from "./components/SearchBar";
import SourceTabs from "./components/SourceTabs";
import Overview from "./components/Overview";
import SourcePanel from "./components/SourcePanel";
import Landing from "./components/Landing";
import SavedDrawer from "./components/SavedDrawer";
import { useToast } from "./components/Toast";
import { SOURCES, SOURCE_KEYS, getSource, fetchHealth } from "./api/sources";
import { useResourceSearch } from "./hooks/useResourceSearch";
import { useLibrary } from "./hooks/useLibrary";
import { useUrlState } from "./hooks/useUrlState";
import { useElapsed } from "./hooks/useElapsed";

const keysForTab = (tab) => (tab === "all" ? SOURCE_KEYS : [tab]);

export default function App() {
  const [{ q, tab }, navigate] = useUrlState();
  const search = useResourceSearch();
  const library = useLibrary();
  const toast = useToast();
  const [savedOpen, setSavedOpen] = useState(false);
  const inputRef = useRef(null);
  const slow = useElapsed(search.isLoading, 8000);

  // Wake the API early (free hosting sleeps when idle). Failures are harmless.
  useEffect(() => {
    fetchHealth().catch(() => {});
  }, []);

  // The URL is the source of truth: run a search whenever the query changes
  // (typing, suggestions, back/forward, shared links).
  const { search: runSearch, ensure, query: currentQuery } = search;
  useEffect(() => {
    if (!q) {
      if (currentQuery) search.clear();
      return;
    }
    if (q !== currentQuery) runSearch(q, keysForTab(tab));
    else ensure(keysForTab(tab));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, tab]);

  useEffect(() => {
    document.title = q ? `${q} · Resource Search` : "Resource Search — videos, articles, papers and blogs";
  }, [q]);

  // "/" focuses the search box, like many search tools.
  useEffect(() => {
    const onKey = (event) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
      if (event.key === "/" && !typing && !savedOpen) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [savedOpen]);

  const submitSearch = useCallback(
    (query) => {
      library.addRecent(query);
      if (query === q) runSearch(query, keysForTab(tab)); // explicit re-run
      navigate({ q: query, tab });
    },
    [library, navigate, q, runSearch, tab]
  );

  const goHome = useCallback(() => navigate({ q: "", tab: "all" }), [navigate]);

  const changeTab = useCallback((next) => navigate({ q, tab: next }, { replace: true }), [navigate, q]);

  const showSource = useCallback(
    (key) => {
      navigate({ q, tab: key });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [navigate, q]
  );

  const toggleSave = useCallback(
    (type, item) => {
      const added = library.toggleSaved(type, item);
      toast(added ? "Saved for later" : "Removed from saved", {
        action: added
          ? { label: "View", onClick: () => setSavedOpen(true) }
          : { label: "Undo", onClick: () => library.toggleSaved(type, item) },
      });
    },
    [library, toast]
  );

  const activeSource = tab === "all" ? null : getSource(tab);
  const settledCount = SOURCES.filter((s) => search.sources[s.key].status === "success").length;
  const totalFound = SOURCES.reduce((sum, s) => sum + search.sources[s.key].items.length, 0);

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to results
      </a>
      <Header savedCount={library.saved.length} onOpenSaved={() => setSavedOpen(true)} onHome={goHome} />

      <main id="main" className={`main${q ? " main--results" : " main--home"}`}>
        <div className="container">
          <div className="hero">
            {!q && (
              <>
                <p className="eyebrow">One search · four kinds of sources</p>
                <h1 className="hero__title">
                  Find the best <em>videos</em>, articles, papers and blogs on any topic.
                </h1>
                <p className="hero__lede">
                  Results from YouTube, the web, academic indexes and blogs, ranked and side by side — so you can
                  learn from the right format.
                </p>
              </>
            )}
            {q && <h1 className="visually-hidden">Results for {q}</h1>}
            <SearchBar
              ref={inputRef}
              initialValue={q}
              onSearch={submitSearch}
              onClear={goHome}
              busy={search.isLoading}
              size={q ? "compact" : "large"}
            />
          </div>

          {!q && <Landing recent={library.recent} onSearch={submitSearch} onRemoveRecent={library.removeRecent} />}

          {q && (
            <>
              <div className="results-header">
                <SourceTabs active={tab} onChange={changeTab} sources={search.sources} />
              </div>

              <p className="visually-hidden" aria-live="polite">
                {search.isLoading ? `Searching for ${q}…` : `${totalFound} results loaded from ${settledCount} sources.`}
              </p>

              {slow && (
                <p className="notice" role="status">
                  <span className="spinner" aria-hidden="true" />
                  Still working — the server may be waking up after being idle. This can take up to a minute.
                </p>
              )}

              <div id="results-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="results-panel">
                {activeSource ? (
                  <SourcePanel
                    source={activeSource}
                    entry={search.sources[activeSource.key]}
                    query={q}
                    savedUrls={library.savedUrls}
                    onToggleSave={toggleSave}
                    onRetry={() => search.retry(activeSource.key)}
                    onLoadMore={() => search.loadMore(activeSource.key)}
                  />
                ) : (
                  <Overview
                    sources={search.sources}
                    savedUrls={library.savedUrls}
                    onToggleSave={toggleSave}
                    onRetry={search.retry}
                    onShowSource={showSource}
                  />
                )}
              </div>
            </>
          )}
        </div>
      </main>

      <footer className="site-footer">
        <div className="container site-footer__inner">
          <p>Results come live from YouTube, Google Programmable Search, Google Scholar / OpenAlex.</p>
          <p>Saved items and recent searches stay in your browser.</p>
        </div>
      </footer>

      <SavedDrawer
        open={savedOpen}
        onClose={() => setSavedOpen(false)}
        saved={library.saved}
        onRemove={library.removeSaved}
        onClear={library.clearSaved}
      />
    </>
  );
}
