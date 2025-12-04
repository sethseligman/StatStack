import { getTodayDateKey } from '../utils/date';

export interface GameMode {
  label: string;
  rounds: number;
  fetchDocId: (date: string) => string | null;
}

export interface GameConfig {
  id: string;
  name: string;
  modes: {
    [key: string]: GameMode;
  };
}

export const gameRegistry: Record<string, GameConfig> = {
  'qb-wins-quick': {
    id: 'qb-wins-quick',
    name: 'QB Wins - Quick Stack',
    modes: {
      daily: {
        label: 'Quick Stack',
        rounds: 10,
        fetchDocId: (date: string) => `${date}-quick`,
      },
      practice: {
        label: 'Practice',
        rounds: 10,
        fetchDocId: () => null,
      },
    },
  },
  'qb-wins-deep': {
    id: 'qb-wins-deep',
    name: 'QB Wins - Deep Stack',
    modes: {
      daily: {
        label: 'Deep Stack',
        rounds: 20,
        fetchDocId: (date: string) => `${date}-deep`,
      },
      practice: {
        label: 'Practice',
        rounds: 20,
        fetchDocId: () => null,
      },
    },
  },
  // NBA Career Points Challenge
  'nba-points-quick': {
    id: 'nba-points-quick',
    name: 'NBA Points - Quick Stack',
    modes: {
      daily: {
        label: 'Quick Stack',
        rounds: 10,
        fetchDocId: (date: string) => `nba-${date}-quick`,
      },
      practice: {
        label: 'Practice',
        rounds: 10,
        fetchDocId: () => null,
      },
    },
  },
  'nba-points-deep': {
    id: 'nba-points-deep',
    name: 'NBA Points - Deep Stack',
    modes: {
      daily: {
        label: 'Deep Stack',
        rounds: 20,
        fetchDocId: (date: string) => `nba-${date}-deep`,
      },
      practice: {
        label: 'Practice',
        rounds: 20,
        fetchDocId: () => null,
      },
    },
  },
};

// Helper functions (optional, for future use)
export const getGameConfig = (gameId: string): GameConfig | undefined => gameRegistry[gameId];
export const getGameModeConfig = (gameId: string, mode: string): GameMode | undefined => getGameConfig(gameId)?.modes[mode];
export const getAllGames = (): GameConfig[] => Object.values(gameRegistry);
export const getGameModes = (gameId: string): Record<string, GameMode> | undefined => getGameConfig(gameId)?.modes;
export const getDailyChallengeDocId = (gameId: string, mode: string, date?: string): string | null => {
  const modeConfig = getGameModeConfig(gameId, mode);
  if (!modeConfig) return null;
  const targetDate = date || getTodayDateKey();
  return modeConfig.fetchDocId(targetDate);
}; 