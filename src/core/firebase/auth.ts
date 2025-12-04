import { auth } from '../../firebase';
import {
  signInAnonymously as fbSignInAnonymously,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  onAuthStateChanged as fbOnAuthStateChanged,
  updateProfile,
  User,
} from 'firebase/auth';
import { createUserDocIfNeeded } from './users';

export function signInAnonymously() {
  return fbSignInAnonymously(auth);
}

export async function signUpWithEmailAndDisplayName(email: string, password: string, displayName: string) {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  if (userCredential.user) {
    await updateProfile(userCredential.user, { displayName });
    // Create Firestore user doc if needed
    try {
      await createUserDocIfNeeded(userCredential.user.uid, {
        uid: userCredential.user.uid,
        email: userCredential.user.email,
        displayName: userCredential.user.displayName,
        authProvider: 'email',
      });
    } catch (err) {
      // Already handled in createUserDocIfNeeded, but catch just in case
      console.warn('[Auth] Firestore user doc creation failed:', err);
    }
  }
  return userCredential;
}

export async function signUpWithEmail(email: string, password: string, displayName?: string) {
  if (displayName) {
    return signUpWithEmailAndDisplayName(email, password, displayName);
  }
  return createUserWithEmailAndPassword(auth, email, password);
}

export function signInWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email, password);
}

export function signOut() {
  return fbSignOut(auth);
}

export function onAuthStateChanged(callback: (user: User | null) => void) {
  return fbOnAuthStateChanged(auth, callback);
} 