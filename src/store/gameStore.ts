import { create } from 'zustand'
import { calculateOptimalScore } from '../utils/scoreCalculator.ts';
import { resetGameSequence } from '../utils/teamSelection';
import { Pick } from '../core/types/game';
import { QBPlayerData } from '../challenges/qb-wins/config';
import { completeGameSession } from '../utils/gameSessionPersistence';

export interface QB {
  qb: string;
  wins: number;
  displayName: string;
  team: string;
  usedHelp: boolean;
}

interface GameSession {
  currentGameId: string;
  mode: 'daily' | 'daily-deep' | 'practice' | null;
  currentTeam: string | null;
  picks: Pick<QBPlayerData>[];
  usedQBs: string[];
  isGameOver: boolean;
  showScore: boolean;
  totalScore: number;
  currentPickUsedHelp: boolean;
  scores: number[];
  optimalScore: number;
  optimalPicks: { team: string; qb: string; wins: number; }[];
  usedTimeout: boolean;
  gameStartTime: number | null;
  gameEndTime: number | null;
  feedbackMessage: string;
}

interface GameState {
  gameSession: GameSession;
  isEasyMode: boolean;
  isModeLocked: boolean;
  _hasHydrated: boolean;
  
  initializeGameSession: (gameId: string, mode: 'daily' | 'daily-deep' | 'practice') => void;
  setCurrentTeam: (team: string | null) => void;
  addPick: (pick: Pick<QBPlayerData>) => void;
  updateScore: (points: number) => void;
  toggleScore: () => void;
  setIsGameOver: (isOver: boolean) => void;
  clearScores: () => void;
  setCurrentPickUsedHelp: () => void;
  toggleEasyMode: () => void;
  setModeLocked: (locked: boolean) => void;
  calculateOptimalPath: () => void;
  setGameMode: (mode: 'daily' | 'daily-deep' | 'practice' | null) => void;
  setFeedbackMessage: (message: string) => void;
  setGameSessionPicks: (picks: Pick<QBPlayerData>[]) => void;
  setGameSessionTotalScore: (score: number) => void;
  setGameSessionOptimalScore: (score: number) => void;
  setGameSessionOptimalPicks: (picks: { team: string; qb: string; wins: number; }[]) => void;
  setGameSessionGameStartTime: (time: number) => void;
  setGameSessionIsGameOver: (isOver: boolean) => void;
  setGameSessionCurrentPickUsedHelp: (used: boolean) => void;
  setHasHydrated: (hydrated: boolean) => void;
}

const createDefaultGameSession = (): GameSession => ({
  currentGameId: 'qb-wins',
  mode: null,
  currentTeam: null,
  picks: [],
  usedQBs: [],
  isGameOver: false,
  showScore: false,
  totalScore: 0,
  currentPickUsedHelp: false,
  scores: [],
  optimalScore: 0,
  optimalPicks: [],
  usedTimeout: false,
  gameStartTime: null,
  gameEndTime: null,
  feedbackMessage: '',
});

