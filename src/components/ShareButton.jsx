import { Share2 } from "lucide-react";
import { useToast } from "../context/ToastContext.jsx";
import { Button } from "./ui.jsx";

// Mobile par native share sheet, desktop par link clipboard mein copy
export default function ShareButton({ title }) {
  const toast = useToast();

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${title} · RecipeHub`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast("Link copied to clipboard");
    } catch (err) {
      if (err?.name === "AbortError") return;
      toast("Could not share this recipe", "error");
    }
  }

  return (
    <Button variant="ghost" onClick={share}>
      <Share2 className="h-4 w-4" />
      Share
    </Button>
  );
}
