import { useRef } from "react";
import { FiGrid } from "react-icons/fi";
import { SOURCES } from "../api/sources";

const TABS = [{ key: "all", label: "All", icon: FiGrid }, ...SOURCES];

/** Source filter rendered as an accessible tab list (arrow keys move focus). */
export default function SourceTabs({ active, onChange, sources }) {
  const refs = useRef({});

  const countFor = (key) => {
    if (key === "all") return null;
    const entry = sources[key];
    if (entry.status === "loading") return "…";
    if (entry.status === "error") return "!";
    if (entry.status === "success") return entry.items.length + (entry.nextCursor ? "+" : "");
    return null;
  };

  const onKeyDown = (event) => {
    const index = TABS.findIndex((tab) => tab.key === active);
    let next = null;
    if (event.key === "ArrowRight") next = (index + 1) % TABS.length;
    if (event.key === "ArrowLeft") next = (index - 1 + TABS.length) % TABS.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = TABS.length - 1;
    if (next === null) return;
    event.preventDefault();
    onChange(TABS[next].key);
    refs.current[TABS[next].key]?.focus();
  };

  return (
    <div className="tabs" role="tablist" aria-label="Filter results by source" onKeyDown={onKeyDown}>
      {TABS.map(({ key, label, icon: Icon }) => {
        const selected = key === active;
        const count = countFor(key);
        return (
          <button
            key={key}
            ref={(node) => (refs.current[key] = node)}
            type="button"
            role="tab"
            id={`tab-${key}`}
            aria-selected={selected}
            aria-controls="results-panel"
            tabIndex={selected ? 0 : -1}
            className={`tab tab--${key}`}
            onClick={() => onChange(key)}
          >
            <Icon aria-hidden="true" />
            <span>{label}</span>
            {count !== null && (
              <span className={`tab__count${count === "!" ? " tab__count--error" : ""}`} aria-hidden="true">
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
