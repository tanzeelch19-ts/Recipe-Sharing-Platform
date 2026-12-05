import { useMemo, useState } from "react";
import { inputClass } from "./ui.jsx";

// Custom autocomplete: keyboard (arrow, Enter, Esc) aur mouse dono se chalta hai
export default function IngredientAutocomplete({ value, onChange, options, placeholder = "" }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const matches = useMemo(() => {
    const q = value.trim().toLowerCase();
    return options
      .filter((o) => o.includes(q))
      .sort((a, b) => Number(b.startsWith(q)) - Number(a.startsWith(q)))
      .slice(0, 8);
  }, [value, options]);

  const showList = open && matches.length > 0;

  function pick(name) {
    onChange(name);
    setOpen(false);
    setActive(0);
  }

  function handleKeyDown(e) {
    if (!showList) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % matches.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i - 1 + matches.length) % matches.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      pick(matches[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      <input
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={showList}
        aria-autocomplete="list"
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
        className={inputClass}
      />

      {showList && (
        <ul
          role="listbox"
          className="absolute z-20 mt-1.5 max-h-60 w-full overflow-auto rounded-xl border border-stone-200 bg-white p-1 shadow-xl dark:border-stone-700 dark:bg-stone-900"
        >
          {matches.map((m, i) => (
            <li
              key={m}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault(); // input ka focus na jaye, warna list band ho jati
                pick(m);
              }}
              onMouseEnter={() => setActive(i)}
              className={`cursor-pointer rounded-lg px-3 py-2 text-sm capitalize transition ${
                i === active
                  ? "bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200"
                  : "text-stone-700 dark:text-stone-300"
              }`}
            >
              {m}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
