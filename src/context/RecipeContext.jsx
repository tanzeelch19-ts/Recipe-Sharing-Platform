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
const MAX_CATALOGUE_PAGES = 20;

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

  // Poori catalogue: published + login user ke apne drafts
  const [catalogue, setCatalogue] = useState([]);
  // Home list: pagination ke saath (search aur filters server par)
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState("");
  // Detail cache
  const [byId, setById] = useState({});

  // userEpoch: user badalne par purane private requests state tak nahi pahunchte
  // listEpoch: list mein sirf latest request ka result use hota hai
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

  // Sab pages laata hai (published, aur login ho to apne drafts server se filter hokar)
  const fetchAll = useCallback(async (params) => {
    const out = [];
    let p = 1;
    let pages = 1;
    do {
      const d = await api.get(`/recipes${qs({ ...params, page: p, limit: 50 })}`);
      out.push(...d.items);
      pages = d.pages;
      p += 1;
    } while (p <= pages && p <= MAX_CATALOGUE_PAGES);
    return out.map(withImage);
  }, []);

  const loadCatalogue = useCallback(async () => {
    const token = userEpoch.current;
    try {
      const published = await fetchAll({ sort: "newest" });
      const mine = uid
        ? (await api.get(`/recipes${qs({ tab: "mine", limit: 50 })}`)).items.map(withImage)
        : [];
      if (token !== userEpoch.current) return;
      const map = new Map();
      [...published, ...mine].forEach((r) => map.set(r.id, r));
      const list = [...map.values()];
      setCatalogue(list);
      setById((prev) => mergeIntoMap(prev, list));
    } catch {
      // Catalogue fail ho to planner/search ka data kam hoga. Home list ka error alag dikhta hai.
    }
  }, [fetchAll, uid]);

  useEffect(() => {
    if (!authLoading) loadCatalogue();
  }, [authLoading, loadCatalogue]);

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

  // Owner ki list, drafts sahit
  const fetchMine = useCallback(async () => {
    if (!uid) return [];
    const token = userEpoch.current;
    const d = await api.get(`/recipes${qs({ tab: "mine", limit: 50 })}`);
    if (token !== userEpoch.current) return [];
    const list = d.items.map(withImage);
    setById((prev) => mergeIntoMap(prev, list));
    return list;
  }, [uid]);

  // Detail page: server se, draft sirf owner ko (server enforce karta hai)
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

  // Pehle server par delete, phir UI. Fail ho to UI nahi badlega.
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
