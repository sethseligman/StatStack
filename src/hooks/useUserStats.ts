import { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { UserChallengeStats } from '../core/types/leaderboard';

export const useUserStats = (challengeId: string = 'qb-wins') => {
  const { uid, isAnonymous, authLoaded } = useAuthStore();
  const [stats, setStats] = useState<UserChallengeStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!uid || isAnonymous) {
      console.log(`🔍 useUserStats: No user or anonymous - challengeId: ${challengeId}`);
      setStats(null);
      setLoading(false);
      return;
    }

    console.log(`🔍 useUserStats: Fetching stats for uid: ${uid}, challengeId: ${challengeId}`);
    setLoading(true);
    setError(null);
    
    const docRef = doc(db, `users/${uid}/stats/${challengeId}`);
    getDoc(docRef)
      .then((docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data() as UserChallengeStats;
          console.log(`✅ useUserStats: Loaded stats for ${challengeId}:`, data);
          setStats(data);
        } else {
          console.log(`❌ useUserStats: No stats found for ${challengeId}`);
          setStats(null);
        }
      })
      .catch((err) => {
        console.error(`❌ useUserStats: Failed to fetch stats for ${challengeId}:`, err);
        setError('Failed to load stats');
        setStats(null);
      })
      .finally(() => setLoading(false));
  }, [uid, isAnonymous, challengeId]);

  return {
    stats,
    loading: loading || !authLoaded,
    error,
    isAnonymous
  };
}; 