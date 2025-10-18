import fs from 'fs/promises';
import path from 'path';

const TEMP_DIR = path.resolve("backend", "temp");
const MAX_CACHE_AGE = 24 * 60 * 60 * 1000; // 24 hours

export async function cleanTempFiles(files) {
  for (const file of files) {
    try {
      await fs.unlink(file);
      console.log(`🧹 Cleaned up: ${file}`);
    } catch (err) {
      console.warn(`⚠️ Failed to clean up ${file}:`, err.message);
    }
  }
}

export async function cleanupOldCache() {
  try {
    const now = Date.now();
    const files = await fs.readdir(TEMP_DIR);
    
    for (const file of files) {
      const filePath = path.join(TEMP_DIR, file);
      const stats = await fs.stat(filePath);
      
      // If file is older than MAX_CACHE_AGE, delete it
      if (now - stats.mtime.getTime() > MAX_CACHE_AGE) {
        await fs.unlink(filePath);
        console.log(`🧹 Cleaned old cache: ${file}`);
      }
    }
  } catch (err) {
    console.error('❌ Cache cleanup failed:', err);
  }
}
