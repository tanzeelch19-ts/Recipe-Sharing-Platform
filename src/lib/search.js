// Full-text search (Postgres ts_rank jaisa): har field ka weight alag hai.
// Title sab se zyada, phir ingredients, description, aur steps.
const FIELD_WEIGHTS = { title: 1, ingredients: 0.6, description: 0.3, steps: 0.1 };
const PREFIX_FACTOR = 0.7;
const STOPWORDS = new Set([
  "aur", "ka", "ki", "ke", "se", "me", "mein", "ya",
  "the", "a", "an", "and", "or", "with", "for", "of", "to",
]);

// Text ko chhote lafzon (tokens) mein todta hai. Accents hata deta hai.
export function tokenize(text) {
  return String(text ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

// Query se stopwords hatata hai, lekin agar sab stopwords hon to wapas le leta hai
export function queryTokens(query) {
  const all = tokenize(query);
  const meaningful = all.filter((t) => !STOPWORDS.has(t));
  return meaningful.length ? meaningful : all;
}

function buildIndex(recipe) {
  return {
    title: tokenize(recipe.title),
    ingredients: tokenize(recipe.ingredients.map((i) => i.name).join(" ")),
    description: tokenize(recipe.description),
    steps: tokenize(recipe.steps.join(" ")),
  };
}

// Har query lafz ke liye sab se achha match dhoondta hai. Koi lafz na mile to 0.
function scoreRecipe(index, tokens) {
  let score = 0;

  for (const qt of tokens) {
    let best = 0;

    for (const [field, words] of Object.entries(index)) {
      const weight = FIELD_WEIGHTS[field];
      for (const w of words) {
        const exact = w === qt;
        const prefix = !exact && qt.length >= 2 && w.startsWith(qt);
        if (!exact && !prefix) continue;
        const value = exact ? weight : weight * PREFIX_FACTOR;
        if (value > best) best = value;
      }
    }

    if (best === 0) return 0; // AND logic: sab lafz kahin na kahin hone chahiye
    score += best;
  }
  return score;
}

// Recipes ko relevance ke hisaab se sort karke deta hai
export function searchRecipes(recipes, query) {
  const tokens = queryTokens(query);
  if (tokens.length === 0) return recipes.map((recipe) => ({ recipe, score: 0 }));

  return recipes
    .map((recipe) => ({ recipe, score: scoreRecipe(buildIndex(recipe), tokens) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
}
