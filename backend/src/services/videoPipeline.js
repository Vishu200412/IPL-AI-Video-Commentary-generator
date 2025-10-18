import path from "path";
import ffmpeg from "fluent-ffmpeg";
import fs from "fs/promises";
import { generateSlide } from "./slideGenerator.js";
import { generateHeyGenAvatar } from "./heygen.js";
import { cleanTempFiles } from "../utils/cleanup.js";

const TEMP_DIR = path.resolve("backend", "temp");
const VIDEOS_DIR = path.resolve("backend", "videos");

/**
 * Combine slide image and avatar video into a single frame
 * Avatar appears in bottom-right corner
 */
export async function createCombinedVideoSegment(
  avatarPath,
  slidePath,
  outputPath
) {
  console.log(
    `🎬 Combining slide and avatar for ${path.basename(outputPath)}...`
  );

  return new Promise((resolve, reject) => {
    ffmpeg()
      .input(slidePath)
      .inputOptions(["-loop 1"])
      .input(avatarPath)
      .complexFilter([
        "[1:v]scale=240:240[avatar]",
        "[0:v][avatar]overlay=W-w-20:H-h-20",
      ])
      .outputOptions([
        "-c:v libx264",
        "-c:a aac",
        "-shortest",
        "-pix_fmt yuv420p",
      ])
      .on("end", () => {
        console.log(`✅ Combined: ${path.basename(outputPath)}`);
        resolve();
      })
      .on("error", (err) => {
        console.error("❌ FFmpeg combination failed:", err);
        reject(err);
      })
      .save(outputPath);
  });
}

/**
 * Main video generation pipeline
 * Generates slides, avatars, combines them, and creates final video
 */
export async function generateVideoPipeline(
  matchId,
  script,
  matchSummary,
  updateProgress
) {
  const frameFiles = [];
  const tempFilesToClean = [];

  console.log(`\n🎬 Starting video pipeline for ${script.length} segments...`);

  // Progress tracking: 15% already done (script generation)
  // 15-85%: Generate frames (70% total, ~17.5% per segment for 4 segments)
  // 85-100%: Concatenation (15%)

  // Generate each segment (slide + avatar + combine)
  for (let i = 0; i < script.length; i++) {
    const segment = script[i];
    const segmentId = segment.id;

    console.log(`\n--- Processing Segment ${segmentId}/${script.length} ---`);

    // Calculate progress for this segment
    const segmentStartProgress = 15 + (i / script.length) * 70;
    const segmentProgressRange = 70 / script.length;

    // 1. Generate slide (30% of segment)
    console.log(`🎨 Generating slide ${segmentId}...`);
    const slideFile = `slide_${segmentId}.png`;
    const slidePath = await generateSlide(
      {
        segmentId,
        teamA: matchSummary.team_a,
        teamB: matchSummary.team_b,
        matchInfo: {
          ...matchSummary.match_info,
          winner: matchSummary.winner,
          match_year: matchSummary.match_year,
        },
      },
      slideFile
    );
    tempFilesToClean.push(slidePath);
    updateProgress(segmentStartProgress + segmentProgressRange * 0.3);

    // 2. Generate avatar video with HeyGen (50% of segment)
    console.log(`🤖 Generating avatar for segment ${segmentId}...`);
    const avatarPath = await generateHeyGenAvatar(segment.text);
    updateProgress(segmentStartProgress + segmentProgressRange * 0.8);

    // 3. Combine slide + avatar (20% of segment)
    const frameFile = `frame_${segmentId}.mp4`;
    const framePath = path.join(TEMP_DIR, frameFile);
    await createCombinedVideoSegment(avatarPath, slidePath, framePath);
    frameFiles.push(framePath);
    tempFilesToClean.push(framePath);

    // Segment complete
    const segmentEndProgress = 15 + ((i + 1) / script.length) * 70;
    updateProgress(segmentEndProgress);
    console.log(
      `📊 Segment ${segmentId} complete! Overall progress: ${segmentEndProgress.toFixed(
        1
      )}%`
    );
  }

  console.log("\n🎞️ All frames generated! Starting final concatenation...");
  updateProgress(85);

  // 4. Concatenate all frames into final video
  const concatListPath = path.join(TEMP_DIR, `concat_${matchId}.txt`);
  const concatFileContent = frameFiles
    .map((f) => `file '${f.replace(/\\/g, "/")}'`)
    .join("\n");
  await fs.writeFile(concatListPath, concatFileContent);
  tempFilesToClean.push(concatListPath);

  await fs.mkdir(VIDEOS_DIR, { recursive: true });
  const finalVideoPath = path.join(VIDEOS_DIR, `${matchId}.mp4`);

  // Simple concatenation without background music
  await new Promise((resolve, reject) => {
    ffmpeg()
      .input(concatListPath)
      .inputOptions(["-f concat", "-safe 0"])
      .videoCodec("libx264")
      .audioCodec("aac")
      .outputOptions(["-pix_fmt", "yuv420p"])
      .on("start", (cmd) => {
        console.log("📋 FFmpeg concatenation command:", cmd);
      })
      .on("progress", (progress) => {
        if (progress.percent) {
          const finalProgress = 85 + (progress.percent / 100) * 15;
          updateProgress(finalProgress);
          console.log(`📊 Concatenation: ${progress.percent.toFixed(1)}%`);
        }
      })
      .on("end", () => {
        console.log("✅ Final video created!");
        resolve();
      })
      .on("error", (err) => {
        console.error("❌ Concatenation failed:", err);
        console.error("Error details:", err.message);
        reject(err);
      })
      .save(finalVideoPath);
  });

  updateProgress(95);

  // 5. Cleanup temp files
  console.log("🧹 Cleaning up temporary files...");
  await cleanTempFiles(tempFilesToClean);

  updateProgress(100);
  console.log(`\n🎉 Video pipeline complete!`);
  console.log(`📹 Final video: ${finalVideoPath}`);
  console.log(
    `📦 Size: ${(await fs.stat(finalVideoPath)).size / (1024 * 1024)} MB\n`
  );

  return path.basename(finalVideoPath);
}
