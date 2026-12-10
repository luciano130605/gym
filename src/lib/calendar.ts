import { classIcs } from './gym'
import type { GymClass } from './types'

/** Descarga el .ics: el celu lo abre con el calendario y lo agrega con el aviso 1 h antes. */
export function addToCalendar(c: GymClass) {
  try {
    const blob = new Blob([classIcs(c)], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `fierro-${c.name.toLowerCase()}-${new Date(c.start).getDate()}.ics`
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 2000)
    return true
  } catch {
    return false
  }
}
