import { useCallback, useEffect, useState } from "react";
import { SOURCE_KEYS } from "../api/sources";

const parse = () => {
  const params = new URLSearchParams(window.location.search);
  const type = params.get("type");
  return {
    q: (params.get("q") || "").trim(),
    tab: SOURCE_KEYS.includes(type) ? type : "all",
  };
};

/** Keeps the query and active tab in the address bar: shareable and back-button friendly. */
export function useUrlState() {
  const [urlState, setUrlState] = useState(parse);

  useEffect(() => {
    const onPop = () => setUrlState(parse());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = useCallback(({ q, tab }, { replace = false } = {}) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (q && tab && tab !== "all") params.set("type", tab);
    const search = params.toString();
    const url = `${window.location.pathname}${search ? `?${search}` : ""}`;
    window.history[replace ? "replaceState" : "pushState"](null, "", url);
    setUrlState({ q: q || "", tab: tab || "all" });
  }, []);

  return [urlState, navigate];
}
