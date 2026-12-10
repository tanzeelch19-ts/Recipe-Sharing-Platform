import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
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

function mergeIntoMap(prev, list) {
  const next = { ...prev };
  for (const r of list) next[r.id] = r;
  return next;
}

export function RecipeProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();
  const uid = user?.id ?? null;
  const isAdmin = user?.role === "admin";

  const [catalogue, setCatalogue] = useState([]);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState("");
  const [byId, setById] = useState({});

  const userEpoch = useRef(0);
  const listEpoch = useRef(0);
  const listQuery = useRef({});

  // User badalne par sab private data khali
  useEffect(() => {
    userEpoch.current += 1;
    listEpoch.current += 1;
    setById({});
    setItems([]);
    setCatalogue([]);
    setTotal(0);
    setPage(0);
    setListError("");
  }, [uid]);

  // Catalogue: published recipes ke SAB pages (parallel), aur login ho to apne drafts.
  // Upper limit 500 taake server par bojh na pade. Planner, search aur suggestions isi par chalte hain.
  const loadCatalogue = useCallback(async () => {
    const token = userEpoch.current;
    const MAX = 500;
    const PER = 50;
    try {
      const first = await api.get(`/recipes${qs({ sort: "newest", limit: PER, page: 1 })}`);
      const pages = Math.min(first.pages || 1, Math.ceil(MAX / PER));
      const rest = await Promise.all(
        Array.from({ length: Math.max(0, pages - 1) }, (_, i) =>
          api.get(`/recipes${qs({ sort: "newest", limit: PER, page: i + 2 })}`)
        )
      );
      // Owner ki apni recipes (drafts sahit) bhi saare pages mein
      let mineItems = [];
      if (uid) {
        const m1 = await api.get(`/recipes${qs({ tab: "mine", limit: PER, page: 1 })}`);
        const mPages = Math.min(m1.pages || 1, Math.ceil(MAX / PER));
        const mRest = await Promise.all(
          Array.from({ length: Math.max(0, mPages - 1) }, (_, i) =>
            api.get(`/recipes${qs({ tab: "mine", limit: PER, page: i + 2 })}`)
          )
        );
        mineItems = [m1, ...mRest].flatMap((d) => d.items);
      }
      if (token !== userEpoch.current) return;

      const map = new Map();
      [first, ...rest].flatMap((d) => d.items).map(withImage).forEach((r) => map.set(r.id, r));
      mineItems.map(withImage).forEach((r) => map.set(r.id, r));
      const list = [...map.values()];
      setCatalogue(list);
      setById((prev) => mergeIntoMap(prev, list));
    } catch {
      // catalogue fail: home list alag se error dikhayegi
    }
  }, [uid]);

  useEffect(() => {
    if (!authLoading) loadCatalogue();
  }, [authLoading, loadCatalogue]);

  // Home list: pagination ke saath, latest request hi state mein jaati hai
  const fetchPage = useCallback(async (nextPage, params = {}) => {
    const token = ++listEpoch.current;
    const uTok = userEpoch.current;
    listQuery.current = params;
    setListLoading(true);
    setListError("");
    try {
      const d = await api.get(`/recipes${qs({ ...params, page: nextPage + 1, limit: PAGE })}`);
      if (token !== listEpoch.current || uTok !== userEpoch.current) return;
      const list = d.items.map(withImage);
      setItems((prev) => (nextPage === 0 ? list : [...prev, ...list]));
      setTotal(d.total);
      setPage(nextPage);
      setById((prev) => mergeIntoMap(prev, list));
    } catch (err) {
      if (token === listEpoch.current) {
        setListError(err.message || "Could not load recipes. Check your connection.");
      }
    } finally {
      if (token === listEpoch.current) setListLoading(false);
    }
  }, []);

  const refresh = useCallback((params = {}) => fetchPage(0, params), [fetchPage]);

  const loadMore = useCallback(() => {
    if (listLoading) return;
    fetchPage(page + 1, listQuery.current);
  }, [fetchPage, listLoading, page]);

  const fetchMine = useCallback(async () => {
    if (!uid) return [];
    const token = userEpoch.current;
    const d = await api.get(`/recipes${qs({ tab: "mine", limit: 100 })}`);
    if (token !== userEpoch.current) return [];
    const list = d.items.map(withImage);
    setById((prev) => mergeIntoMap(prev, list));
    return list;
  }, [uid]);

  const fetchRecipe = useCallback(async (id) => {
    const token = userEpoch.current;
    try {
      const d = await api.get(`/recipes/${id}`);
      if (token !== userEpoch.current) return null;
      const r = withImage(d.recipe);
      setById((prev) => ({ ...prev, [r.id]: r }));
      return r;
    } catch {
      return null;
    }
  }, []);

  const getRecipe = useCallback(
    (id) => byId[id] ?? catalogue.find((r) => r.id === id) ?? null,
    [byId, catalogue]
  );

  function upsertLocal(r) {
    const fixed = withImage(r);
    setById((prev) => ({ ...prev, [fixed.id]: fixed }));
    const replaceOrAdd = (prev, addIf) => {
      if (prev.some((x) => x.id === fixed.id)) return prev.map((x) => (x.id === fixed.id ? fixed : x));
      return addIf ? [fixed, ...prev] : prev;
    };
    setCatalogue((prev) => replaceOrAdd(prev, true));
    setItems((prev) => replaceOrAdd(prev, fixed.status === "published" || fixed.ownerId === uid));
    return fixed;
  }

  function removeLocal(id) {
    setById((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setCatalogue((prev) => prev.filter((r) => r.id !== id));
    setItems((prev) => prev.filter((r) => r.id !== id));
  }

  const isSaved = (r) => Boolean(uid && r?.savedBy?.includes(uid));
  const canEdit = (r) => Boolean(uid && r && (r.ownerId === uid || isAdmin));
  const ratingOf = (r) => r?.rating ?? { avg: 0, count: 0 };

  const allIngredientNames = useMemo(
    () => [...new Set(catalogue.flatMap((r) => r.ingredients.map((i) => i.name)))].sort(),
    [catalogue]
  );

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
    if (!uid) {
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
    if (!uid) {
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
    if (!uid) {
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

  return (
    <RecipeContext.Provider
      value={{
        recipes: catalogue,
        allRecipes: catalogue,
        items,
        total,
        page,
        hasMore: items.length < total,
        listLoading,
        listError,
        loadMore,
        refresh,
        allIngredientNames,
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