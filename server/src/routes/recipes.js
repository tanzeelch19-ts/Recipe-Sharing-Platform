import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import Recipe, { CATEGORIES, CUISINES, DIFFICULTIES, DIETARY } from "../models/Recipe.js";
import Collection from "../models/Collection.js";
import { requireAuth } from "../middleware/auth.js";
import { shapeRecipe } from "../utils/shape.js";

const router = Router();

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// Query ka integer param: khali ho to fallback, galat ho to 400
function intParam(value, { fallback, max, name }) {
  if (value === undefined || value === "") return fallback;
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 1) throw httpError(400, `${name} must be a whole number of 1 or more.`);
  return Math.min(n, max);
}

const isAdmin = (user) => user?.role === "admin";
const isOwner = (recipe, user) => Boolean(user) && String(recipe.owner) === String(user._id);
const canEdit = (recipe, user) => isAdmin(user) || isOwner(recipe, user);

// Guest: sirf published. Login user: published + apni drafts. Admin: sab.
export function visibleFilter(user) {
  if (isAdmin(user)) return {};
  if (!user) return { status: "published" };
  return { $or: [{ status: "published" }, { owner: user._id }] };
}

async function loadVisible(id, user) {
  if (!mongoose.isValidObjectId(id)) return null;
  return Recipe.findOne({ _id: id, ...visibleFilter(user) }).lean();
}

const SORTS = {
  newest: { createdAt: -1 },
  quick: { totalTime: 1, createdAt: -1 },
  popular: { saveCount: -1, createdAt: -1 },
  rated: { avgRating: -1, reviewCount: -1 },
  title: { title: 1 },
};

const ingredientInput = z.object({
  name: z.string().trim().min(1).max(60),
  quantity: z.coerce.number().min(0).default(0),
  unit: z.string().trim().max(20).default(""),
});

const recipeInput = z.object({
  title: z.string().trim().min(1, "Recipe title is required.").max(200),
  description: z.string().trim().max(1000).default(""),
  image: z.string().trim().max(2000).nullable().optional(),
  category: z.enum(CATEGORIES).default("Main"),
  cuisine: z.enum(CUISINES).default("Pakistani"),
  difficulty: z.enum(DIFFICULTIES).default("Asan"),
  prepTime: z.coerce.number().min(0).default(0),
  cookTime: z.coerce.number().min(0).default(0),
  servings: z.coerce.number().min(1).default(2),
  dietary: z.array(z.enum(DIETARY)).default([]),
  status: z.enum(["draft", "published"]).default("published"),
  ingredients: z.array(ingredientInput).min(1, "Add at least one ingredient."),
  steps: z.array(z.string().trim().min(1)).min(1, "Write at least one step."),
});

const reviewInput = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  text: z.string().trim().max(500).default(""),
});

// GET /api/recipes?q=&category=&cuisine=&difficulty=&dietary=&maxTime=&tab=&sort=&page=&limit=
router.get("/", async (req, res) => {
  const q = String(req.query.q ?? "").trim();
  const tab = String(req.query.tab ?? "all");
  const sort = String(req.query.sort ?? "newest");
  const page = intParam(req.query.page, { fallback: 1, max: 100000, name: "page" });
  const limit = intParam(req.query.limit, { fallback: 12, max: 50, name: "limit" });

  const conditions = [visibleFilter(req.user)];
  if (req.query.category) conditions.push({ category: String(req.query.category) });
  if (req.query.cuisine) conditions.push({ cuisine: String(req.query.cuisine) });
  if (req.query.difficulty) conditions.push({ difficulty: String(req.query.difficulty) });
  if (req.query.dietary) conditions.push({ dietary: String(req.query.dietary) });
  if (req.query.maxTime !== undefined && req.query.maxTime !== "") {
    const maxTime = Number(req.query.maxTime);
    if (!Number.isFinite(maxTime) || maxTime < 0) throw httpError(400, "maxTime must be a number of minutes.");
    conditions.push({ $expr: { $lte: [{ $add: ["$prepTime", "$cookTime"] }, maxTime] } });
  }
  if (tab === "saved") {
    if (!req.user) return res.status(401).json({ message: "Log in to see saved recipes." });
    conditions.push({ savedBy: req.user._id });
  }
  if (tab === "forks") conditions.push({ parent: { $ne: null } });
  if (tab === "mine") {
    if (!req.user) return res.status(401).json({ message: "Log in to see your recipes." });
    conditions.push({ owner: req.user._id });
  }

  const match = { $and: conditions };
  if (q) match.$text = { $search: q };

  const pipeline = [{ $match: match }];
  if (q) pipeline.push({ $addFields: { score: { $meta: "textScore" } } });
  pipeline.push({
    $addFields: {
      totalTime: { $add: ["$prepTime", "$cookTime"] },
      saveCount: { $size: "$savedBy" },
      reviewCount: { $size: "$reviews" },
      avgRating: { $cond: [{ $gt: [{ $size: "$reviews" }, 0] }, { $avg: "$reviews.rating" }, 0] },
    },
  });
  pipeline.push({ $sort: q ? { score: -1 } : (SORTS[sort] ?? SORTS.newest) });
  pipeline.push({
    $facet: {
      items: [{ $skip: (page - 1) * limit }, { $limit: limit }],
      total: [{ $count: "count" }],
    },
  });

  const [result] = await Recipe.aggregate(pipeline);
  const total = result.total[0]?.count ?? 0;
  res.json({
    items: result.items.map((r) => shapeRecipe(r)),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  });
});

