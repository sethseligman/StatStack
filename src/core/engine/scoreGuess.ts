import { validateQB } from '../../data/qbData';

interface ScoreGuessResult {
  pointsAwarded: number;
  wasCorrect: boolean;
  wasAlreadyUsed: boolean;
  appliedHelpPenalty: boolean;
}

/**
 * Scores a player guess for a given team
 * @param playerName - The name of the player being guessed
 * @param team - The team the player is being guessed for
 * @param usedPlayers - Array of player names that have already been used
 * @param isHelpUsed - Whether help was used for this guess
 * @returns Object containing scoring results
 */
export function scoreGuess(
  playerName: string,
  team: string | null,
  usedPlayers: string[],
  isHelpUsed: boolean
): ScoreGuessResult {
  // Initialize result object
  const result: ScoreGuessResult = {
    pointsAwarded: 0,
    wasCorrect: false,
    wasAlreadyUsed: false,
    appliedHelpPenalty: false
  };

  // Check if player was already used
  if (usedPlayers.includes(playerName)) {
    result.wasAlreadyUsed = true;
    return result;
  }

  // Validate the player for the team
  const validatedPlayer = validateQB(playerName, team);
  if (!validatedPlayer) {
    return result;
  }

  // Player is valid and not used - award points
  result.wasCorrect = true;
  result.pointsAwarded = validatedPlayer.wins;

  // Apply help penalty if help was used
  if (isHelpUsed) {
    result.appliedHelpPenalty = true;
    result.pointsAwarded = Math.floor(result.pointsAwarded / 2);
  }

  return result;
} 