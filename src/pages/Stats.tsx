import React from 'react';
import { useAuthStore } from '../store/authStore';
import { Navigate } from 'react-router-dom';
import StatsPanel from '../components/StatsPanel';

export const Stats: React.FC = () => {
  const { uid, isAnonymous, authLoaded } = useAuthStore();
  if (!authLoaded) return <div className="p-8 text-center text-gray-400">Loading…</div>;
  if (!uid || isAnonymous) return <Navigate to="/" />;
  return <StatsPanel />;
};

export default Stats; 