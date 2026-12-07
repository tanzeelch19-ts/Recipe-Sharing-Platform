import { useConfirm } from "../components/ConfirmDialog.jsx";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Beef,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Droplet,
  Flame,
  LayoutGrid,
  Plus,
  Printer,
  Repeat,
  ShoppingCart,
  Trash2,
  Utensils,
  Wheat,
} from "lucide-react";
import { useRecipes } from "../context/RecipeContext.jsx";
import { useMealPlan } from "../context/MealPlanContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import {
  MEALS,
  buildShoppingList,
  downloadText,
  formatRange,
  getWeekDays,
  shoppingListText,
  toISODate,
} from "../lib/mealPlan.js";
import { downloadPdf, makeShoppingPdf } from "../lib/pdf.js";
import { addTotals, calcNutrition, emptyTotals, fmt, macroSplit } from "../lib/nutrition.js";
import { MacroBar, MacroLegend } from "../components/MacroBar.jsx";
import RecipeImage from "../components/RecipeImage.jsx";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  PageHeader,
  StatCard,
  inputClass,
} from "../components/ui.jsx";

// getDay() ke hisaab se: 0 = Sunday. Hafta Monday se shuru hota hai.
const WEEKDAYS = [
  { value: 1, short: "Mon", long: "Monday" },
  { value: 2, short: "Tue", long: "Tuesday" },
  { value: 3, short: "Wed", long: "Wednesday" },
  { value: 4, short: "Thu", long: "Thursday" },
  { value: 5, short: "Fri", long: "Friday" },
  { value: 6, short: "Sat", long: "Saturday" },
  { value: 0, short: "Sun", long: "Sunday" },
];

const PRESETS = [
  { label: "Wed & Fri", days: [3, 5] },
  { label: "Weekdays", days: [1, 2, 3, 4, 5] },
  { label: "Weekend", days: [6, 0] },
  { label: "Every day", days: [0, 1, 2, 3, 4, 5, 6] },
];

const VIEWS = [
  { key: "week", label: "Week", icon: LayoutGrid },
  { key: "day", label: "Daily", icon: CalendarDays },
];

