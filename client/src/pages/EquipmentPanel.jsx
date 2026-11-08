import { useEffect, useId, useRef, useState } from "react";
import { api } from "../api/client";

/** Shows the part the person already typed normally and the rest in bold, like a search engine does. */
function SuggestionText({ name, typed }) {
  const t = typed.trim();
  if (t && name.toLowerCase().startsWith(t.toLowerCase())) {
    return <span className="suggest-text">{name.slice(0, t.length)}<b>{name.slice(t.length)}</b></span>;
  }
  return <span className="suggest-text">{name}</span>;
}

export default function EquipmentPanel() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Suggestions that appear under the search box while typing.
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const [active, setActive] = useState(-1);
  const requestId = useRef(0);
  const boxRef = useRef(null);
  const listId = useId();

  // Look up suggestions shortly after the person stops typing; ignore answers that arrive late.
  useEffect(() => {
    const text = q.trim();
    if (!showSuggest || text.length < 2) {
      setSuggestions([]);
      return undefined;
    }
    const id = ++requestId.current;
    const timer = setTimeout(async () => {
      try {
        const data = await api.suggestEquipment(text);
        if (id === requestId.current) {
          setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
          setActive(-1);
        }
      } catch {
        if (id === requestId.current) setSuggestions([]);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [q, showSuggest]);

  async function runSearch(text) {
    setError("");
    setShowSuggest(false);
    setSuggestions([]);
    setLoading(true);
    try {
      const data = await api.searchEquipment(text);
      setResults(data.results);
      setNotFound(data.notFound);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleSearch(e) {
    e.preventDefault();
    runSearch(q);
  }

  function choose(name) {
    setQ(name);
    runSearch(name);
  }

  function handleKeyDown(e) {
    const open = showSuggest && suggestions.length > 0;
    if (e.key === "Escape") {
      setShowSuggest(false);
    } else if (open && e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % suggestions.length);
    } else if (open && e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (open && e.key === "Enter" && active >= 0) {
      e.preventDefault();
      choose(suggestions[active].name);
    }
  }

  async function handleBorrow(id) {
    try {
      await api.requestBorrow(id);
      alert("Borrow request submitted — you'll be notified once it's reviewed.");
    } catch (err) {
      alert(err.message);
    }
  }

  const open = showSuggest && suggestions.length > 0;

  return (
    <div className="panel">
      <h2>Find Lab Equipment</h2>
      <form onSubmit={handleSearch} className="ask-form">
        <div
          className="suggest-box"
          ref={boxRef}
          onBlur={(e) => { if (!boxRef.current?.contains(e.relatedTarget)) setShowSuggest(false); }}
        >
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setShowSuggest(true); }}
            onFocus={() => { if (q.trim().length >= 2) setShowSuggest(true); }}
            onKeyDown={handleKeyDown}
            placeholder="e.g. oscilloscope"
            autoComplete="off"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
          />
          {open && (
            <ul className="suggest-list" id={listId} role="listbox">
              {suggestions.map((s, i) => (
                <li
                  key={s.name}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  className={i === active ? "is-active" : ""}
                  onMouseDown={(e) => { e.preventDefault(); choose(s.name); }}
                  onMouseEnter={() => setActive(i)}
                >
                  <svg className="suggest-icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M15.5 15.5L21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                  <SuggestionText name={s.name} typed={q} />
                  {(s.labRoom || s.category) && <small>{s.labRoom || s.category}</small>}
                </li>
              ))}
            </ul>
          )}
        </div>
        <button type="submit" disabled={loading} aria-busy={loading}>
          {loading ? "Searching..." : "Search"}
        </button>
      </form>
      {error && <p className="error">{error}</p>}

      {notFound && (
        <p className="hint">
          Nothing closely matching "{q}" was found in any lab. We've logged your request —
          you'll be notified automatically if this becomes available.
        </p>
      )}

      <ul className="equipment-list">
        {results.map((eq) => (
          <li key={eq.id}>
            <strong>{eq.name}</strong> — {eq.lab_room} ({eq.quantity_available} available)
            <p>{eq.borrow_procedure}</p>
            <button className="btn-soft btn-sm" onClick={() => handleBorrow(eq.id)} disabled={eq.quantity_available <= 0}>
              Request to borrow
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
