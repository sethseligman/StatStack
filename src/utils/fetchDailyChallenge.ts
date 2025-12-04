import { db } from '../firebase';
import { doc, getDoc } from 'firebase/firestore';
import { format } from 'date-fns';
import { getDailyChallengeDocId } from '../config/gameRegistry';

/**
 * Fetches the daily challenge for the given date (YYYY-MM-DD) and mode from Firestore.
 * If no date is provided, uses today's date.
 * Returns the challenge document data or null if not found.
 */
export async function fetchDailyChallenge(challengeId?: string, mode: string = 'daily') {
  console.log('=== DAILY CHALLENGE FETCH START ===');
  console.log('📅 Mode:', mode);
  
  // Use the provided challengeId or default to qb-wins-quick for backward compatibility
  const gameId = challengeId || 'qb-wins-quick';
  console.log('🎮 Game ID:', gameId);
  
  const dateKey = format(new Date(), 'yyyy-MM-dd');
  console.log('📅 Fetching daily challenge for date:', dateKey);
  
  // Get the correct document ID based on the game ID and mode
  const docId = getDailyChallengeDocId(gameId, mode, dateKey);
  console.log('📄 Document ID:', docId);
  
  if (!docId) {
    console.log('❌ No document ID for mode:', mode);
    console.log('=== DAILY CHALLENGE FETCH COMPLETE (NO DOC ID) ===');
    return null;
  }
  
  const docRef = doc(db, 'dailyChallenges', docId);
  console.log('📄 Document reference path:', docRef.path);
  
  try {
    console.log('🔍 Attempting to fetch document...');
    const snap = await getDoc(docRef);
    console.log('✅ Document fetch complete');
    console.log('📊 Document exists:', snap.exists());
    
    if (snap.exists()) {
      const data = snap.data();
      console.log('📦 Fetched challenge data:', data);
      console.log('=== DAILY CHALLENGE FETCH SUCCESS ===');
      return data;
    }
    
    console.log('❌ No challenge found for date:', dateKey, 'mode:', mode);
    console.log('=== DAILY CHALLENGE FETCH COMPLETE (NO DATA) ===');
    return null;
  } catch (error) {
    console.error('❌ Error fetching daily challenge:', error);
    console.log('=== DAILY CHALLENGE FETCH ERROR ===');
    throw error;
  }
} 