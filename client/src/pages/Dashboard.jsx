import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import NavIcon from "./NavIcons";
import AskPanel from "./AskPanel";
import ResultsPanel from "./ResultsPanel";
import NotificationsPanel from "./NotificationsPanel";
import EquipmentPanel from "./EquipmentPanel";
import AdminPanel from "./AdminPanel";
import TeacherAttendancePanel from "./TeacherAttendancePanel";
import StudentAttendancePanel from "./StudentAttendancePanel";
import OfficialDocumentsPanel from "./OfficialDocumentsPanel";
import ReviewQueuePanel from "./ReviewQueuePanel";

const COLLAPSE_KEY = "sidebarCollapsed";
const STAFF_ROLES = ["admin", "faculty", "other"];

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return false; // storage can be unavailable (private mode) — default to expanded
  }
}

function roleLabel(user) {
  if (user.role !== "admin") return user.role;
  if (user.adminLevel === "department") return "Department admin";
  if (user.adminLevel === "administrative") return "Administrative admin";
  return "admin"; // the main admin looks exactly as before
}

function initials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState("ask");
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [drawerOpen, setDrawerOpen] = useState(false); // mobile off-canvas sidebar

  function handleLogout() {
    logout();
    navigate("/login");
  }

  function toggleCollapsed() {
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1");
      } catch {
        /* ignore */
      }
      return !c;
    });
  }

  function selectTab(id) {
    setTab(id);
    setDrawerOpen(false);
  }

  // Esc closes the mobile drawer
  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (e) => e.key === "Escape" && setDrawerOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  // Same tabs and role rules as before, now grouped for the sidebar.
  const groups = [
    {
      label: "Main",
      items: [
        { id: "ask", label: "Ask Assistant" },
        { id: "notifications", label: "Notifications" },
      ],
    },
    {
      label: "Academics",
      items: [
        ...(user.role === "student" ? [{ id: "results", label: "My Results" }] : []),
        ...(user.role === "student" ? [{ id: "attendance", label: "My Attendance" }] : []),
        ...(user.role === "faculty" ? [{ id: "take-attendance", label: "Take Attendance" }] : []),
      ],
    },
    {
      label: "Documents",
      items: [
        { id: "official", label: "Official Documents" },
        ...(STAFF_ROLES.includes(user.role) ? [{ id: "review", label: "Review Queue" }] : []),
      ],
    },
    {
      label: "Tools",
      items: [{ id: "equipment", label: "Equipment Finder" }],
    },
    {
      label: "Administration",
      items: [...(user.role === "admin" ? [{ id: "admin", label: "Admin" }] : [])],
    },
  ].filter((g) => g.items.length > 0);

  const currentLabel = groups.flatMap((g) => g.items).find((i) => i.id === tab)?.label || "";

  return (
    <div className={`dashboard${collapsed ? " collapsed" : ""}${drawerOpen ? " drawer-open" : ""}`}>
      <aside className="sidebar" id="app-sidebar">
        <div className="sidebar-brand">
          <span className="brand-mark" aria-hidden="true">
            U
          </span>
          <span className="brand-name">University Assistant</span>
          <button
            type="button"
            className="sidebar-icon-btn collapse-btn"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <NavIcon name={collapsed ? "expand" : "collapse"} size={18} />
          </button>
          <button
            type="button"
            className="sidebar-icon-btn drawer-close"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close menu"
          >
            <NavIcon name="close" size={18} />
          </button>
        </div>

        <nav aria-label="Main navigation">
          {groups.map((g) => (
            <div className="nav-group" key={g.label}>
              <div className="nav-group-label">{g.label}</div>
              {g.items.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={tab === t.id ? "active" : ""}
                  aria-current={tab === t.id ? "page" : undefined}
                  title={collapsed ? t.label : undefined}
                  onClick={() => selectTab(t.id)}
                >
                  <NavIcon name={t.id} />
                  <span className="nav-label">{t.label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-user">
          <span className="avatar" aria-hidden="true">
            {initials(user.fullName)}
          </span>
          <div className="user-meta">
            <div className="user-name">{user.fullName}</div>
            <div className="user-role">{roleLabel(user)}</div>
          </div>
          <button
            type="button"
            className="sidebar-icon-btn"
            onClick={handleLogout}
            aria-label="Logout"
            title="Logout"
          >
            <NavIcon name="logout" size={18} />
          </button>
        </div>
      </aside>

      {drawerOpen && <div className="sidebar-overlay" onClick={() => setDrawerOpen(false)} aria-hidden="true" />}

      <div className="content-area">
        <header className="topbar">
          <button
            type="button"
            className="menu-btn"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            aria-controls="app-sidebar"
            aria-expanded={drawerOpen}
          >
            <NavIcon name="menu" />
          </button>
          <h1>{currentLabel}</h1>
        </header>
        <main>
          {tab === "ask" && <AskPanel />}
          {tab === "results" && user.role === "student" && <ResultsPanel />}
          {tab === "attendance" && user.role === "student" && <StudentAttendancePanel />}
          {tab === "take-attendance" && user.role === "faculty" && <TeacherAttendancePanel />}
          {tab === "notifications" && <NotificationsPanel />}
          {tab === "official" && <OfficialDocumentsPanel />}
          {tab === "review" && STAFF_ROLES.includes(user.role) && <ReviewQueuePanel />}
          {tab === "equipment" && <EquipmentPanel />}
          {tab === "admin" && user.role === "admin" && <AdminPanel />}
        </main>
      </div>
    </div>
  );
}
