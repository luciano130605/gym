import { AnimatePresence, motion } from 'motion/react'
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'

const Ctx = createContext<(t: string) => void>(() => {})
export const useToast = () => useContext(Ctx)

/** Un solo aviso a la vez: uno nuevo reemplaza al anterior. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<{ id: number; text: string } | null>(null)
  const t = useRef<number | undefined>(undefined)
  const show = useCallback((text: string) => {
    window.clearTimeout(t.current)
    setMsg({ id: Date.now(), text })
    t.current = window.setTimeout(() => setMsg(null), 2200)
  }, [])
  return (
    <Ctx.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none absolute inset-x-0 top-[calc(var(--st)+12px)] z-[60] flex justify-center">
        <AnimatePresence mode="popLayout">
          {msg && (
            <motion.div key={msg.id} initial={{ y: -20, opacity: 0, scale: 0.95 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -16, opacity: 0 }} className="rounded-full bg-ink px-4 py-2.5 text-[14px] font-semibold text-white shadow-lg">
              {msg.text}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}
