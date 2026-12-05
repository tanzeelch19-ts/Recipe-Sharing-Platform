import { Link } from "react-router-dom";
import { Check, FolderPlus, Globe, Lock } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useCollections } from "../context/CollectionContext.jsx";
import { Card } from "./ui.jsx";

export default function CollectionPicker({ recipe }) {
  const { user } = useAuth();
  const { mine, toggleRecipe } = useCollections();

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <FolderPlus className="h-5 w-5 text-teal-700 dark:text-teal-300" />
          Add to collections
        </h2>
        <Link to="/collections" className="text-sm font-semibold text-teal-700 hover:underline dark:text-teal-300">
          Manage
        </Link>
      </div>

      {!user ? (
        <p className="rounded-2xl bg-stone-50 p-4 text-sm text-stone-600 dark:bg-stone-800 dark:text-stone-300">
          Log in to create collections.
        </p>
      ) : mine.length === 0 ? (
        <p className="text-sm text-stone-500 dark:text-stone-400">
          You have no collections yet.{" "}
          <Link to="/collections" className="font-semibold text-teal-700 hover:underline dark:text-teal-300">
            Create your first collection
          </Link>
        </p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {mine.map((c) => {
            const on = c.recipeIds.includes(recipe.id);
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => toggleRecipe(c.id, recipe.id)}
                  aria-pressed={on}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${
                    on
                      ? "border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200"
                      : "border-stone-200 hover:border-teal-500 dark:border-stone-800"
                  }`}
                >
                  <span className="truncate">{c.name}</span>
                  <span className="flex items-center gap-2 text-stone-500">
                    {c.isPublic ? <Globe className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                    {on && <Check className="h-4 w-4 text-teal-600" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

