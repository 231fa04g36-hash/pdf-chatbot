import api from './api';
import { auth, googleProvider, signInWithPopup, signOut } from './firebase';
import { isMockEnabled, delay } from './mocks/mockConfig';
import { mockUser, mockLinkSession } from './mocks/mockAuth';

export const signInWithGoogle = async (triggerError = false) => {
  if (isMockEnabled()) {
    await delay(500);
    if (triggerError) {
      throw new Error('Firebase Auth error: Popup blocked by browser settings');
    }
    return mockUser;
  }

  // Real Firebase sign-in with popup
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
};

export const signOutUser = async () => {
  if (isMockEnabled()) {
    await delay(200);
    return;
  }

  await signOut(auth);
};

export const linkSession = async (sessionId, googleUid) => {
  if (isMockEnabled()) {
    await delay(200);
    return mockLinkSession();
  }

  return api.post('/auth/link-session', {
    session_id: sessionId,
    google_uid: googleUid,
  });
};
