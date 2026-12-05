import { Router } from "express";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import User from "../models/User.js";
import { AUTH_COOKIE, requireAuth } from "../middleware/auth.js";
import { publicUser } from "../utils/shape.js";

const router = Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many attempts. Try again in 15 minutes." },
});

const registerInput = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(60),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters.").max(100),
});

const loginInput = z.object({
  email: z.string().trim().toLowerCase().min(1, "Email is required."),
  password: z.string().min(1, "Password is required."),
});

const profileInput = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(60),
  bio: z.string().trim().max(160, "Bio must be 160 characters or fewer.").default(""),
});

const passwordInput = z.object({
  currentPassword: z.string().min(1, "Enter your current password."),
  newPassword: z.string().min(6, "New password must be at least 6 characters.").max(100),
});

function setAuthCookie(res, userId) {
  const token = jwt.sign({ sub: String(userId) }, process.env.JWT_SECRET, { expiresIn: "7d" });
  res.cookie(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

router.post("/register", limiter, async (req, res) => {
  const data = registerInput.parse(req.body);
  if (await User.exists({ email: data.email })) {
    return res.status(409).json({ message: "This email is already registered. Please log in." });
  }
  const user = await User.create({
    name: data.name,
    email: data.email,
    password: await bcrypt.hash(data.password, 10),
  });
  setAuthCookie(res, user._id);
  res.status(201).json({ user: publicUser(user) });
});

router.post("/login", limiter, async (req, res) => {
  const { email, password } = loginInput.parse(req.body);
  const user = await User.findOne({ email }).select("+password");
  const valid = user && (await bcrypt.compare(password, user.password));
  if (!valid) return res.status(401).json({ message: "Email or password is incorrect." });
  if (user.blocked) return res.status(403).json({ message: "This account has been blocked." });
  setAuthCookie(res, user._id);
  res.json({ user: publicUser(user) });
});

router.post("/logout", (_req, res) => {
  res.clearCookie(AUTH_COOKIE, { httpOnly: true, sameSite: "lax" });
  res.json({ ok: true });
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

router.patch("/me", requireAuth, async (req, res) => {
  const data = profileInput.parse(req.body);
  const user = await User.findByIdAndUpdate(req.user._id, { name: data.name, bio: data.bio }, { new: true });
  res.json({ user: publicUser(user) });
});

router.patch("/password", requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = passwordInput.parse(req.body);
  const user = await User.findById(req.user._id).select("+password");
  if (!(await bcrypt.compare(currentPassword, user.password))) {
    return res.status(400).json({ message: "Current password is incorrect." });
  }
  if (currentPassword === newPassword) {
    return res.status(400).json({ message: "New password must be different from the current one." });
  }
  user.password = await bcrypt.hash(newPassword, 10);
  await user.save();
  res.json({ ok: true });
});

export default router;
