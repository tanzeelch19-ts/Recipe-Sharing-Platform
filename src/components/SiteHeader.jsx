import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ChefHat, LogOut, Menu, Moon, Plus, Search, ShieldCheck, Sun, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { ButtonLink } from "./ui.jsx";

export const NAV = [
  { to: "/", label: "Recipes", end: true },
  { to: "/search", label: "Ingredient finder" },
  { to: "/planner", label: "Planner" },
  { to: "/nutrition", label: "Nutrition" },
  { to: "/collections", label: "Collections" },
];

// Desktop nav pills (1280px se upar)
const pillClass = ({ isActive }) =>
  `inline-flex items-center whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
    isActive ? "bg-white text-teal-800 shadow-sm" : "text-teal-50 hover:bg-white/15"
  }`;

// Mobile menu ki rows
const rowClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
    isActive ? "bg-white text-teal-800" : "text-teal-50 hover:bg-white/10"
  }`;

const iconBtn =
  "grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20";

function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("recipehub-theme", next ? "dark" : "light");
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Light mode" : "Dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
      className={iconBtn}
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

function Avatar({ name }) {
  return (
    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-amber-400 text-xs font-bold text-teal-950">
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

export default function SiteHeader({ onSearch }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const isAdmin = user?.role === "admin";

  // Route badalte hi mobile menu band ho jaye
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Bade screen par pahunchte hi mobile menu band ho, taake page scroll lock na rahe
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1280px)");
    const closeIfDesktop = () => {
      if (mq.matches) setOpen(false);
    };
    closeIfDesktop();
    mq.addEventListener("change", closeIfDesktop);
    return () => mq.removeEventListener("change", closeIfDesktop);
  }, []);

  // Menu khula ho to page scroll band rahe
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Escape se menu band
  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-teal-800/95 text-white shadow-md backdrop-blur print:hidden">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <Link to="/" className="flex min-w-0 shrink-0 items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-amber-300 to-orange-500 shadow-lg shadow-orange-900/30 sm:h-10 sm:w-10">
            <ChefHat className="h-5 w-5 text-teal-950" strokeWidth={2.25} />
          </span>
          <div className="leading-tight">
            <p className="text-base font-extrabold tracking-tight">RecipeHub</p>
            <p className="hidden text-[11px] font-medium uppercase tracking-widest text-teal-200 2xl:block">
              Cook · Share · Plan
            </p>
          </div>
        </Link>

        {/* Desktop navigation: sirf 1280px se upar */}
        <nav aria-label="Main" className="hidden items-center gap-1 rounded-full bg-black/10 p-1 xl:flex">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={pillClass}>
              {item.label}
            </NavLink>
          ))}
          {isAdmin && (
            <NavLink to="/admin" className={pillClass}>
              <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
              Admin
            </NavLink>
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Search: 1536px se chhota icon, bada poora button */}
          <button type="button" onClick={onSearch} aria-label="Search" title="Search (Ctrl K)" className={`${iconBtn} 2xl:hidden`}>
            <Search className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onSearch}
            className="hidden h-10 items-center gap-2 rounded-full bg-white/10 px-3.5 text-sm font-medium text-teal-100 transition hover:bg-white/20 2xl:inline-flex"
          >
            <Search className="h-4 w-4" />
            Search
            <kbd className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold text-white">Ctrl K</kbd>
          </button>

          <ThemeToggle />

          <div className="hidden sm:block">
            <ButtonLink to="/new" variant="accent" size="md" aria-label="New recipe" className="px-3 2xl:px-5">
              <Plus className="h-4 w-4" />
              <span className="hidden 2xl:inline">New recipe</span>
            </ButtonLink>
          </div>

          {/* Desktop user area: 1280px se upar */}
          <div className="hidden xl:block">
            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/profile"
                  className="flex items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-3 text-sm font-semibold transition hover:bg-white/20"
                >
                  <Avatar name={user.name} />
                  <span className="hidden max-w-[7rem] truncate 2xl:inline">{user.name}</span>
                </Link>
                <button type="button" onClick={logout} aria-label="Logout" title="Logout" className={iconBtn}>
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <ButtonLink to="/login" variant="ghost" size="md">
                Login
              </ButtonLink>
            )}
          </div>

          {/* Mobile menu button: 1280px se chhota */}
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            className={`${iconBtn} xl:hidden`}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu panel */}
      {open && (
        <div className="border-t border-white/10 bg-teal-800 xl:hidden">
          <div className="mx-auto w-full max-w-7xl space-y-4 px-4 py-4 sm:px-5">
            <nav aria-label="Mobile" className="space-y-1">
              {NAV.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={rowClass}>
                  {item.label}
                </NavLink>
              ))}
              {isAdmin && (
                <NavLink to="/admin" className={rowClass}>
                  <ShieldCheck className="h-4 w-4" />
                  Admin
                </NavLink>
              )}
            </nav>

            <div className="space-y-3 border-t border-white/10 pt-4">
              <ButtonLink to="/new" variant="accent" size="md" className="w-full">
                <Plus className="h-4 w-4" />
                New recipe
              </ButtonLink>

              {user ? (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-white/5 p-3">
                  <Link to="/profile" className="flex min-w-0 items-center gap-3">
                    <Avatar name={user.name} />
                    <span className="truncate text-sm font-semibold">{user.name}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={logout}
                    className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold transition hover:bg-white/20"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              ) : (
                <ButtonLink to="/login" variant="ghost" size="md" className="w-full">
                  Login
                </ButtonLink>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
