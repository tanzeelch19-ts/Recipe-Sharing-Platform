import mongoose from "mongoose";

// MongoDB se connect karta hai. Connect na ho to server start nahi hota.
export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set in server/.env");
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log("MongoDB connected:", mongoose.connection.name);
}
