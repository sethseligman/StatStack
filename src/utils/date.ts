export function getTodayDateKey(): string {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
} 

/**
 * Generate a localStorage key for a game session
 * Format: `${gameId}-${mode}-${date}`
 * Example: `qb-wins-daily-2025-07-14`
 */
export const generateGameSessionKey = (gameId: string, mode: string, date?: Date): string => {
  const targetDate = date || new Date();
  const yyyy = targetDate.getFullYear();
  const mm = String(targetDate.getMonth() + 1).padStart(2, '0');
  const dd = String(targetDate.getDate()).padStart(2, '0');
  
  return `${gameId}-${mode}-${yyyy}-${mm}-${dd}`;
};

/**
 * Generate a localStorage meta key for a game session
 * Format: `${gameId}-${mode}-${date}-meta`
 * Example: `qb-wins-daily-2025-07-14-meta`
 */
export const generateGameSessionMetaKey = (gameId: string, mode: string, date?: Date): string => {
  return `${generateGameSessionKey(gameId, mode, date)}-meta`;
}; 