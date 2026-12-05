import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Utensils } from "lucide-react";
import { useRecipes } from "../context/RecipeContext.jsx";
import IngredientAutocomplete from "../components/IngredientAutocomplete.jsx";
import { MacroBar, MacroLegend } from "../components/MacroBar.jsx";
import { ButtonLink, Card, EmptyState, PageHeader, inputClass } from "../components/ui.jsx";
import {
  NUTRITION,
  UNIT_OPTIONS,
  calcNutrition,
  dvPercent,
  fmt,
  getFood,
  macroSplit,
  toGrams,
} from "../lib/nutrition.js";

const NUTRIENTS = [
  { key: "kcal", label: "Calories", unit: "kcal" },
  { key: "protein", label: "Protein", unit: "g" },
  { key: "carbs", label: "Carbohydrates", unit: "g" },
  { key: "fat", label: "Fat", unit: "g" },
  { key: "fiber", label: "Fiber", unit: "g" },
  { key: "sugar", label: "Sugar", unit: "g" },
];

function NutrientRow({ label, value, unit, nutrientKey }) {
  const pct = dvPercent(value, nutrientKey);
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums">
          <strong>{fmt(value, unit === "g" ? 1 : 0)}</strong> {unit}
          <span className="ml-2 text-xs text-stone-500 dark:text-stone-400">{pct}% DV</span>
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
        <div className="h-full rounded-full bg-teal-600 transition-all duration-500" style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
    </div>
  );
}

