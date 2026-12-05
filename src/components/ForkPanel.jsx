import { Link } from "react-router-dom";
import { Badge, Card } from "./ui.jsx";
import { diffIngredients } from "../lib/diff.js";

const line = (ing) => `${ing.quantity} ${ing.unit} ${ing.name}`;

function ChangesCard({ recipe, parent }) {
  const { added, removed, changed, stepsChanged } = diffIngredients(parent, recipe);
  const total = added.length + removed.length + changed.length;

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Changes from fork</h2>
        <Badge tone="pink">vs {parent.title}</Badge>
      </div>

      {total === 0 && !stepsChanged ? (
        <p className="text-sm text-stone-500 dark:text-stone-400">No ingredient changes.</p>
      ) : (
        <ul className="space-y-2 text-sm">
          {added.map((ing) => (
            <li
              key={`add-${ing.name}`}
              className="flex gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
            >
              <span className="font-bold">+</span> {line(ing)}
            </li>
          ))}
          {removed.map((ing) => (
            <li
              key={`rem-${ing.name}`}
              className="flex gap-2 rounded-xl bg-rose-50 px-3 py-2 text-rose-800 line-through dark:bg-rose-950 dark:text-rose-200"
            >
              <span className="font-bold no-underline">−</span> {line(ing)}
            </li>
          ))}
          {changed.map((c) => (
            <li
              key={`chg-${c.name}`}
              className="flex flex-wrap gap-2 rounded-xl bg-amber-50 px-3 py-2 text-amber-800 dark:bg-amber-950 dark:text-amber-200"
            >
              <span className="font-bold">~</span>
              <span className="capitalize">{c.name}:</span>
              <span className="line-through opacity-70">{line(c.from)}</span>
              <span>→ {line(c.to)}</span>
            </li>
          ))}
        </ul>
      )}

      {stepsChanged && (
        <p className="text-xs font-medium text-stone-500 dark:text-stone-400">Steps were changed too.</p>
      )}
    </Card>
  );
}

function ForksCard({ forks }) {
  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Forks of this recipe</h2>
        <Badge tone="violet">{forks.length}</Badge>
      </div>

      <ul className="divide-y divide-stone-100 dark:divide-stone-800">
        {forks.map((f) => (
          <li key={f.id}>
            <Link
              to={`/recipe/${f.id}`}
              className="flex items-center justify-between gap-3 py-3 transition hover:text-teal-700 dark:hover:text-teal-300"
            >
              <span className="font-semibold">{f.title}</span>
              <span className="text-xs text-stone-500 dark:text-stone-400">by {f.author}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default function ForkPanel({ recipe, parent, forks }) {
  if (!parent && forks.length === 0) return null;

  return (
    <section className="grid gap-6 md:grid-cols-2">
      {parent && <ChangesCard recipe={recipe} parent={parent} />}
      {forks.length > 0 && <ForksCard forks={forks} />}
    </section>
  );
}

