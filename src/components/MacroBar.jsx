export function MacroBar({ split, className = "" }) {
  return (
    <div className={`flex h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800 ${className}`}>
      <div className="bg-sky-500 transition-all duration-500" style={{ width: `${split.protein}%` }} />
      <div className="bg-amber-400 transition-all duration-500" style={{ width: `${split.carbs}%` }} />
      <div className="bg-rose-400 transition-all duration-500" style={{ width: `${split.fat}%` }} />
    </div>
  );
}

export function MacroLegend() {
  return (
    <div className="flex flex-wrap gap-4 text-xs font-medium text-stone-500 dark:text-stone-400">
      <span className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
        Protein
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
        Carbs
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
        Fat
      </span>
    </div>
  );
}
