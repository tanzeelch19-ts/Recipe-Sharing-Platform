import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "./AuthContext.jsx";
import { useRecipes } from "./RecipeContext.jsx";
import { seedRecipes } from "../data/seedRecipes.js";
import { moreRecipes } from "../data/moreRecipes.js";
import { extraRecipes } from "../data/extraRecipes.js";

// Har account ka apna plan aur rules. Logged-out log ka alag "guest" scope hai.
const PLAN_KEY = "recipehub-plan-v2";
const RULES_KEY = "recipehub-rules-v3";
const LEGACY_PLAN_KEY = "recipe-app-meal-plan-v1";
const LEGACY_RULES_KEY = "recipehub-meal-rules";

const planKey = (scope) => `${PLAN_KEY}:${scope}`;
const rulesKey = (scope) => `${RULES_KEY}:${scope}`;

const SEED_TITLE = Object.fromEntries(
  [...seedRecipes, ...moreRecipes, ...extraRecipes].map((r) => [r.id, r.title])
);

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

export function weekdayOf(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).getDay();
}

// Scope ka data. Guest ko purana (legacy) data mil sakta hai, account ko nahi.
function loadFor(scope) {
  const isGuest = scope === "guest";
  const plan = readJSON(planKey(scope)) ?? (isGuest ? readJSON(LEGACY_PLAN_KEY) ?? [] : []);
  const stored = readJSON(rulesKey(scope));
  const legacy = isGuest ? readJSON(LEGACY_RULES_KEY) ?? [] : [];
  const rules = stored ?? [...DEFAULT_RULES, ...legacy];
  return { plan, rules };
}

function toServerId(storedId, recipes) {
  if (!storedId) return null;
  if (recipes.some((r) => r.id === storedId)) return storedId;
  const title = SEED_TITLE[storedId];
  if (!title) return null;
  return recipes.find((r) => r.title === title)?.id ?? null;
}

export function MealPlanProvider({ children }) {
  const { user } = useAuth();
  const { recipes } = useRecipes();
  const scope = user?.id ?? "guest";

  const [store, setStore] = useState(() => ({ scope, ...loadFor(scope) }));

  // Account badle to usi account ka data load ho
  let active = store;
  if (store.scope !== scope) {
    active = { scope, ...loadFor(scope) };
    setStore(active);
  }
  const { plan, rules } = active;

  // store.scope hamesha usi data ka scope hota hai, is liye galat key par save nahi hota
  useEffect(() => {
    localStorage.setItem(planKey(store.scope), JSON.stringify(store.plan));
  }, [store.scope, store.plan]);

  useEffect(() => {
    localStorage.setItem(rulesKey(store.scope), JSON.stringify(store.rules));
  }, [store.scope, store.rules]);

  const setPlan = (fn) =>
    setStore((s) => ({ ...s, plan: typeof fn === "function" ? fn(s.plan) : fn }));
  const setRules = (fn) =>
    setStore((s) => ({ ...s, rules: typeof fn === "function" ? fn(s.rules) : fn }));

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

  function resetSlot(date, meal) {
    setPlan((prev) => prev.filter((e) => !(e.date === date && e.meal === meal)));
  }

  function setSlot(date, meal, recipeId) {
    if (!recipeId) {
      resetSlot(date, meal);
      return;
    }
    setPlan((prev) => [...prev.filter((e) => !(e.date === date && e.meal === meal)), { date, meal, recipeId }]);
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
    [plan, rules, recipes, scope]
  );

  return <MealPlanContext.Provider value={value}>{children}</MealPlanContext.Provider>;
}

export function useMealPlan() {
  const ctx = useContext(MealPlanContext);
  if (!ctx) throw new Error("useMealPlan must be used inside MealPlanProvider");
  return ctx;
}
