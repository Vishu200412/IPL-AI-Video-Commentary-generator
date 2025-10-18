import ffmpeg from 'fluent-ffmpeg';
import path from 'path';

const TEMP_DIR = path.resolve("backend", "temp");
const slideImage = path.join(TEMP_DIR, "slide_1.png");
const avatarVideo = path.join(TEMP_DIR, "avatar_48e7ca2b92eb164620c52428b73ae559488ad8243847c0623e3f7b63d15f261d.mp4");
const outputVideo = path.join(TEMP_DIR, "frame_1.mp4");

async function testFFmpeg() {
  console.log('Testing FFmpeg overlay with smaller avatar...', {
    slide: slideImage,
    avatar: avatarVideo,
    output: outputVideo
  });

  return new Promise((resolve, reject) => {
    ffmpeg()
      .input(slideImage)  // Input 0: Slide image
      .inputOptions(['-loop 1'])  // Loop the image
      .input(avatarVideo)  // Input 1: Avatar video
      .complexFilter([
        // Scale down the avatar video to 240x240 (or adjust size as needed)
        '[1:v]scale=240:240[avatar]',
        // Overlay the scaled avatar on bottom right with 20px padding
        '[0:v][avatar]overlay=main_w-overlay_w-20:main_h-overlay_h-20'
      ])
      .outputOptions([
        '-c:v libx264',  // Video codec
        '-c:a aac',      // Audio codec
        '-shortest'      // Duration determined by shortest input
      ])
      .on('start', cmd => console.log('FFmpeg command:', cmd))
      .on('progress', progress => {
        console.log(`Processing: ${progress.percent?.toFixed(2)}%`);
      })
      .on('error', (err) => {
        console.error('FFmpeg error:', err);
        reject(err);
      })
      .on('end', () => {
        console.log('✅ Conversion complete');
        resolve();
      })
      .save(outputVideo);
  });
}

testFFmpeg().catch(console.error);