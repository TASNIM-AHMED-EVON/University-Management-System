const pool = require("../config/db");
const { chunkText } = require("../utils/chunker");
const { embedTexts, toVectorLiteral } = require("./embeddingService");
const { notifyInterestedUsers } = require("./interestMatcher");

const VALID_DOC_TYPES = ["notice", "syllabus", "policy", "exam_question", "publication", "equipment"];

/**
 * Shared ingestion pipeline: chunk -> embed -> store -> notify.
 * Used by the raw-text route, the file-upload route, and — after a reviewer
 * approves a document — the document verification flow, so every path into
 * the knowledge base goes through exactly the same pipeline.
 */
async function ingestDocumentRecord({
  title,
  docType,
  department,
  session,
  yearSemester,
  roleVisibility,
  content,
  uploadedBy,
  departmentOnly = false, // true => only this department's students may see it (verified department notices)
  notifyAudience = true,  // false => caller already notified the audience (the verification flow does it itself)
}) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const docResult = await client.query(
      `INSERT INTO documents
        (title, doc_type, department, session, year_semester, role_visibility, uploaded_by, department_only)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING id`,
      [
        title,
        docType,
        department || null,
        session || null,
        yearSemester || null,
        roleVisibility || "all",
        uploadedBy,
        Boolean(departmentOnly && department),
      ]
    );
    const documentId = docResult.rows[0].id;

    const chunks = chunkText(content);
    const embeddings = await embedTexts(chunks);

    for (let i = 0; i < chunks.length; i++) {
      await client.query(
        `INSERT INTO document_chunks (document_id, chunk_text, embedding)
         VALUES ($1, $2, $3::vector)`,
        [documentId, chunks[i], toVectorLiteral(embeddings[i])]
      );
    }

    await client.query("COMMIT");

    let metadataNotifiedIds = [];
    if (docType === "notice" && notifyAudience) {
      metadataNotifiedIds = await notifyMatchingUsers(documentId, title, department, session, yearSemester);
    }

    let interestNotifiedCount = 0;
    if (["notice", "publication", "equipment"].includes(docType) && chunks.length > 0) {
      const avgEmbedding = averageEmbeddings(embeddings);
      interestNotifiedCount = await notifyInterestedUsers(
        toVectorLiteral(avgEmbedding),
        title,
        `This might interest you, based on what you've searched before: ${title}`,
        documentId,
        metadataNotifiedIds
      );
    }

    return {
      documentId,
      chunkCount: chunks.length,
      metadataNotified: metadataNotifiedIds.length,
      interestNotified: interestNotifiedCount,
    };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Metadata-scoped notification: only students whose department/session/
 * year_semester match the notice get notified. Any field left blank on
 * the notice is treated as "applies to everyone" for that field.
 */
async function notifyMatchingUsers(documentId, title, department, session, yearSemester) {
  const conditions = ["role = 'student'"];
  const params = [];
  let i = 1;

  if (department) {
    conditions.push(`department = $${i++}`);
    params.push(department);
  }
  if (session) {
    conditions.push(`session = $${i++}`);
    params.push(session);
  }
  if (yearSemester) {
    conditions.push(`year_semester = $${i++}`);
    params.push(yearSemester);
  }

  const usersResult = await pool.query(
    `SELECT id FROM users WHERE ${conditions.join(" AND ")}`,
    params
  );

  for (const u of usersResult.rows) {
    await pool.query(
      `INSERT INTO notifications (user_id, title, body, kind, source_document_id)
       VALUES ($1, $2, $3, 'notice', $4)`,
      [u.id, title, `A new notice has been published: ${title}`, documentId]
    );
  }

  return usersResult.rows.map((u) => u.id);
}

/** Simple element-wise mean of a list of embedding vectors. */
function averageEmbeddings(embeddings) {
  const dim = embeddings[0].length;
  const sum = new Array(dim).fill(0);
  for (const emb of embeddings) {
    for (let i = 0; i < dim; i++) sum[i] += emb[i];
  }
  return sum.map((v) => v / embeddings.length);
}

module.exports = { ingestDocumentRecord, notifyMatchingUsers, averageEmbeddings, VALID_DOC_TYPES };
