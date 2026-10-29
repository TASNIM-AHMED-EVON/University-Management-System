import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import AskPanel from "./AskPanel";
import ResultsPanel from "./ResultsPanel";
import NotificationsPanel from "./NotificationsPanel";
import EquipmentPanel from "./EquipmentPanel";
import AdminPanel from "./AdminPanel";
import TeacherAttendancePanel from "./TeacherAttendancePanel";
import StudentAttendancePanel from "./StudentAttendancePanel";
import OfficialDocumentsPanel from "./OfficialDocumentsPanel";
import ReviewQueuePanel from "./ReviewQueuePanel";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState("ask");

  function handleLogout() {
    logout();
    navigate("/login");
  }

  const tabs = [
    { id: "ask", label: "Ask Assistant" },
    ...(user.role === "student" ? [{ id: "results", label: "My Results" }] : []),
    ...(user.role === "student" ? [{ id: "attendance", label: "My Attendance" }] : []),
    ...(user.role === "faculty" ? [{ id: "take-attendance", label: "Take Attendance" }] : []),
    { id: "notifications", label: "Notifications" },
    { id: "official", label: "Official Documents" },
    ...(["admin", "faculty", "other"].includes(user.role) ? [{ id: "review", label: "Review Queue" }] : []),
    { id: "equipment", label: "Equipment Finder" },
    ...(user.role === "admin" ? [{ id: "admin", label: "Admin" }] : []),
  ];

  return (
    <div className="dashboard">
      <header>
        <h1>University Assistant</h1>
        <div>
          <span>
            {user.fullName} ({user.role})
          </span>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </header>
      <nav>
        {tabs.map((t) => (
          <button
            key={t.id}
            className={tab === t.id ? "active" : ""}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>
      <main>
        {tab === "ask" && <AskPanel />}
        {tab === "results" && user.role === "student" && <ResultsPanel />}
        {tab === "attendance" && user.role === "student" && <StudentAttendancePanel />}
        {tab === "take-attendance" && user.role === "faculty" && <TeacherAttendancePanel />}
        {tab === "notifications" && <NotificationsPanel />}
        {tab === "official" && <OfficialDocumentsPanel />}
        {tab === "review" && ["admin", "faculty", "other"].includes(user.role) && <ReviewQueuePanel />}
        {tab === "equipment" && <EquipmentPanel />}
        {tab === "admin" && user.role === "admin" && <AdminPanel />}
      </main>
    </div>
  );
}
