import { useCallback, useMemo } from "react";
import { useLocalStorage } from "./useLocalStorage";

const MAX_RECENT = 6;
const MAX_SAVED = 200;

/** Saved resources and recent searches, stored only in this browser. */
export function useLibrary() {
  const [saved, setSaved] = useLocalStorage("resource-search.saved.v1", []);
  const [recent, setRecent] = useLocalStorage("resource-search.recent.v1", []);

  const savedUrls = useMemo(() => new Set(saved.map((item) => item.url)), [saved]);

  /** Adds or removes an item; returns true when it was added. */
  const toggleSaved = useCallback(
    (type, item) => {
      const exists = savedUrls.has(item.url);
      setSaved((current) => {
        if (exists) return current.filter((entry) => entry.url !== item.url);
        const entry = {
          type,
          url: item.url,
          title: item.title,
          thumbnail: item.thumbnail || item.imageUrl || "",
          meta: item.channel || item.source || item.venue || item.authors || "",
          savedAt: new Date().toISOString(),
        };
        return [entry, ...current.filter((e) => e.url !== item.url)].slice(0, MAX_SAVED);
      });
      return !exists;
    },
    [savedUrls, setSaved]
  );

  const removeSaved = useCallback(
    (url) => setSaved((current) => current.filter((entry) => entry.url !== url)),
    [setSaved]
  );

  const clearSaved = useCallback(() => setSaved([]), [setSaved]);

  const addRecent = useCallback(
    (query) =>
      setRecent((current) =>
        [query, ...current.filter((q) => q.toLowerCase() !== query.toLowerCase())].slice(0, MAX_RECENT)
      ),
    [setRecent]
  );

  const removeRecent = useCallback(
    (query) => setRecent((current) => current.filter((q) => q !== query)),
    [setRecent]
  );

  return { saved, savedUrls, toggleSaved, removeSaved, clearSaved, recent, addRecent, removeRecent };
}
