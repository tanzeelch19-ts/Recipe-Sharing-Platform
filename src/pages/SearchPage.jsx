import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Lightbulb, Package, Plus, Trash2, X } from "lucide-react";
import { useRecipes } from "../context/RecipeContext.jsx";
import RecipeImage from "../components/RecipeImage.jsx";
import { Badge, Button, Card } from "../components/ui.jsx";

const PANTRY_KEY = "recipehub-pantry";

// Ek ingredient ki jagah kya use ho sakta hai
export const ALTERNATIVES = {
  butter: ["oil", "ghee"],
  oil: ["ghee", "butter"],
  milk: ["yogurt", "cream"],
  yogurt: ["curd", "milk"],
  cream: ["milk", "butter"],
  sugar: ["honey", "jaggery"],
  flour: ["besan", "whole wheat flour"],
  egg: ["yogurt", "banana"],
  chicken: ["paneer", "chickpeas"],
  rice: ["daliya", "noodles"],
  spaghetti: ["noodles", "pasta"],
  tomato: ["tomato paste", "lemon"],
  mango: ["papaya", "apple"],
  "green chilli": ["chilli flakes", "black pepper"],
  lemon: ["tamarind", "vinegar"],
  lentil: ["chickpeas", "rajma"],
};

const TABS = [
  { key: "best", label: "Best match" },
  { key: "can", label: "Can cook now" },
  { key: "any", label: "Any match" },
];

