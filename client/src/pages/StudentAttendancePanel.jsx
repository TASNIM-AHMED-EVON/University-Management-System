import { useEffect, useState } from "react";
import { api } from "../api/client";
import Loader from "./Loader";

export default function StudentAttendancePanel() {
  const [courses, setCourses] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .myAttendance()
      .then((data) => setCourses(data.courses))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader label="Loading your attendance…" lines={3} />;

  return (
    <div className="panel">
      <h2>My Attendance</h2>
      <p className="hint">
        You need at least 60% attendance (extra classes don't count toward this) to be eligible for
        the exam in each course.
      </p>
      {error && <p className="error">{error}</p>}

      {courses.length === 0 ? (
        <p>No attendance recorded yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Course</th>
              <th>Term</th>
              <th>Classes held</th>
              <th>Present</th>
              <th>%</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {courses.map((c, i) => (
              <tr key={i}>
                <td>
                  {c.courseCode}
                  {c.title ? ` — ${c.title}` : ""} (Part {c.teacherPart})
                </td>
                <td>
                  {c.termCode} {c.examinationYear}
                </td>
                <td>
                  {c.classesHeld}/{c.requiredClasses}
                </td>
                <td>{c.presentCount}</td>
                <td className={c.percentage < 60 ? "td-danger" : c.percentage <= 65 ? "td-warning" : undefined}>
                  {c.percentage}%
                </td>
                <td>{c.dropped ? "Dropped" : c.eligibleForExam ? "Eligible" : "Not eligible"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
