import { FiArrowRight } from "react-icons/fi";
import { SOURCES } from "../api/sources";
import ResultList from "./ResultList";
import { EmptyState, ErrorState, SkeletonList } from "./States";

const PREVIEW_COUNT = { videos: 4, articles: 4, papers: 3, blogs: 3 };

/** "All" view: the top results from every source, each with a way into the full list. */
export default function Overview({ sources, savedUrls, onToggleSave, onRetry, onShowSource }) {
  return (
    <div className="overview">
      {SOURCES.map(({ key, label, icon: Icon, description }) => {
        const entry = sources[key];
        const preview = entry.items.slice(0, PREVIEW_COUNT[key]);
        const more = entry.items.length > preview.length || entry.nextCursor;
        return (
          <section key={key} className={`section section--${key}`} aria-labelledby={`section-${key}`}>
            <div className="section__header">
              <div>
                <h2 id={`section-${key}`} className="section__title">
                  <span className="source-dot" aria-hidden="true">
                    <Icon />
                  </span>
                  {label}
                </h2>
                <p className="section__description">{description}</p>
              </div>
              {entry.status === "success" && more && (
                <button type="button" className="button button--link" onClick={() => onShowSource(key)}>
                  See all {label.toLowerCase()} <FiArrowRight aria-hidden="true" />
                </button>
              )}
            </div>

            {entry.status === "loading" && <SkeletonList variant={key} count={PREVIEW_COUNT[key]} />}
            {entry.status === "error" && (
              <ErrorState compact error={entry.error} sourceLabel={label} onRetry={() => onRetry(key)} />
            )}
            {entry.status === "success" && preview.length === 0 && (
              <EmptyState compact title={`No ${label.toLowerCase()} found`} detail="Try a broader or differently worded search." />
            )}
            {preview.length > 0 && (
              <ResultList sourceKey={key} items={preview} savedUrls={savedUrls} onToggleSave={onToggleSave} />
            )}
          </section>
        );
      })}
    </div>
  );
}
