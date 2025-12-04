import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { fetchUserDailyRank, fetchUserBestFinish, GameMode } from '../core/firebase/leaderboard';
import { getTodayDateKey } from '../utils/date';

interface ModeStats {
  topScore: number;
  games: number;
  avgEfficiency?: number;
  bestScore?: number;
  gamesPlayed?: number;
  averageEfficiency?: number;
}

interface ChallengeStats {
  bestScoreAllTime: number;
  dailyHighs: { [date: string]: number };
  currentStreak: number;
  longestStreak: number;
  averageEfficiency: number;
  gamesPlayed: number;
  modeStats: {
    normal: ModeStats;
    expert: ModeStats;
  };
}

// Helper functions for motivational captions
function getStreakLabel(streak: number): string {
  if (streak >= 10) return "You're on fire!";
  if (streak >= 5) return "You're heating up!";
  if (streak >= 3) return "Building momentum!";
  return "";
}

function getEfficiencyLabel(eff: number): string {
  if (eff >= 95) return "Sniper Mode";
  if (eff >= 90) return "Elite Accuracy";
  if (eff >= 85) return "Dialed In";
  if (eff >= 75) return "Solid Picks";
  return "";
}

function getBestScoreLabel(score: number): string {
  if (score >= 2500) return "All-Pro Numbers";
  if (score >= 2000) return "Pro Bowl Level";
  if (score >= 1500) return "Starting Caliber";
  if (score >= 1000) return "Rising Star";
  return "";
}

function getGamesPlayedLabel(games: number): string {
  if (games >= 50) return "Veteran Status";
  if (games >= 25) return "Seasoned Player";
  if (games >= 10) return "Getting Experience";
  if (games >= 5) return "Rookie Season";
  return "";
}

function getFinishCaption(rank: number): string {
  if (rank === 1) return "🥇 You're the champ!";
  if (rank <= 3) return "🏆 Podium finish!";
  if (rank <= 10) return "🔥 Top 10 finish!";
  if (rank <= 25) return "💪 Top 25 — keep climbing!";
  if (rank <= 50) return "📈 Top 50 — solid!";
  return "📊 Steady progress!";
}

function getRankCaption(rank: number): string {
  if (rank === 1) return "🥇 Leading the pack!";
  if (rank <= 5) return "🔥 Elite company!";
  if (rank <= 10) return "💪 Top 10 — impressive!";
  if (rank <= 25) return "📈 Top 25% — not bad!";
  if (rank <= 50) return "🎯 Top 50% — keep going!";
  return "📊 Climb the charts!";
}

// Reusable StatTile component
interface StatTileProps {
  icon: string;
  label: string;
  value: string | number;
  color?: string;
  size?: 'sm' | 'md' | 'lg';
  caption?: string;
}

const StatTile: React.FC<StatTileProps> = ({ 
  icon, 
  label, 
  value, 
  color = 'text-slate-700 dark:text-slate-200',
  size = 'md',
  caption
}) => {
  const sizeClasses = {
    sm: 'text-lg',
    md: 'text-2xl',
    lg: 'text-3xl'
  };

  return (
    <div className="bg-white dark:bg-slate-800 shadow-sm rounded-xl p-4 border border-slate-200 dark:border-slate-700">
      <div className="flex items-center justify-between mb-2">
        <span className="text-2xl">{icon}</span>
        <span className={`font-bold ${sizeClasses[size]} ${color}`}>
          {value}
        </span>
      </div>
      <div className="text-sm text-slate-500 dark:text-slate-400 font-medium mb-1">
        {label}
      </div>
      {caption && (
        <div className="text-xs text-slate-400 dark:text-slate-500 font-medium">
          {caption}
        </div>
      )}
    </div>
  );
};

// Mode toggle component
interface ModeToggleProps {
  selectedMode: GameMode;
  onModeChange: (mode: GameMode) => void;
  hasNormalStats: boolean;
  hasExpertStats: boolean;
}

