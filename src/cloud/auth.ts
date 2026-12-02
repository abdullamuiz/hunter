// Google sign-in: popup everywhere, redirect only as a fallback when the popup is blocked.
// Redirect sign-in breaks on browsers that block third-party storage (Safari, new Chrome) when the
// app (web.app) and authDomain (firebaseapp.com) differ: the result is lost and onboarding loops.
// Popup is Firebase's documented fix. Guest mode stays the default.
import { GoogleAuthProvider, getRedirectResult, onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut as fbSignOut, type User } from 'firebase/auth';
import { firebase } from './firebase';

/** Set before a redirect so the app can resume onboarding after the page reloads. */
export const REDIRECT_FLAG = 'hp-auth-redirect';

export async function signInWithGoogle(): Promise<boolean> {
  const { auth } = firebase();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await signInWithPopup(auth, provider);
    return true;
  } catch (e) {
    const code = (e as { code?: string }).code ?? '';
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      try {
        sessionStorage.setItem(REDIRECT_FLAG, '1');
        await signInWithRedirect(auth, provider);
      } catch {
        /* fall through */
      }
    }
    return false;
  }
}

export async function completeRedirect(): Promise<void> {
  try {
    await getRedirectResult(firebase().auth);
  } catch {
    /* ignore — user cancelled */
  } finally {
    sessionStorage.removeItem(REDIRECT_FLAG);
  }
}

export const signOut = () => fbSignOut(firebase().auth);
export const watchAuth = (cb: (u: User | null) => void) => onAuthStateChanged(firebase().auth, cb);
