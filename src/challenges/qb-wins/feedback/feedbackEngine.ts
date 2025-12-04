import { 
  QB_FEEDBACK_MAP, 
  GENERIC_HYPE_LINES, 
  LOW_SCORE_ZINGERS, 
  HELP_PENALTY_BURNS 
} from './feedbackLines';

// Helper function to pick a random item from an array
function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// Helper function to replace placeholders in feedback messages
function replacePlaceholders(message: string, wins: number): string {
  return message.replace(/{wins}/g, wins.toString());
}

/**
 * Returns a feedback message based on the player's performance and context
 * @param playerName - Name of the player
 * @param wins - Number of wins the player has
 * @param context - Optional context object with additional information
 * @returns A feedback message string or null if no feedback should be shown
 */
export function getFeedbackMessage(
  playerName: string, 
  wins: number, 
  context?: { usedHelp?: boolean }
): string | null {
  // If help was used, return a help penalty burn
  if (context?.usedHelp) {
    return pickRandom(HELP_PENALTY_BURNS);
  }

  // For high-score picks (100+ wins)
  if (wins >= 100) {
    const qbLines = QB_FEEDBACK_MAP[playerName] || [];
    const useQBLine = qbLines.length > 0 && Math.random() < 0.5;

    if (useQBLine) {
      return pickRandom(qbLines);
    }

    return pickRandom(GENERIC_HYPE_LINES);
  }

  // For low-score picks (< 20 wins)
  if (wins < 20) {
    const message = pickRandom(LOW_SCORE_ZINGERS);
    return replacePlaceholders(message, wins);
  }

  // No feedback for mid-tier scores (20-99 wins)
  return null;
} 