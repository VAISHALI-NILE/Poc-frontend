import { useEffect, useRef, useState } from "react";
import { FiBookmark, FiExternalLink, FiTrash2, FiX } from "react-icons/fi";
import { SOURCES, getSource } from "../api/sources";
import { formatRelativeDate, safeHref } from "../utils/format";

/** Saved resources in a modal side panel (native <dialog>: focus trap + Esc). */
export default function SavedDrawer({ open, onClose, saved, onRemove, onClear }) {
  const dialogRef = useRef(null);
  const [type, setType] = useState("all");
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    } else if (!open && dialog.open) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
    if (!open) setConfirmClear(false);
  }, [open]);

  const counts = SOURCES.reduce(
    (acc, { key }) => ({ ...acc, [key]: saved.filter((item) => item.type === key).length }),
    {}
  );
  const visible = type === "all" ? saved : saved.filter((item) => item.type === type);

  useEffect(() => {
    if (type !== "all" && counts[type] === 0) setType("all");
  }, [type, counts]);

  return (
    <dialog
      ref={dialogRef}
      className="drawer"
      aria-labelledby="saved-title"
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose(); // backdrop click
      }}
    >
      <div className="drawer__panel">
        <header className="drawer__header">
          <div>
            <h2 id="saved-title" className="drawer__title">
              Saved resources
            </h2>
            <p className="drawer__subtitle">Stored in this browser only.</p>
          </div>
          <button type="button" className="icon-button" aria-label="Close saved resources" onClick={onClose}>
            <FiX aria-hidden="true" />
          </button>
        </header>

        {saved.length === 0 ? (
          <div className="state drawer__empty">
            <FiBookmark className="state__icon" aria-hidden="true" />
            <div>
              <p className="state__title">Nothing saved yet</p>
              <p className="state__detail">Use the bookmark on any result to keep it here for later.</p>
            </div>
          </div>
        ) : (
          <>
            <div className="chips chips--filters" role="group" aria-label="Filter saved resources">
              <button type="button" className="chip" aria-pressed={type === "all"} onClick={() => setType("all")}>
                All <span className="chip__count">{saved.length}</span>
              </button>
              {SOURCES.filter(({ key }) => counts[key] > 0).map(({ key, label }) => (
                <button key={key} type="button" className="chip" aria-pressed={type === key} onClick={() => setType(key)}>
                  {label} <span className="chip__count">{counts[key]}</span>
                </button>
              ))}
            </div>

            <ul className="saved-list">
              {visible.map((item) => {
                const source = getSource(item.type);
                const Icon = source?.icon;
                return (
                  <li key={item.url} className={`saved-item saved-item--${item.type}`}>
                    <span className="source-dot" aria-hidden="true">
                      {Icon && <Icon />}
                    </span>
                    <div className="saved-item__body">
                      <a href={safeHref(item.url)} target="_blank" rel="noopener noreferrer" className="saved-item__title">
                        {item.title}
                        <FiExternalLink aria-hidden="true" />
                        <span className="visually-hidden"> (opens in a new tab)</span>
                      </a>
                      <p className="saved-item__meta">
                        {[source?.label, item.meta, `saved ${formatRelativeDate(item.savedAt)}`].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="icon-button icon-button--small"
                      aria-label={`Remove “${item.title}”`}
                      onClick={() => onRemove(item.url)}
                    >
                      <FiTrash2 aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>

            <footer className="drawer__footer">
              {confirmClear ? (
                <div className="confirm" role="group" aria-label="Confirm clearing saved resources">
                  <span>Remove all {saved.length} saved resources?</span>
                  <button type="button" className="button button--secondary" onClick={() => setConfirmClear(false)}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="button button--danger"
                    onClick={() => {
                      onClear();
                      setConfirmClear(false);
                    }}
                  >
                    Remove all
                  </button>
                </div>
              ) : (
                <button type="button" className="button button--ghost" onClick={() => setConfirmClear(true)}>
                  <FiTrash2 aria-hidden="true" /> Clear all
                </button>
              )}
            </footer>
          </>
        )}
      </div>
    </dialog>
  );
}
