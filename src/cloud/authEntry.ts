// Lazy entry point so the Firebase SDK is only loaded when cloud is configured and the user taps sign-in.
import { isCloudConfigured } from './config';

export async function startGoogleSignIn(): Promise<boolean> {
  if (!isCloudConfigured()) return false;
  const { signInWithGoogle } = await import('./auth');
  return signInWithGoogle();
}
