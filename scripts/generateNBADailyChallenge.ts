// scripts/generateNBADailyChallenge.ts
// Script to generate and upload NBA daily challenges to Firestore
// Usage: npx ts-node scripts/generateNBADailyChallenge.ts YYYY-MM-DD

import admin from "firebase-admin";
import path from "path";
import process from "process";
import { readFileSync } from "fs";
import { addDays, format } from "date-fns";
import { calculateNBAOptimalScore } from "../src/utils/nbaScoreCalculator.ts";

// NBA Teams (extracted from nbaData.ts)
const NBA_TEAMS = [
  "76ers", "Bucks", "Bulls", "Cavaliers", "Celtics", "Clippers", "Grizzlies", 
  "Hawks", "Heat", "Hornets", "Jazz", "Kings", "Knicks", "Lakers", "Magic", 
  "Mavericks", "Nets", "Nuggets", "Pacers", "Pelicans", "Pistons", "Raptors", 
  "Rockets", "Spurs", "Suns", "Thunder", "Timberwolves", "Trail Blazers", 
  "Warriors", "Wizards"
];

// Historical teams that are no longer active
const HISTORICAL_NBA_TEAMS = [
  "Bullets", "Braves", "Nationals", "Packers", "Royals", "SuperSonics"
];

// All NBA teams including historical ones
const ALL_NBA_TEAMS = [...NBA_TEAMS, ...HISTORICAL_NBA_TEAMS];

const SERVICE_ACCOUNT_PATH = "/Users/sethseligman/keys/statstack-lite-firebase-adminsdk-fbsvc-ce159ce3f6.json";

function pickTeamsWithSoftRepeats(allTeams: string[], totalRounds: number = 20): string[] {
  // Step 1: Shuffle and pick unique teams
  const shuffled = [...allTeams].sort(() => Math.random() - 0.5);
  const picks = shuffled.slice(0, totalRounds);

  // Step 2: Soft repeat logic: randomly replace 1–2 picks with earlier teams
  const numRepeats = Math.floor(Math.random() * 2) + 1; // 1–2 repeats
  for (let i = 0; i < numRepeats; i++) {
    const repeatFromIndex = Math.floor(Math.random() * (totalRounds - numRepeats - 1));
    const repeatToIndex = totalRounds - 1 - i; // Replace end picks
    picks[repeatToIndex] = picks[repeatFromIndex];
  }

  // Step 3: Shuffle the final picks so repeats are not always at the end
  for (let i = picks.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [picks[i], picks[j]] = [picks[j], picks[i]];
  }

  return picks;
}

function usageAndExit() {
  console.log("Usage: npx ts-node scripts/generateNBADailyChallenge.ts YYYY-MM-DD");
  process.exit(1);
}



