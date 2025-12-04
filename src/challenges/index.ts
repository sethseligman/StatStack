import { QBGameConfig } from './qb-wins/QBGameConfig';
import { NBAGameConfig } from './nba-points/NBAGameConfig';
import { GameEngineConfig } from '../core/engine/CoreGameEngine';

export interface ChallengeEntry {
  id: string;
  title: string;
  icon?: string;
  config: GameEngineConfig;
  statKey: string;
}

export const challenges: ChallengeEntry[] = [
  {
    id: 'qb-wins',
    title: 'QB Career Wins',
    icon: '🏈',
    config: QBGameConfig,
    statKey: 'wins',
  },
  {
    id: 'nba-points',
    title: 'NBA Career Points',
    icon: '🏀',
    config: NBAGameConfig,
    statKey: 'points',
  }
];

export function getChallengeById(id: string): ChallengeEntry | undefined {
  return challenges.find(challenge => challenge.id === id);
} 