export const useGameStore = create<GameState>((set) => ({
  gameSession: createDefaultGameSession(),
  isEasyMode: (() => {
    // Try to load difficulty mode from localStorage
    try {
      const saved = localStorage.getItem('statstack-difficulty-mode');
      return saved ? JSON.parse(saved) : true; // Default to easy mode if not saved
    } catch {
      return true; // Default to easy mode on error
    }
  })(),
  isModeLocked: false,
  _hasHydrated: false,

  initializeGameSession: (gameId: string, mode: 'daily' | 'daily-deep' | 'practice') => set(() => {
    resetGameSequence(); // Reset the team sequence
    return {
      gameSession: {
        ...createDefaultGameSession(),
        currentGameId: gameId,
        mode: mode,
      gameStartTime: Date.now(),
      }
    };
  }),

  setCurrentTeam: (team: string | null) => set((state) => ({
    gameSession: {
      ...state.gameSession,
    currentTeam: team
    }
  })),

  addPick: (pick: Pick<QBPlayerData>) => set((state) => ({
    gameSession: {
      ...state.gameSession,
      picks: [...state.gameSession.picks, pick],
      usedQBs: [...state.gameSession.usedQBs, pick.player.name]
    }
  })),

  updateScore: (points: number) => set((state) => ({
    gameSession: {
      ...state.gameSession,
      totalScore: state.gameSession.totalScore + points
    }
  })),

  toggleScore: () => set((state) => ({
    gameSession: {
      ...state.gameSession,
      showScore: !state.gameSession.showScore
    }
  })),

  setIsGameOver: (isOver: boolean) => set((state) => {
    const gameSession = state.gameSession;
    
    if (isOver) {
      if (gameSession.mode === 'practice') {
        const teamSequence = gameSession.picks.map(pick => pick.team);
        const { maxScore, optimalPicks, usedTimeout } = calculateOptimalScore(teamSequence);
        return {
          gameSession: {
            ...gameSession,
          isGameOver: isOver,
          optimalScore: maxScore,
          optimalPicks,
          usedTimeout,
          gameEndTime: Date.now()
          }
        };
      }
      // In daily mode, set game over state and save completion to localStorage
      if ((gameSession.mode === 'daily' || gameSession.mode === 'daily-deep') && gameSession.picks.length > 0) {
        const gameEndTime = Date.now();
        
        // Complete the game session using the persistence utility
        completeGameSession({
          gameId: gameSession.currentGameId,
          mode: 'daily',
          picks: gameSession.picks,
          score: gameSession.totalScore,
          optimalScore: gameSession.optimalScore,
          optimalPicks: gameSession.optimalPicks,
          gameStartTime: gameSession.gameStartTime ?? undefined,
          gameEndTime,
        });
        
        return {
          gameSession: {
            ...gameSession,
            isGameOver: isOver,
            optimalScore: gameSession.optimalScore,
            optimalPicks: gameSession.optimalPicks,
            gameEndTime
          }
        };
      }
      // For any other case (no game mode set, etc.), just set game over
      return {
        gameSession: {
          ...gameSession,
        isGameOver: isOver,
        gameEndTime: Date.now()
        }
      };
    }
    return {
      gameSession: {
        ...gameSession,
        isGameOver: isOver
      }
    };
  }),

  clearScores: () => set((state) => ({
    gameSession: {
      ...state.gameSession,
    scores: []
    }
  })),

  setCurrentPickUsedHelp: () => set((state) => ({
    gameSession: {
      ...state.gameSession,
    currentPickUsedHelp: true
    }
  })),

  toggleEasyMode: () => set((state) => {
    const newMode = !state.isEasyMode;
    // Save to localStorage
    try {
      localStorage.setItem('statstack-difficulty-mode', JSON.stringify(newMode));
    } catch (error) {
      console.warn('Failed to save difficulty mode to localStorage:', error);
    }
    return { isEasyMode: newMode };
  }),

  setModeLocked: (locked: boolean) => set(() => ({
    isModeLocked: locked
  })),

  calculateOptimalPath: () => set((state) => {
    const gameSession = state.gameSession;
    // Only calculate optimal score in practice mode
    if (gameSession.mode === 'practice') {
      const teamSequence = gameSession.picks.map(pick => pick.team);
    const { maxScore, optimalPicks, usedTimeout } = calculateOptimalScore(teamSequence);
    return {
        gameSession: {
          ...gameSession,
      optimalScore: maxScore,
      optimalPicks,
      usedTimeout
        }
    };
    }
    // In daily mode, return current state
    return state;
  }),

  setGameMode: (mode) => set((state) => ({
    gameSession: {
      ...state.gameSession,
      mode: mode
    }
  })),

  setFeedbackMessage: (message: string) => set((state) => ({
    gameSession: {
      ...state.gameSession,
      feedbackMessage: message
    }
  })),

  setGameSessionPicks: (picks: Pick<QBPlayerData>[]) => set((state) => ({
    gameSession: {
      ...state.gameSession,
      picks,
      usedQBs: picks.map(pick => pick.player.name)
    }
  })),

  setGameSessionTotalScore: (score: number) => set((state) => ({
    gameSession: {
      ...state.gameSession,
      totalScore: score
    }
  })),

  setGameSessionOptimalScore: (score: number) => set((state) => ({
    gameSession: {
      ...state.gameSession,
      optimalScore: score
    }
  })),

  setGameSessionOptimalPicks: (picks: { team: string; qb: string; wins: number; }[]) => set((state) => ({
    gameSession: {
      ...state.gameSession,
      optimalPicks: picks
    }
  })),

  setGameSessionGameStartTime: (time: number) => set((state) => ({
    gameSession: {
      ...state.gameSession,
      gameStartTime: time
    }
  })),

  setGameSessionIsGameOver: (isOver: boolean) => set((state) => ({
    gameSession: {
      ...state.gameSession,
      isGameOver: isOver
    }
  })),

  setGameSessionCurrentPickUsedHelp: (used: boolean) => set((state) => ({
    gameSession: {
      ...state.gameSession,
      currentPickUsedHelp: used
    }
  })),

  setHasHydrated: (hydrated: boolean) => set(() => ({
    _hasHydrated: hydrated
  })),
})); 