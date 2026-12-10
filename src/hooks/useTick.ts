import { useEffect, useState } from 'react'

/** Hora actual que se actualiza cada `ms` (por defecto 1 s). */
export function useTick(ms = 1000) {
  const [t, setT] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setT(Date.now()), ms)
    return () => window.clearInterval(id)
  }, [ms])
  return t
}
