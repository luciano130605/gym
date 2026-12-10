import { animate as anime, stagger } from 'animejs'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '../lib/cn'
import { inviteLink } from '../lib/invite'
import { HOURS, MONTHS, hhmm, hoursFor, monthGrid, monthVisits, openStatus, weekDays } from '../lib/gym'
import { haptic } from '../lib/haptics'
import type { Account } from '../lib/types'
import { useStore } from '../store/AppStore'
import { AnimatedNumber } from './AnimatedNumber'
import { Back, Check, Chevron } from './Icons'
import { useToast } from './Toast'

const DAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

/** Qué días fuiste esta semana: un tilde por día, sin metas. */
export function WeekVisits({ user, now }: { user: Account; now: number }) {
  const week = weekDays(user.visits, now)
  const today = (new Date(now).getDay() + 6) % 7
  const count = week.filter(Boolean).length
  return (
    <section className="mt-3 rounded-[26px] bg-white p-4">
      <div className="flex items-baseline justify-between">
        <b className="text-[15px]">Esta semana fuiste</b>
        <span className="display text-[26px] text-coral">
          <AnimatedNumber value={count} /> <span className="text-[16px] text-ink">{count === 1 ? 'día' : 'días'}</span>
        </span>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1.5">
        {week.map((on, i) => (
          <div key={i} className="flex flex-col items-center gap-1.5">
            <motion.span
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: i * 0.05, type: 'spring', stiffness: 400, damping: 18 }}
              className={cn('grid aspect-square w-full place-items-center rounded-[12px]', on ? 'bg-coral text-white' : i === today ? 'border-2 border-dashed border-coral' : i > today ? 'bg-bone' : 'bg-line')}
            >
              {on && <Check size={16} />}
            </motion.span>
            <span className={cn('cap', i === today && 'font-bold text-ink')}>{DAYS[i]}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

/** Calendario del mes estilo GitHub: los días que fuiste se pintan en cascada (Anime.js). */
export function MonthHeat({ user, now }: { user: Account; now: number }) {
  const [offset, setOffset] = useState(0)
  const base = new Date(now)
  const ref = new Date(base.getFullYear(), base.getMonth() - offset, 1)
  const y = ref.getFullYear()
  const m = ref.getMonth()
  const cells = monthGrid(y, m)
  const went = monthVisits(user.visits, y, m)
  const isThisMonth = offset === 0
  const today = base.getDate()
  const grid = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!grid.current) return
    const a = anime(grid.current.querySelectorAll('[data-on]'), { scale: [{ from: 0.3 }], opacity: [{ from: 0 }], delay: stagger(35), duration: 450, ease: 'outBack' })
    return () => {
      a.revert()
    }
  }, [y, m])

  return (
    <section className="mt-3 rounded-[26px] bg-white p-4">
      <div className="flex items-center justify-between">
        <div>
          <b className="text-[15px]">Tu {MONTHS[m]!.toLowerCase()}</b>
          <div className="cap">
            {went.size} {went.size === 1 ? 'día' : 'días'} en el gym
          </div>
        </div>
        <div className="flex gap-1">
          <button type="button" aria-label="Mes anterior" onClick={() => setOffset((o) => Math.min(11, o + 1))} className="grid size-9 place-items-center rounded-full bg-bone">
            <Back size={18} />
          </button>
          <button type="button" aria-label="Mes siguiente" disabled={isThisMonth} onClick={() => setOffset((o) => Math.max(0, o - 1))} className="grid size-9 place-items-center rounded-full bg-bone disabled:opacity-30">
            <Chevron size={18} />
          </button>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-[5px]">
        {DAYS.map((d) => (
          <span key={d} className="cap text-center text-[10.5px]">
            {d}
          </span>
        ))}
      </div>
      <div ref={grid} className="mt-1 grid grid-cols-7 gap-[5px]" role="img" aria-label={`${went.size} días en ${MONTHS[m]}`}>
        {cells.map((d, i) => {
          if (d === null) return <span key={i} />
          const on = went.has(d)
          const future = isThisMonth && d > today
          const isToday = isThisMonth && d === today
          return (
            <span
              key={i}
              data-on={on ? '' : undefined}
              title={`${d} de ${MONTHS[m]}`}
              className={cn(
                'grid aspect-square place-items-center rounded-[7px] text-[10px] font-semibold',
                on ? 'bg-blue text-white' : future ? 'bg-bone text-mute/40' : 'bg-[#EDEBE4] text-mute/70',
                isToday && !on && 'ring-2 ring-coral ring-offset-1',
              )}
            >
              {d}
            </span>
          )
        })}
      </div>
    </section>
  )
}