function IngredientLookup() {
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("100");
  const [unit, setUnit] = useState("g");

  const key = name.trim().toLowerCase();
  const food = getFood(key);
  const grams = toGrams(key, quantity, unit);
  const ready = Boolean(food) && grams !== null;
  const factor = ready ? grams / 100 : 0;
  const values = ready
    ? Object.fromEntries(NUTRIENTS.map((n) => [n.key, (food[n.key] ?? 0) * factor]))
    : null;

  return (
    <Card className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">Ingredient lookup</h2>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          Enter an ingredient and quantity to see the full nutrition breakdown.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1.6fr_1fr_1fr]">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-stone-700 dark:text-stone-300">Ingredient</span>
          <IngredientAutocomplete
            value={name}
            onChange={setName}
            options={Object.keys(NUTRITION)}
            placeholder="egg, flour..."
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-stone-700 dark:text-stone-300">Quantity</span>
          <input
            type="number"
            min="0"
            step="any"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-stone-700 dark:text-stone-300">Unit</span>
          <select value={unit} onChange={(e) => setUnit(e.target.value)} className={inputClass}>
            {UNIT_OPTIONS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </label>
      </div>

      {!key && (
        <p className="rounded-xl bg-stone-100 p-4 text-sm text-stone-600 dark:bg-stone-800 dark:text-stone-300">
          Type an ingredient name.
        </p>
      )}
      {key && !food && (
        <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
          "{key}" has no nutrition data yet. Pick one from the suggestions.
        </p>
      )}
      {food && grams === null && (
        <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
          This unit is not supported for this ingredient. Choose g, ml, cup, tbsp, tsp or piece.
        </p>
      )}

      {ready && (
        <div className="grid gap-6 md:grid-cols-[1fr_1.4fr]">
          <div className="space-y-4 rounded-2xl bg-stone-50 p-6 text-center dark:bg-stone-800">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">Calories</p>
            <p className="text-5xl font-extrabold tabular-nums text-teal-700 dark:text-teal-300">{fmt(values.kcal)}</p>
            <p className="text-xs text-stone-500 dark:text-stone-400">About {fmt(grams)} g</p>
            <MacroBar split={macroSplit(values)} />
            <div className="flex justify-center">
              <MacroLegend />
            </div>
          </div>

          <div className="grid content-center gap-5 sm:grid-cols-2">
            {NUTRIENTS.filter((n) => n.key !== "kcal").map((n) => (
              <NutrientRow key={n.key} label={n.label} value={values[n.key]} unit={n.unit} nutrientKey={n.key} />
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

function RecipeAnalysis() {
  const { recipes } = useRecipes();
  const [params, setParams] = useSearchParams();
  const [people, setPeople] = useState("");

  if (recipes.length === 0) {
    return (
      <EmptyState
        icon={Utensils}
        title="You need a recipe for analysis"
        description="Create a recipe first, then come back to see its breakdown."
        action={<ButtonLink to="/new" variant="primary" size="md">New recipe</ButtonLink>}
      />
    );
  }

  const recipe = recipes.find((r) => r.id === params.get("recipe")) ?? recipes[0];
  const count = Math.max(1, Number(people) || recipe.servings || 1);
  const { total, perServing, rows, skipped } = calcNutrition(recipe.ingredients, count);

  return (
    <div className="space-y-6">
      <Card className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Recipe analysis</h2>
            <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
              The whole recipe and a per-person breakdown.
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label className="block w-full sm:w-60">
              <span className="mb-1.5 block text-sm font-semibold text-stone-700 dark:text-stone-300">Recipe</span>
              <select
                value={recipe.id}
                onChange={(e) => setParams({ recipe: e.target.value })}
                className={inputClass}
              >
                {recipes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="block w-full sm:w-32">
              <span className="mb-1.5 block text-sm font-semibold text-stone-700 dark:text-stone-300">Servings</span>
              <input
                type="number"
                min="1"
                placeholder={String(recipe.servings)}
                value={people}
                onChange={(e) => setPeople(e.target.value)}
                className={inputClass}
              />
            </label>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4 rounded-2xl bg-stone-50 p-5 dark:bg-stone-800">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Whole recipe · {recipe.ingredients.length} ingredients
            </p>
            <p className="text-4xl font-extrabold tabular-nums">
              {fmt(total.kcal)} <span className="text-base font-semibold text-stone-500">kcal</span>
            </p>
            <MacroBar split={macroSplit(total)} />
            <MacroLegend />
          </div>

          <div className="space-y-4 rounded-2xl bg-teal-50 p-5 dark:bg-teal-950">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-300">
              Per person · {count} servings
            </p>
            <p className="text-4xl font-extrabold tabular-nums text-teal-800 dark:text-teal-200">
              {fmt(perServing.kcal)} <span className="text-base font-semibold opacity-70">kcal</span>
            </p>
            <MacroBar split={macroSplit(perServing)} />
            <MacroLegend />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {NUTRIENTS.map((n) => (
            <NutrientRow key={n.key} label={n.label} value={perServing[n.key]} unit={n.unit} nutrientKey={n.key} />
          ))}
        </div>

        <p className="text-xs text-stone-500 dark:text-stone-400">
          DV (daily value) is based on a typical 2000 kcal adult diet. A sugar limit is shown.
        </p>
      </Card>

      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-3xl border border-stone-200/80 bg-white shadow-card dark:border-stone-800 dark:bg-stone-900">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-stone-50 text-xs uppercase tracking-wider text-stone-500 dark:bg-stone-800 dark:text-stone-400">
              <tr>
                {["Ingredient", "Grams", "Kcal", "Protein", "Carbs", "Fat", "Fiber", "Sugar"].map((h, i) => (
                  <th key={h} className={`px-4 py-3 font-semibold ${i === 0 ? "text-left" : "text-right"}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i} className="border-t border-stone-100 dark:border-stone-800">
                  <td className="px-4 py-3 font-medium capitalize">{row.name}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{fmt(row.grams)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{fmt(row.kcal)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{fmt(row.protein, 1)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{fmt(row.carbs, 1)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{fmt(row.fat, 1)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{fmt(row.fiber, 1)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{fmt(row.sugar, 1)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-stone-200 bg-stone-50 font-bold dark:border-stone-700 dark:bg-stone-800">
              <tr>
                <td className="px-4 py-3">Total</td>
                <td className="px-4 py-3 text-right tabular-nums">{fmt(total.grams)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{fmt(total.kcal)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{fmt(total.protein, 1)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{fmt(total.carbs, 1)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{fmt(total.fat, 1)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{fmt(total.fiber, 1)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{fmt(total.sugar, 1)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {skipped.length > 0 && (
        <p className="text-sm text-amber-700 dark:text-amber-300">
          These ingredients could not be calculated (missing data or unit): {skipped.join(", ")}
        </p>
      )}
    </div>
  );
}

export default function NutritionPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Nutrition"
        title="Nutrition calculator"
        description="Values are per 100 g. These are approximate and are not medical advice."
      />
      <IngredientLookup />
      <RecipeAnalysis />
    </div>
  );
}



