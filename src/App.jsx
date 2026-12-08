import { useEffect, useState } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import { ChefHat } from "lucide-react";
import { MealPlanProvider } from "./context/MealPlanContext.jsx";
import { CollectionProvider } from "./context/CollectionContext.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import ScrollProgress from "./components/ScrollProgress.jsx";
import CommandPalette from "./components/CommandPalette.jsx";
import BackToTop from "./components/BackToTop.jsx";
import ScrollToTop from "./components/ScrollToTop.jsx";
import SiteHeader, { NAV } from "./components/SiteHeader.jsx";
import RecipeList from "./pages/RecipeList.jsx";
import RecipeDetail from "./pages/RecipeDetail.jsx";
import RecipeEditor from "./pages/RecipeEditor.jsx";
import SearchPage from "./pages/SearchPage.jsx";
import MealPlanner from "./pages/MealPlanner.jsx";
import NutritionPage from "./pages/NutritionPage.jsx";
import CollectionsPage from "./pages/CollectionsPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import AdminPage from "./pages/AdminPage.jsx";
import NotFound from "./pages/NotFound.jsx";
import AboutPage from "./pages/AboutPage.jsx";

export default function App() {
  const location = useLocation();

  // Har page ka browser tab title alag ho
  useEffect(() => {
    const titles = {
      "/": "Recipes",
      "/search": "Ingredient finder",
      "/planner": "Meal planner",
      "/nutrition": "Nutrition",
      "/collections": "Collections",
      "/login": "Log in",
      "/profile": "Profile",
      "/admin": "Admin",
      "/new": "New recipe",
      "/about": "About",
    };
    let page = titles[location.pathname];
    if (!page && location.pathname.startsWith("/recipe/")) {
      page = location.pathname.endsWith("/edit") ? "Edit recipe" : "Recipe";
    }
    document.title = `${page ?? "Page not found"} · RecipeHub`;
  }, [location.pathname]);
  const [paletteOpen, setPaletteOpen] = useState(false);

  // Ctrl + K (Mac par Cmd + K) se search khulta hai
  useEffect(() => {
    function onKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <MealPlanProvider>
      <CollectionProvider>
        <ScrollProgress />
        <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
        <ScrollToTop />
        <BackToTop />

        <div className="flex min-h-screen flex-col overflow-x-clip bg-stone-50 text-stone-900 dark:bg-stone-950 dark:text-stone-100">
          <SiteHeader onSearch={() => setPaletteOpen(true)} />

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-5 sm:py-10">
            <div key={location.pathname} className="animate-page">
              <Routes>
                <Route path="/" element={<RecipeList />} />
                <Route path="/recipe/:id" element={<RecipeDetail />} />
                <Route path="/search" element={<SearchPage />} />
                <Route path="/planner" element={<MealPlanner />} />
                <Route path="/nutrition" element={<NutritionPage />} />
                <Route path="/collections" element={<CollectionsPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute adminOnly>
                      <AdminPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/new"
                  element={
                    <ProtectedRoute>
                      <RecipeEditor />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/recipe/:id/edit"
                  element={
                    <ProtectedRoute>
                      <RecipeEditor />
                    </ProtectedRoute>
                  }
                />
                <Route path="/about" element={<AboutPage />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </div>
          </main>

          <footer className="border-t border-stone-200 bg-white print:hidden dark:border-stone-800 dark:bg-stone-900">
            <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-5 lg:grid-cols-3">
              <div>
                <p className="flex items-center gap-2 font-extrabold tracking-tight">
                  <ChefHat className="h-5 w-5 text-teal-700 dark:text-teal-300" />
                  RecipeHub
                </p>
                <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
                  Cook, share and plan your meals. A portfolio project built with React, Vite and Tailwind CSS.
                </p>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-stone-400">Explore</p>
                <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  {NAV.map((item) => (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        className="text-stone-600 hover:text-teal-700 dark:text-stone-300 dark:hover:text-teal-300"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="sm:col-span-2 lg:col-span-1">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-400">Tips</p>
                <ul className="mt-3 space-y-2 text-sm text-stone-600 dark:text-stone-300">
                  <li>Press Ctrl + K to search pages and recipes.</li>
                  <li>Recipes and plans are saved in this browser.</li>
                  <li>Use Print on any recipe for a clean printout.</li>
                </ul>
              </div>
            </div>
            <div className="border-t border-stone-200 py-4 text-center text-xs text-stone-400 dark:border-stone-800">
              © {new Date().getFullYear()} RecipeHub · Demo project ·{" "}
              <Link to="/about" className="font-semibold text-teal-700 hover:underline dark:text-teal-300">
                About
              </Link>
            </div>
          </footer>
        </div>
      </CollectionProvider>
    </MealPlanProvider>
  );
}









