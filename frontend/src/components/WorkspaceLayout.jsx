import { useState } from "react";
import { LogOut, Menu } from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { Button, Drawer } from "./ui";
import { useAuth } from "../context/AuthContext";

function WorkspaceLinks({ title, links, onNavigate }) {
  const location = useLocation();

  return (
    <nav aria-label={`${title} navigation`} className="grid gap-1">
      {links.map(({ label, to, end = false }) => (
        <NavLink
          key={label}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) => {
            const isCreateAction = to.includes("?create=1");
            const active = isActive && (!isCreateAction || location.search.includes("create=1"));
            return `min-h-10 rounded-control px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              active
                ? "bg-accent-soft text-content-primary"
                : "text-content-secondary hover:bg-surface-raised hover:text-content-primary"
            }`;
          }}
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export default function WorkspaceLayout({ title, links, children }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const exit = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-5 pb-24 sm:px-6 sm:py-8 lg:flex-row lg:gap-8 lg:pb-8">
      <aside className="sticky top-24 hidden h-fit w-60 shrink-0 rounded-card border border-border bg-surface p-3 lg:block">
        <p className="px-3 pb-3 pt-2 text-xs font-semibold uppercase tracking-[0.18em] text-content-secondary">
          {title}
        </p>
        <WorkspaceLinks title={title} links={links} />
        <Button
          variant="ghost"
          onClick={exit}
          className="mt-2 w-full justify-start"
        >
          <LogOut aria-hidden="true" size={16} />
          Sign out
        </Button>
      </aside>

      <div className="min-w-0 flex-1">{children}</div>

      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-border bg-surface p-3 lg:hidden">
        <Button
          variant="secondary"
          onClick={() => setMobileMenuOpen(true)}
          aria-label={`Open ${title} navigation`}
        >
          <Menu aria-hidden="true" size={17} />
          Workspace menu
        </Button>
        <Button variant="ghost" onClick={exit}>
          <LogOut aria-hidden="true" size={16} />
          Sign out
        </Button>
      </div>

      <Drawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title={title}
      >
        <WorkspaceLinks
          title={title}
          links={links}
          onNavigate={() => setMobileMenuOpen(false)}
        />
      </Drawer>
    </div>
  );
}
