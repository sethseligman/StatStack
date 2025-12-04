import React, { useEffect, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { useAuthStore } from './store/authStore';
import { onAuthStateChanged, signInAnonymously } from './core/firebase/auth';
import './index.css';

// Dynamic imports for better code splitting
const LobbyPage = lazy(() => import('./pages/LobbyPage').then(module => ({ default: module.LobbyPage })));
const GameShell = lazy(() => import('./pages/GameShell').then(module => ({ default: module.GameShell })));
const LeaderboardPage = lazy(() => import('./pages/Leaderboard').then(module => ({ default: module.LeaderboardPage })));
const Admin = lazy(() => import('./pages/Admin').then(module => ({ default: module.Admin })));
const TestEffects = lazy(() => import('./pages/TestEffects').then(module => ({ default: module.TestEffects })));
const Stats = lazy(() => import('./pages/Stats').then(module => ({ default: module.default })));
const Profile = lazy(() => import('./pages/Profile').then(module => ({ default: module.default })));

const Loading = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
  </div>
);

const ProtectedStatsRoute: React.FC = () => {
  const { uid, isAnonymous, authLoaded } = useAuthStore();
  console.log('ProtectedStatsRoute:', { uid, isAnonymous, authLoaded });
  if (!authLoaded) return <Loading />;
  if (!uid || isAnonymous) {
    return <Navigate to="/" replace />;
  }
  return <Stats />;
};

const App: React.FC = () => {
  useEffect(() => {
    const unsubscribe = onAuthStateChanged((user) => {
      useAuthStore.getState().setUser(user);
      // Only sign in anonymously if there is NO user after Firebase has loaded
      if (!user && window.location.pathname === '/') {
        signInAnonymously().catch((error) => {
          console.error("❌ Anonymous sign-in failed:", error);
        });
      }
    });
    return () => unsubscribe();
  }, []);

  return (
    <Router>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<LobbyPage />} />
            <Route path="/game/qb-wins" element={<GameShell />} />
            <Route path="/game/nba-points" element={<GameShell />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/test-effects" element={<TestEffects />} />
            <Route path="/stats" element={<ProtectedStatsRoute />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </Router>
  );
};

export default App; 