require("dotenv").config();

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-1.5-flash";

// Supports one or more keys. Prefer GEMINI_API_KEYS="key1,key2" for a
// primary + fallback setup; GEMINI_API_KEY alone still works for a
// single key. Free-tier quotas apply per Google Cloud project, so a
// fallback key from a SEPARATE project gives real extra headroom, not
// just a second copy of the same limit.
const API_KEYS = (process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || "")
  .split(",")
  .map((k) => k.trim())
  .filter(Boolean);

function buildUrl(apiKey) {
  return `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;
}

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

/**
 * Low-level call to the Gemini generateContent endpoint, with automatic
 * fallback across API_KEYS on quota/availability errors (HTTP 429 or
 * 503). Other errors (e.g. 400 bad request) fail immediately, since
 * retrying with a different key wouldn't help.
 */
async function callGemini(prompt) {
  if (API_KEYS.length === 0) {
    throw new Error(
      "No Gemini API key configured (set GEMINI_API_KEY or GEMINI_API_KEYS in .env)"
    );
  }

  let lastErr;

  for (let i = 0; i < API_KEYS.length; i++) {
    const isLastKey = i === API_KEYS.length - 1;

    try {
      const res = await fetch(buildUrl(API_KEYS[i]), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
        }),
      });

      if (!res.ok) {
        const body = await res.text().catch(() => "");
        const retryable = res.status === 429 || res.status === 503;
        lastErr = new Error(`Gemini API error (${res.status}): ${body}`);

        if (retryable && !isLastKey) {
          console.warn(
            `Gemini key #${i + 1} failed (${res.status}), trying fallback key #${i + 2}...`
          );
          continue;
        }
        throw lastErr;
      }

      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error("Gemini returned no text content");
      return text;
    } catch (err) {
      lastErr = err;
      if (!isLastKey) {
        console.warn(`Gemini key #${i + 1} failed (${err.message}), trying next key...`);
        continue;
      }
      throw lastErr;
    }
  }

  throw lastErr;
}

/**
 * One-shot structured extraction: turns a messy equipment list (PDF/DOCX
 * text, often with nested sub-items like "Soil/Water/pH Sensor" containing
 * several distinct sensor types) into individual, searchable equipment
 * records. Sub-bulleted items are expanded into separate entries, since
 * that's how a student would actually search ("pH sensor", not "Soil/
 * Water/pH Sensor Set").
 *
 * @param {string} rawText extracted document text
 * @returns {Promise<{name: string, category: string, quantity: number}[]>}
 */
async function extractEquipmentList(rawText) {
  const prompt = `You extract a structured list of lab equipment items from
messy source text (often a scanned/typed inventory sheet with nested
sub-items, inconsistent formatting, and quantities in parentheses).

Rules:
- If a line has sub-bullets (e.g. a heading like "Soil / Water / pH Sensor"
  containing several distinct sub-items such as "Liquid Level Sensor
  (10 Nos)", "pH Sensor Analog Meter Kit (5 Nos)"), output EACH sub-item
  as its own separate entry, using the sub-item's own name and quantity.
  Use the heading as the "category" for each of its sub-items.
- If a line has no sub-bullets (e.g. "Resistor, Nos, 1200"), output it as
  one entry. Use a reasonable general category (e.g. "Electronic
  Component", "Networking", "Computing").
- Parse the quantity as a plain integer. If a quantity is illegible/not
  given, use 1.
- Keep each "name" short and specific — this is what a student will
  search for (e.g. "pH Sensor Analog Meter Kit", not the whole heading).
- Skip section headers, page numbers, and notes that aren't actual items.

Return ONLY a JSON array, nothing else — no markdown fences, no
explanation. Each element: {"name": string, "category": string, "quantity": number}

Source text:
${rawText}

JSON array:`;

  const text = await callGemini(prompt);

  // Strip markdown code fences if the model added them despite instructions.
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "");

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    throw new Error(`Could not parse equipment list from Gemini response: ${err.message}`);
  }

  if (!Array.isArray(parsed)) {
    throw new Error("Expected a JSON array of equipment items");
  }

  return parsed
    .filter((item) => item && typeof item.name === "string" && item.name.trim())
    .map((item) => ({
      name: item.name.trim(),
      category: typeof item.category === "string" ? item.category.trim() : "General",
      quantity: Number.isFinite(Number(item.quantity)) ? Math.max(1, Math.round(Number(item.quantity))) : 1,
    }));
}

module.exports = { rewriteQuery, generateAnswer, callGemini, extractEquipmentList };