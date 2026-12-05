import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useRecipes, CATEGORIES, CUISINES, DIFFICULTIES, DIETARY } from "../context/RecipeContext.jsx";
import RecipeCard from "../components/RecipeCard.jsx";
import { Button, ButtonLink, inputClass } from "../components/ui.jsx";
import { searchRecipes } from "../lib/search.js";

const PAGE_SIZE = 6;

const TABS = [
  { key: "all", label: "All" },
  { key: "saved", label: "Saved" },
  { key: "forks", label: "Forks" },
];

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "quick", label: "Quickest" },
  { value: "popular", label: "Most saved" }, { value: "rated", label: "Top rated" },
  { value: "title", label: "A to Z" },
];

const TIMES = [
  { value: 0, label: "Any time" },
  { value: 15, label: "Up to 15 min" },
  { value: 30, label: "Up to 30 min" },
  { value: 60, label: "Up to 1 hour" },
];

const EMPTY_FILTERS = { category: "", cuisine: "", difficulty: "", maxTime: 0, dietary: "" };

const totalTime = (r) => r.prepTime + r.cookTime;
const withAll = (list, allLabel) => [
  { value: "", label: allLabel },
  ...list.map((v) => ({ value: v, label: v })),
];

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl border border-white/15 bg-white/10 p-4 text-center backdrop-blur">
      <p className="text-2xl font-extrabold tabular-nums sm:text-3xl">{value}</p>
      <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-teal-100">{label}</p>
    </div>
  );
}

function FilterSelect({ label, value, onChange, options }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
        {label}
      </span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={inputClass}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function RecipeList() {
  const { recipes, toggleSaved, isSaved, ratingOf } = useRecipes();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("all");
  const [sort, setSort] = useState("newest");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [shown, setShown] = useState(PAGE_SIZE);

  // Koi bhi filter badle to pagination dobara shuru ho
  useEffect(() => {
    setShown(PAGE_SIZE);
  }, [query, tab, sort, filters]);

  const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value }));

  const base = recipes.filter((r) => {
    if (tab === "saved" && !isSaved(r)) return false;
    if (tab === "forks" && !r.parentId) return false;
    if (filters.category && r.category !== filters.category) return false;
    if (filters.cuisine && r.cuisine !== filters.cuisine) return false;
    if (filters.difficulty && r.difficulty !== filters.difficulty) return false;
    if (filters.maxTime && totalTime(r) > filters.maxTime) return false;
    if (filters.dietary && !r.dietary.includes(filters.dietary)) return false;
    return true;
  });

  const searching = query.trim().length > 0;

  const results = searching
    ? searchRecipes(base, query).map((x) => x.recipe)
    : [...base].sort((a, b) => {
        if (sort === "title") return a.title.localeCompare(b.title);
        if (sort === "quick") return totalTime(a) - totalTime(b);
        if (sort === "popular") return b.savedBy.length - a.savedBy.length;
        if (sort === "rated") return ratingOf(b).avg - ratingOf(a).avg;
        return b.createdAt.localeCompare(a.createdAt);
      });

  const savedCount = recipes.filter((r) => isSaved(r)).length;
  const forkCount = recipes.filter((r) => r.parentId).length;
  const hasActive =
    searching || tab !== "all" || Object.keys(EMPTY_FILTERS).some((k) => filters[k] !== EMPTY_FILTERS[k]);

  function resetAll() {
    setQuery("");
    setTab("all");
    setSort("newest");
    setFilters(EMPTY_FILTERS);
  }

  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-700 via-teal-800 to-stone-900 p-6 text-white shadow-xl sm:p-12">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-10 h-64 w-64 rounded-full bg-pink-500/20 blur-3xl" />

        <div className="relative grid gap-10 md:grid-cols-[1.3fr_1fr] md:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-amber-300">What should we cook today?</p>
            <h1 className="mt-3 text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
              Your favourite recipes, all in one place.
            </h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-teal-100/90">
              Create, save and fork recipes, and see what you can cook with the ingredients you have.
              
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink to="/new" variant="accent" size="lg">Create a recipe</ButtonLink>
              <ButtonLink to="/search" variant="ghost" size="lg">Ingredient search</ButtonLink>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <Stat label="Recipes" value={recipes.length} />
            <Stat label="Saved" value={savedCount} />
            <Stat label="Forks" value={forkCount} />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-lg">
            <svg
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, ingredient, description or steps..."
              className="w-full rounded-full border border-stone-200 bg-white py-2.5 pl-11 pr-4 text-sm shadow-sm outline-none transition placeholder:text-stone-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/15 dark:border-stone-800 dark:bg-stone-900"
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
              disabled={searching}
              aria-label="Sort"
              className="rounded-full border border-stone-200 bg-white px-4 py-2 text-sm font-medium shadow-sm outline-none focus:border-teal-500 disabled:opacity-50 dark:border-stone-800 dark:bg-stone-900"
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
          <FilterSelect label="Category" value={filters.category} onChange={(v) => setFilter("category", v)} options={withAll(CATEGORIES, "All")} />
          <FilterSelect label="Cuisine" value={filters.cuisine} onChange={(v) => setFilter("cuisine", v)} options={withAll(CUISINES, "All")} />
          <FilterSelect label="Difficulty" value={filters.difficulty} onChange={(v) => setFilter("difficulty", v)} options={withAll(DIFFICULTIES, "All")} />
          <FilterSelect
            label="Total time"
            value={filters.maxTime}
            onChange={(v) => setFilter("maxTime", Number(v))}
            options={TIMES}
          />
          <FilterSelect label="Dietary" value={filters.dietary} onChange={(v) => setFilter("dietary", v)} options={withAll(DIETARY, "All")} />
        </div>

        <div className="flex items-center justify-between text-sm text-stone-500 dark:text-stone-400">
          <span>
            {searching
              ? `${results.length} results, ranked by relevance`
              : `${results.length} recipe${results.length !== 1 ? "s" : ""}`}
          </span>
          {hasActive && (
            <button type="button" onClick={resetAll} className="font-semibold text-teal-700 hover:underline dark:text-teal-300">
              Clear filters
            </button>
          )}
        </div>
      </section>

      {results.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-14 text-center dark:border-stone-700 dark:bg-stone-900">
          <p className="text-xl font-bold">No recipes found</p>
          <p className="mt-2 text-stone-500 dark:text-stone-400">Try different filters or create a new recipe.</p>
          <Link to="/new" className="mt-5 inline-block font-semibold text-teal-700 hover:underline dark:text-teal-300">
            + Create a recipe
          </Link>
        </div>
      ) : (
        <>
          <section className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {results.slice(0, shown).map((r) => (
              <RecipeCard key={r.id} recipe={r} onToggleSave={toggleSaved} />
            ))}
          </section>

          {results.length > shown && (
            <div className="flex justify-center">
              <Button variant="secondary" size="lg" onClick={() => setShown((s) => s + PAGE_SIZE)}>
                Show more ({results.length - shown} left)
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}





