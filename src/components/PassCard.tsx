import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { cn } from '../lib/cn'
import { daysLeft, fmtDate, isActive, isPaused, memberNo, planOf } from '../lib/gym'
import { passToken, passWindow } from '../lib/pass'
import { haptic } from '../lib/haptics'
import type { Account } from '../lib/types'
import { Bolt } from './Icons'
import { Qr } from './Qr'

/** Reloj de 1 s para el código que se renueva. */
function useSeconds() {
  const [t, setT] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setT(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])
  return t
}

/**
 * Pase de entrada estilo billetera: QR grande que se renueva cada 30 s (una captura no sirve),
 * brillo que lo recorre y, al tocarlo, se da vuelta y muestra tus datos.
 */
export function PassCard({ user, onFullscreen }: { user: Account; onFullscreen: () => void }) {
  const t = useSeconds()
  const [back, setBack] = useState(false)
  const active = isActive(user, t)
  const paused = isPaused(user, t)
  const left = daysLeft(user, t)
  const secs = 30 - Math.floor((t % 30_000) / 1000)
  const R = 9
  const C = 2 * Math.PI * R
  const plan = planOf(user.planId)

  return (
    <div className="mt-4 [perspective:1000px]">
      <motion.div
        className="relative h-[262px] cursor-pointer [transform-style:preserve-3d]"
        animate={{ rotateY: back ? 180 : 0 }}
        transition={{ type: 'spring', stiffness: 160, damping: 20 }}
        onClick={() => {
          haptic()
          setBack(!back)
        }}
        role="button"
        tabIndex={0}
        aria-label={back ? 'Ver el QR' : 'Ver los datos del pase'}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setBack(!back)}
      >
        {/* frente */}
        <div className={cn('absolute inset-0 overflow-hidden rounded-[30px] p-4 text-white [backface-visibility:hidden]', active ? 'bg-blue' : paused ? 'bg-ink' : 'bg-coral')}>
          <motion.span aria-hidden className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/25 to-transparent" animate={{ x: ['0%', '480%'] }} transition={{ duration: 2.6, repeat: Infinity, repeatDelay: 3.5, ease: 'easeInOut' }} />
          <div className="relative flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[14px] font-bold">
              <Bolt size={16} className="text-sun" />
              Fierro Gym
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/16 px-2.5 py-1 text-[12px] font-semibold">
              <motion.span className={cn('size-[7px] rounded-full', active ? 'bg-mint' : 'bg-sun')} animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.6, repeat: Infinity }} />
              {active ? (left === 0 ? 'Vence hoy' : left <= 3 ? `Vence en ${left} ${left === 1 ? 'día' : 'días'}` : 'Cuota al día') : paused ? `Pausada hasta el ${fmtDate(user.pause!.until)}` : 'Cuota vencida'}
            </span>
          </div>
          <div className="relative mt-3 flex items-center gap-4">
            <motion.button
              type="button"
              aria-label="Agrandar el QR"
              whileTap={{ scale: 0.95 }}
              onClick={(e) => {
                e.stopPropagation()
                haptic(12)
                onFullscreen()
              }}
              className="relative shrink-0 rounded-[22px] bg-[#fff] p-3 shadow-[0_10px_24px_-12px_rgba(0,0,0,.5)]"
            >
              <AnimatePresence mode="wait">
                <motion.div key={passWindow(t)} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                  <Qr text={`fierro://pase/${passToken(user.id, user.passKey ?? '', t)}`} size={140} />
                </motion.div>
              </AnimatePresence>
              {/* esquinas de lector */}
              {['top-1.5 left-1.5 border-t-[3px] border-l-[3px]', 'top-1.5 right-1.5 border-t-[3px] border-r-[3px]', 'bottom-1.5 left-1.5 border-b-[3px] border-l-[3px]', 'right-1.5 bottom-1.5 border-r-[3px] border-b-[3px]'].map((c) => (
                <span key={c} className={`absolute size-4 rounded-[4px] border-blue ${c}`} />
              ))}
            </motion.button>
            <div className="min-w-0">
              <span className="block text-[12px] font-medium opacity-75">Socio #{memberNo(user.id)}</span>
              <span className="display mt-1 block truncate text-[34px]">{user.name}</span>
              <span className="mt-1 block text-[13px] opacity-80">{plan.name}</span>
              <span className="mt-3 flex items-center gap-2 text-[12px] font-semibold opacity-90">
                <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
                  <circle cx="11" cy="11" r={R} fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="3" />
                  <circle cx="11" cy="11" r={R} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - secs / 30)} transform="rotate(-90 11 11)" style={{ transition: 'stroke-dashoffset 1s linear' }} />
                </svg>
                Se renueva en {secs} s
              </span>
            </div>
          </div>
          <p className="relative mt-3.5 text-[12px] opacity-70">Tocá el QR para agrandarlo · la tarjeta para darla vuelta</p>
        </div>

        {/* dorso */}
        <div className="absolute inset-0 overflow-hidden rounded-[30px] bg-ink p-5 text-white [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <div aria-hidden className="absolute -right-12 -bottom-14 size-[180px] rounded-full bg-blue" />
          <div aria-hidden className="absolute right-20 -bottom-16 size-[110px] rounded-full bg-coral" />
          <div className="relative flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[14px] font-bold">
              <Bolt size={16} className="text-sun" />
              Fierro Gym
            </span>
            <span className="font-mono text-[12px] opacity-60">#{memberNo(user.id)}</span>
          </div>
          <div className="display relative mt-4 text-[38px]">{user.name}</div>
          <dl className="relative mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
            {[
              ['Plan', plan.name],
              [active ? 'Vence' : 'Venció', fmtDate(user.dueAt)],
              ['Visitas', String(user.visits.length)],
              ['Socio desde', new Date(user.createdAt).toLocaleDateString('es-AR', { month: 'short', year: 'numeric' })],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="opacity-55">{k}</dt>
                <dd className="text-[16px] font-bold">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="relative mt-4 text-[12px] opacity-55">Tocá para volver al frente</p>
        </div>
      </motion.div>
    </div>
  )
}
