import { validateQB, qbDatabase } from '../../data/qbData';
import type { ChallengeConfig, BasePlayerData } from '../../core/types/challenge';

// Define QB-specific player data type
export interface QBPlayerData extends BasePlayerData {
  wins: number;
  ties?: number;
}

// QB Wins ChallengeConfig implementation
export const qbWinsConfig: ChallengeConfig<QBPlayerData> = {
  id: 'qb-wins',
  title: 'QB Career Wins Challenge',
  description: 'Score as many wins as you can. No repeats.',
  data: qbDatabase as Record<string, QBPlayerData>,
  maxRounds: 20,

  // Checks if a QB is valid for the given team
  validatePlayer(playerName: string, team: string | null): QBPlayerData | null {
    return validateQB(playerName, team);
  },

  // Returns the QB's win total, applying a 50% penalty if help was used
  scorePlayer(playerName: string, isHelpUsed: boolean): number {
    const qb = qbDatabase[playerName];
    if (!qb) return 0;
    const wins = qb.wins || 0;
    return isHelpUsed ? Math.floor(wins / 2) : wins;
  },

  // Returns the QB's win total
  getStat(playerName: string): number | null {
    const qb = qbDatabase[playerName];
    return qb ? qb.wins : null;
  },
}; 