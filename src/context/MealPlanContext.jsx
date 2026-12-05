import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useRecipes } from "./RecipeContext.jsx";
import { seedRecipes } from "../data/seedRecipes.js";
import { moreRecipes } from "../data/moreRecipes.js";
import { extraRecipes } from "../data/extraRecipes.js";

const PLAN_KEY = "recipe-app-meal-plan-v1";
const RULES_KEY = "recipehub-meal-rules-v2";
const OLD_RULES_KEY = "recipehub-meal-rules";

// Purani sample ids (seed-*) ka title. Server par recipe ki id alag hai, is liye title se match hota hai.
const SEED_TITLE = Object.fromEntries(
  [...seedRecipes, ...moreRecipes, ...extraRecipes].map((r) => [r.id, r.title])
);

// Default plan: har din ke teeno meals bhare hue hon
const DEFAULT_RULES = [
  { id: "def-b1", weekdays: [1, 3, 5], meal: "breakfast", recipeId: "seed-omelette" },
  { id: "def-b2", weekdays: [2, 4, 6], meal: "breakfast", recipeId: "seed-pancakes" },
  { id: "def-b3", weekdays: [0], meal: "breakfast", recipeId: "seed-aloo-paratha" },
  { id: "def-l1", weekdays: [1, 2, 3, 4, 5], meal: "lunch", recipeId: "seed-dal-tadka" },
  { id: "def-l2", weekdays: [6, 0], meal: "lunch", recipeId: "seed-biryani" },
  { id: "def-d1", weekdays: [1, 3, 5], meal: "dinner", recipeId: "seed-karahi" },
  { id: "def-d2", weekdays: [2, 4], meal: "dinner", recipeId: "seed-spaghetti" },
  { id: "def-d3", weekdays: [6, 0], meal: "dinner", recipeId: "seed-dal-tadka" },
];

const MealPlanContext = createContext(null);

function readJSON(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function loadRules() {
  const current = readJSON(RULES_KEY);
  if (current) return current;
  const legacy = readJSON(OLD_RULES_KEY) ?? [];
  return [...DEFAULT_RULES, ...legacy];
}

// "YYYY-MM-DD" se din nikalta hai: 0 = Sunday, 6 = Saturday
export function weekdayOf(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).getDay();
}

// Stored id ko server ki recipe id mein badalta hai (purani sample id ho to title se)
function toServerId(storedId, recipes) {
  if (!storedId) return null;
  if (recipes.some((r) => r.id === storedId)) return storedId;
  const title = SEED_TITLE[storedId];
  if (!title) return null;
  return recipes.find((r) => r.title === title)?.id ?? null;
}

export function MealPlanProvider({ children }) {
  const { recipes } = useRecipes();
  const [plan, setPlan] = useState(() => readJSON(PLAN_KEY) ?? []);
  const [rules, setRules] = useState(loadRules);

  useEffect(() => {
    localStorage.setItem(PLAN_KEY, JSON.stringify(plan));
  }, [plan]);

  useEffect(() => {
    localStorage.setItem(RULES_KEY, JSON.stringify(rules));
  }, [rules]);

  // Slot ka asal recipe: pehle manual entry, phir rule (aakhri rule sab se upar)
  function resolve(date, meal) {
    const manual = plan.find((e) => e.date === date && e.meal === meal);
    const manualId = toServerId(manual?.recipeId, recipes);
    if (manualId) return { recipeId: manualId, source: "manual" };

    const wd = weekdayOf(date);
    const rule = [...rules]
      .reverse()
      .find((r) => r.meal === meal && r.weekdays.includes(wd) && toServerId(r.recipeId, recipes));
    if (rule) return { recipeId: toServerId(rule.recipeId, recipes), source: "rule" };

    return { recipeId: "", source: "none" };
  }

  function setSlot(date, meal, recipeId) {
    if (!recipeId) {
      resetSlot(date, meal);
      return;
    }
    setPlan((prev) => [...prev.filter((e) => !(e.date === date && e.meal === meal)), { date, meal, recipeId }]);
  }

  function resetSlot(date, meal) {
    setPlan((prev) => prev.filter((e) => !(e.date === date && e.meal === meal)));
  }

  function addRule({ weekdays, meal, recipeId }) {
    setRules((prev) => [
      ...prev,
      { id: crypto.randomUUID(), weekdays: [...weekdays].sort((a, b) => a - b), meal, recipeId },
    ]);
  }

  function removeRule(id) {
    setRules((prev) => prev.filter((r) => r.id !== id));
  }

  // Sirf manual entries copy hoti hain. Rules har hafte khud chalte hain.
  function copyWeek(sourceDates, targetDates) {
    setPlan((prev) => {
      const map = new Map(sourceDates.map((d, i) => [d, targetDates[i]]));
      const targetSet = new Set(targetDates);
      const copies = prev
        .filter((e) => map.has(e.date))
        .map((e) => ({ date: map.get(e.date), meal: e.meal, recipeId: e.recipeId }));
      return [...prev.filter((e) => !targetSet.has(e.date)), ...copies];
    });
  }

  const value = useMemo(
    () => ({ plan, rules, resolve, setSlot, resetSlot, addRule, removeRule, copyWeek }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [plan, rules, recipes]
  );

  return <MealPlanContext.Provider value={value}>{children}</MealPlanContext.Provider>;
}

export function useMealPlan() {
  const ctx = useContext(MealPlanContext);
  if (!ctx) throw new Error("useMealPlan must be used inside MealPlanProvider");
  return ctx;
}
