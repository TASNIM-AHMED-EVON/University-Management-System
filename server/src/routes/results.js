const express = require("express");
const { parse } = require("csv-parse/sync");
const pool = require("../config/db");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

/**
 * POST /api/results/upload
 * Admin-only. body: { csv: "roll,department,session,course,marks\n..." }
 *
 * For each row, inserts the result AND creates a notification for the
 * one matching student (roll + department). No broadcast — a student
 * is only ever notified about, and can only ever query, their own row.
 */
router.post("/upload", requireAuth, requireRole("admin"), async (req, res) => {
  const { csv } = req.body;
  if (!csv || typeof csv !== "string") {
    return res.status(400).json({ error: "csv text is required" });
  }

  let records;
  try {
    records = parse(csv, { columns: true, skip_empty_lines: true, trim: true });
  } catch (err) {
    return res.status(400).json({ error: `Could not parse CSV: ${err.message}` });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    let inserted = 0;
    let notified = 0;

    for (const row of records) {
      const { roll, department, session, course, marks } = row;
      if (!roll || !department || !course) continue;

      await client.query(
        `INSERT INTO results (roll, department, session, course, marks, published_by)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [roll, department, session || null, course, marks || null, req.user.id]
      );
      inserted += 1;

      // Match to exactly one student account by roll + department.
      const studentResult = await client.query(
        `SELECT id FROM users WHERE role = 'student' AND roll = $1 AND department = $2`,
        [roll, department]
      );

      if (studentResult.rows.length > 0) {
        const studentId = studentResult.rows[0].id;
        await client.query(
          `INSERT INTO notifications (user_id, title, body, kind)
           VALUES ($1, $2, $3, 'result')`,
          [
            studentId,
            `Result published: ${course}`,
            `Your result for ${course} has been published. Check your results page.`,
          ]
        );
        notified += 1;
      }
    }

    await client.query("COMMIT");
    return res.status(201).json({ inserted, notified });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    return res.status(500).json({ error: "Result upload failed" });
  } finally {
    client.release();
  }
});

/**
 * GET /api/results/me
 * Student-only. The query is ALWAYS scoped to the logged-in user's own
 * roll + department, taken from the JWT — never from a request
 * parameter — so a student can never retrieve another student's marks.
 */
router.get("/me", requireAuth, requireRole("student"), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT course, marks, session, published_at
       FROM results
       WHERE roll = $1 AND department = $2
       ORDER BY published_at DESC`,
      [req.user.roll, req.user.department]
    );
    return res.json(result.rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not fetch results" });
  }
});

module.exports = router;
