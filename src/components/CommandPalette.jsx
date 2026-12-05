import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Calculator,
  CalendarDays,
  ChefHat,
  FolderOpen,
  LayoutGrid,
  Package,
  Plus,
  Search,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useRecipes } from "../context/RecipeContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const PAGES = [
  { label: "Recipes", hint: "Browse all recipes", to: "/", icon: LayoutGrid },
  { label: "Ingredient finder", hint: "See what you can cook", to: "/search", icon: Package },
  { label: "Planner", hint: "Weekly meal plan and shopping list", to: "/planner", icon: CalendarDays },
  { label: "Nutrition", hint: "Calories and macros", to: "/nutrition", icon: Calculator },
  { label: "Collections", hint: "Your recipe groups", to: "/collections", icon: FolderOpen },
  { label: "New recipe", hint: "Create a recipe", to: "/new", icon: Plus, auth: true },
  { label: "Profile", hint: "Account settings", to: "/profile", icon: UserRound, auth: true },
  { label: "Admin dashboard", hint: "Manage the platform", to: "/admin", icon: ShieldCheck, admin: true },
];

// Ctrl + K se khulne wala search. Pages aur recipes dono dhoondta hai.
export default function CommandPalette({ open, onClose }) {
  const navigate = useNavigate();
  const { recipes } = useRecipes();
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
    }
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();

    const pages = PAGES.filter((p) => (!p.auth || user) && (!p.admin || user?.role === "admin"))
      .filter((p) => !q || p.label.toLowerCase().includes(q) || p.hint.toLowerCase().includes(q))
      .map((p) => ({
        key: `page-${p.to}`,
        label: p.label,
        hint: p.hint,
        to: p.to,
        icon: p.icon,
        group: "Pages",
      }));

    const found = recipes
      .filter((r) => !q || r.title.toLowerCase().includes(q) || r.ingredients.some((i) => i.name.includes(q)))
      .slice(0, q ? 8 : 4)
      .map((r) => ({
        key: `recipe-${r.id}`,
        label: r.title,
        hint: `${r.category} · ${r.prepTime + r.cookTime} min`,
        to: `/recipe/${r.id}`,
        icon: ChefHat,
        group: "Recipes",
      }));

    return [...pages, ...found];
  }, [query, recipes, user]);

  if (!open) return null;

  function go(item) {
    if (!item) return;
    navigate(item.to);
    onClose();
  }

  function onKeyDown(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(items[active]);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-stone-950/60 p-4 pt-[12vh] backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl dark:border-stone-800 dark:bg-stone-900"
      >
        <div className="flex items-center gap-3 border-b border-stone-200 px-4 dark:border-stone-800">
          <Search className="h-5 w-5 text-stone-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search pages or recipes..."
            className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-stone-400"
          />
          <kbd className="rounded-md border border-stone-200 px-1.5 py-0.5 text-[11px] font-semibold text-stone-500 dark:border-stone-700">
            Esc
          </kbd>
        </div>

        <ul role="listbox" className="max-h-[360px] overflow-auto p-2">
          {items.length === 0 && (
            <li className="px-4 py-10 text-center text-sm text-stone-500 dark:text-stone-400">
              No results for "{query}"
            </li>
          )}
          {items.map((item, i) => {
            const Icon = item.icon;
            const on = i === active;
            const showGroup = i === 0 || items[i - 1].group !== item.group;
            return (
              <li key={item.key}>
                {showGroup && (
                  <p className="px-3 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                    {item.group}
                  </p>
                )}
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(item)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                    on ? "bg-teal-50 dark:bg-teal-950" : ""
                  }`}
                >
                  <span
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
                      on
                        ? "bg-teal-600 text-white"
                        : "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{item.label}</span>
                    <span className="block truncate text-xs text-stone-500 dark:text-stone-400">{item.hint}</span>
                  </span>
                  {on && (
                    <kbd className="rounded-md border border-stone-200 px-1.5 py-0.5 text-[11px] font-semibold text-stone-500 dark:border-stone-700">
                      Enter
                    </kbd>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center justify-between border-t border-stone-200 px-4 py-2.5 text-xs text-stone-500 dark:border-stone-800 dark:text-stone-400">
          <span>↑ ↓ to move · Enter to open</span>
          <span>Ctrl K to toggle</span>
        </div>
      </div>
    </div>
  );
}
