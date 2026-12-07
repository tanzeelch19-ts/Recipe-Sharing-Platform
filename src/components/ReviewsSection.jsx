import { useConfirm } from "./ConfirmDialog.jsx";
import { useState } from "react";
import { Star, Trash2 } from "lucide-react";
import { useRecipes } from "../context/RecipeContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { Button, Card, inputClass } from "./ui.jsx";

function Stars({ value, onChange, size = "h-4 w-4" }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => {
        const on = n <= value;
        const icon = (
          <Star
            className={`${size} ${on ? "fill-amber-400 text-amber-400" : "text-stone-300 dark:text-stone-600"}`}
          />
        );
        return onChange ? (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-label={`${n} star`}
            className="transition hover:scale-110"
          >
            {icon}
          </button>
        ) : (
          <span key={n}>{icon}</span>
        );
      })}
    </div>
  );
}

export default function ReviewsSection({ recipe }) {
  const confirm = useConfirm();
  const { user } = useAuth();
  const { ratingOf, addReview, deleteReview } = useRecipes();
  const reviews = recipe.reviews ?? [];
  const { avg, count } = ratingOf(recipe);
  const mine = user ? reviews.find((r) => r.userId === user.id) : null;

  const [rating, setRating] = useState(mine?.rating ?? 0);
  const [text, setText] = useState(mine?.text ?? "");
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");

  function submit(e) {
    e.preventDefault();
    if (rating === 0) {
      setError("Please choose a star rating first.");
      return;
    }
    setError("");
    addReview(recipe.id, rating, text);
    setEditing(false);
  }

  function startEdit() {
    setRating(mine.rating);
    setText(mine.text);
    setEditing(true);
  }

  const showForm = user && (!mine || editing);

  return (
    <Card className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Reviews</h2>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            {count
              ? `${avg} / 5 · ${count} review${count > 1 ? "s" : ""}`
              : "No reviews yet"}
          </p>
        </div>
        {count > 0 && <Stars value={Math.round(avg)} size="h-5 w-5" />}
      </div>

      {!user && (
        <p className="rounded-2xl bg-stone-50 p-4 text-sm text-stone-600 dark:bg-stone-800 dark:text-stone-300">
          Log in to write a review.
        </p>
      )}

      {user && mine && !editing && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-teal-50 p-4 dark:bg-teal-950">
          <div>
            <p className="text-sm font-semibold text-teal-800 dark:text-teal-200">Your review</p>
            <Stars value={mine.rating} size="h-4 w-4" />
          </div>
          <Button variant="soft" size="sm" onClick={startEdit}>Edit</Button>
        </div>
      )}

      {showForm && (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <span className="mb-2 block text-sm font-semibold text-stone-700 dark:text-stone-300">Your rating</span>
            <Stars value={rating} onChange={setRating} size="h-7 w-7" />
          </div>
          <textarea
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Share your experience (optional)"
            className={inputClass}
          />
          {error && <p className="text-sm font-medium text-rose-600 dark:text-rose-400">{error}</p>}
          <div className="flex justify-end gap-2">
            {editing && (
              <Button type="button" variant="secondary" size="sm" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            )}
            <Button type="submit" variant="primary" size="sm">
              {mine ? "Update review" : "Submit review"}
            </Button>
          </div>
        </form>
      )}

      {reviews.length > 0 && (
        <ul className="divide-y divide-stone-100 dark:divide-stone-800">
          {reviews.map((r) => {
            const canDelete = user && (user.id === r.userId || user.role === "admin");
            return (
              <li key={r.id} className="space-y-2 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-teal-100 text-sm font-bold uppercase text-teal-800 dark:bg-teal-900 dark:text-teal-200">
                      {r.userName.charAt(0)}
                    </span>
                    <span className="font-semibold">{r.userName}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Stars value={r.rating} size="h-3.5 w-3.5" />
                    {canDelete && (
                      <button
                        type="button"
                        onClick={async () => { if (await confirm("Delete this review?")) deleteReview(recipe.id, r.id); }}
                        aria-label="Delete review"
                        className="text-stone-400 transition hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
                {r.text && (
                  <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-300">{r.text}</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}



