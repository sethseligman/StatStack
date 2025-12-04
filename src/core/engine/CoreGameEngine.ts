// CoreGameEngine.ts
// Generalized game engine for StatStack challenges
// Accepts injected config for validation, scoring, and stat key

import { GameMode, Team, Player, GameTurnResult, GameStateSnapshot } from '../types/game';

export interface GameEngineConfig {
  title: string;
  validatePlayer: (input: string, teamName: string) => Player | null;
  scoringFn: (player: Player) => number;
  statKey: string;
  generateTeamSequence?: () => Team[];
  data: Record<string, Player>;
  getStat: (playerName: string) => number | null;
  getFeedbackMessage?: (playerName: string, stat: number, context?: { usedHelp?: boolean }) => string | null;
  getGameOverFeedback?: (input: any) => string[];
}

export class CoreGameEngine {
  private mode: GameMode = 'normal';
  private teamSequence: Team[] = [];
  private usedPlayers: Player[] = [];
  private currentRound: number = 0;
  private totalScore: number = 0;
  private config: GameEngineConfig;

  constructor(config: GameEngineConfig) {
    this.config = config;
  }

  init(gameMode: GameMode, teamSequence?: Team[]): void {
    this.mode = gameMode;
    this.usedPlayers = [];
    this.currentRound = 0;
    this.totalScore = 0;
    if (teamSequence && teamSequence.length > 0) {
      this.teamSequence = teamSequence;
    } else if (this.config.generateTeamSequence) {
      this.teamSequence = this.config.generateTeamSequence();
    } else {
      this.teamSequence = [];
    }
  }

  playTurn(playerName: string): GameTurnResult {
    if (this.currentRound >= this.teamSequence.length) {
      return { success: false, message: 'Game is already over.' };
    }
    if (this.usedPlayers.some(p => p.name.toLowerCase() === playerName.toLowerCase())) {
      return { success: false, message: 'Player already used.' };
    }
    const currentTeam = this.teamSequence[this.currentRound];
    if (!currentTeam) {
      return { success: false, message: 'No current team.' };
    }
    const player = this.config.validatePlayer(playerName, currentTeam.name);
    if (!player) {
      return { success: false, message: 'Invalid player for this team.' };
    }
    const scoreChange = this.config.scoringFn(player);
    this.usedPlayers.push({ ...player });
    this.totalScore += scoreChange;
    this.currentRound += 1;
    return {
      success: true,
      message: `Correct! +${scoreChange} ${this.config.statKey}`,
      player: { ...player },
      scoreChange,
      score: scoreChange
    };
  }

  getScore(): number {
    return this.totalScore;
  }
  getUsedPlayers(): Player[] {
    return this.usedPlayers;
  }
  getCurrentTeam(): Team | null {
    if (this.currentRound >= this.teamSequence.length) return null;
    return this.teamSequence[this.currentRound];
  }
  getRemainingTeams(): Team[] {
    return this.teamSequence.slice(this.currentRound + 1);
  }
  serialize(): GameStateSnapshot {
    return {
      mode: this.mode,
      teamSequence: this.teamSequence.map(team => ({ ...team })),
      usedPlayers: this.usedPlayers.map(player => ({ ...player, teams: [...player.teams], stats: { ...player.stats } })),
      currentRound: this.currentRound,
      totalScore: this.totalScore,
    };
  }
  deserialize(state: GameStateSnapshot): void {
    this.mode = state.mode;
    this.teamSequence = state.teamSequence.map(team => ({ ...team }));
    this.usedPlayers = state.usedPlayers.map(player => ({ ...player, teams: [...player.teams], stats: { ...player.stats } }));
    this.currentRound = state.currentRound;
    this.totalScore = state.totalScore;
  }
} 