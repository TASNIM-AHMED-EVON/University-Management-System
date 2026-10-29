import { useEffect, useState } from "react";
import { api } from "../api/client";
import { StatusBadge, RequestDetail, formatDate } from "./verificationShared";

const TERM_CODES = ["1-1", "1-2", "2-1", "2-2", "3-1", "3-2", "4-1", "4-2"];

/**
 * Admin-side document verification:
 *   1. Submit a document -> it is routed automatically to the responsible reviewer
 *   2. Manage the categories + routing rules that decide who that reviewer is
 *   3. Monitor every request, assign a reviewer when no rule matched
 */
export default function DocumentVerificationAdmin() {
  const [refreshKey, setRefreshKey] = useState(0);
  const bump = () => setRefreshKey((k) => k + 1);

  const [categories, setCategories] = useState([]);
  const [departmentGroups, setDepartmentGroups] = useState(null);

  function loadCategories() {
    api.verificationCategories().then(setCategories).catch(() => {});
  }

  useEffect(() => {
    loadCategories();
    api.referenceDepartments().then(setDepartmentGroups).catch(() => {});
  }, []);

  return (
    <section>
      <h3>Document Verification</h3>
      <p className="hint">
        Documents must be reviewed and authenticated by the responsible authority before they are official. Submit a
        document below: the system routes it by category, department and section to the right reviewer, who approves or
        rejects it. Only approved documents become official and enter the knowledge base.
      </p>

      <SubmitDocumentForm categories={categories} departmentGroups={departmentGroups} onSubmitted={bump} />
      <RequestMonitor refreshKey={refreshKey} />
      <RoutingManager
        categories={categories}
        departmentGroups={departmentGroups}
        onCategoriesChanged={loadCategories}
        onRulesChanged={bump}
      />
    </section>
  );
}

function DepartmentSelect({ value, onChange, departmentGroups, anyLabel }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{anyLabel}</option>
      {departmentGroups?.faculties.map((group) => (
        <optgroup key={group.faculty} label={group.faculty}>
          {group.departments.map((d) => (
            <option key={d.id} value={d.name}>
              {d.name}
            </option>
          ))}
        </optgroup>
      ))}
      {departmentGroups?.institutes.length > 0 && (
        <optgroup label="Institutes">
          {departmentGroups.institutes.map((inst) => (
            <option key={inst.id} value={inst.name}>
              {inst.name}
            </option>
          ))}
        </optgroup>
      )}
    </select>
  );
}

/* ------------------------------------------------------------------ */

