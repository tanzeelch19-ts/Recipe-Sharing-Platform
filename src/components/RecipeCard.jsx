import { Link } from "react-router-dom";
import { Clock, GitFork, Star } from "lucide-react";
import RecipeImage from "./RecipeImage.jsx";
import { Badge } from "./ui.jsx";
import { useRecipes } from "../context/RecipeContext.jsx";

export default function RecipeCard({ recipe, onToggleSave }) {
  const { isSaved, ratingOf } = useRecipes();
  const { avg, count } = ratingOf(recipe);
  const saved = isSaved(recipe);

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-stone-800 dark:bg-stone-900">
      <div className="relative aspect-[4/3] overflow-hidden">
        <RecipeImage
          src={recipe.image}
          alt={recipe.title}
          id={recipe.id}
          category={recipe.category}
          className="h-full w-full transition duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

        <div className="absolute left-3 top-3 flex gap-1.5">
          {recipe.status === "draft" && (
            <Badge tone="amber" className="bg-white/95 shadow-sm">Draft</Badge>
          )}
          {recipe.parentId && (
            <Badge tone="pink" className="bg-white/95 shadow-sm">
              <GitFork className="h-3 w-3" />
              Fork
            </Badge>
          )}
        </div>

        <button
          type="button"
          onClick={() => onToggleSave(recipe.id)}
          aria-label={saved ? "Save hatayein" : "Save karein"}
          className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/95 shadow-md transition hover:scale-110 active:scale-95"
        >
          <Star className={`h-4 w-4 ${saved ? "fill-amber-400 text-amber-400" : "text-stone-400"}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <h2 className="text-lg font-bold leading-snug tracking-tight text-stone-900 dark:text-stone-50">
          <Link to={`/recipe/${recipe.id}`} className="after:absolute after:inset-0 focus:outline-none">
            {recipe.title}
          </Link>
        </h2>

        {recipe.description && (
          <p className="line-clamp-2 text-sm leading-relaxed text-stone-500 dark:text-stone-400">
            {recipe.description}
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3 text-xs dark:border-stone-800">
          <Badge tone="teal">
            <Clock className="h-3 w-3" />
            {recipe.prepTime + recipe.cookTime} min
          </Badge>
          <Badge tone="violet">{recipe.difficulty}</Badge>
          <span className="ml-auto inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400"><Star className="h-3.5 w-3.5 fill-current" />{count ? avg : "New"}</span><span className="font-medium text-stone-500 dark:text-stone-400">{recipe.author}</span>
        </div>
      </div>
    </article>
  );
}


