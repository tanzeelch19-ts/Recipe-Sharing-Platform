import { useState } from "react";
import { CalendarPlus } from "lucide-react";
import { useMealPlan } from "../context/MealPlanContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { MEALS, toISODate } from "../lib/mealPlan.js";
import { Button, Card, Field, inputClass } from "./ui.jsx";

// Recipe page se seedha planner mein ek din aur meal ke liye add karein
export default function AddToPlanner({ recipe }) {
  const { setSlot } = useMealPlan();
  const toast = useToast();
  const [date, setDate] = useState(toISODate(new Date()));
  const [meal, setMeal] = useState("dinner");

  function handleAdd() {
    if (!date) return;
    setSlot(date, meal, recipe.id);
    const label = MEALS.find((m) => m.key === meal)?.label ?? meal;
    toast(`${recipe.title} added to ${label}`);
  }

  return (
    <Card className="space-y-5 print:hidden">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <CalendarPlus className="h-5 w-5 text-teal-700 dark:text-teal-300" />
          Add to planner
        </h2>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          Pick a day and meal. For a repeating schedule, use the rule builder on the planner page.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Field label="Date">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Meal">
          <select value={meal} onChange={(e) => setMeal(e.target.value)} className={inputClass}>
            {MEALS.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </select>
        </Field>
        <Button variant="primary" onClick={handleAdd}>
          <CalendarPlus className="h-4 w-4" />
          Add
        </Button>
      </div>
    </Card>
  );
}
