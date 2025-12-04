import { fetchDailyChallenge } from '../../utils/fetchDailyChallenge';
import { resetGameSequence, selectWeightedTeam } from '../../utils/teamSelection';

const NFL_TEAMS = [
  "Arizona Cardinals", "Atlanta Falcons", "Baltimore Ravens", "Buffalo Bills",
  "Carolina Panthers", "Chicago Bears", "Cincinnati Bengals", "Cleveland Browns",
  "Dallas Cowboys", "Denver Broncos", "Detroit Lions", "Green Bay Packers",
  "Houston Texans", "Indianapolis Colts", "Jacksonville Jaguars", "Kansas City Chiefs",
  "Las Vegas Raiders", "Los Angeles Chargers", "Los Angeles Rams", "Miami Dolphins",
  "Minnesota Vikings", "New England Patriots", "New Orleans Saints", "New York Giants",
  "New York Jets", "Philadelphia Eagles", "Pittsburgh Steelers", "San Francisco 49ers",
  "Seattle Seahawks", "Tampa Bay Buccaneers", "Tennessee Titans", "Washington Commanders"
];

export interface GameState {
  round: number;
  score: number;
  usedQBs: string[];
  teamSequence: string[];
  currentTeam: string;
  optimalScore?: number;
  optimalPicks?: Array<{ team: string; qb: string; wins: number }>;
  usedTimeout?: boolean;
}

/**
 * Initializes the game state for a new game session.
 * Handles both Daily Challenge and Practice modes.
 * 
 * @returns {Promise<GameState>} The initialized game state
 */
export async function initGameState(): Promise<GameState> {
  try {
    // Try to fetch daily challenge first
    const challenge = await fetchDailyChallenge();
    
    if (challenge && Array.isArray(challenge.teams) && challenge.teams.length > 0) {
      // Daily Challenge mode
      return {
        round: 1,
        score: 0,
        usedQBs: [],
        teamSequence: challenge.teams,
        currentTeam: challenge.teams[0],
        optimalScore: challenge.optimalScore,
        optimalPicks: challenge.optimalPicks,
        usedTimeout: challenge.usedTimeout
      };
    }
  } catch (error) {
    console.error('Error fetching daily challenge:', error);
    console.log('Falling back to practice mode');
  }

  // Practice mode: Generate sequence using weighted selection
  resetGameSequence();
  const sequence: string[] = [];
  for (let i = 0; i < 20; i++) {
    sequence.push(selectWeightedTeam([], NFL_TEAMS, i));
  }

  return {
    round: 1,
    score: 0,
    usedQBs: [],
    teamSequence: sequence,
    currentTeam: sequence[0]
  };
} 