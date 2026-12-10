import { forwardRef, useEffect, useId, useState } from "react";
import { FiSearch, FiX } from "react-icons/fi";
import { MAX_QUERY_LENGTH } from "../config";

const SearchBar = forwardRef(function SearchBar({ initialValue, onSearch, onClear, busy, size }, ref) {
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState("");
  const inputId = useId();
  const errorId = useId();

  // Follow back/forward navigation.
  useEffect(() => setValue(initialValue), [initialValue]);

  const submit = (event) => {
    event.preventDefault();
    const query = value.replace(/\s+/g, " ").trim();
    if (!query) {
      setError("Type a topic to search for.");
      return;
    }
    if (query.length > MAX_QUERY_LENGTH) {
      setError(`Keep it under ${MAX_QUERY_LENGTH} characters.`);
      return;
    }
    setError("");
    onSearch(query);
  };

  const clear = () => {
    setValue("");
    setError("");
    onClear();
    ref?.current?.focus();
  };

  return (
    <form className={`search-bar search-bar--${size}`} role="search" onSubmit={submit} noValidate>
      <label htmlFor={inputId} className="visually-hidden">
        Search for videos, articles, papers and blogs
      </label>
      <div className={`search-bar__field${error ? " search-bar__field--invalid" : ""}`}>
        <FiSearch className="search-bar__icon" aria-hidden="true" />
        <input
          ref={ref}
          id={inputId}
          type="search"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            if (error) setError("");
          }}
          placeholder="Search a topic, e.g. “machine learning basics”"
          autoComplete="off"
          enterKeyHint="search"
          maxLength={MAX_QUERY_LENGTH + 50}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
        />
        {value && (
          <button type="button" className="icon-button search-bar__clear" onClick={clear} aria-label="Clear search">
            <FiX aria-hidden="true" />
          </button>
        )}
        <button type="submit" className="button button--primary search-bar__submit" aria-busy={busy} aria-label="Search">
          {busy ? <span className="spinner" aria-hidden="true" /> : <FiSearch aria-hidden="true" />}
          <span className="search-bar__submit-label" aria-hidden="true">Search</span>
        </button>
      </div>
      {error && (
        <p id={errorId} className="field-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
});

export default SearchBar;
