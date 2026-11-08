const express = require("express");
const multer = require("multer");
const pool = require("../config/db");
const { requireAuth, requireRole, requireAdminLevel } = require("../middleware/auth");
const { blockedForDepartment } = require("../services/adminScope");
const { embedText, embedTexts, toVectorLiteral } = require("../services/embeddingService");
const { recordSearchOutcome, fulfillMatchingDemand } = require("../services/equipmentDemandService");
const { extractText } = require("../utils/textExtractor");
const { extractEquipmentList } = require("../services/geminiService");
const { prepare, rankSuggestions } = require("../utils/suggest");

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB
});

/** POST /api/equipment — admin only, register a new equipment/lab record. */
router.post("/", requireAuth, requireAdminLevel("main", "department", "administrative"), async (req, res) => {
  const {
    name,
    category,
    labRoom,
    department,
    quantityTotal,
    quantityAvailable,
    borrowProcedure,
    contactPerson,
  } = req.body;

  if (blockedForDepartment(req, res, department || null)) return;
  if (!name || !labRoom) {
    return res.status(400).json({ error: "name and labRoom are required" });
  }

  try {
    const searchableText = [name, category, labRoom, department, borrowProcedure]
      .filter(Boolean)
      .join(" — ");
    const embedding = await embedText(searchableText);
    const vectorLiteral = toVectorLiteral(embedding);

    const result = await pool.query(
      `INSERT INTO equipment
        (name, category, lab_room, department, quantity_total, quantity_available,
         borrow_procedure, contact_person, embedding)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::vector)
       RETURNING id`,
      [
        name,
        category || null,
        labRoom,
        department || null,
        quantityTotal ?? 1,
        quantityAvailable ?? quantityTotal ?? 1,
        borrowProcedure || null,
        contactPerson || null,
        vectorLiteral,
      ]
    );
    const equipmentId = result.rows[0].id;

    // NEW: check whether this newly added item matches anything students
    // were previously searching for but couldn't find, and notify them.
    const fulfillment = await fulfillMatchingDemand(equipmentId, name, labRoom, vectorLiteral);

    suggestionCache.at = 0; // new equipment: refresh suggestions
    return res.status(201).json({
      id: equipmentId,
      matchedDemands: fulfillment.matchedDemands,
      studentsNotified: fulfillment.notifiedCount,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not create equipment record" });
  }
});

/**
 * POST /api/equipment/bulk-upload
 * Admin only. Accepts a PDF/DOCX/TXT file (multipart, field "file") OR a
 * raw "text" form field containing an equipment list — e.g. a scanned
 * inventory sheet with nested sub-items like "Soil/Water/pH Sensor"
 * containing several distinct sensors.
 *
 * Uses Gemini ONCE to parse the messy list into individual structured
 * items (expanding sub-bullets into their own searchable entries), then
 * inserts each as a real row in the `equipment` table — the same table
 * Equipment Finder's search actually queries. (Uploading via "Publish
 * Notice / Upload Document" instead only feeds the RAG chat's knowledge
 * base, not this table — this endpoint is what Equipment Finder needs.)
 *
 * labRoom/department/borrowProcedure/contactPerson are applied to every
 * parsed item, since a single inventory sheet is usually for one lab.
 */
router.post(
  "/bulk-upload",
  requireAuth,
  requireAdminLevel("main", "department", "administrative"),
  upload.single("file"),
  async (req, res) => {
    const { text, labRoom, department, borrowProcedure, contactPerson } = req.body;
    if (blockedForDepartment(req, res, department || null)) return;

    if (!labRoom) {
      return res.status(400).json({ error: "labRoom is required (which lab these items belong to)" });
    }
    if (!req.file && !text) {
      return res.status(400).json({ error: "Provide either a file (field: file) or raw text (field: text)" });
    }

    try {
      const rawText = req.file
        ? await extractText(req.file.buffer, req.file.mimetype, req.file.originalname)
        : text;

      if (!rawText || rawText.trim().length === 0) {
        return res.status(400).json({ error: "No extractable text found" });
      }

      const items = await extractEquipmentList(rawText);
      if (items.length === 0) {
        return res.status(400).json({ error: "Gemini could not identify any equipment items in this text" });
      }

      const searchableTexts = items.map((item) =>
        [item.name, item.category, labRoom, department, borrowProcedure].filter(Boolean).join(" — ")
      );
      const embeddings = await embedTexts(searchableTexts);

      const client = await pool.connect();
      let inserted = 0;
      let totalStudentsNotified = 0;
      try {
        await client.query("BEGIN");

        const insertedIds = [];
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          const vectorLiteral = toVectorLiteral(embeddings[i]);

          const result = await client.query(
            `INSERT INTO equipment
              (name, category, lab_room, department, quantity_total, quantity_available,
               borrow_procedure, contact_person, embedding)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::vector)
             RETURNING id`,
            [
              item.name,
              item.category,
              labRoom,
              department || null,
              item.quantity,
              item.quantity,
              borrowProcedure || null,
              contactPerson || null,
              vectorLiteral,
            ]
          );
          insertedIds.push({ id: result.rows[0].id, name: item.name, vectorLiteral });
          inserted += 1;
        }

        await client.query("COMMIT");

        // Check each newly added item against pending student demand,
        // outside the transaction (this does its own writes/notifications).
        for (const row of insertedIds) {
          const fulfillment = await fulfillMatchingDemand(row.id, row.name, labRoom, row.vectorLiteral);
          totalStudentsNotified += fulfillment.notifiedCount;
        }
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }

      suggestionCache.at = 0; // new equipment: refresh suggestions
      return res.status(201).json({
        parsedItems: items.length,
        inserted,
        studentsNotified: totalStudentsNotified,
        items: items.map((it) => ({ name: it.name, category: it.category, quantity: it.quantity })),
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: err.message || "Bulk equipment import failed" });
    }
  }
);

/**
 * GET /api/equipment/search?q=oscilloscope
 * Semantic search over equipment records — "which lab has X" style queries.
 *
 * NEW: if nothing relevant is found, the search is logged as unmet demand
 * (grouped by meaning, not exact text) and admin is notified. The response
 * now includes `notFound` so the frontend can show the right message.
 */
router.get("/search", requireAuth, async (req, res) => {
  const q = req.query.q;
  if (!q) return res.status(400).json({ error: "q query param is required" });

  try {
    const embedding = await embedText(q);
    const vectorLiteral = toVectorLiteral(embedding);

    const result = await pool.query(
      `SELECT id, name, category, lab_room, department, quantity_available,
              borrow_procedure, contact_person,
              (1 - (embedding <=> $1::vector)) AS relevance
       FROM equipment
       ORDER BY embedding <=> $1::vector
       LIMIT 5`,
      [vectorLiteral]
    );

    const demandOutcome = await recordSearchOutcome(result.rows, q, vectorLiteral, req.user.id);

    return res.json({
      results: result.rows,
      notFound: demandOutcome !== null,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Equipment search failed" });
  }
});

// ---- Search-box suggestions -------------------------------------------
// Equipment names are loaded once and kept in memory for a short time, so
// typing in the search box never waits on the database or the AI service.
const SUGGESTION_CACHE_MS = 20 * 1000;
let suggestionCache = { at: 0, rows: [] };

async function loadSuggestionRows() {
  if (Date.now() - suggestionCache.at < SUGGESTION_CACHE_MS) return suggestionCache.rows;
  const result = await pool.query(
    `SELECT DISTINCT ON (lower(name)) name, category, lab_room
     FROM equipment
     ORDER BY lower(name)`
  );
  suggestionCache = { at: Date.now(), rows: result.rows.map(prepare) };
  return suggestionCache.rows;
}

/** GET /api/equipment/suggest?q=oscil — names that match (or nearly match) what is being typed. */
router.get("/suggest", requireAuth, async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q : "";
  try {
    const rows = await loadSuggestionRows();
    return res.json({ suggestions: rankSuggestions(q, rows, 8) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not load suggestions" });
  }
});

/** POST /api/equipment/:id/borrow-request — student/faculty requests to borrow. */
router.post("/:id/borrow-request", requireAuth, requireRole("student", "faculty"), async (req, res) => {
  try {
    const equipmentCheck = await pool.query(
      "SELECT quantity_available FROM equipment WHERE id = $1",
      [req.params.id]
    );
    if (equipmentCheck.rows.length === 0) {
      return res.status(404).json({ error: "Equipment not found" });
    }
    if (equipmentCheck.rows[0].quantity_available <= 0) {
      return res.status(400).json({ error: "No units currently available to borrow" });
    }

    const result = await pool.query(
      `INSERT INTO equipment_borrow_requests (equipment_id, requested_by)
       VALUES ($1, $2) RETURNING id, status`,
      [req.params.id, req.user.id]
    );
    return res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not submit borrow request" });
  }
});

/** PATCH /api/equipment/borrow-request/:id — admin/lab-in-charge approves/rejects/returns. */
router.patch(
  "/borrow-request/:id",
  requireAuth,
  requireRole("admin", "faculty"),
  async (req, res) => {
    const { status } = req.body; // 'approved' | 'rejected' | 'borrowed' | 'returned'
    if (req.adminScope && Number.isInteger(Number(req.params.id))) {
      try {
        const owner = await pool.query(
          `SELECT e.department FROM equipment_borrow_requests r JOIN equipment e ON e.id = r.equipment_id WHERE r.id = $1`,
          [req.params.id]
        );
        if (owner.rows.length > 0 && blockedForDepartment(req, res, owner.rows[0].department)) return;
      } catch (err) {
        console.error(err);
        return res.status(500).json({ error: "Could not check access to this request" });
      }
    }
    const validStatuses = ["approved", "rejected", "borrowed", "returned"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${validStatuses.join(", ")}` });
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const reqResult = await client.query(
        `UPDATE equipment_borrow_requests
         SET status = $1, decided_at = now(), decided_by = $2
         WHERE id = $3
         RETURNING equipment_id, requested_by`,
        [status, req.user.id, req.params.id]
      );
      if (reqResult.rows.length === 0) {
        await client.query("ROLLBACK");
        return res.status(404).json({ error: "Borrow request not found" });
      }
      const { equipment_id, requested_by } = reqResult.rows[0];

      if (status === "borrowed") {
        await client.query(
          "UPDATE equipment SET quantity_available = quantity_available - 1 WHERE id = $1",
          [equipment_id]
        );
      } else if (status === "returned") {
        await client.query(
          "UPDATE equipment SET quantity_available = quantity_available + 1 WHERE id = $1",
          [equipment_id]
        );
      }

      await client.query(
        `INSERT INTO notifications (user_id, title, body, kind)
         VALUES ($1, $2, $3, 'equipment')`,
        [
          requested_by,
          "Borrow request update",
          `Your equipment borrow request status is now: ${status}`,
        ]
      );

      await client.query("COMMIT");
      return res.json({ message: "Status updated", status });
    } catch (err) {
      await client.query("ROLLBACK");
      console.error(err);
      return res.status(500).json({ error: "Could not update borrow request" });
    } finally {
      client.release();
    }
  }
);

module.exports = router;