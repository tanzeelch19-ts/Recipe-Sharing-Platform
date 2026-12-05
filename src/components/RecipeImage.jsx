import { useEffect, useState } from "react";
import { ChefHat, CakeSlice, CookingPot, CupSoda, Egg, Sandwich } from "lucide-react";

const CATEGORY_ICONS = {
  Breakfast: Egg,
  Main: CookingPot,
  Dessert: CakeSlice,
  Drinks: CupSoda,
  Snacks: Sandwich,
};

const GRADIENTS = [
  "from-amber-300 to-orange-500",
  "from-rose-300 to-pink-600",
  "from-emerald-300 to-teal-600",
  "from-sky-300 to-indigo-600",
  "from-violet-300 to-purple-600",
];

function hashString(text) {
  let h = 0;
  for (const ch of String(text)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

export function getRecipeVisual(id, category) {
  return {
    Icon: CATEGORY_ICONS[category] ?? ChefHat,
    gradient: GRADIENTS[hashString(id) % GRADIENTS.length],
  };
}

// Photo load na ho to category ke hisaab se real icon aur gradient dikhta hai
export default function RecipeImage({ src, alt = "", id = "", category, className = "", iconSize = "h-16 w-16" }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    const { Icon, gradient } = getRecipeVisual(id, category);
    return (
      <div className={`grid place-items-center bg-gradient-to-br ${gradient} ${className}`}>
        <Icon className={`${iconSize} text-white/95 drop-shadow-md`} strokeWidth={1.75} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
