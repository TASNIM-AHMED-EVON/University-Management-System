import { Fragment, useState, useEffect } from "react";
import { api, getAdminScope, setAdminScope } from "../api/client";
import DocumentVerificationAdmin from "./DocumentVerificationAdmin";
import AdminAccounts from "./AdminAccounts";

export default function AdminPanel() {
  const [scope, setScope] = useState(null);
  const [error, setError] = useState("");

  // Ask the server what kind of admin this is — it decides which sections appear.
  useEffect(() => {
    api
      .adminScope()
      .then((s) => {
        setAdminScope(s);
        setScope(s);
      })
      .catch((err) => setError(err.message));
  }, []);

  if (error) {
    return (
      <div className="panel">
        <h2>Admin</h2>
        <p className="error">{error}</p>
      </div>
    );
  }
  if (!scope) {
    return (
      <div className="panel">
        <h2>Admin</h2>
        <p className="hint">Loading…</p>
      </div>
    );
  }

  const has = (capability) => scope.capabilities.includes(capability);
  // Same sections, same order as before for the main admin; others see only what they may use.
  const sections = [
    has("analytics") && <AnalyticsDashboard key="analytics" />,
    has("preverify") && <PreVerificationForm key="preverify" />,
    has("students") && <StudentStatusForm key="students" />,
    has("students") && <PromoteStudentsForm key="promote" />,
    has("publish_direct") && <DocumentUploadForm key="direct" />,
    has("verification_submit") && <DocumentVerificationAdmin key="verification" />,
    has("results") && <AcademicResultsManager key="results" />,
    has("equipment_add") && <EquipmentBulkImportForm key="equipment" />,
    has("equipment_demand") && <EquipmentDemandList key="demand" />,
    has("admin_accounts") && <AdminAccounts key="accounts" />,
  ].filter(Boolean);

  return (
    <div className="panel">
      <h2>Admin</h2>
      {scope.level === "department" && (
        <p className="scope-banner">
          You are the <strong>Department admin</strong> of <strong>{scope.department}</strong>. You can manage this
          department only.
        </p>
      )}
      {scope.level === "administrative" && (
        <p className="scope-banner">
          You are an <strong>Administrative admin</strong>: you handle university-level work. Department matters belong
          to each department's own admin.
        </p>
      )}
      {sections.map((section, i) => (
        <Fragment key={section.key}>
          {i > 0 && <hr />}
          {section}
        </Fragment>
      ))}
    </div>
  );
}

function AnalyticsDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function load() {
    setError("");
    setLoading(true);
    try {
      const result = await api.analyticsOverview();
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section>
      <h3>Analytics</h3>
      <button onClick={load} disabled={loading}>
        {loading ? "Loading..." : data === null ? "Load analytics" : "Refresh"}
      </button>
      {error && <p className="error">{error}</p>}

      {data && (
        <>
          <div className="stat-grid">
            <div className="stat-card">
              <span className="stat-value">{data.totalQueries}</span>
              <span className="stat-label">Total queries</span>
            </div>
            <div className="stat-card">
              <span className="stat-value">{data.distinctUsers}</span>
              <span className="stat-label">Distinct users</span>
            </div>
            <div className="stat-card">
              <span className="stat-value">
                {data.unansweredRate !== null ? `${(data.unansweredRate * 100).toFixed(0)}%` : "—"}
              </span>
              <span className="stat-label">Unanswered rate</span>
            </div>
            <div className="stat-card">
              <span className="stat-value">{data.avgTopScore !== null ? data.avgTopScore : "—"}</span>
              <span className="stat-label">Avg. top relevance score</span>
            </div>
            <div className="stat-card">
              <span className="stat-value">
                {data.cacheHitRate !== null ? `${(data.cacheHitRate * 100).toFixed(0)}%` : "—"}
              </span>
              <span className="stat-label">Cache hit rate (Gemini calls saved)</span>
            </div>
          </div>

          <h4>Most asked questions</h4>
          {data.mostAskedQuestions.length === 0 ? (
            <p className="hint">No queries logged yet.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Question</th>
                  <th>Times asked</th>
                  <th>Distinct students</th>
                </tr>
              </thead>
              <tbody>
                {data.mostAskedQuestions.map((q, i) => (
                  <tr key={i}>
                    <td>{q.question}</td>
                    <td>{q.timesAsked}</td>
                    <td>{q.distinctStudents}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h4>Recent unanswered questions</h4>
          {data.recentUnanswered.length === 0 ? (
            <p className="hint">Nothing unanswered recently.</p>
          ) : (
            <ul className="notification-list">
              {data.recentUnanswered.map((q, i) => (
                <li key={i}>
                  <strong>{q.query_text}</strong>
                  <p className="hint">
                    score: {q.top_score !== null ? Number(q.top_score).toFixed(2) : "n/a"} —{" "}
                    {new Date(q.created_at).toLocaleString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

function PreVerificationForm() {
  const scope = getAdminScope();
  const staffOnly = scope?.level === "administrative"; // university-level staff only: no students, no department
  const lockedDepartment = scope?.level === "department" ? scope.department : ""; // department admin: their own department
  const [role, setRole] = useState(staffOnly ? "other" : "student");
  const [form, setForm] = useState({
    fullName: "", roll: "", hallName: "", mobile: "", position: "", department: lockedDepartment, section: "",
    session: "", yearSemester: "1-1",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [departmentGroups, setDepartmentGroups] = useState(null);
  const [halls, setHalls] = useState([]);
  const [positions, setPositions] = useState([]);
  const [refError, setRefError] = useState("");

  useEffect(() => {
    Promise.all([api.adminDepartments(), api.referenceHalls(), api.referencePositions()])
      .then(([deps, hallList, positionList]) => {
        setDepartmentGroups(deps);
        setHalls(hallList);
        setPositions(positionList);
      })
      .catch((err) => setRefError(err.message));
  }, []);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await api.addPreVerification({ ...form, role });
      setMessage("Pre-verification record added.");
      setForm({
        fullName: "", roll: "", hallName: "", mobile: "", position: "", department: lockedDepartment, section: "",
        session: "", yearSemester: "1-1",
      });
    } catch (err) {
      setError(err.message);
    }
  }

  const relevantPositions = positions.filter((p) =>
    role === "faculty" ? true : p.category === "administrative"
  );

  return (
    <section>
      <h3>Add Identity Pre-Verification Record</h3>
      <p className="hint">
        No email is entered here — the person adds their own email when they register. Department,
        hall, and position are dropdowns (not free text) so they always match exactly what's used
        later for result delivery and notification targeting — a typo here would silently break both.
      </p>
      {refError && (
        <p className="error">
          Could not load department/hall/position lists ({refError}). Check that migration
          005_academic_structure.sql has been run.
        </p>
      )}
      <form onSubmit={handleSubmit}>
        <label>
          Role
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            {!staffOnly && <option value="student">Student</option>}
            {!staffOnly && <option value="faculty">Faculty</option>}
            <option value="other">Other staff</option>
          </select>
        </label>
        <label>
          Full Name
          <input value={form.fullName} onChange={(e) => update("fullName", e.target.value)} required />
        </label>

        {!staffOnly && (
        <label>
          Department / Institute
          <select value={form.department} onChange={(e) => update("department", e.target.value)}>
            <option value="">Select department or institute</option>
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
        </label>
        )}

        {role === "student" ? (
          <>
            <label>
              Roll
              <input value={form.roll} onChange={(e) => update("roll", e.target.value)} required />
            </label>
            <label>
              Hall Name
              <select value={form.hallName} onChange={(e) => update("hallName", e.target.value)}>
                <option value="">Select hall</option>
                {halls.map((h) => (
                  <option key={h.id} value={h.name}>
                    {h.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Mobile
              <input value={form.mobile} onChange={(e) => update("mobile", e.target.value)} />
            </label>
            <label>
              Section (leave blank if this department has no sections)
              <select value={form.section} onChange={(e) => update("section", e.target.value)}>
                <option value="">No section</option>
                <option value="A">A</option>
                <option value="B">B</option>
              </select>
            </label>
            <label>
              Session (admission batch year, e.g. 2022)
              <input value={form.session} onChange={(e) => update("session", e.target.value)} required />
            </label>
            <label>
              Current Term
              <select value={form.yearSemester} onChange={(e) => update("yearSemester", e.target.value)}>
                {TERM_CODES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
          </>
        ) : (
          <label>
            Position
            <select value={form.position} onChange={(e) => update("position", e.target.value)} required>
              <option value="">Select position</option>
              {relevantPositions.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        )}

        {error && <p className="error">{error}</p>}
        {message && <p className="success">{message}</p>}
        <button type="submit">Add Record</button>
      </form>
    </section>
  );
}

function StudentStatusForm() {
  const [roll, setRoll] = useState("");
  const [department, setDepartment] = useState("");
  const [student, setStudent] = useState(null); // looked-up current record
  const [section, setSection] = useState("");
  const [status, setStatus] = useState("active");
  const [editSession, setEditSession] = useState("");
  const [editTerm, setEditTerm] = useState("1-1");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [searchResults, setSearchResults] = useState(null); // roll-only fallback search
  const [searchError, setSearchError] = useState("");
  const [fixDepartmentFor, setFixDepartmentFor] = useState(null); // row being corrected
  const [newDepartment, setNewDepartment] = useState("");

  const [departmentGroups, setDepartmentGroups] = useState(null);
  useEffect(() => {
    api.adminDepartments().then(setDepartmentGroups).catch(() => {});
  }, []);
  const allDepartments = departmentGroups
    ? [
        ...departmentGroups.faculties.flatMap((g) => g.departments.map((d) => d.name)),
        ...departmentGroups.institutes.map((inst) => inst.name),
      ]
    : [];

  async function handleLookup(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setStudent(null);
    setLoading(true);
    try {
      const data = await api.lookupStudent(roll, department);
      setStudent(data);
      setSection(data.section || "");
      setStatus(data.student_status);
      setEditSession(data.session || "");
      setEditTerm(data.year_semester || "1-1");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSearchByRollOnly() {
    setSearchError("");
    setSearchResults(null);
    if (!roll) {
      setSearchError("Enter a roll number first");
      return;
    }
    try {
      const data = await api.searchStudentByRoll(roll);
      setSearchResults(data);
    } catch (err) {
      setSearchError(err.message);
    }
  }

  async function handleFixDepartment(row) {
    setSearchError("");
    if (!newDepartment) {
      setSearchError("Select the correct department first");
      return;
    }
    try {
      const data = await api.setStudentDepartment(row.roll, row.department, newDepartment);
      setMessage(`Department corrected to "${data.department}" for ${data.full_name} (${data.roll}).`);
      setSearchResults(null);
      setFixDepartmentFor(null);
      setNewDepartment("");
      setDepartment(data.department);
    } catch (err) {
      setSearchError(err.message);
    }
  }

  async function handleSaveSection() {
    setError("");
    setMessage("");
    try {
      const data = await api.setStudentSection(roll, department, section || null);
      setMessage(`Section updated to "${data.section || "(none)"}" for ${data.full_name} (${data.roll}).`);
      setStudent((s) => ({ ...s, section: data.section }));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSaveAcademicInfo() {
    setError("");
    setMessage("");
    try {
      const data = await api.setStudentAcademicInfo(roll, department, {
        session: editSession || null,
        yearSemester: editTerm || null,
      });
      setMessage(`Session/term updated to "${data.session}" / "${data.year_semester}" for ${data.full_name} (${data.roll}).`);
      setStudent((s) => ({ ...s, session: data.session, year_semester: data.year_semester }));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSaveStatus() {
    setError("");
    setMessage("");
    try {
      const data = await api.setStudentStatus(roll, department, status);
      setMessage(`${data.full_name} (${data.roll}) is now ${data.student_status}.`);
      setStudent((s) => ({ ...s, student_status: data.student_status }));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <h3>Edit an Already-Registered Student</h3>
      <p className="hint">
        For students who registered before a section was assigned (or before this feature existed) —
        look them up by roll + department, then set/correct their section or active/inactive status
        directly. This edits their account, not a pre-verification record.
      </p>
      <form onSubmit={handleLookup}>
        <label>
          Roll
          <input value={roll} onChange={(e) => setRoll(e.target.value)} required />
        </label>
        <label>
          Department
          <select value={department} onChange={(e) => setDepartment(e.target.value)} required>
            <option value="">Select department</option>
            {allDepartments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit" disabled={loading}>
          {loading ? "Looking up..." : "Look Up Student"}
        </button>
      </form>

      <button type="button" className="link-button" style={{ marginTop: "8px" }} onClick={handleSearchByRollOnly}>
        Can't find them? Search by roll only (across all departments)
      </button>
      {searchError && <p className="error">{searchError}</p>}

      {searchResults && searchResults.length === 0 && (
        <p className="hint">No account exists with that roll at all — check the roll number is correct.</p>
      )}

      {searchResults && searchResults.length > 0 && (
        <div style={{ marginTop: "10px" }}>
          <p className="hint">
            Found {searchResults.length} account(s) for this roll. If the department shown doesn't match
            the canonical list (e.g. it's an old free-text value like "Computer Science and Engineering"
            instead of "Department of Computer Science and Engineering"), correct it here:
          </p>
          {searchResults.map((row) => (
            <div key={row.id} style={{ borderBottom: "1px solid #eee", padding: "8px 0" }}>
              <p>
                <strong>{row.full_name}</strong> — stored department: <strong>"{row.department}"</strong> —
                session {row.session} — section {row.section || "(none)"} — status {row.student_status}
              </p>
              {fixDepartmentFor === row.id ? (
                <>
                  <select value={newDepartment} onChange={(e) => setNewDepartment(e.target.value)}>
                    <option value="">Select correct department</option>
                    {allDepartments.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <button type="button" onClick={() => handleFixDepartment(row)}>
                    Save
                  </button>
                  <button type="button" onClick={() => setFixDepartmentFor(null)}>
                    Cancel
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => setFixDepartmentFor(row.id)}>
                  Fix department
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {student && (
        <div style={{ marginTop: "14px" }}>
          <p>
            Found: <strong>{student.full_name}</strong> ({student.roll}) — session:{" "}
            <strong>{student.session || "(none)"}</strong> — term: <strong>{student.year_semester || "(none)"}</strong> —
            section: <strong>{student.section || "(none)"}</strong> — status:{" "}
            <strong>{student.student_status}</strong>
          </p>

          <label>
            Section
            <select value={section} onChange={(e) => setSection(e.target.value)}>
              <option value="">No section</option>
              <option value="A">A</option>
              <option value="B">B</option>
            </select>
          </label>
          <button type="button" onClick={handleSaveSection}>
            Save Section
          </button>

          <label style={{ marginTop: "10px" }}>
            Session (admission batch year)
            <input value={editSession} onChange={(e) => setEditSession(e.target.value)} />
          </label>
          <label>
            Current Term
            <select value={editTerm} onChange={(e) => setEditTerm(e.target.value)}>
              {TERM_CODES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <button type="button" onClick={handleSaveAcademicInfo}>
            Save Session / Term
          </button>

          <label style={{ marginTop: "10px" }}>
            Status
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </label>
          <button type="button" onClick={handleSaveStatus}>
            Save Status
          </button>

          {message && <p className="success">{message}</p>}
        </div>
      )}
    </section>
  );
}

function PromoteStudentsForm() {
  const [department, setDepartment] = useState("");
  const [session, setSession] = useState("");
  const [fromTerm, setFromTerm] = useState("1-1");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [departmentGroups, setDepartmentGroups] = useState(null);
  useEffect(() => {
    api.adminDepartments().then(setDepartmentGroups).catch(() => {});
  }, []);
  const allDepartments = departmentGroups
    ? [
        ...departmentGroups.faculties.flatMap((g) => g.departments.map((d) => d.name)),
        ...departmentGroups.institutes.map((inst) => inst.name),
      ]
    : [];

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);
    try {
      const data = await api.promoteStudents({ department, session, fromTerm });
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section>
      <h3>Promote Students to Next Term</h3>
      <p className="hint">
        Once a batch has finished its exams for a term (e.g. all 1-1 students are done), use this to
        move every active student in that department + session + term to the next term in sequence
        (e.g. 1-1 → 1-2) in one action. A student who needs to repeat a term can be corrected
        individually via "Edit an Already-Registered Student" above.
      </p>
      <form onSubmit={handleSubmit}>
        <label>
          Department
          <select value={department} onChange={(e) => setDepartment(e.target.value)} required>
            <option value="">Select department</option>
            {allDepartments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <label>
          Session (admission batch, e.g. 2022)
          <input value={session} onChange={(e) => setSession(e.target.value)} required />
        </label>
        <label>
          Promote FROM term
          <select value={fromTerm} onChange={(e) => setFromTerm(e.target.value)}>
            {TERM_CODES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        {error && <p className="error">{error}</p>}
        {result && (
          <p className="success">
            Promoted {result.promotedCount} student(s) from {result.fromTerm} to {result.toTerm}.
          </p>
        )}
        <button type="submit" disabled={loading}>
          {loading ? "Promoting..." : "Promote This Batch"}
        </button>
      </form>
    </section>
  );
}

function DocumentUploadForm() {
  const [mode, setMode] = useState("text"); // "text" | "file"
  const [form, setForm] = useState({ title: "", docType: "notice", department: "", content: "" });
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [departmentGroups, setDepartmentGroups] = useState(null);

  useEffect(() => {
    api.adminDepartments().then(setDepartmentGroups).catch(() => {});
  }, []);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      let data;
      if (mode === "file") {
        if (!file) {
          setError("Choose a PDF, DOCX, or TXT file first");
          setLoading(false);
          return;
        }
        data = await api.uploadDocumentFile(file, {
          title: form.title,
          docType: form.docType,
          department: form.department,
        });
      } else {
        data = await api.uploadDocument(form);
      }
      setMessage(
        `Ingested: ${data.chunkCount} chunks, ${data.metadataNotified} notified by dept/session, ${data.interestNotified} notified by interest match.`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section>
      <h3>Publish Notice / Upload Document</h3>
      <p className="hint">
        Publishes immediately, with no review. For documents that must be authenticated by the responsible
        authority first, use Document Verification below.
      </p>
      <div className="mode-toggle">
        <button type="button" className={mode === "text" ? "active" : ""} onClick={() => setMode("text")}>
          Paste text
        </button>
        <button type="button" className={mode === "file" ? "active" : ""} onClick={() => setMode("file")}>
          Upload file (PDF/DOCX/TXT)
        </button>
      </div>
      <form onSubmit={handleSubmit}>
        <label>
          Title
          <input value={form.title} onChange={(e) => update("title", e.target.value)} required />
        </label>
        <label>
          Type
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
          Department (optional — leave blank to notify all departments)
          <select value={form.department} onChange={(e) => update("department", e.target.value)}>
            <option value="">All departments</option>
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
        </label>

        {mode === "text" ? (
          <label>
            Content
            <textarea
              value={form.content}
              onChange={(e) => update("content", e.target.value)}
              rows={6}
              required={mode === "text"}
            />
          </label>
        ) : (
          <label>
            File
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
        )}

        {error && <p className="error">{error}</p>}
        {message && <p className="success">{message}</p>}
        <button type="submit" disabled={loading}>
          {loading ? "Publishing..." : "Publish"}
        </button>
      </form>
    </section>
  );
}

const TERM_CODES = ["1-1", "1-2", "2-1", "2-2", "3-1", "3-2", "4-1", "4-2"];

function AcademicResultsManager() {
  const [departmentGroups, setDepartmentGroups] = useState(null);
  useEffect(() => {
    api.adminDepartments().then(setDepartmentGroups).catch(() => {});
  }, []);

  const allDepartments = departmentGroups
    ? [
        ...departmentGroups.faculties.flatMap((g) => g.departments.map((d) => d.name)),
        ...departmentGroups.institutes.map((inst) => inst.name),
      ]
    : [];

  return (
    <section>
      <h3>Academic Results Management</h3>
      <p className="hint">
        Curriculum courses, per-year course offerings (up to 2 teachers each), and the
        draft → locked → published workflow — matching the official result-sheet process.
      </p>
      <AddCourseForm departments={allDepartments} />
      <CreateOfferingForm departments={allDepartments} />
      <BatchManager departments={allDepartments} />
    </section>
  );
}

function AddCourseForm({ departments }) {
  const [form, setForm] = useState({ courseCode: "", title: "", credit: "", courseType: "theory", department: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await api.createCourse({ ...form, credit: Number(form.credit) });
      setMessage(`Course ${form.courseCode} saved.`);
      setForm({ courseCode: "", title: "", credit: "", courseType: "theory", department: form.department });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div style={{ marginTop: "14px" }}>
      <h4>1. Add Curriculum Course</h4>
      <form onSubmit={handleSubmit}>
        <label>
          Course Code
          <input value={form.courseCode} onChange={(e) => update("courseCode", e.target.value)} placeholder="CSE 3101" required />
        </label>
        <label>
          Title (optional)
          <input value={form.title} onChange={(e) => update("title", e.target.value)} />
        </label>
        <label>
          Credit
          <input type="number" step="0.25" value={form.credit} onChange={(e) => update("credit", e.target.value)} required />
        </label>
        <label>
          Type
          <select value={form.courseType} onChange={(e) => update("courseType", e.target.value)}>
            <option value="theory">Theory</option>
            <option value="sessional">Sessional (Lab)</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label>
          Department
          <select value={form.department} onChange={(e) => update("department", e.target.value)} required>
            <option value="">Select department</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
        {error && <p className="error">{error}</p>}
        {message && <p className="success">{message}</p>}
        <button type="submit">Save Course</button>
      </form>
    </div>
  );
}

function CreateOfferingForm({ departments }) {
  const [form, setForm] = useState({
    courseCode: "",
    department: "",
    session: "",
    termCode: "3-1",
    examinationYear: new Date().getFullYear(),
    teacher1: "",
    teacher2: "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const teacherEmails = [form.teacher1, form.teacher2].filter(Boolean);
      const data = await api.createOffering({
        courseCode: form.courseCode,
        department: form.department,
        session: form.session,
        termCode: form.termCode,
        examinationYear: Number(form.examinationYear),
        teacherEmails,
      });
      setMessage(
        `Offering created for ${form.courseCode} (${form.termCode}, ${form.examinationYear}).` +
          (data.assignedTeachers.length ? ` Teachers: ${data.assignedTeachers.join(", ")}` : "")
      );
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div style={{ marginTop: "20px" }}>
      <h4>2. Create Course Offering (assign teachers for this year)</h4>
      <p className="hint">Up to 2 teachers — enter their registered faculty email. Leave the second blank if only one.</p>
      <form onSubmit={handleSubmit}>
        <label>
          Course Code
          <input value={form.courseCode} onChange={(e) => update("courseCode", e.target.value)} placeholder="CSE 3101" required />
        </label>
        <label>
          Department
          <select value={form.department} onChange={(e) => update("department", e.target.value)} required>
            <option value="">Select department</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <label>
          Session (admission batch, e.g. 2022)
          <input value={form.session} onChange={(e) => update("session", e.target.value)} required />
        </label>
        <label>
          Term
          <select value={form.termCode} onChange={(e) => update("termCode", e.target.value)}>
            {TERM_CODES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label>
          Examination Year
          <input type="number" value={form.examinationYear} onChange={(e) => update("examinationYear", e.target.value)} required />
        </label>
        <label>
          Teacher 1 email
          <input value={form.teacher1} onChange={(e) => update("teacher1", e.target.value)} placeholder="teacher@kuet.ac.bd" />
        </label>
        <label>
          Teacher 2 email (optional)
          <input value={form.teacher2} onChange={(e) => update("teacher2", e.target.value)} />
        </label>
        {error && <p className="error">{error}</p>}
        {message && <p className="success">{message}</p>}
        <button type="submit">Create Offering</button>
      </form>
    </div>
  );
}

function BatchManager({ departments }) {
  const [form, setForm] = useState({
    department: "",
    session: "",
    termCode: "3-1",
    examinationYear: new Date().getFullYear(),
  });
  const [batch, setBatch] = useState(null);
  const [csv, setCsv] = useState("roll,courseCode,grade\n");
  const [uploadResult, setUploadResult] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [batchList, setBatchList] = useState(null);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleOpenBatch(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setUploadResult(null);
    try {
      const data = await api.createBatch({ ...form, examinationYear: Number(form.examinationYear) });
      setBatch(data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleUploadGrades(e) {
    e.preventDefault();
    setError("");
    setUploadResult(null);
    try {
      const data = await api.uploadBatchGrades(batch.id, csv);
      setUploadResult(data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleLock() {
    setError("");
    try {
      const data = await api.lockBatch(batch.id);
      setBatch((b) => ({ ...b, status: data.status }));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handlePublish() {
    setError("");
    try {
      const data = await api.publishBatch(batch.id);
      setMessage(`Published — ${data.notified} student(s) notified.`);
      setBatch((b) => ({ ...b, status: "published" }));
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadBatchList() {
    try {
      setBatchList(await api.listBatches());
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div style={{ marginTop: "20px" }}>
      <h4>3. Result Batch (draft → locked → published)</h4>
      <form onSubmit={handleOpenBatch}>
        <label>
          Department
          <select value={form.department} onChange={(e) => update("department", e.target.value)} required>
            <option value="">Select department</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <label>
          Session
          <input value={form.session} onChange={(e) => update("session", e.target.value)} required />
        </label>
        <label>
          Term
          <select value={form.termCode} onChange={(e) => update("termCode", e.target.value)}>
            {TERM_CODES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label>
          Examination Year
          <input type="number" value={form.examinationYear} onChange={(e) => update("examinationYear", e.target.value)} required />
        </label>
        <button type="submit">Open / Create Batch</button>
      </form>

      {error && <p className="error">{error}</p>}
      {message && <p className="success">{message}</p>}

      {batch && (
        <div style={{ marginTop: "14px" }}>
          <p>
            Batch #{batch.id} — status: <strong>{batch.status}</strong>
          </p>

          {batch.status === "draft" && (
            <form onSubmit={handleUploadGrades}>
              <label>
                Grades CSV (roll, courseCode, grade — course offerings must already exist)
                <textarea value={csv} onChange={(e) => setCsv(e.target.value)} rows={6} />
              </label>
              <button type="submit">Upload Grades</button>
            </form>
          )}

          {uploadResult && (
            <div className="hint">
              <p>Inserted: {uploadResult.inserted}</p>
              {uploadResult.skipped.length > 0 && (
                <ul>
                  {uploadResult.skipped.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {batch.status === "draft" && <button onClick={handleLock}>Lock Batch</button>}
          {batch.status === "locked" && <button onClick={handlePublish}>Publish Batch</button>}
          {batch.status === "published" && <p className="success">Published — students have been notified.</p>}
        </div>
      )}

      <div style={{ marginTop: "16px" }}>
        <button type="button" onClick={loadBatchList}>
          {batchList === null ? "Load all batches" : "Refresh"}
        </button>
        {batchList && batchList.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>Department</th>
                <th>Session</th>
                <th>Term</th>
                <th>Year</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {batchList.map((b) => (
                <tr key={b.id}>
                  <td>{b.department}</td>
                  <td>{b.session}</td>
                  <td>{b.term_code}</td>
                  <td>{b.examination_year}</td>
                  <td>{b.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function EquipmentBulkImportForm() {
  const [mode, setMode] = useState("file"); // "file" | "text"
  const [file, setFile] = useState(null);
  const [text, setText] = useState("");
  const [labRoom, setLabRoom] = useState("");
  const [department, setDepartment] = useState("");
  const [borrowProcedure, setBorrowProcedure] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [departmentGroups, setDepartmentGroups] = useState(null);
  useEffect(() => {
    api.adminDepartments().then(setDepartmentGroups).catch(() => {});
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setResult(null);
    if (!labRoom) {
      setError("Lab room is required");
      return;
    }
    if (mode === "file" && !file) {
      setError("Choose a PDF, DOCX, or TXT file first");
      return;
    }
    if (mode === "text" && !text.trim()) {
      setError("Paste the equipment list text first");
      return;
    }

    setLoading(true);
    try {
      const data = await api.bulkUploadEquipment({
        file: mode === "file" ? file : null,
        text: mode === "text" ? text : null,
        labRoom,
        department,
        borrowProcedure,
        contactPerson,
      });
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section>
      <h3>Bulk Import Equipment List</h3>
      <p className="hint">
        Upload an inventory sheet (PDF/DOCX/TXT) or paste its text. Gemini parses it into
        individual searchable items — including expanding grouped entries like "Soil/Water/pH
        Sensor" into each specific sensor — and adds them to Equipment Finder's search. All items
        in one upload are assumed to belong to the same lab room.
      </p>
      <div className="mode-toggle">
        <button type="button" className={mode === "file" ? "active" : ""} onClick={() => setMode("file")}>
          Upload file
        </button>
        <button type="button" className={mode === "text" ? "active" : ""} onClick={() => setMode("text")}>
          Paste text
        </button>
      </div>
      <form onSubmit={handleSubmit}>
        <label>
          Lab Room (applies to every item in this upload)
          <input value={labRoom} onChange={(e) => setLabRoom(e.target.value)} placeholder="e.g. IoT Lab, Room 304" required />
        </label>
        <label>
          Department (optional)
          <select value={department} onChange={(e) => setDepartment(e.target.value)}>
            <option value="">No specific department</option>
            {departmentGroups?.faculties.map((group) => (
              <optgroup key={group.faculty} label={group.faculty}>
                {group.departments.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label>
          Borrow Procedure (optional, applies to all items)
          <input value={borrowProcedure} onChange={(e) => setBorrowProcedure(e.target.value)} />
        </label>
        <label>
          Contact Person (optional)
          <input value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} />
        </label>

        {mode === "file" ? (
          <label>
            File
            <input type="file" accept=".pdf,.docx,.txt" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </label>
        ) : (
          <label>
            Equipment list text
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} />
          </label>
        )}

        {error && <p className="error">{error}</p>}
        {result && (
          <div className="success">
            <p>
              Parsed {result.parsedItems} items, inserted {result.inserted}.{" "}
              {result.studentsNotified > 0 &&
                `Notified ${result.studentsNotified} student(s) who'd searched for one of these.`}
            </p>
            <ul className="hint">
              {result.items.slice(0, 10).map((it, i) => (
                <li key={i}>
                  {it.name} ({it.category}) — qty {it.quantity}
                </li>
              ))}
              {result.items.length > 10 && <li>...and {result.items.length - 10} more</li>}
            </ul>
          </div>
        )}
        <button type="submit" disabled={loading}>
          {loading ? "Parsing and importing..." : "Import"}
        </button>
      </form>
    </section>
  );
}

function EquipmentDemandList() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    setError("");
    try {
      const data = await api.listEquipmentDemand();
      setItems(data);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <h3>Equipment Demand</h3>
      <p className="hint">
        Things students have searched for that no lab currently has, ranked by how many unique
        students asked. Add the matching equipment above and these students are notified automatically.
      </p>
      <button onClick={load}>{items === null ? "Load demand list" : "Refresh"}</button>
      {error && <p className="error">{error}</p>}
      {items && items.length === 0 && <p className="hint">No unmet demand logged yet.</p>}
      {items && items.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Requested item</th>
              <th>Students</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map((d) => (
              <tr key={d.id}>
                <td>{d.query_text}</td>
                <td>{d.search_count}</td>
                <td>{d.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
