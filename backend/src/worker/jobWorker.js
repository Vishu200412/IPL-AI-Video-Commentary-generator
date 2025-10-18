import { query } from "../config/db.js";
import { generateCommentaryScript } from "../services/gemini.js";
import { generateVideoPipeline } from "../services/videoPipeline.js";

const WORKER_INTERVAL = 10000; // Poll every 10 seconds

async function updateJob(
  jobId,
  status,
  progress,
  videoUrl = null,
  error = null
) {
  let queryText = "UPDATE jobs SET status = $2, progress = $3";
  const params = [jobId, status, progress];

  if (status === "COMPLETED") {
    queryText += ", completed_at = NOW(), video_path = $4";
    params.push(videoUrl);
  }
  if (status === "FAILED") {
    queryText += ", completed_at = NOW(), error_message = $4";
    params.push(error);
  }
  queryText += " WHERE id = $1";

  await query(queryText, params);
}

async function executeJob(job) {
  try {
    console.log(`🎬 Starting job execution: ${job.id}`);
    // Log each step
    console.log("Step 1: Updating job status to PROCESSING");
    await updateJob(job.id, "PROCESSING", 5);

    console.log("Step 2: Fetching match details");
    const matchRes = await query(
      `SELECT ms.*, rm.match_data, rm.match_year 
       FROM match_summaries ms 
       JOIN raw_matches rm ON ms.raw_match_id = rm.id 
       WHERE ms.id = $1`,
      [job.match_summary_id]
    );

    if (!matchRes.rows.length) {
      throw new Error(`Match summary not found: ${job.match_summary_id}`);
    }

    const matchSummary = matchRes.rows[0];
    console.log("Step 3: Generating script");
    const script = await generateCommentaryScript(matchSummary);
    await updateJob(job.id, "PROCESSING", 15);

    console.log("Step 4: Starting video pipeline");
    const videoFilename = await generateVideoPipeline(
      job.match_summary_id,
      script,
      matchSummary,
      (p) => updateJob(job.id, "PROCESSING", 15 + p * 0.85)
    );
    const publicUrl = `/videos/${videoFilename}`;

    await query(
      "INSERT INTO videos (job_id, match_summary_id, public_url) VALUES ($1, $2, $3)",
      [job.id, job.match_summary_id, publicUrl]
    );
    await updateJob(job.id, "COMPLETED", 100, publicUrl);

    console.log(`✅ Job ${job.id} completed successfully. Video: ${publicUrl}`);
  } catch (err) {
    console.error(`❌ Job ${job.id} failed:`, err);
    await updateJob(job.id, "FAILED", 0, null, err.message);
  }
}

async function pollJobs() {
  try {
    console.log("🔍 Polling for pending jobs...");

    const pendingJobs = await query(
      "SELECT * FROM jobs WHERE status = 'PENDING' ORDER BY created_at ASC LIMIT 1;"
    );

    console.log(`📊 Found ${pendingJobs.rows.length} pending jobs`);

    if (pendingJobs.rows.length) {
      const job = pendingJobs.rows[0];
      console.log(`⚡ Processing job: ${job.id}`);
      await executeJob(job);
    }
  } catch (err) {
    console.error("❌ Job polling error:", err);
  }
}

export function runWorker() {
  console.log("🚀 Job worker starting...");
  // Run immediately once
  pollJobs().catch((err) => console.error("Initial poll failed:", err));

  // Then start interval
  const interval = setInterval(pollJobs, WORKER_INTERVAL);

  // Handle cleanup
  process.on("SIGTERM", () => {
    console.log("🛑 Worker shutting down...");
    clearInterval(interval);
  });
}
