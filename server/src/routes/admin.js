import { Router } from "express";
import User from "../models/User.js";
import Collection from "../models/Collection.js";
import Recipe from "../models/Recipe.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { publicUser } from "../utils/shape.js";

const router = Router();

// Is router ke sab routes ke liye login aur admin role zaroori hai
router.use(requireAuth, requireAdmin);

router.get("/stats", async (_req, res) => {
  const [users, blocked, recipes, drafts, reviewAgg, categoryAgg] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ blocked: true }),
    Recipe.countDocuments(),
    Recipe.countDocuments({ status: "draft" }),
    Recipe.aggregate([
      { $project: { n: { $size: "$reviews" }, sum: { $sum: "$reviews.rating" } } },
      { $group: { _id: null, reviews: { $sum: "$n" }, total: { $sum: "$sum" } } },
    ]),
    Recipe.aggregate([
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  const r = reviewAgg[0] ?? { reviews: 0, total: 0 };
  res.json({
    users,
    blocked,
    recipes,
    drafts,
    reviews: r.reviews,
    avgRating: r.reviews ? Math.round((r.total / r.reviews) * 10) / 10 : 0,
    byCategory: categoryAgg.map((c) => ({ category: c._id, count: c.count })),
  });
});

router.get("/users", async (_req, res) => {
  const users = await User.find().sort({ createdAt: -1 }).lean();
  res.json({ users: users.map(publicUser) });
});

router.patch("/users/:id/block", async (req, res) => {
  if (String(req.user._id) === req.params.id) {
    return res.status(400).json({ message: "You cannot block yourself." });
  }
  const target = await User.findById(req.params.id);
  if (!target) return res.status(404).json({ message: "User not found." });
  if (target.role === "admin") return res.status(400).json({ message: "Admins cannot be blocked." });

  target.blocked = !target.blocked;
  await target.save();
  res.json({ user: publicUser(target) });
});

// Admin user ko delete karta hai, aur uski recipes, reviews, collections aur saved data bhi hata deta hai
router.delete("/users/:id", async (req, res) => {
  if (String(req.user._id) === req.params.id) {
    return res.status(400).json({ message: "You cannot delete yourself." });
  }
  const target = await User.findById(req.params.id);
  if (!target) return res.status(404).json({ message: "User not found." });
  if (target.role === "admin") return res.status(400).json({ message: "Admins cannot be deleted." });

  const ownIds = (await Recipe.find({ owner: target._id }, { _id: 1 }).lean()).map((r) => r._id);
  await Recipe.deleteMany({ owner: target._id });
  await Collection.deleteMany({ owner: target._id });
  await Collection.updateMany({ recipes: { $in: ownIds } }, { $pull: { recipes: { $in: ownIds } } });
  await Recipe.updateMany({}, { $pull: { savedBy: target._id, reviews: { user: target._id } } });
  await target.deleteOne();
  res.json({ ok: true });
});

export default router;
