import { db } from '../../firebase';
import { doc, getDoc, setDoc, serverTimestamp, collection, query, where, getDocs } from 'firebase/firestore';
import { UserChallengeStats, UserStatsSubmissionParams } from '../types/leaderboard';

export interface UserInfoForDoc {
  uid: string;
  email: string | null;
  displayName: string | null;
  authProvider: 'email' | 'google' | 'anon';
}

export async function createUserDocIfNeeded(uid: string, userInfo: UserInfoForDoc) {
  try {
    // Check for existing user with the same email
    if (userInfo.email) {
      const existingUsers = await getDocs(
        query(collection(db, 'users'), where('email', '==', userInfo.email))
      );
      if (!existingUsers.empty) {
        console.warn('A user with this email already exists in Firestore.');
        return;
      }
    }
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      await setDoc(userRef, {
        uid: userInfo.uid,
        email: userInfo.email,
        displayName: userInfo.displayName,
        createdAt: serverTimestamp(),
        authProvider: userInfo.authProvider,
      });
    }
  } catch (err) {
    console.warn('[Firestore] Failed to create user doc:', err);
  }
}

export async function updateUserChallengeStats({
  uid,
  challengeId,
  dateStr,
  score,
  efficiency,
  mode
}: UserStatsSubmissionParams) {
  try {
    console.log('🔍 DEBUG: updateUserChallengeStats called with:', {
      uid,
      challengeId,
      dateStr,
      score,
      efficiency,
      mode
    });
    
    const statsRef = doc(db, 'users', uid, 'stats', challengeId);
    const statsSnap = await getDoc(statsRef);
    let stats: UserChallengeStats;
    if (statsSnap.exists()) {
      stats = statsSnap.data() as UserChallengeStats;
      console.log('🔍 DEBUG: Found existing stats for', challengeId, ':', stats);
    } else {
      stats = {
        bestScoreAllTime: 0,
        dailyHighs: {},
        currentStreak: 0,
        longestStreak: 0,
        averageEfficiency: 0,
        gamesPlayed: 0,
        modes: {
          normal: { topScore: 0, games: 0 },
          expert: { topScore: 0, games: 0 },
        },
      };
      console.log('🔍 DEBUG: Creating new stats for', challengeId);
    }

    // Update dailyHighs
    const prevHigh = stats.dailyHighs[dateStr] || 0;
    stats.dailyHighs[dateStr] = Math.max(prevHigh, score);

    // Update bestScoreAllTime
    stats.bestScoreAllTime = Math.max(stats.bestScoreAllTime, score);

    // Update streaks
    // Find all dates in dailyHighs, sorted
    const allDates = Object.keys(stats.dailyHighs).sort();
    let streak = 0;
    let longest = stats.longestStreak || 0;
    let prevDate: string | null = null;
    for (const d of allDates) {
      if (!prevDate) {
        streak = 1;
      } else {
        const prev = new Date(prevDate);
        const curr = new Date(d);
        const diff = (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24);
        if (diff === 1) {
          streak += 1;
        } else {
          streak = 1;
        }
      }
      if (streak > longest) longest = streak;
      prevDate = d;
    }
    stats.currentStreak = streak;
    stats.longestStreak = longest;

    // Update averageEfficiency (running average)
    stats.gamesPlayed += 1;
    stats.averageEfficiency = ((stats.averageEfficiency * (stats.gamesPlayed - 1)) + efficiency) / stats.gamesPlayed;

    // Update modeStats
    const modeObj = stats.modes[mode];
    modeObj.topScore = Math.max(modeObj.topScore, score);
    modeObj.games += 1;

    console.log('🔍 DEBUG: Saving stats for', challengeId, ':', stats);
    await setDoc(statsRef, stats, { merge: true });
    console.log('✅ DEBUG: Successfully saved stats for', challengeId);
  } catch (err) {
    console.warn('[Firestore] Failed to update challenge stats:', err);
  }
} 