async function main(dateStr: string) {
  console.log("🏀 Starting NBA daily challenge generation");

  // Generate teams for both Quick Stack (10 rounds) and Deep Stack (20 rounds)
  const quickTeams = pickTeamsWithSoftRepeats(ALL_NBA_TEAMS, 10);
  const deepTeams = pickTeamsWithSoftRepeats(ALL_NBA_TEAMS, 20);
  
  console.log("✅ Quick Stack team selection complete:", quickTeams);
  console.log("✅ Deep Stack team selection complete:", deepTeams);

  // Calculate optimal scores for both challenges
  console.log("🧮 Calculating NBA optimal scores...");
  let quickOptimalScoreResult, deepOptimalScoreResult;
  
  try {
    quickOptimalScoreResult = await calculateNBAOptimalScore(quickTeams);
    console.log("✅ Quick Stack optimal score calculated:", {
      maxScore: quickOptimalScoreResult.maxScore,
      resultType: quickOptimalScoreResult.resultType
    });
  } catch (err) {
    console.error("❌ Error calculating Quick Stack optimal score:", err);
    console.error("Quick Stack teams input:", quickTeams);
    throw err;
  }

  // For Deep Stack, use greedy algorithm directly to avoid memory issues
  console.log("🔄 Using greedy algorithm for Deep Stack (20 teams) to avoid memory issues...");
  
  try {
    const { calculateGreedyNBAScore } = await import("../src/utils/nbaScoreCalculator.ts");
    const greedyResult = calculateGreedyNBAScore(deepTeams);
    
    deepOptimalScoreResult = {
      maxScore: greedyResult.score,
      optimalPicks: greedyResult.picks,
      resultType: "greedy-algorithm",
      usedTimeout: false,
      usedGreedy: true
    };
    
    console.log("✅ Deep Stack greedy score calculated:", {
      maxScore: deepOptimalScoreResult.maxScore,
      resultType: deepOptimalScoreResult.resultType
    });
  } catch (err) {
    console.error("❌ Error calculating Deep Stack greedy score:", err);
    console.error("Deep Stack teams input:", deepTeams);
    throw err;
  }

  // Initialize Firestore
  try {
    const serviceAccount = JSON.parse(readFileSync(SERVICE_ACCOUNT_PATH, 'utf8'));
    // Debug logging for admin object
    console.log("🛠️ admin object keys:", Object.keys(admin));
    console.log("🔍 admin.apps:", admin.apps);
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
      });
    }
    console.log("✅ Firebase Admin initialized");
  } catch (err) {
    console.error("❌ Error initializing Firebase Admin:", err);
    throw err;
  }

  console.log("📅 Using date:", dateStr);
  
  // Create documents for both challenge types with NBA-specific naming
  const quickDocRef = admin.firestore().collection("dailyChallenges").doc(`nba-${dateStr}-quick`);
  const deepDocRef = admin.firestore().collection("dailyChallenges").doc(`nba-${dateStr}-deep`);

  const quickPayload = {
    teams: quickTeams,
    optimalScore: quickOptimalScoreResult.maxScore,
    optimalPicks: quickOptimalScoreResult.optimalPicks,
    createdAt: new Date().toISOString(),
    challengeType: "nba-points" // Add challenge type identifier
  };

  const deepPayload = {
    teams: deepTeams,
    optimalScore: deepOptimalScoreResult.maxScore,
    optimalPicks: deepOptimalScoreResult.optimalPicks,
    createdAt: new Date().toISOString(),
    challengeType: "nba-points" // Add challenge type identifier
  };

  console.log("Will write NBA Quick Stack to document:", `nba-${dateStr}-quick`);
  console.log("Will write NBA Deep Stack to document:", `nba-${dateStr}-deep`);

  try {
    await quickDocRef.set(quickPayload);
    console.log(`✅ NBA Quick Stack challenge saved to Firestore for ${dateStr}`);
    console.log("📊 Quick Stack payload:", JSON.stringify(quickPayload, null, 2));
  } catch (err) {
    console.error(`❌ NBA Quick Stack Firestore write failed:`, err);
    console.error("📦 Quick Stack payload:", JSON.stringify(quickPayload, null, 2));
    throw err;
  }

  try {
    await deepDocRef.set(deepPayload);
    console.log(`✅ NBA Deep Stack challenge saved to Firestore for ${dateStr}`);
    console.log("📊 Deep Stack payload:", JSON.stringify(deepPayload, null, 2));
  } catch (err) {
    console.error(`❌ NBA Deep Stack Firestore write failed:`, err);
    console.error("📦 Deep Stack payload:", JSON.stringify(deepPayload, null, 2));
    throw err;
  }
}

async function generate30Days() {
  for (let i = 0; i < 30; i++) {
    const date = addDays(new Date(), i);
    const dateStr = format(date, "yyyy-MM-dd");
    console.log(`📆 Generating NBA challenges for ${dateStr}`);
    try {
      await main(dateStr);
    } catch (err) {
      console.error(`❌ Failed to generate NBA challenges for ${dateStr}`, err);
    }
  }
}

// Main execution
if (process.argv.length < 3) {
  usageAndExit();
}

const dateArg = process.argv[2];

if (dateArg === "30days") {
  generate30Days();
} else {
  main(dateArg);
}