function readPantry() {
  try {
    const raw = localStorage.getItem(PANTRY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function analyze(recipe, pantry) {
  const names = recipe.ingredients.map((i) => i.name);
  const matched = names.filter((n) => pantry.includes(n));
  const missing = names.filter((n) => !pantry.includes(n));

  const substitutes = missing.map((name) => {
    const options = ALTERNATIVES[name] ?? [];
    return { name, options, available: options.filter((o) => pantry.includes(o)) };
  });

  // Jo ingredient na pantry mein hai, na uska koi alternative
  const needed = substitutes.filter((s) => s.available.length === 0).map((s) => s.name);
  const pct = names.length ? Math.round((matched.length / names.length) * 100) : 0;

  return { recipe, matched, substitutes, needed, pct, total: names.length };
}

export default function SearchPage() {
  const { recipes, allIngredientNames } = useRecipes();
  const [pantry, setPantry] = useState(readPantry);
  const [input, setInput] = useState("");
  const [tab, setTab] = useState("best");

  useEffect(() => {
    localStorage.setItem(PANTRY_KEY, JSON.stringify(pantry));
  }, [pantry]);

  const options = useMemo(
    () => [...new Set([...allIngredientNames, ...Object.keys(ALTERNATIVES)])].sort(),
    [allIngredientNames]
  );

  const quickAdd = useMemo(() => {
    const counts = new Map();
    recipes.forEach((r) =>
      r.ingredients.forEach((i) => counts.set(i.name, (counts.get(i.name) ?? 0) + 1))
    );
    return [...counts.entries()]
      .filter(([name]) => !pantry.includes(name))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name]) => name);
  }, [recipes, pantry]);

  const results = useMemo(() => {
    if (pantry.length === 0) return [];
    const all = recipes.map((r) => analyze(r, pantry));

    if (tab === "can") {
      return all.filter((a) => a.matched.length > 0 && a.needed.length === 0);
    }
    if (tab === "any") {
      return all.filter((a) => a.matched.length > 0).sort((a, b) => b.pct - a.pct);
    }
    return all
      .filter((a) => a.matched.length > 0)
      .sort((a, b) => a.needed.length - b.needed.length || b.pct - a.pct);
  }, [recipes, pantry, tab]);

  function addItem(raw) {
    const name = raw.trim().toLowerCase();
    if (name && !pantry.includes(name)) setPantry((p) => [...p, name]);
    setInput("");
  }

  function removeItem(name) {
    setPantry((p) => p.filter((x) => x !== name));
  }

  function handleKeyDown(e) {
    if (e.key === "Enter") {
      e.preventDefault();
      addItem(input);
    } else if (e.key === "Backspace" && !input && pantry.length) {
      removeItem(pantry[pantry.length - 1]);
    }
  }

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700 dark:text-teal-300">Smart search</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Ingredient finder</h1>
        <p className="mt-2 text-stone-500 dark:text-stone-400">
          Add ingredients to your pantry. See how well each recipe matches, what is missing, and possible substitutes.
        </p>
      </header>

      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Package className="h-5 w-5 text-teal-700 dark:text-teal-300" />
            My pantry
          </h2>
          {pantry.length > 0 && (
            <Button variant="secondary" size="sm" onClick={() => setPantry([])}>
              <Trash2 className="h-4 w-4" />
              Clear all
            </Button>
          )}
        </div>

        <div className="flex min-h-[3.25rem] flex-wrap items-center gap-2 rounded-2xl border border-stone-300 bg-stone-50 p-2 transition focus-within:border-teal-500 focus-within:ring-4 focus-within:ring-teal-500/15 dark:border-stone-700 dark:bg-stone-950">
          {pantry.map((name) => (
            <span
              key={name}
              className="inline-flex items-center gap-1.5 rounded-full bg-teal-600 py-1 pl-3 pr-1.5 text-sm font-semibold capitalize text-white shadow-sm"
            >
              {name}
              <button
                type="button"
                onClick={() => removeItem(name)}
                aria-label={`Remove ${name}`}
                className="grid h-5 w-5 place-items-center rounded-full bg-white/20 transition hover:bg-white/35"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          <input
            list="pantry-options"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={pantry.length ? "add another ingredient..." : "egg, flour... (press Enter)"}
            className="min-w-[10rem] flex-1 bg-transparent px-2 py-1.5 text-sm outline-none placeholder:text-stone-400"
          />
          <datalist id="pantry-options">
            {options.map((o) => (
              <option key={o} value={o} />
            ))}
          </datalist>
        </div>

        {quickAdd.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-stone-500 dark:text-stone-400">Quick add:</span>
            {quickAdd.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => addItem(name)}
                className="inline-flex items-center gap-1 rounded-full border border-stone-300 px-3 py-1 text-sm font-medium capitalize transition hover:border-teal-600 hover:text-teal-700 dark:border-stone-700 dark:hover:text-teal-300"
              >
                <Plus className="h-3.5 w-3.5" />
                {name}
              </button>
            ))}
          </div>
        )}
      </Card>

      {pantry.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-12 text-center dark:border-stone-700 dark:bg-stone-900">
          <Package className="mx-auto h-10 w-10 text-stone-400" />
          <p className="mt-3 font-semibold">Add some ingredients to your pantry first</p>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">Your pantry is saved in this browser.</p>
        </div>
      ) : (
        <section className="space-y-5">
          <div className="inline-flex flex-wrap rounded-full bg-stone-100 p-1 dark:bg-stone-800">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                aria-pressed={tab === t.key}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                  tab === t.key
                    ? "bg-white text-teal-700 shadow-sm dark:bg-stone-700 dark:text-teal-300"
                    : "text-stone-500 hover:text-stone-800 dark:hover:text-stone-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {results.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-10 text-center dark:border-stone-700 dark:bg-stone-900">
              <p className="font-semibold">No recipes in this view</p>
              <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                Try the "Any match" tab, or add more ingredients to your pantry.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {results.map((a) => {
                const { recipe } = a;
                return (
                  <li
                    key={recipe.id}
                    className="flex gap-4 rounded-2xl border border-stone-200/80 bg-white p-4 shadow-card transition hover:shadow-lg dark:border-stone-800 dark:bg-stone-900"
                  >
                    <RecipeImage
                      src={recipe.image}
                      id={recipe.id}
                      category={recipe.category}
                      alt=""
                      iconSize="h-7 w-7"
                      className="h-20 w-24 shrink-0 rounded-xl"
                    />

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <Link
                          to={`/recipe/${recipe.id}`}
                          className="truncate font-bold hover:text-teal-700 dark:hover:text-teal-300"
                        >
                          {recipe.title}
                        </Link>
                        <Badge tone="teal">{a.matched.length}/{a.total} match</Badge>
                      </div>

                      <div className="h-1.5 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-all duration-500"
                          style={{ width: `${a.pct}%` }}
                        />
                      </div>

                      {a.needed.length === 0 ? (
                        <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                          <Check className="h-4 w-4" />
                          You can cook this now
                        </p>
                      ) : (
                        <p className="truncate text-sm text-stone-500 dark:text-stone-400">
                          Still needed: {a.needed.join(", ")}
                        </p>
                      )}

                      {a.substitutes.map((s) =>
                        s.available.length > 0 ? (
                          <p key={s.name} className="flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300">
                            <Check className="h-3.5 w-3.5" />
                            Use {s.available.join(", ")} instead of {s.name}
                          </p>
                        ) : s.options.length > 0 ? (
                          <p key={s.name} className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300">
                            <Lightbulb className="h-3.5 w-3.5" />
                            Try {s.options.join(", ")} instead of {s.name}
                          </p>
                        ) : null
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

