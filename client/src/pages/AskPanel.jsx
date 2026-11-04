import { useState } from "react";
import { api } from "../api/client";
import NavIcon from "./NavIcons";

const SUGGESTIONS = [
  "What are the university examination rules?",
  "Where can I find official department notices?",
  "How do I borrow equipment from a laboratory?",
];

export default function AskPanel() {
  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleAsk(e) {
    e.preventDefault();
    const submittedQuestion = question.trim();
    if (!submittedQuestion || loading) return;
    setError("");
    setLoading(true);
    try {
      const data = await api.ask(submittedQuestion);
      setHistory((current) => [...current, {
        question: submittedQuestion,
        answer: data.answer,
        sources: Array.isArray(data.sources) ? data.sources : [],
      }]);
      setQuestion("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="assistant-layout">
      <section className="assistant-main surface-card">
        <div className="assistant-heading">
          <div className="assistant-brand-icon">✧</div>
          <div><h2>Ask your university anything.</h2><p>Get contextual answers from university documents, academic records and official information.</p></div>
          <span className="assistant-online"><i /> Online</span>
        </div>

        {history.length === 0 ? (
          <div className="assistant-empty">
            <div className="assistant-visual"><div className="assistant-ring ring-a" /><div className="assistant-ring ring-b" /><span>✧</span></div>
            <h3>How can I help you today?</h3>
            <p>Ask in natural language. The assistant searches relevant university knowledge before composing an answer.</p>
            <div className="suggestion-grid">
              {SUGGESTIONS.map((suggestion) => <button type="button" key={suggestion} onClick={() => setQuestion(suggestion)}>{suggestion}<b>↗</b></button>)}
            </div>
          </div>
        ) : (
          <div className="chat-history assistant-history" aria-live="polite">
            {history.map((turn, index) => (
              <article className="chat-turn assistant-turn" key={index}>
                <div className="user-message"><span className="message-avatar" aria-hidden="true">You</span><div><small>You asked</small><p>{turn.question}</p></div></div>
                <div className="ai-message"><span className="message-avatar ai-avatar">✧</span><div className="message-content"><small>KUET assistant</small><p className="chat-answer">{turn.answer}</p>
                  {turn.sources.length > 0 && <div className="source-panel"><div className="source-panel-title"><NavIcon name="official" size={15} /> Sources used</div><ul className="chat-sources">{turn.sources.map((source, sourceIndex) => <li key={sourceIndex}><span>{source.document}</span><small>{source.docType} · {(Number(source.relevance || 0) * 100).toFixed(0)}% match</small></li>)}</ul></div>}
                </div></div>
              </article>
            ))}
            {loading && <div className="thinking-state"><span className="thinking-dots"><i /><i /><i /></span> Searching university knowledge…</div>}
            {loading && <div className="thinking-skeleton" aria-hidden="true"><span className="skeleton" /><span className="skeleton" /><span className="skeleton" /></div>}
          </div>
        )}

        <form onSubmit={handleAsk} className={`assistant-composer${loading ? " is-busy" : ""}`}>
          <textarea value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask about courses, exams, notices, policies, equipment…" rows={2} aria-label="Ask the university assistant" />
          <div className="composer-bottom"><span><span className="composer-sparkle">✧</span> Answers are grounded in retrieved university information.</span><button type="submit" disabled={loading || !question.trim()} aria-busy={loading}>{loading ? "Thinking…" : "Send question"}<b>↗</b></button></div>
        </form>
        {error && <p className="error assistant-error">{error}</p>}
      </section>
      <aside className="assistant-aside">
        <div className="surface-card assistant-info-card"><h3>University context, built in.</h3><p>Your question is matched against university knowledge, then the AI prepares a response with retrieved source details when available.</p>
          <div className="pipeline-step"><span>1</span><div><strong>Understand</strong><small>Your question is interpreted and prepared for retrieval.</small></div></div>
          <div className="pipeline-step"><span>2</span><div><strong>Retrieve</strong><small>Vector similarity and keyword search locate relevant content.</small></div></div>
          <div className="pipeline-step"><span>3</span><div><strong>Respond</strong><small>Gemini generates an answer using retrieved context.</small></div></div>
        </div>
        <div className="assistant-trust-card"><span>✦</span><div><strong>Source-aware answers</strong><p>Look for the source list below an answer to see which university materials were retrieved.</p></div></div>
      </aside>
    </div>
  );
}
