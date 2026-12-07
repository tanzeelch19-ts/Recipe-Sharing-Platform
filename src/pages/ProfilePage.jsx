import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookMarked,
  ChefHat,
  FolderOpen,
  KeyRound,
  LogOut,
  MessageSquare,
  Save,
  ShieldCheck,
  Star,
  UserRound,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useRecipes } from "../context/RecipeContext.jsx";
import { useCollections } from "../context/CollectionContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { Badge, Button, ButtonLink, Card, EmptyState, Field, StatCard, inputClass } from "../components/ui.jsx";

const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const TABS = [
  { key: "recipes", label: "My recipes", icon: ChefHat },
  { key: "saved", label: "Saved", icon: BookMarked },
  { key: "reviews", label: "My reviews", icon: MessageSquare },
];

function RecipeRow({ recipe, action }) {
  return (
    <li className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <Link
          to={`/recipe/${recipe.id}`}
          className="block truncate font-semibold hover:text-teal-700 dark:hover:text-teal-300"
        >
          {recipe.title}
        </Link>
        <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
          {recipe.category} · {recipe.prepTime + recipe.cookTime} min · {recipe.difficulty}
        </p>
      </div>
      {action}
    </li>
  );
}

export default function ProfilePage() {
  const { user, updateProfile, changePassword, logout } = useAuth();
  const { allRecipes, toggleSaved, fetchMine } = useRecipes();
  const { mine: myCollections } = useCollections();
  const toast = useToast();

  const [tab, setTab] = useState("recipes");
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio ?? "");
  const [profileError, setProfileError] = useState("");
  const [currentPw, setCurrentPw] = useState("");
  const [nextPw, setNextPw] = useState("");
  const [pwError, setPwError] = useState("");

    const [mine, setMine] = useState([]);
  useEffect(() => {
    fetchMine().then(setMine).catch(() => setMine([]));
  }, [fetchMine, allRecipes]);
  const saved = useMemo(() => allRecipes.filter((r) => r.savedBy.includes(user.id)), [allRecipes, user.id]);
  const reviews = useMemo(
    () =>
      allRecipes
        .flatMap((r) =>
          (r.reviews ?? []).filter((rv) => rv.userId === user.id).map((rv) => ({ ...rv, recipe: r }))
        )
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [allRecipes, user.id]
  );

  const published = mine.filter((r) => r.status === "published").length;
  const drafts = mine.length - published;
  const dirty = name.trim() !== user.name || bio.trim() !== (user.bio ?? "");

  async function saveProfile(e) {
    e.preventDefault();
    const res = await updateProfile({ name, bio });
    if (!res.ok) {
      setProfileError(res.error);
      return;
    }
    setProfileError("");
    toast("Profile updated");
  }

  async function savePassword(e) {
    e.preventDefault();
    const res = await changePassword(currentPw, nextPw);
    if (!res.ok) {
      setPwError(res.error);
      return;
    }
    setPwError("");
    setCurrentPw("");
    setNextPw("");
    toast("Password changed");
  }

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-700 via-teal-800 to-stone-900 p-6 text-white shadow-xl sm:p-10">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-5">
            <span className="grid h-20 w-20 shrink-0 place-items-center rounded-3xl bg-gradient-to-br from-amber-300 to-orange-500 text-3xl font-extrabold text-teal-950 shadow-lg">
              {user.name.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-amber-300">My profile</p>
              <h1 className="mt-1 truncate text-3xl font-extrabold tracking-tight">{user.name}</h1>
              <p className="truncate text-sm text-teal-100/90">{user.email}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge tone={user.role === "admin" ? "violet" : "teal"}>
                  {user.role === "admin" ? <ShieldCheck className="h-3 w-3" /> : <UserRound className="h-3 w-3" />}
                  {user.role === "admin" ? "Admin" : "Member"}
                </Badge>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold">
                  Joined {fmtDate(user.joinedAt)}
                </span>
              </div>
            </div>
          </div>
          <Button variant="ghost" onClick={logout}>
            <LogOut className="h-4 w-4" />
            Log out
          </Button>
        </div>
        {user.bio && <p className="relative mt-6 max-w-2xl leading-relaxed text-teal-50/90">{user.bio}</p>}
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Recipes"
          value={mine.length}
          hint={`${published} published · ${drafts} draft`}
          icon={ChefHat}
          tone="amber"
        />
        <StatCard label="Saved" value={saved.length} hint="Recipes you bookmarked" icon={BookMarked} tone="rose" />
        <StatCard label="Reviews" value={reviews.length} hint="Ratings you have given" icon={MessageSquare} tone="sky" />
        <StatCard label="Collections" value={myCollections.length} hint="Your collections" icon={FolderOpen} tone="emerald" />
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card className="space-y-6">
          <div className="inline-flex rounded-full bg-stone-100 p-1 dark:bg-stone-800">
            {TABS.map((t) => {
              const Icon = t.icon;
              const on = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  aria-pressed={on}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                    on
                      ? "bg-white text-teal-700 shadow-sm dark:bg-stone-700 dark:text-teal-300"
                      : "text-stone-500 dark:text-stone-400"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {tab === "recipes" &&
            (mine.length === 0 ? (
              <EmptyState
                icon={ChefHat}
                title="No recipes yet"
                description="Recipes you create will appear here."
                action={<ButtonLink to="/new" variant="primary" size="md">Create a recipe</ButtonLink>}
              />
            ) : (
              <ul className="divide-y divide-stone-100 dark:divide-stone-800">
                {mine.map((r) => (
                  <RecipeRow
                    key={r.id}
                    recipe={r}
                    action={
                      r.status === "draft" ? <Badge tone="amber">Draft</Badge> : <Badge tone="emerald">Published</Badge>
                    }
                  />
                ))}
              </ul>
            ))}

          {tab === "saved" &&
            (saved.length === 0 ? (
              <EmptyState
                icon={BookMarked}
                title="Nothing saved yet"
                description="Tap the star on any recipe to save it here."
              />
            ) : (
              <ul className="divide-y divide-stone-100 dark:divide-stone-800">
                {saved.map((r) => (
                  <RecipeRow
                    key={r.id}
                    recipe={r}
                    action={
                      <Button variant="soft" size="sm" onClick={() => toggleSaved(r.id)}>
                        <Star className="h-3.5 w-3.5 fill-current" />
                        Remove
                      </Button>
                    }
                  />
                ))}
              </ul>
            ))}

          {tab === "reviews" &&
            (reviews.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title="No reviews yet"
                description="Reviews you write will appear here."
              />
            ) : (
              <ul className="divide-y divide-stone-100 dark:divide-stone-800">
                {reviews.map((rv) => (
                  <li key={rv.id} className="space-y-2 py-4">
                    <div className="flex items-center justify-between gap-3">
                      <Link
                        to={`/recipe/${rv.recipe.id}`}
                        className="truncate font-semibold hover:text-teal-700 dark:hover:text-teal-300"
                      >
                        {rv.recipe.title}
                      </Link>
                      <Badge tone="amber">
                        <Star className="h-3 w-3 fill-current" />
                        {rv.rating} / 5
                      </Badge>
                    </div>
                    {rv.text && <p className="text-sm text-stone-600 dark:text-stone-300">{rv.text}</p>}
                    <p className="text-xs text-stone-400">{fmtDate(rv.createdAt)}</p>
                  </li>
                ))}
              </ul>
            ))}
        </Card>

        <div className="space-y-6">
          <Card>
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <UserRound className="h-5 w-5 text-teal-700 dark:text-teal-300" />
              Edit profile
            </h2>
            <form onSubmit={saveProfile} className="mt-5 space-y-4">
              <Field label="Display name">
                <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
              </Field>
              <Field label="Bio" hint={`${bio.length} / 160`}>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell others about your cooking style"
                  className={inputClass}
                />
              </Field>
              <Field label="Email">
                <input value={user.email} disabled className={`${inputClass} opacity-60`} />
              </Field>
              {profileError && (
                <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
                  {profileError}
                </p>
              )}
              <Button type="submit" variant="primary" disabled={!dirty}>
                <Save className="h-4 w-4" />
                Save changes
              </Button>
            </form>
          </Card>

          <Card>
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <KeyRound className="h-5 w-5 text-teal-700 dark:text-teal-300" />
              Change password
            </h2>
            <form onSubmit={savePassword} className="mt-5 space-y-4">
              <Field label="Current password">
                <input
                  type="password"
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="New password" hint="At least 6 characters">
                <input
                  type="password"
                  value={nextPw}
                  onChange={(e) => setNextPw(e.target.value)}
                  className={inputClass}
                />
              </Field>
              {pwError && (
                <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
                  {pwError}
                </p>
              )}
              <Button type="submit" variant="primary" disabled={!currentPw || !nextPw}>
                Update password
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}











