import React from 'react';

interface RulesModalProps {
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-start justify-center z-50 pt-4 sm:pt-20 px-3 sm:p-4">
      <div className="bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl w-full max-w-2xl h-[80vh] sm:h-[80vh] overflow-hidden border border-blue-100 dark:border-blue-900/40 flex flex-col">
        {/* Sticky Header Section */}
        <div className="relative mb-2 sticky top-0 z-20 bg-white/90 dark:bg-neutral-900/90 backdrop-blur-sm">
          {/* Watermark background icon - even lower and larger, but now sticky with header */}
          <div className="absolute left-1/2 top-[65%] -translate-x-1/2 w-[70%] max-w-[420px] opacity-[0.05] pointer-events-none select-none z-0">
            <svg className="w-full rotate-1" viewBox="0 0 580.11 715.01" fill="currentColor">
              <path d="M286.74.35c1.56-.33,3.25-.45,4.83-.27,5.23.61,24.96,19.3,31.15,23.88,72.57,53.62,148.66,55.97,235.86,54.22,7.3-.15,20.41-5.01,21.52,6.4l-.02,391.1c-5.91,70.09-53.56,107.78-109.37,140.63-49.71,29.26-100.79,56.86-151.34,84.66-12.51,6.88-23.32,18.74-38.72,12.06-9.73-4.22-24.36-13.25-34.28-18.72-35.64-19.62-70.4-41.05-105.66-61.34C75.22,595.26,9.03,566.31,0,479.69L.56,81.16c3.19-7.06,18.81-3.08,24.94-2.97,48.11.89,97.24,1.47,143.76-11.33C213.9,54.58,252.91,31.59,286.74.35ZM98.04,563.14v-93h63v126l44,24v-208h63v243.5l20.65,12.29,24.35-12.29v-298.5h64v263l44-24.5v-328l1.46-1.26c16.16,1.24,32.77.92,49.09.81,4.13-.03,9.48-2.05,13.45.45v293.5c31.66-18.79,52.67-51.56,55.99-88.51l.02-355.49c-26.11-.65-52.48,1.32-78.5-1-62.48-5.57-123.36-29.7-172.02-68.82-48.66,39.66-110.2,63.58-172.99,68.82-26.37,2.2-53.04.43-79.5,1l-.03,329.57c1.34,12.18.4,24.62,2.17,36.8,4.96,34.09,27.62,63.95,57.86,79.64Z"/>
              <polygon points="291.04 118.14 316.18 188 396.04 189.15 333.14 240.8 357.04 317.14 290.54 272.19 224.05 317.14 247.12 240.79 184.05 189.15 263.91 188.01 288.95 119.57 291.04 118.14"/>
            </svg>
          </div>
          {/* Top row: X right only */}
          <div className="flex items-center justify-end relative z-10 px-4 pt-4">
            <button
              onClick={onClose}
              className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors ml-auto"
              aria-label="Close modal"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          {/* Titles */}
          <div className="flex flex-col items-center justify-center relative z-10 px-4 pb-2 pt-2">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-neutral-800 dark:text-neutral-200 text-center">
              QB Career Wins Challenge
            </h2>
            <p className="text-2xl sm:text-3xl font-bold text-neutral-700 dark:text-neutral-300 text-center mt-1">
              How to Play
            </p>
          </div>
        </div>
        {/* Scrollable Content */}
        <div className="p-0 sm:p-0 flex-1 overflow-y-auto">

          {/* Rules Card */}
          <div className="bg-white dark:bg-neutral-900 rounded-md border border-neutral-200 dark:border-neutral-700 shadow-lg p-5 flex flex-col items-start gap-2 transition hover:shadow-xl mx-4 mb-5">
            <div className="flex items-center gap-2 mb-1">
              <svg className="w-5 h-5 text-blue-500 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><ellipse cx="12" cy="12" rx="10" ry="6" fill="#3b82f6" /><path d="M8 12h8M12 8v8" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></svg>
              <div className="text-lg font-bold text-gray-900 dark:text-white">The Rules</div>
            </div>
            <ul className="list-disc pl-6">
              <li><p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">Every Game consists of 20 rounds.</p></li>
              <li><p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">Each round you will be show a random team</p></li>
              <li><p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">Pick any QB who suited up for that team.</p></li>
              <li><p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">Earn that QB's total regular season career wins as points.</p></li>
              <li><p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">Each QB can only be used once.</p></li>
            </ul>
          </div>

