require("dotenv").config();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-1.5-flash";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

/**
 * Rewrite a possibly vague/conversational query into a clearer standalone
 * question, using recent conversation context if provided.
 */
async function rewriteQuery(rawQuery, recentHistory = []) {
  const historyText = recentHistory
    .map((h) => `${h.role}: ${h.content}`)
    .join("\n");

  const prompt = `You rewrite a user's latest question into a clear, standalone
question suitable for searching a university knowledge base. Use the
conversation history only to resolve pronouns or vague references
("it", "that", "which topics"). Do not answer the question — only
rewrite it. Return ONLY the rewritten question, nothing else.

Conversation history:
${historyText || "(none)"}

Latest question: "${rawQuery}"

Rewritten question:`;

  const text = await callGemini(prompt);
  return text.trim().replace(/^["']|["']$/g, "");
}

/**
 * Generate a grounded answer from retrieved context chunks only.
 * The model is instructed NOT to invent facts and NOT to state sources
 * itself — citation is attached separately from retrieval metadata.
 */
async function generateAnswer(question, contextChunks) {
  const context = contextChunks
    .map((c, i) => `[Chunk ${i + 1}]\n${c.chunk_text}`)
    .join("\n\n");

  const prompt = `You are a university assistant. Answer the question using
ONLY the context below. Combine information across chunks if needed,
in your own words — do not copy sentences verbatim. Do NOT mention
"Chunk 1/2/3" or invent sources; source attribution is handled
separately by the system.

If the context does not contain enough information to answer
confidently, say plainly: "I don't have enough information to answer
that confidently." Do not guess.

Context:
${context || "(no relevant context found)"}

Question: ${question}

Answer:`;

  return callGemini(prompt);
}

/** Low-level call to the Gemini generateContent endpoint. */
async function callGemini(prompt) {
  if (!GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not set in the environment");
  }

  const res = await fetch(GEMINI_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Gemini API error (${res.status}): ${body}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini returned no text content");
  return text;
}

module.exports = { rewriteQuery, generateAnswer, callGemini };
