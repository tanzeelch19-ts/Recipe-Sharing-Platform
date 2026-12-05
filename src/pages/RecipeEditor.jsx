import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import RecipeForm from "./RecipeForm.jsx";
import { useRecipes } from "../context/RecipeContext.jsx";
import { Card } from "../components/ui.jsx";

// Edit page par direct URL (refresh bhi) ke liye: pehle recipe load hoti hai, phir form
export default function RecipeEditor() {
  const { id } = useParams();
  const { getRecipe, fetchRecipe } = useRecipes();
  const [state, setState] = useState(() => (!id || getRecipe(id) ? "ready" : "loading"));

  useEffect(() => {
    if (!id || getRecipe(id)) return undefined;
    let alive = true;
    fetchRecipe(id).then((r) => {
      if (alive) setState(r ? "ready" : "missing");
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (state === "loading") {
    return <Card className="py-16 text-center text-stone-500 dark:text-stone-400">Loading recipe...</Card>;
  }
  if (state === "missing") {
    return (
      <Card className="py-16 text-center">
        <p className="text-xl font-bold">This recipe was not found</p>
      </Card>
    );
  }
  return <RecipeForm />;
}
