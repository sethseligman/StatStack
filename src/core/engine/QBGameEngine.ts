// QBGameEngine.ts
// Implements the GameEngine interface for the QB challenge
// Types: GameMode, Team, Player, GameTurnResult, GameStateSnapshot

import { GameMode, Team, Player, GameTurnResult, GameStateSnapshot } from '../types/game';
import { pickTeamsWithSoftRepeats } from '../../utils/teamSelection';
import { TEAM_LOGOS } from '../../data/teamLogos';
import { validateQB } from '../../data/qbData';

function slugifyTeamName(name: string): string {
  return name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
}

export class QBGameEngine {
  // Private state
  private mode: GameMode = 'normal';
  private teamSequence: Team[] = [];
  private usedPlayers: Player[] = [];
  private currentRound: number = 0;
  private totalScore: number = 0;

  constructor() {
    // Optionally initialize state here
  }

  /**
   * Initialize the game engine with a mode and (optionally) a team sequence.
   * If teamSequence is not provided, generate one for Practice mode.
   */
  init(gameMode: GameMode, teamSequence?: Team[]): void {
    this.mode = gameMode;
    this.usedPlayers = [];
    this.currentRound = 0;
    this.totalScore = 0;

    if (teamSequence && teamSequence.length > 0) {
      // Daily mode: use provided sequence
      this.teamSequence = teamSequence;
    } else {
      // Practice mode: generate sequence
      const allTeamNames = TEAM_LOGOS.map(t => t.name);
      const pickedNames = pickTeamsWithSoftRepeats(allTeamNames, 20);
      // Map to Team objects
      this.teamSequence = pickedNames.map(name => {
        const logo = TEAM_LOGOS.find(t => t.name === name)?.url;
        return {
          id: slugifyTeamName(name),
          name,
          logoUrl: logo,
        };
      });
    }
  }

  /**
   * Play a turn for the given player name. Returns the result of the turn.
   */
  playTurn(playerName: string): GameTurnResult {
    // Check if game is over
    if (this.currentRound >= this.teamSequence.length) {
      return { success: false, message: 'Game is already over.' };
    }

    // Check if player already used
    if (this.usedPlayers.some(p => p.name.toLowerCase() === playerName.toLowerCase())) {
      return { success: false, message: 'Player already used.' };
    }

    // Get current team
    const currentTeam = this.teamSequence[this.currentRound];
    if (!currentTeam) {
      return { success: false, message: 'No current team.' };
    }

    // Validate player for team
    const qbData = validateQB(playerName, currentTeam.name);
    if (!qbData) {
      return { success: false, message: 'Invalid player for this team.' };
    }

    // Score is based on wins
    const scoreChange = qbData.wins || 0;

    // Add to usedPlayers
    this.usedPlayers.push({
      id: qbData.name.toLowerCase().replace(/\s+/g, '-'),
      name: qbData.name,
      teams: qbData.teams,
      stats: { wins: qbData.wins }
    });

    // Update score and advance round
    this.totalScore += scoreChange;
    this.currentRound += 1;

    return {
      success: true,
      message: `Correct! +${scoreChange} wins`,
      player: {
        id: qbData.name.toLowerCase().replace(/\s+/g, '-'),
        name: qbData.name,
        teams: qbData.teams,
        stats: { wins: qbData.wins }
      },
      scoreChange
    };
  }

  /**
   * Get the current total score.
   */
  getScore(): number {
    return this.totalScore;
  }

  /**
   * Get the optimal score for the current team sequence.
   */
  getOptimalScore(): number {
    // TODO: Implement using calculateOptimalScore helper
    return 0;
  }

  /**
   * Get the team for the current round.
   */
  getCurrentTeam(): Team | null {
    if (this.currentRound >= this.teamSequence.length) return null;
    return this.teamSequence[this.currentRound];
  }

  /**
   * Get the list of teams remaining in the sequence (not yet played).
   */
  getRemainingTeams(): Team[] {
    return this.teamSequence.slice(this.currentRound + 1);
  }

  /**
   * Get the list of players already used.
   */
  getUsedPlayers(): Player[] {
    return this.usedPlayers;
  }

  /**
   * Serialize the current game state to a snapshot object.
   */
  serialize(): GameStateSnapshot {
    return {
      mode: this.mode,
      teamSequence: this.teamSequence.map(team => ({ ...team })),
      usedPlayers: this.usedPlayers.map(player => ({ ...player, teams: [...player.teams], stats: { ...player.stats } })),
      currentRound: this.currentRound,
      totalScore: this.totalScore,
    };
  }

  /**
   * Restore the engine state from a snapshot object.
   */
  deserialize(state: GameStateSnapshot): void {
    this.mode = state.mode;
    this.teamSequence = state.teamSequence.map(team => ({ ...team }));
    this.usedPlayers = state.usedPlayers.map(player => ({ ...player, teams: [...player.teams], stats: { ...player.stats } }));
    this.currentRound = state.currentRound;
    this.totalScore = state.totalScore;
  }
} 