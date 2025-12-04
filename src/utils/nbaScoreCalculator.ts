import { nbaDatabase, normalizeTeamName } from '../data/nbaData';

interface NBAOptimalPick {
  team: string;
  player: string;
  points: number;
}

interface NBAAllocation {
  score: number;
  picks: NBAOptimalPick[];
}

// Memoization cache
const memoCache = new Map<string, NBAAllocation>();

// Step 1: Generate Top 3 NBA Players per Team
export const topNBAPlayersPerTeam: Map<string, string[]> = (() => {
  const teamToPlayers = new Map<string, { player: string; points: number }[]>();

  for (const [playerName, playerData] of Object.entries(nbaDatabase)) {
    for (const team of playerData.teams) {
      const normalized = normalizeTeamName(team);
      if (!teamToPlayers.has(normalized)) teamToPlayers.set(normalized, []);
      teamToPlayers.get(normalized)!.push({ player: playerName, points: playerData.points });
    }
  }

  // Sort and keep top 3 for each team
  const result = new Map<string, string[]>();
  for (const [team, players] of Array.from(teamToPlayers.entries())) {
    const sorted = players.sort((a, b) => b.points - a.points).slice(0, 3);
    result.set(team, sorted.map(player => player.player));
  }
  return result;
})();

// Greedy algorithm as fallback
export function calculateGreedyNBAScore(teams: string[]): NBAAllocation {
  const usedPlayers = new Set<string>();
  const picks: NBAOptimalPick[] = [];
  let score = 0;

  for (const team of teams) {
    const normalizedTeam = normalizeTeamName(team);
    let bestPlayer: string | null = null;
    let bestPoints = -1;

    for (const [playerName, playerData] of Object.entries(nbaDatabase)) {
      if (usedPlayers.has(playerName)) continue;
      const playerTeams = playerData.teams.map(normalizeTeamName);
      if (!playerTeams.includes(normalizedTeam)) continue;
      if (playerData.points > bestPoints) {
        bestPoints = playerData.points;
        bestPlayer = playerName;
      }
    }

    if (bestPlayer) {
      usedPlayers.add(bestPlayer);
      score += bestPoints;
      picks.push({
        team,
        player: bestPlayer,
        points: bestPoints
      });
    }
  }

  return { score, picks };
}

// Step 2: Improved Primed NBA Players Heuristic
export const primedNBAPlayers: Set<string> = (() => {
  const primed = new Set<string>();
  const manualInclude = [
    'LeBron James', 'Kareem Abdul-Jabbar', 'Karl Malone', 'Kobe Bryant', 'Michael Jordan',
    'Dirk Nowitzki', 'Wilt Chamberlain', 'Shaquille O\'Neal', 'Moses Malone', 'Elvin Hayes',
    'Hakeem Olajuwon', 'Oscar Robertson', 'Dominique Wilkins', 'Tim Duncan', 'Paul Pierce',
    'John Havlicek', 'Alex English', 'Reggie Miller', 'Jerry West', 'Clyde Drexler'
  ];

  for (const [playerName, playerData] of Object.entries(nbaDatabase)) {
    // 1. Played for 3+ teams AND scored 20,000+ points
    if (playerData.teams.length >= 3 && playerData.points >= 20000) primed.add(playerName);
    // 2. Scored 25,000+ points
    if (playerData.points >= 25000) primed.add(playerName);
    // 3. Manual inclusion
    if (manualInclude.includes(playerName)) primed.add(playerName);
  }
  return primed;
})();

let recursionCount = 0;
let memoHitCount = 0;

// Add this function before findOptimalNBAAllocation
function calculateMaxPossibleNBAScore(
  remainingTeams: string[],
  usedPlayers: Set<string>
): number {
  let maxPossible = 0;
  const remainingTeamsSet = new Set(remainingTeams);

  for (const [playerName, playerData] of Object.entries(nbaDatabase)) {
    if (usedPlayers.has(playerName)) continue;
    
    // Check if this player can play for any remaining team
    for (const team of playerData.teams) {
      const normalizedTeam = normalizeTeamName(team);
      if (remainingTeamsSet.has(normalizedTeam)) {
        maxPossible += playerData.points;
        break; // Only count each player once
      }
    }
  }

  return maxPossible;
}

