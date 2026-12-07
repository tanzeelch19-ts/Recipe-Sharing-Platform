import { useConfirm } from "../components/ConfirmDialog.jsx";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Ban,
  BarChart3,
  ChefHat,
  Heart,
  Loader2,
  MessageSquare,
  Search,
  Shield,
  Star,
  Trash2,
  Users,
} from "lucide-react";
import { api } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { Badge, Button, Card, EmptyState, PageHeader, StatCard, inputClass } from "../components/ui.jsx";

const TABS = [
  { key: "overview", label: "Overview", icon: BarChart3 },
  { key: "users", label: "Users", icon: Users },
  { key: "recipes", label: "Recipes", icon: ChefHat },
  { key: "reviews", label: "Reviews", icon: MessageSquare },
];

const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

// Admin ko drafts sahit sab recipes chahiye, isliye saari pages load karta hai
async function fetchAllRecipes() {
  const first = await api.get("/recipes?limit=50&page=1");
  let items = first.items;
  for (let p = 2; p <= first.pages; p++) {
    const next = await api.get(`/recipes?limit=50&page=${p}`);
    items = items.concat(next.items);
  }
  return items;
}

function SearchBox({ value, onChange, placeholder }) {
  return (
    <div className="relative w-full md:max-w-md">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${inputClass} pl-10`}
      />
    </div>
  );
}

function RankList({ title, icon: Icon, rows, empty, tone }) {
  return (
    <Card className="space-y-4">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Icon className="h-5 w-5 text-teal-700 dark:text-teal-300" />
        {title}
      </h2>
      {rows.length === 0 ? (
        <p className="text-sm text-stone-500 dark:text-stone-400">{empty}</p>
      ) : (
        <ol className="space-y-3">
          {rows.map((r, i) => (
            <li key={r.id} className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-stone-100 text-xs font-bold dark:bg-stone-800">
                  {i + 1}
                </span>
                <Link to={`/recipe/${r.id}`} className="truncate text-sm font-semibold hover:text-teal-700 dark:hover:text-teal-300">
                  {r.title}
                </Link>
              </div>
              <Badge tone={tone}>{r.value}</Badge>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

export default function AdminPage() {
  const confirm = useConfirm();
  const { user } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [userQuery, setUserQuery] = useState("");
  const [recipeQuery, setRecipeQuery] = useState("");
  const [recipeStatus, setRecipeStatus] = useState("all");

  async function load() {
    try {
      setError("");
      const [s, u, r] = await Promise.all([api.get("/admin/stats"), api.get("/admin/users"), fetchAllRecipes()]);
      setStats(s);
      setUsers(u.users);
      setRecipes(r);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const savesTotal = recipes.reduce((sum, r) => sum + r.savedBy.length, 0);

  const topSaved = useMemo(
    () =>
      [...recipes]
        .filter((r) => r.savedBy.length)
        .sort((a, b) => b.savedBy.length - a.savedBy.length)
        .slice(0, 5)
        .map((r) => ({ id: r.id, title: r.title, value: `${r.savedBy.length} saves` })),
    [recipes]
  );

  const topRated = useMemo(
    () =>
      [...recipes]
        .filter((r) => r.rating.count)
        .sort((a, b) => b.rating.avg - a.rating.avg || b.rating.count - a.rating.count)
        .slice(0, 5)
        .map((r) => ({ id: r.id, title: r.title, value: `${r.rating.avg} / 5` })),
    [recipes]
  );

  const allReviews = useMemo(
    () =>
      recipes
        .flatMap((r) => r.reviews.map((rv) => ({ ...rv, recipeId: r.id, recipeTitle: r.title })))
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
    [recipes]
  );

  async function removeUser(target) {
    if (!await confirm(`Delete ${target.name} and all of their recipes? This cannot be undone.`)) return;
    try {
      await api.del(`/admin/users/${target.id}`);
      setUsers((prev) => prev.filter((u) => u.id !== target.id));
      toast(`${target.name} has been deleted`, "error");
      load();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function toggleBlock(target) {
    try {
      const d = await api.patch(`/admin/users/${target.id}/block`);
      setUsers((prev) => prev.map((u) => (u.id === target.id ? d.user : u)));
      toast(
        d.user.blocked ? `${target.name} has been blocked` : `${target.name} has been unblocked`,
        d.user.blocked ? "error" : "success"
      );
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function removeRecipe(recipe) {
    if (!await confirm(`Delete "${recipe.title}"? This cannot be undone.`)) return;
    try {
      await api.del(`/recipes/${recipe.id}`);
      toast("Recipe deleted");
      load();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function removeReview(rv) {
    if (!await confirm("Remove this review?")) return;
    try {
      await api.del(`/recipes/${rv.recipeId}/reviews/${rv.id}`);
      toast("Review removed");
      load();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  if (loading) {
    return (
      <Card className="py-20 text-center">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-teal-700 dark:text-teal-300" />
        <p className="mt-3 text-stone-500 dark:text-stone-400">Loading dashboard...</p>
      </Card>
    );
  }

  if (error || !stats) {
    return (
      <Card className="space-y-4 py-16 text-center">
        <p className="text-lg font-bold">Could not load the dashboard</p>
        <p className="text-sm text-rose-600 dark:text-rose-400">{error || "Unknown error"}</p>
        <Button
          onClick={() => {
            setLoading(true);
            load();
          }}
        >
          Try again
        </Button>
      </Card>
    );
  }

  const maxCat = Math.max(1, ...stats.byCategory.map((c) => c.count));
  const filteredUsers = users.filter((u) =>
    `${u.name} ${u.email}`.toLowerCase().includes(userQuery.trim().toLowerCase())
  );
  const filteredRecipes = recipes
    .filter(
      (r) =>
        (recipeStatus === "all" || r.status === recipeStatus) &&
        `${r.title} ${r.author}`.toLowerCase().includes(recipeQuery.trim().toLowerCase())
    )
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Admin"
        title="Dashboard"
        description={`Signed in as ${user.name}. Manage users, recipes and reviews.`}
        actions={
          <Badge tone="violet">
            <Shield className="h-3 w-3" />
            Admin
          </Badge>
        }
      />

      <div className="inline-flex flex-wrap gap-1 rounded-full bg-stone-100 p-1 dark:bg-stone-800">
        {TABS.map((t) => {
          const Icon = t.icon;
          const on = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              aria-pressed={on}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                on
                  ? "bg-white text-teal-700 shadow-sm dark:bg-stone-700 dark:text-teal-300"
                  : "text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === "overview" && (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Users" value={stats.users} hint={`${stats.blocked} blocked`} icon={Users} tone="teal" />
            <StatCard
              label="Recipes"
              value={stats.recipes}
              hint={`${stats.recipes - stats.drafts} published · ${stats.drafts} draft`}
              icon={ChefHat}
              tone="amber"
            />
            <StatCard
              label="Reviews"
              value={stats.reviews}
              hint={stats.reviews ? `Average ${stats.avgRating} / 5` : "No reviews yet"}
              icon={MessageSquare}
              tone="sky"
            />
            <StatCard label="Saves" value={savesTotal} hint="Across all recipes" icon={Heart} tone="rose" />
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
            <Card className="space-y-5">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <BarChart3 className="h-5 w-5 text-teal-700 dark:text-teal-300" />
                Recipes by category
              </h2>
              {stats.byCategory.length === 0 ? (
                <p className="text-sm text-stone-500 dark:text-stone-400">No recipes yet.</p>
              ) : (
                <div className="space-y-4">
                  {stats.byCategory.map((c) => (
                    <div key={c.category} className="space-y-1.5">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium">{c.category}</span>
                        <span className="tabular-nums text-stone-500 dark:text-stone-400">{c.count}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-all duration-500"
                          style={{ width: `${(c.count / maxCat) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <div className="grid content-start gap-6">
              <RankList
                title="Most saved"
                icon={Heart}
                rows={topSaved}
                empty="Nothing has been saved yet."
                tone="rose"
              />
              <RankList
                title="Top rated"
                icon={Star}
                rows={topRated}
                empty="No reviews yet."
                tone="amber"
              />
            </div>
          </div>
        </div>
      )}

      {tab === "users" && (
        <div className="space-y-4">
          <SearchBox value={userQuery} onChange={setUserQuery} placeholder="Search by name or email..." />
          <div className="overflow-x-auto rounded-3xl border border-stone-200/80 bg-white shadow-card dark:border-stone-800 dark:bg-stone-900">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-stone-50 text-left text-xs uppercase tracking-wider text-stone-500 dark:bg-stone-800 dark:text-stone-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Joined</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => {
                  const self = u.id === user.id;
                  const locked = self || u.role === "admin";
                  return (
                    <tr key={u.id} className="border-t border-stone-100 dark:border-stone-800">
                      <td className="px-4 py-3 font-semibold">
                        {u.name}
                        {self && <span className="ml-2 text-xs text-teal-700 dark:text-teal-300">(you)</span>}
                      </td>
                      <td className="px-4 py-3 text-stone-500 dark:text-stone-400">{u.email}</td>
                      <td className="px-4 py-3">
                        <Badge tone={u.role === "admin" ? "violet" : "neutral"}>
                          {u.role === "admin" ? "Admin" : "User"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={u.blocked ? "rose" : "emerald"}>{u.blocked ? "Blocked" : "Active"}</Badge>
                      </td>
                      <td className="px-4 py-3 text-stone-500 dark:text-stone-400">{fmtDate(u.joinedAt)}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant={u.blocked ? "soft" : "secondary"}
                            disabled={locked}
                            onClick={() => toggleBlock(u)}
                          >
                            <Ban className="h-4 w-4" />
                            {u.blocked ? "Unblock" : "Block"}
                          </Button>
                          <Button size="sm" variant="danger" disabled={locked} onClick={() => removeUser(u)}>
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredUsers.length === 0 && (
              <p className="p-8 text-center text-sm text-stone-500 dark:text-stone-400">No users found.</p>
            )}
          </div>
        </div>
      )}

      {tab === "recipes" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <SearchBox value={recipeQuery} onChange={setRecipeQuery} placeholder="Search by recipe or author..." />
            <div className="inline-flex rounded-full bg-stone-100 p-1 dark:bg-stone-800">
              {[
                ["all", "All"],
                ["published", "Published"],
                ["draft", "Draft"],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRecipeStatus(key)}
                  aria-pressed={recipeStatus === key}
                  className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                    recipeStatus === key
                      ? "bg-white text-teal-700 shadow-sm dark:bg-stone-700 dark:text-teal-300"
                      : "text-stone-500 dark:text-stone-400"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-3xl border border-stone-200/80 bg-white shadow-card dark:border-stone-800 dark:bg-stone-900">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="bg-stone-50 text-left text-xs uppercase tracking-wider text-stone-500 dark:bg-stone-800 dark:text-stone-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Recipe</th>
                  <th className="px-4 py-3 font-semibold">Author</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Rating</th>
                  <th className="px-4 py-3 font-semibold">Saves</th>
                  <th className="px-4 py-3 font-semibold">Created</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecipes.map((r) => (
                  <tr key={r.id} className="border-t border-stone-100 dark:border-stone-800">
                    <td className="px-4 py-3">
                      <Link to={`/recipe/${r.id}`} className="font-semibold hover:text-teal-700 dark:hover:text-teal-300">
                        {r.title}
                      </Link>
                      {r.parentId && <span className="ml-2 text-xs text-pink-600 dark:text-pink-400">fork</span>}
                    </td>
                    <td className="px-4 py-3 text-stone-500 dark:text-stone-400">{r.author}</td>
                    <td className="px-4 py-3">
                      <Badge tone={r.status === "draft" ? "amber" : "emerald"}>
                        {r.status === "draft" ? "Draft" : "Published"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{r.rating.count ? `${r.rating.avg} / 5` : "-"}</td>
                    <td className="px-4 py-3 tabular-nums">{r.savedBy.length}</td>
                    <td className="px-4 py-3 text-stone-500 dark:text-stone-400">{fmtDate(r.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <Button size="sm" variant="danger" onClick={() => removeRecipe(r)}>
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredRecipes.length === 0 && (
              <p className="p-8 text-center text-sm text-stone-500 dark:text-stone-400">No recipes found.</p>
            )}
          </div>
        </div>
      )}

      {tab === "reviews" &&
        (allReviews.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="No reviews yet"
            description="Reviews from users will appear here so you can moderate them."
          />
        ) : (
          <ul className="space-y-3">
            {allReviews.map((rv) => (
              <li
                key={rv.id}
                className="flex flex-col gap-3 rounded-2xl border border-stone-200/80 bg-white p-5 shadow-card sm:flex-row sm:items-start sm:justify-between dark:border-stone-800 dark:bg-stone-900"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-semibold">{rv.userName}</span>
                    <span className="text-stone-400">on</span>
                    <Link to={`/recipe/${rv.recipeId}`} className="font-semibold text-teal-700 hover:underline dark:text-teal-300">
                      {rv.recipeTitle}
                    </Link>
                    <Badge tone="amber">
                      <Star className="h-3 w-3 fill-current" />
                      {rv.rating} / 5
                    </Badge>
                  </div>
                  {rv.text && <p className="text-sm text-stone-600 dark:text-stone-300">{rv.text}</p>}
                  <p className="text-xs text-stone-400">{fmtDate(rv.createdAt)}</p>
                </div>
                <Button variant="danger" size="sm" onClick={() => removeReview(rv)}>
                  <Trash2 className="h-4 w-4" />
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        ))}
    </div>
  );
}


