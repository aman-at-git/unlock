import type { Auth } from 'firebase/auth'
import type { Firestore } from 'firebase/firestore'

const cfg = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
} as Record<string, string | undefined>

export const firebaseConfigured = Boolean(cfg.apiKey && cfg.projectId && cfg.appId)

let cached: Promise<{ auth: Auth; db: Firestore }> | null = null

/**
 * Lazily boots Firebase so the landing page doesn't pay for the SDK.
 *
 * Everything downstream must tolerate this rejecting: until someone clicks
 * "Get started" under Authentication in the console, sign-in fails with
 * CONFIGURATION_NOT_FOUND and the app runs in guest mode on localStorage.
 */
export function getFirebase() {
  if (!firebaseConfigured) return Promise.reject(new Error('firebase not configured'))
  if (!cached) {
    cached = (async () => {
      const { initializeApp } = await import('firebase/app')
      const { getAuth } = await import('firebase/auth')
      const { getFirestore } = await import('firebase/firestore')
      const app = initializeApp(cfg as Required<typeof cfg>)
      return { auth: getAuth(app), db: getFirestore(app) }
    })()
  }
  return cached
}
