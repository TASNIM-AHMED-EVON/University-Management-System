const express = require("express");
const pool = require("../config/db");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

/**
 * POST /api/admin/pre-verifications
 * Admin-only. Seeds an identity record BEFORE the person registers.
 * Deliberately accepts NO email field — email is only ever attached
 * by the person themselves at registration time.
 *
 * Student body:  { role: 'student', fullName, roll, hallName, mobile, department, session, yearSemester }
 * Faculty body:  { role: 'faculty'|'other', fullName, position, department }
 */
router.post("/pre-verifications", requireAuth, requireRole("admin"), async (req, res) => {
  const { role, fullName, roll, hallName, mobile, position, department, session, yearSemester, section } =
    req.body;

  if (!role || !fullName) {
    return res.status(400).json({ error: "role and fullName are required" });
  }
  if (!["student", "faculty", "other"].includes(role)) {
    return res.status(400).json({ error: "role must be one of: student, faculty, other" });
  }
  if (role === "student" && !roll) {
    return res.status(400).json({ error: "roll is required for student pre-verification records" });
  }
  if (role !== "student" && !position) {
    return res
      .status(400)
      .json({ error: "position is required for faculty/other pre-verification records" });
  }

  try {
    const result = await pool.query(
      `INSERT INTO pre_verifications
        (role, full_name, roll, hall_name, mobile, position, department, session, year_semester, section)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING id, role, full_name, roll, position, used, created_at`,
      [
        role,
        fullName,
        roll || null,
        hallName || null,
        mobile || null,
        position || null,
        department || null,
        session || null,
        yearSemester || null,
        section || null,
      ]
    );
    return res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not create pre-verification record" });
  }
});

/** GET /api/admin/pre-verifications — list, with used/unused status. */
router.get("/pre-verifications", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, role, full_name, roll, position, department, used, created_at
       FROM pre_verifications ORDER BY created_at DESC LIMIT 200`
    );
    return res.json(result.rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not list pre-verification records" });
  }
});

/** POST /api/admin/pre-verifications/bulk — CSV-style bulk insert for a whole batch (e.g. a full class list). */
router.post("/pre-verifications/bulk", requireAuth, requireRole("admin"), async (req, res) => {
  const { records } = req.body; // array of the same shape as the single-insert body
  if (!Array.isArray(records) || records.length === 0) {
    return res.status(400).json({ error: "records must be a non-empty array" });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    let inserted = 0;
    for (const r of records) {
      if (!r.role || !r.fullName) continue;
      await client.query(
        `INSERT INTO pre_verifications
          (role, full_name, roll, hall_name, mobile, position, department, session, year_semester, section)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          r.role,
          r.fullName,
          r.roll || null,
          r.hallName || null,
          r.mobile || null,
          r.position || null,
          r.department || null,
          r.session || null,
          r.yearSemester || null,
          r.section || null,
        ]
      );
      inserted += 1;
    }
    await client.query("COMMIT");
    return res.status(201).json({ inserted });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    return res.status(500).json({ error: "Bulk insert failed" });
  } finally {
    client.release();
  }
});

/**
 * GET /api/admin/equipment-demand
 * NEW. Lists equipment students have searched for but weren't found,
 * ranked by how many unique students asked — this is the "count how many
 * students actually search for that thing" view.
 */
