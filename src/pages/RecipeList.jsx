import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useRecipes, CATEGORIES, CUISINES, DIFFICULTIES, DIETARY } from "../context/RecipeContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import RecipeCard from "../components/RecipeCard.jsx";
import { Button, ButtonLink, EmptyState, RecipeCardSkeleton, Skeleton, inputClass } from "../components/ui.jsx";
import { Search, ChefHat, AlertTriangle } from "lucide-react";

const TABS = [
  { key: "all", label: "All" },
  { key: "saved", label: "Saved" },
  { key: "forks", label: "Forks" },
];

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "quick", label: "Quickest" },
  { value: "popular", label: "Most saved" },
  { value: "rated", label: "Top rated" },
  { value: "title", label: "A to Z" },
];

const TIMES = [
  { value: 0, label: "Any time" },
  { value: 15, label: "Up to 15 min" },
  { value: 30, label: "Up to 30 min" },
  { value: 60, label: "Up to 1 hour" },
];

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl border border-white/15 bg-white/10 p-4 text-center backdrop-blur">
      <p className="text-3xl font-extrabold tabular-nums">{value}</p>
      <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-teal-100">{label}</p>
    </div>
  );
}

export default function RecipeList() {
  const { user } = useAuth();
  const { items: recipes, total, hasMore, listLoading, listError, loadMore, refresh, toggleSaved, isSaved } = useRecipes();

  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [tab, setTab] = useState("all");
  const [sort, setSort] = useState("newest");
  const [filters, setFilters] = useState({ category: "", cuisine: "", difficulty: "", maxTime: 0, dietary: "" });

  // Typing ke baad 300ms ruk kar server par search
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  // Koi bhi filter badle to server se nayi list
  useEffect(() => {
    const params = { sort, tab: tab === "all" ? "" : tab, q: debounced, ...filters };
    if (params.maxTime === 0) delete params.maxTime;
    refresh(params);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced, tab, sort, filters.category, filters.cuisine, filters.difficulty, filters.maxTime, filters.dietary, user?.id]);

  const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value }));
  const savedCount = recipes.filter((r) => r.savedBy?.includes(user?.id)).length;
  const forkCount = recipes.filter((r) => r.parentId).length;

  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-700 via-teal-800 to-stone-900 p-8 text-white shadow-xl sm:p-12">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="relative grid gap-10 md:grid-cols-[1.3fr_1fr] md:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-amber-300">What should we cook today?</p>
            <h1 className="mt-3 text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
              Your favourite recipes, all in one place.
            </h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-teal-100/90">
              Create, save and fork recipes, find what you can cook with what you have, and plan your week.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink to="/new" variant="accent" size="lg">Create a recipe</ButtonLink>
              <ButtonLink to="/search" variant="ghost" size="lg">Ingredient finder</ButtonLink>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <Stat label="Recipes" value={total} />
            <Stat label="Saved" value={savedCount} />
            <Stat label="Forks" value={forkCount} />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-lg">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, ingredient, description or steps..."
              className={`${inputClass} rounded-full py-2.5 pl-11 pr-4`}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-full border border-stone-200 bg-white p-1 shadow-sm dark:border-stone-800 dark:bg-stone-900">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  aria-pressed={tab === t.key}
                  className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                    tab === t.key
                      ? "bg-teal-700 text-white shadow-sm"
                      : "text-stone-500 hover:text-stone-800 dark:hover:text-stone-200"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort"
              className="rounded-full border border-stone-200 bg-white px-4 py-2 text-sm font-medium shadow-sm outline-none focus:border-teal-500 dark:border-stone-800 dark:bg-stone-900"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5 dark:border-stone-800 dark:bg-stone-900">
          {[
            ["category", "Category", CATEGORIES],
            ["cuisine", "Cuisine", CUISINES],
            ["difficulty", "Difficulty", DIFFICULTIES],
            ["dietary", "Dietary", DIETARY],
          ].map(([key, label, list]) => (
            <label key={key} className="block">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                {label}
              </span>
              <select value={filters[key]} onChange={(e) => setFilter(key, e.target.value)} className={inputClass}>
                <option value="">All</option>
                {list.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <label className="block">
            <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Total time
            </span>
            <select
              value={filters.maxTime}
              onChange={(e) => setFilter("maxTime", Number(e.target.value))}
              className={inputClass}
            >
              {TIMES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <p className="text-sm text-stone-500 dark:text-stone-400">
          {listLoading && recipes.length === 0
            ? "Loading recipes..."
            : `Showing ${recipes.length} of ${total} recipe${total !== 1 ? "s" : ""}`}
        </p>
      </section>

      {listError && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Could not load recipes</p>
            <p className="mt-0.5">{listError}</p>
            <button type="button" onClick={() => refresh({ sort })} className="mt-2 font-bold underline">
              Try again
            </button>
          </div>
        </div>
      )}

      {listLoading && recipes.length === 0 ? (
        <section className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <RecipeCardSkeleton key={i} />
          ))}
        </section>
      ) : recipes.length === 0 && !listError ? (
        <EmptyState
          icon={ChefHat}
          title="No recipes found"
          description="Try different filters, or create a new recipe."
          action={<ButtonLink to="/new" variant="primary" size="md">Create a recipe</ButtonLink>}
        />
      ) : (
        <>
          <section className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {recipes.map((r) => (
              <RecipeCard key={r.id} recipe={r} onToggleSave={toggleSaved} />
            ))}
          </section>
          {hasMore && (
            <div className="flex justify-center">
              <Button variant="secondary" size="lg" onClick={loadMore} disabled={listLoading}>
                {listLoading ? "Loading..." : `Load more (${total - recipes.length} left)`}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

