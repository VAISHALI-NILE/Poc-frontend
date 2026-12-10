import { FiBookmark } from "react-icons/fi";

export default function Header({ savedCount, onOpenSaved, onHome }) {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <a
          href="/"
          className="brand"
          onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey) return;
            event.preventDefault();
            onHome();
          }}
        >
          <span className="brand__mark" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </span>
          <span className="brand__name">Resource Search</span>
        </a>
        <button type="button" className="button button--ghost" onClick={onOpenSaved}>
          <FiBookmark aria-hidden="true" />
          <span>Saved</span>
          {savedCount > 0 && (
            <span className="count-badge" aria-label={`${savedCount} saved`}>
              {savedCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
