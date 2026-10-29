/**
 * Category-based routing for document verification.
 *
 * A routing rule maps (category, department?, section?) -> reviewer, where
 * a NULL department/section on the rule means "any". For a given document
 * we collect every rule that applies and pick the MOST SPECIFIC one:
 *
 *   category + department + section   (specificity 3)
 *   category + department             (specificity 2)
 *   category + section                (specificity 1)
 *   category only                     (specificity 0)
 *
 * Department outranks section because a section is a subdivision inside a
 * department. A document with no department only matches rules whose
 * department is also NULL — it is never routed to a department-specific
 * reviewer by accident.
 *
 * The uploader is always excluded from candidates (four-eyes rule): if the
 * best rule points at the uploader, routing falls back to the next most
 * specific rule, and to "unrouted" if there is none.
 */

const REVIEWER_ROLES = ["admin", "faculty", "other"];

/**
 * @param {import('pg').Pool|import('pg').PoolClient} db
 * @param {{categoryId:number, department?:string|null, section?:string|null, excludeUserId:number}} q
 * @returns {Promise<{ruleId:number, reviewerId:number, reviewerName:string, skippedSelf:boolean}|null>}
 */
async function findReviewer(db, { categoryId, department, section, excludeUserId }) {
  const result = await db.query(
    `SELECT r.id AS rule_id, r.reviewer_user_id, u.full_name AS reviewer_name,
            ((r.department IS NOT NULL)::int * 2 + (r.section IS NOT NULL)::int) AS specificity,
            (r.reviewer_user_id = $4) AS is_uploader
     FROM document_routing_rules r
     JOIN users u ON u.id = r.reviewer_user_id
     WHERE r.category_id = $1
       AND (r.department IS NULL OR r.department = $2)
       AND (r.section IS NULL OR r.section = $3)
       AND u.is_verified = TRUE
       AND u.role = ANY($5::text[])
     ORDER BY specificity DESC, r.id ASC`,
    [categoryId, department || null, section || null, excludeUserId, REVIEWER_ROLES]
  );

  // Rows are ordered most-specific first. Take the first rule whose reviewer
  // is not the uploader; remember whether we had to step over the uploader's own rule.
  let skippedSelf = false;
  for (const row of result.rows) {
    if (row.is_uploader) {
      skippedSelf = true;
      continue;
    }
    return {
      ruleId: row.rule_id,
      reviewerId: row.reviewer_user_id,
      reviewerName: row.reviewer_name,
      skippedSelf,
    };
  }
  return null;
}

module.exports = { findReviewer, REVIEWER_ROLES };
