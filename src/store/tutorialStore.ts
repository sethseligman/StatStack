import create from 'zustand';

interface TutorialState {
  tutorialStep: number;
  setTutorialStep: (step: number) => void;
  completeTutorial: () => void;
  shouldShowTutorial: (isLoggedIn: boolean, isAnonymous: boolean, userStats: any) => boolean;
}

export const useTutorialStore = create<TutorialState>((set) => ({
  tutorialStep: 0, // Will be set by shouldShowTutorial logic
  setTutorialStep: (step: number) => set({ tutorialStep: step }),
  completeTutorial: () => {
    if (typeof window !== 'undefined') localStorage.setItem('seenTutorial', 'true');
    set({ tutorialStep: -1 });
  },
  shouldShowTutorial: (isLoggedIn: boolean, isAnonymous: boolean, userStats: any) => {
    // 1. If they've explicitly seen the tutorial, don't show it
    if (typeof window !== 'undefined' && localStorage.getItem('seenTutorial')) {
      return false;
    }
    
    // 2. If they're logged in AND have stats with games played, they're experienced
    if (isLoggedIn && userStats && userStats.gamesPlayed > 0) {
      return false;
    }
    
    // 3. If they're logged in but have no stats or no games played, they might be new
    if (isLoggedIn && (!userStats || userStats.gamesPlayed === 0)) {
      return true;
    }
    
    // 4. If anonymous, show tutorial (current behavior)
    if (isAnonymous) {
      return true;
    }
    
    // Default to showing tutorial for edge cases
    return true;
  },
})); 