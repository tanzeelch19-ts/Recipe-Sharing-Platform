export const MEALS = [
  { key: "breakfast", label: "Breakfast" },
  { key: "lunch", label: "Lunch" },
  { key: "dinner", label: "Dinner" },
];

// Date ko "YYYY-MM-DD" banata hai (local time, toISOString UTC mein din badal sakta hai)
export function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// Hafta Monday se shuru. offset 0 = is hafta, -1 = pichla, 1 = agla
export function getWeekDays(offset = 0) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const sinceMonday = (today.getDay() + 6) % 7;
  const monday = new Date(today);
  monday.setDate(today.getDate() - sinceMonday + offset * 7);

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
}

export function formatRange(days) {
  const f = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return `${f(days[0])} - ${f(days[6])}`;
}

// Plan ki entries ko recipes ke ingredients se jod kar ek list banata hai.
// Same ingredient + unit ki quantities jama ho jati hain.
export function buildShoppingList(plan, recipes) {
  const byId = new Map(recipes.map((r) => [r.id, r]));
  const totals = new Map();

  for (const entry of plan) {
    const recipe = byId.get(entry.recipeId);
    if (!recipe) continue;

    for (const ing of recipe.ingredients) {
      const key = `${ing.name}|${ing.unit}`;
      const prev = totals.get(key) ?? { name: ing.name, unit: ing.unit, quantity: 0 };
      prev.quantity += Number(ing.quantity) || 0;
      totals.set(key, prev);
    }
  }

  return [...totals.values()]
    .map((item) => ({ ...item, quantity: Number(item.quantity.toFixed(2)) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function shoppingListText(items, rangeLabel) {
  const lines = items.map((i) =>
    [`[ ]`, String(i.quantity), i.unit, i.name].filter(Boolean).join(" ")
  );
  return [`Shopping list (${rangeLabel})`, "", ...lines].join("\n");
}

export function downloadText(filename, text) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

