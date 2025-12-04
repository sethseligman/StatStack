import React, { useState, useEffect, useRef } from 'react';
import { useGameStore } from '../store/gameStore';
import { formatQBDisplayName, findClosestMatch, findMatchingQBs } from '../data/qbData.ts';
import { getTeamLogo } from '../data/teamLogos';
import { teamColors } from '../data/teamColors';
import { useLeaderboardStore, GameRecord } from '../store/leaderboardStore';
import { useParams } from 'react-router-dom';
import { gameRegistry } from '../config/gameRegistry';
import { scoreGuess } from '../core/engine/scoreGuess';
import { getFeedbackMessage, FeedbackEvent } from '../core/feedback/feedbackEngine';
import { getChallengeById } from '../challenges';
import { QBPlayerData } from '../challenges/qb-wins/config';
import { Pick } from '../core/types/game';
import { useAuthStore } from '../store/authStore';
import { submitLeaderboardEntry } from '../core/firebase/leaderboard';
import { getTodayDateKey } from '../utils/date';
import { loadGameSession, saveGameSession, createInitialGameSession, updateGameSessionWithPick, completeGameSession } from '../utils/gameSessionPersistence';
import { updateUserChallengeStats } from '../core/firebase/users';
import { fetchDailyChallenge } from '../utils/fetchDailyChallenge';
import { advanceRound } from '../core/engine/advanceRound';
import { useTutorialStore } from '../store/tutorialStore';
import { useUserStats } from '../hooks/useUserStats';
import { SNARKY_INACTIVITY_COMMENTS } from '../challenges/qb-wins/feedback/feedbackLines';

// Lazy load heavy components
import {
  LazyGameOver,
  LazyLeaderboardModal,
  LazyGameIntroModal,
  LazySpecialEffects,
  LazyHalftimeEffect,
  LazyHelpMenu,
  LazyHelpPenaltyEffect,
  LazyTutorialOverlay,
  LazyScoreDisplay,
  LazyFlipNumber,
  LazyQwertyKeyboard,
  LazyAnimatedInfoButton
} from '../components/LazyComponents';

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

// Helper function to capitalize first letter of each word
const capitalizeWords = (str: string) => {
  return str.replace(/(?:^|\s)\S/g, (letter) => letter.toUpperCase());
};