// Main optimal allocation function for NBA
export function findOptimalNBAAllocation(
  teams: string[],
  usedPlayers: Set<string> = new Set(),
  depth: number = 0,
  maxDepth: number = 1000
): NBAAllocation {
  const cacheKey = `${teams.join(',')}-${Array.from(usedPlayers).sort().join(',')}`;
  
  if (memoCache.has(cacheKey)) {
    memoHitCount++;
    return memoCache.get(cacheKey)!;
  }

  recursionCount++;
  
  if (depth > maxDepth) {
    console.warn('⚠️ NBA allocation recursion limit reached, using greedy fallback');
    return calculateGreedyNBAScore(teams);
  }

  if (teams.length === 0) {
    return { score: 0, picks: [] };
  }

  const currentTeam = teams[0];
  const remainingTeams = teams.slice(1);
  const normalizedCurrentTeam = normalizeTeamName(currentTeam);
  
  let bestAllocation: NBAAllocation = { score: -1, picks: [] };


  
  // Also check all players who played for this team
  const allTeamPlayers: Array<{ player: string; points: number }> = [];
  for (const [playerName, playerData] of Object.entries(nbaDatabase)) {
    const playerTeams = playerData.teams.map(normalizeTeamName);
    if (playerTeams.includes(normalizedCurrentTeam)) {
      allTeamPlayers.push({ player: playerName, points: playerData.points });
    }
  }

  // Sort by points (highest first)
  allTeamPlayers.sort((a, b) => b.points - a.points);

  // Try each available player for this team
  for (const { player: playerName, points } of allTeamPlayers) {
    if (usedPlayers.has(playerName)) continue;

    // Check if this allocation is worth exploring
    const maxRemainingScore = calculateMaxPossibleNBAScore(remainingTeams, new Set(Array.from(usedPlayers).concat([playerName])));
    const potentialTotal = points + maxRemainingScore;
    
    if (potentialTotal <= bestAllocation.score) continue;

    // Recursively find best allocation for remaining teams
    const newUsedPlayers = new Set(Array.from(usedPlayers).concat([playerName]));
    const remainingAllocation = findOptimalNBAAllocation(remainingTeams, newUsedPlayers, depth + 1, maxDepth);

    const totalScore = points + remainingAllocation.score;
    
    if (totalScore > bestAllocation.score) {
      bestAllocation = {
        score: totalScore,
        picks: [
          { team: currentTeam, player: playerName, points },
          ...remainingAllocation.picks
        ]
      };
    }
  }

  // Cache the result
  memoCache.set(cacheKey, bestAllocation);
  
  return bestAllocation;
}

// Hybrid NBA score calculation with primed players strategy
export async function calculateNBAOptimalScore(teams: string[]): Promise<{
  maxScore: number;
  optimalPicks: NBAOptimalPick[];
  resultType: string;
  usedTimeout: boolean;
  usedGreedy: boolean;
}> {
  console.log('🏀 Starting NBA hybrid score calculation for teams:', teams);
  
  // Reset counters
  recursionCount = 0;
  memoHitCount = 0;
  
  try {
    // Start with greedy algorithm for baseline
    const greedyAllocation = calculateGreedyNBAScore(teams);
    console.log('✅ Greedy baseline calculated:', greedyAllocation.score);
    
    // Try to optimize with primed players strategy (with timeout)
    const TIMEOUT_MS = 15000; // 15 second timeout for NBA
    const startTime = Date.now();
    
    const optimizedAllocation = findOptimalNBAAllocationWithTimeout(
      teams, 
      new Set<string>(), 
      0, 
      [], 
      greedyAllocation, 
      startTime, 
      0, 
      greedyAllocation.score,
      TIMEOUT_MS
    );
    
    const timeElapsed = Date.now() - startTime;
    console.log(`🏀 NBA optimization finished in ${timeElapsed}ms, recursionCount: ${recursionCount}, memoHitCount: ${memoHitCount}`);
    
    if (timeElapsed > TIMEOUT_MS - 1000) {
      console.log('⏰ NBA optimization hit timeout, using best result found');
      return {
        maxScore: optimizedAllocation.score,
        optimalPicks: optimizedAllocation.picks,
        resultType: 'optimized-timeout',
        usedTimeout: true,
        usedGreedy: false
      };
    }
    
    if (optimizedAllocation.score > greedyAllocation.score) {
      console.log('✅ NBA optimization improved score from', greedyAllocation.score, 'to', optimizedAllocation.score);
      return {
        maxScore: optimizedAllocation.score,
        optimalPicks: optimizedAllocation.picks,
        resultType: 'optimized',
        usedTimeout: false,
        usedGreedy: false
      };
    } else {
      console.log('✅ NBA optimization found no improvement, using greedy result');
      return {
        maxScore: greedyAllocation.score,
        optimalPicks: greedyAllocation.picks,
        resultType: 'greedy-optimal',
        usedTimeout: false,
        usedGreedy: true
      };
    }
    
  } catch (error) {
    console.error('❌ Error in NBA hybrid score calculation:', error);
    console.log('🔄 Falling back to greedy algorithm');
    
    // Fallback to greedy algorithm
    const greedyAllocation = calculateGreedyNBAScore(teams);
    
    return {
      maxScore: greedyAllocation.score,
      optimalPicks: greedyAllocation.picks,
      resultType: 'greedy-fallback',
      usedTimeout: false,
      usedGreedy: true
    };
  }
}

