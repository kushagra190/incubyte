import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import { formatCategory, getApiErrorMessage } from "../utils/format";

const themeStorageKey = "riwayaat-theme";

const navLinkClass = ({ isActive }) =>
  `inline-flex min-h-9 shrink-0 items-center rounded-control px-3 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
    isActive
      ? "bg-surface-raised text-content-primary"
      : "text-content-secondary hover:bg-surface-raised hover:text-content-primary"
  }`;

export default function Navbar() {
  const { isAuthenticated, isAdmin, isManager, claims, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const hideSearch = ["/login", "/register"].includes(location.pathname);
  const searchInputRef = useRef(null);
  const [query, setQuery] = useState("");
  const [categories, setCategories] = useState([]);
  const [categoriesError, setCategoriesError] = useState(null);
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

  useEffect(() => {
    setQuery(new URLSearchParams(location.search).get("q") ?? "");
  }, [location.search]);

  useEffect(() => {
    let active = true;
    api.get("/events/categories")
      .then(({ data }) => {
        if (active) setCategories(data);
      })
      .catch((requestError) => {
        if (active) {
          setCategoriesError(
            getApiErrorMessage(requestError, "Could not load event categories")
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (hideSearch) return undefined;

    const handleShortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, [hideSearch]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };
  const submitSearch = (event) => {
    event.preventDefault();
    const trimmedQuery = query.trim();
    navigate(trimmedQuery ? `/search?q=${encodeURIComponent(trimmedQuery)}` : "/search");
  };
  const activeCategory =
    location.pathname === "/search"
      ? new URLSearchParams(location.search).get("category") ?? ""
      : location.pathname === "/"
        ? ""
        : null;

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-navbar supports-[backdrop-filter]:backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3 lg:flex-nowrap">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2 text-lg font-bold tracking-tight text-content-primary"
          >
            <span
              className="flex h-9 w-9 items-center justify-center rounded-control bg-accent font-display text-base text-primary-ink"
              aria-hidden="true"
            >
              R
            </span>
            <span>Riwayaat</span>
          </Link>

          {!hideSearch && (
            <form
              role="search"
              onSubmit={submitSearch}
              className="relative order-3 w-full min-w-0 lg:order-none lg:mx-5 lg:flex-1"
            >
              <Search
                aria-hidden="true"
                size={17}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-content-muted"
              />
              <input
                ref={searchInputRef}
                aria-label="Search events, performers, and venues"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search events, performers, venues"
                className="min-h-11 w-full rounded-control border border-border bg-surface px-11 pr-20 text-sm text-content-primary placeholder:text-content-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent-soft"
              />
              <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-surface-raised px-2 py-1 text-[10px] text-content-muted lg:inline">
                Ctrl K
              </kbd>
            </form>
          )}

          <nav
            aria-label="Account navigation"
            className="order-4 flex w-full items-center gap-1 overflow-x-auto lg:order-none lg:w-auto"
          >
            <NavLink to="/" end className={navLinkClass}>
              Events
            </NavLink>
            {isAuthenticated && claims?.role === "user" && (
              <NavLink to="/dashboard" className={navLinkClass}>
                Dashboard
              </NavLink>
            )}
            {isManager && (
              <NavLink to="/manager" className={navLinkClass}>
                Manager
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                Admin
              </NavLink>
            )}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            <div
              aria-label="Color theme"
              className="flex items-center rounded-control border border-border bg-surface p-0.5"
            >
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
                  className={`flex h-8 w-8 items-center justify-center rounded-control text-base transition-colors hover:bg-surface-raised focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                    theme === value ? "bg-surface-raised" : ""
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
            {isAuthenticated ? (
              <>
                <span className="hidden text-xs font-medium capitalize text-content-secondary sm:inline">
                  {claims?.role === "user"
                    ? "Candidate"
                    : claims?.role === "manager"
                      ? "Manager"
                      : "Admin"}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="min-h-9 rounded-control px-3 text-sm font-medium text-content-secondary transition-colors hover:bg-surface-raised hover:text-content-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={navLinkClass}>
                  Login
                </NavLink>
                <NavLink
                  to="/register"
                  className="inline-flex min-h-9 items-center rounded-control bg-accent px-3 text-sm font-semibold text-primary-ink transition-colors hover:bg-accent-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Sign up
                </NavLink>
              </>
            )}
          </div>
        </div>

        {!hideSearch && (
          <>
            <nav
              aria-label="Event categories"
              className="flex items-center gap-2 overflow-x-auto border-t border-border py-2.5"
            >
              <Link
                to="/search"
                aria-current={activeCategory === "" ? "page" : undefined}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  activeCategory === ""
                    ? "border-accent bg-accent-soft text-content-primary"
                    : "border-border bg-surface text-content-secondary hover:bg-surface-raised"
                }`}
              >
                All
              </Link>
              {categories.map((item) => {
                const category = item.category;
                const isActive = activeCategory === category;
                return (
                  <Link
                    key={category}
                    to={`/search?category=${encodeURIComponent(category)}`}
                    aria-current={isActive ? "page" : undefined}
                    className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      isActive
                        ? "border-accent bg-accent-soft text-content-primary"
                        : "border-border bg-surface text-content-secondary hover:bg-surface-raised"
                    }`}
                  >
                    {item.label || formatCategory(category)}
                  </Link>
                );
              })}
            </nav>
            {categoriesError && (
              <p role="alert" className="pb-2 text-xs text-danger">
                {categoriesError}
              </p>
            )}
          </>
        )}
      </div>
    </header>
  );
}
