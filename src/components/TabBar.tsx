import { AnimatePresence, motion } from 'motion/react'
import { cn } from '../lib/cn'
import { haptic } from '../lib/haptics'
import type { TabId } from '../lib/types'
import { Cal, Card, Home, Me } from './Icons'

const TABS: { id: TabId; label: string; Icon: typeof Home }[] = [
  { id: 'home', label: 'Inicio', Icon: Home },
  { id: 'classes', label: 'Clases', Icon: Cal },
  { id: 'fee', label: 'Cuota', Icon: Card },
  { id: 'profile', label: 'Perfil', Icon: Me },
]

/** Barra negra flotante: la pestaña activa se estira en azul y muestra su nombre. */
export function TabBar({ tab, onChange }: { tab: TabId; onChange: (t: TabId) => void }) {
  return (
    <nav aria-label="Secciones" className="absolute right-4 bottom-[calc(var(--sb)+22px)] left-4 z-30 flex h-[66px] items-center justify-around rounded-[24px] bg-ink px-2 shadow-[0_18px_30px_-14px_rgba(0,0,0,.5)]">
      {TABS.map(({ id, label, Icon }) => {
        const on = id === tab
        return (
          <button
            key={id}
            type="button"
            aria-label={label}
            aria-current={on ? 'page' : undefined}
            onClick={() => {
              if (!on) haptic()
              onChange(id)
            }}
            className={cn('relative flex h-12 min-w-12 items-center justify-center gap-2 rounded-[16px] px-3 text-[14px] font-semibold', on ? 'text-white' : 'text-[#8D8C95]')}
          >
            {on && <motion.span layoutId="tab" className="absolute inset-0 rounded-[16px] bg-blue" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
            <Icon size={on ? 20 : 22} className="relative" />
            <AnimatePresence initial={false}>
              {on && (
                <motion.span className="relative overflow-hidden whitespace-nowrap" initial={{ width: 0, opacity: 0 }} animate={{ width: 'auto', opacity: 1 }} exit={{ width: 0, opacity: 0 }}>
                  {label}
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        )
      })}
    </nav>
  )
}