// Timeout-aware optimal allocation function
function findOptimalNBAAllocationWithTimeout(
  teams: string[],
  usedPlayers: Set<string> = new Set(),
  currentScore: number = 0,
  currentPicks: NBAOptimalPick[] = [],
  bestAllocation: NBAAllocation,
  startTime: number,
  depth: number = 0,
  greedyScore: number,
  timeoutMs: number
): NBAAllocation {
  const timeElapsed = Date.now() - startTime;
  if (timeElapsed > timeoutMs) {
    console.warn(`⏰ NBA optimization timeout at depth ${depth}, elapsed: ${timeElapsed}ms`);
    return bestAllocation;
  }
  
  if (teams.length === 0) {
    if (currentScore > bestAllocation.score) {
      return { score: currentScore, picks: [...currentPicks] };
    }
    return bestAllocation;
  }
  
  // Early return if current path can't beat greedy score
  const maxPossibleScore = currentScore + calculateMaxPossibleNBAScore(teams, usedPlayers);
  if (maxPossibleScore <= greedyScore) {
    return bestAllocation;
  }
  
  const currentTeam = teams[0];
  const remainingTeams = teams.slice(1);
  const normalizedCurrentTeam = normalizeTeamName(currentTeam);
  
  // Get all players for this team, sorted by points
  const allTeamPlayers: Array<{ player: string; points: number }> = [];
  for (const [playerName, playerData] of Object.entries(nbaDatabase)) {
    const playerTeams = playerData.teams.map(normalizeTeamName);
    if (playerTeams.includes(normalizedCurrentTeam)) {
      allTeamPlayers.push({ player: playerName, points: playerData.points });
    }
  }
  
  // Sort by points (highest first)
  allTeamPlayers.sort((a, b) => b.points - a.points);
  
  // Try each available player for this team
  for (const { player: playerName, points } of allTeamPlayers) {
    if (usedPlayers.has(playerName)) continue;
    
    // Check if this player is primed and could be used later
    if (
      primedNBAPlayers.has(playerName) &&
      nbaDatabase[playerName].teams.length > 1 && // Only skip if played for >1 team
      remainingTeams.length >= 3
    ) {
      // Check if this player could be used for a future team
      const eligibleFuture = remainingTeams.find(team => {
        const norm = normalizeTeamName(team);
        return nbaDatabase[playerName].teams.map(normalizeTeamName).includes(norm);
      });
      
      if (eligibleFuture) {
        // Try deferring this player
        const deferResult = findOptimalNBAAllocationWithTimeout(
          remainingTeams,
          usedPlayers,
          currentScore,
          currentPicks,
          bestAllocation,
          startTime,
          depth + 1,
          greedyScore,
          timeoutMs
        );
        
        if (deferResult.score > bestAllocation.score) {
          bestAllocation = deferResult;
        }
        continue; // Skip using this player now
      }
    }
    
    // Try using this player now
    usedPlayers.add(playerName);
    currentPicks.push({
      team: currentTeam,
      player: playerName,
      points
    });
    
    const result = findOptimalNBAAllocationWithTimeout(
      remainingTeams,
      usedPlayers,
      currentScore + points,
      currentPicks,
      bestAllocation,
      startTime,
      depth + 1,
      greedyScore,
      timeoutMs
    );
    
    if (result.score > bestAllocation.score) {
      bestAllocation = result;
    }
    
    usedPlayers.delete(playerName);
    currentPicks.pop();
  }
  
  return bestAllocation;
}

// Helper function to normalize team names (if not already in nbaData)
export function normalizeNBATeamName(team: string): string {
  // Add any NBA-specific team name normalization logic here
  return team.trim();
}
