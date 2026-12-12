import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function WorkspaceLayout({ title, links, children }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const exit = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-5 sm:px-6 sm:py-8 lg:flex-row lg:gap-8">
      <aside className="h-fit shrink-0 rounded-xl border border-line bg-surface p-3 lg:sticky lg:top-24 lg:w-60">
        <p className="px-3 pb-3 pt-2 text-xs font-semibold uppercase tracking-[0.18em] text-champagne">
          {title}
        </p>
        <nav aria-label={`${title} navigation`} className="flex gap-1 overflow-x-auto lg:flex-col">
          {links.map(({ label, to, end = false }) => (
            <NavLink
              key={label}
              to={to}
              end={end}
              className={({ isActive }) =>
                `shrink-0 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-secondary text-ink"
                    : "text-muted hover:bg-canvas hover:text-ink"
                }`
              }
            >
              {label}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={exit}
            className="shrink-0 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-muted transition-colors hover:bg-canvas hover:text-ink"
          >
            Logout
          </button>
        </nav>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
