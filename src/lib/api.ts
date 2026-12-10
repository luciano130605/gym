/** Cliente de la API (gym-back). La sesión se guarda en este celu. */
import type { Account, GymClass, PlanId } from './types'

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'https://api.gym.lucianodelapena.com'

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(code)
  }
}

const TOKEN = 'fierro:token'
export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN)
  } catch {
    return null
  }
}
export const setToken = (t: string | null) => {
  try {
    if (t) localStorage.setItem(TOKEN, t)
    else localStorage.removeItem(TOKEN)
  } catch {
    /* sin almacenamiento */
  }
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = getToken()
  let res: Response
  try {
    res = await fetch(API_URL + path, {
      method,
      headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'offline')
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string }
  if (!res.ok) throw new ApiError(res.status, data.error ?? 'server')
  return data as T
}

type Session = { token: string; account: Account }

export const api = {
  register: (b: { name: string; email: string; password: string; planId: PlanId; ref?: string }) => call<Session>('POST', '/auth/register', b),
  login: (email: string, password: string) => call<Session>('POST', '/auth/login', { email, password }),
  me: () => call<Account>('GET', '/me'),
  classes: () => call<GymClass[]>('GET', '/classes'),
  action: (action: unknown) => call<Account>('POST', '/me/actions', { action }),
  password: (current: string, next: string) => call<{ ok: true }>('POST', '/me/password', { current, next }),
  deleteMe: (password: string) => call<{ ok: true }>('DELETE', '/me', { password }),
}

/** Mensaje para mostrarle al socio. */
export function errorText(e: unknown) {
  const code = e instanceof ApiError ? e.code : 'server'
  return (
    {
      offline: 'Sin conexión. Probá de nuevo en un rato',
      bad_credentials: 'Email o contraseña incorrectos',
      email_taken: 'Ya hay una cuenta con ese email',
      class_full: 'Se llenó la clase',
      class_unavailable: 'Esa clase ya no se puede reservar',
      unauthorized: 'Tu sesión venció, ingresá de nuevo',
      demo_disabled: 'Esto no está disponible',
    }[code] ?? 'Algo salió mal, probá de nuevo'
  )
}
