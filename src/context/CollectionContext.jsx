import { createContext, useContext, useMemo, useState, useEffect } from "react";
import { useAuth } from "./AuthContext.jsx";

const KEY = "recipehub-collections";

const CollectionContext = createContext(null);

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function CollectionProvider({ children }) {
  const { user } = useAuth();
  const [collections, setCollections] = useState(load);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(collections));
  }, [collections]);

  // Apni collections + doosron ki public collections
  const visible = useMemo(
    () => collections.filter((c) => c.isPublic || (user && c.ownerId === user.id)),
    [collections, user]
  );

  const mine = useMemo(
    () => (user ? collections.filter((c) => c.ownerId === user.id) : []),
    [collections, user]
  );

  function createCollection(name, isPublic) {
    if (!user) return null;
    const collection = {
      id: crypto.randomUUID(),
      name: name.trim(),
      ownerId: user.id,
      ownerName: user.name,
      isPublic,
      recipeIds: [],
      createdAt: new Date().toISOString(),
    };
    setCollections((prev) => [collection, ...prev]);
    return collection.id;
  }

  function deleteCollection(id) {
    setCollections((prev) => prev.filter((c) => !(c.id === id && c.ownerId === user?.id)));
  }

  function toggleVisibility(id) {
    setCollections((prev) =>
      prev.map((c) => (c.id === id && c.ownerId === user?.id ? { ...c, isPublic: !c.isPublic } : c))
    );
  }

  function toggleRecipe(id, recipeId) {
    setCollections((prev) =>
      prev.map((c) => {
        if (c.id !== id || c.ownerId !== user?.id) return c;
        const has = c.recipeIds.includes(recipeId);
        return {
          ...c,
          recipeIds: has ? c.recipeIds.filter((x) => x !== recipeId) : [...c.recipeIds, recipeId],
        };
      })
    );
  }

  return (
    <CollectionContext.Provider
      value={{ collections, visible, mine, createCollection, deleteCollection, toggleVisibility, toggleRecipe }}
    >
      {children}
    </CollectionContext.Provider>
  );
}

export function useCollections() {
  const ctx = useContext(CollectionContext);
  if (!ctx) throw new Error("useCollections ko CollectionProvider ke andar use karein");
  return ctx;
}
