import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import StatsPanel from '../components/StatsPanel';
import { updateProfile, updateEmail } from 'firebase/auth';

const TABS = [
  { key: 'profile', label: '🧍 Profile Info' },
  { key: 'stats', label: '📈 Stats' },
];

export const Profile: React.FC = () => {
  const [tab, setTab] = useState<'profile' | 'stats'>('profile');
  const { user, displayName, email, isAnonymous } = useAuthStore();
  const [editName, setEditName] = useState(displayName || '');
  const [editEmail, setEditEmail] = useState(email || '');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Keep edit fields in sync with store
  useEffect(() => {
    setEditName(displayName || '');
    setEditEmail(email || '');
  }, [displayName, email]);

  // Profile update handlers (using firebase/auth helpers)
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(null);
    setError(null);
    try {
      // Only update if changed
      if (user) {
        if (editName !== displayName) {
          await updateProfile(user, { displayName: editName });
        }
        if (editEmail !== email) {
          await updateEmail(user, editEmail);
        }
        setSuccess('Profile updated!');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-2 py-8 sm:py-12">
      <div className="flex gap-2 mb-6 border-b border-neutral-200 dark:border-neutral-700">
        {TABS.map((t) => (
          <button
            key={t.key}
            className={`px-4 py-2 font-semibold text-sm border-b-2 transition-colors ${tab === t.key ? 'border-blue-600 text-blue-700 dark:text-blue-300' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-blue-600'}`}
            onClick={() => setTab(t.key as 'profile' | 'stats')}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'profile' && (
        <form className="space-y-6" onSubmit={handleSave}>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Display Name</label>
            <input
              type="text"
              className="w-full px-3 py-2 border rounded-lg bg-white dark:bg-neutral-900 text-gray-800 dark:text-gray-100"
              value={editName}
              onChange={e => setEditName(e.target.value)}
              disabled={isAnonymous || saving}
              maxLength={32}
              autoComplete="off"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
            <input
              type="email"
              className="w-full px-3 py-2 border rounded-lg bg-white dark:bg-neutral-900 text-gray-800 dark:text-gray-100"
              value={editEmail}
              onChange={e => setEditEmail(e.target.value)}
              disabled={isAnonymous || saving}
              autoComplete="off"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Avatar</label>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-neutral-200 dark:bg-neutral-800 flex items-center justify-center text-2xl text-gray-400">
                {/* Placeholder avatar */}
                <span role="img" aria-label="avatar">🧑</span>
              </div>
              <button
                type="button"
                className="px-2 py-1 text-xs rounded bg-neutral-100 dark:bg-neutral-800 text-gray-500 cursor-not-allowed"
                disabled
              >
                Upload (coming soon)
              </button>
            </div>
          </div>
          {isAnonymous && (
            <div className="text-sm text-blue-600 mt-2">Sign up to edit your profile and stats!</div>
          )}
          <div className="flex gap-2 items-center">
            <button
              type="submit"
              className="px-4 py-2 rounded bg-blue-600 text-white font-semibold text-sm disabled:opacity-60"
              disabled={isAnonymous || saving}
            >
              Save Changes
            </button>
            {saving && <span className="text-sm text-gray-400">Saving…</span>}
            {success && <span className="text-sm text-green-600">{success}</span>}
            {error && <span className="text-sm text-red-600">{error}</span>}
          </div>
        </form>
      )}
      {tab === 'stats' && (
        <div className="mt-4">
          <StatsPanel />
        </div>
      )}
    </div>
  );
};

export default Profile; 