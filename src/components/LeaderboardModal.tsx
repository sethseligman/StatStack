import React, { useEffect, useState } from 'react';
import { fetchLeaderboardEntries, fetchUserDailyRank } from '../core/firebase/leaderboard';
import { useAuthStore } from '../store/authStore';
import { LeaderboardEntry } from '../core/types/leaderboard';

interface LeaderboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  challengeId: string;
  dateStr: string;
  userScore: number;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({ isOpen, onClose, challengeId, dateStr, userScore }) => {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const user = useAuthStore(state => state.user);
  const isAnon = !user?.displayName && !user?.email;
  const [userRank, setUserRank] = useState<number | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    
    // Fetch entries and user rank
    Promise.all([
      fetchLeaderboardEntries({ challengeId, dateStr }),
      user?.uid ? fetchUserDailyRank(challengeId, user.uid, dateStr) : Promise.resolve(null)
    ])
      .then(([data, rank]) => {
        setEntries(data);
        setUserRank(rank);
      })
      .finally(() => setLoading(false));
  }, [isOpen, challengeId, dateStr, user?.uid]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-neutral-900 rounded-lg p-6 w-full max-w-lg shadow-lg">
        <h2 className="text-lg font-bold mb-4 text-center">Leaderboard</h2>
        {loading ? (
          <div className="text-center py-8">Loading…</div>
        ) : (
          <>
            <div className="mb-2 text-center text-sm">
              {userRank ? (
                <span className="font-semibold text-emerald-600">You ranked #{userRank} out of {entries.length} players today</span>
              ) : (
                <span className="font-semibold text-emerald-600">You would've ranked #{entries.findIndex(e => e.score <= userScore) + 1} out of {entries.length} players today</span>
              )}
            </div>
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
                    const isSelf = entry.uid === user?.uid;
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
                            {isAnon && !isSelf ? (
                              <span className="blur-sm select-none">Anonymous</span>
                            ) : (
                              <>
                                {entry.name || 'Anonymous'}
                                {isExpert && (
                                  <span className="text-xs bg-purple-100 dark:bg-purple-800 text-purple-700 dark:text-purple-300 px-1.5 py-0.5 rounded-full font-medium">
                                    Expert
                                  </span>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                        <td className="px-2 py-1 border text-center">
                          {isAnon && !isSelf ? <span className="blur-sm select-none">••••</span> : entry.score}
                        </td>
                        <td className="px-2 py-1 border text-center">
                          {isAnon && !isSelf ? <span className="blur-sm select-none">--</span> : (entry.efficiency * 100).toFixed(1) + '%'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {isAnon && (
              <div className="mt-4 text-center text-sm text-blue-600">
                <span>Create an account to see the full leaderboard!</span>
              </div>
            )}
          </>
        )}
        <button className="mt-6 w-full text-center text-neutral-500 text-xs underline" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}; 