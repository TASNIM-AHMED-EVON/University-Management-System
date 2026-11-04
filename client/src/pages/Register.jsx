import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";

export default function Register() {
  const [role, setRole] = useState("student");
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    roll: "",
    hallName: "",
    mobile: "",
    position: "",
    department: "",
  });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const [departmentGroups, setDepartmentGroups] = useState(null); // { faculties: [...], institutes: [...] }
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
    setLoading(true);
    try {
      const payload = { ...form, role };
      const data = await api.register(payload);
      setMessage(data.message);
      navigate("/verify", { state: { email: form.email } });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const relevantPositions = positions.filter((p) =>
    role === "faculty" ? true : p.category === "administrative"
  );

  return (
    <div className="auth-page">
      <h1>Register</h1>
      <p className="hint">
        Your identity must already exist in the university's records (added by admin)
        before you can register. Only a KUET academic email is accepted.
      </p>
      {refError && (
        <p className="error">
          Could not load department/hall/position lists ({refError}). You can still register,
          but ask admin to confirm the exact spelling they used for your record.
        </p>
      )}
      <form onSubmit={handleSubmit}>
        <label>
          I am a
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="student">Student</option>
            <option value="faculty">Faculty</option>
            <option value="other">Other staff</option>
          </select>
        </label>

        <label>
          Full Name (must match admin record exactly)
          <input value={form.fullName} onChange={(e) => update("fullName", e.target.value)} required />
        </label>

        <label>
          KUET Email
          <input
            type="email"
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            placeholder="you@student.kuet.ac.bd"
            required
          />
        </label>

        <label>
          Password
          <input
            type="password"
            value={form.password}
            onChange={(e) => update("password", e.target.value)}
            required
            minLength={8}
          />
        </label>

        <label>
          Department / Institute
          <select value={form.department} onChange={(e) => update("department", e.target.value)} required>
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

        {role === "student" && (
          <>
            <label>
              Roll Number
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
              Mobile Number
              <input value={form.mobile} onChange={(e) => update("mobile", e.target.value)} />
            </label>
          </>
        )}

        {role !== "student" && (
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

        <button type="submit" disabled={loading} aria-busy={loading}>
          {loading ? "Submitting..." : "Register"}
        </button>
      </form>
    </div>
  );
}
