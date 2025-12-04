import { validateNBA, nbaDatabase } from '../../data/nbaData';
import { Player } from '../../core/types/game';
import { GameEngineConfig } from '../../core/engine/CoreGameEngine';
import { pickTeamsWithSoftRepeats } from '../../utils/teamSelection';
import { TEAM_LOGOS } from '../../data/teamLogos';
import { getFeedbackMessage } from './feedback/feedbackEngine';
import { getGameOverFeedback } from './feedback/gameOverFeedback';

export const NBAGameConfig: GameEngineConfig = {
  title: 'NBA Career Points Challenge',
  validatePlayer: (input: string, teamName: string) => {
    const player = validateNBA(input, teamName);
    if (!player) return null;
    return {
      id: player.name.toLowerCase().replace(/\s+/g, '-'),
      name: player.name,
      teams: player.teams,
      stats: { points: player.points }
    };
  },
  scoringFn: (player: Player) => player.stats.points || 0,
  statKey: 'points',
  generateTeamSequence: () => {
    const allTeamNames = TEAM_LOGOS.map(t => t.name);
    const pickedNames = pickTeamsWithSoftRepeats(allTeamNames, 20);
    return pickedNames.map(name => {
      const logo = TEAM_LOGOS.find(t => t.name === name)?.url;
      return {
        id: name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
        name,
        logoUrl: logo,
      };
    });
  },
  data: Object.fromEntries(
    Object.entries(nbaDatabase).map(([name, player]) => [
      name,
      {
        id: player.name.toLowerCase().replace(/\s+/g, '-'),
        name: player.name,
        teams: player.teams,
        stats: { points: player.points }
      }
    ])
  ),
  getStat: (playerName: string) => {
    const player = nbaDatabase[playerName];
    return player ? player.points : 0;
  },
  getFeedbackMessage,
  getGameOverFeedback,
}; 