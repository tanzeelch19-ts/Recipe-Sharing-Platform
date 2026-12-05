import mongoose from "mongoose";

const { Schema, Types } = mongoose;

const CATEGORIES = ["Breakfast", "Main", "Dessert", "Drinks", "Snacks"];
const CUISINES = ["Pakistani", "Desi", "Continental", "Chinese", "Italian"];
const DIFFICULTIES = ["Asan", "Medium", "Mushkil"];
const DIETARY = ["Vegetarian", "Vegan", "Gluten-free", "High-protein", "Low-sugar"];

// Ingredient ke saath quantity aur unit (through model ka MongoDB version)
const ingredientSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, lowercase: true, maxlength: 60 },
    quantity: { type: Number, default: 0, min: 0 },
    unit: { type: String, default: "", trim: true, maxlength: 20 },
  },
  { _id: false }
);

const reviewSchema = new Schema(
  {
    user: { type: Types.ObjectId, ref: "User", required: true },
    userName: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    text: { type: String, default: "", maxlength: 500 },
  },
  { timestamps: true }
);

const recipeSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: "", maxlength: 1000 },
    owner: { type: Types.ObjectId, ref: "User", default: null },
    authorName: { type: String, default: "Anonymous" },
    image: { type: String, default: null },
    category: { type: String, enum: CATEGORIES, default: "Main" },
    cuisine: { type: String, enum: CUISINES, default: "Pakistani" },
    difficulty: { type: String, enum: DIFFICULTIES, default: "Asan" },
    prepTime: { type: Number, default: 0, min: 0 },
    cookTime: { type: Number, default: 0, min: 0 },
    servings: { type: Number, default: 2, min: 1 },
    dietary: [{ type: String, enum: DIETARY }],
    status: { type: String, enum: ["draft", "published"], default: "published" },
    parent: { type: Types.ObjectId, ref: "Recipe", default: null },
    ingredients: { type: [ingredientSchema], default: [] },
    steps: { type: [String], default: [] },
    savedBy: [{ type: Types.ObjectId, ref: "User" }],
    reviews: { type: [reviewSchema], default: [] },
  },
  { timestamps: true }
);

// Full-text search: title sab se zyada weight rakhta hai
recipeSchema.index(
  { title: "text", description: "text", "ingredients.name": "text", steps: "text" },
  {
    weights: { title: 10, "ingredients.name": 6, description: 3, steps: 1 },
    name: "recipe_text_search",
  }
);
recipeSchema.index({ status: 1, createdAt: -1 });
recipeSchema.index({ savedBy: 1 });
recipeSchema.index({ parent: 1 });

export { CATEGORIES, CUISINES, DIFFICULTIES, DIETARY };
export default mongoose.model("Recipe", recipeSchema);
