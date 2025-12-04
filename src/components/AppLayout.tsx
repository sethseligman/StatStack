import React from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useGameStore } from '../store/gameStore';
import { useAuthStore } from '../store/authStore';
import { AuthModal } from './AuthModal';

export const AppLayout: React.FC = () => {
  const navigate = useNavigate();
  const { initializeGameSession } = useGameStore();
  const { displayName, isLoggedIn, isAnonymous, authModalOpen, setAuthModalOpen } = useAuthStore();

  const handleLogoClick = (e: React.MouseEvent) => {
    e.preventDefault();
    initializeGameSession('qb-wins', 'daily');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-900 text-gray-800 dark:text-gray-200">
      {/* Brand Header */}
      <header className="bg-white dark:bg-black border-b border-neutral-200 dark:border-neutral-800">
        <div className="max-w-4xl mx-auto px-6 py-2 flex items-center justify-between">
          <a 
            href="/"
            onClick={handleLogoClick}
            className="flex items-center gap-2 group"
          >
            <img src="/logo.svg" alt="StatStack Logo" className="w-6 h-6" />
            <span className="text-xl font-serif font-semibold tracking-tight text-chalk-green group-hover:text-chalk-green/80 transition-colors">
              StatStack
            </span>
          </a>
          <div className="flex items-center gap-4">
            <Link
              to="/leaderboard"
              className="text-sm text-gray-600 dark:text-gray-400 font-sans hover:text-main dark:hover:text-main-dark transition-colors flex items-center gap-2"
            >
              <span>🏆</span>
              <span>Leaderboard</span>
            </Link>
            <div className="ml-2 flex items-center gap-2">
              {isLoggedIn && !isAnonymous ? (
                <Link to="/profile" className="flex items-center gap-2 group">
                  <span className="inline-block w-7 h-7 rounded-full bg-blue-200 text-blue-800 font-bold flex items-center justify-center text-base">
                    {displayName?.[0]?.toUpperCase() || 'U'}
                  </span>
                  <span className="hidden sm:inline-block max-w-[100px] truncate group-hover:underline">{displayName || 'User'}</span>
                </Link>
              ) : (
                <button
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow transition-colors"
                  onClick={() => setAuthModalOpen(true)}
                >
                  <span className="hidden sm:inline-block">Sign In / Register</span>
                  <span className="sm:hidden">🔑</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative">
        <Outlet />
      </main>
      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}; 