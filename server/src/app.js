import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { attachUser } from "./middleware/auth.js";
import authRoutes from "./routes/auth.js";
import recipeRoutes from "./routes/recipes.js";
import adminRoutes from "./routes/admin.js";
import collectionRoutes from "./routes/collections.js";

const app = express();

// Vercel ke proxy ke peechay asli IP pehchanne ke liye (rate limit ke liye zaroori)
app.set("trust proxy", 1);

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL ?? "http://localhost:5173", credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(attachUser);

app.get("/api/health", (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));
app.use("/api/auth", authRoutes);
app.use("/api/recipes", recipeRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/collections", collectionRoutes);

app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, _req, res, _next) => {
  if (Array.isArray(err.issues)) {
    return res.status(400).json({ message: err.issues[0]?.message ?? "Invalid input." });
  }
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid id." });
  if (err.code === 11000) return res.status(409).json({ message: "This item already exists." });
  const status = err.status ?? err.statusCode ?? 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ message: status >= 500 ? "Something went wrong on the server." : err.message });
});

export default app;