const parseISO = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const shiftISO = (iso, n) => {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
};
const dayName = (iso) => parseISO(iso).toLocaleDateString("en-GB", { weekday: "long" });
const dayDate = (iso) => parseISO(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const dayFull = (iso) =>
  parseISO(iso).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

function Mini({ label, value }) {
  return (
    <div className="rounded-xl bg-stone-50 p-3 dark:bg-stone-800">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">{label}</p>
      <p className="mt-1 font-bold tabular-nums">{value}</p>
    </div>
  );
}

// Ek meal ka dropdown. Rule se aaya ho to "Rule" badge dikhta hai.
function MealSelect({ iso, slot, recipes, onChange }) {
  const hasManual = slot.source === "manual" || slot.source === "empty";

  return (
    <label className="block">
      <span className="mb-1 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-stone-500">
        {slot.label}
        {slot.source === "rule" && (
          <Badge tone="violet">
            <Repeat className="h-3 w-3" />
            Rule
          </Badge>
        )}
      </span>
      <select
        value={slot.recipeId}
        onChange={(e) => onChange(iso, slot.key, e.target.value)}
        className={inputClass}
      >
        <option value="">— empty —</option>
        {hasManual && <option value="__reset__">↺ Back to rule</option>}
        {recipes.map((r) => (
          <option key={r.id} value={r.id}>
            {r.title}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function MealPlanner() {
  const { recipes } = useRecipes();
  const { plan, rules, resolve, setSlot, resetSlot, addRule, removeRule, copyWeek } = useMealPlan();
  const toast = useToast();
  const confirm = useConfirm();

  const [view, setView] = useState("week");
  const [weekOffset, setWeekOffset] = useState(0);
  const [dayISO, setDayISO] = useState(() => toISODate(new Date()));
  const [checked, setChecked] = useState({});

  const [ruleDays, setRuleDays] = useState([3, 5]);
  const [ruleMeal, setRuleMeal] = useState("lunch");
  const [ruleRecipe, setRuleRecipe] = useState("");
  const [ruleError, setRuleError] = useState("");

  const days = useMemo(() => getWeekDays(weekOffset), [weekOffset]);
  const weekISO = days.map(toISODate);
  const prevISO = useMemo(() => getWeekDays(weekOffset - 1).map(toISODate), [weekOffset]);
  const todayISO = toISODate(new Date());
  const rangeLabel = formatRange(days);

  const recipeById = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes]);

  // Har recipe ka ek serving ka nutrition. Ek meal = ek serving maana gaya hai.
  const perServing = useMemo(() => {
    const map = new Map();
    recipes.forEach((r) => map.set(r.id, calcNutrition(r.ingredients, r.servings).perServing));
    return map;
  }, [recipes]);

  // Ek din ke teeno meals, manual ya rule ke hisaab se resolved
  function slotsFor(iso) {
    return MEALS.map((meal) => {
      const { recipeId, source } = resolve(iso, meal.key);
      const recipe = recipeById.get(recipeId) ?? null;
      return {
        ...meal,
        recipeId: recipe ? recipe.id : "",
        source: recipe ? source : "none",
        recipe,
      };
    });
  }

  function dayStats(iso) {
    return slotsFor(iso).reduce(
      (acc, s) => (s.recipe ? addTotals(acc, perServing.get(s.recipe.id)) : acc),
      emptyTotals()
    );
  }

  const weekTotal = weekISO.reduce((acc, iso) => addTotals(acc, dayStats(iso)), emptyTotals());
  const weekSplit = macroSplit(weekTotal);
  const plannedDays = weekISO.filter((iso) => dayStats(iso).kcal > 0).length;
  const avgKcal = plannedDays ? weekTotal.kcal / plannedDays : 0;

  const weekEntries = weekISO.flatMap((iso) =>
    slotsFor(iso)
      .filter((s) => s.recipe)
      .map((s) => ({ date: iso, meal: s.key, recipeId: s.recipe.id }))
  );
  const items = buildShoppingList(weekEntries, recipes);

  const prevCount = plan.filter((e) => prevISO.includes(e.date) && e.recipeId && recipeById.has(e.recipeId)).length;

  function handleSlotChange(iso, meal, value) {
    if (value === "__reset__") {
      resetSlot(iso, meal);
      toast("Reverted to rule", "info");
      return;
    }
    setSlot(iso, meal, value);
  }

  function toggleRuleDay(value) {
    setRuleDays((prev) => (prev.includes(value) ? prev.filter((d) => d !== value) : [...prev, value]));
  }

  function handleAddRule() {
    if (ruleDays.length === 0) {
      setRuleError("Choose at least one day.");
      return;
    }
    if (!ruleRecipe) {
      setRuleError("Choose a recipe.");
      return;
    }
    setRuleError("");
    addRule({ weekdays: ruleDays, meal: ruleMeal, recipeId: ruleRecipe });
    setRuleRecipe("");
    toast("Rule added. It will repeat every week.");
  }

  async function copyPrevious() {
    if (prevCount === 0) return;
    if (await confirm("Copy last week manual meals to this week? This week manual meals will be replaced.")) {
      copyWeek(prevISO, weekISO);
      toast("Last week plan copied");
    }
  }

  function exportText() {
    downloadText(`shopping-list-${weekISO[0]}.txt`, shoppingListText(items, rangeLabel));
  }

  function exportPdf() {
    const pdf = makeShoppingPdf({
      title: "Shopping list",
      subtitle: `Week: ${rangeLabel} | ${weekEntries.length} meals planned`,
      items,
    });
    downloadPdf(`shopping-list-${weekISO[0]}.pdf`, pdf);
  }

  const dayT = dayStats(dayISO);
  const daySlots = slotsFor(dayISO);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Meal planner"
        title="Planner"
        description={view === "week" ? rangeLabel : dayFull(dayISO)}
        actions={
          <>
            <div className="inline-flex rounded-full bg-stone-100 p-1 dark:bg-stone-800">
              {VIEWS.map((v) => {
                const Icon = v.icon;
                const on = view === v.key;
                return (
                  <button
                    key={v.key}
                    type="button"
                    onClick={() => setView(v.key)}
                    aria-pressed={on}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                      on
                        ? "bg-white text-teal-700 shadow-sm dark:bg-stone-700 dark:text-teal-300"
                        : "text-stone-500 dark:text-stone-400"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {v.label}
                  </button>
                );
              })}
            </div>

            {view === "week" && (
              <>
                <Button variant="secondary" size="sm" onClick={() => setWeekOffset((o) => o - 1)}>
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                {weekOffset !== 0 && (
                  <Button variant="soft" size="sm" onClick={() => setWeekOffset(0)}>
                    This week
                  </Button>
                )}
                <Button variant="secondary" size="sm" onClick={() => setWeekOffset((o) => o + 1)}>
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </>
            )}
          </>
        }
      />

      {recipes.length === 0 && (
        <EmptyState
          icon={Utensils}
          title="Create a recipe first"
          description="You need recipes before you can plan meals."
          action={<ButtonLink to="/new" variant="primary" size="md">New recipe</ButtonLink>}
        />
      )}

      {/* Recurring schedule: jaise har Wednesday aur Friday lunch */}
      <Card className="space-y-6 print:hidden">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <Repeat className="h-5 w-5 text-teal-700 dark:text-teal-300" />
            Recurring schedule
          </h2>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            Pick a day and meal. The recipe repeats on that day every week. A manual change overrides the rule.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <div className="space-y-4">
            <div>
              <span className="mb-2 block text-sm font-semibold text-stone-700 dark:text-stone-300">Choose days</span>
              <div className="flex flex-wrap gap-2">
                {WEEKDAYS.map((w) => {
                  const on = ruleDays.includes(w.value);
                  return (
                    <button
                      key={w.value}
                      type="button"
                      onClick={() => toggleRuleDay(w.value)}
                      aria-pressed={on}
                      className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
                        on
                          ? "border-teal-600 bg-teal-600 text-white"
                          : "border-stone-300 text-stone-600 hover:border-teal-600 dark:border-stone-700 dark:text-stone-300"
                      }`}
                    >
                      {w.short}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex flex-wrap gap-4">
                {PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setRuleDays(p.days)}
                    className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-stone-700 dark:text-stone-300">Meal</span>
                <select value={ruleMeal} onChange={(e) => setRuleMeal(e.target.value)} className={inputClass}>
                  {MEALS.map((m) => (
                    <option key={m.key} value={m.key}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-stone-700 dark:text-stone-300">Recipe</span>
                <select value={ruleRecipe} onChange={(e) => setRuleRecipe(e.target.value)} className={inputClass}>
                  <option value="">Choose a recipe...</option>
                  {recipes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {ruleError && <p className="text-sm font-medium text-rose-600 dark:text-rose-400">{ruleError}</p>}

            <Button variant="primary" size="md" onClick={handleAddRule}>
              <Plus className="h-4 w-4" />
              Add rule
            </Button>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-stone-500">
              Current rules ({rules.length})
            </h3>
            {rules.length === 0 ? (
              <p className="rounded-2xl bg-stone-50 p-4 text-sm text-stone-500 dark:bg-stone-800 dark:text-stone-400">
                No rules yet. Choose a day and recipe to create your first rule.
              </p>
            ) : (
              <ul className="space-y-2">
                {rules.map((rule) => {
                  const r = recipeById.get(rule.recipeId);
                  const mealLabel = MEALS.find((m) => m.key === rule.meal)?.label;
                  const dayList = WEEKDAYS.filter((w) => rule.weekdays.includes(w.value))
                    .map((w) => w.short)
                    .join(", ");
                  return (
                    <li
                      key={rule.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 px-4 py-3 dark:border-stone-800"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {r ? r.title : "Recipe was deleted"}
                        </p>
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          {dayList} · {mealLabel}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          removeRule(rule.id);
                          toast("Rule removed", "info");
                        }}
                        aria-label="Remove rule"
                        className="shrink-0 text-stone-400 transition hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </Card>

      {view === "week" && (
        <>
          <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-teal-300 bg-teal-50/60 p-4 sm:flex-row sm:items-center sm:justify-between print:hidden dark:border-teal-800 dark:bg-teal-950/40">
            <p className="text-sm text-teal-900 dark:text-teal-200">
              {prevCount > 0
                ? `You can copy ${prevCount} manual meal${prevCount > 1 ? "s" : ""} from last week to this week. Rules repeat on their own.`
                : "No manual plan last week."}
            </p>
            <Button variant="soft" size="sm" onClick={copyPrevious} disabled={prevCount === 0}>
              <Copy className="h-4 w-4" />
              Copy plan from last week
            </Button>
          </div>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 print:hidden">
            <StatCard
              label="Weekly calories"
              value={fmt(weekTotal.kcal)}
              hint={plannedDays ? `Avg ${fmt(avgKcal)} kcal per planned day` : "No meals yet"}
              icon={Flame}
              tone="amber"
            />
            <StatCard label="Protein" value={`${fmt(weekTotal.protein)} g`} icon={Beef} tone="sky" />
            <StatCard label="Carbs" value={`${fmt(weekTotal.carbs)} g`} icon={Wheat} tone="emerald" />
            <StatCard label="Fat" value={`${fmt(weekTotal.fat)} g`} icon={Droplet} tone="rose" />
          </section>

          <Card className="space-y-5 print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold">Weekly nutrition summary</h2>
              <MacroLegend />
            </div>
            <MacroBar split={weekSplit} />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Mini label="Fiber" value={`${fmt(weekTotal.fiber, 1)} g`} />
              <Mini label="Sugar" value={`${fmt(weekTotal.sugar, 1)} g`} />
              <Mini label="Protein share" value={`${weekSplit.protein}%`} />
              <Mini label="Planned days" value={`${plannedDays} / 7`} />
            </div>
          </Card>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 print:hidden">
            {days.map((day, i) => {
              const iso = weekISO[i];
              const t = dayStats(iso);
              const isToday = iso === todayISO;
              return (
                <Card key={iso} className={`space-y-4 ${isToday ? "ring-2 ring-teal-500" : ""}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-bold capitalize">{dayName(iso)}</h2>
                      <p className="text-xs font-medium text-stone-500">
                        {dayDate(iso)}
                        {isToday && " · today"}
                      </p>
                    </div>
                    {t.kcal > 0 && <Badge tone="amber">{fmt(t.kcal)} kcal</Badge>}
                  </div>

                  <div className="space-y-3">
                    {slotsFor(iso).map((s) => (
                      <MealSelect key={s.key} iso={iso} slot={s} recipes={recipes} onChange={handleSlotChange} />
                    ))}
                  </div>

                  {t.kcal > 0 && <MacroBar split={macroSplit(t)} />}
                </Card>
              );
            })}
          </section>

          <Card className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 print:hidden">
              <div>
                <h2 className="flex items-center gap-2 text-xl font-bold">
                  <ShoppingCart className="h-5 w-5 text-teal-700 dark:text-teal-300" />
                  Shopping list
                </h2>
                <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                  {rangeLabel} · {weekEntries.length} meal{weekEntries.length !== 1 ? "s" : ""} planned
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={() => window.print()} disabled={items.length === 0}>
                  <Printer className="h-4 w-4" />
                  Print
                </Button>
                <Button variant="secondary" size="sm" onClick={exportText} disabled={items.length === 0}>
                  <Download className="h-4 w-4" />
                  Text
                </Button>
                <Button variant="primary" size="sm" onClick={exportPdf} disabled={items.length === 0}>
                  <Download className="h-4 w-4" />
                  PDF
                </Button>
              </div>
            </div>

            {items.length === 0 ? (
              <p className="rounded-2xl bg-stone-50 p-6 text-center text-sm text-stone-500 dark:bg-stone-800 dark:text-stone-400">
                No meals planned this week. Choose recipes above or create a rule.
              </p>
            ) : (
              <ul className="divide-y divide-stone-100 dark:divide-stone-800">
                {items.map((item) => {
                  const key = `${item.name}|${item.unit}`;
                  const done = !!checked[key];
                  return (
                    <li key={key}>
                      <label className="flex cursor-pointer items-center gap-3 py-3">
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={() => setChecked((c) => ({ ...c, [key]: !c[key] }))}
                          className="h-4 w-4 shrink-0 accent-teal-600 print:hidden"
                        />
                        <span className={`flex-1 capitalize ${done ? "text-stone-400 line-through" : ""}`}>
                          {item.name}
                        </span>
                        <span
                          className={`text-sm font-semibold tabular-nums ${
                            done ? "text-stone-400" : "text-teal-700 dark:text-teal-300"
                          }`}
                        >
                          {item.quantity} {item.unit}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </>
      )}

      {view === "day" && (
        <section className="space-y-6">
          <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700 dark:text-teal-300">
                {dayName(dayISO)}
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight">{dayFull(dayISO)}</h2>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => setDayISO(shiftISO(dayISO, -1))} aria-label="Previous day">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="soft" size="sm" onClick={() => setDayISO(todayISO)}>
                Today
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setDayISO(shiftISO(dayISO, 1))} aria-label="Next day">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </Card>

          <div className="grid gap-5 md:grid-cols-3">
            {daySlots.map((s) => (
              <Card key={s.key} className="flex flex-col gap-4 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-500">{s.label}</span>
                  {s.source === "rule" && (
                    <Badge tone="violet">
                      <Repeat className="h-3 w-3" />
                      Rule
                    </Badge>
                  )}
                </div>

                {s.recipe ? (
                  <Link to={`/recipe/${s.recipe.id}`} className="group block">
                    <RecipeImage
                      src={s.recipe.image}
                      id={s.recipe.id}
                      category={s.recipe.category}
                      alt=""
                      iconSize="h-10 w-10"
                      className="aspect-[4/3] w-full rounded-2xl"
                    />
                    <p className="mt-3 font-bold leading-snug group-hover:text-teal-700 dark:group-hover:text-teal-300">
                      {s.recipe.title}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
                      <Clock className="h-3.5 w-3.5" />
                      {s.recipe.prepTime + s.recipe.cookTime} min · {fmt(perServing.get(s.recipe.id)?.kcal)} kcal / serving
                    </p>
                  </Link>
                ) : (
                  <div className="grid aspect-[4/3] place-items-center rounded-2xl border border-dashed border-stone-300 text-sm text-stone-400 dark:border-stone-700">
                    No meal
                  </div>
                )}

                <MealSelect iso={dayISO} slot={s} recipes={recipes} onChange={handleSlotChange} />
              </Card>
            ))}
          </div>

          <Card className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold">Daily nutrition</h2>
              <Badge tone="amber">{fmt(dayT.kcal)} kcal</Badge>
            </div>
            <MacroBar split={macroSplit(dayT)} />
            <MacroLegend />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <Mini label="Protein" value={`${fmt(dayT.protein, 1)} g`} />
              <Mini label="Carbs" value={`${fmt(dayT.carbs, 1)} g`} />
              <Mini label="Fat" value={`${fmt(dayT.fat, 1)} g`} />
              <Mini label="Fiber" value={`${fmt(dayT.fiber, 1)} g`} />
              <Mini label="Sugar" value={`${fmt(dayT.sugar, 1)} g`} />
            </div>
          </Card>
        </section>
      )}
    </div>
  );
}



