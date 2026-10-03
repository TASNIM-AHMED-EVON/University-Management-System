/**
 * Split text into overlapping chunks, breaking on sentence boundaries
 * where possible so chunks don't cut a sentence in half.
 *
 * @param {string} text
 * @param {number} maxChars target chunk size in characters
 * @param {number} overlapChars overlap between consecutive chunks
 */
function chunkText(text, maxChars = 800, overlapChars = 120) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) return [clean];

  const sentences = clean.match(/[^.!?]+[.!?]+|\S+$/g) || [clean];
  const chunks = [];
  let current = "";

  for (const sentence of sentences) {
    if ((current + sentence).length > maxChars && current.length > 0) {
      chunks.push(current.trim());
      // start next chunk with overlap from the end of the previous one
      const overlap = current.slice(-overlapChars);
      current = overlap + sentence;
    } else {
      current += sentence;
    }
  }
  if (current.trim().length > 0) chunks.push(current.trim());

  return chunks;
}

module.exports = { chunkText };
