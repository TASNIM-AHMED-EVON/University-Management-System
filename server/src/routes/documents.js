const express = require("express");
const multer = require("multer");
const pool = require("../config/db");
const { requireAuth, requireRole } = require("../middleware/auth");
const { chunkText } = require("../utils/chunker");
const { extractText } = require("../utils/textExtractor");
const { embedTexts, toVectorLiteral } = require("../services/embeddingService");
const { notifyInterestedUsers } = require("../services/interestMatcher");

const router = express.Router();

// Files are kept in memory only long enough to extract text — never
// written to disk, and discarded once ingestion finishes.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB
});

const VALID_DOC_TYPES = ["notice", "syllabus", "policy", "exam_question", "publication", "equipment"];

/**
 * Shared ingestion pipeline: chunk -> embed -> store -> notify.
 * Used by both the raw-text route and the file-upload route, so a PDF/DOCX
 * notice goes through exactly the same RAG pipeline as a pasted-text one.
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
}) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const docResult = await client.query(
      `INSERT INTO documents
        (title, doc_type, department, session, year_semester, role_visibility, uploaded_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING id`,
      [
        title,
        docType,
        department || null,
        session || null,
        yearSemester || null,
        roleVisibility || "all",
        uploadedBy,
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
    if (docType === "notice") {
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
 * POST /api/documents
 * Admin/faculty only. Raw-text ingestion — paste content directly.
 */
router.post("/", requireAuth, requireRole("admin", "faculty"), async (req, res) => {
  const { title, docType, department, session, yearSemester, roleVisibility, content } = req.body;

  if (!title || !docType || !content) {
    return res.status(400).json({ error: "title, docType, and content are required" });
  }
  if (!VALID_DOC_TYPES.includes(docType)) {
    return res.status(400).json({ error: `docType must be one of: ${VALID_DOC_TYPES.join(", ")}` });
  }

  try {
    const result = await ingestDocumentRecord({
      title,
      docType,
      department,
      session,
      yearSemester,
      roleVisibility,
      content,
      uploadedBy: req.user.id,
    });
    return res.status(201).json(result);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Document ingestion failed" });
  }
});

/**
 * POST /api/documents/upload
 * Admin/faculty only. Accepts a PDF, DOCX, or TXT file (multipart/form-data,
 * field name "file"), extracts its text, then runs it through the exact
 * same chunk/embed/store/notify pipeline as the raw-text route above.
 *
 * Other fields (title, docType, department, session, yearSemester,
 * roleVisibility) are sent as regular form fields alongside the file.
 */
router.post(
  "/upload",
  requireAuth,
  requireRole("admin", "faculty"),
  upload.single("file"),
  async (req, res) => {
    const { title, docType, department, session, yearSemester, roleVisibility } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: "A file is required (field name: file)" });
    }
    if (!title || !docType) {
      return res.status(400).json({ error: "title and docType are required" });
    }
    if (!VALID_DOC_TYPES.includes(docType)) {
      return res.status(400).json({ error: `docType must be one of: ${VALID_DOC_TYPES.join(", ")}` });
    }

    try {
      const content = await extractText(req.file.buffer, req.file.mimetype, req.file.originalname);
      if (!content || content.trim().length === 0) {
        return res.status(400).json({ error: "No extractable text found in the uploaded file" });
      }

      const result = await ingestDocumentRecord({
        title,
        docType,
        department,
        session,
        yearSemester,
        roleVisibility,
        content,
        uploadedBy: req.user.id,
      });
      return res.status(201).json(result);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: err.message || "Document upload failed" });
    }
  }
);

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

/** GET /api/documents — list (admin/faculty only, for management UI). */
router.get("/", requireAuth, requireRole("admin", "faculty"), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, title, doc_type, department, session, year_semester, role_visibility, created_at
       FROM documents ORDER BY created_at DESC LIMIT 200`
    );
    return res.json(result.rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not list documents" });
  }
});

module.exports = router;