const ModeToggle: React.FC<ModeToggleProps> = ({ 
  selectedMode, 
  onModeChange, 
  hasNormalStats, 
  hasExpertStats 
}) => {
  if (!hasNormalStats && !hasExpertStats) return null;
  if (hasNormalStats && !hasExpertStats) return null;
  if (!hasNormalStats && hasExpertStats) return null;

  return (
    <div className="flex bg-slate-100 dark:bg-slate-700 rounded-lg p-1 mb-6">
      <button
        onClick={() => onModeChange('normal')}
        className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
          selectedMode === 'normal'
            ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-slate-100 shadow-sm'
            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
        }`}
      >
        Normal
      </button>
      <button
        onClick={() => onModeChange('expert')}
        className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
          selectedMode === 'expert'
            ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-slate-100 shadow-sm'
            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
        }`}
      >
        Expert
      </button>
    </div>
  );
};

const LoadingSpinner = () => (
  <div className="flex items-center justify-center p-8">
    <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-600 rounded-full animate-spin"></div>
  </div>
);

export const StatsPanel: React.FC = () => {
  const { uid, isAnonymous, authLoaded } = useAuthStore();
  const [stats, setStats] = useState<ChallengeStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMode, setSelectedMode] = useState<GameMode>('normal');
  const [bestFinish, setBestFinish] = useState<number | null>(null);
  const [currentRank, setCurrentRank] = useState<number | null>(null);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);

  useEffect(() => {
    if (!uid) return;
    setLoading(true);
    const docRef = doc(db, `users/${uid}/stats/qb-wins`);
    getDoc(docRef)
      .then((docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data() as ChallengeStats;
          setStats(data);
          
          // Set default mode based on most recent activity
          const normalGames = data.modeStats?.normal?.gamesPlayed || data.modeStats?.normal?.games || 0;
          const expertGames = data.modeStats?.expert?.gamesPlayed || data.modeStats?.expert?.games || 0;
          
          if (expertGames > normalGames) {
            setSelectedMode('expert');
          }
        } else {
          setStats(null);
        }
      })
      .catch(() => {
        setStats(null);
      })
      .finally(() => setLoading(false));
  }, [uid]);

  // Fetch leaderboard stats for registered users
  useEffect(() => {
    if (!uid || isAnonymous) {
      setLeaderboardLoading(false);
      return;
    }

    const fetchLeaderboardStats = async () => {
      setLeaderboardLoading(true);
      try {
        const today = getTodayDateKey();
        
        // Fetch best finish and current rank in parallel
        const [bestFinishResult, currentRankResult] = await Promise.all([
          fetchUserBestFinish('qb-wins', uid),
          fetchUserDailyRank('qb-wins', uid, today)
        ]);
        
        setBestFinish(bestFinishResult);
        setCurrentRank(currentRankResult);
      } catch (error) {
        console.error('Error fetching leaderboard stats:', error);
        setBestFinish(null);
        setCurrentRank(null);
      } finally {
        setLeaderboardLoading(false);
      }
    };

    fetchLeaderboardStats();
  }, [uid, isAnonymous, selectedMode]);

  if (!authLoaded) return <LoadingSpinner />;
  if (!uid || isAnonymous) return (
    <div className="text-center p-8">
      <div className="text-slate-400 text-lg mb-2">📊</div>
      <p className="text-slate-500 font-medium">Sign in to view your stats</p>
    </div>
  );
  if (loading) return <LoadingSpinner />;
  if (!stats) {
    return (
      <div className="text-center p-8">
        <div className="text-slate-400 text-lg mb-2">🎯</div>
        <p className="text-slate-500 font-medium">No stats yet</p>
        <p className="text-slate-400 text-sm mt-1">Play a Daily Challenge to get started!</p>
      </div>
    );
  }

  // Defensive: fallback for missing values
  const bestScoreAllTime = stats.bestScoreAllTime ?? 0;
  const gamesPlayed = stats.gamesPlayed ?? 0;
  const currentStreak = stats.currentStreak ?? 0;
  const averageEfficiency = typeof stats.averageEfficiency === 'number' ? (stats.averageEfficiency * 100) : 0;

  // Mode breakdown fallback
  const normal = stats.modeStats?.normal || {};
  const expert = stats.modeStats?.expert || {};
  
  const hasNormalStats = (normal.gamesPlayed || normal.games || 0) > 0;
  const hasExpertStats = (expert.gamesPlayed || expert.games || 0) > 0;

  // Get stats for selected mode
  const getModeStats = () => {
    const modeData = selectedMode === 'normal' ? normal : expert;
    return {
      gamesPlayed: modeData.gamesPlayed ?? modeData.games ?? 0,
      bestScore: modeData.bestScore ?? modeData.topScore ?? 0,
      averageEfficiency: typeof modeData.averageEfficiency === 'number' 
        ? modeData.averageEfficiency 
        : (typeof modeData.avgEfficiency === 'number' ? modeData.avgEfficiency * 100 : 0)
    };
  };

  const modeStats = getModeStats();

  return (
    <div className="max-w-screen-md mx-auto p-4">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
          📊 Your Stats
        </h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm mb-4">
          Daily Challenge performance
        </p>
        
        {/* Challenge placeholder */}
        <div className="text-sm text-slate-500 text-center mb-2">
          QB Wins Challenge Stats (multi-challenge support coming soon)
        </div>
      </div>

      {/* Mode Toggle */}
      <ModeToggle
        selectedMode={selectedMode}
        onModeChange={setSelectedMode}
        hasNormalStats={hasNormalStats}
        hasExpertStats={hasExpertStats}
      />

      {/* Mode-specific Stats */}
      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-6 border border-slate-200 dark:border-slate-700 max-w-2xl mx-auto">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-6 text-center">
          {selectedMode === 'normal' ? 'Normal Mode' : 'Expert Mode'} Performance
        </h3>
        
        {/* Primary Stats Grid */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <StatTile
            icon="🔥"
            label="Current Streak"
            value={currentStreak}
            color="text-orange-600 dark:text-orange-400"
            size="lg"
            caption={getStreakLabel(currentStreak)}
          />
          <StatTile
            icon="🏆"
            label="Best Score"
            value={bestScoreAllTime.toLocaleString()}
            color="text-yellow-600 dark:text-yellow-400"
            size="lg"
            caption={getBestScoreLabel(bestScoreAllTime)}
          />
          <StatTile
            icon="🎯"
            label="Avg Efficiency"
            value={`${averageEfficiency.toFixed(1)}%`}
            color="text-purple-600 dark:text-purple-400"
            caption={getEfficiencyLabel(averageEfficiency)}
          />
          <StatTile
            icon="🕹️"
            label="Games Played"
            value={gamesPlayed}
            color="text-slate-600 dark:text-slate-300"
            caption={getGamesPlayedLabel(gamesPlayed)}
          />
        </div>

        {/* Leaderboard Performance Stats (Registered Users Only) */}
        {!isAnonymous && (
          <div className="border-t border-slate-200 dark:border-slate-700 pt-6 mb-6">
            <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 text-center uppercase tracking-wide">
              Leaderboard Performance
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <StatTile
                icon="🏅"
                label="Best Daily Finish"
                value={leaderboardLoading ? "..." : (bestFinish ? `#${bestFinish}` : "—")}
                color="text-yellow-600 dark:text-yellow-400"
                size="md"
                caption={leaderboardLoading ? "Loading..." : (bestFinish ? getFinishCaption(bestFinish) : "Keep grinding!")}
              />
              <StatTile
                icon="📊"
                label="Current Daily Rank"
                value={leaderboardLoading ? "..." : (currentRank ? `#${currentRank}` : "—")}
                color="text-blue-600 dark:text-blue-400"
                size="md"
                caption={leaderboardLoading ? "Loading..." : (currentRank ? getRankCaption(currentRank) : "No submission yet today")}
              />
            </div>
          </div>
        )}

        {/* Mode-specific breakdown */}
        {(hasNormalStats || hasExpertStats) && (
          <div className="border-t border-slate-200 dark:border-slate-700 pt-6">
            <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 text-center uppercase tracking-wide">
              {selectedMode === 'normal' ? 'Normal' : 'Expert'} Mode Breakdown
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <StatTile
                icon="🎮"
                label="Games"
                value={modeStats.gamesPlayed}
                color="text-blue-600 dark:text-blue-400"
                size="sm"
              />
              <StatTile
                icon="⭐"
                label="Best Score"
                value={modeStats.bestScore.toLocaleString()}
                color="text-emerald-600 dark:text-emerald-400"
                size="sm"
              />
              <StatTile
                icon="📊"
                label="Avg Accuracy"
                value={`${modeStats.averageEfficiency.toFixed(1)}%`}
                color="text-indigo-600 dark:text-indigo-400"
                size="sm"
              />
            </div>
          </div>
        )}
      </div>

      {/* Footer note */}
      <div className="text-center mt-6">
        <p className="text-xs text-slate-400 dark:text-slate-500">
          Based on picks vs optimal results
        </p>
      </div>
    </div>
  );
};

export default StatsPanel; 