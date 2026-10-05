import { useState, useEffect } from "react";
import { api } from "../api/client";

export default function AdminPanel() {
  return (
    <div className="panel">
      <h2>Admin</h2>
      <AnalyticsDashboard />
      <hr />
      <PreVerificationForm />
      <hr />
      <DocumentUploadForm />
      <hr />
      <ResultsUploadForm />
      <hr />
      <EquipmentBulkImportForm />
      <hr />
      <EquipmentDemandList />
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
  const [role, setRole] = useState("student");
  const [form, setForm] = useState({ fullName: "", roll: "", hallName: "", mobile: "", position: "", department: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [departmentGroups, setDepartmentGroups] = useState(null);
  const [halls, setHalls] = useState([]);
  const [positions, setPositions] = useState([]);
  const [refError, setRefError] = useState("");

  useEffect(() => {
    Promise.all([api.referenceDepartments(), api.referenceHalls(), api.referencePositions()])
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
      setForm({ fullName: "", roll: "", hallName: "", mobile: "", position: "", department: "" });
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
            <option value="student">Student</option>
            <option value="faculty">Faculty</option>
            <option value="other">Other staff</option>
          </select>
        </label>
        <label>
          Full Name
          <input value={form.fullName} onChange={(e) => update("fullName", e.target.value)} required />
        </label>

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

function DocumentUploadForm() {
  const [mode, setMode] = useState("text"); // "text" | "file"
  const [form, setForm] = useState({ title: "", docType: "notice", department: "", content: "" });
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [departmentGroups, setDepartmentGroups] = useState(null);

  useEffect(() => {
    api.referenceDepartments().then(setDepartmentGroups).catch(() => {});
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

function ResultsUploadForm() {
  const [csv, setCsv] = useState("roll,department,session,course,marks\n");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const data = await api.uploadResults(csv);
      setMessage(`Inserted ${data.inserted} results, notified ${data.notified} students.`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <h3>Upload Result Sheet (CSV)</h3>
      <form onSubmit={handleSubmit}>
        <textarea value={csv} onChange={(e) => setCsv(e.target.value)} rows={6} />
        {error && <p className="error">{error}</p>}
        {message && <p className="success">{message}</p>}
        <button type="submit">Upload</button>
      </form>
    </section>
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
    api.referenceDepartments().then(setDepartmentGroups).catch(() => {});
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
