import { Link } from "react-router-dom";
import { Calculator, CalendarDays, ChefHat, Database, FolderOpen, Package, Search, ShieldCheck, Star } from "lucide-react";
import { Badge, ButtonLink, Card, PageHeader } from "../components/ui.jsx";

const FEATURES = [
  {
    icon: ChefHat,
    title: "Recipe management",
    text: "Create, edit, draft, publish, fork and duplicate recipes with steps, photos and dietary tags.",
  },
  {
    icon: Package,
    title: "Ingredient finder",
    text: "Add what is in your pantry and see match percentages, missing items and smart substitutes.",
  },
  {
    icon: Calculator,
    title: "Nutrition",
    text: "Calories, macros, fiber and sugar per ingredient, per recipe and per serving, with Daily Value percentages.",
  },
  {
    icon: CalendarDays,
    title: "Meal planner",
    text: "Weekly and daily views, recurring rules, copy last week and a shopping list you can export as PDF or text.",
  },
  {
    icon: Star,
    title: "Ratings and reviews",
    text: "Rate recipes, write reviews, and sort the catalogue by top rated.",
  },
  {
    icon: FolderOpen,
    title: "Collections",
    text: "Group recipes into public or private collections.",
  },
  {
    icon: ShieldCheck,
    title: "Accounts and admin",
    text: "Profiles, password changes, and an admin dashboard for users, recipes and reviews.",
  },
  {
    icon: Search,
    title: "Command palette",
    text: "Press Ctrl + K to jump to any page or recipe from anywhere in the app.",
  },
];

const STACK = ["React", "React Router", "Vite", "Tailwind CSS", "Lucide icons"];

export default function AboutPage() {
  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="About"
        title="RecipeHub"
        description="A recipe platform for cooking, sharing and planning meals. Built as a portfolio project with React, Vite and Tailwind CSS."
        actions={
          <ButtonLink to="/" variant="primary" size="md">
            Browse recipes
          </ButtonLink>
        }
      />

      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {FEATURES.map((f) => {
          const Icon = f.icon;
          return (
            <Card key={f.title} className="space-y-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                <Icon className="h-5 w-5" />
              </span>
              <h2 className="font-bold">{f.title}</h2>
              <p className="text-sm leading-relaxed text-stone-500 dark:text-stone-400">{f.text}</p>
            </Card>
          );
        })}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Database className="h-5 w-5 text-teal-700 dark:text-teal-300" />
            How your data is stored
          </h2>
          <p className="text-sm leading-relaxed text-stone-500 dark:text-stone-400">Accounts, recipes, reviews, collections and meal plans are stored on the server in MongoDB Atlas, and are protected by login. Only published recipes and public collections are visible to other people. The browser keeps only the login session and a few preferences (theme, pantry).</p>
          <div className="flex flex-wrap gap-2 pt-1">
            
            <Link to="/login" className="text-sm font-semibold text-teal-700 hover:underline dark:text-teal-300">
              Go to login
            </Link>
          </div>
        </Card>

        <Card className="space-y-4">
          <h2 className="text-lg font-bold">Tech stack</h2>
          <div className="flex flex-wrap gap-2">
            {STACK.map((s) => (
              <Badge key={s} tone="teal">
                {s}
              </Badge>
            ))}
          </div>
          <p className="text-sm leading-relaxed text-stone-500 dark:text-stone-400">
            Responsive layout for phones, tablets and laptops, dark mode, print-friendly recipe pages, and no external
            UI libraries beyond icons.
          </p>
        </Card>
      </div>
    </div>
  );
}


