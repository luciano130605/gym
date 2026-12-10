import type { Account } from './types'

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export interface RegisterInput {
  name: string
  email: string
  password: string
}

/** Errores por campo; vacío si está todo bien. */
export function validateRegister(v: RegisterInput, accounts: Pick<Account, 'email'>[]) {
  const e: Partial<Record<keyof RegisterInput, string>> = {}
  if (v.name.trim().length < 2) e.name = 'Poné tu nombre'
  if (!EMAIL_RE.test(v.email.trim())) e.email = 'Ese email no parece válido'
  else if (accounts.some((a) => a.email.toLowerCase() === v.email.trim().toLowerCase())) e.email = 'Ya hay una cuenta con ese email'
  if (v.password.length < 6) e.password = 'Usá al menos 6 caracteres'
  return e
}

export function passwordStrength(p: string): 0 | 1 | 2 | 3 {
  let s = 0
  if (p.length >= 8) s++
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++
  if (/\d/.test(p) || /[^A-Za-z0-9]/.test(p)) s++
  return Math.min(3, s) as 0 | 1 | 2 | 3
}

/**
 * Hash de la contraseña con SHA-256 y sal.
 * OJO: es una demo sin servidor; en producción el registro va contra un backend (bcrypt/argon2).
 */
export async function hashPassword(salt: string, password: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + password))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
export const newSalt = () => [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('')