router.get("/:id", async (req, res) => {
  const recipe = await loadVisible(req.params.id, req.user);
  if (!recipe) return res.status(404).json({ message: "Recipe not found." });
  res.json({ recipe: shapeRecipe(recipe) });
});

router.post("/", requireAuth, async (req, res) => {
  const data = recipeInput.parse(req.body);
  const recipe = await Recipe.create({
    ...data,
    image: data.image || null,
    owner: req.user._id,
    authorName: req.user.name,
  });
  res.status(201).json({ recipe: shapeRecipe(recipe.toObject()) });
});

router.put("/:id", requireAuth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Recipe not found." });
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) return res.status(404).json({ message: "Recipe not found." });
  if (!canEdit(recipe, req.user)) {
    return res.status(403).json({ message: "You can only edit your own recipes." });
  }
  const data = recipeInput.parse(req.body);
  recipe.set({ ...data, image: data.image || null });
  await recipe.save();
  res.json({ recipe: shapeRecipe(recipe.toObject()) });
});

router.delete("/:id", requireAuth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Recipe not found." });
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) return res.status(404).json({ message: "Recipe not found." });
  if (!canEdit(recipe, req.user)) {
    return res.status(403).json({ message: "You can only delete your own recipes." });
  }
  await Collection.updateMany({ recipes: recipe._id }, { $pull: { recipes: recipe._id } });
  await recipe.deleteOne();
  res.json({ ok: true });
});

// Save toggle: $addToSet / $pull se atomic update
router.post("/:id/save", requireAuth, async (req, res) => {
  const recipe = await loadVisible(req.params.id, req.user);
  if (!recipe) return res.status(404).json({ message: "Recipe not found." });

  const uid = req.user._id;
  const alreadySaved = recipe.savedBy.some((id) => String(id) === String(uid));
  await Recipe.updateOne(
    { _id: recipe._id },
    alreadySaved ? { $pull: { savedBy: uid } } : { $addToSet: { savedBy: uid } }
  );
  const fresh = await Recipe.findById(recipe._id).lean();
  res.json({ recipe: shapeRecipe(fresh), saved: !alreadySaved });
});

async function cloneRecipe(req, res, asFork) {
  const src = await loadVisible(req.params.id, req.user);
  if (!src) return res.status(404).json({ message: "Recipe not found." });

  const copy = await Recipe.create({
    title: asFork ? `${src.title} (fork)` : `${src.title} (copy)`,
    description: src.description,
    owner: req.user._id,
    authorName: req.user.name,
    image: src.image,
    category: src.category,
    cuisine: src.cuisine,
    difficulty: src.difficulty,
    prepTime: src.prepTime,
    cookTime: src.cookTime,
    servings: src.servings,
    dietary: src.dietary,
    status: "draft",
    parent: asFork ? src._id : null,
    ingredients: src.ingredients,
    steps: src.steps,
  });
  res.status(201).json({ recipe: shapeRecipe(copy.toObject()) });
}

router.post("/:id/fork", requireAuth, (req, res) => cloneRecipe(req, res, true));
router.post("/:id/duplicate", requireAuth, (req, res) => cloneRecipe(req, res, false));

// Ek user ka ek hi review. Dobara likhne par purana replace hota hai.
router.post("/:id/reviews", requireAuth, async (req, res) => {
  const { rating, text } = reviewInput.parse(req.body);
  const recipe = await loadVisible(req.params.id, req.user);
  if (!recipe) return res.status(404).json({ message: "Recipe not found." });
  if (isOwner(recipe, req.user)) {
    return res.status(403).json({ message: "You cannot review your own recipe." });
  }

  // Ek single atomic update: purana review (agar ho) filter hota hai, naya add hota hai.
  // Pipeline update ek document par atomic chalta hai, is liye do dafa submit par bhi duplicate nahi banta,
  // aur beech mein fail hone par purana review bhi delete nahi hota.
  const uid = req.user._id;
  const now = new Date();
  const review = {
    _id: new mongoose.Types.ObjectId(),
    user: uid,
    userName: req.user.name,
    rating,
    text,
    createdAt: now,
    updatedAt: now,
  };
  await Recipe.updateOne({ _id: recipe._id }, [
    {
      $set: {
        reviews: {
          $concatArrays: [
            { $filter: { input: "$reviews", as: "r", cond: { $ne: ["$$r.user", uid] } } },
            [{ $literal: review }],
          ],
        },
      },
    },
  ], { updatePipeline: true });
  const fresh = await Recipe.findById(recipe._id).lean();
  res.status(201).json({ recipe: shapeRecipe(fresh) });
});

router.delete("/:id/reviews/:reviewId", requireAuth, async (req, res) => {
  const recipe = await loadVisible(req.params.id, req.user);
  if (!recipe) return res.status(404).json({ message: "Recipe not found." });

  const review = recipe.reviews.find((r) => String(r._id) === req.params.reviewId);
  if (!review) return res.status(404).json({ message: "Review not found." });

  const canDelete = isAdmin(req.user) || String(review.user) === String(req.user._id);
  if (!canDelete) return res.status(403).json({ message: "You can only delete your own review." });

  await Recipe.updateOne({ _id: recipe._id }, { $pull: { reviews: { _id: review._id } } });
  res.json({ ok: true });
});

export default router;
