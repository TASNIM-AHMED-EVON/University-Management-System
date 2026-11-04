import { useState } from "react";
import { api } from "../api/client";

export default function EquipmentPanel() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSearch(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await api.searchEquipment(q);
      setResults(data.results);
      setNotFound(data.notFound);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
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

  return (
    <div className="panel">
      <h2>Find Lab Equipment</h2>
      <form onSubmit={handleSearch} className="ask-form">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. oscilloscope" />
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
