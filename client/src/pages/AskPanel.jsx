import { useState } from "react";
import { api } from "../api/client";

export default function AskPanel() {
  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState([]); // [{question, answer, sources}]
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleAsk(e) {
    e.preventDefault();
    if (!question.trim()) return;
    setError("");
    setLoading(true);
    try {
      const data = await api.ask(question);
      setHistory((h) => [...h, { question, answer: data.answer, sources: data.sources }]);
      setQuestion("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="panel">
      <h2>Ask the University Assistant</h2>
      <div className="chat-history">
        {history.map((turn, i) => (
          <div key={i} className="chat-turn">
            <p className="chat-question">{turn.question}</p>
            <p className="chat-answer">{turn.answer}</p>
            {turn.sources.length > 0 && (
              <ul className="chat-sources">
                {turn.sources.map((s, j) => (
                  <li key={j}>
                    {s.document} ({s.docType}) — {(s.relevance * 100).toFixed(0)}% match
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
      <form onSubmit={handleAsk} className="ask-form">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="e.g. When is my CSE 2-1 midterm?"
        />
        <button type="submit" disabled={loading}>
          {loading ? "Thinking..." : "Ask"}
        </button>
      </form>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
