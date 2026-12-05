import { createContext, useContext, useCallback, useEffect, useMemo, useState } from "react";
import { api, qs } from "../lib/api.js";
import { useAuth } from "./AuthContext.jsx";
import { useToast } from "./ToastContext.jsx";

export const CATEGORIES = ["Breakfast", "Main", "Dessert", "Drinks", "Snacks"];
export const CUISINES = ["Pakistani", "Desi", "Continental", "Chinese", "Italian"];
export const DIFFICULTIES = ["Asan", "Medium", "Mushkil"];
export const DIETARY = ["Vegetarian", "Vegan", "Gluten-free", "High-protein", "Low-sugar"];

const RecipeContext = createContext(null);

function withImage(r) {
  return { ...r, image: r.image ?? null };
}

export function RecipeProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();

  const [byId, setById] = useState({});
  const [allRecipes, setAllRecipes] = useState([]);
  const [ingredientNames, setIngredientNames] = useState([]);

  // Published recipes server se (home, search, planner ke liye)
  const refresh = useCallback(async () => {
    try {
      const d = await api.get(`/recipes${qs({ limit: 50, sort: "newest" })}`);
      const list = d.items.map(withImage);
      setAllRecipes(list);
      setById((prev) => {
        const next = { ...prev };
        for (const r of list) next[r.id] = r;
        return next;
      });
      const names = new Set();
      list.forEach((r) => r.ingredients.forEach((i) => names.add(i.name)));
      setIngredientNames([...names].sort());
    } catch {
      // Server band ho to khali list
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh, user?.id]);

  const recipes = useMemo(() => allRecipes, [allRecipes]);

  function getRecipe(id) {
    return byId[id] ?? allRecipes.find((r) => r.id === id);
  }

  // Ek recipe server se laata hai (direct URL ke liye, guest ya login dono)
  async function fetchRecipe(id) {
    try {
      const d = await api.get(`/recipes/${id}`);
      const r = withImage(d.recipe);
      setById((prev) => ({ ...prev, [r.id]: r }));
      return r;
    } catch {
      return null;
    }
  }

  function replaceLocal(r) {
    const fixed = withImage(r);
    setById((prev) => ({ ...prev, [fixed.id]: fixed }));
    setAllRecipes((prev) => {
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
    setAllRecipes((prev) => prev.filter((r) => r.id !== id));
  }

  const isSaved = (r) => Boolean(user && r?.savedBy?.includes(user.id));
  const canEdit = (r) => Boolean(user && r && (r.ownerId === user.id || user.role === "admin"));
  const ratingOf = (r) => r?.rating ?? { avg: 0, count: 0 };

  async function addRecipe(data) {
    try {
      const d = await api.post("/recipes", data);
      return replaceLocal(d.recipe).id;
    } catch (err) {
      toast(err.message, "error");
      return null;
    }
  }

  async function updateRecipe(id, data) {
    try {
      const d = await api.put(`/recipes/${id}`, data);
      replaceLocal(d.recipe);
      return true;
    } catch (err) {
      toast(err.message, "error");
      return false;
    }
  }

  async function deleteRecipe(id) {
    try {
      await api.del(`/recipes/${id}`);
      removeLocal(id);
      toast("Recipe deleted");
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function toggleSaved(id) {
    if (!user) {
      toast("Log in to save recipes", "error");
      return;
    }
    try {
      const d = await api.post(`/recipes/${id}/save`);
      replaceLocal(d.recipe);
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
      const r = replaceLocal(d.recipe);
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
      replaceLocal(d.recipe);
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

  return (
    <RecipeContext.Provider
      value={{
        recipes,
        allRecipes,
        allIngredientNames: ingredientNames,
        getRecipe,
        fetchRecipe,
        refresh,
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
