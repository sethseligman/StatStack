import { create } from 'zustand';
import { User } from 'firebase/auth';

interface AuthState {
  user: User | null;
  uid: string | null;
  displayName?: string | null;
  email?: string | null;
  isLoggedIn: boolean;
  isAnonymous: boolean;
  authLoaded: boolean;
  authModalOpen: boolean;
  setUser: (user: User | null) => void;
  setAuthLoaded: (loaded: boolean) => void;
  setAuthModalOpen: (open: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  uid: null,
  displayName: undefined,
  email: undefined,
  isLoggedIn: false,
  isAnonymous: false,
  authLoaded: false,
  authModalOpen: false,
  setUser: (user) => {
    if (user) {
      set({
        user,
        uid: user.uid,
        displayName: user.displayName ?? null,
        email: user.email ?? null,
        isLoggedIn: !user.isAnonymous,
        isAnonymous: !!user.isAnonymous,
        authLoaded: true,
      });
    } else {
      set({
        user: null,
        uid: null,
        displayName: null,
        email: null,
        isLoggedIn: false,
        isAnonymous: true,
        authLoaded: true,
      });
    }
  },
  setAuthLoaded: (loaded) => set({ authLoaded: loaded }),
  setAuthModalOpen: (open) => set({ authModalOpen: open }),
}));

if (import.meta.env.DEV) {
  // @ts-ignore
  window.__AUTH_STORE__ = useAuthStore;
}

declare global {
  interface ImportMeta {
    env: {
      DEV: boolean;
      [key: string]: any;
    };
  }
} 