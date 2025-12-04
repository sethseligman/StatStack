import { generateGameSessionKey, generateGameSessionMetaKey, getTodayDateKey } from './date';
import { Pick } from '../core/types/game';
import { BasePlayerData } from '../core/types/challenge';

/**
 * Game session data structure stored in localStorage
 */
export interface GameSessionData {
  started: boolean;
  picks: Pick<BasePlayerData>[];
  score: number;
  timestamp: number;
  gameStartTime?: number;
  gameEndTime?: number;
  completed?: boolean;
  duration?: number;
  optimalScore?: number;
  optimalPicks?: Array<{ team: string; qb: string; wins: number }>;
  teams?: string[];
}

/**
 * Game session metadata stored separately
 */
export interface GameSessionMeta {
  optimalScore: number;
  optimalPicks: Array<{ team: string; qb: string; wins: number }>;
  timestamp: number;
  gameStartTime?: number;
  gameEndTime?: number;
}

/**
 * Game session status
 */
export type GameSessionStatus = 'not-started' | 'in-progress' | 'completed';

/**
 * Options for saving game session
 */
export interface SaveGameSessionOptions {
  gameId: string;
  mode: string;
  date?: Date;
  sessionData: Partial<GameSessionData>;
  meta?: Partial<GameSessionMeta>;
}

/**
 * Options for loading game session
 */
export interface LoadGameSessionOptions {
  gameId: string;
  mode: string;
  date?: Date;
}

/**
 * Result of loading a game session
 */
export interface LoadGameSessionResult {
  session: GameSessionData | null;
  meta: GameSessionMeta | null;
  status: GameSessionStatus;
}

/**
 * Saves a game session to localStorage
 * Merges with existing data if present
 */
export function saveGameSession({
  gameId,
  mode,
  date,
  sessionData,
  meta,
}: SaveGameSessionOptions): void {
  try {
    const key = generateGameSessionKey(gameId, mode, date);
    
    // Load existing session if present
    const existing = loadGameSessionRaw(key);
    const mergedSession: GameSessionData = {
      ...existing?.session,
      ...sessionData,
      timestamp: Date.now(),
    };

    // Ensure started is true if we have picks or score
    if (mergedSession.picks && mergedSession.picks.length > 0) {
      mergedSession.started = true;
    }

    localStorage.setItem(key, JSON.stringify(mergedSession));

    // Save metadata if provided
    if (meta) {
      const metaKey = generateGameSessionMetaKey(gameId, mode, date);
      const existingMeta = loadGameSessionMetaRaw(metaKey);
      const mergedMeta: GameSessionMeta = {
        ...existingMeta,
        ...meta,
        timestamp: Date.now(),
      };
      localStorage.setItem(metaKey, JSON.stringify(mergedMeta));
    }

    console.log('💾 Saved game session:', { key, session: mergedSession, meta });
  } catch (error) {
    console.error('❌ Error saving game session:', error);
    throw error;
  }
}

/**
 * Loads a game session from localStorage
 */
export function loadGameSession({
  gameId,
  mode,
  date,
}: LoadGameSessionOptions): LoadGameSessionResult {
  try {
    const key = generateGameSessionKey(gameId, mode, date);
    const metaKey = generateGameSessionMetaKey(gameId, mode, date);

    const session = loadGameSessionRaw(key);
    const meta = loadGameSessionMetaRaw(metaKey);

    // Determine status
    let status: GameSessionStatus = 'not-started';
    if (session) {
      if (session.completed) {
        status = 'completed';
      } else if (session.started || (session.picks && session.picks.length > 0)) {
        status = 'in-progress';
      }
    }

    return {
      session,
      meta,
      status,
    };
  } catch (error) {
    console.error('❌ Error loading game session:', error);
    return {
      session: null,
      meta: null,
      status: 'not-started',
    };
  }
}

/**
 * Checks if a game session is completed
 */
export function isGameSessionCompleted({
  gameId,
  mode,
  date,
}: LoadGameSessionOptions): boolean {
  const result = loadGameSession({ gameId, mode, date });
  return result.status === 'completed';
}

/**
 * Creates an initial game session state
 */
