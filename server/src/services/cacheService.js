const pool = require("../config/db");

// Very high on purpose — this is for near-duplicate questions, not
// "related" ones. Reranking/retrieval already handles "related";
// caching should only short-circuit genuine repeats/paraphrases.
const CACHE_SIMILARITY_THRESHOLD = 0.92;

// Notices/results can change over time, so a cached answer is only
// reused for a limited window, not indefinitely.
const CACHE_TTL_HOURS = 12;

/**
 * Looks for a cached answer to a near-identical question, scoped to the
 * SAME role and department as the current request — this is a hard
 * requirement, not an optimization: a cached answer built from
 * faculty-only retrieved context must never be served to a student
 * asking a similarly-worded question.
 *
 * @param {string} vectorLiteral pgvector literal of the RAW question's embedding
 * @param {string} role
 * @param {string|null} department
 * @returns {Promise<{answer: string, sources: object[]} | null>}
 */
async function findCachedAnswer(vectorLiteral, role, department) {
  const result = await pool.query(
    `SELECT id, answer, sources, (1 - (question_embedding <=> $1::vector)) AS similarity
     FROM answer_cache
     WHERE role = $2
       AND department IS NOT DISTINCT FROM $3
       AND created_at > now() - interval '${CACHE_TTL_HOURS} hours'
     ORDER BY question_embedding <=> $1::vector
     LIMIT 1`,
    [vectorLiteral, role, department || null]
  );

  if (result.rows.length === 0) return null;
  const row = result.rows[0];
  if (row.similarity < CACHE_SIMILARITY_THRESHOLD) return null;

  // Fire-and-forget usage tracking — doesn't need to block the response.
  pool
    .query(
      `UPDATE answer_cache SET hit_count = hit_count + 1, last_used_at = now() WHERE id = $1`,
      [row.id]
    )
    .catch((err) => console.warn("Failed to update cache hit count:", err.message));

  return { answer: row.answer, sources: row.sources };
}

/**
 * Stores a freshly generated answer in the cache, scoped to the role/
 * department it was generated under.
 */
async function storeCachedAnswer(questionText, vectorLiteral, answer, sources, role, department) {
  try {
    await pool.query(
      `INSERT INTO answer_cache (question_text, question_embedding, answer, sources, role, department)
       VALUES ($1, $2::vector, $3, $4::jsonb, $5, $6)`,
      [questionText, vectorLiteral, answer, JSON.stringify(sources), role, department || null]
    );
  } catch (err) {
    // Caching failures should never break the user-facing response.
    console.warn("Failed to store cached answer:", err.message);
  }
}

module.exports = { findCachedAnswer, storeCachedAnswer };