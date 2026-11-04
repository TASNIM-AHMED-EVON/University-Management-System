import { useEffect, useState } from "react";
import { api } from "../api/client";

export default function TeacherAttendancePanel() {
  const [offerings, setOfferings] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [section, setSection] = useState("");
  const [roster, setRoster] = useState([]);
  const [statuses, setStatuses] = useState({}); // roll -> 'present'|'absent'|'dropped'
  const [classDate, setClassDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [isExtra, setIsExtra] = useState(false);
  const [submitResult, setSubmitResult] = useState(null);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [rosterLoaded, setRosterLoaded] = useState(false);

  useEffect(() => {
    api.myOfferings().then(setOfferings).catch((err) => setError(err.message));
  }, []);

  const selected = offerings.find((o) => String(o.offering_teacher_id) === String(selectedId));

  async function loadRoster() {
    if (!selectedId) return;
    setError("");
    setSummary(null);
    setSubmitResult(null);
    setRosterLoaded(false);
    try {
      const data = await api.attendanceRoster(selectedId, section || undefined);
      setRoster(data);
      setRosterLoaded(true);
      const initial = {};
      data.forEach((s) => (initial[s.roll] = "present"));
      setStatuses(initial);
    } catch (err) {
      setError(err.message);
    }
  }

  function setStatus(roll, status) {
    setStatuses((s) => ({ ...s, [roll]: status }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitResult(null);
    setLoading(true);
    try {
      const records = roster.map((s) => ({ roll: s.roll, status: statuses[s.roll] || "present" }));
      const data = await api.submitAttendanceClass({
        offeringTeacherId: Number(selectedId),
        classDate,
        isExtra,
        records,
      });
      setSubmitResult(data);
      // refresh offerings list so classes_held count updates
      api.myOfferings().then(setOfferings).catch(() => {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadSummary() {
    if (!selectedId) return;
    setError("");
    try {
      setSummary(await api.attendanceSummary(selectedId));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="panel">
      <h2>Take Attendance</h2>
      <p className="hint">
        Each theory course's two parts (if split between two teachers) are tracked independently —
        you'll only see and mark attendance for your own part.
      </p>

      <label>
        Course offering
        <select value={selectedId} onChange={(e) => { setSelectedId(e.target.value); setRoster([]); setSummary(null); }}>
          <option value="">Select a course offering</option>
          {offerings.map((o) => (
            <option key={o.offering_teacher_id} value={o.offering_teacher_id}>
              {o.course_code} — {o.department} — Session {o.session} — {o.term_code} {o.examination_year} —
              Part {o.teacher_order} — {o.classes_held}/19 classes held
            </option>
          ))}
        </select>
      </label>

      {selected && (
        <>
          <label>
            Section (optional — leave blank if the department has no sections)
            <input value={section} onChange={(e) => setSection(e.target.value)} placeholder="A or B" />
          </label>
          <button onClick={loadRoster}>Load Roster</button>

          {error && <p className="error">{error}</p>}

          {rosterLoaded && roster.length === 0 && (
            <p className="error">
              No active students found for department "{selected.department}", session "{selected.session}",
              term "{selected.term_code}"{section ? `, section "${section}"` : ""}. A student only appears
              here if their account's department, session (admission batch), and CURRENT term all exactly
              match this offering. {section && "Try loading with the Section field left blank first — "}
              If no student shows up even then, check (or correct, via Admin → Edit an Already-Registered
              Student) their session and current term — these were not collected during registration until
              recently, so earlier-registered students may still have them unset.
            </p>
          )}

          {roster.length > 0 && (
            <form onSubmit={handleSubmit} style={{ marginTop: "16px" }}>
              <label>
                Class Date
                <input type="date" value={classDate} onChange={(e) => setClassDate(e.target.value)} required />
              </label>
              <label style={{ flexDirection: "row", alignItems: "center", gap: "8px" }}>
                <input type="checkbox" checked={isExtra} onChange={(e) => setIsExtra(e.target.checked)} />
                Extra class (doesn't count toward the 19-class rule or 60% attendance)
              </label>

              <table>
                <thead>
                  <tr>
                    <th>Roll</th>
                    <th>Name</th>
                    <th>Present</th>
                    <th>Absent</th>
                    <th>Drop Course</th>
                  </tr>
                </thead>
                <tbody>
                  {roster.map((s) => (
                    <tr key={s.roll}>
                      <td>{s.roll}</td>
                      <td>{s.full_name}</td>
                      {["present", "absent", "dropped"].map((opt) => (
                        <td key={opt} style={{ textAlign: "center" }}>
                          <input
                            type="radio"
                            name={`status-${s.roll}`}
                            checked={statuses[s.roll] === opt}
                            onChange={() => setStatus(s.roll, opt)}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>

              <button type="submit" disabled={loading} aria-busy={loading}>
                {loading ? "Saving..." : "Submit Attendance"}
              </button>
            </form>
          )}

          {submitResult && (
            <p className="success">
              Saved. Classes held: {submitResult.classesHeld}/{submitResult.requiredClasses}.
              {submitResult.notifications?.checked &&
                ` Checked attendance bands — ${submitResult.notifications.notifiedCount} student(s) notified.`}
            </p>
          )}

          <div style={{ marginTop: "20px" }}>
            <button onClick={loadSummary}>{summary ? "Refresh Summary" : "View Attendance Summary"}</button>
            {summary && (
              <table style={{ marginTop: "10px" }}>
                <thead>
                  <tr>
                    <th>Roll</th>
                    <th>Name</th>
                    <th>Present</th>
                    <th>%</th>
                    <th>Exam Eligible</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.students.map((s) => (
                    <tr key={s.roll}>
                      <td>{s.roll}</td>
                      <td>{s.fullName}</td>
                      <td>
                        {s.presentCount}/{summary.classesHeld}
                      </td>
                      <td>{s.percentage}%</td>
                      <td>{s.dropped ? "Dropped" : s.eligibleForExam ? "Yes" : "No"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
