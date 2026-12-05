// Per 100 g values (taqreeban, USDA ke qareeb). fiber aur sugar grams mein hain.
export const NUTRITION = {
  egg: { kcal: 143, protein: 12.6, carbs: 0.7, fat: 9.5, fiber: 0, sugar: 0.4, gramsPerPiece: 50 },
  flour: { kcal: 364, protein: 10.3, carbs: 76, fat: 1, fiber: 2.7, sugar: 0.3 },
  milk: { kcal: 61, protein: 3.2, carbs: 4.8, fat: 3.3, fiber: 0, sugar: 5 },
  yogurt: { kcal: 61, protein: 3.5, carbs: 4.7, fat: 3.3, fiber: 0, sugar: 4.7 },
  butter: { kcal: 717, protein: 0.9, carbs: 0.1, fat: 81, fiber: 0, sugar: 0.1 },
  ghee: { kcal: 876, protein: 0, carbs: 0, fat: 99.5, fiber: 0, sugar: 0 },
  oil: { kcal: 884, protein: 0, carbs: 0, fat: 100, fiber: 0, sugar: 0 },
  sugar: { kcal: 387, protein: 0, carbs: 100, fat: 0, fiber: 0, sugar: 100 },
  honey: { kcal: 304, protein: 0.3, carbs: 82, fat: 0, fiber: 0.2, sugar: 82 },
  salt: { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0 },
  rice: { kcal: 130, protein: 2.7, carbs: 28, fat: 0.3, fiber: 0.4, sugar: 0.1 },
  spaghetti: { kcal: 371, protein: 13, carbs: 75, fat: 1.5, fiber: 3.2, sugar: 2.7 },
  chicken: { kcal: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0, sugar: 0 },
  potato: { kcal: 77, protein: 2, carbs: 17, fat: 0.1, fiber: 2.2, sugar: 0.8, gramsPerPiece: 170 },
  onion: { kcal: 40, protein: 1.1, carbs: 9.3, fat: 0.1, fiber: 1.7, sugar: 4.2, gramsPerPiece: 110 },
  tomato: { kcal: 18, protein: 0.9, carbs: 3.9, fat: 0.2, fiber: 1.2, sugar: 2.6, gramsPerPiece: 120 },
  "green chilli": { kcal: 40, protein: 2, carbs: 9.5, fat: 0.2, fiber: 1.5, sugar: 4.9, gramsPerPiece: 5 },
  garlic: { kcal: 149, protein: 6.4, carbs: 33, fat: 0.5, fiber: 2.1, sugar: 1, gramsPerPiece: 3 },
  ginger: { kcal: 80, protein: 1.8, carbs: 18, fat: 0.8, fiber: 2, sugar: 1.7 },
  mango: { kcal: 60, protein: 0.8, carbs: 15, fat: 0.4, fiber: 1.6, sugar: 13.7, gramsPerPiece: 200 },
  banana: { kcal: 89, protein: 1.1, carbs: 23, fat: 0.3, fiber: 2.6, sugar: 12.2, gramsPerPiece: 120 },
  lemon: { kcal: 29, protein: 1.1, carbs: 9.3, fat: 0.3, fiber: 2.8, sugar: 2.5, gramsPerPiece: 60 },
  cheese: { kcal: 402, protein: 25, carbs: 1.3, fat: 33, fiber: 0, sugar: 0.5 },
  spinach: { kcal: 23, protein: 2.9, carbs: 3.6, fat: 0.4, fiber: 2.2, sugar: 0.4 },
  lentil: { kcal: 116, protein: 9, carbs: 20, fat: 0.4, fiber: 7.9, sugar: 1.8 },
  chickpeas: { kcal: 164, protein: 8.9, carbs: 27.4, fat: 2.6, fiber: 7.6, sugar: 4.8 },
  "cocoa powder": { kcal: 228, protein: 19.6, carbs: 58, fat: 13.7, fiber: 37, sugar: 1.8 },
  bread: { kcal: 265, protein: 9, carbs: 49, fat: 3.2, fiber: 2.7, sugar: 5.7, gramsPerPiece: 30 },
};

export const UNIT_OPTIONS = ["g", "kg", "ml", "l", "cup", "tbsp", "tsp", "piece"];

// Roz ki tajweez (adult ke liye, taqreeban). Sugar ke liye limit hai.
export const DAILY_VALUES = { kcal: 2000, protein: 50, carbs: 275, fat: 78, fiber: 28, sugar: 50 };

const UNIT_GRAMS = { g: 1, kg: 1000, ml: 1, l: 1000, cup: 240, tbsp: 15, tsp: 5 };
const DEFAULT_PIECE_GRAMS = 100;
export const MACROS = ["kcal", "protein", "carbs", "fat", "fiber", "sugar"];

export const emptyTotals = () => ({ kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, grams: 0 });

export function getFood(name) {
  return Object.hasOwn(NUTRITION, name) ? NUTRITION[name] : null;
}

// Quantity + unit ko grams mein badalta hai. Samajh na aaye to null.
export function toGrams(name, quantity, unit) {
  const u = String(unit ?? "").trim().toLowerCase();
  const q = Number(quantity) || 0;

  if (u === "piece" || u === "pc" || u === "pcs") {
    return q * (getFood(name)?.gramsPerPiece ?? DEFAULT_PIECE_GRAMS);
  }
  if (Object.hasOwn(UNIT_GRAMS, u)) {
    return q * UNIT_GRAMS[u];
  }
  return null;
}

export function addTotals(a, b) {
  const out = emptyTotals();
  for (const k of Object.keys(out)) out[k] = (a[k] ?? 0) + (b[k] ?? 0);
  return out;
}

export function scaleTotals(t, factor) {
  const out = emptyTotals();
  for (const k of Object.keys(out)) out[k] = (t[k] ?? 0) * factor;
  return out;
}

// Poori ingredients list ka total. servings se per-serving bhi milta hai.
export function calcNutrition(ingredients, servings = 1) {
  const total = emptyTotals();
  const rows = [];
  const skipped = [];

  for (const ing of ingredients) {
    const food = getFood(ing.name);
    const grams = toGrams(ing.name, ing.quantity, ing.unit);

    if (!food || grams === null) {
      skipped.push(ing.name);
      continue;
    }

    const factor = grams / 100;
    const row = { name: ing.name, grams };
    for (const m of MACROS) {
      row[m] = (food[m] ?? 0) * factor;
      total[m] += row[m];
    }
    total.grams += grams;
    rows.push(row);
  }

  const n = Math.max(1, Number(servings) || 1);
  return { total, perServing: scaleTotals(total, 1 / n), rows, skipped };
}

// Calories ka protein, carbs aur fat mein percentage (4, 4, 9 kcal per gram)
export function macroSplit(t) {
  const p = (t.protein ?? 0) * 4;
  const c = (t.carbs ?? 0) * 4;
  const f = (t.fat ?? 0) * 9;
  const sum = p + c + f;
  if (!sum) return { protein: 0, carbs: 0, fat: 0 };
  return {
    protein: Math.round((p / sum) * 100),
    carbs: Math.round((c / sum) * 100),
    fat: Math.round((f / sum) * 100),
  };
}

export function dvPercent(value, key) {
  return Math.round(((value ?? 0) / DAILY_VALUES[key]) * 100);
}

export const fmt = (n, digits = 0) => Number(n || 0).toFixed(digits);
