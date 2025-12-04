import { updateRecentTeams } from '../../utils/teamSelection';

export interface AdvanceRoundResult {
  newRound: number;
  currentTeam: string | null;
  isGameOver: boolean;
  recentTeams: string[];
}

/**
 * Advances the game to the next round, handling team selection and game state updates.
 * This is a pure function that returns new state values without modifying external state.
 * Assumes teamSequence is always defined and complete.
 * 
 * @param currentRound - The current round number (1-based)
 * @param teamSequence - Array of teams for the current game
 * @param recentTeams - Array of recently shown teams (most recent first)
 * @param rounds - Total number of rounds for this game
 * @returns Object containing new round state and game status
 */
export function advanceRound(
  currentRound: number,
  teamSequence: string[],
  recentTeams: string[],
  rounds: number
): AdvanceRoundResult {
  console.log('🎯 Advancing round from:', currentRound, 'of', rounds);
  
  // Check if we've reached the end of the game
  if (currentRound >= rounds) {
    console.log('🎮 Game over - reached maximum rounds');
    return {
      newRound: rounds,
      currentTeam: null,
      isGameOver: true,
      recentTeams
    };
  }

  // Calculate new round number
  const newRound = currentRound + 1;
  console.log('🎯 Advancing to round:', newRound);

  // Get the next team from sequence
  const currentTeam = teamSequence[newRound - 1];
  console.log('🎯 Using team from sequence:', currentTeam);

  // Update recent teams history using the utility function
  const updatedRecentTeams = updateRecentTeams(recentTeams, currentTeam);
  console.log('🎯 Updated recent teams:', updatedRecentTeams);

  return {
    newRound,
    currentTeam,
    isGameOver: false,
    recentTeams: updatedRecentTeams
  };
} 