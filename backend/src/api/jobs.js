import { Router } from "express";
import { query } from "../config/db.js";

const router = Router();

/**
 * POST /api/jobs/generate - Creates a new video generation job.
 * Body: { matchSummaryId: UUID }
 */
router.post("/generate", async (req, res) => {
  const { matchSummaryId } = req.body;

  if (!matchSummaryId) {
    return res.status(400).json({ error: "matchSummaryId is required." });
  }

  try {
    // 1. Check if a COMPLETED video already exists
    const existingVideoCheck = await query(
      "SELECT public_url FROM videos WHERE match_summary_id = $1",
      [matchSummaryId]
    );
    if (existingVideoCheck.rows.length > 0) {
      return res.json({
        message: "Video already generated.",
        jobId: "N/A",
        status: "COMPLETED",
        videoUrl: existingVideoCheck.rows[0].public_url,
      });
    }

    // 2. Check for an existing PENDING/PROCESSING job
    const existingJobCheck = await query(
      "SELECT id, status FROM jobs WHERE match_summary_id = $1 AND status IN ('PENDING', 'PROCESSING')",
      [matchSummaryId]
    );
    if (existingJobCheck.rows.length > 0) {
      return res.status(202).json({
        message: "Job already in queue or processing.",
        jobId: existingJobCheck.rows[0].id,
        status: existingJobCheck.rows[0].status,
      });
    }

    // 3. Create a new job
    const insertJobQuery = `
            INSERT INTO jobs (match_summary_id, status)
            VALUES ($1, 'PENDING')
            RETURNING id, status;
        `;
    const result = await query(insertJobQuery, [matchSummaryId]);

    res.status(201).json({
      message: "Video generation job created.",
      jobId: result.rows[0].id,
      status: result.rows[0].status,
    });
  } catch (error) {
    console.error("Error creating video generation job:", error);
    res.status(500).json({ error: "Failed to create job." });
  }
});

/**
 * GET /api/jobs/:id - Checks the status of a specific job.
 */
router.get("/:id", async (req, res) => {
  const { id } = req.params;
  console.log("[Jobs API] Status request for job:", id);

  try {
    const result = await query(
      `
      SELECT j.*, v.public_url, v.filename
      FROM jobs j
      LEFT JOIN videos v ON j.id = v.job_id
      WHERE j.id = $1
    `,
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: "Job not found" });
    }

    const job = result.rows[0];
    console.log("[Jobs API] Job data:", job);

    // Construct full video URL
    const videoUrl = job.filename ? `/videos/${job.filename}` : null;

    res.json({
      id: job.id,
      status: job.status,
      progress: job.progress || 0,
      error: job.error_message,
      videoUrl: videoUrl, // Make sure this matches what frontend expects
    });
  } catch (error) {
    console.error("[Jobs API] Error:", error);
    res.status(500).json({ error: error.message });
  }
});

export async function getJobStatus(req, res) {
  const jobId = req.params.jobId;
  console.log("[Backend] Job status request for:", jobId);

  if (!jobId) {
    return res.status(400).json({ error: "Missing jobId" });
  }

  try {
    const result = await query("SELECT * FROM jobs WHERE id = $1", [jobId]);
    console.log("[Backend] Job query result:", result.rows[0]);

    if (!result.rows.length) {
      return res.status(404).json({ error: "Job not found" });
    }

    return res.json(result.rows[0]);
  } catch (err) {
    console.error("[Backend] Job query error:", err);
    return res.status(500).json({ error: err.message });
  }
}

export async function createJob(req, res) {
  try {
    console.log("📥 Create job request received:", {
      body: req.body,
      headers: req.headers,
    });

    const { matchId } = req.body;
    if (!matchId) {
      console.log("❌ Missing matchId in request");
      return res.status(400).json({ error: "Missing matchId" });
    }

    // Verify match exists first
    console.log("🔍 Verifying match exists...");
    const matchExists = await query(
      "SELECT id FROM match_summaries WHERE id = $1",
      [matchId]
    );

    if (!matchExists.rows.length) {
      console.log("❌ Match not found:", matchId);
      return res.status(404).json({ error: "Match not found" });
    }

    // Check for existing job
    console.log("🔍 Checking for existing job...");
    const existing = await query(
      `SELECT * FROM jobs 
       WHERE match_summary_id = $1 
       AND status IN ('PENDING', 'PROCESSING')`,
      [matchId]
    );

    if (existing.rows.length) {
      const job = existing.rows[0];
      console.log(`⚠️ Active job found for match:`, job);
      return res.json({
        message: "Job already exists",
        jobId: job.id,
        status: job.status,
      });
    }

    // Create new job
    console.log("➕ Creating new job for match:", matchId);
    const result = await query(
      `INSERT INTO jobs (match_summary_id, status, progress) 
       VALUES ($1, 'PENDING', 0) 
       RETURNING *`,
      [matchId]
    );

    const newJob = result.rows[0];
    console.log(`✅ New job created:`, newJob);

    res.json({
      jobId: newJob.id,
      status: "PENDING",
      progress: 0,
    });
  } catch (err) {
    console.error("❌ Job creation failed:", err);
    res.status(500).json({ error: err.message });
  }
}

export default router;
