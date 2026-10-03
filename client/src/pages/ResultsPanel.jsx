import { useEffect, useState } from "react";
import { api } from "../api/client";

export default function ResultsPanel() {
  const [results, setResults] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .myResults()
      .then(setResults)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading your results...</p>;

  return (
    <div className="panel">
      <h2>My Results</h2>
      <p className="hint">Only your own results are ever shown here — matched by your roll and department.</p>
      {error && <p className="error">{error}</p>}
      {results.length === 0 ? (
        <p>No results published yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Course</th>
              <th>Marks</th>
              <th>Session</th>
              <th>Published</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r, i) => (
              <tr key={i}>
                <td>{r.course}</td>
                <td>{r.marks}</td>
                <td>{r.session}</td>
                <td>{new Date(r.published_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
