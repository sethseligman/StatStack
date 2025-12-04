import { BasePlayerData } from './challenge';

// Shared types for all game engines

export type GameMode = 'normal' | 'expert';

export interface Team {
  id: string;
  name: string;
  logoUrl?: string;
}

export interface Player {
  id: string;
  name: string;
  teams: string[]; // e.g., ['nwe', 'tam']
  stats: Record<string, number>; // e.g., { wins: 251 }
}

export interface GameTurnResult {
  success: boolean;
  message: string;
  player?: Player;
  scoreChange?: number;
  score?: number;
}

export interface GameStateSnapshot {
  mode: GameMode;
  teamSequence: Team[];
  usedPlayers: Player[];
  currentRound: number;
  totalScore: number;
}

export interface GameConfig {
  roundsPerGame: number;
  statName: string;  // e.g., "wins", "sacks"
  statDisplayName: string;  // e.g., "Career Wins", "Career Sacks"
  minScoreForLeaderboard: number;
  validatePlayerForTeam: (input: string, team: string, usedPlayers: string[]) => { name: string; statValue: number; displayName: string; } | null;
  formatPlayerName: (input: string, name: string) => string;
  getSpecialEffectTrigger?: (playerName: string) => boolean;  // Optional special effect (like Brady effect)
}

export interface GameState {
  currentTeam: string | null;
  picks: Pick<any>[];
  isGameOver: boolean;
  showScore: boolean;
  usedPlayers: string[];
  totalScore: number;
  currentPickUsedHelp: boolean;
}

export interface Pick<T extends BasePlayerData> {
  player: T;
  stat: number;
  displayName: string;
  usedHelp: boolean;
  round: number;
  timestamp: number;
  team: string;
} 