          {/* Scoring Card */}
          <div className="bg-white dark:bg-neutral-900 rounded-md border border-neutral-200 dark:border-neutral-700 shadow-lg p-5 flex flex-col items-start gap-2 transition hover:shadow-xl mx-4 mb-5">
            <div className="flex items-center gap-2 mb-1">
              <svg className="w-5 h-5 text-blue-500 dark:text-blue-400" fill="none" viewBox="0 0 20 20"><path d="M13.553 2.553a.75.75 0 0 1 1.06 0c2.93 2.93 3.387 6.7 2.13 9.44C15.5 15.5 12 17 10 17s-5.5-1.5-6.743-5.007c-1.257-2.74-.8-6.51 2.13-9.44a.75.75 0 0 1 1.06 0l2.553 2.553a.75.75 0 0 0 1.06 0l2.553-2.553z" /></svg>
              <div className="text-lg font-bold text-gray-900 dark:text-white">Scoring</div>
            </div>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">Peyton Manning = 186 Career Regular Season Wins = 186 Points</p>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">Your total score is the sum of career wins from your 20 picks.</p>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">2500+ is GOAT status.</p>
          </div>

          {/* Game Mode Card */}
          <div className="bg-white dark:bg-neutral-900 rounded-md border border-neutral-200 dark:border-neutral-700 shadow-lg p-5 flex flex-col items-start gap-2 transition hover:shadow-xl mx-4 mb-5">
            <div className="flex items-center gap-2 mb-1">
              <svg className="w-5 h-5 text-blue-500 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><circle cx="12" cy="12" r="10" stroke="#3b82f6" strokeWidth="2" fill="none" /><circle cx="12" cy="12" r="5" stroke="#3b82f6" strokeWidth="2" fill="none" /><circle cx="12" cy="12" r="2" fill="#3b82f6" /></svg>
              <span className="text-lg font-bold text-gray-900 dark:text-white text-center">Game Mode</span>
            </div>
            <div className="w-full flex flex-col divide-y divide-neutral-200 dark:divide-neutral-700">
              <div className="py-2">
                <div className="font-semibold text-blue-900 dark:text-blue-100 mb-1">Daily Challenge</div>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">One shot for the leaderboard.</p>
              </div>
              <div className="py-2">
                <div className="font-semibold text-blue-900 dark:text-blue-100 mb-1">Practice Mode</div>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">Unlimited warmups. Results don't count for stats.</p>
              </div>
            </div>
          </div>

          {/* Difficulty Card */}
          <div className="bg-white dark:bg-neutral-900 rounded-md border border-neutral-200 dark:border-neutral-700 shadow-lg p-5 flex flex-col items-start gap-2 transition hover:shadow-xl mx-4 mb-8">
            <div className="flex items-center gap-2 mb-1">
              <svg className="w-5 h-5 text-blue-500 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><circle cx="12" cy="12" r="10" stroke="#3b82f6" strokeWidth="2" fill="none" /><circle cx="12" cy="12" r="5" stroke="#3b82f6" strokeWidth="2" fill="none" /><circle cx="12" cy="12" r="2" fill="#3b82f6" /></svg>
              <div className="text-lg font-bold text-gray-900 dark:text-white">Difficulty</div>
            </div>
            <div className="w-full flex flex-col divide-y divide-neutral-200 dark:divide-neutral-700">
              <div className="py-2">
                <div className="font-semibold text-blue-900 dark:text-blue-100 mb-1">Normal</div>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">Just click on any available QB. What most people play and the most fun.</p>
              </div>
              <div className="py-2">
                <div className="font-semibold text-blue-900 dark:text-blue-100 mb-1">Expert</div>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">No lists to help you out. Just you and useless knowledge in your head.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}; 