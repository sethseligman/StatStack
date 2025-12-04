// Centralized leaderboard types to eliminate duplication across files

export interface LeaderboardEntry {
  uid: string;
  score: number;
  efficiency: number;
  timestamp: number;
  duration: number | null;
  name?: string | null;
  mode: 'normal' | 'expert';
}

export interface LeaderboardSubmissionParams {
  challengeId: string;
  dateStr: string;
  entry: LeaderboardEntry;
}

export interface LeaderboardFetchParams {
  challengeId: string;
  dateStr: string;
}

export interface UserChallengeStats {
  bestScoreAllTime: number;
  gamesPlayed: number;
  averageEfficiency: number;
  dailyHighs: { [date: string]: number };
  currentStreak: number;
  longestStreak: number;
  modes: {
    normal: { topScore: number; games: number };
    expert: { topScore: number; games: number };
  };
}

export interface UserStatsSubmissionParams {
  uid: string;
  challengeId: string;
  dateStr: string;
  score: number;
  efficiency: number;
  mode: 'normal' | 'expert';
} 