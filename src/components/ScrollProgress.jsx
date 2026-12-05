import { useEffect, useState } from "react";

// Page ke upar scroll progress bar
export default function ScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    function onScroll() {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? (window.scrollY / max) * 100 : 0);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed left-0 top-0 z-40 h-1 bg-gradient-to-r from-amber-300 via-orange-500 to-pink-500 transition-[width] duration-150 print:hidden"
      style={{ width: `${progress}%` }}
    />
  );
}
