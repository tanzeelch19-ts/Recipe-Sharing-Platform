import "dotenv/config";
import dns from "node:dns";
import { connectDB } from "./config/db.js";
import app from "./app.js";

// Local network par SRV DNS block ho to Google DNS use karein
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const port = Number(process.env.PORT) || 5000;

connectDB()
  .then(() => app.listen(port, () => console.log(`API running on http://localhost:${port}`)))
  .catch((err) => {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  });
