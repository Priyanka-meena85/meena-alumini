"use client";

import { FirebaseApp, getApps, initializeApp } from "firebase/app";
import {
  Auth,
  GoogleAuthProvider,
  UserCredential,
  createUserWithEmailAndPassword,
  getAuth,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "firebase/auth";

export interface FirebasePublicConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
}

export function getFirebasePublicConfig(): FirebasePublicConfig | null {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() || "";
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() || "";
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() || "";
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim() || "";

  if (!apiKey || !authDomain || !projectId || !appId) {
    return null;
  }

  return {
    apiKey,
    authDomain,
    projectId,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() || undefined,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() || undefined,
    appId,
  };
}

export function isFirebaseConfigured(): boolean {
  return getFirebasePublicConfig() !== null;
}

function getFirebaseApp(): FirebaseApp {
  const existing = getApps();
  if (existing.length > 0) return existing[0];
  const cfg = getFirebasePublicConfig();
  if (!cfg) {
    throw new Error(
      "Firebase Authentication is not configured yet. Add NEXT_PUBLIC_FIREBASE_* keys to .env.local."
    );
  }
  return initializeApp(cfg);
}

export function getFirebaseClientAuth(): Auth {
  return getAuth(getFirebaseApp());
}

export function formatFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || "";
  switch (code) {
    case "auth/popup-closed-by-user":
      return "Google sign-in popup was closed before completion.";
    case "auth/popup-blocked":
      return "Browser blocked the Google sign-in popup. Allow popups for this site and retry.";
    case "auth/email-already-in-use":
      return "This email address is already registered. Please sign in instead.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Invalid email or password. Please check your credentials.";
    case "auth/weak-password":
      return "Password is too weak. Use at least 6 characters.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/too-many-requests":
      return "Too many failed attempts. Wait a moment or reset your password.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized in Firebase Console → Authentication → Settings → Authorized domains.";
    case "auth/configuration-not-found":
      return "Firebase Authentication is not enabled yet for project 'meena-community'. Open Firebase Console → Authentication → click 'Get started' and enable Google & Email/Password providers.";
    case "auth/internal-error":
      return "Google authentication encountered an internal error. Verify Firebase Auth providers and authorized domains in Firebase Console and try again.";
    default:
      return (err as { message?: string })?.message || "Authentication failed. Please try again.";
  }
}

export async function signInWithGoogleGmail(): Promise<{
  idToken: string;
  email: string;
  displayName: string;
  uid: string;
}> {
  const auth = getFirebaseClientAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const cred: UserCredential = await signInWithPopup(auth, provider);
  const idToken = await cred.user.getIdToken(true);
  return {
    idToken,
    email: cred.user.email || "",
    displayName: cred.user.displayName || cred.user.email?.split("@")[0] || "ECA Member",
    uid: cred.user.uid,
  };
}

export async function signUpWithFirebaseEmail(
  email: string,
  password: string,
  fullName: string
): Promise<{ idToken: string; uid: string }> {
  const auth = getFirebaseClientAuth();
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (fullName.trim()) {
    await updateProfile(cred.user, { displayName: fullName.trim() });
  }
  const idToken = await cred.user.getIdToken(true);
  return { idToken, uid: cred.user.uid };
}

export async function signInWithFirebaseEmail(
  email: string,
  password: string
): Promise<{ idToken: string; uid: string }> {
  const auth = getFirebaseClientAuth();
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  const idToken = await cred.user.getIdToken(true);
  return { idToken, uid: cred.user.uid };
}

export async function sendFirebaseResetEmail(email: string): Promise<void> {
  const auth = getFirebaseClientAuth();
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutFirebaseClient(): Promise<void> {
  if (!isFirebaseConfigured()) return;
  try {
    const auth = getFirebaseClientAuth();
    await signOut(auth);
  } catch {
    // Ignore client signOut cleanup failures
  }
}
