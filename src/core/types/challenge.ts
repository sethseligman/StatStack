/**
 * Base interface for player data in any challenge
 */
export interface BasePlayerData {
  name: string;
  teams: string[];
  nicknames?: string[];
}

/**
 * Generic interface for challenge-specific player data
 */
export interface PlayerData extends BasePlayerData {
  [key: string]: any; // Allow challenge-specific fields
}

/**
 * Interface defining the structure required for any game challenge configuration in StatStack.
 * This interface abstracts the core functionality needed for different types of challenges
 * (QB Wins, Defensive Sacks, etc.) while maintaining a consistent interface.
 */
export interface ChallengeConfig<T extends BasePlayerData = BasePlayerData> {
  /**
   * Unique identifier for the challenge type
   * Example: "qb-wins", "defensive-sacks"
   */
  id: string;

  /**
   * Display title for the challenge
   * Example: "QB Career Wins Challenge"
   */
  title: string;

  /**
   * Detailed description of the challenge and its rules
   * Example: "Name quarterbacks who have won the most games for each NFL team..."
   */
  description: string;

  /**
   * Validates if a player is eligible for the current team
   * @param playerName - Name of the player to validate
   * @param team - Current team to validate against
   * @returns The player data if valid, null otherwise
   */
  validatePlayer(playerName: string, team: string | null): T | null;

  /**
   * Calculates the score for a player based on their stats and help usage
   * @param playerName - Name of the player to score
   * @param isHelpUsed - Whether help was used to find this player
   * @returns number representing the points awarded
   */
  scorePlayer(playerName: string, isHelpUsed: boolean): number;

  /**
   * Retrieves the relevant stat for a player
   * @param playerName - Name of the player to get stats for
   * @returns The player's stat value or null if not found
   */
  getStat(playerName: string): number | null;

  /**
   * Returns a feedback message for a player based on their performance
   * @param playerName - Name of the player
   * @param stat - The player's stat value
   * @returns A feedback message string or null if no feedback should be shown
   */
  getFeedbackMessage?(playerName: string, stat: number): string | null;

  /**
   * Map of player data containing all relevant information
   * The structure of the inner object is defined by the generic type T
   */
  data: Record<string, T>;

  /**
   * Maximum number of rounds for this challenge
   * Defaults to 20 if not specified
   */
  maxRounds?: number;
}

export interface ChallengeMetadata {
  id: string;           // e.g., 'qb-wins', 'defensive-sacks'
  title: string;        // e.g., 'QB Career Wins'
  description: string;  // Brief description of the challenge
  accentColor: string;
  enabled: boolean;     // Whether the challenge is available to play
}

// Registry of all available challenges
export const CHALLENGES: Record<string, ChallengeMetadata> = {
  'qb-wins': {
    id: 'qb-wins',
    title: 'QB Wins Challenge',
    description: 'Score as many wins as you can. No repeats.',
    accentColor: '#1e3a8a', // deep navy
    enabled: true
  },
  'defensive-sacks': {
    id: 'defensive-sacks',
    title: 'Sacks Challenge',
    description: "Rack up career sacks. Name the NFL's greatest pass rushers.",
    accentColor: '#991b1b', // deep red
    enabled: false
  }
}; 