import { validateNBA, nbaDatabase } from '../../data/nbaData';
import type { ChallengeConfig, BasePlayerData } from '../../core/types/challenge';

// Define NBA-specific player data type
export interface NBAPlayerData extends BasePlayerData {
  points: number;
}

// NBA Career Points ChallengeConfig implementation
export const nbaPointsConfig: ChallengeConfig<NBAPlayerData> = {
  id: 'nba-points',
  title: 'NBA Career Points Challenge',
  description: 'Score as many career points as you can. No repeats.',
  data: nbaDatabase as Record<string, NBAPlayerData>,
  maxRounds: 20,

  // Checks if an NBA player is valid for the given team
  validatePlayer(playerName: string, team: string | null): NBAPlayerData | null {
    return validateNBA(playerName, team);
  },

  // Returns the player's career points, applying a 50% penalty if help was used
  scorePlayer(playerName: string, isHelpUsed: boolean): number {
    const player = nbaDatabase[playerName];
    if (!player) return 0;
    const points = player.points || 0;
    return isHelpUsed ? Math.floor(points / 2) : points;
  },

  // Returns the player's career points
  getStat(playerName: string): number | null {
    const player = nbaDatabase[playerName];
    return player ? player.points : null;
  },
}; 