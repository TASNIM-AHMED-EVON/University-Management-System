import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";

const POSITIONS = [
  "Professor",
  "Associate Professor",
  "Assistant Professor",
  "Lecturer",
  "Principal",
  "Vice Principal",
  "Other",
];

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
  });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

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
      // Move straight to the verification step.
      navigate("/verify", { state: { email: form.email } });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <h1>Register</h1>
      <p className="hint">
        Your identity must already exist in the university's records (added by admin)
        before you can register. Only a KUET academic email is accepted.
      </p>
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

        {role === "student" && (
          <>
            <label>
              Roll Number
              <input value={form.roll} onChange={(e) => update("roll", e.target.value)} required />
            </label>
            <label>
              Hall Name
              <input value={form.hallName} onChange={(e) => update("hallName", e.target.value)} />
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
              {POSITIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
        )}

        {error && <p className="error">{error}</p>}
        {message && <p className="success">{message}</p>}

        <button type="submit" disabled={loading}>
          {loading ? "Submitting..." : "Register"}
        </button>
      </form>
    </div>
  );
}
