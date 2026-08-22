import { useCallback, useEffect, useState } from 'react'
import { firebaseConfigured, getFirebase } from '@/lib/firebase'

export type AppUser = {
  uid: string
  name: string | null
  email: string | null
  photo: string | null
  kind: 'google' | 'anon' | 'guest'
}

const GUEST_KEY = 'unlock:guest'

const guestUser = (): AppUser => ({
  uid: 'guest',
  name: null,
  email: null,
  photo: null,
  kind: 'guest',
})

/**
 * Sign-in, with a guest path that always works.
 *
 * Firebase Auth has to be switched on in the console before Google or anonymous
 * sign-in will do anything — there is no free API for it. Rather than block the
 * whole product on that click, a failed sign-in silently becomes a local guest
 * session backed by localStorage. Same app, state just doesn't follow you between
 * devices.
 */
export function useAuth() {
  const [user, setUser] = useState<AppUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    let unsubscribe: (() => void) | undefined

    // A guest session survives reload without any backend.
    if (localStorage.getItem(GUEST_KEY)) {
      setUser(guestUser())
      setLoading(false)
      return
    }

    if (!firebaseConfigured) {
      setLoading(false)
      return
    }

    void (async () => {
      try {
        const { auth } = await getFirebase()
        const { onAuthStateChanged } = await import('firebase/auth')
        unsubscribe = onAuthStateChanged(auth, (u) => {
          if (!alive) return
          setUser(
            u
              ? {
                  uid: u.uid,
                  name: u.displayName,
                  email: u.email,
                  photo: u.photoURL,
                  kind: u.isAnonymous ? 'anon' : 'google',
                }
              : null,
          )
          setLoading(false)
        })
      } catch {
        // Firebase failed to initialise (bad config, offline) — the landing page's
        // guest path still works, so just stop showing the splash.
        if (alive) setLoading(false)
      }
    })()

    return () => {
      alive = false
      unsubscribe?.()
    }
  }, [])

  const signInGoogle = useCallback(async () => {
    setError(null)
    try {
      const { auth } = await getFirebase()
      const { GoogleAuthProvider, signInWithPopup } = await import('firebase/auth')
      await signInWithPopup(auth, new GoogleAuthProvider())
    } catch (e) {
      const msg = String(e)
      // The console toggle hasn't been flipped — say so plainly rather than failing silently.
      setError(
        msg.includes('configuration-not-found') || msg.includes('operation-not-allowed')
          ? 'Google sign-in isn’t switched on for this project yet. Continue as guest for now.'
          : msg.includes('popup-closed') || msg.includes('cancelled-popup')
            ? 'Sign-in was cancelled.'
            : 'Sign-in failed. Continue as guest for now.',
      )
    }
  }, [])

  const continueAsGuest = useCallback(async () => {
    setError(null)
    // Prefer a real anonymous account so progress can sync; fall back to local.
    if (firebaseConfigured) {
      try {
        const { auth } = await getFirebase()
        const { signInAnonymously } = await import('firebase/auth')
        await signInAnonymously(auth)
        return
      } catch {
        /* auth not enabled — local guest below */
      }
    }
    localStorage.setItem(GUEST_KEY, '1')
    setUser(guestUser())
  }, [])

  const signOut = useCallback(async () => {
    localStorage.removeItem(GUEST_KEY)
    setUser(null)
    if (!firebaseConfigured) return
    try {
      const { auth } = await getFirebase()
      const { signOut: fbSignOut } = await import('firebase/auth')
      await fbSignOut(auth)
    } catch {
      /* nothing to sign out of */
    }
  }, [])

  return { user, loading, error, signInGoogle, continueAsGuest, signOut }
}
