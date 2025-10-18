import { generateSlide } from "./src/services/slideGenerator.js";

async function testSlideGeneration() {
  try {
    console.log("🧪 Starting slide generation test...");
    
    const testData = {
      teamA: "Mumbai Indians",
      teamB: "Chennai Super Kings",
      matchInfo: {
        match_year: "2024",
        teamA_score: "180/4",
        teamB_score: "175/8"
      },
      segmentText: "Test segment text for slide generation",
      chartData: {
        labels: ["1", "2", "3", "4", "5"],
        runs: [10, 20, 30, 40, 50],
        colors: ["#ff0000", "#00ff00", "#0000ff", "#ffff00", "#ff00ff"]
      }
    };

    const result = await generateSlide(testData, "test-slide.png");
    console.log("✅ Test completed successfully:", result);
  } catch (error) {
    console.error("❌ Test failed:", error);
  }
}

testSlideGeneration();