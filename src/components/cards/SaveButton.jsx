import { FiBookmark } from "react-icons/fi";

export default function SaveButton({ saved, onToggle, title, className = "" }) {
  return (
    <button
      type="button"
      className={`icon-button save-button${saved ? " save-button--active" : ""} ${className}`}
      aria-pressed={saved}
      aria-label={saved ? `Remove “${title}” from saved` : `Save “${title}”`}
      title={saved ? "Remove from saved" : "Save for later"}
      onClick={onToggle}
    >
      <FiBookmark aria-hidden="true" />
    </button>
  );
}
