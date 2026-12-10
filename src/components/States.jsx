import { FiAlertCircle, FiRefreshCw, FiSearch, FiSlash } from "react-icons/fi";
import { describeError } from "../utils/errors";

export function ErrorState({ error, sourceLabel, onRetry, compact }) {
  const { title, detail, retryable } = describeError(error, sourceLabel);
  const notConfigured = error?.code === "SOURCE_NOT_CONFIGURED";
  const Icon = notConfigured ? FiSlash : FiAlertCircle;
  return (
    <div className={`state state--error${compact ? " state--compact" : ""}`} role="alert">
      <Icon className="state__icon" aria-hidden="true" />
      <div>
        <p className="state__title">{title}</p>
        <p className="state__detail">{detail}</p>
      </div>
      {retryable && onRetry && (
        <button type="button" className="button button--secondary" onClick={onRetry}>
          <FiRefreshCw aria-hidden="true" /> Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, detail, compact }) {
  return (
    <div className={`state${compact ? " state--compact" : ""}`}>
      <FiSearch className="state__icon" aria-hidden="true" />
      <div>
        <p className="state__title">{title}</p>
        {detail && <p className="state__detail">{detail}</p>}
      </div>
    </div>
  );
}

export function SkeletonList({ variant, count }) {
  return (
    <div className={`results results--${variant}`} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`skeleton skeleton--${variant}`}>
          {variant === "videos" && <div className="skeleton__media" />}
          <div className="skeleton__line skeleton__line--short" />
          <div className="skeleton__line" />
          <div className="skeleton__line skeleton__line--mid" />
        </div>
      ))}
    </div>
  );
}
