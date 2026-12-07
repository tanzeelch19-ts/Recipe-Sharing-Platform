import { createContext, useContext, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, qs } from "../lib/api.js";
import { useAuth } from "./AuthContext.jsx";
import { useToast } from "./ToastContext.jsx";

export const CATEGORIES = ["Breakfast", "Main", "Dessert", "Drinks", "Snacks"];
export const CUISINES = ["Pakistani", "Desi", "Continental", "Chinese", "Italian"];
export const DIFFICULTIES = ["Asan", "Medium", "Mushkil"];
export const DIETARY = ["Vegetarian", "Vegan", "Gluten-free", "High-protein", "Low-sugar"];

const RecipeContext = createContext(null);
const PAGE = 24;

const withImage = (r) => ({ ...r, image: r.image ?? null });

export function RecipeProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();

  // Public (published) recipes ki list: pagination ke saath
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState("");

  // Detail cache. Ye user change par poori tarah khali hota hai (private drafts leak na hon)
  const [byId, setById] = useState({});
  const [ingredientNames, setIngredientNames] = useState([]);

  // Request tokens: purani (stale) requests state ko dobara na bharein
  const epoch = useRef(0);
  const listQuery = useRef({});

  // User badalne par sab private cache clear
  useEffect(() => {
    epoch.current += 1;
    setById({});
    setItems([]);
    setTotal(0);
    setPage(0);
  }, [user?.id]);

  const fetchPage = useCallback(async (nextPage, params = {}) => {
    const token = ++epoch.current;
    setListLoading(true);
    setListError("");
    listQuery.current = params;
    try {
      const d = await api.get(`/recipes${qs({ ...params, page: nextPage + 1, limit: PAGE })}`);
      if (token !== epoch.current) return;
      const list = d.items.map(withImage);
      setItems((prev) => (nextPage === 0 ? list : [...prev, ...list]));
      setTotal(d.total);
      setPage(nextPage);
      setById((prev) => {
        const next = { ...prev };
        for (const r of list) next[r.id] = r;
        return next;
      });
      setIngredientNames((prev) => {
        const names = new Set(prev);
        list.forEach((r) => r.ingredients.forEach((i) => names.add(i.name)));
        return [...names].sort();
      });
    } catch (err) {
      if (token === epoch.current) setListError(err.message || "Could not load recipes. Check your connection.");
    } finally {
      if (token === epoch.current) setListLoading(false);
    }
  }, []);

  // Home page: pehla page
  const refresh = useCallback((params = {}) => fetchPage(0, params), [fetchPage]);

  // Agle page ka "Load more"
  const loadMore = useCallback(() => {
    if (listLoading) return;
    fetchPage(page + 1, listQuery.current);
  }, [fetchPage, page, listLoading]);

  useEffect(() => {
    if (!authLoading) refresh({ sort: "newest" });
  }, [refresh, authLoading, user?.id]);

  // Owner ki list (drafts sahit): "My recipes" ke liye alag query
  const fetchMine = useCallback(async () => {
    if (!user) return [];
    const d = await api.get(`/recipes${qs({ tab: "mine", limit: 100, sort: "newest" })}`);
    const list = d.items.map(withImage);
    setById((prev) => {
      const next = { ...prev };
      for (const r of list) next[r.id] = r;
      return next;
    });
    return list;
  }, [user]);

  // Detail page: ek recipe server se (drafts sirf owner ko, server par enforced)
  const fetchRecipe = useCallback(async (id) => {
    try {
      const d = await api.get(`/recipes/${id}`);
      const r = withImage(d.recipe);
      setById((prev) => ({ ...prev, [r.id]: r }));
      return r;
    } catch {
      return null;
    }
  }, []);

  // Sirf cache se nahi: cache mein na ho to null return (detail page fetchRecipe call karega)
  const getRecipe = useCallback((id) => byId[id] ?? null, [byId]);

  function upsertLocal(r) {
    const fixed = withImage(r);
    setById((prev) => ({ ...prev, [fixed.id]: fixed }));
    setItems((prev) => {
      const exists = prev.some((x) => x.id === fixed.id);
      if (exists) return prev.map((x) => (x.id === fixed.id ? fixed : x));
      return fixed.status === "published" ? [fixed, ...prev] : prev;
    });
    return fixed;
  }

  function removeLocal(id) {
    setById((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setItems((prev) => prev.filter((r) => r.id !== id));
  }

  const isSaved = (r) => Boolean(user && r?.savedBy?.includes(user.id));
  const canEdit = (r) => Boolean(user && r && (r.ownerId === user.id || user.role === "admin"));
  const ratingOf = (r) => r?.rating ?? { avg: 0, count: 0 };

  async function addRecipe(data) {
    try {
      const d = await api.post("/recipes", data);
      return upsertLocal(d.recipe).id;
    } catch (err) {
      toast(err.message, "error");
      return null;
    }
  }

  async function updateRecipe(id, data) {
    try {
      const d = await api.put(`/recipes/${id}`, data);
      upsertLocal(d.recipe);
      return true;
    } catch (err) {
      toast(err.message, "error");
      return false;
    }
  }

  // Delete: pehle server par, phir UI se hatayein. Fail hone par UI nahi badlega.
  async function deleteRecipe(id) {
    try {
      await api.del(`/recipes/${id}`);
      removeLocal(id);
      toast("Recipe deleted");
      return true;
    } catch (err) {
      toast(err.message, "error");
      return false;
    }
  }

  async function toggleSaved(id) {
    if (!user) {
      toast("Log in to save recipes", "error");
      return;
    }
    try {
      const d = await api.post(`/recipes/${id}/save`);
      upsertLocal(d.recipe);
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function cloneRecipe(id, asFork) {
    if (!user) {
      toast("Log in first", "error");
      return null;
    }
    try {
      const path = asFork ? `/recipes/${id}/fork` : `/recipes/${id}/duplicate`;
      const d = await api.post(path);
      const r = upsertLocal(d.recipe);
      toast(asFork ? "Fork created. Edit it now." : "Copy created. Edit it now.");
      return r.id;
    } catch (err) {
      toast(err.message, "error");
      return null;
    }
  }

  async function addReview(recipeId, rating, text) {
    if (!user) {
      toast("Log in to leave a review", "error");
      return;
    }
    try {
      const d = await api.post(`/recipes/${recipeId}/reviews`, { rating, text });
      upsertLocal(d.recipe);
      toast("Review saved");
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function deleteReview(recipeId, reviewId) {
    try {
      await api.del(`/recipes/${recipeId}/reviews/${reviewId}`);
      await fetchRecipe(recipeId);
      toast("Review removed");
    } catch (err) {
      toast(err.message, "error");
    }
  }

  // allRecipes: pehle load hui published list (search, planner ke liye)
  const allRecipes = items;
  const recipes = useMemo(() => items, [items]);

  return (
    <RecipeContext.Provider
      value={{
        recipes,
        allRecipes,
        total,
        page,
        hasMore: items.length < total,
        listLoading,
        listError,
        loadMore,
        refresh,
        allIngredientNames: ingredientNames,
        getRecipe,
        fetchRecipe,
        fetchMine,
        addRecipe,
        updateRecipe,
        deleteRecipe,
        toggleSaved,
        forkRecipe: (id) => cloneRecipe(id, true),
        duplicateRecipe: (id) => cloneRecipe(id, false),
        addReview,
        deleteReview,
        ratingOf,
        canEdit,
        isSaved,
      }}
    >
      {children}
    </RecipeContext.Provider>
  );
}

export function useRecipes() {
  const ctx = useContext(RecipeContext);
  if (!ctx) throw new Error("useRecipes must be used inside RecipeProvider");
  return ctx;
}
