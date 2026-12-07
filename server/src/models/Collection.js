import mongoose from "mongoose";

const collectionSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    ownerName: { type: String, default: "" },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    isPublic: { type: Boolean, default: false, index: true },
    recipes: [{ type: mongoose.Schema.Types.ObjectId, ref: "Recipe" }],
  },
  { timestamps: true }
);

export default mongoose.model("Collection", collectionSchema);
