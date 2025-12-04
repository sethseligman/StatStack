import { Pick } from '../../../core/types/game';
import { NBAPlayerData } from '../config';

export interface GameOverFeedbackInput {
  score: number;
  efficiency: number; // 0–100
  bestScore: number;
  currentStreak: number;
  isStreakBroken: boolean;
  totalRounds: number;
  optimalScore: number;
  picks: Pick<NBAPlayerData>[];
}

// Feedback line categories for different scenarios
const NEW_PERSONAL_BEST_LINES = [
  "🔥 New PB!",
  "🔥 Personal Best Smashed!",
  "🔥 You just rewrote history!",
  "🔥 New record alert!",
  "🔥 Best game ever!",
];

const HIGH_EFFICIENCY_LINES = [
  "📈 Precision Pickin'",
  "📈 Surgical precision!",
  "📈 You're dialed in!",
  "📈 Elite efficiency!",
  "📈 Masterclass performance!",
];

const STREAK_CONTINUED_LINES = [
  "🎯 Keep the streak alive!",
  "🎯 Streak still burning!",
  "🎯 Unstoppable momentum!",
  "🎯 Fire still lit!",
  "🎯 Streak machine!",
];

const STREAK_BROKEN_LINES = [
  "💔 Streak broken — but you showed up",
  "💔 Streak snapped — come back stronger",
  "💔 Fire went out — time to reignite",
  "💔 Streak ended — but you're still hot",
  "💔 Chain broken — rebuild it tomorrow",
];

const MVP_PERFORMANCE_LINES = [
  "👑 You're today's MVP",
  "👑 MVP energy!",
  "👑 Crown this performance!",
  "👑 King/Queen of the day!",
  "👑 Elite status confirmed!",
];

const SOLID_PERFORMANCE_LINES = [
  "💪 Solid showing!",
  "💪 Good work today!",
  "💪 Respectable performance!",
  "💪 You held your own!",
  "💪 Decent outing!",
];

const LOW_EFFICIENCY_LINES = [
  "📉 Ice Cold — tough draw today",
  "📉 Rough day at the office",
  "📉 Cold streak continues",
  "📉 Tough sledding today",
  "📉 Not your day",
];

const BRICKFEST_LINES = [
  "🧱 Brickfest... regroup and run it back!",
  "🧱 Rough game — shake it off!",
  "🧱 Tough outing — bounce back!",
  "🧱 Not your finest hour",
  "🧱 Bad day — tomorrow's new",
];

const CLOSE_TO_OPTIMAL_LINES = [
  "🎯 Almost perfect!",
  "🎯 So close to optimal!",
  "🎯 Nearly flawless!",
  "🎯 Almost got it all!",
  "🎯 Close to perfection!",
];

const OPTIMAL_PERFORMANCE_LINES = [
  "⭐ Perfect game!",
  "⭐ Optimal achieved!",
  "⭐ Flawless execution!",
  "⭐ Textbook performance!",
  "⭐ Perfect score!",
];

// Helper function to pick a random line from an array
function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Returns dynamic, NBA Jam x SportsCenter style feedback for end-of-game scenarios
 * @param input - Game performance data
 * @returns Array of up to 2 motivational feedback lines
 */
export function getGameOverFeedback(input: GameOverFeedbackInput): string[] {
  const { score, efficiency, bestScore, currentStreak, isStreakBroken, optimalScore } = input;
  const feedback: string[] = [];

  // Check for new personal best (highest priority)
  if (score > bestScore) {
    feedback.push(pickRandom(NEW_PERSONAL_BEST_LINES));
  }

  // Check for optimal performance
  if (efficiency >= 99.5) {
    feedback.push(pickRandom(OPTIMAL_PERFORMANCE_LINES));
  } else if (efficiency >= 95) {
    feedback.push(pickRandom(CLOSE_TO_OPTIMAL_LINES));
  }

  // Check for high efficiency (if not already covered)
  if (efficiency >= 90 && feedback.length < 2) {
    feedback.push(pickRandom(HIGH_EFFICIENCY_LINES));
  }

  // Check streak status
  if (currentStreak > 0 && !isStreakBroken) {
    if (feedback.length < 2) {
      feedback.push(pickRandom(STREAK_CONTINUED_LINES));
    }
  } else if (isStreakBroken) {
    if (feedback.length < 2) {
      feedback.push(pickRandom(STREAK_BROKEN_LINES));
    }
  }

  // Check for MVP-level performance (high score relative to optimal)
  if (efficiency >= 85 && score >= optimalScore * 0.85 && feedback.length < 2) {
    feedback.push(pickRandom(MVP_PERFORMANCE_LINES));
  }

  // Check for solid performance (if no other feedback)
  if (feedback.length === 0 && efficiency >= 60) {
    feedback.push(pickRandom(SOLID_PERFORMANCE_LINES));
  }

  // Check for low efficiency
  if (efficiency < 50 && feedback.length < 2) {
    feedback.push(pickRandom(LOW_EFFICIENCY_LINES));
  }

  // Check for very poor performance
  if (efficiency < 30 && feedback.length < 2) {
    feedback.push(pickRandom(BRICKFEST_LINES));
  }

  // Ensure we return at most 2 lines
  return feedback.slice(0, 2);
} 