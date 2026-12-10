import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useToast } from '../components/Toast'
import { ApiError, api, errorText, getToken, setToken } from '../lib/api'
import type { Account, AppState, GymClass } from '../lib/types'
import { reducer, type Action } from './reducer'

/** La última cuenta que mandó el back: se muestra al toque y sirve sin señal (el pase anda offline). */
const CACHE = 'fierro:me:v2'
const readCache = (): Account | null => {
  try {
    return getToken() ? (JSON.parse(localStorage.getItem(CACHE) ?? 'null') as Account | null) : null
  } catch {
    return null
  }
}
const writeCache = (a: Account | null) => {
  try {
    if (a) localStorage.setItem(CACHE, JSON.stringify(a))
    else localStorage.removeItem(CACHE)
  } catch {
    /* sin espacio */
  }
}

/** Aplica una acción a la cuenta con la misma lógica que el back (para que el cambio se vea enseguida). */
const local = (acc: Account, a: Action): Account => {
  const s: AppState = { accounts: [acc], sessionId: acc.id, members: [], reminded: [], lastCheckIn: null }
  return reducer(s, a).accounts[0] ?? acc
}

/** Lo que viaja al back: solo lo que el socio elige. La hora, los montos y el cupo los pone el servidor. */
function toServer(a: Action): unknown | null {
  switch (a.type) {
    case 'class/book':
      return { type: a.type, id: a.id }
    case 'fee/pay':
      return a.method === 'card' || a.method === 'mp' ? { type: a.type, method: a.method, ...(a.last4 ? { last4: a.last4 } : {}) } : null
    case 'fee/request':
      return { type: a.type, method: a.method, ...(a.proof ? { proof: a.proof } : {}), ...(a.code ? { code: a.code } : {}) }
    case 'member/pause':
      return { type: a.type, days: a.days }
    case 'member/cancel':
      return { type: a.type, reason: a.reason }
    case 'member/resume':
      return { type: a.type }
    case 'demo/due':
      return { type: a.type, days: a.days }
    case 'profile/update':
      return { type: a.type, patch: JSON.parse(JSON.stringify(a.patch)) }
    case 'class/cancel':
    case 'class/waitlist':
    case 'fee/cancel':
    case 'plan/set':
    case 'goal/set':
    case 'ref/share':
    case 'member/reactivate':
      return a
    default:
      return null // acciones que no son del socio
  }
}

interface Store {
  dispatch: (a: Action) => void
  user: Account | null
  /** clases con el cupo real que manda el back (null hasta que llega) */
  classes: GymClass[] | null
  now: number
  refresh: () => Promise<void>
  signIn: (token: string, account: Account) => void
  signOut: () => void
}
const Ctx = createContext<Store | null>(null)

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  const [user, setUser] = useState<Account | null>(readCache)
  const [classes, setClasses] = useState<GymClass[] | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const userRef = useRef(user)
  userRef.current = user
  const queue = useRef(Promise.resolve())

  const put = useCallback((a: Account | null) => {
    setUser(a)
    writeCache(a)
  }, [])

  const signOut = useCallback(() => {
    setToken(null)
    put(null)
    setClasses(null)
  }, [put])

  const refresh = useCallback(async () => {
    if (!getToken()) return
    setNow(Date.now())
    try {
      const [me, cls] = await Promise.all([api.me(), api.classes()])
      put(me)
      setClasses(cls)
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 404)) {
        signOut()
        toast(errorText(e))
      }
      // sin conexión: seguimos con lo guardado
    }
  }, [put, signOut, toast])

  // al abrir, cada 30 s y al volver a la app
  useEffect(() => {
    void refresh()
    const id = window.setInterval(() => setNow(Date.now()), 30_000)
    const onFocus = () => document.visibilityState === 'visible' && void refresh()
    document.addEventListener('visibilitychange', onFocus)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onFocus)
    }
  }, [refresh])

  const dispatch = useCallback(
    (a: Action) => {
      if (a.type === 'auth/logout') return signOut()
      const before = userRef.current
      if (!before) return
      const body = toServer(a)
      if (!body) return
      put(local(before, a))
      // en fila, para que dos toques seguidos no se pisen
      queue.current = queue.current.then(async () => {
        try {
          put(await api.action(body))
          if (a.type.startsWith('class/')) setClasses(await api.classes().catch(() => null))
        } catch (e) {
          put(before)
          toast(errorText(e))
          if (e instanceof ApiError && e.status === 401) signOut()
        }
      })
    },
    [put, signOut, toast],
  )

  const signIn = useCallback(
    (token: string, account: Account) => {
      setToken(token)
      put(account)
      void api.classes().then(setClasses, () => null)
    },
    [put],
  )

  const value = useMemo(() => ({ dispatch, user, classes, now, refresh, signIn, signOut }), [dispatch, user, classes, now, refresh, signIn, signOut])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore fuera de AppStoreProvider')
  return s
}
