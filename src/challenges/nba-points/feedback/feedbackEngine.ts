import { 
  NBA_FEEDBACK_MAP, 
  GENERIC_HYPE_LINES, 
  LOW_SCORE_ZINGERS, 
  HELP_PENALTY_BURNS 
} from './feedbackLines';

// Helper function to pick a random item from an array
function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// Helper function to replace placeholders in feedback messages
function replacePlaceholders(message: string, points: number): string {
  return message.replace(/{points}/g, points.toString());
}

/**
 * Returns a feedback message based on the player's performance and context
 * @param playerName - Name of the player
 * @param points - Number of career points the player has
 * @param context - Optional context object with additional information
 * @returns A feedback message string or null if no feedback should be shown
 */
export function getFeedbackMessage(
  playerName: string, 
  points: number, 
  context?: { usedHelp?: boolean }
): string | null {
  // If help was used, return a help penalty burn
  if (context?.usedHelp) {
    return pickRandom(HELP_PENALTY_BURNS);
  }

  // For high-score picks (20,000+ points)
  if (points >= 20000) {
    const nbaLines = NBA_FEEDBACK_MAP[playerName] || [];
    const useNBALine = nbaLines.length > 0 && Math.random() < 0.5;

    if (useNBALine) {
      return pickRandom(nbaLines);
    }

    return pickRandom(GENERIC_HYPE_LINES);
  }

  // For low-score picks (< 5,000 points)
  if (points < 5000) {
    const message = pickRandom(LOW_SCORE_ZINGERS);
    return replacePlaceholders(message, points);
  }

  // No feedback for mid-tier scores (5,000-19,999 points)
  return null;
} 