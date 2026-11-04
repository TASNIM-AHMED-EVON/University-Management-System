import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../AuthContext";

export default function VerifyCode() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState(location.state?.email || "");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleVerify(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await api.verify({ email, code });
      login(data.token, data.user);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setError("");
    setInfo("");
    try {
      const data = await api.resendCode({ email });
      setInfo(data.message);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="auth-page">
      <h1>Verify your email</h1>
      <p className="hint">
        A verification code was sent to your KUET email. Enter it below to confirm
        this is really you and activate your account.
      </p>
      <form onSubmit={handleVerify}>
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Verification Code
          <input value={code} onChange={(e) => setCode(e.target.value)} required maxLength={6} />
        </label>
        {error && <p className="error">{error}</p>}
        {info && <p className="success">{info}</p>}
        <button type="submit" disabled={loading} aria-busy={loading}>
          {loading ? "Verifying..." : "Verify"}
        </button>
      </form>
      <button className="link-button" onClick={handleResend}>
        Resend code
      </button>
    </div>
  );
}
