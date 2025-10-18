import express from "express";
import bodyParser from "body-parser";
import "dotenv/config";
import path from "path";
import { cleanupOldCache } from "./utils/cleanup.js";

// Import route handlers
import matchesRouter from "./api/matches.js";
import jobsRouter from "./api/jobs.js";
import { runWorker } from "./worker/jobWorker.js";

const app = express();
const PORT = process.env.PORT || 5000;
const __dirname = path.resolve();

// Middleware
app.use(bodyParser.json());

// CORS setup
app.use((req, res, next) => {
  const allowedOrigins = [process.env.FRONTEND_URL, "http://localhost:3000"];
  const origin = req.headers.origin;

  if (allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    // Add these headers for video streaming
    res.setHeader("Access-Control-Allow-Headers", "Range, Content-Type");
    res.setHeader("Access-Control-Expose-Headers", "Content-Range, Accept-Ranges");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  next();
});

// Static directory for serving generated videos
// In a production environment (Render/Heroku), this needs proper configuration.
// For Render, you can use the static directory feature or serve files from a mounted volume.
// For development, we assume videos are saved in a local 'videos' directory.
const VIDEOS_DIR = path.join(__dirname, "backend", "videos");
app.use("/videos", express.static(VIDEOS_DIR));
console.log(`Serving videos from ${VIDEOS_DIR} at /videos URL.`);

// API Routes
app.get("/", (req, res) => {
  res.send("Automated Cricket Commentary Video Generator API is running.");
});
app.use("/api/matches", matchesRouter);
app.use("/api/jobs", jobsRouter);

// Run cleanup every 6 hours
setInterval(cleanupOldCache, 6 * 60 * 60 * 1000);

// Start Server
app.listen(PORT, () => {
  console.log(`✅ Backend server running on port ${PORT}`);

  // Start the Job Worker in the same process for simplicity
  // In production, this would be a separate process/server.
  console.log("Starting internal Job Worker...");
  runWorker(); // This is where worker starts but we see no further logs
});
