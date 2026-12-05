import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import {
  ArrowRight,
  Calculator,
  CalendarDays,
  ChefHat,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Package,
  UserRound,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { inputClass } from "../components/ui.jsx";

const HIGHLIGHTS = [
  { icon: Package, text: "Find recipes by the ingredients you already have" },
  { icon: CalendarDays, text: "Plan your week and export a shopping list" },
  { icon: Calculator, text: "Track calories and macros for every dish" },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Field({ label, icon: Icon, children }) {
  return (
    <div>
      <span className="mb-1.5 block text-sm font-semibold text-stone-700 dark:text-stone-300">{label}</span>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
        {children}
      </div>
    </div>
  );
}

export default function LoginPage() {
  const { user, login, register } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const from = location.state?.from ?? "/";

  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (user) return <Navigate to={from} replace />;

  const isLogin = mode === "login";
  // Login fail hone par (galat email ya password) register ka hint dikhayein
  const failedLogin = isLogin && Boolean(error) && /incorrect/i.test(error);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  function switchMode(next) {
    setMode(next);
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const email = form.email.trim();

    if (!isLogin && form.name.trim().length < 2) {
      setError("Please enter your name (at least 2 characters).");
      return;
    }
    if (!EMAIL_RE.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setBusy(true);
    const res = isLogin
      ? await login({ email, password: form.password })
      : await register({ name: form.name.trim(), email, password: form.password });
    setBusy(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }
    toast(isLogin ? "Logged in successfully" : "Account created. Welcome to RecipeHub!");
  }

  return (
    <div className="grid overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-xl lg:grid-cols-[1.05fr_1fr] dark:border-stone-800 dark:bg-stone-900">
      {/* Brand panel (sirf bade screen par) */}
      <aside className="relative hidden overflow-hidden p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 bg-gradient-to-br from-teal-700 via-teal-800 to-stone-900" />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center opacity-25"
          style={{ backgroundImage: "url(/images/recipes/seed-biryani.jpg)" }}
        />
        <div className="relative">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 shadow-lg">
            <ChefHat className="h-6 w-6 text-teal-950" strokeWidth={2.25} />
          </span>
          <h2 className="mt-8 text-4xl font-extrabold leading-tight tracking-tight">
            Cook smarter.
            <br />
            Plan better.
          </h2>
          <p className="mt-4 max-w-sm text-teal-100/90">
            Your recipes, meal plans and shopping lists, all in one place.
          </p>
        </div>
        <ul className="relative space-y-4">
          {HIGHLIGHTS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 text-sm text-teal-50">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/15 backdrop-blur">
                <Icon className="h-4 w-4" />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </aside>

      {/* Form panel */}
      <section className="flex flex-col justify-center p-6 sm:p-10">
        <div className="mx-auto w-full max-w-sm space-y-7">
          <div className="flex items-center gap-2 lg:hidden">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-amber-300 to-orange-500">
              <ChefHat className="h-5 w-5 text-teal-950" />
            </span>
            <span className="font-extrabold tracking-tight">RecipeHub</span>
          </div>

          <header>
            <h1 className="text-3xl font-extrabold tracking-tight">
              {isLogin ? "Welcome back" : "Create your account"}
            </h1>
            <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
              {isLogin
                ? "Log in to save recipes, leave reviews and plan your meals."
                : "It takes less than a minute."}
            </p>
          </header>

          <div role="tablist" className="grid grid-cols-2 rounded-full bg-stone-100 p-1 dark:bg-stone-800">
            {[
              ["login", "Log in"],
              ["register", "Create account"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={mode === key}
                onClick={() => switchMode(key)}
                className={`rounded-full py-2 text-sm font-semibold transition ${
                  mode === key
                    ? "bg-white text-teal-700 shadow-sm dark:bg-stone-700 dark:text-teal-300"
                    : "text-stone-500 dark:text-stone-400"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {!isLogin && (
              <Field label="Full name" icon={UserRound}>
                <input
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="Your name"
                  autoComplete="name"
                  className={`${inputClass} pl-10`}
                />
              </Field>
            )}

            <Field label="Email" icon={Mail}>
              <input
                type="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className={`${inputClass} pl-10`}
              />
            </Field>

            <Field label="Password" icon={Lock}>
              <input
                type={showPw ? "text" : "password"}
                value={form.password}
                onChange={(e) => set("password", e.target.value)}
                placeholder={isLogin ? "Your password" : "At least 6 characters"}
                autoComplete={isLogin ? "current-password" : "new-password"}
                className={`${inputClass} pl-10 pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-stone-400 transition hover:text-stone-700 dark:hover:text-stone-200"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </Field>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300"
              >
                <p className="font-medium">{error}</p>
                {failedLogin && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-rose-200/70 pt-2 dark:border-rose-900">
                    <span>Don't have an account yet?</span>
                    <button
                      type="button"
                      onClick={() => switchMode("register")}
                      className="font-bold underline underline-offset-2"
                    >
                      Create one
                    </button>
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-teal-700 font-bold text-white shadow-sm transition hover:bg-teal-800 active:scale-[0.99] disabled:opacity-60"
            >
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Please wait...
                </>
              ) : (
                <>
                  {isLogin ? "Log in" : "Create account"}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-stone-500 dark:text-stone-400">
            {isLogin ? "New to RecipeHub?" : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => switchMode(isLogin ? "register" : "login")}
              className="font-semibold text-teal-700 hover:underline dark:text-teal-300"
            >
              {isLogin ? "Create an account" : "Log in"}
            </button>
          </p>

          <div className="border-t border-stone-200 pt-5 text-center dark:border-stone-800">
            <Link
              to="/"
              className="text-sm font-semibold text-stone-500 hover:text-teal-700 dark:text-stone-400 dark:hover:text-teal-300"
            >
              Continue browsing as guest
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
