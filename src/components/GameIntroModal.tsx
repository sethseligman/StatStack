import React, { useEffect, useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { useAuthStore } from '../store/authStore';
import { Pick } from '../core/types/game';
import { QBPlayerData } from '../challenges/qb-wins/config';
import { BaseModal } from './BaseModal';
import { getTodayDateKey } from '../utils/date';
import { gameRegistry } from '../config/gameRegistry';
import { fetchDailyChallenge } from '../utils/fetchDailyChallenge';
import { useUserStats } from '../hooks/useUserStats';
import { getTodayGameSessionStatus, createInitialGameSession, loadGameSession, saveGameSession } from '../utils/gameSessionPersistence';

interface GameIntroModalProps {
  onClose: () => void;
  challengeId?: string;
}

export const GameIntroModal: React.FC<GameIntroModalProps> = ({ onClose, challengeId = 'qb-wins' }) => {
  const { 
    setModeLocked, 
    isEasyMode, 
    toggleEasyMode,
    gameSession
  } = useGameStore();

  const { user } = useAuthStore();
  const { currentGameId, mode: gameMode } = gameSession;
  const config = currentGameId && gameMode ? gameRegistry[currentGameId]?.modes[gameMode] : null;
  
  // User stats for cross-device completion checking
  const { stats: quickStats } = useUserStats(challengeId + '-quick');
  const { stats: deepStats } = useUserStats(challengeId + '-deep');
  const { stats: legacyStats } = useUserStats(challengeId); // Check legacy format for migration
  
  const [dailyStatus, setDailyStatus] = useState<'not-started' | 'in-progress' | 'completed'>('not-started');
  const [currentDailyProgress, setCurrentDailyProgress] = useState<{ round: number; score: number } | null>(null);
  const [deepStackStatus, setDeepStackStatus] = useState<'not-started' | 'in-progress' | 'completed'>('not-started');
  const [currentDeepStackProgress, setCurrentDeepStackProgress] = useState<{ round: number; score: number } | null>(null);
  
  // New state for optimal scores
  const [quickOptimalScore, setQuickOptimalScore] = useState<number | null>(null);
  const [deepOptimalScore, setDeepOptimalScore] = useState<number | null>(null);
  const [isLoadingOptimalScores, setIsLoadingOptimalScores] = useState(true);

  const handleClose = () => {
    window.location.href = "/";
  };

  // Fetch optimal scores for today's challenges
  useEffect(() => {
    const fetchOptimalScores = async () => {
      try {
        setIsLoadingOptimalScores(true);
        
        // Fetch both daily challenges using separate challenge IDs
        const [quickChallenge, deepChallenge] = await Promise.all([
          fetchDailyChallenge(challengeId + '-quick', 'daily'),
          fetchDailyChallenge(challengeId + '-deep', 'daily')
        ]);
        
        if (quickChallenge?.optimalScore) {
          setQuickOptimalScore(quickChallenge.optimalScore);
        }
        
        if (deepChallenge?.optimalScore) {
          setDeepOptimalScore(deepChallenge.optimalScore);
        }
      } catch (error) {
        console.error('Error fetching optimal scores:', error);
      } finally {
        setIsLoadingOptimalScores(false);
      }
    };

    fetchOptimalScores();
  }, []);

  // Check daily challenge status on mount
  useEffect(() => {
    const checkDailyStatus = () => {
      const today = getTodayDateKey();
      const sessionResult = getTodayGameSessionStatus(challengeId + '-quick', 'daily');
      
      console.log('🔍 DEBUG: Quick Stack Status Check');
      console.log('📅 Today:', today);
      console.log('👤 User:', user?.uid);
      console.log('📊 Quick Stats:', quickStats);
      console.log('💾 Session Status:', sessionResult.status);
      console.log('💾 Session Data:', sessionResult.session ? 'exists' : 'not found');
      
      // Check if user has completed today's challenge (cross-device)
      // For Quick Stack: check quick stats first, then legacy stats if no quick stats exist
      // For anonymous users: check localStorage since they don't have Firebase stats
      const hasCompletedToday = (
        // Registered users: check Firebase stats
        (user && (
          quickStats?.dailyHighs?.[today] !== undefined || 
          (legacyStats?.dailyHighs?.[today] !== undefined && !quickStats?.dailyHighs?.[today])
        )) ||
        // Anonymous users: check localStorage
        (!user && sessionResult.status === 'completed')
      );
      console.log('✅ Has Completed Today:', hasCompletedToday);
      console.log('📊 Quick Stats Daily Highs:', quickStats?.dailyHighs);
      console.log('📊 Legacy Stats Daily Highs:', legacyStats?.dailyHighs);
      console.log('📊 Today Score (Quick):', quickStats?.dailyHighs?.[today]);
      console.log('📊 Today Score (Legacy):', legacyStats?.dailyHighs?.[today]);
      
      if (sessionResult.session) {
        const gameData = sessionResult.session;
        console.log('Loading saved game data:', gameData); // Debug log
        
        if (gameData.completed || hasCompletedToday) {
          setDailyStatus('completed');
          setCurrentDailyProgress({ 
            round: config?.rounds ?? 10, 
            score: gameData.score || quickStats?.dailyHighs?.[today] || legacyStats?.dailyHighs?.[today] || 0 
          });
        } else if (gameData.started === true || (gameData.picks && gameData.picks.length > 0)) {
          // Calculate score from picks as a verification
          const calculatedScore = gameData.picks.reduce((total: number, pick: { stat: number }) => total + pick.stat, 0);
          console.log('Calculated score from picks:', calculatedScore); // Debug log
          console.log('Stored score:', gameData.score); // Debug log
          
          setDailyStatus('in-progress');
          setCurrentDailyProgress({
            round: gameData.picks.length,
            score: gameData.score || calculatedScore
          });
        } else {
          setDailyStatus('not-started');
        }
      } else if (hasCompletedToday) {
        // User completed on another device
        setDailyStatus('completed');
        setCurrentDailyProgress({ 
          round: config?.rounds ?? 10, 
          score: quickStats?.dailyHighs?.[today] || legacyStats?.dailyHighs?.[today] || 0 
        });
      } else {
        setDailyStatus('not-started');
      }
    };

    // Check immediately
    checkDailyStatus();
    
    // Also check after a short delay to catch any late saves
    const timeoutId = setTimeout(checkDailyStatus, 100);
    
    return () => clearTimeout(timeoutId);
  }, [user, quickStats, legacyStats]);

  // Check deep stack challenge status on mount
  useEffect(() => {
    const checkDeepStackStatus = () => {
      const today = getTodayDateKey();
      const sessionResult = getTodayGameSessionStatus(challengeId + '-deep', 'daily');
      
      console.log('🔍 DEBUG: Deep Stack Status Check');
      console.log('📅 Today:', today);
      console.log('👤 User:', user?.uid);
      console.log('📊 Deep Stats:', deepStats);
      console.log('💾 Session Status:', sessionResult.status);
      console.log('💾 Session Data:', sessionResult.session ? 'exists' : 'not found');
      
      // Check if user has completed today's deep stack challenge (cross-device)
      // For Deep Stack: check deep stats first, then legacy stats if no deep stats exist
      // For anonymous users: check localStorage since they don't have Firebase stats
      const hasCompletedToday = (
        // Registered users: check Firebase stats
        (user && (
          deepStats?.dailyHighs?.[today] !== undefined || 
          (legacyStats?.dailyHighs?.[today] !== undefined && !deepStats?.dailyHighs?.[today])
        )) ||
        // Anonymous users: check localStorage
        (!user && sessionResult.status === 'completed')
      );
      console.log('✅ Has Completed Today:', hasCompletedToday);
      console.log('📊 Deep Stats Daily Highs:', deepStats?.dailyHighs);
      console.log('📊 Legacy Stats Daily Highs:', legacyStats?.dailyHighs);
      console.log('📊 Today Score (Deep):', deepStats?.dailyHighs?.[today]);
      console.log('📊 Today Score (Legacy):', legacyStats?.dailyHighs?.[today]);
      
      if (sessionResult.session) {
        const gameData = sessionResult.session;
        console.log('Loading saved deep stack game data:', gameData); // Debug log
        
        if (gameData.completed || hasCompletedToday) {
          setDeepStackStatus('completed');
          setCurrentDeepStackProgress({ 
            round: 20, 
            score: gameData.score || deepStats?.dailyHighs?.[today] || legacyStats?.dailyHighs?.[today] || 0 
          });
        } else if (gameData.started === true || (gameData.picks && gameData.picks.length > 0)) {
          // Calculate score from picks as a verification
          const calculatedScore = gameData.picks.reduce((total: number, pick: { stat: number }) => total + pick.stat, 0);
          console.log('Calculated deep stack score from picks:', calculatedScore); // Debug log
          console.log('Stored deep stack score:', gameData.score); // Debug log
          
          setDeepStackStatus('in-progress');
          setCurrentDeepStackProgress({
            round: gameData.picks.length,
            score: gameData.score || calculatedScore
          });
        } else {
          setDeepStackStatus('not-started');
        }
      } else if (hasCompletedToday) {
        // User completed on another device
        setDeepStackStatus('completed');
        setCurrentDeepStackProgress({ 
          round: 20, 
          score: deepStats?.dailyHighs?.[today] || legacyStats?.dailyHighs?.[today] || 0 
        });
      } else {
        setDeepStackStatus('not-started');
      }
    };

    // Check immediately
    checkDeepStackStatus();
    
    // Also check after a short delay to catch any late saves
    const timeoutId = setTimeout(checkDeepStackStatus, 100);
    
    return () => clearTimeout(timeoutId);
  }, [user, deepStats, legacyStats]);

  const handleModeSelect = (mode: 'daily' | 'daily-deep' | 'practice') => {
    if ((mode === 'daily' && dailyStatus === 'completed') || (mode === 'daily-deep' && deepStackStatus === 'completed')) return;
    
    // Set the appropriate game ID based on mode
    const gameId = mode === 'daily-deep' ? challengeId + '-deep' : challengeId + '-quick';
    useGameStore.getState().initializeGameSession(gameId, mode);
    setModeLocked(true);
    
    // Create initial game state for new games
    if ((mode === 'daily' && dailyStatus === 'not-started') || (mode === 'daily-deep' && deepStackStatus === 'not-started')) {
      createInitialGameSession({
        gameId,
        mode: 'daily',
      });
      console.log('🎮 Game started - created initial state for mode:', mode, 'gameId:', gameId);
    }
    
    if (mode === 'daily' && dailyStatus === 'in-progress') {
      const sessionResult = loadGameSession({ gameId: challengeId + '-quick', mode: 'daily' });
      
      if (sessionResult.session) {
        const obj = sessionResult.session;
        console.log('Restoring daily game state:', obj); // Debug log
        
        if (obj.picks && Array.isArray(obj.picks)) {
          // Calculate score from picks
          const calculatedScore = obj.picks.reduce((total: number, pick: Pick<QBPlayerData>) => total + pick.stat, 0);
          console.log('Calculated score:', calculatedScore); // Debug log
          console.log('Stored score:', obj.score); // Debug log
          
          // Always use the higher of the two scores to prevent any loss
          const finalScore = Math.max(calculatedScore, obj.score || 0);
          console.log('Final score to use:', finalScore); // Debug log
          
          // Update the store with the correct score
          const { setGameSessionPicks, setGameSessionTotalScore, setGameSessionOptimalScore, setGameSessionOptimalPicks, setGameSessionGameStartTime, setGameSessionIsGameOver } = useGameStore.getState();
          useGameStore.getState().initializeGameSession(challengeId + '-quick', 'daily');
          setGameSessionPicks(obj.picks);
          setGameSessionTotalScore(finalScore);
          setGameSessionOptimalScore(obj.optimalScore || 0);
          setGameSessionOptimalPicks(obj.optimalPicks || []);
          setGameSessionIsGameOver(false);
          setGameSessionGameStartTime(obj.gameStartTime || obj.timestamp || Date.now());
          
          // Also update localStorage with the correct score
          saveGameSession({
            gameId: challengeId + '-quick',
            mode: 'daily',
            sessionData: {
              ...obj,
              score: finalScore,
            },
          });
          
          if (obj.teams) {
            const currentTeam = obj.teams[obj.picks.length];
            useGameStore.getState().setCurrentTeam(currentTeam);
          }
        }
      }
    } else if (mode === 'daily-deep' && deepStackStatus === 'in-progress') {
      const sessionResult = loadGameSession({ gameId: challengeId + '-deep', mode: 'daily' });
      
      if (sessionResult.session) {
        const obj = sessionResult.session;
        console.log('Restoring deep stack game state:', obj); // Debug log
        
        if (obj.picks && Array.isArray(obj.picks)) {
          // Calculate score from picks
          const calculatedScore = obj.picks.reduce((total: number, pick: Pick<QBPlayerData>) => total + pick.stat, 0);
          console.log('Calculated deep stack score:', calculatedScore); // Debug log
          console.log('Stored deep stack score:', obj.score); // Debug log
          
          // Always use the higher of the two scores to prevent any loss
          const finalScore = Math.max(calculatedScore, obj.score || 0);
          console.log('Final deep stack score to use:', finalScore); // Debug log
          
          // Update the store with the correct score
          const { setGameSessionPicks, setGameSessionTotalScore, setGameSessionOptimalScore, setGameSessionOptimalPicks, setGameSessionGameStartTime, setGameSessionIsGameOver } = useGameStore.getState();
          useGameStore.getState().initializeGameSession(challengeId + '-deep', 'daily-deep');
          setGameSessionPicks(obj.picks);
          setGameSessionTotalScore(finalScore);
          setGameSessionOptimalScore(obj.optimalScore || 0);
          setGameSessionOptimalPicks(obj.optimalPicks || []);
          setGameSessionIsGameOver(false);
          setGameSessionGameStartTime(obj.gameStartTime || obj.timestamp || Date.now());
          
          // Also update localStorage with the correct score
          saveGameSession({
            gameId: challengeId + '-deep',
            mode: 'daily',
            sessionData: {
              ...obj,
              score: finalScore,
            },
          });
          
          if (obj.teams) {
            const currentTeam = obj.teams[obj.picks.length];
            useGameStore.getState().setCurrentTeam(currentTeam);
          }
        }
      }
    }
    
    onClose();
  };

  const handleViewResults = (mode: 'daily' | 'daily-deep' = 'daily') => {
    // Load completed challenge data and show game over screen
    const gameId = mode === 'daily-deep' ? challengeId + '-deep' : challengeId + '-quick';
    const sessionResult = loadGameSession({ gameId, mode: 'daily' });
    
    if (sessionResult.session) {
      try {
        const obj = sessionResult.session;
        let optimalScore = obj.optimalScore;
        let optimalPicks = obj.optimalPicks;
        let gameStartTime = obj.gameStartTime;
        let gameEndTime = obj.gameEndTime;
        
        // Try to get optimal data from meta if not in main save
        if ((!optimalScore || !optimalPicks) && sessionResult.meta) {
          const metaObj = sessionResult.meta;
          if (typeof metaObj.optimalScore === 'number') optimalScore = metaObj.optimalScore;
          if (Array.isArray(metaObj.optimalPicks)) optimalPicks = metaObj.optimalPicks;
        }

        // If no timing info, use timestamp as both start and end
        if (!gameStartTime || !gameEndTime) {
          gameStartTime = obj.timestamp || Date.now();
          gameEndTime = obj.timestamp || Date.now();
        }

        // Set game state for viewing results
        const { setGameMode, setGameSessionPicks, setGameSessionTotalScore, setGameSessionOptimalScore, setGameSessionOptimalPicks, setGameSessionIsGameOver, setGameSessionGameStartTime } = useGameStore.getState();
        setGameMode(mode);
        setGameSessionPicks(obj.picks || []);
        setGameSessionTotalScore(obj.score || 0);
        setGameSessionOptimalScore(optimalScore || 0);
        setGameSessionOptimalPicks(optimalPicks || []);
        setGameSessionIsGameOver(true);
        setGameSessionGameStartTime(gameStartTime);
        onClose();
      } catch (error) {
        console.error('Error loading saved game:', error);
      }
    }
  };

  return (
    <BaseModal isOpen={true} onClose={handleClose}>
      <div className="p-3 sm:p-6">
        {/* QB-themed header with background image */}
        <div 
          className="text-center mb-4 rounded-lg overflow-hidden relative"
          style={{
            backgroundImage: 'url(/IntroModal_QB_back.jpg)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            minHeight: '200px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center'
          }}
        >
          {/* Light overlay for better text readability - reduced opacity */}
          <div className="absolute inset-0 bg-black/10"></div>
          
          {/* Text content overlaid on the image */}
          <div className="relative z-10 p-6">
            <h2 className="text-4xl sm:text-5xl font-extrabold tracking-tighter text-white drop-shadow-2xl mb-3">
              QB Career Wins Challenge
            </h2>
            <p className="text-lg sm:text-xl text-white mb-1 drop-shadow-lg">
              Can you build the ultimate stack?
            </p>
            <p className="text-sm sm:text-base text-white drop-shadow-lg">
              Pick QBs with the most career wins and climb the leaderboard.
            </p>
          </div>
        </div>

        {/* Daily Challenge Section */}
        <div className="mt-4">
          <div className="bg-gray-100 dark:bg-neutral-800 rounded-lg p-3 text-center">
            <div className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-2">
              Today's QB Wins Challenges
            </div>
            
            <div className="flex gap-2">
              {/* Quick Stack Tile */}
              <button
                className={`flex-1 py-2 rounded-lg border-2 font-bold text-sm transition-all ${
                  dailyStatus === 'completed'
                    ? 'border-neutral-300 dark:border-neutral-600 bg-neutral-100 dark:bg-neutral-800 text-neutral-400 dark:text-neutral-500'
                    : deepStackStatus === 'in-progress'
                    ? 'border-neutral-300 dark:border-neutral-600 bg-neutral-100 dark:bg-neutral-800 text-neutral-400 dark:text-neutral-500'
                    : 'border-blue-600 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50'
                }`}
              onClick={() => {
                if (dailyStatus === 'completed') {
                  handleViewResults('daily');
                } else if (dailyStatus === 'in-progress') {
                  handleModeSelect('daily');
                } else if (deepStackStatus !== 'in-progress') {
                  handleModeSelect('daily');
                }
              }}
              disabled={deepStackStatus === 'in-progress'}
              style={deepStackStatus === 'in-progress' ? { opacity: 0.5, cursor: 'not-allowed' } : {}}
              tabIndex={deepStackStatus === 'in-progress' ? -1 : 0}
              aria-disabled={deepStackStatus === 'in-progress'}
            >
              {dailyStatus === 'completed' ? (
                <div className="flex flex-col items-center">
                  <span className="text-xl font-black mb-1">{currentDailyProgress?.score?.toLocaleString() ?? ''}</span>
                  <span className="text-sm mb-1">Quick Stack Completed!</span>
                  <span className="text-xs underline text-blue-500">View Results</span>
                </div>
              ) : dailyStatus === 'in-progress' ? (
                <div className="flex flex-col items-center">
                  <span className="text-lg mb-1">Resume Quick Stack</span>
                  <span className="text-sm font-normal text-blue-600 dark:text-blue-400">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
                  <div className="flex items-center gap-2 mt-2 text-sm">
                    <span className="font-semibold">Round {currentDailyProgress?.round}/10</span>
                    <span className="text-neutral-500 dark:text-neutral-400">•</span>
                    <span className="font-semibold">{currentDailyProgress?.score?.toLocaleString() ?? 0} pts</span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <span className="text-sm font-semibold mb-1">Quick Stack</span>
                  <span className="text-xs font-normal text-blue-600 dark:text-blue-400">10 Rounds</span>
                  {!isLoadingOptimalScores && quickOptimalScore !== null && (
                    <div className="mt-1 text-center">
                      <div className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                        Today's Max Score
                      </div>
                      <div className="text-sm font-bold text-blue-700 dark:text-blue-300">
                        {quickOptimalScore.toLocaleString()}
                      </div>
                    </div>
                  )}
                  <div className="text-xs font-normal mt-1 text-neutral-500 dark:text-neutral-400">
                    Fast-paced daily challenge
                  </div>
                </div>
              )}
            </button>

            {/* Deep Stack Tile */}
            <button
              className={`flex-1 py-2 rounded-lg border-2 font-bold text-sm transition-all ${
                deepStackStatus === 'completed'
                  ? 'border-neutral-300 dark:border-neutral-600 bg-neutral-100 dark:bg-neutral-800 text-neutral-400 dark:text-neutral-500'
                  : dailyStatus === 'in-progress'
                  ? 'border-neutral-300 dark:border-neutral-600 bg-neutral-100 dark:bg-neutral-800 text-neutral-400 dark:text-neutral-500'
                  : 'border-purple-600 bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/50'
              }`}
              onClick={() => {
                if (deepStackStatus === 'completed') {
                  handleViewResults('daily-deep');
                } else if (deepStackStatus === 'in-progress') {
                  handleModeSelect('daily-deep');
                } else if (dailyStatus !== 'in-progress') {
                  handleModeSelect('daily-deep');
                }
              }}
              disabled={dailyStatus === 'in-progress'}
              style={dailyStatus === 'in-progress' ? { opacity: 0.5, cursor: 'not-allowed' } : {}}
              tabIndex={dailyStatus === 'in-progress' ? -1 : 0}
              aria-disabled={dailyStatus === 'in-progress'}
            >
              {deepStackStatus === 'completed' ? (
                <div className="flex flex-col items-center">
                  <span className="text-xl font-black mb-1">{currentDeepStackProgress?.score?.toLocaleString() ?? ''}</span>
                  <span className="text-sm mb-1">Deep Stack Completed!</span>
                  <span className="text-xs underline text-purple-500">View Results</span>
                </div>
              ) : deepStackStatus === 'in-progress' ? (
                <div className="flex flex-col items-center">
                  <span className="text-lg mb-1">Resume Deep Stack</span>
                  <span className="text-sm font-normal text-purple-600 dark:text-purple-400">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
                  <div className="flex items-center gap-2 mt-2 text-sm">
                    <span className="font-semibold">Round {currentDeepStackProgress?.round}/20</span>
                    <span className="text-neutral-500 dark:text-neutral-400">•</span>
                    <span className="font-semibold">{currentDeepStackProgress?.score?.toLocaleString() ?? 0} pts</span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <span className="text-sm font-semibold mb-1">Deep Stack</span>
                  <span className="text-xs font-normal text-purple-600 dark:text-purple-400">20 Rounds</span>
                  {!isLoadingOptimalScores && deepOptimalScore !== null && (
                    <div className="mt-1 text-center">
                      <div className="text-xs text-purple-600 dark:text-purple-400 font-medium">
                        Today's Max Score
                      </div>
                      <div className="text-sm font-bold text-purple-700 dark:text-purple-300">
                        {deepOptimalScore.toLocaleString()}
                      </div>
                    </div>
                  )}
                  <div className="text-xs font-normal mt-1 text-neutral-500 dark:text-neutral-400">
                    Extended daily challenge
                  </div>
                </div>
              )}
            </button>

            </div>

            {(dailyStatus === 'in-progress' || deepStackStatus === 'in-progress') && (
              <div className="text-xs text-red-500 mt-2">
                {dailyStatus === 'in-progress' 
                  ? "Quick Stack in progress. Complete or give up to play Deep Stack." 
                  : "Deep Stack in progress. Complete or give up to play Quick Stack."
                }
              </div>
            )}
          </div>
        </div>



        {/* Practice Mode Section */}
        <div className="mt-4">
          <div className="bg-gray-100 dark:bg-neutral-800 rounded-lg p-3 text-center">
            <button
              className={`w-full py-3 rounded-lg border-2 font-bold text-base transition-all ${
                gameMode === 'practice' 
                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' 
                  : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-main dark:text-main-dark hover:border-emerald-400'
              }`}
              onClick={() => handleModeSelect('practice')}
              disabled={dailyStatus === 'in-progress' || deepStackStatus === 'in-progress'}
              style={(dailyStatus === 'in-progress' || deepStackStatus === 'in-progress') ? { opacity: 0.5, cursor: 'not-allowed' } : {}}
              tabIndex={(dailyStatus === 'in-progress' || deepStackStatus === 'in-progress') ? -1 : 0}
              aria-disabled={dailyStatus === 'in-progress' || deepStackStatus === 'in-progress'}
            >
              <span className="text-lg font-semibold mb-1">Practice Mode</span>
              <div className="text-xs font-normal mt-1 text-neutral-500 dark:text-neutral-400">
                Unlimited games. Random teams every time.
              </div>
              {dailyStatus === 'in-progress' && (
                <div className="text-xs text-red-500 mt-2">Practice mode disabled while daily challenge is in progress.</div>
              )}
            </button>
          </div>
        </div>

        {/* Difficulty Toggle */}
        <div className="mt-3 text-center">
          <div className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-2">
            Most players use Normal Mode
          </div>
          <div className="text-xs uppercase font-medium text-gray-500 mb-1">Difficulty</div>
          <div className="flex items-center justify-center gap-2 text-sm">
            <button
              onClick={toggleEasyMode}
              className={`relative inline-flex h-6 w-[66px] items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                isEasyMode ? 'bg-emerald-500' : 'bg-red-500'
              }`}
              disabled={dailyStatus === 'in-progress' || deepStackStatus === 'in-progress'}
              style={(dailyStatus === 'in-progress' || deepStackStatus === 'in-progress') ? { opacity: 0.5, cursor: 'not-allowed' } : {}}
              tabIndex={(dailyStatus === 'in-progress' || deepStackStatus === 'in-progress') ? -1 : 0}
              aria-disabled={dailyStatus === 'in-progress' || deepStackStatus === 'in-progress'}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  isEasyMode ? 'translate-x-1' : 'translate-x-[46px]'
                }`}
              />
            </button>
            <div className="flex gap-2 text-sm mt-2">
              <span className={`${isEasyMode ? 'font-semibold text-main dark:text-main-dark' : 'text-neutral-500 dark:text-neutral-400'}`}>Normal</span>
              <span className="text-neutral-400">|</span>
              <span className={`${!isEasyMode ? 'font-semibold text-main dark:text-main-dark' : 'text-neutral-500 dark:text-neutral-400'}`}>Expert</span>
            </div>
          </div>
          <div className="text-xs mt-1 text-gray-500 italic">
            <b>Normal Mode</b> gives you the full list of available QBs.<br /><b>Expert Mode</b> means all from the top of your dome.
          </div>
          {dailyStatus === 'in-progress' && (
            <div className="text-xs text-red-500 mt-1">Difficulty cannot be changed while daily challenge is in progress.</div>
          )}
        </div>
      </div>
    </BaseModal>
  );
}; 