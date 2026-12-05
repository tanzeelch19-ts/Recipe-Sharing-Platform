import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const AUTH_COOKIE = "rh_token";

// Har request par agar valid cookie ho to req.user set hota hai, warna guest
export async function attachUser(req, _res, next) {
  const token = req.cookies?.[AUTH_COOKIE];
  if (token) {
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(payload.sub).lean();
      if (user && !user.blocked) req.user = user;
    } catch {
      // Token invalid ya expire: guest ki tarah treat karein
    }
  }
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ message: "Please log in first." });
  next();
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") return res.status(403).json({ message: "Admins only." });
  next();
}
