import { useConfirm } from "../components/ConfirmDialog.jsx";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Loader2, Plus, Sparkles, X } from "lucide-react";
import { useRecipes, CATEGORIES, CUISINES, DIFFICULTIES, DIETARY } from "../context/RecipeContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import RecipeImage from "../components/RecipeImage.jsx";
import IngredientAutocomplete from "../components/IngredientAutocomplete.jsx";
import { Button, Card, inputClass } from "../components/ui.jsx";
import { NUTRITION, UNIT_OPTIONS, calcNutrition, fmt } from "../lib/nutrition.js";
import { findDishImage } from "../lib/autoImage.js";

const emptyIngredient = { name: "", quantity: "", unit: "g" };
const labelClass = "mb-1.5 block text-sm font-semibold text-stone-700 dark:text-stone-300";

const PHOTO_HINTS = {
  idle: "Leave empty and a photo matching the title will be found automatically.",
  searching: "Searching for a photo...",
  found: "Photo found on Wikipedia.",
  none: "No photo found. The category icon will be shown. You can paste a URL instead.",
};

export default function RecipeForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const { user } = useAuth();
  const toast = useToast();
  const { getRecipe, addRecipe, updateRecipe, allIngredientNames, canEdit } = useRecipes();

  const existing = id ? getRecipe(id) : null;
  const isEdit = Boolean(existing);

  const [form, setForm] = useState(() => ({
    title: existing?.title ?? "",
    description: existing?.description ?? "",
    author: existing?.author ?? user?.name ?? "",
    image: existing?.image ?? "",
    category: existing?.category ?? "Main",
    cuisine: existing?.cuisine ?? "Pakistani",
    difficulty: existing?.difficulty ?? "Asan",
    prepTime: existing?.prepTime ?? 10,
    cookTime: existing?.cookTime ?? 20,
    servings: existing?.servings ?? 2,
    dietary: existing?.dietary ?? [],
    status: existing?.status ?? "published",
  }));
  const [ingredients, setIngredients] = useState(
    existing?.ingredients?.length ? existing.ingredients : [{ ...emptyIngredient }]
  );
  const [steps, setSteps] = useState(existing?.steps?.length ? existing.steps : [""]);
  const [error, setError] = useState("");
  const [photoState, setPhotoState] = useState("idle");
  const [saving, setSaving] = useState(false);

  if (id && !existing) {
    return (
      <Card className="py-16 text-center">
        <p className="text-xl font-bold">This recipe was not found</p>
      </Card>
    );
  }
  if (isEdit && !canEdit(existing)) {
    return (
      <Card className="py-16 text-center">
        <p className="text-xl font-bold">This recipe is not yours</p>
        <p className="mt-2 text-stone-500 dark:text-stone-400">
          You can fork or duplicate it and edit your own copy.
        </p>
      </Card>
    );
  }

  const suggestionOptions = [...new Set([...allIngredientNames, ...Object.keys(NUTRITION)])].sort();
  const preview = calcNutrition(
    ingredients
      .filter((i) => i.name.trim())
      .map((i) => ({ name: i.name.trim().toLowerCase(), quantity: i.quantity, unit: i.unit }))
  );

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const toggleDiet = (tag) =>
    set("dietary", form.dietary.includes(tag) ? form.dietary.filter((d) => d !== tag) : [...form.dietary, tag]);

  const changeIngredient = (index, field, value) =>
    setIngredients((prev) => prev.map((ing, i) => (i === index ? { ...ing, [field]: value } : ing)));

  const changeStep = (index, value) => setSteps((prev) => prev.map((s, i) => (i === index ? value : s)));

  // Title ke mutabiq photo dhoondta hai aur state update karta hai. Mil jaye to URL return karta hai.
  async function lookupPhoto(title) {
    setPhotoState("searching");
    const url = await findDishImage(title);
    setPhotoState(url ? "found" : "none");
    return url;
  }

  async function handleAutoPhoto() {
    if (!form.title.trim()) {
      setError("Enter a title first, then a matching photo can be found.");
      return;
    }
    setError("");
    const url = await lookupPhoto(form.title.trim());
    if (url) set("image", url);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const cleanIngredients = ingredients
      .filter((i) => i.name.trim() !== "")
      .map((i) => ({
        name: i.name.trim().toLowerCase(),
        quantity: Number(i.quantity) || 0,
        unit: i.unit.trim(),
      }));
    const cleanSteps = steps.map((s) => s.trim()).filter(Boolean);

    if (!form.title.trim()) {
      setError("Recipe title is required.");
      return;
    }
    if (cleanIngredients.length === 0) {
      setError("Add at least one ingredient.");
      return;
    }
    if (cleanSteps.length === 0) {
      setError("Write at least one step.");
      return;
    }
    setError("");
    if (!(await confirm("Save this recipe?", { title: "Save recipe", confirmText: "Save" }))) return;
    setSaving(true);

    // Photo khali ho to title se apne aap dhoondo
    const image = form.image.trim() || (await lookupPhoto(form.title.trim()));
    if (!image) toast("No photo found. The category icon will be used.", "info");

    const data = {
      title: form.title.trim(),
      description: form.description.trim(),
      author: form.author.trim() || "Anonymous",
      image: image || null,
      category: form.category,
      cuisine: form.cuisine,
      difficulty: form.difficulty,
      prepTime: Number(form.prepTime) || 0,
      cookTime: Number(form.cookTime) || 0,
      servings: Math.max(1, Number(form.servings) || 1),
      dietary: form.dietary,
      status: form.status,
      ingredients: cleanIngredients,
      steps: cleanSteps,
    };

    const msg = data.status === "draft" ? "Draft saved" : "Recipe saved";
    if (isEdit) {
      const ok = await updateRecipe(id, data);
      if (!ok) {
        setSaving(false);
        return;
      }
      toast(msg);
      navigate(`/recipe/${id}`);
    } else {
      const newId = await addRecipe(data);
      if (!newId) {
        setSaving(false);
        return;
      }
      toast(msg);
      navigate(`/recipe/${newId}`);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700 dark:text-teal-300">
          {isEdit ? "Edit mode" : "New"}
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
          {isEdit ? "Edit recipe" : "Create a new recipe"}
        </h1>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      <Card className="space-y-5">
        <h2 className="text-lg font-bold">Basic info</h2>

        <label className="block">
          <span className={labelClass}>Title</span>
          <input value={form.title} onChange={(e) => set("title", e.target.value)} className={inputClass} />
        </label>

        <label className="block">
          <span className={labelClass}>Description</span>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            className={inputClass}
          />
        </label>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Author</span>
            <input value={form.author} onChange={(e) => set("author", e.target.value)} className={inputClass} />
          </label>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="photo-url" className="text-sm font-semibold text-stone-700 dark:text-stone-300">
                Photo URL
              </label>
              <Button
                type="button"
                variant="soft"
                size="sm"
                onClick={handleAutoPhoto}
                disabled={photoState === "searching"}
              >
                {photoState === "searching" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                Auto photo
              </Button>
            </div>
            <input
              id="photo-url"
              type="url"
              placeholder="https://..."
              value={form.image}
              onChange={(e) => {
                set("image", e.target.value);
                setPhotoState("idle");
              }}
              className={inputClass}
            />
            <p className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">{PHOTO_HINTS[photoState]}</p>
          </div>
        </div>

        {form.image.trim() && (
          <div className="h-48 overflow-hidden rounded-2xl border border-stone-200 dark:border-stone-800">
            <RecipeImage
              src={form.image.trim()}
              alt="Preview"
              id={id ?? "new"}
              category={form.category}
              className="h-full w-full"
            />
          </div>
        )}
      </Card>

      <Card className="space-y-5">
        <h2 className="text-lg font-bold">Details</h2>

        <div className="grid gap-5 sm:grid-cols-3">
          <label className="block">
            <span className={labelClass}>Category</span>
            <select value={form.category} onChange={(e) => set("category", e.target.value)} className={inputClass}>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={labelClass}>Cuisine</span>
            <select value={form.cuisine} onChange={(e) => set("cuisine", e.target.value)} className={inputClass}>
              {CUISINES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={labelClass}>Difficulty</span>
            <select value={form.difficulty} onChange={(e) => set("difficulty", e.target.value)} className={inputClass}>
              {DIFFICULTIES.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-5 sm:grid-cols-4">
          <label className="block">
            <span className={labelClass}>Prep (min)</span>
            <input type="number" min="0" value={form.prepTime} onChange={(e) => set("prepTime", e.target.value)} className={inputClass} />
          </label>
          <label className="block">
            <span className={labelClass}>Cook (min)</span>
            <input type="number" min="0" value={form.cookTime} onChange={(e) => set("cookTime", e.target.value)} className={inputClass} />
          </label>
          <label className="block">
            <span className={labelClass}>Servings</span>
            <input type="number" min="1" value={form.servings} onChange={(e) => set("servings", e.target.value)} className={inputClass} />
          </label>
          <label className="block">
            <span className={labelClass}>Status</span>
            <select value={form.status} onChange={(e) => set("status", e.target.value)} className={inputClass}>
              <option value="published">Publish</option>
              <option value="draft">Draft</option>
            </select>
          </label>
        </div>

        <div>
          <span className={labelClass}>Dietary tags</span>
          <div className="flex flex-wrap gap-2">
            {DIETARY.map((tag) => {
              const on = form.dietary.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleDiet(tag)}
                  aria-pressed={on}
                  className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition ${
                    on
                      ? "border-teal-600 bg-teal-600 text-white"
                      : "border-stone-300 text-stone-600 hover:border-teal-600 dark:border-stone-700 dark:text-stone-300"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      <Card className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Ingredients</h2>
          <p className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 dark:bg-teal-950 dark:text-teal-200">
            Estimate: {fmt(preview.total.kcal)} kcal
            {preview.skipped.length > 0 && (
              <span className="font-normal opacity-80"> · {preview.skipped.length} without data</span>
            )}
          </p>
        </div>

        <datalist id="unit-options">
          {UNIT_OPTIONS.map((u) => (
            <option key={u} value={u} />
          ))}
        </datalist>

        <div className="space-y-2">
          {ingredients.map((ing, i) => (
            <div key={i} className="grid grid-cols-[1fr_4.5rem_4.5rem_2.25rem] items-start gap-2 sm:grid-cols-[1fr_6rem_6rem_2.5rem]">
              <IngredientAutocomplete
                value={ing.name}
                onChange={(v) => changeIngredient(i, "name", v)}
                options={suggestionOptions}
                placeholder="name"
              />
              <input
                type="number"
                step="any"
                placeholder="qty"
                value={ing.quantity}
                onChange={(e) => changeIngredient(i, "quantity", e.target.value)}
                className={inputClass}
              />
              <input
                list="unit-options"
                placeholder="unit"
                value={ing.unit}
                onChange={(e) => changeIngredient(i, "unit", e.target.value)}
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setIngredients((prev) => prev.filter((_, idx) => idx !== i))}
                aria-label="Remove ingredient"
                className="grid h-[42px] place-items-center rounded-xl text-stone-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <Button
          type="button"
          variant="soft"
          size="sm"
          onClick={() => setIngredients((prev) => [...prev, { ...emptyIngredient }])}
        >
          <Plus className="h-4 w-4" />
          Ingredient
        </Button>
      </Card>

      <Card className="space-y-5">
        <h2 className="text-lg font-bold">Steps</h2>

        <div className="space-y-3">
          {steps.map((step, i) => (
            <div key={i} className="flex gap-3">
              <span className="mt-2.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-teal-600 text-sm font-bold text-white">
                {i + 1}
              </span>
              <textarea
                rows={2}
                value={step}
                onChange={(e) => changeStep(i, e.target.value)}
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setSteps((prev) => prev.filter((_, idx) => idx !== i))}
                aria-label="Remove step"
                className="grid w-10 shrink-0 place-items-center rounded-xl text-stone-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <Button type="button" variant="soft" size="sm" onClick={() => setSteps((prev) => [...prev, ""])}>
          <Plus className="h-4 w-4" />
          Step
        </Button>
      </Card>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="secondary" size="lg" onClick={() => navigate(-1)}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" size="lg" disabled={saving}>
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : form.status === "draft" ? (
            "Save draft"
          ) : (
            "Publish"
          )}
        </Button>
      </div>
    </form>
  );
}





