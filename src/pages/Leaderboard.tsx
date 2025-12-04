import React, { useEffect, useState } from 'react';
import { fetchLeaderboardEntries } from '../core/firebase/leaderboard';
import { useAuthStore } from '../store/authStore';
import { getTodayDateKey } from '../utils/date';
import { LeaderboardEntry } from '../core/types/leaderboard';

// Helper to get last N days as YYYY-MM-DD strings
function getLastNDates(n: number): string[] {
  const dates: string[] = [];
  const today = new Date();
  for (let i = 0; i < n; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    dates.push(`${yyyy}-${mm}-${dd}`);
  }
  return dates;
}

// Utility to get today as YYYY-MM-DD
function getToday(): string {
  return new Date().toISOString().split('T')[0];
}

// Utility to get min date (30 days ago)
function getMinDate(): string {
  const d = new Date();
  d.setDate(d.getDate() - 29); // 30 days including today
  return d.toISOString().split('T')[0];
}

type GameType = 'quick' | 'deep';

export const LeaderboardPage: React.FC = () => {
  const todayStr = getTodayDateKey();
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [selectedGameType, setSelectedGameType] = useState<GameType>('quick');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userRank, setUserRank] = useState<number | null>(null);
  const [userTotal, setUserTotal] = useState<number | null>(null);
  const { uid } = useAuthStore();

  // List of last 30 days for arrows
  const last30Days = getLastNDates(30);

  // Get the challenge ID based on selected game type
  const getChallengeId = (gameType: GameType): string => {
    return gameType === 'quick' ? 'qb-wins-quick' : 'qb-wins-deep';
  };

  useEffect(() => {
    setLoading(true);
    setError(null);

    const challengeId = getChallengeId(selectedGameType);

    fetchLeaderboardEntries({
      challengeId,
      dateStr: selectedDate,
    })
      .then((data) => {
        setEntries(data);
        if (uid) {
          const idx = data.findIndex((e) => e.uid === uid);
          setUserRank(idx >= 0 ? idx + 1 : null);
        }
        setUserTotal(data.length);
      })
      .catch(() => setError('Failed to load leaderboard.'))
      .finally(() => setLoading(false));
  }, [selectedDate, selectedGameType, uid]);

  // Optional: previous/next day arrows
  const currentIdx = last30Days.indexOf(selectedDate);
  const prevDay = currentIdx < last30Days.length - 1 ? last30Days[currentIdx + 1] : null;
  const nextDay = currentIdx > 0 ? last30Days[currentIdx - 1] : null;

  // Native date picker
  const datePicker = (
    <div className="flex items-center gap-2">
      <span className="text-lg" role="img" aria-label="calendar">📅</span>
      <input
        type="date"
        value={selectedDate}
        onChange={e => setSelectedDate(e.target.value)}
        min={getMinDate()}
        max={getToday()}
        className="rounded px-3 py-2 border text-sm shadow-sm dark:bg-gray-900"
      />
      <button
        className="ml-1 px-2 py-1 rounded bg-neutral-100 dark:bg-neutral-800 text-gray-500 dark:text-gray-400 disabled:opacity-40"
        onClick={() => prevDay && setSelectedDate(prevDay)}
        disabled={!prevDay}
        aria-label="Previous day"
      >
        ◀
      </button>
      <button
        className="ml-1 px-2 py-1 rounded bg-neutral-100 dark:bg-neutral-800 text-gray-500 dark:text-gray-400 disabled:opacity-40"
        onClick={() => nextDay && setSelectedDate(nextDay)}
        disabled={!nextDay}
        aria-label="Next day"
      >
        ▶
      </button>
    </div>
  );

  // Game type toggle
  const gameTypeToggle = (
    <div className="flex items-center gap-2">
      <span className="text-lg" role="img" aria-label="game">🎮</span>
      <div className="flex rounded-lg border overflow-hidden">
        <button
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            selectedGameType === 'quick'
              ? 'bg-blue-500 text-white'
              : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
          }`}
          onClick={() => setSelectedGameType('quick')}
        >
          Quick Stack
        </button>
        <button
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            selectedGameType === 'deep'
              ? 'bg-blue-500 text-white'
              : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
          }`}
          onClick={() => setSelectedGameType('deep')}
        >
          Deep Stack
        </button>
      </div>
    </div>
  );

  return (
    <div className="w-full max-w-[600px] mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-main dark:text-main-dark mb-2">Leaderboard</h1>
        <p className="text-neutral-600 dark:text-neutral-400">QB Career Wins Challenge Rankings</p>
      </div>

      <div className="bg-white dark:bg-neutral-900 rounded-lg shadow-lg p-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
          {datePicker}
          {gameTypeToggle}
        </div>

        <div className="mb-4 text-center text-sm text-neutral-600 dark:text-neutral-400">
          {userTotal !== null && (
            <span>Showing {userTotal} players for {selectedGameType === 'quick' ? 'Quick Stack' : 'Deep Stack'} on {selectedDate}</span>
          )}
        </div>

        {loading ? (
          <div className="text-center py-8 text-gray-400">Loading…</div>
        ) : error ? (
          <div className="text-center py-8 text-red-500">{error}</div>
        ) : entries.length === 0 ? (
          <div className="text-center py-8 text-gray-500">No scores submitted for this day.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm border">
              <thead>
                <tr className="bg-neutral-100 dark:bg-neutral-800">
                  <th className="px-2 py-1 border">Rank</th>
                  <th className="px-2 py-1 border">Name</th>
                  <th className="px-2 py-1 border">Score</th>
                  <th className="px-2 py-1 border">Efficiency</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry, idx) => {
                  const isSelf = entry.uid === uid;
                  const isExpert = entry.mode === 'expert';
                  
                  return (
                    <tr 
                      key={entry.uid} 
                      className={`
                        ${isSelf ? 'bg-emerald-50 dark:bg-emerald-900 font-bold' : ''}
                        ${isExpert ? 'bg-purple-50 dark:bg-purple-900/20' : ''}
                      `}
                    >
                      <td className="px-2 py-1 border text-center">{idx + 1}</td>
                      <td className="px-2 py-1 border text-center">
                        <div className="flex items-center justify-center gap-1">
                          {entry.name || 'Anonymous'}
                          {isExpert && (
                            <span className="text-xs bg-purple-100 dark:bg-purple-800 text-purple-700 dark:text-purple-300 px-1.5 py-0.5 rounded-full font-medium">
                              Expert
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-2 py-1 border text-center">{entry.score}</td>
                      <td className="px-2 py-1 border text-center">{(entry.efficiency * 100).toFixed(1)}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        
        {/* Footer: user rank if not in top 100 */}
        {!loading && !error && entries.length > 0 && userRank === null && uid && (
          <div className="mt-4 text-center text-sm text-emerald-700 dark:text-emerald-400">
            You would've ranked outside the top 100 for this day.
          </div>
        )}
      </div>
    </div>
  );
};

export default LeaderboardPage; 