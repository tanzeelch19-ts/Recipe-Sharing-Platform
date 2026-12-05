import mongoose from "mongoose";

let connecting = null;

// Serverless par connection ek hi baar banta hai aur har request mein dobara nahi banta
export function connectDB() {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  if (!connecting) {
    const uri = process.env.MONGODB_URI;
    if (!uri) return Promise.reject(new Error("MONGODB_URI is not set"));
    connecting = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 10000 })
      .then(() => console.log("MongoDB connected:", mongoose.connection.name))
      .catch((err) => {
        connecting = null;
        throw err;
      });
  }
  return connecting;
}