const TeamDisplay: React.FC<{ 
  team: string | null; 
  isShuffling: boolean; 
  shufflingTeam: string | undefined;
  picks: Pick<QBPlayerData>[];
  startNextRound: () => void;
  setShowBradyEffect: (show: boolean) => void;
  showBradyEffect: boolean;
  isHelpPenaltyActive: boolean;
}> = ({ 
  team, 
  isShuffling, 
  shufflingTeam,
  picks,
  startNextRound,
  setShowBradyEffect,
  showBradyEffect,
  isHelpPenaltyActive
}) => {
  const [animatingQB, setAnimatingQB] = useState<{
    team: string;
    startRect: DOMRect | null;
    endRect: DOMRect | null;
    targetIndex: number;
  } | null>(null);
  const centerLogoRef = useRef<HTMLDivElement>(null);
  const gridCellRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [shouldAnimateQBToGrid, setShouldAnimateQBToGrid] = useState(false);

  // Handle new pick animation
  useEffect(() => {
    if (shouldAnimateQBToGrid && picks.length > 0 && !isShuffling && team) {
      const lastPick = picks[picks.length - 1];
      const targetIndex = picks.length - 1;
      const isBradyPick = lastPick.player.name.toLowerCase().includes('brady');
      
      // Get the center logo position - using the image element
      const centerLogoImg = centerLogoRef.current?.querySelector('img');
      
      if (centerLogoImg) {
        const imgRect = centerLogoImg.getBoundingClientRect();
        
        // Use the image's actual position and dimensions
        const startRect = new DOMRect(
          imgRect.left,
          imgRect.top,
          imgRect.width,
          imgRect.height
        );
        
        // Get the target grid cell position
        const endRect = gridCellRefs.current[targetIndex]?.getBoundingClientRect() || null;

        if (startRect && endRect) {
          // For Brady picks, wait for the effect to complete (2000ms) before starting animation
          const startAnimation = () => {
            setAnimatingQB({
              team: lastPick.player.name,
              startRect,
              endRect,
              targetIndex
            });

            // Remove the animating QB after animation completes
            setTimeout(() => {
              setAnimatingQB(null);
              setShouldAnimateQBToGrid(false);
              if (!isHelpPenaltyActive) {
              startNextRound();
              }
            }, 300);
          };

          if (isBradyPick) {
            // Don't start animation yet, it will be triggered after Brady effect
            return;
          } else {
            startAnimation();
          }
        }
      }
    }
  }, [shouldAnimateQBToGrid, picks.length, team, isShuffling, startNextRound, setShowBradyEffect, isHelpPenaltyActive]);

  // Handle Brady effect and subsequent animation
  useEffect(() => {
    if (showBradyEffect && picks.length > 0 && !isShuffling && team) {
      const lastPick = picks[picks.length - 1];
      const targetIndex = picks.length - 1;
      
      // Wait for Brady effect to complete
      setTimeout(() => {
        // Get positions after Brady effect
        const centerLogoImg = centerLogoRef.current?.querySelector('img');
        
        if (centerLogoImg) {
          const imgRect = centerLogoImg.getBoundingClientRect();
          const startRect = new DOMRect(
            imgRect.left,
            imgRect.top,
            imgRect.width,
            imgRect.height
          );
          
          const endRect = gridCellRefs.current[targetIndex]?.getBoundingClientRect() || null;

          if (startRect && endRect) {
            setShowBradyEffect(false);
            setAnimatingQB({
              team: lastPick.player.name,
              startRect,
              endRect,
              targetIndex
            });

            // Remove the animating QB after animation completes
            setTimeout(() => {
              setAnimatingQB(null);
              setShouldAnimateQBToGrid(false);
              if (!isHelpPenaltyActive) {
              startNextRound();
              }
            }, 300);
          }
        }
      }, 2000);
    }
  }, [showBradyEffect, picks.length, team, isShuffling, startNextRound, setShowBradyEffect, isHelpPenaltyActive]);

  // Trigger animation when a new pick is added
  useEffect(() => {
    if (picks.length > 0 && !isShuffling) {
      setShouldAnimateQBToGrid(true);
    }
  }, [picks.length]);

  return (
    <div className="relative w-full">
      {/* Animated QB Clone */}
      {animatingQB && animatingQB.startRect && animatingQB.endRect && (
        <div
          className="fixed pointer-events-none z-50"
          style={{
            position: 'fixed',
            width: `${animatingQB.startRect.width}px`,
            height: `${animatingQB.startRect.height}px`,
            left: 0,
            top: 0,
            transform: `translate3d(${animatingQB.startRect.left}px, ${animatingQB.startRect.top}px, 0)`,
            animation: 'move-to-grid 300ms cubic-bezier(0.34, 1.56, 0.64, 1) forwards'
          }}
        >
          <style>{`
            @keyframes move-to-grid {
              0% {
                width: ${animatingQB.startRect.width}px;
                height: ${animatingQB.startRect.height}px;
                transform: translate3d(${animatingQB.startRect.left}px, ${animatingQB.startRect.top}px, 0);
              }
              to {
                width: ${animatingQB.endRect.width}px;
                height: ${animatingQB.endRect.height}px;
                transform: translate3d(${animatingQB.endRect.left}px, ${animatingQB.endRect.top}px, 0);
              }
            }
          `}</style>
          <img 
            src={getTeamLogo(animatingQB.team)}
            alt={animatingQB.team}
            className="w-full h-full object-contain"
          />
        </div>
      )}

      <div className="flex flex-col items-center gap-4">
        {/* Team Display */}
        <div className="relative flex flex-col items-center">
          <div 
            ref={centerLogoRef}
            className={`relative z-10 flex flex-col items-center justify-center transition-all duration-300 mx-auto w-[140px] sm:w-[200px] h-[180px] sm:h-[240px] gap-1 sm:gap-2 ${
              isShuffling ? 'scale-105 rotate-3' : ''
            }`}
          >
            <img 
              src={getTeamLogo(shufflingTeam || team || '')} 
              alt={shufflingTeam || team || ''} 
              className={`w-24 h-24 sm:w-36 sm:h-36 object-contain transition-all duration-300 drop-shadow-md ${
                isShuffling ? 'animate-pulse-fast scale-110 rotate-6' : 'animate-pulse-slow'
              }`}
              style={{ filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.10))' }}
            />
            <div className={`flex items-center justify-center w-full transition-all duration-300 ${
              isShuffling ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
            }`}>
              {!isShuffling && (shufflingTeam || team) && (() => {
                const displayTeam = shufflingTeam || team || '';
                const lastSpace = displayTeam.lastIndexOf(' ');
                const location = displayTeam.slice(0, lastSpace);
                const nickname = displayTeam.slice(lastSpace + 1);
                
                // Determine text size classes based on name length
                const getTextSizeClass = (text: string) => {
                  if (text.length > 12) return 'text-base sm:text-lg lg:text-2xl';
                  if (text.length > 10) return 'text-lg sm:text-xl lg:text-3xl';
                  return 'text-xl sm:text-2xl lg:text-4xl';
                };

                const getNicknameTextSizeClass = (text: string) => {
                  if (text.length > 10) return 'text-lg sm:text-2xl lg:text-3xl';
                  if (text.length > 8) return 'text-xl sm:text-3xl lg:text-4xl';
                  return 'text-2xl sm:text-4xl lg:text-4xl';
                };

                // Special handling for teams with long names
                const shouldSplitLocation = location.length > 12;
                const locationParts = shouldSplitLocation ? location.split(' ') : [location];

                return (
                  <div className="w-full text-center px-0.5 mt-1">
                    {shouldSplitLocation ? (
                      locationParts.map((part, index) => (
                        <div 
                          key={index}
                          className={`${getTextSizeClass(part)} leading-tight font-sans ${teamColors[displayTeam] || 'text-main dark:text-main-dark'} drop-shadow-sm`}
                          style={{ textShadow: '0 1px 4px rgba(0,0,0,0.10)' }}
                        >
                          {part}
                        </div>
                      ))
                    ) : (
                      <div className={`${getTextSizeClass(location)} font-sans ${teamColors[displayTeam] || 'text-main dark:text-main-dark'} drop-shadow-sm`}
                        style={{ textShadow: '0 1px 4px rgba(0,0,0,0.10)' }}>
                        {location}
                      </div>
                    )}
                    <div className={`${getNicknameTextSizeClass(nickname)} font-bold font-sans leading-tight ${teamColors[displayTeam] || 'text-main dark:text-main-dark'} drop-shadow`}
                      style={{ textShadow: '0 2px 8px rgba(0,0,0,0.13)' }}>
                      {nickname}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Helper to get today's top 3 scores
function getTodaysTopScores(qbWinsLeaderboard: GameRecord[]): GameRecord[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return qbWinsLeaderboard
    .filter((record: GameRecord) => {
      const recordDate = new Date(record.timestamp);
      recordDate.setHours(0, 0, 0, 0);
      return recordDate.getTime() === today.getTime();
    })
    .sort((a: GameRecord, b: GameRecord) => b.score - a.score)
    .slice(0, 3);
}

// Add CSS for pulse/glow animation
const scorePulseStyles = `
@keyframes score-pulse-emerald {
  0%, 100% { text-shadow: 0 0 0 #34d399; }
  50% { text-shadow: 0 0 16px 4px #34d399; }
}
@keyframes score-pulse-blue {
  0%, 100% { text-shadow: 0 0 0 #3b82f6; }
  50% { text-shadow: 0 0 16px 4px #3b82f6; }
}
@keyframes score-pulse-purple {
  0%, 100% { text-shadow: 0 0 0 #a78bfa; }
  50% { text-shadow: 0 0 16px 4px #a78bfa; }
}
@keyframes score-pulse-orange {
  0%, 100% { text-shadow: 0 0 0 #f59e42; }
  50% { text-shadow: 0 0 16px 4px #f59e42; }
}
@keyframes score-pulse-red {
  0%, 100% { text-shadow: 0 0 0 #ef4444; }
  50% { text-shadow: 0 0 20px 6px #ef4444; }
}
`;

// Add shimmer animation styles
const shimmerStyles = `
@keyframes shimmer {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}

.shimmer-text {
  position: relative;
  overflow: hidden;
}

.shimmer-text::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(90deg, transparent 0%, rgba(255, 215, 0, 0.6) 50%, transparent 100%);
  background-size: 200% 100%;
  animation: shimmer 2s ease-in-out infinite;
  pointer-events: none;
}

.dark .shimmer-text::before {
  background: linear-gradient(90deg, transparent 0%, rgba(255, 215, 0, 0.5) 50%, transparent 100%);
  background-size: 200% 100%;
}
`;

if (typeof document !== 'undefined' && !document.getElementById('score-pulse-styles')) {
  const style = document.createElement('style');
  style.id = 'score-pulse-styles';
  style.innerHTML = scorePulseStyles + shimmerStyles;
  document.head.appendChild(style);
}

// Add simple CSS for blinking/pulsing
const scoreBlinkStyles = `
@keyframes score-blink {
  0%, 100% { opacity: 1; text-shadow: 0 0 0 #34d399; }
  50% { opacity: 0.7; text-shadow: 0 0 32px 12px #34d399; }
}
.score-blink {
  animation: score-blink 1.2s infinite;
  font-size: 1.5rem;
  font-weight: 900;
  line-height: 1;
}
`;
if (typeof document !== 'undefined' && !document.getElementById('score-blink-styles')) {
  const style = document.createElement('style');
  style.id = 'score-blink-styles';
  style.innerHTML = scoreBlinkStyles;
  document.head.appendChild(style);
}

// Helper to get score color class
function getScoreColorClass(score: number) {
  if (score >= 2500) return 'text-yellow-400'; // Legendary
  if (score >= 2250) return 'text-rose-500';
  if (score >= 2000) return 'text-pink-500';
  if (score >= 1750) return 'text-purple-500';
  if (score >= 1500) return 'text-amber-500';
  if (score >= 1000) return 'text-emerald-500';
  if (score >= 500) return 'text-blue-500';
  return 'text-neutral-500';
}

// Helper to get a unique key for each pick
const getPickKey = (pick: Pick<QBPlayerData>, idx: number) => `${pick.player.name}-${pick.team}-${idx}`;

// Helper function to extract first name from full name


// Helper function to sort QBs based on game mode and help state
const sortQBs = (qbs: { name: string; wins: number }[], isEasyMode: boolean, showHelpDropdown: boolean, currentPickUsedHelp: boolean = false) => {
  const shouldSortAlphabetically = isEasyMode || (!isEasyMode && (showHelpDropdown || currentPickUsedHelp));
  
  console.log('🔍 sortQBs debug:', { isEasyMode, showHelpDropdown, currentPickUsedHelp, shouldSortAlphabetically });
  
  if (shouldSortAlphabetically) {
    const sorted = qbs.sort((a, b) => a.name.localeCompare(b.name));
    console.log('🔍 Sorted QBs:', sorted.map(qb => qb.name));
    return sorted;
  } else {
    return qbs.sort(() => Math.random() - 0.5);
  }
};

// Helper function to reorganize array into column-major order for grid display
function toColumnMajorOrder<T>(items: T[], columns: number): T[] {
  const rows = Math.ceil(items.length / columns);
  const result: T[] = [];

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const index = col * rows + row;
      if (index < items.length) {
        result.push(items[index]);
      }
    }
  }

  return result;
}

// Helper function to filter out zero-win QBs from available lists
const filterZeroWinQBs = (qbs: { name: string; wins: number }[]): { name: string; wins: number }[] => {
  return qbs.filter(qb => qb.wins > 0);
};



export function GameShell() {
  const {
    gameSession,
    isEasyMode,
    initializeGameSession,
    toggleScore,
    addPick,
    updateScore,
    setCurrentTeam,
    setIsGameOver,
    setFeedbackMessage,
    setGameSessionTotalScore,
    setGameSessionOptimalScore,
    setGameSessionOptimalPicks,
    setGameSessionCurrentPickUsedHelp,
    setGameSessionPicks,
    _hasHydrated,
    setHasHydrated,
  } = useGameStore();

  const {
    currentTeam,
    picks,
    isGameOver,
    usedQBs,
    totalScore,
    currentPickUsedHelp,
    feedbackMessage
  } = gameSession;

  const { qbWinsLeaderboard } = useLeaderboardStore();
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showHelpDropdown, setShowHelpDropdown] = useState(false);
  const [availableQBs, setAvailableQBs] = useState<{ name: string; wins: number }[]>([]);
  const [isShuffling, setIsShuffling] = useState(false);
  const [shufflingTeam, setShufflingTeam] = useState<string | undefined>(undefined);
  const [isValidInput, setIsValidInput] = useState<boolean | null>(null);
  const [showRules, setShowRules] = useState(true);
  const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);
  const [isInitialStart, setIsInitialStart] = useState(true);
  const [showHelpMenu, setShowHelpMenu] = useState(false);
  const [helpMenuPosition, setHelpMenuPosition] = useState({ top: 0, right: 0 });
  const helpButtonRef = useRef<HTMLButtonElement>(null);
  const desktopHelpButtonRef = useRef<HTMLButtonElement>(null);
  const [recentTeams, setRecentTeams] = useState<string[]>([]);
  const [showScoreDisplay, setShowScoreDisplay] = useState(false);
  const [lastScore, setLastScore] = useState(0);
  const [lastQBName, setLastQBName] = useState<string>('');
  const suggestionTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [isBradyEffectActive, setIsBradyEffectActive] = useState(false);
  const [showHalftimeEffect, setShowHalftimeEffect] = useState(false);
  const [showLongPressHint, setShowLongPressHint] = useState(false);
  const [isLongPressing, setIsLongPressing] = useState(false);
  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const wrongAttemptsRef = useRef(0);
  const [isInactive, setIsInactive] = useState(false);
  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [typedHelpText, setTypedHelpText] = useState("");
  const [showHelpButton, setShowHelpButton] = useState(false);
  const [showHelpPenalty, setShowHelpPenalty] = useState(false);
  const [helpPenaltyScore, setHelpPenaltyScore] = useState(0);
  const [isHelpPenaltyCompleting, setIsHelpPenaltyCompleting] = useState(false);
  const [isCelebrationActive, setIsCelebrationActive] = useState(false);
  const [marqueeStates, setMarqueeStates] = useState<{ [key: string]: 'idle' | 'scrollingLeft' | 'offscreenPause' | 'scrollingRightJump' | 'scrollingRight' }>({});
  const marqueeTimers = useRef<{ [key: string]: NodeJS.Timeout }>({});
  const lastPickCountRef = useRef<number>(0);
  const [isMobile, setIsMobile] = useState<boolean>(typeof window !== 'undefined' ? window.innerWidth < 640 : true);
  const [teamSequence, setTeamSequence] = useState<string[] | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isFetchingDaily, setIsFetchingDaily] = useState(false);
  const { challengeId } = useParams();
  const challengeConfig = getChallengeById(challengeId || 'qb-wins');
  const challengeNotFound = !!challengeId && !getChallengeById(challengeId);
  const tutorialStep = useTutorialStore((s) => s.tutorialStep);
  const setTutorialStep = useTutorialStore((s) => s.setTutorialStep);
  const shouldShowTutorial = useTutorialStore((s) => s.shouldShowTutorial);
  const [isSnarkyCommentShowing, setIsSnarkyCommentShowing] = useState(false);
  const [showShimmerEffect, setShowShimmerEffect] = useState(false);

  if (!challengeConfig) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-center p-8">
        <h2 className="text-2xl font-bold mb-4 text-red-600">Challenge not found</h2>
        <p className="mb-4">The challenge you requested does not exist.</p>
        <button onClick={() => window.location.href = '/'} className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-lg">Back to Lobby</button>
      </div>
    );
  }

  const todaysTopScores = getTodaysTopScores(qbWinsLeaderboard);

  const [feedbackVisible, setFeedbackVisible] = useState(false);

  const user = useAuthStore(state => state.user);
  const { isLoggedIn, isAnonymous } = useAuthStore();
  const { stats: userStats } = useUserStats(challengeId || 'qb-wins');

  // Determine tutorial step based on auth state and user stats
  useEffect(() => {
    const shouldShow = shouldShowTutorial(isLoggedIn, isAnonymous, userStats);
    setTutorialStep(shouldShow ? 0 : -1);
  }, [isLoggedIn, isAnonymous, userStats, shouldShowTutorial, setTutorialStep]);

  const hasSubmittedResult = useRef(false);
  const finalPicksRef = useRef<Pick<QBPlayerData>[]>([]);
  const finalScoreRef = useRef<number>(0);
  const finalGameStartTimeRef = useRef<number | null>(null);
  const finalGameEndTimeRef = useRef<number | null>(null);
  const finalOptimalScoreRef = useRef<number>(0);
  const finalOptimalPicksRef = useRef<any[]>([]);
  const finalIsEasyModeRef = useRef<boolean>(isEasyMode);

  // Snapshot final game state when isGameOver becomes true
  useEffect(() => {
    if (isGameOver && !hasSubmittedResult.current) {
      finalPicksRef.current = [...picks];
      finalScoreRef.current = totalScore;
      finalGameStartTimeRef.current = useGameStore.getState().gameSession.gameStartTime;
      finalGameEndTimeRef.current = useGameStore.getState().gameSession.gameEndTime;
      finalOptimalScoreRef.current = useGameStore.getState().gameSession.optimalScore;
      finalOptimalPicksRef.current = useGameStore.getState().gameSession.optimalPicks;
      finalIsEasyModeRef.current = isEasyMode;
    }
  }, [isGameOver]);

  // Post-game effect: save to localStorage and submit leaderboard only once
  useEffect(() => {
    const currentMode = useGameStore.getState().gameSession.mode;

    if (isGameOver && (currentMode === 'daily' || currentMode === 'daily-deep') && !hasSubmittedResult.current) {
      hasSubmittedResult.current = true;
      
      // Get final state from the store instead of using refs
      const finalState = useGameStore.getState();
      const finalScore = finalState.gameSession.totalScore;
      const finalIsEasyMode = finalState.isEasyMode;
      const finalOptimalScore = finalState.gameSession.optimalScore;
      const finalGameStartTime = finalState.gameSession.gameStartTime;
      const finalGameEndTime = finalState.gameSession.gameEndTime;
      
      console.log('🎯 Submitting leaderboard entry:', {
        score: finalScore,
        isEasyMode: finalIsEasyMode,
        optimalScore: finalOptimalScore,
        gameStartTime: finalGameStartTime,
        gameEndTime: finalGameEndTime
      });

      // Save to localStorage
      completeGameSession({
        gameId: finalState.gameSession.currentGameId,
        mode: 'daily',
        picks: finalState.gameSession.picks,
        score: finalScore,
        optimalScore: finalOptimalScore,
        optimalPicks: finalState.gameSession.optimalPicks,
        gameStartTime: finalGameStartTime,
        gameEndTime: finalGameEndTime,
      });
      
      // Leaderboard submission logic
      if (user && user.uid) {
        const dateStr = getTodayDateKey();
        const mode = finalIsEasyMode ? 'normal' : 'expert';
        const maxScore = finalOptimalScore || 1;
        const efficiency = maxScore > 0 ? finalScore / maxScore : 0;
        const duration = (finalGameEndTime && finalGameStartTime)
          ? (finalGameEndTime - finalGameStartTime)
          : null;
        const entry = {
          uid: user.uid,
          score: finalScore,
          efficiency,
          timestamp: Date.now(),
          duration,
          name: user.displayName || null,
          mode: finalIsEasyMode ? ('normal' as const) : ('expert' as const),
        };
        submitLeaderboardEntry({
          challengeId: finalState.gameSession.currentGameId, // Use the current game ID from store
          dateStr,
          entry,
        }).catch((err) => {
          console.error('Leaderboard submission failed:', err);
        });
        // User stats submission (only for registered users)
        if (!user.isAnonymous) {
          console.log('🔍 DEBUG: Saving user stats with challengeId:', finalState.gameSession.currentGameId);
          console.log('🔍 DEBUG: Game session details:', {
            currentGameId: finalState.gameSession.currentGameId,
            mode: finalState.gameSession.mode,
            totalScore: finalState.gameSession.totalScore,
            picks: finalState.gameSession.picks.length
          });
          updateUserChallengeStats({
            uid: user.uid,
            challengeId: finalState.gameSession.currentGameId, // Use actual game ID from session
            dateStr,
            score: finalScore,
            efficiency,
            mode,
          });
        }
      }
    }
    // Reset flag if game is reset
    if (!isGameOver) {
      hasSubmittedResult.current = false;
    }
  }, [isGameOver, user, challengeConfig.id]);

  // Feedback fade and auto-clear logic
  useEffect(() => {
    if (feedbackMessage) {
      setFeedbackVisible(true);
      const timer = setTimeout(() => {
        setFeedbackVisible(false);
        setTimeout(() => setFeedbackMessage(''), 300); // Wait for fade-out (300ms)
      }, 1800); // Display time: 1800ms (1.8 seconds)
      return () => clearTimeout(timer);
    } else {
      setFeedbackVisible(false);
    }
  }, [feedbackMessage, setFeedbackMessage]);

  useEffect(() => {
    console.log('🎮 Initializing game');
    initializeGameSession(challengeId || 'qb-wins', 'daily');
    setShowRules(true);
    setIsInitialStart(true);
    // Only reset game mode if it's not already set
    const currentMode = useGameStore.getState().gameSession.mode;
    if (!currentMode) {
      console.log('🎮 No game mode set, resetting to null');
      useGameStore.getState().setGameMode(null);
    } else {
      console.log('🎮 Preserving existing game mode:', currentMode);
    }

    // Check for in-progress daily challenge (both quick and deep)
    const quickSessionResult = loadGameSession({ gameId: (challengeId || 'qb-wins') + '-quick', mode: 'daily' });
    const deepSessionResult = loadGameSession({ gameId: (challengeId || 'qb-wins') + '-deep', mode: 'daily' });
    
    // Check quick stack first
    if (quickSessionResult.session) {
      try {
        const obj = quickSessionResult.session;
        if (obj.started && Array.isArray(obj.picks) && !obj.completed && obj.picks.length > 0) {
          console.log('🎮 Found in-progress Quick Stack game, restoring state');
          const { setGameMode, setGameSessionPicks, setGameSessionTotalScore, setGameSessionOptimalScore, setGameSessionOptimalPicks, setGameSessionGameStartTime, setGameSessionIsGameOver } = useGameStore.getState();
          
          // Initialize the game session with the correct game ID
          initializeGameSession((challengeId || 'qb-wins') + '-quick', 'daily');
          
          // Restore all game state
          setGameSessionPicks(obj.picks);
          setGameSessionTotalScore(obj.score || 0);
          setGameSessionOptimalScore(obj.optimalScore || 0);
          setGameSessionOptimalPicks(obj.optimalPicks || []);
          setGameSessionIsGameOver(false);
          setGameSessionGameStartTime(obj.gameStartTime || obj.timestamp || Date.now());
          
          if (obj.teams) {
            console.log('🎮 Restoring team sequence:', obj.teams);
            setTeamSequence(obj.teams);
            const currentTeam = obj.teams[obj.picks.length];
            console.log('🎮 Setting current team to:', currentTeam);
            setCurrentTeam(currentTeam ?? '');
            setRecentTeams(obj.teams.slice(0, obj.picks.length + 1));
          }
          
          // Set up easy mode if needed
          if (isEasyMode && obj.teams) {
            console.log('🎮 Setting up easy mode for resume');
            const currentTeam = obj.teams[obj.picks.length];
            const rebuiltUsedQBs = obj.picks.map((pick: any) => pick.player.name);
            const availableQBsForTeam = Object.entries(challengeConfig.config.data)
              .filter(([name]) => {
                if (rebuiltUsedQBs.includes(name)) return false;
                const isValid = challengeConfig.config.validatePlayer(name, currentTeam || '');
                return isValid !== null;
              })
              .map(([name]) => ({ 
                name, 
                wins: challengeConfig.config.getStat(name) ?? 0 
              }));
            const filteredQBs = filterZeroWinQBs(availableQBsForTeam);
            const sortedQBs = sortQBs(filteredQBs, isEasyMode, showHelpDropdown, currentPickUsedHelp);
            setAvailableQBs(sortedQBs);
            setShowHelpDropdown(true);
          }
          
          // Auto-resume the game by closing the modal
          console.log('✅ Auto-resuming Quick Stack game');
          setShowRules(false);
          setIsInitialStart(false);
        }
      } catch (error) {
        console.error('🎮 Error restoring Quick Stack game state:', error);
      }
    }
    
    // Check deep stack
    if (deepSessionResult.session) {
      try {
        const obj = deepSessionResult.session;
        if (obj.started && Array.isArray(obj.picks) && !obj.completed && obj.picks.length > 0) {
          console.log('🎮 Found in-progress Deep Stack game, restoring state');
          const { setGameMode, setGameSessionPicks, setGameSessionTotalScore, setGameSessionOptimalScore, setGameSessionOptimalPicks, setGameSessionGameStartTime, setGameSessionIsGameOver } = useGameStore.getState();
          
          // Initialize the game session with the correct game ID
          initializeGameSession((challengeId || 'qb-wins') + '-deep', 'daily-deep');
          
          // Restore all game state
          setGameSessionPicks(obj.picks);
          setGameSessionTotalScore(obj.score || 0);
          setGameSessionOptimalScore(obj.optimalScore || 0);
          setGameSessionOptimalPicks(obj.optimalPicks || []);
          setGameSessionIsGameOver(false);
          setGameSessionGameStartTime(obj.gameStartTime || obj.timestamp || Date.now());
          
          if (obj.teams) {
            console.log('🎮 Restoring team sequence:', obj.teams);
            setTeamSequence(obj.teams);
            const currentTeam = obj.teams[obj.picks.length];
            console.log('🎮 Setting current team to:', currentTeam);
            setCurrentTeam(currentTeam ?? '');
            setRecentTeams(obj.teams.slice(0, obj.picks.length + 1));
            
            // Set up easy mode if needed
            if (isEasyMode) {
              console.log('🎮 Setting up easy mode for resume');
              const rebuiltUsedQBs = obj.picks.map((pick: any) => pick.player.name);
              const availableQBsForTeam = Object.entries(challengeConfig.config.data)
                .filter(([name]) => {
                  if (rebuiltUsedQBs.includes(name)) return false;
                  const isValid = challengeConfig.config.validatePlayer(name, currentTeam || '');
                  return isValid !== null;
                })
                .map(([name]) => ({ 
                  name, 
                  wins: challengeConfig.config.getStat(name) ?? 0 
                }));
              const filteredQBs = filterZeroWinQBs(availableQBsForTeam);
              const sortedQBs = sortQBs(filteredQBs, isEasyMode, showHelpDropdown, currentPickUsedHelp);
              setAvailableQBs(sortedQBs);
              setShowHelpDropdown(true);
            }
          }
          
          // Auto-resume the game by closing the modal
          console.log('✅ Auto-resuming Deep Stack game');
          setShowRules(false);
          setIsInitialStart(false);
        }
      } catch (error) {
        console.error('🎮 Error restoring Deep Stack game state:', error);
      }
    }
  }, []);

  const startGame = async () => {
    console.log('=== GAME START ===');
    const currentMode = useGameStore.getState().gameSession.mode;
    console.log('🎮 Game mode:', currentMode);
    
    // Don't start the game if no mode is selected
    if (!currentMode) {
      console.log('❌ No game mode selected, showing rules modal');
      setShowRules(true);
      setIsInitialStart(true);
      return;
    }
    
    setShowRules(false);
    setIsInitialStart(false);
    
    // Check if we're resuming a game by checking localStorage directly
    const gameId = currentMode === 'daily-deep' ? (challengeId || 'qb-wins') + '-deep' : (challengeId || 'qb-wins') + '-quick';
    const sessionResult = loadGameSession({ gameId, mode: 'daily' });
    if ((currentMode === 'daily' || currentMode === 'daily-deep') && sessionResult.session) {
      try {
        const obj = sessionResult.session;
        if (obj.started && Array.isArray(obj.picks) && !obj.completed && obj.picks.length > 0) {
          console.log('📅 Resuming daily challenge with existing sequence (from localStorage)');
          console.log('🎮 Restored picks:', obj.picks);
          console.log('🎮 Restored teams:', obj.teams);
          // Set the team sequence from localStorage
          setTeamSequence(obj.teams);
          // Restore picks to game session (this will also rebuild usedQBs)
          setGameSessionPicks(obj.picks);
          // Calculate the current team based on picks length
          const currentTeam = obj.teams[obj.picks.length];
          console.log('🎯 Resuming with team:', currentTeam);
          setCurrentTeam(currentTeam ?? '');
          setRecentTeams(obj.teams.slice(0, obj.picks.length + 1));
          setGameSessionTotalScore(obj.score || 0);
          // Restore optimal score and picks from localStorage
          console.log('📊 Restoring optimal score:', obj.optimalScore);
          console.log('📊 Restoring optimal picks:', obj.optimalPicks);
          setGameSessionOptimalScore(obj.optimalScore || 0);
          setGameSessionOptimalPicks(obj.optimalPicks || []);
          if (isEasyMode) {
            console.log('🎮 Setting up easy mode');
            // Rebuild usedQBs array from picks to ensure it's up to date
            const rebuiltUsedQBs = obj.picks.map((pick: any) => pick.player.name);
            console.log('🎮 Rebuilt usedQBs from picks:', rebuiltUsedQBs);
            const availableQBsForTeam = Object.entries(challengeConfig.config.data)
              .filter(([name]) => {
                // First check if QB is already used (use rebuilt array)
                if (rebuiltUsedQBs.includes(name)) {
                  return false;
                }
                // Then check if QB is valid for the team
                const isValid = challengeConfig.config.validatePlayer(name, currentTeam || '');
                return isValid !== null;
              })
              .map(([name]) => ({ 
                name, 
                wins: challengeConfig.config.getStat(name) ?? 0 
              }));
            const filteredQBs = filterZeroWinQBs(availableQBsForTeam);
            const sortedQBs = sortQBs(filteredQBs, isEasyMode, showHelpDropdown, currentPickUsedHelp);
            setAvailableQBs(sortedQBs);
            setShowHelpDropdown(true);
          }
          console.log('✅ Resume complete - skipping fresh fetch');
          return;
        }
      } catch (error) {
        console.error('❌ Error checking for resume:', error);
      }
    }
    // If we already have a team sequence and picks, we're resuming a game (fallback for practice mode or if state is already set)
    if ((currentMode === 'daily' || currentMode === 'daily-deep') && teamSequence && picks.length > 0) {
      console.log('📅 Resuming daily challenge with existing sequence');
      const currentTeam = teamSequence[picks.length];
      console.log('🎯 Resuming with team:', currentTeam);
      setCurrentTeam(currentTeam ?? '');
      setRecentTeams(teamSequence.slice(0, picks.length + 1));
      if (isEasyMode) {
        console.log('🎮 Setting up easy mode');
        // Rebuild usedQBs array from picks to ensure it's up to date
        const rebuiltUsedQBs = picks.map((pick: Pick<QBPlayerData>) => pick.player.name);
        console.log('🎮 Rebuilt usedQBs from picks (fallback):', rebuiltUsedQBs);
        const availableQBsForTeam = Object.entries(challengeConfig.config.data)
          .filter(([name]) => {
            // First check if QB is already used (use rebuilt array)
            if (rebuiltUsedQBs.includes(name)) {
              return false;
            }
            // Then check if QB is valid for the team
            const isValid = challengeConfig.config.validatePlayer(name, currentTeam || '');
            return isValid !== null;
          })
          .map(([name]) => ({ 
            name, 
            wins: challengeConfig.config.getStat(name) ?? 0 
          }));
        const filteredQBs = filterZeroWinQBs(availableQBsForTeam);
        const sortedQBs = sortQBs(filteredQBs, isEasyMode, showHelpDropdown, currentPickUsedHelp);
        setAvailableQBs(sortedQBs);
        setShowHelpDropdown(true);
      }
      return;
    }
    
    setIsShuffling(true);
    setIsFetchingDaily(false);
    let sequence: string[] = [];
    
    if (currentMode === 'daily' || currentMode === 'daily-deep') {
      console.log('📅 Starting daily challenge mode:', currentMode);
      setFetchError(null);
      setIsFetchingDaily(true);
      try {
        console.log('🔄 Fetching daily challenge...');
        // Determine the game ID based on the current mode and challenge
        const gameId = currentMode === 'daily-deep' ? (challengeId || 'qb-wins') + '-deep' : (challengeId || 'qb-wins') + '-quick';
        const challenge = await fetchDailyChallenge(gameId, 'daily');
        console.log('📊 Received challenge data:', challenge);
        
        if (!challenge) {
          console.error('❌ No challenge found for today');
          throw new Error('No challenge found for today');
        }
        
        if (!Array.isArray(challenge.teams) || challenge.teams.length === 0) {
          console.error('❌ Invalid challenge data:', challenge);
          throw new Error('Invalid challenge data: missing or empty teams array');
        }
        
        sequence = challenge.teams;
        console.log('✅ Using team sequence:', sequence);
        
        // Set the team sequence before proceeding
        setTeamSequence(sequence);
        
        // Set optimal score and picks from challenge data
        console.log('📊 Setting optimal score and picks from challenge data');
        console.log('📊 Optimal score:', challenge.optimalScore);
        console.log('📊 Optimal picks:', challenge.optimalPicks);
        setGameSessionOptimalScore(challenge.optimalScore);
        setGameSessionOptimalPicks(challenge.optimalPicks);
        // Note: usedTimeout is not yet moved to gameSession, will handle in next phase
        
        // Start with the first team
        const newTeam = sequence[0];
        console.log('🎯 Starting with team:', newTeam);
        setShufflingTeam(newTeam);
        
        setTimeout(() => {
          console.log('⏰ Timeout complete, setting up game state');
          setIsShuffling(false);
          setShufflingTeam(undefined);
          setCurrentTeam(newTeam);
          setRecentTeams([newTeam]);
          if (isEasyMode) {
            console.log('🎮 Setting up easy mode');
            // Rebuild usedQBs array from picks to ensure it's up to date
            const rebuiltUsedQBs = picks.map((pick: Pick<QBPlayerData>) => pick.player.name);
            console.log('🎮 Rebuilt usedQBs from picks (new game):', rebuiltUsedQBs);
            const availableQBsForTeam = Object.entries(challengeConfig.config.data)
              .filter(([name]) => {
                // First check if QB is already used (use rebuilt array)
                if (rebuiltUsedQBs.includes(name)) {
                  return false;
                }
                // Then check if QB is valid for the team
                const isValid = challengeConfig.config.validatePlayer(name, currentTeam || '');
                return isValid !== null;
              })
              .map(([name]) => ({ 
                name, 
                wins: challengeConfig.config.getStat(name) ?? 0 
              }));
            const filteredQBs = filterZeroWinQBs(availableQBsForTeam);
            const sortedQBs = sortQBs(filteredQBs, isEasyMode, showHelpDropdown, currentPickUsedHelp);
            setAvailableQBs(sortedQBs);
            setShowHelpDropdown(true);
          }
        }, 1000);
        
        if (challenge) {
          const gameId = currentMode === 'daily-deep' ? (challengeId || 'qb-wins') + '-deep' : (challengeId || 'qb-wins') + '-quick';
          // Only set if not already completed
          createInitialGameSession({
            gameId,
            mode: 'daily',
            teams: challenge.teams,
            optimalScore: challenge.optimalScore,
            optimalPicks: challenge.optimalPicks,
          });
        }
        
      } catch (err) {
        console.error('❌ Error in daily challenge setup:', err);
        setFetchError('Could not load today\'s challenge. Please try again later.');
        setIsShuffling(false);
        setIsFetchingDaily(false);
        return;
      }
      setIsFetchingDaily(false);
    } else {
      console.log('🎮 Starting practice mode');
      // Practice mode: generate random sequence
      sequence = [...NFL_TEAMS].sort(() => Math.random() - 0.5).slice(0, rounds);
      setTeamSequence(sequence);
      const newTeam = sequence[0];
      setShufflingTeam(newTeam);
      
      setTimeout(() => {
        setIsShuffling(false);
        setShufflingTeam(undefined);
        setCurrentTeam(newTeam);
        setRecentTeams([newTeam]);
        if (isEasyMode) {
          // Rebuild usedQBs array from picks to ensure it's up to date
          const rebuiltUsedQBs = picks.map((pick: Pick<QBPlayerData>) => pick.player.name);
          console.log('🎮 Rebuilt usedQBs from picks (practice):', rebuiltUsedQBs);
          const availableQBsForTeam = Object.entries(challengeConfig.config.data)
            .filter(([name]) => {
              // First check if QB is already used (use rebuilt array)
              if (rebuiltUsedQBs.includes(name)) {
                return false;
              }
              // Then check if QB is valid for the team
              const isValid = challengeConfig.config.validatePlayer(name, newTeam);
              return isValid !== null;
            })
            .map(([name]) => ({ 
              name, 
              wins: challengeConfig.config.getStat(name) ?? 0 
            }));
          const filteredQBs = filterZeroWinQBs(availableQBsForTeam);
          const sortedQBs = sortQBs(filteredQBs, isEasyMode, showHelpDropdown, currentPickUsedHelp);
          setAvailableQBs(sortedQBs);
          setShowHelpDropdown(true);
        }
      }, 1000);
    }
    console.log('=== GAME START COMPLETE ===');
  };

  // Add function to handle typing animation
  const animateHelpText = () => {
    const text = "Need some help?";
    let currentIndex = 0;
    
    const typeNextChar = () => {
      if (currentIndex <= text.length) {
        setTypedHelpText(text.slice(0, currentIndex));
        currentIndex++;
        setTimeout(typeNextChar, 100); // Adjust typing speed here
      } else {
        // Show help button after text is fully typed
        setTimeout(() => setShowHelpButton(true), 300);
      }
    };
    
    typeNextChar();
  };

  // Add function to show snarky inactivity feedback for Easy mode
  const showSnarkyInactivityFeedback = () => {
    // Prevent duplicate feedback
    if (isSnarkyCommentShowing || showShimmerEffect) {
      return;
    }
    
    // 50/50 random chance between shimmer and snarky comments
    const shouldShowShimmer = Math.random() < 0.5;
    
    if (shouldShowShimmer) {
      // Show shimmer effect
      setShowShimmerEffect(true);
      setIsSnarkyCommentShowing(false);
      
      // Clear shimmer after 3 seconds
      setTimeout(() => {
        setShowShimmerEffect(false);
      }, 3000);
    } else {
      // Show snarky comment
      setIsSnarkyCommentShowing(true);
      setShowShimmerEffect(false);
      
      const snarkyComments = SNARKY_INACTIVITY_COMMENTS;
      const randomComment = snarkyComments[Math.floor(Math.random() * snarkyComments.length)];
      setFeedbackMessage(randomComment);
      
      // Reset the flag after the feedback message is cleared
      setTimeout(() => {
        setIsSnarkyCommentShowing(false);
      }, 2500); // Slightly longer than the feedback display time
    }
  };

  // Add function to pause inactivity timer during animations
  const pauseInactivityTimer = () => {
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current);
      inactivityTimerRef.current = null;
    }
  };

  // Add function to resume inactivity timer after animations
  const resumeInactivityTimer = () => {
    // Always clear any existing timer first
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current);
      inactivityTimerRef.current = null;
    }
    
    if (!showHelpDropdown && !isGameOver && !showRules) {
      if (isEasyMode) {
        // Easy mode: show snarky feedback after 10 seconds
        inactivityTimerRef.current = setTimeout(() => {
          showSnarkyInactivityFeedback();
        }, 10000); // 10 seconds
      } else {
        // Expert mode: show help after 20 seconds (existing behavior)
        inactivityTimerRef.current = setTimeout(() => {
          setIsInactive(true);
          animateHelpText();
        }, 20000); // 20 seconds
      }
    }
  };

  // Modify reset function to handle new states
  const resetInactivityTimer = () => {
    // Always clear any existing timer first
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current);
      inactivityTimerRef.current = null;
    }
    
    setIsInactive(false);
    setTypedHelpText("");
    setShowHelpButton(false);
    setIsSnarkyCommentShowing(false); // Reset snarky comment flag on user interaction
    setShowShimmerEffect(false); // Reset shimmer effect on user interaction
    
    // Start timer based on mode and conditions
    if (!showHelpDropdown && !isGameOver && !showRules) {
      if (isEasyMode) {
        // Easy mode: show snarky feedback after 10 seconds
        inactivityTimerRef.current = setTimeout(() => {
          showSnarkyInactivityFeedback();
        }, 10000); // 10 seconds
      } else {
        // Expert mode: show help after 20 seconds (existing behavior)
        inactivityTimerRef.current = setTimeout(() => {
          setIsInactive(true);
          animateHelpText();
        }, 20000); // 20 seconds
      }
    }
  };

  // Add effect to restart timer when help is dismissed
  useEffect(() => {
    // Only reset timer when help dropdown is dismissed, not when it's shown
    if (!showHelpDropdown && !isGameOver && !showRules && !isShuffling) {
      // Don't auto-reset here - let resumeInactivityTimer handle it after animations
    }
  }, [showHelpDropdown, isEasyMode, isGameOver, showRules]);

  // Add cleanup for typing animation and timer
  useEffect(() => {
    return () => {
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }
      setTypedHelpText("");
      setShowHelpButton(false);
    };
  }, [isInactive]);

  const startNextRound = () => {
    if (isShuffling) {
      console.log('🎯 Skipping startNextRound because already shuffling');
      return;
    }
    // Always clear suggestions at the start of a new round
    setShowHelpDropdown(false);
    setAvailableQBs([]);
    console.log('🎯 Starting next round');
    setIsShuffling(true);

    // Use advanceRound to get next state
    const result = advanceRound(picks.length, teamSequence || [], recentTeams, rounds);
    console.log('🎯 Advance round result:', result);

    // Handle game over
    if (result.isGameOver) {
      console.log('🎮 Game over - reached maximum rounds');
      setIsShuffling(false);
      setShufflingTeam(undefined);
      setCurrentTeam(null as string | null);
      return;
    }

    // Set up next round with animations
    if (result.currentTeam) {
      const nextTeam = result.currentTeam; // Type assertion since we know it's not null
      setShufflingTeam(nextTeam);
      setTimeout(() => {
        console.log('🎯 Setting current team to:', nextTeam);
        setIsShuffling(false);
        setShufflingTeam(undefined);
        setCurrentTeam(nextTeam);
        setRecentTeams(result.recentTeams);
        setInput('');
        setError(null);
        setFeedback(null);
        setIsValidInput(null);
        if (isEasyMode) {
          const availableQBsForTeam = Object.entries(challengeConfig.config.data)
            .filter(([name]) => {
              // First check if QB is already used
              if (usedQBs.includes(name)) {
                return false;
              }
              // Then check if QB is valid for the team
              const isValid = challengeConfig.config.validatePlayer(name, nextTeam || '');
              return isValid !== null;
            })
            .map(([name]) => ({ 
              name, 
              wins: challengeConfig.config.getStat(name) ?? 0 
            }));
          const filteredQBs = filterZeroWinQBs(availableQBsForTeam);
          const sortedQBs = sortQBs(filteredQBs, isEasyMode, showHelpDropdown, currentPickUsedHelp);
          setAvailableQBs(sortedQBs);
          setShowHelpDropdown(true);
        }
      }, 1500);
    }
  };

  // Add effect for shuffling animation
  useEffect(() => {
    if (isShuffling) {
      // Start with a faster interval for more rapid changes
      const fastInterval = setInterval(() => {
        const randomTeam = NFL_TEAMS[Math.floor(Math.random() * NFL_TEAMS.length)];
        setShufflingTeam(randomTeam);
      }, 50);

      // After 1 second, slow down the changes
      const slowDownTimeout = setTimeout(() => {
        clearInterval(fastInterval);
        const slowInterval = setInterval(() => {
          const randomTeam = NFL_TEAMS[Math.floor(Math.random() * NFL_TEAMS.length)];
          setShufflingTeam(randomTeam);
        }, 200);

        // After 0.5 seconds, stop and show the final team
        const finalTimeout = setTimeout(() => {
          clearInterval(slowInterval);
          setIsShuffling(false);
          setShufflingTeam(undefined);
        }, 500);

        return () => {
          clearInterval(slowInterval);
          clearTimeout(finalTimeout);
        };
      }, 1000);

      return () => {
        clearInterval(fastInterval);
        clearTimeout(slowDownTimeout);
      };
    }
  }, [isShuffling]);

  // Add effect to show QB list when entering easy mode
  useEffect(() => {
    if (isEasyMode && currentTeam && !showHelpDropdown && _hasHydrated) {
      console.log('🎯 Easy mode triggered help');
      setGameSessionCurrentPickUsedHelp(true);
      // Rebuild usedQBs array from picks to ensure it's up to date
      const rebuiltUsedQBs = picks.map((pick: Pick<QBPlayerData>) => pick.player.name);
      console.log('🎮 Rebuilt usedQBs from picks (easy mode):', rebuiltUsedQBs);
      const availablePlayers = Object.keys(challengeConfig.config.data)
        .filter(player =>
          challengeConfig.config.validatePlayer(player, currentTeam ?? '') &&
          !rebuiltUsedQBs.includes(player)
        )
        .map(name => ({ name, wins: challengeConfig.config.getStat(name) || 0 }));
      const filteredPlayers = filterZeroWinQBs(availablePlayers);
      const sortedPlayers = sortQBs(filteredPlayers, isEasyMode, showHelpDropdown, currentPickUsedHelp);
      setAvailableQBs(sortedPlayers);
      setShowHelpDropdown(true);
    }
  }, [isEasyMode, currentTeam, _hasHydrated]);

  // Hydration effect
  useEffect(() => {
    // Mark as hydrated after initial render
    setHasHydrated(true);
  }, [setHasHydrated]);

  const handleReset = () => {
    setShowRules(true);
    setIsInitialStart(true);
    initializeGameSession(challengeId || 'qb-wins', 'daily');
    setInput('');
    setError(null);
    setFeedback(null);
    setIsValidInput(null);
    setShowHelpDropdown(false);
    setAvailableQBs([]);
    setGameSessionCurrentPickUsedHelp(false);
    setIsGameOver(false);
    setShowLeaderboardModal(false);
    toggleScore(); // This will set showScore back to false
    setRecentTeams([]); // Reset recent teams history
    setIsShuffling(false);
    setShufflingTeam(undefined);
    setCurrentTeam('');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    console.log('Input changed:', newValue);
    console.log('Current team:', currentTeam);
    
    resetInactivityTimer();
    
    // Apply the same capitalization as the on-screen keyboard
    const capitalized = capitalizeWords(newValue);
    setInput(capitalized);
    
    // Reset both error and feedback when user starts typing
    setError(null);
    setFeedback(null);
    
    // Enable submit for any non-empty input
    setIsValidInput(capitalized.trim() !== '');
    
    // Clear any existing timeout
    if (suggestionTimeoutRef.current) {
      console.log('Clearing previous timeout');
      clearTimeout(suggestionTimeoutRef.current);
    }
    
    // If help is active, don't override it with typing suggestions
    if (currentPickUsedHelp) {
      console.log('Help is active, preserving help dropdown');
      return;
    }
    
    // Only show suggestions if input is at least 3 characters and hydrated
    if (currentTeam && capitalized.length >= 3 && _hasHydrated) {
      console.log('Starting 300ms delay for suggestions');
      const startTime = Date.now();
      // Add a small delay before showing suggestions
      suggestionTimeoutRef.current = setTimeout(() => {
        const endTime = Date.now();
        console.log(`Suggestion delay completed after ${endTime - startTime}ms`);
        console.log('Looking for QBs for team:', currentTeam);
        // Rebuild usedQBs array from picks to ensure it's up to date
        const rebuiltUsedQBs = picks.map((pick: Pick<QBPlayerData>) => pick.player.name);
        console.log('🎮 Rebuilt usedQBs from picks (input change):', rebuiltUsedQBs);
        const matches = findMatchingQBs(capitalized, currentTeam, rebuiltUsedQBs);
        setAvailableQBs(matches);
        setShowHelpDropdown(matches.length > 0);
      }, 300); // 300ms delay
    } else {
      console.log('Input too short, no team selected, or not hydrated, hiding suggestions');
      setShowHelpDropdown(false);
      setAvailableQBs([]);
    }
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (suggestionTimeoutRef.current) {
        clearTimeout(suggestionTimeoutRef.current);
      }
    };
  }, []);

  // Keyboard handlers
  const handleKeyPress = (key: string) => {
    resetInactivityTimer();
    const newValue = input + key.toLowerCase();
    const capitalized = capitalizeWords(newValue);
    setInput(capitalized);
    
    // Reset both error and feedback when user types
    setError(null);
    setFeedback(null);
    
    // Enable submit for any non-empty input
    setIsValidInput(capitalized.trim() !== '');

    // If help is active, don't override it with typing suggestions
    if (currentPickUsedHelp) {
      console.log('Help is active, preserving help dropdown');
      return;
    }

    // Add suggestion logic here - same as handleInputChange
    if (currentTeam && capitalized.length >= 3 && _hasHydrated) {
      // Rebuild usedQBs array from picks to ensure it's up to date
      const rebuiltUsedQBs = picks.map((pick: Pick<QBPlayerData>) => pick.player.name);
      console.log('🎮 Rebuilt usedQBs from picks (key press):', rebuiltUsedQBs);
      const matches = findMatchingQBs(capitalized, currentTeam, rebuiltUsedQBs);
      setAvailableQBs(matches);
      setShowHelpDropdown(matches.length > 0);
    } else {
      setShowHelpDropdown(false);
      setAvailableQBs([]);
    }
  };

  const handleBackspace = () => {
    resetInactivityTimer();
    const newValue = capitalizeWords(input.slice(0, -1));
    setInput(newValue);
    
    // Reset both error and feedback when user types
    setError(null);
    setFeedback(null);
    
    // If help is active, don't override it with typing suggestions
    if (currentPickUsedHelp) {
      console.log('Help is active, preserving help dropdown');
      return;
    }
    
    // Check if we should show suggestions after backspace
    if (currentTeam && newValue.length >= 3 && _hasHydrated) {
      // Rebuild usedQBs array from picks to ensure it's up to date
      const rebuiltUsedQBs = picks.map((pick: Pick<QBPlayerData>) => pick.player.name);
      console.log('🎮 Rebuilt usedQBs from picks (backspace):', rebuiltUsedQBs);
      const matches = findMatchingQBs(newValue, currentTeam, rebuiltUsedQBs);
      setAvailableQBs(matches);
      setShowHelpDropdown(matches.length > 0);
    } else {
      setShowHelpDropdown(false);
      setAvailableQBs([]);
    }
    
    if (newValue.trim() === '') {
      setIsValidInput(null);
    } else {
      // First-level validation: Check if QB exists and played for this team
      const matchedName = findClosestMatch(newValue);
      if (matchedName) {
        const isValid = challengeConfig.config.validatePlayer(matchedName, currentTeam || '') !== null;
        setIsValidInput(isValid);
      } else {
        setIsValidInput(false);
      }
    }
  };

  const handleKeyboardEnter = () => {
    if (isValidInput) {
      handleSubmit(new Event('submit') as any);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Submit triggered with input:', input);
    console.log('Current team:', currentTeam);
    console.log('Shuffling team:', shufflingTeam);
    
    // Prevent submission during any effect
    if (isBradyEffectActive || showHalftimeEffect) {
      console.log('Effect active, preventing submission');
      return;
    }

    // Get the matched QB name from first validation
    const matchedName = findClosestMatch(input);
    if (!matchedName) {
      // This shouldn't happen since submit button should be disabled
      console.log('No QB match found for:', input);
      return;
    }

    // Rebuild usedQBs array from picks to ensure it's up to date
    const rebuiltUsedQBs = picks.map((pick: Pick<QBPlayerData>) => pick.player.name);
    console.log('🎮 Rebuilt usedQBs from picks (submit):', rebuiltUsedQBs);
    // Score the guess using the new function
    const result = scoreGuess(matchedName, currentTeam, rebuiltUsedQBs, false);

    if (result.wasAlreadyUsed) {
      // Expert Mode only: show feedback for used
      if (!isEasyMode) {
        const feedbackEvent: FeedbackEvent = { type: 'used', playerName: matchedName };
        const feedbackMsg = getFeedbackMessage(feedbackEvent);
        if (feedbackMsg) setFeedbackMessage(feedbackMsg);
        console.log('[FEEDBACK]', feedbackMsg);
      }
      // Clear input and validation state
      setInput('');
      setIsValidInput(null);
      // Reset feedback after duration
      setTimeout(() => {
        setFeedback(null);
      }, 2000);
      return;
    }

    if (!result.wasCorrect) {
      // Expert Mode only: show feedback for unknown
      if (!isEasyMode) {
        const feedbackEvent: FeedbackEvent = { type: 'unknownPlayer', input };
        const feedbackMsg = getFeedbackMessage(feedbackEvent);
        if (feedbackMsg) setFeedbackMessage(feedbackMsg);
        console.log('[FEEDBACK]', feedbackMsg);
      }
      // Clear input and validation state
      setInput('');
      setIsValidInput(null);
      // Reset error state after feedback duration
      setTimeout(() => {
        setError(null);
        setFeedback(null);
      }, 2000);
      return;
    }

    // Correct guess - right team and not used
    // Update input to show the correct name with apostrophe if needed
    setInput(matchedName);
    const displayName = formatQBDisplayName(matchedName, matchedName);
    completePick(matchedName, result.pointsAwarded, displayName, false);
  };

  // Function to complete pick (used for both Brady and normal submissions)
  const completePick = (name: string, pointsAwarded: number = 0, displayName: string, usedHelp: boolean = false) => {
    console.log('Completing pick with points:', pointsAwarded); // Debug log
    
    // Get the player data from the challenge config
    const playerData = challengeConfig.config.validatePlayer(name, currentTeam || '');
    if (!playerData) {
      console.error('Failed to validate player data');
      return;
    }
    
    // Get QB wins once to avoid multiple lookups
    const qbWins = challengeConfig.config.getStat(name) ?? 0;
    
    // Add the pick but DON'T update score yet - we'll do that after animation
    console.log('completePick: pointsAwarded:', pointsAwarded);
    console.log('completePick: playerData:', playerData);
    const pickObj = {
      player: { ...playerData, wins: qbWins },
      stat: qbWins, // Use original wins for display
      displayName,
      usedHelp,
      round: picks.length + 1,
      timestamp: Date.now(),
      team: currentTeam || ''
    };
    console.log('completePick: pickObj:', pickObj);
    addPick(pickObj);
    
    // Get current state after pick
    const currentState = useGameStore.getState();
    console.log('Current state after pick:', currentState); // Debug log
    
    // Immediately save for daily challenges (save right after pick is added)
    // Use setTimeout to ensure state has updated
    setTimeout(() => {
      const currentState = useGameStore.getState();
      const currentMode = currentState.gameSession.mode;
      if ((currentMode === 'daily' || currentMode === 'daily-deep') && teamSequence && teamSequence.length > 0) {
        const gameId = currentState.gameSession.currentGameId;
        const currentPicks = currentState.gameSession.picks;
        
        if (currentPicks.length > 0) {
          // Calculate score from current picks (state should be updated by now)
          const calculatedScore = currentPicks.reduce((total: number, pick: Pick<QBPlayerData>) => {
            const baseStat = challengeConfig.config.getStat(pick.player.name) ?? 0;
            const pointsAwarded = pick.usedHelp ? Math.floor(baseStat / 2) : baseStat;
            return total + pointsAwarded;
          }, 0);
          
          updateGameSessionWithPick({
            gameId,
            mode: 'daily',
            picks: currentPicks,
            teamSequence,
            calculateScore: () => calculatedScore,
          });
          
          // Also save metadata
          saveGameSession({
            gameId,
            mode: 'daily',
            sessionData: {
              gameStartTime: currentState.gameSession.gameStartTime,
            },
            meta: {
              optimalScore: currentState.gameSession.optimalScore ?? 0,
              optimalPicks: currentState.gameSession.optimalPicks ?? [],
            },
          });
          
          console.log('💾 Immediate save in completePick:', { gameId, picksCount: currentPicks.length, score: calculatedScore });
        }
      }
    }, 0);
    
    // Reset any existing effects
    setShowScoreDisplay(false);
    setShowHelpPenalty(false);

    let feedbackMsg: string | null = null;
    if (usedHelp && !isEasyMode) {
      // Use config-driven feedback for help penalty
      feedbackMsg = challengeConfig.config.getFeedbackMessage?.(name, pointsAwarded, { usedHelp: true }) || null;
    } else {
      if (pointsAwarded >= 100) {
        // Use config-driven feedback for high-score picks
        feedbackMsg = challengeConfig.config.getFeedbackMessage?.(name, pointsAwarded) || null;
      } else if (pointsAwarded > 0 && pointsAwarded < 20) {
        // Use config-driven feedback for low-score picks
        feedbackMsg = challengeConfig.config.getFeedbackMessage?.(name, pointsAwarded) || null;
      } else {
        feedbackMsg = null;
      }
    }
    if (feedbackMsg) {
      // Show feedback after score animation completes (1250ms) plus a small buffer
      setTimeout(() => {
        setFeedbackMessage(feedbackMsg);
        console.log('[FEEDBACK]', feedbackMsg);
      }, 1400); // 1250ms animation + 150ms buffer
    }

    // For Brady picks, only show the Brady effect
    const isBradyPick = name.toLowerCase().includes('brady');
    if (isBradyPick) {
      console.log('🎯 Showing Brady effect');
      setLastScore(pointsAwarded);
      setIsBradyEffectActive(true);
      // Pause inactivity timer during Brady effect
      pauseInactivityTimer();
    } else if (usedHelp && !isEasyMode) {
      // For picks with help in hard mode, show the help penalty effect with the original score
      console.log('🎯 Showing help penalty effect');
      setHelpPenaltyScore(qbWins); // Use original wins, not doubled pointsAwarded
      setShowHelpPenalty(true);
      // Pause inactivity timer during help penalty effect
      pauseInactivityTimer();
    } else {
      // For normal picks or easy mode picks, show the regular score animation
      console.log('🎯 Showing regular score animation');
      setLastScore(pointsAwarded);
      setLastQBName(displayName);
      setShowScoreDisplay(true);
      // Pause inactivity timer during score animation
      pauseInactivityTimer();
    }

    // Clear input and validation state
    setInput('');
    setIsValidInput(null);
    setShowHelpDropdown(false);
    setAvailableQBs([]);
    setIsValidInput(true);

    // Set the help state based on the usedHelp parameter, only in hard mode
    if (!isEasyMode) {
      setGameSessionCurrentPickUsedHelp(usedHelp);
    }

    // Reset validation state after feedback duration
    setTimeout(() => {
      setIsValidInput(null);
    }, 2000);
  };

  const handleQBSelect = (qbName: string) => {
    // Score the guess using the new function
    const result = scoreGuess(qbName, currentTeam, usedQBs, true);
    
    if (result.wasCorrect) {
      const displayName = formatQBDisplayName(qbName, qbName);
      completePick(qbName, result.pointsAwarded, displayName, true);
      window.dispatchEvent(new Event('tutorial-qb-selected'));
    }
    
    setShowHelpDropdown(false);
    setAvailableQBs([]);
  };

  const handleLeaderboardSkip = () => {
    setShowLeaderboardModal(false);
  };

  const handleScoreDisplayComplete = () => {
    console.log('🎯 handleScoreDisplayComplete called');
    console.log('🎯 showHelpPenalty:', showHelpPenalty);
    console.log('🎯 currentPickUsedHelp:', currentPickUsedHelp);
    console.log('🎯 lastScore:', lastScore);
    console.log('🎯 Current round:', picks.length);
    setShowScoreDisplay(false);

    // Resume inactivity timer after score animation
    resumeInactivityTimer();

    // Update the total score when the animation completes
    updateScore(lastScore);
    
    // Save state after score update for daily challenge
    const currentState = useGameStore.getState();
    if (currentState.gameSession.mode === 'daily' || currentState.gameSession.mode === 'daily-deep') {
      const gameId = currentState.gameSession.currentGameId;
      
      updateGameSessionWithPick({
        gameId,
        mode: 'daily',
        picks: currentState.gameSession.picks,
        teamSequence,
        calculateScore: (picks) => picks.reduce((total: number, pick: Pick<QBPlayerData>) => total + (challengeConfig.config.getStat(pick.player.name) ?? 0), 0),
      });
      
      // Also save metadata
      saveGameSession({
        gameId,
        mode: 'daily',
        sessionData: {
          gameStartTime: currentState.gameSession.gameStartTime,
        },
        meta: {
          optimalScore: currentState.gameSession.optimalScore ?? 0,
          optimalPicks: currentState.gameSession.optimalPicks ?? [],
        },
      });
    }

    // If this was the last round, trigger celebration instead of next round
    console.log('🎯 Checking if game is over:', picks.length, 'of', rounds);
    if (picks.length === rounds) {
      console.log('🏁 Game over triggered - reached final round');
      setTimeout(() => {
        setIsCelebrationActive(true);
      }, 300); // Small delay to ensure score is tallied
      return;
    }

    // Only proceed with next round if we're not showing the help penalty effect
    if (!showHelpPenalty) {
      console.log('🎯 No help penalty active, proceeding with next round');
      // Check for halftime effect
      if (picks.length === Math.floor(rounds / 2)) {
        console.log('🎯 Showing halftime effect from score display');
        setShowHalftimeEffect(true);
        // Pause inactivity timer during halftime effect
        pauseInactivityTimer();
        return;
      }

      // If no special effects, start next round immediately
      console.log('🎯 Starting next round from score display');
      startNextRound();
    } else {
      console.log('🎯 Help penalty active, skipping next round');
    }
  };

  const handleHelpPenaltyComplete = () => {
    // Prevent double completion with a more robust guard
    if (isHelpPenaltyCompleting || !showHelpPenalty) {
      console.log('🎯 Help penalty already completing or not active, skipping');
      return;
    }

    console.log('🎯 handleHelpPenaltyComplete called');
    console.log('🎯 Current round:', picks.length);
    console.log('🎯 helpPenaltyScore:', helpPenaltyScore);
    
    // Set the completing flag immediately to prevent multiple calls
    setIsHelpPenaltyCompleting(true);
    setShowHelpPenalty(false);

    // Resume inactivity timer after help penalty effect
    resumeInactivityTimer();

    // Add the already-halved score to the total (pointsAwarded was already halved by scoreGuess)
    // helpPenaltyScore is the original score (doubled), so we need to add half of it
    const scoreToAdd = Math.floor(helpPenaltyScore / 2);
    console.log('🎯 Adding score to total:', scoreToAdd);
    updateScore(scoreToAdd);
    
    // Save state after score update for daily challenge
    const currentState = useGameStore.getState();
    if (currentState.gameSession.mode === 'daily' || currentState.gameSession.mode === 'daily-deep') {
      const gameId = currentState.gameSession.currentGameId;
      
      updateGameSessionWithPick({
        gameId,
        mode: 'daily',
        picks: currentState.gameSession.picks,
        teamSequence,
        calculateScore: (picks) => picks.reduce((total: number, pick: Pick<QBPlayerData>) => total + (challengeConfig.config.getStat(pick.player.name) ?? 0), 0),
      });
      
      // Also save metadata
      saveGameSession({
        gameId,
        mode: 'daily',
        sessionData: {
          gameStartTime: currentState.gameSession.gameStartTime,
        },
        meta: {
          optimalScore: currentState.gameSession.optimalScore ?? 0,
          optimalPicks: currentState.gameSession.optimalPicks ?? [],
        },
      });
    }

    // Reset help state
    console.log('🎯 Resetting currentPickUsedHelp state');
    setGameSessionCurrentPickUsedHelp(false);

    // Check if this was the final round
    console.log('🎯 Checking if game is over after help penalty:', picks.length, 'of', rounds);
    if (picks.length === rounds) {
      console.log('🏁 Game over triggered after help penalty - reached final round');
      setTimeout(() => {
        setIsCelebrationActive(true);
      }, 300); // Small delay to ensure score is tallied
      // Reset the completing flag after a delay
      setTimeout(() => {
        setIsHelpPenaltyCompleting(false);
      }, 100);
      return;
    }

    // Check for halftime effect
    if (picks.length === Math.floor(rounds / 2)) {
      console.log('🎯 Showing halftime effect from help penalty');
      setShowHalftimeEffect(true);
      // Pause inactivity timer during halftime effect
      pauseInactivityTimer();
      // Reset the completing flag after a delay
      setTimeout(() => {
        setIsHelpPenaltyCompleting(false);
      }, 100);
      return;
    }

    // Start next round after help penalty effect
    console.log('🎯 Starting next round from help penalty');
    startNextRound();
    
    // Reset the completing flag after a delay
    setTimeout(() => {
      setIsHelpPenaltyCompleting(false);
    }, 100);
  };

  const handleBradyEffectComplete = () => {
    console.log('🎯 Brady effect complete');
    console.log('🎯 Current round:', picks.length);
    setIsBradyEffectActive(false);
    
    // Resume inactivity timer after Brady effect
    resumeInactivityTimer();
    
    // Update the total score when Brady effect completes
    updateScore(lastScore);
    
    // Save state after score update for daily challenge
    const currentState = useGameStore.getState();
    if (currentState.gameSession.mode === 'daily' || currentState.gameSession.mode === 'daily-deep') {
      const gameId = currentState.gameSession.currentGameId;
      
      updateGameSessionWithPick({
        gameId,
        mode: 'daily',
        picks: currentState.gameSession.picks,
        teamSequence,
        calculateScore: (picks) => picks.reduce((total: number, pick: Pick<QBPlayerData>) => total + (challengeConfig.config.getStat(pick.player.name) ?? 0), 0),
      });
      
      // Also save metadata
      saveGameSession({
        gameId,
        mode: 'daily',
        sessionData: {
          gameStartTime: currentState.gameSession.gameStartTime,
        },
        meta: {
          optimalScore: currentState.gameSession.optimalScore ?? 0,
          optimalPicks: currentState.gameSession.optimalPicks ?? [],
        },
      });
    }
    
    // Check if this was the final round
    console.log('🎯 Checking if game is over after Brady effect:', picks.length, 'of', rounds);
    if (picks.length === rounds) {
      console.log('🏁 Game over triggered after Brady effect - reached final round');
      setTimeout(() => {
        setIsCelebrationActive(true);
      }, 300); // Small delay to ensure score is tallied
      return;
    }
    
    // Start next round
    startNextRound();
  };

  // General help menu handler (for the "?" button)
  const handleHelpButtonClick = () => {
    // Use desktop button ref if on desktop, mobile button ref if on mobile
    const buttonRef = window.innerWidth >= 640 ? desktopHelpButtonRef : helpButtonRef;
    
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setHelpMenuPosition({
        top: rect.bottom,
        right: window.innerWidth - rect.right // Calculate right position relative to button
      });
      setShowHelpMenu(true);
    }
  };

  // Track wrong answers
  useEffect(() => {
    if (error) {
      wrongAttemptsRef.current += 1;
      if (wrongAttemptsRef.current >= 2) {
        setShowLongPressHint(true);
        setTimeout(() => {
          setShowLongPressHint(false);
          wrongAttemptsRef.current = 0;
        }, 5000);
      }
    } else if (feedback && !error) {
      wrongAttemptsRef.current = 0;
      setShowLongPressHint(false);
    }
  }, [error, feedback]);

  const handleLongPressStart = () => {
    if (input.trim() === '' && !isEasyMode && _hasHydrated) {
      longPressTimerRef.current = setTimeout(() => {
        setIsLongPressing(true);
        console.log('🎯 Long press triggered help');
        setGameSessionCurrentPickUsedHelp(true);
        // Show all available QBs for the current team (same logic as Normal mode)
        // Rebuild usedQBs array from picks to ensure it's up to date
        const rebuiltUsedQBs = picks.map((pick: Pick<QBPlayerData>) => pick.player.name);
        console.log('🎮 Rebuilt usedQBs from picks (long press):', rebuiltUsedQBs);
        const availableQBsForTeam = Object.entries(challengeConfig.config.data)
          .filter(([name]) => {
            // First check if QB is already used (use rebuilt array)
            if (rebuiltUsedQBs.includes(name)) {
              return false;
            }
            // Then check if QB is valid for the team
            const isValid = challengeConfig.config.validatePlayer(name, currentTeam || '');
            return isValid !== null;
          })
          .map(([name]) => ({ 
            name, 
            wins: challengeConfig.config.getStat(name) ?? 0 
          }));
        const filteredQBs = filterZeroWinQBs(availableQBsForTeam);
        // Force alphabetical sorting when help is being activated
        const sortedQBs = sortQBs(filteredQBs, isEasyMode, true, true);
        setAvailableQBs(sortedQBs);
        setShowHelpDropdown(true);
        // Clear help text and button when help is activated
        setTypedHelpText("");
        setShowHelpButton(false);
      }, 1000);
    }
  };

  const handleLongPressEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    setIsLongPressing(false);
  };

  // Add cleanup effect for unmounting
  useEffect(() => {
    return () => {
      console.log('🎯 Game component cleanup');
      setShowScoreDisplay(false);
      setShowHelpPenalty(false);
      setIsBradyEffectActive(false);
      setShowHalftimeEffect(false);
      setIsHelpPenaltyCompleting(false);
      setIsShuffling(false);
      setShufflingTeam(undefined);
    };
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 640);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!isMobile) return;
    picks.forEach((pick, idx) => {
      const key = getPickKey(pick, idx);
      if (pick.displayName.length > 14 && !marqueeStates[key]) {
        setMarqueeStates(prev => ({ ...prev, [key]: 'idle' }));
        if (marqueeTimers.current[key]) clearTimeout(marqueeTimers.current[key]);
        const randomOffset = Math.floor(Math.random() * 1000);
        marqueeTimers.current[key] = setTimeout(() => {
          setMarqueeStates(prev => ({ ...prev, [key]: 'scrollingLeft' }));
        }, 5000 + randomOffset);
      }
    });
    Object.keys(marqueeStates).forEach(key => {
      const [qb, team, idx] = key.split('-');
      const found = picks[Number(idx)] && picks[Number(idx)].player.name === qb && picks[Number(idx)].team === team;
      if (!found) {
        setMarqueeStates(prev => {
          const copy = { ...prev };
          delete copy[key];
          return copy;
        });
        if (marqueeTimers.current[key]) {
          clearTimeout(marqueeTimers.current[key]);
          delete marqueeTimers.current[key];
        }
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picks, isMobile]);

  useEffect(() => {
    if (!isMobile) return;
    Object.entries(marqueeStates).forEach(([key, state]) => {
      const [qb, team, idxStr] = key.split('-');
      const idx = Number(idxStr);
      const pick = picks[idx];
      if (pick && pick.player.name === qb && pick.team === team && pick.displayName.length > 14) {
        if (state === 'idle') {
          marqueeTimers.current[key] = setTimeout(() => {
            setMarqueeStates(prev => ({ ...prev, [key]: 'scrollingLeft' }));
          }, 5000);
        } else if (state === 'scrollingLeft') {
          marqueeTimers.current[key] = setTimeout(() => {
            setMarqueeStates(prev => ({ ...prev, [key]: 'offscreenPause' }));
          }, 2500);
        } else if (state === 'offscreenPause') {
          marqueeTimers.current[key] = setTimeout(() => {
            setMarqueeStates(prev => ({ ...prev, [key]: 'scrollingRightJump' }));
          }, 200);
        } else if (state === 'scrollingRightJump') {
          setTimeout(() => {
            setMarqueeStates(prev => ({ ...prev, [key]: 'scrollingRight' }));
          }, 20);
        } else if (state === 'scrollingRight') {
          marqueeTimers.current[key] = setTimeout(() => {
            setMarqueeStates(prev => ({ ...prev, [key]: 'idle' }));
          }, 2500);
        }
      }
    });
    return () => {
      Object.values(marqueeTimers.current).forEach(clearTimeout);
    };
  }, [marqueeStates, picks, isMobile]);

  // Auto-save game state whenever picks change (for daily challenges)
  useEffect(() => {
    const { gameSession } = useGameStore.getState();
    const currentMode = gameSession.mode;
    
    // Debug logging
    console.log('💾 Auto-save check:', {
      isShuffling,
      showRules,
      hasChallengeConfig: !!challengeConfig,
      currentMode,
      picksLength: picks.length,
      isGameOver,
      hasTeamSequence: !!teamSequence,
      teamSequenceLength: teamSequence?.length || 0
    });
    
    // Skip if we're still initializing (but allow saves during active gameplay)
    // Only skip if we're shuffling teams or don't have challenge config
    // Don't skip just because showRules is true - the game can be active with rules modal
    if (isShuffling || !challengeConfig) {
      console.log('💾 Auto-save skipped: initialization check failed', { isShuffling, hasChallengeConfig: !!challengeConfig });
      return;
    }
    
    // Only save for daily challenges that are in progress
    // Skip if we're restoring (picks exist but no teamSequence yet)
    if ((currentMode === 'daily' || currentMode === 'daily-deep') && picks.length > 0 && !isGameOver && teamSequence && teamSequence.length > 0) {
      const gameId = gameSession.currentGameId;
      
      // Calculate score from picks, accounting for help penalties
      // This ensures we save the correct score even if totalScore hasn't updated yet
      const calculatedScore = picks.reduce((total: number, pick: Pick<QBPlayerData>) => {
        const baseStat = challengeConfig.config.getStat(pick.player.name) ?? 0;
        // Apply 50% penalty if help was used
        const pointsAwarded = pick.usedHelp ? Math.floor(baseStat / 2) : baseStat;
        return total + pointsAwarded;
      }, 0);
      
      // Use the higher of calculated score or totalScore to ensure we don't lose points
      const scoreToSave = Math.max(calculatedScore, gameSession.totalScore || 0);
      
      // Save immediately after pick is added
      updateGameSessionWithPick({
        gameId,
        mode: 'daily',
        picks,
        teamSequence,
        calculateScore: () => scoreToSave,
      });
      
      // Also save metadata
      saveGameSession({
        gameId,
        mode: 'daily',
        sessionData: {
          gameStartTime: gameSession.gameStartTime,
        },
        meta: {
          optimalScore: gameSession.optimalScore ?? 0,
          optimalPicks: gameSession.optimalPicks ?? [],
        },
      });
      
      console.log('💾 Auto-saved game state after pick:', { gameId, picksCount: picks.length, score: scoreToSave });
    }
  }, [picks, isGameOver, teamSequence, totalScore, isShuffling, showRules, challengeConfig]);

  // Add this after the game ends in daily mode
  useEffect(() => {
    const { gameSession } = useGameStore.getState();
    if (isGameOver && (gameSession.mode === 'daily' || gameSession.mode === 'daily-deep') && picks.length > 0) {
      const gameId = gameSession.currentGameId;
      // Get the state data from the store
      const { optimalScore, optimalPicks, gameStartTime, gameEndTime } = gameSession;
      
      // Save the game result with timing data
      completeGameSession({
        gameId,
        mode: 'daily',
        picks,
        score: totalScore,
        optimalScore,
        optimalPicks,
        gameStartTime,
        gameEndTime,
      });
    }
  }, [isGameOver, picks, totalScore]);

  // Add this function inside the Game component:
  const resetGameToLobby = () => {
    setShowRules(true); // Show modal first
    setIsInitialStart(true);
    initializeGameSession(challengeId || 'qb-wins', 'daily');
    setInput('');
    setError(null);
    setFeedback(null);
    setIsValidInput(null);
    setShowHelpDropdown(false);
    setAvailableQBs([]);
    setGameSessionCurrentPickUsedHelp(false);
    setIsGameOver(false);
    setShowLeaderboardModal(false);
    toggleScore();
    setRecentTeams([]);
    setIsShuffling(false);
    setShufflingTeam(undefined);
  };

  // Prevent state updates in render: handle celebration transition in useEffect
  React.useEffect(() => {
    if (isCelebrationActive) {
      setIsCelebrationActive(false);
      setIsGameOver(true);
    }
  }, [isCelebrationActive, setIsGameOver]);

  // Remove state updates from render body
  if (isCelebrationActive) {
    return null;
  }

  if (isGameOver) {
    console.log('🎯 Rendering GameOver component');
    return <LazyGameOver onBackToLobby={resetGameToLobby} />;
  }

  // Show loading spinner while fetching daily challenge
  if (isFetchingDaily) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-center p-8">
        <div className="w-16 h-16 border-8 border-blue-400 border-t-transparent rounded-full animate-spin mb-6"></div>
        <h2 className="text-xl font-bold mb-4 text-blue-600">Loading today&apos;s challenge…</h2>
      </div>
    );
  }

  // Show error if daily challenge fetch fails
  if (fetchError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-center p-8">
        <h2 className="text-2xl font-bold mb-4 text-red-600">{fetchError}</h2>
        <button onClick={() => window.location.reload()} className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-lg">Reload</button>
      </div>
    );
  }

  if (challengeNotFound) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-center p-8">
        <h2 className="text-2xl font-bold mb-4 text-red-600">Challenge not found</h2>
        <p className="mb-4">The challenge you requested does not exist.</p>
        <button onClick={() => window.location.href = '/'} className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-lg">Back to Lobby</button>
      </div>
    );
  }

  // Get game configuration dynamically
  const { currentGameId, mode } = useGameStore.getState().gameSession;
  const gameConfig = currentGameId && mode ? gameRegistry[currentGameId]?.modes[mode] : null;
  const rounds = gameConfig?.rounds ?? 20;

  return (
    <>
      <LazyTutorialOverlay />
      <div className="w-full max-w-[600px] mx-auto px-4 relative min-h-screen pb-safe">
        {/* Shield Watermark Background */}
        <div className="absolute left-1/2 top-[5%] -translate-x-1/2 w-[70%] max-w-[420px] opacity-[0.03] pointer-events-none select-none z-0">
          <svg className="w-full rotate-1" viewBox="0 0 580.11 715.01" fill="currentColor">
            <path d="M286.74.35c1.56-.33,3.25-.45,4.83-.27,5.23.61,24.96,19.3,31.15,23.88,72.57,53.62,148.66,55.97,235.86,54.22,7.3-.15,20.41-5.01,21.52,6.4l-.02,391.1c-5.91,70.09-53.56,107.78-109.37,140.63-49.71,29.26-100.79,56.86-151.34,84.66-12.51,6.88-23.32,18.74-38.72,12.06-9.73-4.22-24.36-13.25-34.28-18.72-35.64-19.62-70.4-41.05-105.66-61.34C75.22,595.26,9.03,566.31,0,479.69L.56,81.16c3.19-7.06,18.81-3.08,24.94-2.97,48.11.89,97.24,1.47,143.76-11.33C213.9,54.58,252.91,31.59,286.74.35ZM98.04,563.14v-93h63v126l44,24v-208h63v243.5l20.65,12.29,24.35-12.29v-298.5h64v263l44-24.5v-328l1.46-1.26c16.16,1.24,32.77.92,49.09.81,4.13-.03,9.48-2.05,13.45.45v293.5c31.66-18.79,52.67-51.56,55.99-88.51l.02-355.49c-26.11-.65-52.48,1.32-78.5-1-62.48-5.57-123.36-29.7-172.02-68.82-48.66,39.66-110.2,63.58-172.99,68.82-26.37,2.2-53.04.43-79.5,1l-.03,329.57c1.34,12.18.4,24.62,2.17,36.8,4.96,34.09,27.62,63.95,57.86,79.64Z"/>
            <polygon points="291.04 118.14 316.18 188 396.04 189.15 333.14 240.8 357.04 317.14 290.54 272.19 224.05 317.14 247.12 240.79 184.05 189.15 263.91 188.01 288.95 119.57 291.04 118.14"/>
          </svg>
        </div>
        {/* Add ScoreDisplay at the root level */}
        {showScoreDisplay && (
          <LazyScoreDisplay 
            score={lastScore}
            qbName={lastQBName}
            onAnimationComplete={handleScoreDisplayComplete}
          />
        )}

        <LazySpecialEffects 
          isVisible={isBradyEffectActive} 
          score={isBradyEffectActive ? lastScore : undefined}
          onComplete={handleBradyEffectComplete}
        />
        <LazyHalftimeEffect 
          isVisible={showHalftimeEffect} 
          score={totalScore} 
          currentRound={picks.length} 
          totalRounds={rounds}
          onContinue={() => {
            setShowHalftimeEffect(false);
            // Resume inactivity timer after halftime effect
            resumeInactivityTimer();
            startNextRound();
          }}
        />
        <LazyHelpPenaltyEffect 
          isVisible={showHelpPenalty}
          originalScore={helpPenaltyScore}
          onComplete={handleHelpPenaltyComplete}
        />
        
        {/* Title and Navigation */}
        <div className="w-full max-w-[600px] mx-auto flex justify-between items-center mb-2 sm:mb-3">
          {/* Mobile: Single-line header */}
          <div className="flex flex-col w-full sm:hidden items-center">
            <div className="flex items-baseline gap-2 px-1 py-2 justify-center">
              <span className="text-lg font-bold font-sans bg-gradient-to-r from-blue-500 to-blue-700 bg-clip-text text-transparent">Quarterback</span>
              <span className="text-base font-medium text-main dark:text-main-dark">Career Wins Challenge</span>
            </div>
          </div>
          {/* Desktop: Original header */}
          <div className="hidden sm:flex flex-col">
            <h1 className="text-2xl font-bold font-sans bg-gradient-to-r from-blue-500 to-blue-700 bg-clip-text text-transparent">
              Quarterback
            </h1>
            <h2 className="text-xl font-medium text-main dark:text-main-dark -mt-1">
              Career Wins Challenge
            </h2>
          </div>
          {/* Only show help button on desktop */}
          <div className="hidden sm:flex gap-4 items-center">
            <LazyAnimatedInfoButton
              ref={desktopHelpButtonRef}
              onClick={handleHelpButtonClick}
              className="w-6 h-6 sm:w-7 sm:h-7 rounded-full border-2 border-neutral-400 dark:border-neutral-500 flex items-center justify-center text-neutral-500 dark:text-neutral-400 hover:border-neutral-600 dark:hover:border-neutral-300 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors"
            />
          </div>
        </div>

        <LazyHelpMenu
          isOpen={showHelpMenu}
          onClose={() => setShowHelpMenu(false)}
          position={helpMenuPosition}
          onShowHelp={() => {
            if (currentTeam && _hasHydrated) {
              // Rebuild usedQBs array from picks to ensure it's up to date
              const rebuiltUsedQBs = picks.map((pick: Pick<QBPlayerData>) => pick.player.name);
              console.log('🎮 Rebuilt usedQBs from picks (help button):', rebuiltUsedQBs);
              const availableQBsForTeam = Object.entries(challengeConfig.config.data)
                .filter(([name]) => {
                  // First check if QB is already used (use rebuilt array)
                  if (rebuiltUsedQBs.includes(name)) {
                    return false;
                  }
                  // Then check if QB is valid for the team
                  const isValid = challengeConfig.config.validatePlayer(name, currentTeam || '');
                  return isValid !== null;
                })
                .map(([name]) => ({ name, wins: challengeConfig.config.getStat(name) ?? 0 }));
              const filteredQBs = filterZeroWinQBs(availableQBsForTeam);
              const sortedQBs = sortQBs(filteredQBs, isEasyMode, showHelpDropdown, currentPickUsedHelp);
              setAvailableQBs(sortedQBs);
              setShowHelpDropdown(true);
            }
          }}
          onNewGame={handleReset}
        />

        {/* Main game layout */}
        <div className="flex flex-col items-center w-full">
          {/* Section 1: Round Counter (Full width on mobile, aligned with team card on desktop) */}
          {!showRules && (
            <div className="w-full max-w-[600px] mb-3 sm:mb-0">
              <div className="sm:hidden w-full">
                {/* Mobile: Full width row with help button left, score center, round right */}
                <div className="bg-white/80 dark:bg-black/40 backdrop-blur-sm border-2 border-neutral-200 dark:border-neutral-700 rounded-xl px-4 py-3 text-sm font-medium flex items-center justify-between">
                  <div className="w-24 flex justify-start">
                    <LazyAnimatedInfoButton
                      ref={helpButtonRef}
                      onClick={handleHelpButtonClick}
                      className="w-6 h-6 rounded-full border-2 border-neutral-400 dark:border-neutral-500 flex items-center justify-center text-neutral-500 dark:text-neutral-400 hover:border-neutral-600 dark:hover:border-neutral-300 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors sm:hidden"
                    />
                  </div>
                  <div className="w-24 flex justify-center">
                    <span className="text-slate-700 dark:text-slate-200 font-semibold">
                      Round <LazyFlipNumber value={picks.length + 1 <= rounds ? picks.length + 1 : rounds} />/{rounds}
                    </span>
                  </div>
                  <div className="w-24 flex justify-end">
                    <span className={`score-blink ${getScoreColorClass(totalScore)}`}>{totalScore.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Section 2: Team Display and QB List - Side by side on both mobile and desktop */}
          <div className="w-full max-w-[600px] flex flex-row justify-center gap-4 items-stretch">
            {/* Left: Team Display */}
            <div className="w-[40%] flex flex-col">
              <div className="bg-neutral-50 dark:bg-neutral-900 rounded-xl p-2 flex flex-col flex-1">
                <div className="flex-1 flex flex-col items-center justify-between">
                  <TeamDisplay 
                    team={currentTeam} 
                    isShuffling={isShuffling} 
                    shufflingTeam={shufflingTeam} 
                    picks={picks}
                    startNextRound={startNextRound}
                    setShowBradyEffect={setIsBradyEffectActive}
                    showBradyEffect={isBradyEffectActive}
                    isHelpPenaltyActive={showHelpPenalty}
                  />
                </div>
                {/* Desktop: Round Counter aligned with team card */}
                {!showRules && (
                  <div className="hidden sm:flex justify-center mt-3">
                    <div className="bg-white/80 dark:bg-black/40 backdrop-blur-sm border-2 border-neutral-200 dark:border-neutral-700 rounded-xl px-4 py-2 text-sm font-medium flex items-center gap-2 whitespace-nowrap">
                      <span className="text-slate-700 dark:text-slate-200 font-semibold">
                        Round <LazyFlipNumber value={picks.length + 1 <= rounds ? picks.length + 1 : rounds} />/{rounds}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">|</span>
                      <span className={`score-blink ${getScoreColorClass(totalScore)}`}>{totalScore.toLocaleString()}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right: QB Picks Panel */}
            <div className="w-[60%] flex flex-col">
              {!showRules && picks.length > 0 ? (
                <div className="bg-neutral-50 dark:bg-neutral-900 rounded-xl h-[200px] sm:h-[290px] flex flex-col">
                  <div className="flex-1 overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded [&::-webkit-scrollbar-track]:rounded [&::-webkit-scrollbar-thumb]:bg-neutral-300 dark:[&::-webkit-scrollbar-thumb]:bg-neutral-600 [&::-webkit-scrollbar-track]:bg-neutral-100 dark:[&::-webkit-scrollbar-track]:bg-neutral-800">
                    <div className="flex flex-col justify-end p-2 pb-3 min-h-full">
                      <div className="space-y-2">
                        {picks.map((pick, index) => {
                          const key = getPickKey(pick, index);
                          const isRecent = index >= picks.length - 3;
                          return (
                            <div 
                              key={key} 
                              ref={el => {
                                // Only scroll if this is the last pick AND the pick count has increased
                                if (index === picks.length - 1 && el && picks.length > lastPickCountRef.current) {
                                  el.scrollIntoView({ behavior: 'smooth', block: 'end' });
                                  lastPickCountRef.current = picks.length;
                                }
                              }}
                              className={`relative flex justify-between items-center bg-white dark:bg-neutral-800 border rounded-lg px-4 text-sm font-medium overflow-hidden
                                ${isRecent ? 'h-10 flex-shrink-0' : 'min-h-[32px] flex-shrink'}
                                ${index === picks.length - 1 ? 'animate-pick-highlight border-2' : 'border'}
                              `}
                              style={{
                                borderColor: teamColors[pick.team]?.match(/\[(#[0-9A-F]{6})\]/i)?.[1] || '#e5e7eb'
                              }}
                            >
                              {/* Team Logo Background */}
                              <div 
                                className="absolute inset-0 opacity-[0.25] dark:opacity-[0.2]"
                                style={{
                                  backgroundImage: `url(${getTeamLogo(pick.team)})`,
                                  backgroundSize: 'contain',
                                  backgroundPosition: '70% center',
                                  backgroundRepeat: 'no-repeat',
                                  transform: 'scale(0.8)'
                                }}
                              />
                              {/* Content */}
                              <div className="flex items-center gap-2 relative z-10 max-w-[70%] overflow-hidden w-[140px] sm:w-[180px]">
                                {isMobile && pick.displayName.length > 14 ? (
                                  <div
                                    className={
                                      marqueeStates[key] === 'scrollingLeft' ? 'whitespace-nowrap transition-transform duration-[2500ms] translate-x-[-100%]' :
                                      marqueeStates[key] === 'offscreenPause' ? 'whitespace-nowrap translate-x-[-100%]' :
                                      marqueeStates[key] === 'scrollingRightJump' ? 'whitespace-nowrap translate-x-[100%]' :
                                      marqueeStates[key] === 'scrollingRight' ? 'whitespace-nowrap transition-transform duration-[2500ms] translate-x-[0%]' :
                                      'whitespace-nowrap'
                                    }
                                    style={{ paddingRight: '3ch' }}
                                  >
                                    <span className="font-medium">{pick.displayName}</span>
                                  </div>
                                ) : (
                                  <span className="font-medium truncate block max-w-full">{pick.displayName}</span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 text-gray-500 text-xs font-medium relative z-10">
                                {pick.usedHelp && !isEasyMode && (
                                  <span className="line-through text-neutral-400">+{pick.stat.toLocaleString()}</span>
                                )}
                                <span className={pick.usedHelp && !isEasyMode ? "text-red-500" : ""}>
                                  +{(pick.usedHelp && !isEasyMode ? Math.floor(pick.stat / 2) : pick.stat).toLocaleString()}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                // Empty state with leaderboard and CTA
                <div className="bg-neutral-50 dark:bg-neutral-900 rounded-xl h-[200px] sm:h-[290px] flex flex-col items-center justify-center p-4">
                  {todaysTopScores.length > 0 && (
                    <div className="w-full mb-3">
                      <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-2 text-center tracking-wide uppercase">Today's Top Scores</div>
                      <ol className="space-y-1">
                        {todaysTopScores.map((record: GameRecord) => (
                          <li key={record.id} className="flex items-center justify-between text-sm font-medium text-main dark:text-main-dark px-2">
                            <span className="truncate max-w-[90px]">{record.playerName || 'Anonymous'}</span>
                            <span className="text-neutral-400 mx-2">·</span>
                            <span className="font-bold">{record.score}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                  <div id="tutorial-placeholder" className="flex flex-col items-center justify-center flex-1">
                    {tutorialStep < 0 && (
                      <span className="text-xl sm:text-2xl font-bold text-main dark:text-main-dark text-center tracking-wide leading-tight">
                        Greatness begins with your first pick
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Input Field */}
          {!showRules && (
            <div className="w-full max-w-[600px] flex flex-row justify-center mt-2">
              <div className="w-full">
                <form id="qb-input-form" onSubmit={handleSubmit} className="flex flex-col relative">
                  <div className="relative w-full sm:w-[500px] mx-auto">
                    {isEasyMode ? (
                      <div
                        className={`w-full h-12 flex items-center justify-center bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-lg sm:text-xl text-center font-semibold select-none cursor-default transition-all duration-150 ${feedbackVisible && feedbackMessage ? 'opacity-100' : 'opacity-90'}`}
                        style={{
                          color: feedbackMessage ? '#ffe066' : undefined,
                          minHeight: feedbackMessage && feedbackMessage.length > 20 ? 52 : 48,
                          fontFamily: 'inherit',
                          padding: feedbackMessage && feedbackMessage.length > 20 ? '0.75rem 1.25rem' : '0 1.25rem',
                          letterSpacing: 0.01,
                          boxShadow: feedbackMessage ? '0 2px 12px 0 rgba(0,0,0,0.06)' : undefined,
                          background: feedbackMessage ? 'linear-gradient(90deg, #23272f 0%, #23272f 100%)' : undefined,
                          transition: 'background 0.2s, color 0.2s',
                        }}
                      >
                        <span
                          className={`transition-all duration-150 ${feedbackVisible && feedbackMessage ? 'opacity-100' : 'opacity-80'} ${showShimmerEffect ? 'shimmer-text' : ''}`}
                          style={{
                            fontWeight: feedbackMessage ? 700 : 500,
                            color: feedbackMessage ? '#ffe066' : undefined,
                            fontFamily: 'inherit',
                            fontSize: feedbackMessage && feedbackMessage.length > 20 ? '0.95rem' : '1.15rem',
                            letterSpacing: 0.01,
                            lineHeight: feedbackMessage && feedbackMessage.length > 20 ? '1.2' : '1.1',
                          }}
                        >
                          {feedbackMessage ? feedbackMessage : 'Pick a Quarterback'}
                        </span>
                      </div>
                    ) : (
                      <>
                        <input
                          type="text"
                          value={input}
                          onChange={handleInputChange}
                          disabled={isGameOver || currentPickUsedHelp}
                          inputMode="none"
                          autoComplete="off"
                          autoCorrect="off"
                          autoCapitalize="off"
                          spellCheck="false"
                          placeholder={isInactive ? typedHelpText : isEasyMode ? "Pick a Quarterback" : "Guess a Quarterback"}
                          onTouchStart={() => {
                            resetInactivityTimer();
                            if (!isEasyMode) {
                              handleLongPressStart();
                            }
                          }}
                          onTouchEnd={handleLongPressEnd}
                          onTouchCancel={handleLongPressEnd}
                          onMouseDown={() => {
                            resetInactivityTimer();
                            if (!isEasyMode) {
                              handleLongPressStart();
                            }
                          }}
                          onMouseUp={handleLongPressEnd}
                          onMouseLeave={handleLongPressEnd}
                          onContextMenu={(e) => e.preventDefault()}
                          style={{ 
                            touchAction: 'manipulation', 
                            WebkitTextFillColor: 'currentColor',
                            transition: 'all 0.3s ease',
                            fontFamily: 'inherit',
                            fontSize: '1.15rem',
                            padding: '0 1.25rem', // px-5
                            height: 48,
                          }}
                          className={`w-full h-12 px-4 bg-white dark:bg-neutral-800 border rounded-lg text-black dark:text-white text-lg sm:text-xl text-center
                            ${error ? 'animate-shake border-red-500 dark:border-red-500' : 
                              isValidInput ? 'border-emerald-500 dark:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/30' : 
                              isInactive ? 'border-blue-500 dark:border-blue-400' :
                              'border-neutral-200 dark:border-neutral-700'} 
                            ${isValidInput ? 'cursor-pointer' : 'cursor-text'}
                            ${isLongPressing ? 'bg-neutral-100 dark:bg-neutral-700' : ''}
                            ${currentPickUsedHelp ? 'opacity-50 cursor-not-allowed' : ''}
                            focus:outline-none focus:ring-2 focus:ring-emerald-500/20
                            transition-colors duration-150`}
                        />
                        {/* Expert Mode feedback message below input */}
                        <div
                          className={`w-full flex items-center justify-center mt-1 transition-all duration-200 ${feedbackVisible && feedbackMessage ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}
                          style={{
                            minHeight: 20,
                            fontFamily: 'inherit',
                            fontSize: '0.98rem',
                            fontStyle: 'italic',
                            color: '#ffe066',
                            fontWeight: 400,
                            letterSpacing: 0.01,
                            pointerEvents: 'none',
                            transition: 'opacity 0.15s, transform 0.2s',
                            width: '100%',
                            textAlign: 'center',
                          }}
                          aria-live="polite"
                        >
                          {feedbackMessage && (
                            <span>{feedbackMessage}</span>
                          )}
                        </div>
                      </>
                    )}
                    {/* Help button that appears when inactive */}
                    {isInactive && showHelpButton && !showHelpDropdown && !isEasyMode && !currentPickUsedHelp && (
                      <button
                        onClick={() => {
                          if (!_hasHydrated) return;
                          handleLongPressStart();
                          // Start the help timer immediately
                          if (longPressTimerRef.current) {
                            clearTimeout(longPressTimerRef.current);
                          }
                          setIsLongPressing(true);
                          setGameSessionCurrentPickUsedHelp(true);
                          // Rebuild usedQBs array from picks to ensure it's up to date
                          const rebuiltUsedQBs = picks.map((pick: Pick<QBPlayerData>) => pick.player.name);
                          console.log('🎮 Rebuilt usedQBs from picks (inactive help):', rebuiltUsedQBs);
                          const availableQBsForTeam = Object.entries(challengeConfig.config.data)
                            .filter(([name]) => {
                              // First check if QB is already used (use rebuilt array)
                              if (rebuiltUsedQBs.includes(name)) {
                                return false;
                              }
                              // Then check if QB is valid for the team
                              const isValid = challengeConfig.config.validatePlayer(name, currentTeam || '');
                              return isValid !== null;
                            })
                            .map(([name]) => ({ name, wins: challengeConfig.config.getStat(name) ?? 0 }));
                          const filteredQBs = filterZeroWinQBs(availableQBsForTeam);
                          // Force alphabetical sorting when help is being activated
                          const sortedQBs = sortQBs(filteredQBs, isEasyMode, true, true);
                          setAvailableQBs(sortedQBs);
                          setShowHelpDropdown(true);
                          // Clear help text and button when help is activated
                          setTypedHelpText("");
                          setShowHelpButton(false);
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-blue-500/20 hover:bg-blue-500/30 text-blue-600 dark:text-blue-400 rounded-full transition-all duration-300 ease-in-out transform hover:scale-110 active:scale-95 group"
                        aria-label="Get help"
                      >
                        <svg 
                          xmlns="http://www.w3.org/2000/svg" 
                          viewBox="0 0 24 24" 
                          fill="currentColor" 
                          className="w-5 h-5 animate-pulse-slow"
                        >
                          <path d="M11.25 4.5l7.5 7.5-7.5 7.5m-6-15l7.5 7.5-7.5 7.5" />
                        </svg>
                        <span className="absolute right-full mr-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap text-sm bg-blue-500/10 px-2 py-1 rounded">
                          Click for help
                        </span>
                      </button>
                    )}
                    {/* Long-press hint tooltip */}
                    {showLongPressHint && !showHelpDropdown && !isEasyMode && !currentPickUsedHelp && (
                      <div className="absolute -top-12 left-1/2 -translate-x-1/2 animate-fade-in">
                        <div className="relative bg-blue-500 text-white text-xs px-3 py-1.5 rounded-lg whitespace-nowrap">
                          Press and hold for help
                          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 rotate-45 w-2 h-2 bg-blue-500"></div>
                        </div>
                      </div>
                    )}
                    {isValidInput && (
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          handleSubmit(new Event('submit') as any);
                        }}
                        className="absolute inset-0 w-full h-full cursor-pointer"
                        aria-label="Submit quarterback guess"
                      />
                    )}
                  </div>
                  {showHelpDropdown && availableQBs.length > 0 && !isEasyMode && (
                    <div className="absolute top-full left-0 right-0 z-50 mt-1">
                      <div className="relative bg-white dark:bg-neutral-800 border-2 rounded-lg shadow-lg max-h-[252px] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded [&::-webkit-scrollbar-track]:rounded [&::-webkit-scrollbar-thumb]:bg-neutral-300 dark:[&::-webkit-scrollbar-thumb]:bg-neutral-600 [&::-webkit-scrollbar-track]:bg-neutral-100 dark:[&::-webkit-scrollbar-track]:bg-neutral-800 w-full"
                        style={{
                          borderColor: currentTeam ? 
                            teamColors[currentTeam]?.match(/\[(#[0-9A-F]{6})\]/i)?.[1] || '#e5e7eb' 
                            : '#e5e7eb'
                        }}>
                        <div className={currentPickUsedHelp ? "grid grid-cols-3 gap-0" : "flex flex-col w-full"}>
                          {(currentPickUsedHelp ? 
                              toColumnMajorOrder(availableQBs, 3) : 
                              availableQBs
                            ).map((qb) => {
                            // Use the same display logic as Normal mode
                            const fullName = qb.name;
                            const parts = fullName.trim().split(' ');
                            let displayName = fullName;
                            let fontClass = 'text-sm sm:text-base';

                            if (!isMobile) {
                              // Desktop: always show full name, normal font size
                              displayName = fullName;
                              fontClass = 'text-sm sm:text-base';
                            } else {
                              // Mobile: apply formatting logic
                              if (fullName.length <= 11) {
                                displayName = fullName;
                                fontClass = 'text-sm sm:text-base';
                              } else if (fullName.length >= 12 && fullName.length <= 13) {
                                displayName = fullName;
                                fontClass = 'text-xs';
                              } else if (fullName.length >= 14 && parts.length >= 2) {
                                const formatted = `${parts[0][0]}. ${parts[parts.length - 1]}`;
                                if (formatted.length <= 11) {
                                  displayName = formatted;
                                  fontClass = 'text-sm sm:text-base';
                                } else if (formatted.length >= 12 && formatted.length <= 14) {
                                  displayName = formatted;
                                  fontClass = 'text-xs';
                                } else if (formatted.length >= 15) {
                                  displayName = formatted.slice(0, 15) + '...';
                                  fontClass = 'text-xs';
                                }
                              }
                            }

                            return (
                            <button
                              key={qb.name}
                              type="button"
                              title={qb.name}
                              onClick={() => {
                                // Check if this is from help usage (grid layout) vs suggestions (single column)
                                const isFromHelp = currentPickUsedHelp && availableQBs.length > 3; // Help shows all QBs, suggestions show few
                                
                                if (isFromHelp) {
                                  // When using help, always auto-submit and apply penalty
                                  const matchedName = findClosestMatch(qb.name);
                                  if (!matchedName) return;
                                  
                                  const qbData = challengeConfig.config.data[matchedName];
                                  if (!qbData) return;
                                  
                                  // Complete the pick with formatted display name and mark as helped
                                  completePick(matchedName, challengeConfig.config.getStat(matchedName) ?? 0, formatQBDisplayName(qb.name, matchedName), true);
                                  window.dispatchEvent(new Event('tutorial-qb-selected'));
                                } else if (availableQBs.length === 1) {
                                  // Auto-submit if there's only one suggestion (not from help)
                                  const matchedName = findClosestMatch(qb.name);
                                  if (!matchedName) return;
                                  
                                  const qbData = challengeConfig.config.data[matchedName];
                                  if (!qbData) return;
                                  
                                  // Complete the pick with formatted display name (no penalty)
                                  completePick(matchedName, challengeConfig.config.getStat(matchedName) ?? 0, formatQBDisplayName(qb.name, matchedName), false);
                                  window.dispatchEvent(new Event('tutorial-qb-selected'));
                                } else {
                                  // For multiple suggestions, just populate the input field (no penalty)
                                  handleQBSelect(qb.name);
                                }
                              }}
                              className={`w-full text-left px-2 py-2 h-10 hover:bg-neutral-100/50 dark:hover:bg-neutral-700/30 text-main dark:text-main-dark flex items-center ${
                                currentPickUsedHelp ? '' : 'border-b border-neutral-200 dark:border-neutral-700 last:border-0'
                              }`}
                            >
                              <span className={`font-medium text-neutral-700 dark:text-neutral-200 whitespace-nowrap overflow-hidden text-ellipsis ${fontClass}`}>
                                {displayName}
                              </span>
                            </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </form>
              </div>
            </div>
          )}

          {/* Section 4: Keyboard or QB Grid */}
          {!showRules && (
            <div className="w-full max-w-[600px]">
              {!isEasyMode ? (
                // Standard Mode: Show Keyboard
                <div className="mt-6">
                  <LazyQwertyKeyboard
                    onKeyPress={handleKeyPress}
                    onBackspace={handleBackspace}
                    onEnter={handleKeyboardEnter}
                    isDisabled={isGameOver || currentPickUsedHelp}
                  />
                </div>
              ) : (
                // Easy Mode: Show QB Grid
                <div className="mt-6">
                  <div 
                    className={`bg-white dark:bg-neutral-800 rounded-xl border-2 transition-all duration-300 ${
                      isShuffling ? 'opacity-75' : ''
                    }`}
                    style={{
                      borderColor: currentTeam ? 
                        teamColors[currentTeam]?.match(/\[(#[0-9A-F]{6})\]/i)?.[1] || '#e5e7eb' 
                        : '#e5e7eb'
                    }}>
                    <div className="h-[200px] sm:h-auto max-h-[200px] sm:max-h-none overflow-y-auto sm:overflow-hidden [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded [&::-webkit-scrollbar-track]:rounded [&::-webkit-scrollbar-thumb]:bg-neutral-300 dark:[&::-webkit-scrollbar-thumb]:bg-neutral-600 [&::-webkit-scrollbar-track]:bg-neutral-100 dark:[&::-webkit-scrollbar-track]:bg-neutral-800 p-2">
                      {isShuffling || showScoreDisplay ? (
                        // Loading Grid - matches exact layout of actual QB list
                        <div className="grid grid-cols-3 gap-2">
                          {Array.from({ length: 12 }).map((_, index) => (
                            <div
                              key={index}
                              className="h-10 bg-neutral-100 dark:bg-neutral-700 rounded-lg animate-pulse"
                            />
                          ))}
                        </div>
                      ) : (
                        // Actual QB List
                        <div className="grid grid-cols-3 gap-2">
                          {toColumnMajorOrder(availableQBs, 3).map((qb) => {
                            const fullName = qb.name;
                            const parts = fullName.trim().split(' ');
                            let displayName = fullName;
                            let fontClass = 'text-sm sm:text-base';

                            if (!isMobile) {
                              // Desktop: always show full name, normal font size
                              displayName = fullName;
                              fontClass = 'text-sm sm:text-base';
                            } else {
                              // Mobile: apply formatting logic
                              if (fullName.length <= 11) {
                                displayName = fullName;
                                fontClass = 'text-sm sm:text-base';
                              } else if (fullName.length >= 12 && fullName.length <= 13) {
                                displayName = fullName;
                                fontClass = 'text-xs';
                              } else if (fullName.length >= 14 && parts.length >= 2) {
                                const formatted = `${parts[0][0]}. ${parts[parts.length - 1]}`;
                                if (formatted.length <= 11) {
                                  displayName = formatted;
                                  fontClass = 'text-sm sm:text-base';
                                } else if (formatted.length >= 12 && formatted.length <= 14) {
                                  displayName = formatted;
                                  fontClass = 'text-xs';
                                } else if (formatted.length >= 15) {
                                  displayName = formatted.slice(0, 15) + '...';
                                  fontClass = 'text-xs';
                                }
                              }
                            }

                            return (
                              <button
                                key={qb.name}
                                title={qb.name}
                                onClick={() => {
                                  const matchedName = findClosestMatch(qb.name);
                                  if (!matchedName) return;
                                  const qbData = challengeConfig.config.data[matchedName];
                                  if (!qbData) return;
                                  completePick(matchedName, challengeConfig.config.getStat(matchedName) ?? 0, formatQBDisplayName(qb.name, matchedName), true);
                                  window.dispatchEvent(new Event('tutorial-qb-selected'));
                                }}
                                className={`h-10 px-2 py-2 hover:bg-neutral-100/50 dark:hover:bg-neutral-700/30 rounded-lg transition-colors flex items-center group ${fontClass}`}
                              >
                                <span
                                  className={`font-medium text-neutral-700 dark:text-neutral-200 whitespace-nowrap overflow-hidden text-ellipsis ${fontClass}`}
                                >
                                  {displayName}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {showRules && (
          <LazyGameIntroModal 
            onClose={() => {
              console.log('🔴 GameIntroModal onClose called');
              setShowRules(false);
              // Only try to start game if we have a game mode selected
              const currentMode = useGameStore.getState().gameSession.mode;
              if (isInitialStart && currentMode) {
                // If it's the initial start and we have a game mode, start the game
                setTimeout(() => startGame(), 100);
              }
            }}
            challengeId={challengeId || 'qb-wins'}
          />
        )}

        {showLeaderboardModal && (
          <LazyLeaderboardModal
            isOpen={showLeaderboardModal}
            onClose={handleLeaderboardSkip}
            challengeId={challengeId || 'qb-wins'}
            dateStr={getTodayDateKey()}
            userScore={totalScore}
          />
        )}
      </div>
    </>
  );
}