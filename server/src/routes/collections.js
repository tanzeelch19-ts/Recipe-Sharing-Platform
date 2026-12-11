import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import Collection from "../models/Collection.js";
import Recipe from "../models/Recipe.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const createInput = z.object({
  name: z.string().trim().min(1, "Collection name is required.").max(80),
  isPublic: z.boolean().default(false),
});

const shape = (c) => ({
  id: String(c._id),
  name: c.name,
  ownerId: String(c.owner),
  ownerName: c.ownerName,
  isPublic: c.isPublic,
  recipeIds: (c.recipes ?? []).map(String),
  createdAt: c.createdAt,
});

// Meri collections + doosron ki public collections
router.get("/", async (req, res) => {
  const filter = req.user
    ? { $or: [{ owner: req.user._id }, { isPublic: true }] }
    : { isPublic: true };
  const list = await Collection.find(filter).sort({ createdAt: -1 }).lean();
  res.json({ collections: list.map(shape) });
});

router.post("/", requireAuth, async (req, res) => {
  const data = createInput.parse(req.body);
  const c = await Collection.create({
    owner: req.user._id,
    ownerName: req.user.name,
    name: data.name,
    isPublic: data.isPublic,
  });
  res.status(201).json({ collection: shape(c.toObject()) });
});

router.patch("/:id", requireAuth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Collection not found." });
  const c = await Collection.findOne({ _id: req.params.id, owner: req.user._id });
  if (!c) return res.status(404).json({ message: "Collection not found." });
  if (typeof req.body.isPublic === "boolean") c.isPublic = req.body.isPublic;
  if (typeof req.body.name === "string" && req.body.name.trim()) c.name = req.body.name.trim();
  await c.save();
  res.json({ collection: shape(c.toObject()) });
});

router.delete("/:id", requireAuth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Collection not found." });
  const r = await Collection.deleteOne({ _id: req.params.id, owner: req.user._id });
  if (!r.deletedCount) return res.status(404).json({ message: "Collection not found." });
  res.json({ ok: true });
});

// Recipe ko collection mein add/remove (toggle)
router.post("/:id/recipes/:recipeId", requireAuth, async (req, res) => {
  const { id, recipeId } = req.params;
  if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(recipeId)) {
    return res.status(404).json({ message: "Not found." });
  }
  const c = await Collection.findOne({ _id: id, owner: req.user._id });
  if (!c) return res.status(404).json({ message: "Collection not found." });
  const exists = await Recipe.exists({
    _id: recipeId,
    $or: [{ status: "published" }, { owner: req.user._id }],
  });
  if (!exists) return res.status(404).json({ message: "Recipe not found." });

  const has = c.recipes.some((r) => String(r) === recipeId);
  if (has) c.recipes = c.recipes.filter((r) => String(r) !== recipeId);
  else c.recipes.push(recipeId);
  await c.save();
  res.json({ collection: shape(c.toObject()) });
});

export default router;
