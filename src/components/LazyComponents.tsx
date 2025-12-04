import { lazy } from 'react';

// Dynamic imports for heavy components
export const LazyGameOver = lazy(() => import('./GameOver').then(module => ({ default: module.GameOver })));
export const LazyLeaderboardModal = lazy(() => import('./LeaderboardModal').then(module => ({ default: module.LeaderboardModal })));
export const LazyGameIntroModal = lazy(() => import('./GameIntroModal').then(module => ({ default: module.GameIntroModal })));
export const LazySpecialEffects = lazy(() => import('./SpecialEffects').then(module => ({ default: module.SpecialEffects })));
export const LazyHalftimeEffect = lazy(() => import('./HalftimeEffect').then(module => ({ default: module.HalftimeEffect })));
export const LazyHelpMenu = lazy(() => import('./HelpMenu').then(module => ({ default: module.HelpMenu })));
export const LazyHelpPenaltyEffect = lazy(() => import('./HelpPenaltyEffect').then(module => ({ default: module.HelpPenaltyEffect })));
export const LazyTutorialOverlay = lazy(() => import('./TutorialOverlay').then(module => ({ default: module.TutorialOverlay })));
export const LazyScoreDisplay = lazy(() => import('./ScoreDisplay').then(module => ({ default: module.default })));
export const LazyFlipNumber = lazy(() => import('./FlipNumber').then(module => ({ default: module.FlipNumber })));
export const LazyQwertyKeyboard = lazy(() => import('./QwertyKeyboard').then(module => ({ default: module.QwertyKeyboard })));
export const LazyAnimatedInfoButton = lazy(() => import('./AnimatedInfoButton').then(module => ({ default: module.AnimatedInfoButton }))); 