import { useConfirm } from "../components/ConfirmDialog.jsx";
import { useState } from "react";
import { Link } from "react-router-dom";
import { FolderOpen, Globe, Lock, Plus, Trash2, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useCollections } from "../context/CollectionContext.jsx";
import { useRecipes } from "../context/RecipeContext.jsx";
import { Badge, Button, ButtonLink, Card, Field, inputClass } from "../components/ui.jsx";

function CollectionCard({ collection, isOwner, recipes }) {
  const { toggleVisibility, toggleRecipe, deleteCollection } = useCollections();
  const [pick, setPick] = useState("");
  const confirm = useConfirm();

  const byId = new Map(recipes.map((r) => [r.id, r]));
  const items = collection.recipeIds.map((id) => byId.get(id)).filter(Boolean);
  const addable = recipes.filter((r) => !collection.recipeIds.includes(r.id));

  function addPicked() {
    if (!pick) return;
    toggleRecipe(collection.id, pick);
    setPick("");
  }

  async function confirmDelete() {
    if (await confirm(`"${collection.name}" will be permanently deleted. Continue?`)) deleteCollection(collection.id);
  }

  return (
    <Card className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-bold">{collection.name}</h3>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            by {collection.ownerName} · {items.length} recipe{items.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Badge tone={collection.isPublic ? "teal" : "neutral"}>
          {collection.isPublic ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
          {collection.isPublic ? "Public" : "Private"}
        </Badge>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-stone-500 dark:text-stone-400">This collection has no recipes yet.</p>
      ) : (
        <ul className="divide-y divide-stone-100 dark:divide-stone-800">
          {items.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
              <Link to={`/recipe/${r.id}`} className="truncate font-medium hover:text-teal-700 dark:hover:text-teal-300">
                {r.title}
              </Link>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => toggleRecipe(collection.id, r.id)}
                  aria-label="Remove recipe"
                  className="text-stone-400 transition hover:text-rose-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {isOwner && (
        <div className="space-y-3 border-t border-stone-100 pt-4 dark:border-stone-800">
          {addable.length > 0 && (
            <div className="flex gap-2">
              <select value={pick} onChange={(e) => setPick(e.target.value)} className={inputClass}>
                <option value="">Choose a recipe...</option>
                {addable.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
              <Button variant="soft" size="md" onClick={addPicked} disabled={!pick}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => toggleVisibility(collection.id)}>
              {collection.isPublic ? "Make private" : "Make public"}
            </Button>
            <Button variant="danger" size="sm" onClick={confirmDelete}>
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

export default function CollectionsPage() {
  const { user } = useAuth();
  const { mine, visible, createCollection } = useCollections();
  const { recipes } = useRecipes();
  const [name, setName] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [error, setError] = useState("");

  const others = visible.filter((c) => !user || c.ownerId !== user.id);

  function handleCreate(e) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Enter a collection name.");
      return;
    }
    setError("");
    createCollection(name, isPublic);
    setName("");
    setIsPublic(false);
  }

  return (
    <div className="space-y-10">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700 dark:text-teal-300">Collections</p>
        <h1 className="mt-1 flex items-center gap-3 text-3xl font-extrabold tracking-tight">
          <FolderOpen className="h-8 w-8 text-teal-700 dark:text-teal-300" />
          My collections
        </h1>
        <p className="mt-2 text-stone-500 dark:text-stone-400">
          Group your recipes. Public collections are visible to other users.
        </p>
      </header>

      {user ? (
        <Card>
          <form onSubmit={handleCreate} className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
            <div className="space-y-4">
              <Field label="New collection">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ramadan specials"
                  className={inputClass}
                />
              </Field>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="h-4 w-4 accent-teal-600"
                />
                Public collection (visible to other users)
              </label>
              {error && <p className="text-sm font-medium text-rose-600 dark:text-rose-400">{error}</p>}
            </div>
            <Button type="submit" variant="primary" size="lg">
              <Plus className="h-4 w-4" />
              Create
            </Button>
          </form>
        </Card>
      ) : (
        <Card className="text-center">
          <p className="font-semibold">Log in to create a collection.</p>
          <div className="mt-4">
            <ButtonLink to="/login" variant="primary" size="md">Login</ButtonLink>
          </div>
        </Card>
      )}

      <section className="space-y-4">
        <h2 className="text-xl font-bold">My collections ({mine.length})</h2>
        {mine.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500 dark:border-stone-700 dark:bg-stone-900">
            No collections yet.
          </p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {mine.map((c) => (
              <CollectionCard key={c.id} collection={c} isOwner recipes={recipes} />
            ))}
          </div>
        )}
      </section>

      {others.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold">Public collections (other users)</h2>
          <div className="grid gap-6 md:grid-cols-2">
            {others.map((c) => (
              <CollectionCard key={c.id} collection={c} isOwner={false} recipes={recipes} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}


