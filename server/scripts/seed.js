import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDB } from "../src/config/db.js";
import User from "../src/models/User.js";
import Recipe from "../src/models/Recipe.js";
import { seedRecipes } from "./data/seedRecipes.js";
import { moreRecipes } from "./data/moreRecipes.js";
import { extraRecipes } from "./data/extraRecipes.js";

const ALL = [...seedRecipes, ...moreRecipes, ...extraRecipes];

await connectDB();

let admin = await User.findOne({ role: "admin" });
if (!admin) {
  admin = await User.create({
    name: "Admin",
    email: "admin@recipehub.dev",
    password: await bcrypt.hash("admin123", 10),
    role: "admin",
  });
  console.log("Admin created: admin@recipehub.dev / admin123");
}

let added = 0;
for (const s of ALL) {
  if (await Recipe.exists({ title: s.title, owner: admin._id })) continue;

  await Recipe.create({
    title: s.title,
    description: s.description ?? "",
    owner: admin._id,
    authorName: s.author ?? "Admin",
    image: `/images/recipes/${s.id}.jpg`,
    category: s.category,
    cuisine: s.cuisine,
    difficulty: s.difficulty,
    prepTime: s.prepTime,
    cookTime: s.cookTime,
    servings: s.servings,
    dietary: s.dietary,
    status: "published",
    ingredients: s.ingredients,
    steps: s.steps,
  });
  added++;
}

console.log(`Seed done. Added ${added}, skipped ${ALL.length - added} that already existed.`);
await mongoose.disconnect();