const NEWS = [
  { tag: 'Nuevo', title: 'Llega boxeo', text: 'Martes y jueves 20 h con Pato. Primera clase gratis.', bg: 'bg-coral', fg: 'text-white', shape: 'bg-sun' },
  { tag: 'Aviso', title: 'Fiestas', text: 'El 24 y el 31 cerramos a las 14 h. El 25 y el 1 cerrado.', bg: 'bg-ink', fg: 'text-white', shape: 'bg-blue' },
  { tag: 'Promo', title: 'Verano 3x2', text: 'Pagá enero y febrero y marzo te sale gratis.', bg: 'bg-sun', fg: 'text-ink', shape: 'bg-coral' },
]

/** Novedades del gimnasio: carrusel que se desliza de a una. */
export function News() {
  const scroller = useRef<HTMLDivElement>(null)
  const [i, setI] = useState(0)
  const go = (n: number) => {
    const el = scroller.current
    if (!el) return
    el.scrollTo({ left: n * (el.firstElementChild as HTMLElement).offsetWidth + n * 10, behavior: 'smooth' })
  }
  return (
    <section className="mt-5">
      <div className="mx-1 mb-2.5 flex items-center justify-between">
        <b className="text-[15px]">Novedades del gym</b>
        <div className="flex gap-1.5" role="tablist" aria-label="Novedades">
          {NEWS.map((n, k) => (
            <button key={n.title} type="button" role="tab" aria-selected={k === i} aria-label={n.title} onClick={() => go(k)} className="grid h-5 place-items-center">
              <motion.span className="block h-2 rounded-full bg-ink" animate={{ width: k === i ? 20 : 8, opacity: k === i ? 1 : 0.25 }} />
            </button>
          ))}
        </div>
      </div>
      <div
        ref={scroller}
        onScroll={(e) => {
          const el = e.currentTarget
          setI(Math.round(el.scrollLeft / ((el.firstElementChild as HTMLElement).offsetWidth + 10)))
        }}
        className="-mx-[18px] flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-px-[18px] px-[18px] [scrollbar-width:none]"
      >
        {NEWS.map((n) => (
          <article key={n.title} className={cn('relative h-[150px] w-[86%] shrink-0 snap-start overflow-hidden rounded-[26px] p-4', n.bg, n.fg)}>
            <span aria-hidden className={cn('absolute -right-8 -bottom-10 size-[130px] rounded-full', n.shape)} />
            <span className="relative inline-block rounded-full bg-white/20 px-2.5 py-1 text-[11.5px] font-bold uppercase">{n.tag}</span>
            <h3 className="display relative mt-2.5 text-[34px]">{n.title}</h3>
            <p className="relative mt-1 max-w-[230px] text-[13.5px] leading-snug opacity-85">{n.text}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

/** Traé un amigo: link para compartir y cuánto llevás ganado. */
export function Referral({ user }: { user: Account }) {
  const { dispatch } = useStore()
  const toast = useToast()
  const url = inviteLink(user.name)
  const link = url.replace(/^https?:\/\//, '')
  const joined = user.joined ?? 0
  const share = async () => {
    haptic(12)
    const data = { title: 'Fierro Gym', text: `Vení a entrenar conmigo a Fierro: tu primera semana es gratis 💪`, url }
    try {
      if (navigator.share) await navigator.share(data)
      else {
        await navigator.clipboard.writeText(`${data.text} ${url}`)
        toast('Link copiado')
      }
      dispatch({ type: 'ref/share' })
    } catch {
      /* cerró el menú de compartir */
    }
  }
  return (
    <section className="relative mt-3 overflow-hidden rounded-[26px] bg-white p-4">
      <span aria-hidden className="absolute -top-8 -right-8 size-[110px] rounded-full bg-sky" />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <b className="display block text-[30px]">Traé un amigo</b>
          <p className="mt-1 max-w-[220px] text-[13.5px] text-mute">Él entrena una semana gratis y vos te llevás 10% off por cada uno que se anota.</p>
        </div>
        <div className="flex -space-x-2 pt-1">
          {['bg-sun', 'bg-coral', 'bg-blue'].map((c, k) => (
            <motion.span key={c} className={cn('size-9 rounded-full border-[3px] border-white', c)} animate={{ y: [0, -4, 0] }} transition={{ duration: 1.8, repeat: Infinity, delay: k * 0.2 }} />
          ))}
        </div>
      </div>
      <div className="relative mt-3 flex items-center gap-2 rounded-[16px] bg-bone py-1.5 pr-1.5 pl-3.5">
        <span className="flex-1 truncate font-mono text-[13px]">{link}</span>
        <motion.button type="button" whileTap={{ scale: 0.95 }} onClick={share} className="h-10 rounded-[12px] bg-blue px-4 text-[14px] font-bold text-white">
          Compartir
        </motion.button>
      </div>
      <div className="relative mt-3 flex gap-2 text-[13px]">
        <span className="rounded-full bg-bone px-3 py-1.5 font-semibold">Invitaste a {user.invites ?? 0}</span>
        <span className="rounded-full bg-[#DCF7E6] px-3 py-1.5 font-semibold text-go">
          {joined} se {joined === 1 ? 'anotó' : 'anotaron'} · {joined * 10}% off
        </span>
      </div>
    </section>
  )
}

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]
const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

/** Horario en el encabezado: una línea simple ("Abierto hasta las 23") y, al tocarla, la semana. */
export function HeaderHours({ now }: { now: number }) {
  const [open, setOpen] = useState(false)
  const todayDow = new Date(now).getDay()
  const today = hoursFor(now)
  const s = openStatus(now)
  const label = s.open ? `Abierto hasta las ${hhmm(today.hours![1])}` : s.text.replace('Cerrado · ', 'Cerrado, ')
  return (
    <div className="relative">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex items-center gap-1.5 text-[13px] font-semibold">
        <span className={cn('size-1.5 rounded-full', s.open ? (s.soon ? 'bg-[#FFB020]' : 'bg-go') : 'bg-coral')} />
        <span className="max-w-[170px] truncate">{label}</span>
      </button>
      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              className="absolute top-7 right-0 z-40 w-[230px] origin-top-right rounded-[18px] bg-white p-2 shadow-[0_18px_40px_-14px_rgba(0,0,0,.35)]"
            >
              {WEEK_ORDER.map((dow) => {
                const h = HOURS[dow]
                return (
                  <div key={dow} className={cn('flex justify-between rounded-[10px] px-2.5 py-1.5 text-[13.5px]', dow === todayDow && 'bg-bone font-bold')}>
                    <span>{DAY_NAMES[dow]}</span>
                    <span className={cn(!h && 'text-mute')}>{h ? `${hhmm(h[0])} a ${hhmm(h[1])}` : 'Cerrado'}</span>
                  </div>
                )
              })}
              {today.note && <p className="px-2.5 pt-1.5 pb-1 text-[12px] text-mute">Hoy {today.note.toLowerCase()}: {today.hours ? `hasta las ${hhmm(today.hours[1])}` : 'cerrado'}</p>}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ---- versión anterior del horario: se mantiene para no romper un HomeScreen que todavía la use ---- */

/** @deprecated reemplazado por HeaderHours en el encabezado */
export function OpenPill({ now }: { now: number }) {
  const s = openStatus(now)
  const tone = s.open ? (s.soon ? 'bg-[#FFF1D6] text-[#9A5B00]' : 'bg-[#DCF7E6] text-go') : 'bg-[#FFE4DD] text-[#B8301A]'
  return <span className={cn('mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-semibold', tone)}>{s.text}</span>
}

/** @deprecated reemplazado por HeaderHours en el encabezado */
export function HoursCard({ now }: { now: number }) {
  const today = hoursFor(now)
  return (
    <section className="mt-3 rounded-[26px] bg-white px-4 py-3.5">
      <span className="cap block">Horario de hoy</span>
      <b className="display block text-[26px]">{today.hours ? `${hhmm(today.hours[0])} a ${hhmm(today.hours[1])}` : 'Cerrado'}</b>
    </section>
  )
}
