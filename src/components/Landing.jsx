import { FiClock, FiX } from "react-icons/fi";
import { SOURCES } from "../api/sources";

const SUGGESTIONS = ["Machine learning basics", "React hooks", "Climate change policy", "Quantum computing", "UX research methods"];

export default function Landing({ recent, onSearch, onRemoveRecent }) {
  return (
    <div className="landing">
      <div className="chips" aria-label="Suggested searches" role="group">
        <span className="chips__label">Try</span>
        {SUGGESTIONS.map((suggestion) => (
          <button key={suggestion} type="button" className="chip" onClick={() => onSearch(suggestion)}>
            {suggestion}
          </button>
        ))}
      </div>

      {recent.length > 0 && (
        <section className="recent" aria-labelledby="recent-title">
          <h2 id="recent-title" className="eyebrow">
            Recent searches
          </h2>
          <ul className="recent__list">
            {recent.map((query) => (
              <li key={query} className="recent__item">
                <button type="button" className="recent__query" onClick={() => onSearch(query)}>
                  <FiClock aria-hidden="true" />
                  {query}
                </button>
                <button
                  type="button"
                  className="icon-button icon-button--small"
                  aria-label={`Remove “${query}” from recent searches`}
                  onClick={() => onRemoveRecent(query)}
                >
                  <FiX aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="how" aria-labelledby="how-title">
        <h2 id="how-title" className="eyebrow">
          What you get from one search
        </h2>
        <ul className="how__grid">
          {SOURCES.map(({ key, label, icon: Icon, description }) => (
            <li key={key} className={`how__item how__item--${key}`}>
              <span className="source-dot" aria-hidden="true">
                <Icon />
              </span>
              <div>
                <h3>{label}</h3>
                <p>{description}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
