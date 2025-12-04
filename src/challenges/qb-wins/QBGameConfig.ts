import { validateQB, qbDatabase } from '../../data/qbData';
import { Player } from '../../core/types/game';
import { GameEngineConfig } from '../../core/engine/CoreGameEngine';
import { pickTeamsWithSoftRepeats } from '../../utils/teamSelection';
import { TEAM_LOGOS } from '../../data/teamLogos';
import { getFeedbackMessage } from './feedback/feedbackEngine';
import { getGameOverFeedback } from './feedback/gameOverFeedback';

export const QBGameConfig: GameEngineConfig = {
  title: 'QB Career Wins Challenge',
  validatePlayer: (input: string, teamName: string) => {
    const qb = validateQB(input, teamName);
    if (!qb) return null;
    return {
      id: qb.name.toLowerCase().replace(/\s+/g, '-'),
      name: qb.name,
      teams: qb.teams,
      stats: { wins: qb.wins }
    };
  },
  scoringFn: (player: Player) => player.stats.wins || 0,
  statKey: 'wins',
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
    Object.entries(qbDatabase).map(([name, qb]) => [
      name,
      {
        id: qb.name.toLowerCase().replace(/\s+/g, '-'),
        name: qb.name,
        teams: qb.teams,
        stats: { wins: qb.wins }
      }
    ])
  ),
  getStat: (playerName: string) => {
    const qb = qbDatabase[playerName];
    return qb ? qb.wins : 0;
  },
  getFeedbackMessage,
  getGameOverFeedback,
}; 