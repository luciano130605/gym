import { useSyncExternalStore } from 'react'
import { canPrompt, isIos, isStandalone, promptInstall, subscribeInstall } from '../lib/pwa'

/** Estado de "Instalar la app": si ya está instalada, si el navegador la puede instalar o si es iPhone (a mano). */
export function useInstall() {
  const ready = useSyncExternalStore(subscribeInstall, canPrompt, () => false)
  const installed = isStandalone()
  return { installed, ready, ios: isIos() && !installed, install: promptInstall }
}