function SubmitDocumentForm({ categories, departmentGroups, onSubmitted }) {
  const [form, setForm] = useState({
    title: "",
    docType: "notice",
    categoryId: "",
    department: "",
    section: "",
    session: "",
    yearSemester: "",
    roleVisibility: "all",
    addToKnowledgeBase: true,
  });
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");
  const [messageIsWarning, setMessageIsWarning] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    if (!file) {
      setError("Choose a file first (PDF, DOCX, TXT, PNG or JPG)");
      return;
    }
    setLoading(true);
    try {
      const result = await api.submitForVerification(file, { ...form, addToKnowledgeBase: String(form.addToKnowledgeBase) });
      if (result.assignedReviewer) {
        setMessageIsWarning(false);
        setMessage(`Submitted and routed to ${result.assignedReviewer.name}. They've been notified.`);
      } else {
        setMessageIsWarning(true);
        setMessage(
          "Submitted, but no routing rule matches this category / department / section. Add a rule below, or open the document in the list and assign a reviewer."
        );
      }
      setForm((f) => ({ ...f, title: "" }));
      setFile(null);
      e.target.reset();
      onSubmitted();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="subsection">
      <h4>Submit a document for verification</h4>
      <form onSubmit={handleSubmit}>
        <label>
          Title
          <input value={form.title} onChange={(e) => update("title", e.target.value)} maxLength={200} required />
        </label>
        <label>
          File (PDF, DOCX, TXT, PNG, JPG — max 15 MB)
          <input type="file" accept=".pdf,.docx,.txt,.png,.jpg,.jpeg" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        </label>
        <label>
          Category (decides who reviews it)
          <select value={form.categoryId} onChange={(e) => update("categoryId", e.target.value)} required>
            <option value="">Choose a category…</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Department
          <DepartmentSelect
            value={form.department}
            onChange={(v) => update("department", v)}
            departmentGroups={departmentGroups}
            anyLabel="Not department-specific"
          />
        </label>
        <label>
          Section
          <select value={form.section} onChange={(e) => update("section", e.target.value)}>
            <option value="">All / no section</option>
            <option value="A">Section A</option>
            <option value="B">Section B</option>
          </select>
        </label>
        <label>
          Document type
          <select value={form.docType} onChange={(e) => update("docType", e.target.value)}>
            <option value="notice">Notice</option>
            <option value="syllabus">Syllabus</option>
            <option value="policy">Policy</option>
            <option value="exam_question">Exam Question</option>
            <option value="publication">Publication</option>
            <option value="equipment">Equipment</option>
          </select>
        </label>
        <label>
          Who may see it once approved
          <select value={form.roleVisibility} onChange={(e) => update("roleVisibility", e.target.value)}>
            <option value="all">Everyone</option>
            <option value="student">Students only</option>
            <option value="faculty">Faculty only</option>
            <option value="admin">Administrators only</option>
          </select>
        </label>
        <label>
          Target session (optional, e.g. 2022)
          <input value={form.session} onChange={(e) => update("session", e.target.value)} />
        </label>
        <label>
          Target term (optional)
          <select value={form.yearSemester} onChange={(e) => update("yearSemester", e.target.value)}>
            <option value="">All terms</option>
            {TERM_CODES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={form.addToKnowledgeBase}
            onChange={(e) => update("addToKnowledgeBase", e.target.checked)}
          />
          Add to the assistant's knowledge base (and notify targeted students) once approved
        </label>

        {error && <p className="error">{error}</p>}
        {message && <p className={messageIsWarning ? "hint warning" : "success"}>{message}</p>}
        <button type="submit" disabled={loading}>
          {loading ? "Submitting…" : "Submit for verification"}
        </button>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ */

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "unrouted", label: "Needs a reviewer" },
  { value: "pending_review", label: "Pending review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

function RequestMonitor({ refreshKey }) {
  const [status, setStatus] = useState("");
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState(null);

  function load() {
    api
      .verificationRequests(status)
      .then((data) => {
        setRows(data);
        setError("");
      })
      .catch((err) => setError(err.message));
  }

  useEffect(load, [status, refreshKey]);

  return (
    <div className="subsection">
      <h4>All verification requests</h4>
      <div className="mode-toggle">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            className={status === f.value ? "active" : ""}
            onClick={() => setStatus(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>
      {error && <p className="error">{error}</p>}
      {rows.length === 0 ? (
        <p className="hint">No requests{status ? " with this status" : ""} yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Document</th>
              <th>Scope</th>
              <th>Status</th>
              <th>Reviewer</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <FragmentRow key={r.id} row={r} open={openId === r.id} onToggle={() => setOpenId(openId === r.id ? null : r.id)} onChanged={load} />
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function FragmentRow({ row, open, onToggle, onChanged }) {
  return (
    <>
      <tr>
        <td>
          <strong>{row.title}</strong>
          <div className="hint">
            {formatDate(row.created_at)} · by {row.uploader_name}
          </div>
        </td>
        <td>
          {row.category_name}
          <div className="hint">
            {row.department || "Any department"}
            {row.section ? ` · Sec ${row.section}` : ""}
          </div>
        </td>
        <td>
          <StatusBadge status={row.status} />
        </td>
        <td>{row.reviewer_name || "—"}</td>
        <td>
          <button type="button" className="secondary" onClick={onToggle}>
            {open ? "Close" : "Open"}
          </button>
        </td>
      </tr>
      {open && (
        <tr>
          <td colSpan={5} className="detail-cell">
            <RequestDetail id={row.id} onChanged={onChanged} />
          </td>
        </tr>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */

function RoutingManager({ categories, departmentGroups, onCategoriesChanged, onRulesChanged }) {
  const [rules, setRules] = useState([]);
  const [reviewers, setReviewers] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [newCategory, setNewCategory] = useState("");
  const [ruleForm, setRuleForm] = useState({ categoryId: "", department: "", section: "", reviewerUserId: "" });

  function loadRules() {
    api.verificationRules().then(setRules).catch((err) => setError(err.message));
  }

  useEffect(() => {
    loadRules();
    api.verificationReviewers().then(setReviewers).catch(() => {});
  }, []);

  async function addCategory(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await api.addVerificationCategory({ name: newCategory });
      setNewCategory("");
      onCategoriesChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  async function removeCategory(c) {
    if (!window.confirm(`Delete the category "${c.name}"?`)) return;
    setError("");
    setMessage("");
    try {
      await api.deleteVerificationCategory(c.id);
      onCategoriesChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  async function addRule(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const result = await api.addVerificationRule({
        ...ruleForm,
        categoryId: Number(ruleForm.categoryId),
        reviewerUserId: Number(ruleForm.reviewerUserId),
      });
      setMessage(
        result.routedWaitingDocuments > 0
          ? `Rule added. ${result.routedWaitingDocuments} waiting document(s) were routed automatically.`
          : "Rule added."
      );
      setRuleForm((f) => ({ ...f, department: "", section: "" }));
      loadRules();
      onRulesChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  async function removeRule(id) {
    if (!window.confirm("Delete this routing rule? Documents already routed keep their reviewer.")) return;
    setError("");
    setMessage("");
    try {
      await api.deleteVerificationRule(id);
      loadRules();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="subsection">
      <h4>Routing rules</h4>
      <p className="hint">
        A rule says "documents in this category (for this department / section) go to this reviewer". Leave department
        or section blank for "any". When several rules fit, the most specific wins: category + department + section,
        then category + department, then category + section, then category alone. Nobody ever reviews their own upload.
      </p>
      {error && <p className="error">{error}</p>}
      {message && <p className="success">{message}</p>}

      {rules.length === 0 ? (
        <p className="hint">No rules yet — documents will wait for a reviewer to be assigned by hand.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Category</th>
              <th>Department</th>
              <th>Section</th>
              <th>Reviewer</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rules.map((r) => (
              <tr key={r.id}>
                <td>{r.category_name}</td>
                <td>{r.department || <span className="hint">any</span>}</td>
                <td>{r.section || <span className="hint">any</span>}</td>
                <td>
                  {r.reviewer_name}
                  {r.reviewer_position && <div className="hint">{r.reviewer_position}</div>}
                </td>
                <td>
                  <button type="button" className="secondary" onClick={() => removeRule(r.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h5>Add a routing rule</h5>
      <form onSubmit={addRule}>
        <label>
          Category
          <select value={ruleForm.categoryId} onChange={(e) => setRuleForm({ ...ruleForm, categoryId: e.target.value })} required>
            <option value="">Choose…</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Department
          <DepartmentSelect
            value={ruleForm.department}
            onChange={(v) => setRuleForm({ ...ruleForm, department: v })}
            departmentGroups={departmentGroups}
            anyLabel="Any department"
          />
        </label>
        <label>
          Section
          <select value={ruleForm.section} onChange={(e) => setRuleForm({ ...ruleForm, section: e.target.value })}>
            <option value="">Any section</option>
            <option value="A">Section A</option>
            <option value="B">Section B</option>
          </select>
        </label>
        <label>
          Reviewer
          <select
            value={ruleForm.reviewerUserId}
            onChange={(e) => setRuleForm({ ...ruleForm, reviewerUserId: e.target.value })}
            required
          >
            <option value="">Choose…</option>
            {reviewers.map((r) => (
              <option key={r.id} value={r.id}>
                {r.full_name}
                {r.position ? ` — ${r.position}` : ` (${r.role})`}
              </option>
            ))}
          </select>
        </label>
        <button type="submit">Add rule</button>
      </form>

      <h5>Categories</h5>
      <ul className="chip-list">
        {categories.map((c) => (
          <li key={c.id} title={c.description || ""}>
            {c.name}
            <button type="button" className="chip-x" aria-label={`Delete ${c.name}`} onClick={() => removeCategory(c)}>
              ×
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={addCategory} className="inline-form">
        <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="New category name" maxLength={100} />
        <button type="submit" disabled={!newCategory.trim()}>
          Add category
        </button>
      </form>
    </div>
  );
}