export function createInitialGameSession({
  gameId,
  mode,
  date,
  teams,
  optimalScore,
  optimalPicks,
}: {
  gameId: string;
  mode: string;
  date?: Date;
  teams?: string[];
  optimalScore?: number;
  optimalPicks?: Array<{ team: string; qb: string; wins: number }>;
}): void {
  const key = generateGameSessionKey(gameId, mode, date);
  
  // Only create if it doesn't already exist
  const existing = loadGameSessionRaw(key);
  if (existing) {
    console.log('📋 Initial session already exists, skipping creation');
    return;
  }

  const initialSession: GameSessionData = {
    started: true,
    picks: [],
    score: 0,
    timestamp: Date.now(),
    gameStartTime: Date.now(),
    teams,
    optimalScore,
    optimalPicks,
  };

  localStorage.setItem(key, JSON.stringify(initialSession));
  console.log('📋 Created initial game session:', { key, session: initialSession });
}

/**
 * Updates game session with new pick and score
 */
export function updateGameSessionWithPick({
  gameId,
  mode,
  date,
  picks,
  teamSequence,
  calculateScore,
}: {
  gameId: string;
  mode: string;
  date?: Date;
  picks: Pick<BasePlayerData>[];
  teamSequence: string[];
  calculateScore: (picks: Pick<BasePlayerData>[]) => number;
}): void {
  const calculatedScore = calculateScore(picks);
  
  saveGameSession({
    gameId,
    mode,
    date,
    sessionData: {
      picks,
      score: calculatedScore,
      teams: teamSequence,
    },
  });
}

/**
 * Marks a game session as completed
 */
export function completeGameSession({
  gameId,
  mode,
  date,
  picks,
  score,
  duration,
  optimalScore,
  optimalPicks,
  gameStartTime,
  gameEndTime,
}: {
  gameId: string;
  mode: string;
  date?: Date;
  picks: Pick<BasePlayerData>[];
  score: number;
  duration?: number;
  optimalScore?: number;
  optimalPicks?: Array<{ team: string; qb: string; wins: number }>;
  gameStartTime?: number;
  gameEndTime?: number;
}): void {
  const key = generateGameSessionKey(gameId, mode, date);
  const metaKey = generateGameSessionMetaKey(gameId, mode, date);

  const completedSession: GameSessionData = {
    started: true,
    picks,
    score,
    timestamp: Date.now(),
    completed: true,
    duration,
    optimalScore,
    optimalPicks,
    gameStartTime,
    gameEndTime,
    teams: picks.map(pick => pick.team),
  };

  localStorage.setItem(key, JSON.stringify(completedSession));

  // Save metadata
  if (optimalScore !== undefined || optimalPicks) {
    const meta: GameSessionMeta = {
      optimalScore: optimalScore ?? 0,
      optimalPicks: optimalPicks ?? [],
      timestamp: Date.now(),
      gameStartTime,
      gameEndTime,
    };
    localStorage.setItem(metaKey, JSON.stringify(meta));
  }

  console.log('✅ Completed game session:', { key, session: completedSession });
}

/**
 * Clears a game session from localStorage
 */
export function clearGameSession({
  gameId,
  mode,
  date,
}: LoadGameSessionOptions): void {
  try {
    const key = generateGameSessionKey(gameId, mode, date);
    const metaKey = generateGameSessionMetaKey(gameId, mode, date);
    
    localStorage.removeItem(key);
    localStorage.removeItem(metaKey);
    
    console.log('🗑️ Cleared game session:', { key, metaKey });
  } catch (error) {
    console.error('❌ Error clearing game session:', error);
  }
}

/**
 * Internal helper to load raw session data
 */
function loadGameSessionRaw(key: string): GameSessionData | null {
  try {
    const data = localStorage.getItem(key);
    if (!data) return null;
    return JSON.parse(data) as GameSessionData;
  } catch (error) {
    console.error('❌ Error parsing game session:', error);
    return null;
  }
}

/**
 * Internal helper to load raw metadata
 */
function loadGameSessionMetaRaw(metaKey: string): GameSessionMeta | null {
  try {
    const data = localStorage.getItem(metaKey);
    if (!data) return null;
    return JSON.parse(data) as GameSessionMeta;
  } catch (error) {
    console.error('❌ Error parsing game session meta:', error);
    return null;
  }
}

/**
 * Gets today's game session status for a given game and mode
 */
export function getTodayGameSessionStatus(
  gameId: string,
  mode: string
): LoadGameSessionResult {
  return loadGameSession({
    gameId,
    mode,
    date: new Date(),
  });
}



