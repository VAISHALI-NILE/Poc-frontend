import { useEffect, useId, useMemo, useState } from "react";
import { FiFilter, FiX } from "react-icons/fi";
import ResultList from "./ResultList";
import { EmptyState, ErrorState, SkeletonList } from "./States";
import { describeError } from "../utils/errors";
import { pluralize } from "../utils/format";

/** Full results for one source, with sorting, in-results filtering and paging. */
export default function SourcePanel({ source, entry, query, savedUrls, onToggleSave, onRetry, onLoadMore }) {
  const [sortKey, setSortKey] = useState("rank");
  const [filter, setFilter] = useState("");
  const sortId = useId();
  const filterId = useId();

  useEffect(() => {
    setSortKey("rank");
    setFilter("");
  }, [source.key, query]);

  const visible = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    const filtered = needle
      ? entry.items.filter((item) =>
          [item.title, item.snippet, item.summary, item.channel, item.source, item.authors, item.venue]
            .filter(Boolean)
            .some((text) => text.toLowerCase().includes(needle))
        )
      : entry.items;
    const sort = source.sorts.find((option) => option.key === sortKey);
    return sort?.compare ? [...filtered].sort(sort.compare) : filtered;
  }, [entry.items, filter, sortKey, source.sorts]);

  if (entry.status === "loading" || entry.status === "idle") {
    return <SkeletonList variant={source.key} count={6} />;
  }
  if (entry.status === "error") {
    return <ErrorState error={entry.error} sourceLabel={source.label} onRetry={onRetry} />;
  }
  if (entry.items.length === 0) {
    return (
      <EmptyState
        title={`No ${source.label.toLowerCase()} found for “${query}”`}
        detail="Try fewer or more general keywords, or check the spelling."
      />
    );
  }

  return (
    <div className="source-panel">
      <div className="toolbar">
        <p className="toolbar__summary">
          {filter
            ? `Showing ${visible.length} of ${pluralize(entry.items.length, source.singular)}`
            : `${pluralize(entry.items.length, source.singular)} loaded`}
        </p>
        <div className="toolbar__controls">
          <div className="input-with-icon">
            <label htmlFor={filterId} className="visually-hidden">
              Filter loaded {source.label.toLowerCase()}
            </label>
            <FiFilter aria-hidden="true" />
            <input
              id={filterId}
              type="text"
              className="input input--small"
              placeholder={`Filter ${source.label.toLowerCase()}…`}
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            />
            {filter && (
              <button type="button" className="icon-button icon-button--small" aria-label="Clear filter" onClick={() => setFilter("")}>
                <FiX aria-hidden="true" />
              </button>
            )}
          </div>
          {source.sorts.length > 1 && (
            <div className="select-field">
              <label htmlFor={sortId}>Sort</label>
              <select id={sortId} className="input input--small" value={sortKey} onChange={(e) => setSortKey(e.target.value)}>
                {source.sorts.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {visible.length > 0 ? (
        <ResultList sourceKey={source.key} items={visible} savedUrls={savedUrls} onToggleSave={onToggleSave} />
      ) : (
        <EmptyState title="Nothing matches that filter" detail="Clear the filter to see every loaded result." />
      )}

      <div className="load-more">
        {entry.moreError && (
          <p className="field-error" role="alert">
            {describeError(entry.moreError, source.label).title}. {entry.moreError.message}
          </p>
        )}
        {entry.nextCursor !== null ? (
          <button type="button" className="button button--secondary" onClick={onLoadMore} disabled={entry.loadingMore}>
            {entry.loadingMore && <span className="spinner" aria-hidden="true" />}
            {entry.loadingMore ? "Loading…" : `Load more ${source.label.toLowerCase()}`}
          </button>
        ) : (
          <p className="load-more__end">You've reached the end of the {source.label.toLowerCase()}.</p>
        )}
      </div>
    </div>
  );
}
