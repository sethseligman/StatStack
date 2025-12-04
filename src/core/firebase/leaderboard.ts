import { db } from '../../firebase';
import { doc, setDoc } from 'firebase/firestore';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { LeaderboardEntry, LeaderboardSubmissionParams, LeaderboardFetchParams } from '../types/leaderboard';

export type GameMode = 'normal' | 'expert';

/**
 * Submits a leaderboard entry for the given challenge, date, and mode.
 * Overwrites any existing entry for the same uid/day.
 */
export async function submitLeaderboardEntry({
  challengeId,
  dateStr,
  entry,
}: LeaderboardSubmissionParams) {
  const docRef = doc(
    db,
    'leaderboards',
    challengeId,
    'daily',
    dateStr,
    'entries',
    entry.uid
  );
  // Ensure name is never undefined for Firestore
  const entryToSave = { ...entry, name: entry.name ?? null };
  await setDoc(docRef, entryToSave, { merge: true });
}

/**
 * Fetches the top 100 leaderboard entries for the given challenge and date.
 * Ordered by score desc, then duration asc.
 */
export async function fetchLeaderboardEntries({
  challengeId,
  dateStr,
}: LeaderboardFetchParams): Promise<LeaderboardEntry[]> {
  const colRef = collection(
    db,
    'leaderboards',
    challengeId,
    'daily',
    dateStr,
    'entries'
  );
  const q = query(colRef, orderBy('score', 'desc'), orderBy('duration', 'asc'), limit(100));
  const snap = await getDocs(q);
  return snap.docs.map(doc => doc.data() as LeaderboardEntry);
}

/**
 * Fetches the user's current daily rank for the given challenge and date.
 * Returns the rank (1-based) or null if no entry exists.
 */
export async function fetchUserDailyRank(
  challengeId: string,
  uid: string,
  dateStr: string
): Promise<number | null> {
  try {
    const entries = await fetchLeaderboardEntries({ challengeId, dateStr });
    const userIndex = entries.findIndex(entry => entry.uid === uid);
    return userIndex >= 0 ? userIndex + 1 : null; // Convert to 1-based rank
  } catch (error) {
    console.error('Error fetching user daily rank:', error);
    return null;
  }
}

/**
 * Fetches the user's best-ever leaderboard finish across all dates.
 * Returns the best rank (lowest number) or null if no entries exist.
 */
export async function fetchUserBestFinish(
  challengeId: string, 
  uid: string
): Promise<number | null> {
  try {
    // Get all daily collections for this challenge
    const dailyColRef = collection(db, 'leaderboards', challengeId, 'daily');
    const dailySnap = await getDocs(dailyColRef);
    
    let bestRank: number | null = null;
    
    // Iterate through each date
    for (const dateDoc of dailySnap.docs) {
      const dateStr = dateDoc.id;
      
      try {
        const entries = await fetchLeaderboardEntries({ 
          challengeId, 
          dateStr
        });
        
        const userIndex = entries.findIndex(entry => entry.uid === uid);
        if (userIndex >= 0) {
          const rank = userIndex + 1; // Convert to 1-based rank
          if (bestRank === null || rank < bestRank) {
            bestRank = rank;
          }
        }
      } catch (error) {
        // Continue to next date if there's an error
        console.warn(`Error fetching entries for ${dateStr}:`, error);
      }
    }
    
    return bestRank;
  } catch (error) {
    console.error('Error fetching user best finish:', error);
    return null;
  }
} 