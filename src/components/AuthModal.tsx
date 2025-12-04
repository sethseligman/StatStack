import React, { useState } from 'react';
import { signUpWithEmail, signInWithEmail } from '../core/firebase/auth';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const validateDisplayName = (name: string) => {
    if (!name.trim()) return 'Display name is required.';
    if (name.length > 30) return 'Display name must be under 30 characters.';
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
      } else {
        const displayNameError = validateDisplayName(displayName);
        if (displayNameError) {
          setError(displayNameError);
          setLoading(false);
          return;
        }
        await signUpWithEmail(email, password, displayName);
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-neutral-900 rounded-lg p-6 w-full max-w-xs shadow-lg">
        <div className="flex justify-center mb-4">
          <button
            className={`px-4 py-2 font-semibold rounded-l-lg border-r border-neutral-200 dark:border-neutral-700 ${mode === 'login' ? 'bg-blue-600 text-white' : 'bg-neutral-100 dark:bg-neutral-800 text-main dark:text-main-dark'}`}
            onClick={() => setMode('login')}
            disabled={loading}
          >
            Login
          </button>
          <button
            className={`px-4 py-2 font-semibold rounded-r-lg ${mode === 'register' ? 'bg-blue-600 text-white' : 'bg-neutral-100 dark:bg-neutral-800 text-main dark:text-main-dark'}`}
            onClick={() => setMode('register')}
            disabled={loading}
          >
            Register
          </button>
        </div>
        <h2 className="text-lg font-bold mb-4 text-center">
          {mode === 'login' ? 'Sign In' : 'Register'}
        </h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="border rounded px-3 py-2"
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="border rounded px-3 py-2"
            required
          />
          {mode === 'register' && (
            <input
              type="text"
              placeholder="Display Name"
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              className="border rounded px-3 py-2"
              required
              maxLength={30}
            />
          )}
          {error && <div className="text-red-500 text-sm text-center">{error}</div>}
          <button
            type="submit"
            className="bg-blue-600 text-white rounded px-3 py-2 font-semibold mt-2 disabled:opacity-60"
            disabled={loading}
          >
            {loading ? 'Loading...' : mode === 'login' ? 'Sign In' : 'Register'}
          </button>
        </form>
        <div className="mt-3 text-center text-sm">
          {mode === 'login' ? (
            <span>
              New here?{' '}
              <button className="text-blue-600 underline" onClick={() => setMode('register')}>Register</button>
            </span>
          ) : (
            <span>
              Already have an account?{' '}
              <button className="text-blue-600 underline" onClick={() => setMode('login')}>Sign In</button>
            </span>
          )}
        </div>
        <button className="mt-4 w-full text-center text-neutral-500 text-xs underline" onClick={onClose} disabled={loading}>
          Cancel
        </button>
      </div>
    </div>
  );
}; 