import fetch from "node-fetch";
import fs from "fs/promises";
import path from "path";
import { hashText } from "../utils/hash.js";

const TEMP_DIR = path.resolve("backend", "temp");
await fs.mkdir(TEMP_DIR, { recursive: true });

const HEYGEN_API_KEY = process.env.HEYGEN_API_KEY;

if (!HEYGEN_API_KEY) {
  console.warn("⚠️ HEYGEN_API_KEY not found in environment variables!");
}

/**
 * Generate avatar video using HeyGen API v2
 * Documentation: https://docs.heygen.com/reference/create-an-avatar-video-v2
 */
export async function generateHeyGenAvatar(text) {
  const hashed = hashText(text);
  const cachedPath = path.join(TEMP_DIR, `avatar_${hashed}.mp4`);

  // Check cache first
  try {
    await fs.access(cachedPath);
    console.log(`✅ Using cached avatar video: ${cachedPath}`);
    return cachedPath;
  } catch {
    // Cache miss, proceed with generation
  }

  if (!HEYGEN_API_KEY) {
    throw new Error(
      "HEYGEN_API_KEY is required but not configured in .env file"
    );
  }

  try {
    console.log("🤖 Creating HeyGen avatar video...");
    console.log(`📝 Script length: ${text.length} characters`);

    // Step 1: Create video generation request
    const createResponse = await fetch(
      "https://api.heygen.com/v2/video/generate",
      {
        method: "POST",
        headers: {
          "X-Api-Key": HEYGEN_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          video_inputs: [
            {
              character: {
                type: "avatar",
                avatar_id:
                  process.env.HEYGEN_AVATAR_ID || "Kristin_public_3_20240108",
                avatar_style: "normal",
              },
              voice: {
                type: "text",
                input_text: text,
                voice_id:
                  process.env.HEYGEN_VOICE_ID ||
                  "1bd001e7e50f421d891986aad5158bc8",
              },
            },
          ],
          dimension: {
            width: 640,
            height: 720,
          },
          aspect_ratio: "9:16",
          test: false, // Set to false for production
        }),
      }
    );

    if (!createResponse.ok) {
      const errorText = await createResponse.text();
      console.error("❌ HeyGen API Error Response:", errorText);
      throw new Error(
        `HeyGen API error (${createResponse.status}): ${errorText}`
      );
    }

    const createData = await createResponse.json();

    if (createData.error) {
      throw new Error(`HeyGen API error: ${JSON.stringify(createData.error)}`);
    }

    const videoId = createData.data?.video_id;

    if (!videoId) {
      console.error("Invalid response:", createData);
      throw new Error("No video_id returned from HeyGen API");
    }

    console.log(`✅ Video creation started. Video ID: ${videoId}`);
    console.log(
      "⏳ Waiting for video generation (this may take 1-2 minutes)..."
    );

    // Step 2: Poll for video completion
    let attempts = 0;
    const maxAttempts = 120; // 10 minutes max (5s intervals)
    let videoUrl = null;

    while (attempts < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, 5000)); // Wait 5 seconds
      attempts++;

      const statusResponse = await fetch(
        `https://api.heygen.com/v1/video_status.get?video_id=${videoId}`,
        {
          headers: {
            "X-Api-Key": HEYGEN_API_KEY,
          },
        }
      );

      if (!statusResponse.ok) {
        console.warn(
          `⚠️ Status check failed (attempt ${attempts}/${maxAttempts})`
        );
        continue;
      }

      const statusData = await statusResponse.json();
      const status = statusData.data?.status;
      const progress = statusData.data?.progress || 0;

      console.log(
        `📊 Generation progress: ${status} (${progress}%) - Attempt ${attempts}/${maxAttempts}`
      );

      if (status === "completed") {
        videoUrl = statusData.data.video_url;
        console.log("🎉 Video generation completed!");
        break;
      } else if (status === "failed") {
        const error = statusData.data?.error || "Unknown error";
        throw new Error(`HeyGen video generation failed: ${error}`);
      }
    }

    if (!videoUrl) {
      throw new Error(
        `Video generation timeout after ${maxAttempts * 5} seconds`
      );
    }

    // Step 3: Download the video
    console.log("⬇️ Downloading video from HeyGen...");
    const videoResponse = await fetch(videoUrl);

    if (!videoResponse.ok) {
      throw new Error(`Failed to download video: ${videoResponse.status}`);
    }

    const buffer = Buffer.from(await videoResponse.arrayBuffer());
    await fs.writeFile(cachedPath, buffer);

    console.log(
      `✅ Avatar video saved: ${cachedPath} (${(
        buffer.length /
        1024 /
        1024
      ).toFixed(2)} MB)`
    );
    return cachedPath;
  } catch (error) {
    console.error("❌ HeyGen avatar generation failed:", error);
    console.error("Error details:", {
      message: error.message,
      stack: error.stack,
    });
    throw new Error(`HeyGen avatar generation failed: ${error.message}`);
  }
}
