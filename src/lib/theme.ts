/** Claro, oscuro o automático (como el celu). Se guarda en este dispositivo. */
export type Theme = 'light' | 'dark' | 'auto'
const KEY = 'fierro:theme'
const listeners = new Set<() => void>()

export function getTheme(): Theme {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'light' || v === 'dark' ? v : 'auto'
  } catch {
    return 'auto'
  }
}

const systemDark = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches

export function applyTheme(t = getTheme()) {
  const dark = t === 'dark' || (t === 'auto' && systemDark())
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0D0D10' : '#F2F1EC')
}

export function setTheme(t: Theme) {
  try {
    localStorage.setItem(KEY, t)
  } catch {
    /* sin almacenamiento: dura hasta recargar */
  }
  applyTheme(t)
  listeners.forEach((f) => f())
}

export function setupTheme() {
  applyTheme()
  matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => getTheme() === 'auto' && applyTheme())
}

export function subscribeTheme(f: () => void) {
  listeners.add(f)
  return () => void listeners.delete(f)
}
