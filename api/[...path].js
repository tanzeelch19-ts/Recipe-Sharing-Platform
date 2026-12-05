import app from "../server/src/app.js";
import { connectDB } from "../server/src/config/db.js";

// /api ke har route ko Express app handle karega
export default async function handler(req, res) {
  try {
    await connectDB();
  } catch (err) {
    console.error(err);
    return res.status(503).json({ message: "Database is not reachable. Please try again." });
  }
  return app(req, res);
}
