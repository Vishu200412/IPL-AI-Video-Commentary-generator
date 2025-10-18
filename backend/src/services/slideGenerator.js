import puppeteer from "puppeteer";
import path from "path";
import fs from "fs/promises";

const TEMP_DIR = path.resolve("backend", "temp");
let browser = null;

// Initialize browser once and reuse
async function getBrowser() {
  if (!browser) {
    console.log("🌐 Launching Puppeteer browser...");
    browser = await puppeteer.launch({
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
        "--disable-software-rasterizer",
        "--disable-extensions",
      ],
      executablePath: process.env.CHROME_PATH || undefined,
      protocolTimeout: 180000, // 3 minutes
    });
    console.log("✅ Browser launched successfully");
  }
  return browser;
}

// Cleanup on exit
process.on("SIGINT", async () => {
  if (browser) {
    console.log("🛑 Closing browser...");
    await browser.close();
  }
  process.exit(0);
});

process.on("SIGTERM", async () => {
  if (browser) {
    await browser.close();
  }
  process.exit(0);
});

function getHtmlTemplate({ teamA, teamB, matchInfo, segmentId }) {
  const baseStyle = `
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body {
        font-family: 'Arial', sans-serif;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        width: 1280px;
        height: 720px;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 40px;
      }
      .container { width: 100%; height: 100%; }
      h1 { font-size: 56px; text-align: center; margin-bottom: 20px; }
      h2 { font-size: 42px; margin-bottom: 30px; }
      h3 { font-size: 28px; margin: 10px 0; }
      p { font-size: 24px; margin: 8px 0; }
      .score-box {
        background: rgba(255,255,255,0.15);
        padding: 30px;
        border-radius: 15px;
        text-align: center;
        margin: 20px;
      }
      .chart-container {
        background: rgba(255,255,255,0.1);
        padding: 20px;
        border-radius: 15px;
        width: 500px;
        margin: 20px auto;
      }
      .flex { display: flex; justify-content: space-around; align-items: center; }
      .winner { font-size: 48px; color: #FFD700; font-weight: bold; margin-top: 40px; }
    </style>
  `;

  // Segment 1: Intro - Just team names
  if (segmentId === 1) {
    return `
      <!DOCTYPE html>
      <html>
      <head><meta charset="UTF-8">${baseStyle}</head>
      <body>
        <div class="container">
          <h1>${teamA} vs ${teamB}</h1>
          <h2 style="text-align: center;">IPL ${
            matchInfo.match_year || "N/A"
          }</h2>
        </div>
      </body>
      </html>
    `;
  }

  // Segment 2: Team A Performance
  if (segmentId === 2) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        ${baseStyle}
      </head>
      <body>
        <div class="container">
          <h2>${teamA} Batting Performance</h2>
          <div class="flex">
            <div class="chart-container">
              <canvas id="chart" width="400" height="300"></canvas>
            </div>
            <div class="score-box">
              <h3>Top Scorer</h3>
              <p style="font-size: 32px; color: #FFD700;">${matchInfo.teamA_top_scorer.player}</p>
              <p style="font-size: 48px; font-weight: bold;">${matchInfo.teamA_top_scorer.runs} runs</p>
            </div>
          </div>
        </div>
        <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
        <script>
          const ctx = document.getElementById('chart').getContext('2d');
          new Chart(ctx, {
            type: 'bar',
            data: {
              labels: ['Fours', 'Sixes'],
              datasets: [{
                label: 'Boundaries',
                data: [${matchInfo.teamA_fours}, ${matchInfo.teamA_sixes}],
                backgroundColor: ['#4CAF50', '#FF6384']
              }]
            },
            options: {
              responsive: false,
              scales: { y: { beginAtZero: true, ticks: { color: '#fff' } } },
              plugins: { legend: { display: false } }
            }
          });
        </script>
      </body>
      </html>
    `;
  }

  // Segment 3: Team B Performance
  if (segmentId === 3) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        ${baseStyle}
      </head>
      <body>
        <div class="container">
          <h2>${teamB} Batting Performance</h2>
          <div class="flex">
            <div class="chart-container">
              <canvas id="chart" width="400" height="300"></canvas>
            </div>
            <div class="score-box">
              <h3>Top Scorer</h3>
              <p style="font-size: 32px; color: #FFD700;">${matchInfo.teamB_top_scorer.player}</p>
              <p style="font-size: 48px; font-weight: bold;">${matchInfo.teamB_top_scorer.runs} runs</p>
            </div>
          </div>
        </div>
        <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
        <script>
          const ctx = document.getElementById('chart').getContext('2d');
          new Chart(ctx, {
            type: 'bar',
            data: {
              labels: ['Fours', 'Sixes'],
              datasets: [{
                label: 'Boundaries',
                data: [${matchInfo.teamB_fours}, ${matchInfo.teamB_sixes}],
                backgroundColor: ['#4CAF50', '#FF6384']
              }]
            },
            options: {
              responsive: false,
              scales: { y: { beginAtZero: true, ticks: { color: '#fff' } } },
              plugins: { legend: { display: false } }
            }
          });
        </script>
      </body>
      </html>
    `;
  }

  // Segment 4: Final Result
  if (segmentId === 4) {
    return `
      <!DOCTYPE html>
      <html>
      <head><meta charset="UTF-8">${baseStyle}</head>
      <body>
        <div class="container">
          <h2 style="text-align: center;">Match Result</h2>
          <div class="flex">
            <div class="score-box">
              <h3>${teamA}</h3>
              <p style="font-size: 64px; font-weight: bold;">${matchInfo.teamA_score}</p>
            </div>
            <div class="score-box">
              <h3>${teamB}</h3>
              <p style="font-size: 64px; font-weight: bold;">${matchInfo.teamB_score}</p>
            </div>
          </div>
          <div class="winner" style="text-align: center;">
            🏆 Winner: ${matchInfo.winner}
          </div>
        </div>
      </body>
      </html>
    `;
  }

  return "<html><body>Error: Invalid segment</body></html>";
}

export async function generateSlide(data, outputFilename) {
  const outputPath = path.join(TEMP_DIR, outputFilename);
  let page = null;

  try {
    console.log(`🎨 Generating slide ${data.segmentId}...`);

    await fs.mkdir(TEMP_DIR, { recursive: true });

    const browserInstance = await getBrowser();
    page = await browserInstance.newPage();

    await page.setViewport({ width: 1280, height: 720 });

    const html = getHtmlTemplate(data);
    await page.setContent(html, {
      waitUntil: "networkidle0",
      timeout: 60000,
    });

    // Only wait for Chart.js on slides 2 and 3
    if (data.segmentId === 2 || data.segmentId === 3) {
      try {
        await page.waitForFunction(() => typeof Chart !== "undefined", {
          timeout: 10000,
        });
        await new Promise((resolve) => setTimeout(resolve, 2000));
      } catch (err) {
        console.warn("Chart.js load timeout, proceeding anyway...");
      }
    } else {
      // For slides without charts, just a small delay
      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    await page.screenshot({
      path: outputPath,
      type: "png",
      fullPage: false,
    });

    console.log(`✅ Slide ${data.segmentId} generated: ${outputPath}`);

    await page.close();
    return outputPath;
  } catch (error) {
    console.error(
      `❌ Slide ${data.segmentId} generation failed:`,
      error.message
    );

    if (page) {
      try {
        await page.close();
      } catch (e) {
        console.error("Failed to close page:", e);
      }
    }

    throw new Error(`Slide generation failed: ${error.message}`);
  }
}