router.get("/equipment-demand", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, query_text, search_count, status, created_at, fulfilled_at
       FROM equipment_demand
       ORDER BY status ASC, search_count DESC, created_at DESC
       LIMIT 100`
    );
    return res.json(result.rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not list equipment demand" });
  }
});

/**
 * PATCH /api/admin/students/:roll/status
 * Admin-only. Marks a student active/inactive (e.g. they left KUET for
 * another university). Inactive students are excluded from every future
 * attendance roster, but their historical records are kept untouched.
 * body: { department, status: 'active' | 'inactive' }
 */
router.patch("/students/:roll/status", requireAuth, requireRole("admin"), async (req, res) => {
  const { department, status } = req.body;
  if (!department || !["active", "inactive"].includes(status)) {
    return res.status(400).json({ error: "department and status ('active' or 'inactive') are required" });
  }

  try {
    const result = await pool.query(
      `UPDATE users SET student_status = $1
       WHERE role = 'student' AND roll = $2 AND department = $3
       RETURNING id, full_name, roll, student_status`,
      [status, req.params.roll, department]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "No student found with that roll in that department" });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not update student status" });
  }
});

/**
 * GET /api/admin/students/:roll?department=X
 * Admin-only. Looks up an already-registered student's current record —
 * used so admin can see their current section/status before editing it.
 */
router.get("/students/:roll", requireAuth, requireRole("admin"), async (req, res) => {
  const { department } = req.query;
  if (!department) return res.status(400).json({ error: "department query param is required" });

  try {
    const result = await pool.query(
      `SELECT id, full_name, roll, department, session, year_semester, section, student_status, is_verified
       FROM users WHERE role = 'student' AND roll = $1 AND department = $2`,
      [req.params.roll, department]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "No student found with that roll in that department" });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not look up student" });
  }
});

/**
 * GET /api/admin/students-search?roll=X
 * Admin-only. Finds a student by roll WITHOUT requiring an exact
 * department match — for students whose stored department is an old
 * free-text value that no longer matches the canonical dropdown list
 * (e.g. registered before departments.sql existed). Returns every
 * matching row so admin can see exactly what's stored and correct it.
 */
router.get("/students-search", requireAuth, requireRole("admin"), async (req, res) => {
  const { roll } = req.query;
  if (!roll) return res.status(400).json({ error: "roll query param is required" });

  try {
    const result = await pool.query(
      `SELECT id, full_name, roll, department, session, year_semester, section, student_status, is_verified
       FROM users WHERE role = 'student' AND roll = $1`,
      [roll]
    );
    return res.json(result.rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not search for student" });
  }
});

/**
 * PATCH /api/admin/students/:roll/department
 * Admin-only. Corrects a student's stored department string — e.g. an
 * old free-text value entered before the canonical department list
 * existed. Scoped by the CURRENT stored value (not the new one), since
 * that's the only reliable way to identify the exact row when the
 * canonical dropdown can't find it.
 * body: { currentDepartment, newDepartment }
 */
router.patch("/students/:roll/department", requireAuth, requireRole("admin"), async (req, res) => {
  const { currentDepartment, newDepartment } = req.body;
  if (!currentDepartment || !newDepartment) {
    return res.status(400).json({ error: "currentDepartment and newDepartment are required" });
  }

  try {
    const result = await pool.query(
      `UPDATE users SET department = $1
       WHERE role = 'student' AND roll = $2 AND department = $3
       RETURNING id, full_name, roll, department`,
      [newDepartment, req.params.roll, currentDepartment]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "No student found with that roll and current department value" });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not update student department" });
  }
});

/**
 * PATCH /api/admin/students/:roll/section
 * Admin-only. Sets/corrects an ALREADY-REGISTERED student's section
 * directly — needed because section is normally only copied in once,
 * at registration time, from the admin's pre-verification record.
 * Students who registered before a section was set (or before this
 * field existed) would otherwise be stuck with section = NULL forever.
 * body: { department, section: 'A' | 'B' | null }
 */
router.patch("/students/:roll/section", requireAuth, requireRole("admin"), async (req, res) => {
  const { department, section } = req.body;
  if (!department) return res.status(400).json({ error: "department is required" });

  try {
    const result = await pool.query(
      `UPDATE users SET section = $1
       WHERE role = 'student' AND roll = $2 AND department = $3
       RETURNING id, full_name, roll, section`,
      [section || null, req.params.roll, department]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "No student found with that roll in that department" });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not update student section" });
  }
});

/**
 * PATCH /api/admin/students/:roll/academic-info
 * Admin-only. Sets/corrects an already-registered student's session
 * (admission batch) and/or current term — the same gap that caused
 * session and year_semester to be NULL for every student until now
 * (the pre-verification form never collected them). Scoped by the
 * student's CURRENT department, since that's reliably unique per roll.
 * body: { department, session?, yearSemester? }
 */
router.patch("/students/:roll/academic-info", requireAuth, requireRole("admin"), async (req, res) => {
  const { department, session, yearSemester } = req.body;
  if (!department) return res.status(400).json({ error: "department is required to identify the student" });
  if (session === undefined && yearSemester === undefined) {
    return res.status(400).json({ error: "Provide session and/or yearSemester to update" });
  }

  const sets = [];
  const params = [];
  let i = 1;
  if (session !== undefined) {
    sets.push(`session = $${i++}`);
    params.push(session || null);
  }
  if (yearSemester !== undefined) {
    sets.push(`year_semester = $${i++}`);
    params.push(yearSemester || null);
  }
  params.push(req.params.roll, department);

  try {
    const result = await pool.query(
      `UPDATE users SET ${sets.join(", ")}
       WHERE role = 'student' AND roll = $${i++} AND department = $${i}
       RETURNING id, full_name, roll, session, year_semester`,
      params
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "No student found with that roll in that department" });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not update student academic info" });
  }
});

/**
 * POST /api/admin/promote-students
 * Admin-only. Bulk-promotes every active student in a department +
 * session (admission batch) + current term to the NEXT term in
 * sequence (e.g. 1-1 -> 1-2), once admin decides that cohort has
 * finished its exams for the current term. Blocks with a clear error
 * if fromTerm is already the final term (4-2) — there is no "next".
 * body: { department, session, fromTerm }
 */
router.post("/promote-students", requireAuth, requireRole("admin"), async (req, res) => {
  const { department, session, fromTerm } = req.body;
  if (!department || !session || !fromTerm) {
    return res.status(400).json({ error: "department, session, and fromTerm are required" });
  }

  try {
    const currentTermResult = await pool.query(`SELECT order_index FROM terms WHERE code = $1`, [fromTerm]);
    if (currentTermResult.rows.length === 0) {
      return res.status(400).json({ error: `Unknown term code "${fromTerm}"` });
    }
    const currentOrder = currentTermResult.rows[0].order_index;

    const nextTermResult = await pool.query(`SELECT code FROM terms WHERE order_index = $1`, [currentOrder + 1]);
    if (nextTermResult.rows.length === 0) {
      return res.status(400).json({
        error: `"${fromTerm}" is the final term — there is no next term to promote to. Update these students' status manually if they've graduated.`,
      });
    }
    const nextTerm = nextTermResult.rows[0].code;

    const result = await pool.query(
      `UPDATE users SET year_semester = $1
       WHERE role = 'student' AND department = $2 AND session = $3 AND year_semester = $4
         AND student_status = 'active'
       RETURNING roll, full_name`,
      [nextTerm, department, session, fromTerm]
    );

    return res.json({ promotedCount: result.rows.length, fromTerm, toTerm: nextTerm, students: result.rows });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not promote students" });
  }
});

module.exports = router;