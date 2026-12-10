import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useRef, useState, type ReactNode } from 'react'
import { haptic } from '../lib/haptics'

const MAX = 110
const TRIGGER = 80

/** Tirar hacia abajo para actualizar: un rayo se va llenando y, al soltar, se carga. */
export function PullToRefresh({ onRefresh, children }: { onRefresh: () => Promise<void>; children: ReactNode }) {
  const y = useMotionValue(0)
  const start = useRef<number | null>(null)
  const [loading, setLoading] = useState(false)
  const armed = useRef(false)
  /** si arrastró, el toque al soltar no cuenta como click */
  const dragged = useRef(false)
  const fill = useTransform(y, [0, TRIGGER], [0, 1])
  const clip = useTransform(fill, (f) => `inset(${(1 - f) * 100}% 0 0 0)`)
  const rotate = useTransform(y, [0, MAX], [-30, 0])
  const scroller = () => document.getElementById('scroller')

  const begin = (clientY: number) => {
    if (loading || (scroller()?.scrollTop ?? 0) > 0) return
    start.current = clientY
    armed.current = false
    dragged.current = false
  }
  const move = (clientY: number) => {
    if (start.current === null) return
    const dy = Math.max(0, clientY - start.current)
    if (dy > 6) dragged.current = true
    const v = Math.min(MAX, dy * 0.5)
    y.set(v)
    if (v >= TRIGGER && !armed.current) {
      armed.current = true
      haptic(15)
    } else if (v < TRIGGER) armed.current = false
  }
  const end = async () => {
    if (start.current === null) return
    start.current = null
    if (y.get() >= TRIGGER) {
      setLoading(true)
      animate(y, 64, { type: 'spring', stiffness: 400, damping: 30 })
      await onRefresh()
      setLoading(false)
    }
    animate(y, 0, { type: 'spring', stiffness: 400, damping: 32 })
  }

  return (
    <div
      onTouchStart={(e) => begin(e.touches[0]!.clientY)}
      onTouchMove={(e) => move(e.touches[0]!.clientY)}
      onTouchEnd={end}
      onMouseDown={(e) => begin(e.clientY)}
      onMouseMove={(e) => e.buttons === 1 && move(e.clientY)}
      onMouseUp={end}
      onMouseLeave={end}
      onClickCapture={(e) => {
        if (dragged.current) {
          e.stopPropagation()
          e.preventDefault()
          dragged.current = false
        }
      }}
    >
      <motion.div style={{ height: y }} className="flex items-end justify-center overflow-hidden" aria-hidden={!loading}>
        <motion.div style={{ rotate }} className="relative mb-2 size-10">
          <svg viewBox="0 0 24 24" className="absolute inset-0 size-10 text-line" aria-hidden>
            <path fill="currentColor" d="M13 2 5 13.5h6L10 22l9-12.5h-6L13 2Z" />
          </svg>
          <motion.svg viewBox="0 0 24 24" className="absolute inset-0 size-10 text-blue" style={{ clipPath: clip }} animate={loading ? { scale: [1, 1.18, 1], color: ['#2D3BFF', '#FF5B3A', '#2D3BFF'] } : {}} transition={loading ? { duration: 0.6, repeat: Infinity } : {}} aria-hidden>
            <path fill="currentColor" d="M13 2 5 13.5h6L10 22l9-12.5h-6L13 2Z" />
          </motion.svg>
        </motion.div>
      </motion.div>
      {loading && <span className="sr-only" role="status">Actualizando</span>}
      {children}
    </div>
  )
}
