// Google sign-in: popup on desktop, redirect on mobile. Guest mode stays the default.
import { GoogleAuthProvider, getRedirectResult, onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut as fbSignOut, type User } from 'firebase/auth';
import { firebase } from './firebase';

const isMobile = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

export async function signInWithGoogle(): Promise<boolean> {
  const { auth } = firebase();
  const provider = new GoogleAuthProvider();
  try {
    if (isMobile()) {
      await signInWithRedirect(auth, provider);
      return false; // the page reloads; the redirect result is handled on start
    }
    await signInWithPopup(auth, provider);
    return true;
  } catch {
    return false;
  }
}

export async function completeRedirect(): Promise<void> {
  try {
    await getRedirectResult(firebase().auth);
  } catch {
    /* ignore — user cancelled */
  }
}

export const signOut = () => fbSignOut(firebase().auth);
export const watchAuth = (cb: (u: User | null) => void) => onAuthStateChanged(firebase().auth, cb);
