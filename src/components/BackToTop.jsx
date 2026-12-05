import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

// Lamba page scroll karne par neeche wale kone mein upar jaane ka button
export default function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 600);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Back to top"
      className="fixed bottom-5 left-4 z-40 grid h-11 w-11 place-items-center rounded-full bg-teal-700 text-white shadow-lg transition hover:bg-teal-800 active:scale-95 sm:left-5 print:hidden"
    >
      <ArrowUp className="h-5 w-5" />
    </button>
  );
}
