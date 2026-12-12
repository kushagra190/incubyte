import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const themeStorageKey = "riwayaat-theme";

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? "bg-secondary text-primary-text"
      : "text-muted hover:bg-canvas hover:text-ink"
  }`;

export default function Navbar() {
  const { isAuthenticated, isAdmin, isManager, claims, logout } = useAuth();
  const navigate = useNavigate();
  const [theme, setTheme] = useState(() => {
    const savedTheme = localStorage.getItem(themeStorageKey);
    return ["day", "night"].includes(savedTheme) ? savedTheme : "system";
  });

  useEffect(() => {
    if (theme === "system") {
      document.documentElement.removeAttribute("data-theme");
      localStorage.removeItem(themeStorageKey);
      return;
    }
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(themeStorageKey, theme);
  }, [theme]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface">
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold tracking-tight text-ink">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm text-primary-ink" aria-hidden="true">
            R
          </span>
          <span>Riwayaat</span>
        </Link>
        <nav aria-label="Main navigation" className="order-3 flex w-full items-center gap-1 sm:order-none sm:w-auto">
          <NavLink to="/" end className={linkClass}>
            Events
          </NavLink>
          {isAuthenticated && claims?.role === "user" && (
            <NavLink to="/dashboard" className={linkClass}>
              Dashboard
            </NavLink>
          )}
          {isManager && (
            <NavLink to="/manager" className={linkClass}>
              Manager studio
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={linkClass}>
              Admin
            </NavLink>
          )}
        </nav>
        <div className="flex items-center gap-2">
          <div aria-label="Color theme" className="flex items-center rounded-lg border border-line bg-canvas p-1">
            {[
              ["system", "🖥️", "System default"],
              ["day", "☀️", "Day"],
              ["night", "🌙", "Night"],
            ].map(([value, emoji, label]) => (
              <button
                key={value}
                type="button"
                aria-label={label}
                aria-pressed={theme === value}
                title={label}
                onClick={() => setTheme(value)}
                className={`flex h-8 w-8 items-center justify-center rounded-md text-base transition-colors hover:bg-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                  theme === value ? "bg-secondary" : ""
                }`}
              >
                {emoji}
              </button>
            ))}
          </div>
          {isAuthenticated ? (
            <>
              <span className="hidden rounded-full bg-secondary px-2.5 py-1 text-xs font-medium capitalize text-muted sm:inline">
                {claims?.role === "user" ? "Candidate" : claims?.role === "manager" ? "Manager" : "Admin"}
              </span>
              <button
                onClick={handleLogout}
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-secondary hover:text-ink"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>
                Login
              </NavLink>
              <NavLink to="/register" className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-ink transition-colors hover:bg-primary-hover hover:text-white">
                Sign up
              </NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
