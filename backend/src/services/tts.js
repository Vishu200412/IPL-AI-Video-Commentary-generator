import fs from "fs/promises";
import path from "path";
import googleTTS from "google-tts-api";
import { hashText } from "../utils/hash.js";

const TEMP_DIR = path.resolve("backend", "temp");
await fs.mkdir(TEMP_DIR, { recursive: true });

export async function generateTTS(text) {
  const hashed = hashText(text);
  const cachedPath = path.join(TEMP_DIR, `tts_${hashed}.mp3`);

  try {
    await fs.access(cachedPath);
    console.log(`Using cached TTS audio: ${cachedPath}`);
    return cachedPath;
  } catch {
    // Proceed with fresh TTS generation
  }

  try {
    const url = googleTTS.getAudioUrl(text, {
      lang: "en-US",
      slow: false,
      host: "https://translate.google.com",
    });

    const response = await fetch(url);
    if (!response.ok) throw new Error(`TTS API error: ${response.status}`);

    const buffer = Buffer.from(await response.arrayBuffer());
    await fs.writeFile(cachedPath, buffer);

    console.log(`New TTS audio saved: ${cachedPath}`);
    return cachedPath;
  } catch (error) {
    console.error("TTS generation failed:", error);
    throw error;
  }
}
