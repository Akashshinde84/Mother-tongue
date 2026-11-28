import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import api from "../api/client.js";
import { errorMessage } from "../api/errors.js";
import { AccountProvider, useAccount } from "../context/LearningContext.jsx";
import { Alert, Brand } from "./UI.jsx";
import Icon from "./Icon.jsx";
const navigation = [
  ["/dashboard", "home", "Overview"],
  ["/lessons", "book", "Courses & lessons"],
  ["/chat", "chat", "AI tutor"],
  ["/translate", "globe", "Translation"],
  ["/grammar", "book", "Grammar coach"],
  ["/profile", "user", "My profile"],
];
function Shell() {
  const { data: user } = useAccount();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const menuButton = useRef(null);
  const location = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);
  const logout = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await api.post("/api/auth/logout");
      localStorage.removeItem("token");
      window.location.assign("/login");
    } catch (error) {
      setError(
        errorMessage(error, "Could not confirm logout. Please try again."),
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <div
      className="app-layout"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          menuButton.current?.focus();
        }
      }}
    >
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <div className="mobile-bar">
        <Brand />
        <button
          ref={menuButton}
          className="icon-button"
          type="button"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          aria-controls="app-sidebar"
          onClick={() => setOpen(!open)}
        >
          <Icon name={open ? "close" : "menu"} />
        </button>
      </div>
      <aside
        id="app-sidebar"
        className={`sidebar ${open ? "sidebar-open" : ""}`}
      >
        <div className="desktop-brand">
          <Brand />
        </div>
        <p className="nav-caption">YOUR LEARNING SPACE</p>
        <nav aria-label="Main navigation">
          {navigation.map(([path, icon, label]) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `nav-item ${isActive ? "active" : ""}`
              }
            >
              <Icon name={icon} />
              <span>{label}</span>
              {path === "/chat" && (
                <span className="nav-pill" aria-hidden="true">
                  AI
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-note">
          <span className="small-spark">
            <Icon name="spark" />
          </span>
          <h3>
            Small steps.
            <br />
            New possibilities.
          </h3>
          <p>A new word today. A new connection tomorrow.</p>
          <Link to="/chat">
            Let’s practice <Icon name="arrow" size={17} />
          </Link>
        </div>
        <div className="sidebar-bottom">
          <Link className="sidebar-profile" to="/profile">
            <span className="avatar">
              {user?.name?.slice(0, 1).toUpperCase() || <Icon name="user" />}
            </span>
            <span>
              <strong>{user?.name || "Your account"}</strong>
              <small>
                {user?.target_language
                  ? `Learning ${user.target_language}`
                  : "Your learning journey"}
              </small>
            </span>
          </Link>
          <button
            type="button"
            className="logout-button"
            disabled={busy}
            onClick={logout}
          >
            <Icon name="logout" size={17} />
            {busy ? "Signing out…" : "Sign out"}
          </button>
          <Alert>{error}</Alert>
        </div>
      </aside>
      <div className="workspace">
        <header className="workspace-header">
          <span>
            <span className="status-dot" />A little learning, every day.
          </span>
          <Link
            to="/profile"
            className="header-profile"
            aria-label="Open your profile"
          >
            <Icon name="user" size={18} />
            <span>{user?.name || "My account"}</span>
          </Link>
        </header>
        <main id="main-content" className="page-content" tabIndex="-1">
          <Outlet />
        </main>
        <footer className="workspace-footer">
          <span>Made for curious minds. Built for meaningful connections.</span>
          <Link to="/">
            Mother Tongue <Icon name="leaf" size={14} />
          </Link>
        </footer>
      </div>
    </div>
  );
}
export default function AppLayout() {
  return (
    <AccountProvider>
      <Shell />
    </AccountProvider>
  );
}
