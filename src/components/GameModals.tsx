import React from 'react';
import { BaseModal } from './BaseModal';
import { teamLogos } from '../data/teamLogos';

interface GameModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HowToPlayModal: React.FC<GameModalProps> = ({ isOpen, onClose }) => {
  const demoTeam = 'IND';
  const team = {
    logo: teamLogos[demoTeam],
    name: 'Indianapolis Colts',
  };
  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title=""
    >
      <div className="relative">
        {/* StatStack Shield Watermark Background */}
        <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none">
          <svg className="w-3/4 rotate-1" viewBox="0 0 580.11 715.01" fill="currentColor">
            <path d="M286.74.35c1.56-.33,3.25-.45,4.83-.27,5.23.61,24.96,19.3,31.15,23.88,72.57,53.62,148.66,55.97,235.86,54.22,7.3-.15,20.41-5.01,21.52,6.4l-.02,391.1c-5.91,70.09-53.56,107.78-109.37,140.63-49.71,29.26-100.79,56.86-151.34,84.66-12.51,6.88-23.32,18.74-38.72,12.06-9.73-4.22-24.36-13.25-34.28-18.72-35.64-19.62-70.4-41.05-105.66-61.34C75.22,595.26,9.03,566.31,0,479.69L.56,81.16c3.19-7.06,18.81-3.08,24.94-2.97,48.11.89,97.24,1.47,143.76-11.33C213.9,54.58,252.91,31.59,286.74.35ZM98.04,563.14v-93h63v126l44,24v-208h63v243.5l20.65,12.29,24.35-12.29v-298.5h64v263l44-24.5v-328l1.46-1.26c16.16,1.24,32.77.92,49.09.81,4.13-.03,9.48-2.05,13.45.45v293.5c31.66-18.79,52.67-51.56,55.99-88.51l.02-355.49c-26.11-.65-52.48,1.32-78.5-1-62.48-5.57-123.36-29.7-172.02-68.82-48.66,39.66-110.2,63.58-172.99,68.82-26.37,2.2-53.04.43-79.5,1l-.03,329.57c1.34,12.18.4,24.62,2.17,36.8,4.96,34.09,27.62,63.95,57.86,79.64Z"/>
            <polygon points="291.04 118.14 316.18 188 396.04 189.15 333.14 240.8 357.04 317.14 290.54 272.19 224.05 317.14 247.12 240.79 184.05 189.15 263.91 188.01 288.95 119.57 291.04 118.14"/>
          </svg>
        </div>

        {/* Header Section */}
        <div className="text-center mb-8 relative z-10">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-neutral-800 dark:text-neutral-200 mb-2">
            QB Career Wins Challenge
          </h2>
          <p className="text-xl sm:text-2xl font-bold text-neutral-700 dark:text-neutral-300">
            How to Play
          </p>
        </div>

        {/* Content */}
        <div className="space-y-6 text-base leading-relaxed text-gray-800 dark:text-gray-200 relative z-10">
          {/* Line 1: See a Team */}
          <div className="flex items-center justify-between gap-4">
            <div className="font-medium">
              Each round you'll see a random NFL team.
            </div>
            <img
              src={team.logo}
              alt={team.name}
              className="h-10 w-10 sm:h-12 sm:w-12 shrink-0"
            />
          </div>

          {/* Line 2: Pick a QB */}
          <div className="flex items-center justify-between gap-4">
            <div className="font-medium">
              Pick a QB who played for that team.
            </div>
            <div className="px-3 py-1.5 bg-white dark:bg-neutral-800 border rounded shadow-inner font-mono text-sm">
              Peyton Manning
            </div>
          </div>

          {/* Line 3: Score = Wins */}
          <div className="flex items-center justify-between gap-4">
            <div className="font-medium">
              Your score = their career win total.
            </div>
            <div className="text-center px-3 py-1.5 bg-gray-100 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded shadow text-2xl font-bold text-blue-600 dark:text-blue-400">
              186
            </div>
          </div>
        </div>
      </div>
    </BaseModal>
  );
};

export const CleanPlayModal: React.FC<GameModalProps> = ({ isOpen, onClose }) => {
  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Game Philosophy & Help"
    >
      <div className="space-y-6 text-sm">
        {/* Game Philosophy */}
        <section>
          <h3 className="text-lg font-bold text-main dark:text-main-dark mb-2 flex items-center gap-2">
            <span>🎯</span>
            <span>Game Philosophy</span>
          </h3>
          <div className="text-neutral-600 dark:text-neutral-400 space-y-2">
            <p>Tally is a brain-first challenge.</p>
            <p>No hints. No score peeking. No do-overs.</p>
            <div className="mt-3">
              <p>The real goal?</p>
              <p>Reach 2,500 wins using nothing but memory and instinct.</p>
            </div>
          </div>
        </section>

        <div className="border-t border-neutral-200 dark:border-neutral-800 my-4" />

        {/* Help & Scoring */}
        <section>
          <h3 className="text-lg font-bold text-main dark:text-main-dark mb-2 flex items-center gap-2">
            <span>💡</span>
            <span>Help & Scoring</span>
          </h3>
          <ul className="text-neutral-600 dark:text-neutral-400 space-y-1.5 list-disc pl-4">
            <li>Your score is the total career wins of all QBs you name</li>
            <li>Higher win totals mean more points</li>
            <li>The Help button (💡) shows available QBs for the current team</li>
            <li>Using help marks that pick with an SOS tag</li>
          </ul>
        </section>

        <div className="border-t border-neutral-200 dark:border-neutral-800 my-4" />

        {/* Play Your Way */}
        <section>
          <h3 className="text-lg font-bold text-main dark:text-main-dark mb-2 flex items-center gap-2">
            <span>🌟</span>
            <span>Play Your Way</span>
          </h3>
          <div className="text-neutral-600 dark:text-neutral-400 space-y-2">
            <p>The Help button's there if you need it.</p>
            <p>Score tracking is optional.</p>
            <p>No judgment — play how you like.</p>
            <div className="mt-3">
              <p>But if you finish clean — no help, no peeking — you'll earn a small symbol by your score.</p>
              <div className="mt-3">
                <p>Not a reward. Not a boost.</p>
                <p>Just a quiet nod that says:</p>
                <p className="font-bold text-main dark:text-main-dark mt-2">"I played it straight."</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </BaseModal>
  );
}; 