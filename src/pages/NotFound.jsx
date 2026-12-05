import { UtensilsCrossed } from "lucide-react";
import { ButtonLink } from "../components/ui.jsx";

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <UtensilsCrossed className="mx-auto h-16 w-16 text-teal-700 dark:text-teal-300" strokeWidth={1.5} />
      <h1 className="mt-4 text-4xl font-extrabold tracking-tight">404</h1>
      <p className="mt-2 text-stone-500 dark:text-stone-400">This page could not be found.</p>
      <div className="mt-6">
        <ButtonLink to="/" variant="primary" size="lg">Go to home</ButtonLink>
      </div>
    </div>
  );
}

