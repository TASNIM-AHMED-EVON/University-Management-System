const express = require("express");
const pool = require("../config/db");
const { requireAuth, requireRole } = require("../middleware/auth");
const { embedText, toVectorLiteral } = require("../services/embeddingService");
const { recordSearchOutcome, fulfillMatchingDemand } = require("../services/equipmentDemandService");

const router = express.Router();

/** POST /api/equipment — admin only, register a new equipment/lab record. */
router.post("/", requireAuth, requireRole("admin"), async (req, res) => {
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