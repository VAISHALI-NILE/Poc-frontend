import { useCallback, useEffect, useReducer, useRef } from "react";
import { SOURCES, SOURCE_KEYS, getSource } from "../api/sources";

const emptySource = () => ({
  status: "idle", // idle | loading | success | error
  items: [],
  nextCursor: null,
  error: null,
  loadingMore: false,
  moreError: null,
});

const initialState = () => ({
  query: "",
  sources: Object.fromEntries(SOURCE_KEYS.map((key) => [key, emptySource()])),
});

const dedupe = (items) => {
  const seen = new Set();
  return items.filter((item) => {
    const id = item.url || item.title;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
};

function reducer(state, action) {
  const patch = (key, changes) => ({
    ...state,
    sources: { ...state.sources, [key]: { ...state.sources[key], ...changes } },
  });

  switch (action.type) {
    case "reset":
      return { ...initialState(), query: action.query };
    case "start":
      return patch(action.key, { ...emptySource(), status: "loading" });
    case "success":
      return patch(action.key, {
        status: "success",
        items: dedupe(action.items),
        nextCursor: action.nextCursor,
        error: null,
      });
    case "failure":
      return patch(action.key, { status: "error", error: action.error, items: [], nextCursor: null });
    case "moreStart":
      return patch(action.key, { loadingMore: true, moreError: null });
    case "moreSuccess": {
      const current = state.sources[action.key];
      const items = dedupe([...current.items, ...action.items]);
      const grew = items.length > current.items.length;
      return patch(action.key, {
        loadingMore: false,
        items,
        // Stop paging if the API keeps returning items we already have.
        nextCursor: grew ? action.nextCursor : null,
      });
    }
    case "moreFailure":
      return patch(action.key, { loadingMore: false, moreError: action.error });
    default:
      return state;
  }
}

/**
 * Runs searches against every source independently, so one slow or failing
 * source never blocks or breaks the others.
 */
export function useResourceSearch() {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const stateRef = useRef(state);
  stateRef.current = state;
  const controllers = useRef({});

  const abort = (key) => {
    controllers.current[key]?.abort();
    delete controllers.current[key];
  };

  useEffect(() => () => SOURCE_KEYS.forEach(abort), []);

  const runSource = useCallback(async (key, query, cursor = null) => {
    const source = getSource(key);
    const isMore = cursor !== null;
    abort(key);
    const controller = new AbortController();
    controllers.current[key] = controller;
    dispatch({ type: isMore ? "moreStart" : "start", key });

    try {
      const { items, nextCursor } = await source.fetchPage(query, cursor, {
        signal: controller.signal,
      });
      if (controller.signal.aborted || stateRef.current.query !== query) return;
      dispatch({ type: isMore ? "moreSuccess" : "success", key, items, nextCursor });
    } catch (error) {
      if (controller.signal.aborted || stateRef.current.query !== query) return;
      dispatch({
        type: isMore ? "moreFailure" : "failure",
        key,
        error: { message: error.message, code: error.code || "UNKNOWN" },
      });
    } finally {
      if (controllers.current[key] === controller) delete controllers.current[key];
    }
  }, []);

  /** Start a new search, fetching only the requested sources. */
  const search = useCallback(
    (query, keys = SOURCE_KEYS) => {
      SOURCE_KEYS.forEach(abort);
      stateRef.current = { ...initialState(), query };
      dispatch({ type: "reset", query });
      keys.forEach((key) => runSource(key, query));
    },
    [runSource]
  );

  /** Fetch sources that have not been requested yet for the current query. */
  const ensure = useCallback(
    (keys) => {
      const { query, sources } = stateRef.current;
      if (!query) return;
      keys.filter((key) => sources[key].status === "idle").forEach((key) => runSource(key, query));
    },
    [runSource]
  );

  const retry = useCallback(
    (key) => {
      const { query } = stateRef.current;
      if (query) runSource(key, query);
    },
    [runSource]
  );

  const loadMore = useCallback(
    (key) => {
      const { query, sources } = stateRef.current;
      const entry = sources[key];
      if (!query || entry.loadingMore || entry.nextCursor === null) return;
      runSource(key, query, entry.nextCursor);
    },
    [runSource]
  );

  const clear = useCallback(() => {
    SOURCE_KEYS.forEach(abort);
    stateRef.current = initialState();
    dispatch({ type: "reset", query: "" });
  }, []);

  const isLoading = SOURCES.some((s) => state.sources[s.key].status === "loading");

  return { ...state, isLoading, search, ensure, retry, loadMore, clear };
}
