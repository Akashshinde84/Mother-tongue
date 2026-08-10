import { NavLink, Link, useNavigate } from "react-router-dom";
import { getStoredAuthSession, clearAuthSession } from "../services/api";

const publicLinks = [
  { label: "Home", to: "/" },
  { label: "Dashboard", to: "/dashboard" },
  { label: "Translator", to: "/translator" },
];

function navClass({ isActive }) {
  return [
    "rounded-md px-3 py-2 text-sm font-medium transition",
    isActive ? "bg-leaf text-white" : "text-ink/75 hover:bg-white hover:text-ink",
  ].join(" ");
}

export default function Navbar() {
  const navigate = useNavigate();
  const session = getStoredAuthSession();
  const isLoggedIn = Boolean(session.token && session.user);

  function handleLogout() {
    clearAuthSession();
    navigate("/");
  }

  return (
    <header className="border-b border-ink/10 bg-mist/95 backdrop-blur">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-leaf text-lg font-black text-white">
            MT
          </span>
          <span>
            <span className="block text-base font-bold leading-tight">Mother Tongue</span>
            <span className="block text-xs font-medium uppercase tracking-[0.18em] text-coral">
              Bridge
            </span>
          </span>
        </Link>

        <div className="hidden items-center gap-2 md:flex">
          {publicLinks.map((link) => (
            <NavLink key={link.to} to={link.to} className={navClass}>
              {link.label}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {isLoggedIn ? (
            <>
              <span className="hidden text-sm font-medium text-ink/60 sm:block">
                {session.user?.full_name || "User"}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="focus-ring rounded-md border border-coral/20 bg-coral/10 px-3 py-2 text-sm font-semibold text-coral hover:bg-coral/20"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                className="focus-ring rounded-md px-3 py-2 text-sm font-semibold text-ink/75 hover:bg-white hover:text-ink"
              >
                Login
              </NavLink>
              <NavLink
                to="/register"
                className="focus-ring rounded-md bg-coral px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-coral/90"
              >
                Register
              </NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
