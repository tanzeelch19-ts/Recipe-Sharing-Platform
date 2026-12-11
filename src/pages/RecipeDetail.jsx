import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Clock, Copy, GitFork, Minus, Pencil, Plus, Printer, Star, Trash2, Users } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useRecipes } from "../context/RecipeContext.jsx";
import { useConfirm } from "../components/ConfirmDialog.jsx";
import RecipeImage from "../components/RecipeImage.jsx";
import ForkPanel from "../components/ForkPanel.jsx";
import ReviewsSection from "../components/ReviewsSection.jsx";
import CollectionPicker from "../components/CollectionPicker.jsx";
import AddToPlanner from "../components/AddToPlanner.jsx";
import ShareButton from "../components/ShareButton.jsx";
import { Badge, Button, ButtonLink, Card } from "../components/ui.jsx";

const round = (n) => Math.round(n * 100) / 100;

function Chip({ children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 backdrop-blur">
      {children}
    </span>
  );
}

export default function RecipeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const confirm = useConfirm();
  const {
    recipes,
    getRecipe,
    fetchRecipe,
    toggleSaved,
    isSaved,
    forkRecipe,
    duplicateRecipe,
    deleteRecipe,
    canEdit,
  } = useRecipes();

  // Saare hooks sabse upar: kisi bhi return se pehle
  const [recipe, setRecipe] = useState(() => getRecipe(id));
  const [loadState, setLoadState] = useState(() => (getRecipe(id) ? "ready" : "loading"));
  const [people, setPeople] = useState(2);
  const [checked, setChecked] = useState({});

  // Recipe server se load karein. Refresh par auth load hone tak intezar karta hai,
  // aur network/auth ke waqt ke liye 2 baar try karta hai, taake "not found" galat na dikhe.
  useEffect(() => {
    if (authLoading) return undefined;
    let alive = true;
    const cached = getRecipe(id);
    if (cached) {
      setRecipe(cached);
      setLoadState("ready");
    } else {
      setRecipe(null);
      setLoadState("loading");
    }

    (async () => {
      let r = null;
      for (let attempt = 0; attempt < 2 && !r && alive; attempt++) {
        r = await fetchRecipe(id);
        if (!r && attempt === 0) await new Promise((res) => setTimeout(res, 400));
      }
      if (!alive) return;
      if (r) {
        setRecipe(r);
        setLoadState("ready");
      } else if (!cached) {
        setRecipe(null);
        setLoadState("missing");
      }
    })();

    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, user?.id, authLoading]);

  // Naye recipe par servings aur checkboxes reset
  useEffect(() => {
    if (recipe) {
      setPeople(recipe.servings || 2);
      setChecked({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipe?.id]);

  // Ab returns: sab hooks ke baad
  if (loadState === "loading" && !recipe) {
    return <Card className="py-16 text-center text-stone-500 dark:text-stone-400">Loading recipe...</Card>;
  }

  if (!recipe) {
    return (
      <Card className="py-16 text-center">
        <p className="text-xl font-bold">This recipe was not found</p>
        <Link to="/" className="mt-4 inline-block font-semibold text-teal-700 hover:underline dark:text-teal-300">
          Back to recipes
        </Link>
      </Card>
    );
  }

  const parent = recipe.parentId
    ? recipes.find((r) => r.id === recipe.parentId) ?? getRecipe(recipe.parentId)
    : null;
  const forks = recipes.filter((r) => r.parentId === recipe.id);
  const saved = isSaved(recipe);
  const owner = canEdit(recipe);
  const factor = people / (recipe.servings || 1);
  const total = recipe.ingredients.length;
  const doneCount = Object.values(checked).filter(Boolean).length;
  const progress = total ? (doneCount / total) * 100 : 0;
  const totalTime = (recipe.prepTime || 0) + (recipe.cookTime || 0);
  const date = new Date(recipe.createdAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  async function handleFork() {
    const newId = await forkRecipe(recipe.id);
    if (newId) navigate(`/recipe/${newId}/edit`);
  }

  async function handleDuplicate() {
    const newId = await duplicateRecipe(recipe.id);
    if (newId) navigate(`/recipe/${newId}/edit`);
  }

  async function handleDelete() {
    const ok = await confirm(`"${recipe.title}" will be permanently deleted. This cannot be undone.`, {
      title: "Delete recipe?",
      confirmText: "Delete",
      tone: "danger",
    });
    if (!ok) return;
    const deleted = await deleteRecipe(recipe.id);
    if (deleted) navigate("/");
  }

  return (
    <article className="space-y-8">
      <header className="relative isolate overflow-hidden rounded-3xl bg-stone-900 text-white shadow-xl print:bg-white print:text-black print:shadow-none">
        <div className="absolute inset-0 -z-10 print:hidden">
          <RecipeImage
            src={recipe.image}
            id={recipe.id}
            category={recipe.category}
            alt=""
            className="h-full w-full"
            iconSize="h-32 w-32"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-stone-950/95 via-stone-900/80 to-stone-900/40" />
        </div>

        <div className="relative p-6 sm:p-10 print:p-0">
          <nav className="text-sm text-stone-300 print:hidden">
            <Link to="/" className="hover:text-white">Recipes</Link>
            <span className="mx-2">/</span>
            <span className="text-white">{recipe.title}</span>
          </nav>

          {recipe.status === "draft" && (
            <div className="mt-5">
              <Badge tone="amber">Draft</Badge>
            </div>
          )}

          <h1 className="mt-3 max-w-3xl text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
            {recipe.title}
          </h1>

          {recipe.description && (
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-stone-200 sm:text-lg print:text-black">
              {recipe.description}
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-2 text-sm">
            <Chip>by {recipe.author}</Chip>
            <Chip>{date}</Chip>
            <Chip>{recipe.category}</Chip>
            <Chip>{recipe.cuisine}</Chip>
            <Chip>{recipe.difficulty}</Chip>
            <Chip>
              <Clock className="h-3.5 w-3.5" />
              {totalTime} min
            </Chip>
            {(recipe.dietary || []).map((d) => (
              <Chip key={d}>{d}</Chip>
            ))}
            {forks.length > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/30 px-3 py-1">
                <GitFork className="h-3.5 w-3.5" />
                {forks.length} fork{forks.length > 1 ? "s" : ""}
              </span>
            )}
            {parent && (
              <Link
                to={`/recipe/${parent.id}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-pink-500/30 px-3 py-1 font-medium hover:bg-pink-500/50"
              >
                <GitFork className="h-3.5 w-3.5" />
                Fork of {parent.title}
              </Link>
            )}
          </div>

          <div className="mt-8 flex flex-wrap gap-2.5 print:hidden">
            <Button variant={saved ? "accent" : "ghost"} onClick={() => toggleSaved(recipe.id)}>
              <Star className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />
              {saved ? "Saved" : "Save"}
            </Button>
            <Button variant="ghost" onClick={handleFork}>
              <GitFork className="h-4 w-4" />
              Fork
            </Button>
            <Button variant="ghost" onClick={handleDuplicate}>
              <Copy className="h-4 w-4" />
              Duplicate
            </Button>
            {owner && (
              <ButtonLink variant="ghost" to={`/recipe/${recipe.id}/edit`}>
                <Pencil className="h-4 w-4" />
                Edit
              </ButtonLink>
            )}
            <ShareButton title={recipe.title} />
            <Button variant="ghost" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              Print
            </Button>
            {owner && (
              <Button variant="danger" onClick={handleDelete}>
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <aside className="lg:sticky lg:top-28 lg:h-fit">
          <Card>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold">Ingredients</h2>
              <div className="flex items-center gap-1 rounded-full bg-stone-100 p-1 print:hidden dark:bg-stone-800">
                <button
                  type="button"
                  onClick={() => setPeople((p) => Math.max(1, p - 1))}
                  aria-label="Decrease servings"
                  className="grid h-7 w-7 place-items-center rounded-full bg-white shadow-sm transition hover:text-teal-700 dark:bg-stone-700"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="flex w-16 items-center justify-center gap-1 text-sm font-bold tabular-nums">
                  <Users className="h-3.5 w-3.5" />
                  {people}
                </span>
                <button
                  type="button"
                  onClick={() => setPeople((p) => p + 1)}
                  aria-label="Increase servings"
                  className="grid h-7 w-7 place-items-center rounded-full bg-white shadow-sm transition hover:text-teal-700 dark:bg-stone-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-5 print:hidden">
              <div className="flex items-center justify-between text-xs font-medium text-stone-500 dark:text-stone-400">
                <span>
                  {doneCount} of {total} ready
                </span>
                {doneCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setChecked({})}
                    className="font-semibold text-teal-700 hover:underline dark:text-teal-300"
                  >
                    Reset
                  </button>
                )}
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <ul className="mt-5 divide-y divide-stone-100 dark:divide-stone-800">
              {recipe.ingredients.map((ing, i) => (
                <li key={i}>
                  <label className="flex cursor-pointer items-center gap-3 py-3">
                    <input
                      type="checkbox"
                      checked={!!checked[i]}
                      onChange={() => setChecked((c) => ({ ...c, [i]: !c[i] }))}
                      className="h-4 w-4 shrink-0 accent-teal-600 print:hidden"
                    />
                    <span className={`flex-1 capitalize ${checked[i] ? "text-stone-400 line-through" : ""}`}>
                      {ing.name}
                    </span>
                    <span
                      className={`text-sm font-semibold tabular-nums ${
                        checked[i] ? "text-stone-400" : "text-teal-700 dark:text-teal-300"
                      }`}
                    >
                      {round(ing.quantity * factor)} {ing.unit}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </Card>
        </aside>

        <Card>
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-bold">Steps</h2>
            <Badge tone="amber">{recipe.steps.length} steps</Badge>
          </div>
          <ol className="relative space-y-7 before:absolute before:bottom-4 before:left-4 before:top-4 before:w-px before:bg-stone-200 dark:before:bg-stone-800">
            {recipe.steps.map((step, i) => (
              <li key={i} className="relative flex gap-5 break-inside-avoid">
                <span className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-teal-600 text-sm font-bold text-white ring-4 ring-white dark:ring-stone-900">
                  {i + 1}
                </span>
                <p className="pt-1 leading-relaxed text-stone-700 dark:text-stone-300">{step}</p>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <AddToPlanner recipe={recipe} />

      <ReviewsSection key={recipe.id} recipe={recipe} />

      <CollectionPicker recipe={recipe} />

      <ForkPanel recipe={recipe} parent={parent} forks={forks} />
    </article>
  );
}


