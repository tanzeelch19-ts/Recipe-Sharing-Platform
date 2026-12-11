import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../lib/api.js";
import { useAuth } from "./AuthContext.jsx";
import { useToast } from "./ToastContext.jsx";

const CollectionContext = createContext(null);

export function CollectionProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(false);
  const epoch = useRef(0);

  // Server se: meri collections + doosron ki public collections
  const refresh = useCallback(async () => {
    const token = ++epoch.current;
    setLoading(true);
    try {
      const d = await api.get("/collections");
      if (token === epoch.current) setCollections(d.collections);
    } catch {
      if (token === epoch.current) setCollections([]);
    } finally {
      if (token === epoch.current) setLoading(false);
    }
  }, []);

  // User badalne par list reset aur reload (private collections kisi aur ko na dikhein)
  useEffect(() => {
    epoch.current += 1;
    setCollections([]);
    if (!authLoading) refresh();
  }, [user?.id, authLoading, refresh]);

  const mine = useMemo(() => (user ? collections.filter((c) => c.ownerId === user.id) : []), [collections, user]);
  const visible = useMemo(
    () => collections.filter((c) => c.isPublic || (user && c.ownerId === user.id)),
    [collections, user]
  );

  async function createCollection(name, isPublic) {
    if (!user) return null;
    try {
      const d = await api.post("/collections", { name, isPublic });
      setCollections((prev) => [d.collection, ...prev]);
      return d.collection.id;
    } catch (err) {
      toast(err.message, "error");
      return null;
    }
  }

  async function deleteCollection(id) {
    try {
      await api.del(`/collections/${id}`);
      setCollections((prev) => prev.filter((c) => c.id !== id));
      toast("Collection deleted");
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function toggleVisibility(id) {
    const c = collections.find((x) => x.id === id);
    if (!c) return;
    try {
      const d = await api.patch(`/collections/${id}`, { isPublic: !c.isPublic });
      setCollections((prev) => prev.map((x) => (x.id === id ? d.collection : x)));
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function toggleRecipe(id, recipeId) {
    try {
      const d = await api.post(`/collections/${id}/recipes/${recipeId}`);
      setCollections((prev) => prev.map((x) => (x.id === id ? d.collection : x)));
    } catch (err) {
      toast(err.message, "error");
    }
  }

  return (
    <CollectionContext.Provider
      value={{
        collections,
        visible,
        mine,
        loading,
        refresh,
        createCollection,
        deleteCollection,
        toggleVisibility,
        toggleRecipe,
      }}
    >
      {children}
    </CollectionContext.Provider>
  );
}

export function useCollections() {
  const ctx = useContext(CollectionContext);
  if (!ctx) throw new Error("useCollections must be used inside CollectionProvider");
  return ctx;
}
