import { Link, useParams } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { VerificationLookup } from "./verificationShared";

/**
 * Public page (no login needed): paste a verification code to confirm a
 * document is genuine and unaltered. A code can also be put in the URL,
 * e.g. /verify-document/KUET-7F3K-9QXD-M2RA, so it can be printed as a link or QR code.
 */
export default function VerifyDocument() {
  const { code } = useParams();
  const { user } = useAuth();

  return (
    <div className="auth-page">
      <h1>Verify a document</h1>
      <p className="hint">
        Enter the verification code printed on or sent with an official KUET document to confirm it was verified by the
        responsible authority and hasn't been altered.
      </p>
      <VerificationLookup initialCode={code || ""} canCheckFile={Boolean(user)} />
      <p>
        <Link to={user ? "/dashboard" : "/login"}>{user ? "Back to dashboard" : "Back to login"}</Link>
      </p>
    </div>
  );
}
