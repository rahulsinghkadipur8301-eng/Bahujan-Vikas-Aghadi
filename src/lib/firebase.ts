import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json' with { type: 'json' };

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

/**
 * Signs in the member via Google popup and returns a fresh Firebase ID token
 * kept strictly in JavaScript memory (never written to localStorage).
 */
export async function signInMemberWithGoogle(): Promise<{
  uid: string;
  email: string;
  displayName: string;
  idToken: string;
}> {
  const credential = await signInWithPopup(auth, googleAuthProvider);
  const idToken = await credential.user.getIdToken(true);
  return {
    uid: credential.user.uid,
    email: credential.user.email || '',
    displayName: credential.user.displayName || '',
    idToken
  };
}

export async function signOutMemberSession(): Promise<void> {
  await signOut(auth);
}
