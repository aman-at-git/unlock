import type { Graph, LearnerState } from '@/types'
import { firebaseConfigured, getFirebase } from '@/lib/firebase'
import { log } from '@/lib/log'

/**
 * Persistence seam, scoped to one user.
 *
 * Firestore when we have a real account, localStorage otherwise. The rest of the
 * app only ever sees this interface, so a guest session and a signed-in session are
 * the same code path.
 */
export type Store = {
  uid: string
  backend: 'firebase' | 'local'
  loadGraph(): Promise<Graph | null>
  saveGraph(g: Graph): Promise<void>
  loadState(): Promise<LearnerState | null>
  saveState(s: LearnerState): Promise<void>
  clear(): Promise<void>
}

function localStore(uid: string): Store {
  const key = (k: string) => `unlock:${uid}:${k}`
  const read = <T>(k: string): T | null => {
    const raw = localStorage.getItem(key(k))
    return raw ? (JSON.parse(raw) as T) : null
  }

  return {
    uid,
    backend: 'local',
    async loadGraph() {
      return read<Graph>('graph')
    },
    async saveGraph(g) {
      localStorage.setItem(key('graph'), JSON.stringify(g))
    },
    async loadState() {
      return read<LearnerState>('state')
    },
    async saveState(s) {
      localStorage.setItem(key('state'), JSON.stringify(s))
    },
    async clear() {
      localStorage.removeItem(key('graph'))
      localStorage.removeItem(key('state'))
    },
  }
}

async function firestoreStore(uid: string): Promise<Store> {
  const { db } = await getFirebase()
  const { doc, getDoc, setDoc, deleteDoc } = await import('firebase/firestore')
  const ref = (name: string) => doc(db, 'users', uid, 'world', name)

  return {
    uid,
    backend: 'firebase',
    async loadGraph() {
      const snap = await getDoc(ref('graph'))
      return snap.exists() ? (snap.data() as Graph) : null
    },
    async saveGraph(g) {
      await setDoc(ref('graph'), g)
    },
    async loadState() {
      const snap = await getDoc(ref('state'))
      return snap.exists() ? (snap.data() as LearnerState) : null
    },
    async saveState(s) {
      await setDoc(ref('state'), s)
    },
    async clear() {
      await deleteDoc(ref('graph'))
      await deleteDoc(ref('state'))
    },
  }
}

export async function getStore(uid: string): Promise<Store> {
  if (!firebaseConfigured || uid === 'guest') return localStore(uid)
  try {
    return await firestoreStore(uid)
  } catch (e) {
    log.warn('Firestore unavailable, using localStorage', e)
    return localStore(uid)
  }
}
