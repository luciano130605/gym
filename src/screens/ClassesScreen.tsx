import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { Chip, Segmented } from '../components/Controls'
import { Bolt, Cal, Check, Chevron, Lock } from '../components/Icons'
import { useToast } from '../components/Toast'
import { useTick } from '../hooks/useTick'
import { addToCalendar } from '../lib/calendar'
import { cn } from '../lib/cn'
import { CLASS_INFO, DAY, clock, dayKey, hhmm, hoursFor, schedule, startOfDay, startsIn } from '../lib/gym'
import type { GymClass } from '../lib/types'
import { useStore } from '../store/AppStore'
import { ClassSheet } from './ClassSheet'

const KINDS = ['Todas', 'Funcional', 'Spinning', 'Yoga', 'Cross']
type View = 'all' | 'mine'

export function ClassesScreen() {
  const { now, user, classes } = useStore()
  // la grilla sale de acá; el cupo real (con los socios de la app) lo manda el back
  const all = useMemo(() => {
    const real = new Map((classes ?? []).map((c) => [c.id, c.taken]))
    return schedule(now).map((c) => {
      const taken = real.get(c.id)
      // el back ya cuenta mi reserva; acá se suma aparte, así que la resto
      return taken === undefined ? c : { ...c, taken: Math.max(0, taken - (user?.bookings.includes(c.id) ? 1 : 0)) }
    })
  }, [now, classes, user])
  // tira de 7 días seguidos (incluye domingos y feriados, que se muestran cerrados)
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => startOfDay(now) + i * DAY), [now])
  const [day, setDay] = useState(() => dayKey(all.find((c) => c.start > now)?.start ?? now))
  const [kind, setKind] = useState('Todas')
  const [view, setView] = useState<View>('all')
  const [open, setOpen] = useState<GymClass | null>(null)
  const [forceClosed, setForceClosed] = useState(false)

  const dayStart = days.find((d) => dayKey(d) === day) ?? days[0]!
  const dayHours = hoursFor(dayStart)
  const closed = forceClosed || !dayHours.hours
  const list = all.filter((c) => dayKey(c.start) === day && (kind === 'Todas' || c.name === kind))
  const mine = all.filter((c) => user?.bookings.includes(c.id))

  return (
    <div className="px-[18px] pt-1.5">
      <div className="flex items-end justify-between">
        <h1 className="display text-[50px]">Clases</h1>
        <button type="button" onClick={() => setForceClosed((v) => !v)} className={cn('mb-2 rounded-full px-3 py-1.5 text-[12px] font-semibold', forceClosed ? 'bg-ink text-white' : 'bg-white text-mute')}>
          {forceClosed ? 'Volver a abierto' : 'Probar día cerrado'}
        </button>
      </div>

      <NextUp all={all} onOpen={setOpen} />

      <div className="mt-3">
        <Segmented<View>
          value={view}
          onChange={setView}
          options={[
            { value: 'all', label: 'Todas' },
            { value: 'mine', label: `Tus clases${mine.length ? ` · ${mine.length}` : ''}` },
          ]}
        />
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {view === 'mine' ? (
          <motion.div key="mine" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }}>
            <MyAgenda list={mine} onOpen={setOpen} onBrowse={() => setView('all')} />
          </motion.div>
        ) : (
          <motion.div key="all" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}>
            <div className="mt-3 flex gap-1.5">
              {days.map((d) => {
                const on = dayKey(d) === day
                const dt = new Date(d)
                const isClosed = !hoursFor(d).hours
                return (
                  <motion.button key={d} type="button" whileTap={{ scale: 0.95 }} onClick={() => setDay(dayKey(d))} className={cn('relative flex-1 rounded-[16px] py-2 text-center', on ? 'text-white' : 'bg-white', isClosed && !on && 'opacity-50')}>
                    {on && <motion.span layoutId="day" className="absolute inset-0 rounded-[16px] bg-ink" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                    <span className={cn('relative block text-[11.5px] font-medium', on ? 'opacity-70' : 'text-mute')}>{dt.toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', '').replace(/^./, (c) => c.toUpperCase())}</span>
                    <b className="relative text-[18px]">{dt.getDate()}</b>
                  </motion.button>
                )
              })}
            </div>
            {closed ? (
              <RestDay note={forceClosed ? '' : dayHours.note} isSunday={new Date(dayStart).getDay() === 0} onNext={() => {
                setForceClosed(false)
                const nextOpen = days.find((d) => d > dayStart && hoursFor(d).hours)
                if (nextOpen) setDay(dayKey(nextOpen))
              }} />
            ) : (
              <>
                <div className="-mx-[18px] mt-3 flex gap-2 overflow-x-auto px-[18px] [scrollbar-width:none]">
                  {KINDS.map((k) => (
                    <Chip key={k} on={k === kind} onClick={() => setKind(k)}>
                      {k}
                    </Chip>
                  ))}
                </div>
                {dayHours.note && <p className="mt-2.5 rounded-[14px] bg-[#FFF1D6] px-3 py-2 text-[13px] font-semibold text-[#9A5B00]">{dayHours.note}: abrimos de {hhmm(dayHours.hours![0])} a {hhmm(dayHours.hours![1])}</p>}
                <motion.ul layout className="mt-3 flex flex-col gap-2.5">
                  <AnimatePresence mode="popLayout" initial={false}>
                    {list.map((c, i) => (
                      <motion.li key={c.id} layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.04 } }} exit={{ opacity: 0, scale: 0.96 }}>
                        <ClassCard c={c} onOpen={() => setOpen(c)} />
                      </motion.li>
                    ))}
                  </AnimatePresence>
                  {!list.length && <li className="rounded-[26px] bg-white p-6 text-center text-[14.5px] text-mute">{kind === 'Todas' ? 'Ya no quedan clases este día.' : `No hay ${kind.toLowerCase()} este día.`}</li>}
                </motion.ul>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <ClassSheet c={open} onClose={() => setOpen(null)} />
    </div>
  )
}

/** "Hoy a las 18:30", "Mañana a las 08:00", "Viernes a las 19:30". */
function headline(start: number, now: number) {
  const days = Math.round((startOfDay(start) - startOfDay(now)) / DAY)
  const when = days === 0 ? 'Hoy' : days === 1 ? 'Mañana' : new Date(start).toLocaleDateString('es-AR', { weekday: 'long' }).replace(/^./, (c) => c.toUpperCase())
  return `${when} a las ${clock(start)}`
}

/** La próxima clase arriba de todo, con cuenta regresiva. */
function NextUp({ all, onOpen }: { all: GymClass[]; onOpen: (c: GymClass) => void }) {
  const { user, dispatch } = useStore()
  const toast = useToast()
  const t = useTick(1000)
  if (!user) return null
  const mineNext = all.find((c) => user.bookings.includes(c.id) && c.start + c.minutes * 60e3 > t)
  const next = mineNext ?? all.find((c) => c.start > t && !c.locked && c.taken < c.capacity)
  if (!next) return null
  const booked = user.bookings.includes(next.id)
  const live = next.start <= t
  const mins = (next.start - t) / 60_000
  const info = CLASS_INFO[next.name]!
  return (
    <motion.div layout className="relative mt-3 overflow-hidden rounded-[26px] bg-ink p-4 text-white">
      <span aria-hidden className="absolute -top-10 -right-10 size-[140px] rounded-full opacity-90" style={{ background: info.color }} />
      <button type="button" onClick={() => onOpen(next)} className="relative w-full text-left">
        <span className="flex items-center gap-2 text-[12.5px] font-semibold opacity-80">
          {live ? (
            <>
              <motion.span className="size-2 rounded-full bg-coral" animate={{ opacity: [1, 0.2, 1] }} transition={{ duration: 1, repeat: Infinity }} />
              En curso
            </>
          ) : (
            <>{booked ? 'Tu próxima clase' : 'La próxima clase'}</>
          )}
        </span>
        <span className="display mt-1 block text-[32px]">{live ? `${next.name} · ahora` : mins < 60 ? `Empieza en ${startsIn(next.start, t)}` : headline(next.start, t)}</span>
        <span className="mt-0.5 block text-[14px] opacity-80">
          {next.name} con {next.coach} · {clock(next.start)} · {next.room}
        </span>
        {mins < 60 && !live && (
          <span className="mt-2.5 block h-1.5 overflow-hidden rounded-full bg-white/15">
            <motion.span className="block h-full rounded-full bg-sun" animate={{ width: `${100 - (mins / 60) * 100}%` }} transition={{ duration: 1, ease: 'linear' }} />
          </span>
        )}
      </button>
      <div className="relative mt-3">
        {booked ? (
          <p className="flex items-center gap-2 rounded-[14px] bg-white/10 px-3 py-2.5 text-[14px] font-semibold">
            <Check size={16} className="text-mint" />
            Te esperamos en la {next.room}
          </p>
        ) : (
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              dispatch({ type: 'class/book', id: next.id, capacity: next.capacity, taken: next.taken })
              toast(`¡Listo! ${next.name} a las ${clock(next.start)}`)
            }}
            className="h-11 w-full rounded-[14px] bg-white text-[15px] font-bold text-ink"
          >
            Reservar · quedan {next.capacity - next.taken}
          </motion.button>
        )}
      </div>
    </motion.div>
  )
}

/** "Tus clases": solo lo reservado, como agenda por día. */
function MyAgenda({ list, onOpen, onBrowse }: { list: GymClass[]; onOpen: (c: GymClass) => void; onBrowse: () => void }) {
  const { dispatch } = useStore()
  const toast = useToast()
  if (!list.length)
    return (
      <div className="mt-4 rounded-[26px] bg-white p-6 text-center">
        <Cal size={36} className="mx-auto text-line" />
        <b className="mt-2 block text-[16px]">Todavía no reservaste nada</b>
        <p className="cap mt-1">Elegí una clase y aparece acá.</p>
        <button type="button" onClick={onBrowse} className="mt-4 h-11 rounded-[14px] bg-blue px-5 font-bold text-white">
          Ver clases
        </button>
      </div>
    )
  const groups = [...new Map(list.map((c) => [dayKey(c.start), list.filter((x) => dayKey(x.start) === dayKey(c.start))])).entries()]
  return (
    <div className="mt-3 space-y-4">
      {groups.map(([k, cs]) => (
        <section key={k}>
          <p className="cap mb-2 ml-1">{new Date(cs[0]!.start).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (x) => x.toUpperCase())}</p>
          <div className="relative space-y-2 pl-5">
            <span aria-hidden className="absolute top-2 bottom-2 left-[5px] w-0.5 rounded-full bg-line" />
            {cs.map((c) => (
              <motion.div key={c.id} layout className="relative">
                <span aria-hidden className="absolute top-5 -left-[19px] size-3 rounded-full border-2 border-bone" style={{ background: CLASS_INFO[c.name]?.color }} />
                <div className="flex items-center gap-3 rounded-[22px] bg-white px-4 py-3">
                  <button type="button" onClick={() => onOpen(c)} className="flex flex-1 items-center gap-3 text-left">
                    <span className="display w-[62px] text-[24px]">{clock(c.start)}</span>
                    <span>
                      <b className="block text-[15px]">{c.name}</b>
                      <span className="cap">
                        {c.coach} · {c.room}
                      </span>
                    </span>
                  </button>
                  <button type="button" aria-label="Agregar al calendario" onClick={() => toast(addToCalendar(c) ? 'Abrí el archivo y se agrega con aviso 1 h antes' : 'No se pudo crear el evento')} className="grid size-10 place-items-center rounded-[13px] bg-bone">
                    <Cal size={18} />
                  </button>
                  <button
                    type="button"
                    aria-label="Cancelar reserva"
                    onClick={() => {
                      dispatch({ type: 'class/cancel', id: c.id })
                      toast('Reserva cancelada')
                    }}
                    className="grid size-10 place-items-center rounded-[13px] bg-bone text-[18px] font-bold text-coral"
                  >
                    ×
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

/** Día cerrado: dibujito de pesas descansando. */
function RestDay({ note, isSunday, onNext }: { note: string; isSunday: boolean; onNext: () => void }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-4 rounded-[26px] bg-white px-5 py-7 text-center">
      <svg viewBox="0 0 200 120" className="mx-auto w-[200px]" aria-hidden>
        <ellipse cx="100" cy="104" rx="80" ry="8" fill="#ECEAE3" />
        {/* mancuerna durmiendo */}
        <motion.g animate={{ y: [0, -2, 0] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}>
          <rect x="44" y="74" width="112" height="12" rx="6" fill="#0E0E10" />
          <rect x="30" y="58" width="22" height="44" rx="7" fill="#2D3BFF" />
          <rect x="148" y="58" width="22" height="44" rx="7" fill="#2D3BFF" />
          <rect x="20" y="66" width="12" height="28" rx="5" fill="#FF5B3A" />
          <rect x="168" y="66" width="12" height="28" rx="5" fill="#FF5B3A" />
          <path d="M84 78q6 4 12 0M104 78q6 4 12 0" stroke="#FFE45C" strokeWidth="3" fill="none" strokeLinecap="round" />
        </motion.g>
        {/* Z Z Z */}
        {[0, 1, 2].map((i) => (
          <motion.text key={i} x={150 + i * 14} y={46 - i * 14} fontFamily="Anton" fontSize={14 + i * 5} fill="#0E0E10" animate={{ opacity: [0, 1, 0], y: [0, -8] }} transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.5 }}>
            Z
          </motion.text>
        ))}
      </svg>
      <h2 className="display mt-3 text-[40px]">Hoy descansamos</h2>
      <p className="mt-1 text-[14.5px] text-mute">{note ? `Cerrado por ${note.toLowerCase()}.` : isSunday ? 'Los domingos el gimnasio está cerrado.' : 'Este día el gimnasio está cerrado.'} Aprovechá para estirar y tomar agua 💧</p>
      <button type="button" onClick={onNext} className="mt-5 inline-flex h-11 items-center gap-1 rounded-[14px] bg-ink px-5 font-bold text-white">
        Ver el próximo día abierto
        <Chevron size={18} />
      </button>
    </motion.div>
  )
}

/** Tarjeta de una clase. Al reservar se da vuelta y muestra un tilde. */
function ClassCard({ c, onOpen }: { c: GymClass; onOpen: () => void }) {
  const { user, dispatch } = useStore()
  const toast = useToast()
  const [flip, setFlip] = useState(false)
  const [fresh, setFresh] = useState(false)
  if (!user) return null
  const booked = user.bookings.includes(c.id)
  const waiting = user.waitlist.includes(c.id)
  const taken = c.taken + (booked ? 1 : 0)
  const full = c.taken >= c.capacity
  const left = c.capacity - taken
  const pct = (taken / c.capacity) * 100
  const color = CLASS_INFO[c.name]?.color ?? '#2D3BFF'

  const book = () => {
    setFlip(true)
    window.setTimeout(() => dispatch({ type: 'class/book', id: c.id, capacity: c.capacity, taken: c.taken }), 550)
    window.setTimeout(() => (setFresh(true), setFlip(false)), 1300)
    window.setTimeout(() => setFresh(false), 2600)
    toast(`¡Listo! ${c.name} a las ${clock(c.start)}`)
  }

  if (flip)
    return (
      <div className="[perspective:900px]">
        <motion.div className="relative h-[92px] [transform-style:preserve-3d]" initial={{ rotateY: 0 }} animate={{ rotateY: 180 }} transition={{ duration: 0.55, ease: [0.4, 0, 0.2, 1] }}>
          <div className="absolute inset-0 flex items-center gap-3.5 rounded-[26px] bg-white px-4 [backface-visibility:hidden]">
            <span className="display w-[70px] text-[28px]">{clock(c.start)}</span>
            <b className="text-[16px]">{c.name}</b>
          </div>
          <div className="absolute inset-0 flex items-center justify-center gap-3 rounded-[26px] bg-coral text-white [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <span className="relative grid size-12 place-items-center">
              <motion.span className="absolute inset-0 rounded-full border-2 border-white" initial={{ scale: 1, opacity: 0.8 }} animate={{ scale: 2.2, opacity: 0 }} transition={{ delay: 0.6, duration: 0.7 }} />
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.45, type: 'spring', stiffness: 500, damping: 14 }} className="grid size-12 place-items-center rounded-full bg-white text-coral">
                <DrawCheck size={28} delay={0.6} />
              </motion.span>
            </span>
            <motion.span className="display text-[30px]" initial={{ x: -12, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.55, type: 'spring', stiffness: 300, damping: 18 }}>
              ¡Reservada!
            </motion.span>
          </div>
        </motion.div>
      </div>
    )

  if (booked)
    return (
      <div className="[perspective:900px]">
        <motion.div
          layout
          initial={fresh ? { rotateY: -90, scale: 0.94 } : { opacity: 0, scale: 0.97 }}
          animate={{ rotateY: 0, scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          className="relative overflow-hidden rounded-[26px] bg-coral p-4 text-white"
        >
          {/* rayo que entra girando */}
          <motion.span className="pointer-events-none absolute -right-5 -bottom-8" initial={{ x: 60, rotate: 25, opacity: 0 }} animate={{ x: 0, rotate: 0, opacity: 0.18 }} transition={{ delay: 0.15, type: 'spring', stiffness: 120, damping: 14 }}>
            <motion.span className="block" animate={{ rotate: [0, -4, 0] }} transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}>
              <Bolt size={140} />
            </motion.span>
          </motion.span>
          {/* brillo que cruza la tarjeta */}
          <motion.span aria-hidden className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/35 to-transparent" initial={{ left: '-60%' }} animate={{ left: '130%' }} transition={{ delay: 0.35, duration: 0.9, ease: 'easeInOut' }} />
          <button type="button" onClick={onOpen} className="relative block w-full text-left">
            <span className="flex items-start justify-between">
              <motion.span className="display text-[34px]" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }}>
                {clock(c.start)}
              </motion.span>
              <span className="relative">
                <motion.span
                  className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[12px] font-bold text-coral"
                  initial={{ scale: 0, rotate: -12 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ delay: 0.25, type: 'spring', stiffness: 520, damping: 13 }}
                >
                  <DrawCheck size={13} delay={0.45} />
                  Reservada
                </motion.span>
                {/* chispas */}
                {fresh &&
                  SPARKS.map(([x, y, col], i) => (
                    <motion.span key={i} aria-hidden className="absolute top-1/2 left-1/2 size-1.5 rounded-full" style={{ background: col }} initial={{ x: 0, y: 0, scale: 1, opacity: 1 }} animate={{ x, y, scale: 0, opacity: 0 }} transition={{ delay: 0.3, duration: 0.7, ease: 'easeOut' }} />
                  ))}
              </span>
            </span>
            <motion.b className="mt-1.5 block text-[18px]" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.17 }}>
              {c.name}
            </motion.b>
            <motion.span className="block text-[13px] opacity-85" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 0.85 }} transition={{ delay: 0.24 }}>
              {c.coach} · {c.room} · {c.minutes} min
            </motion.span>
          </button>
          <motion.div className="relative mt-3 flex gap-2" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.31 }}>
            <motion.button whileTap={{ scale: 0.93 }} type="button" onClick={() => toast(addToCalendar(c) ? 'Abrí el archivo y se agrega con aviso 1 h antes' : 'No se pudo crear el evento')} className="flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-[12.5px] font-semibold">
              <Cal size={15} />
              Calendario
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.93 }}
              type="button"
              onClick={() => {
                dispatch({ type: 'class/cancel', id: c.id })
                toast('Reserva cancelada')
              }}
              className="rounded-full bg-white/20 px-3 py-1.5 text-[12.5px] font-semibold"
            >
              Cancelar
            </motion.button>
            <span className="ml-auto self-center text-[12.5px] font-semibold">
              {taken} / {c.capacity}
            </span>
          </motion.div>
        </motion.div>
      </div>
    )

  return (
    <motion.div layout className={cn('flex items-center gap-3.5 rounded-[26px] bg-white px-4 py-3.5', c.locked && 'opacity-60')}>
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3.5 text-left">
        <span className="display w-[70px] shrink-0 text-[28px]">{clock(c.start)}</span>
        <span className="min-w-0 flex-1">
          <b className="flex items-center gap-1.5 text-[16px]">
            <span className="size-2 rounded-full" style={{ background: color }} />
            {c.name}
          </b>
          <span className="cap block truncate">
            {c.coach}
            {!c.locked && !full ? ` · quedan ${left}` : ''}
          </span>
          {!c.locked && (
            <span className="mt-2 block h-[5px] rounded-full bg-line">
              <motion.span className={cn('block h-full rounded-full', full ? 'bg-ink' : left <= 3 ? 'bg-coral' : '')} style={!full && left > 3 ? { background: color } : undefined} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 80, damping: 18 }} />
            </span>
          )}
        </span>
      </button>
      {c.locked ? (
        <span className="flex shrink-0 items-center gap-1 text-[12.5px] font-semibold text-mute">
          <Lock size={16} />
          48 h antes
        </span>
      ) : full ? (
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            if (waiting) return
            dispatch({ type: 'class/waitlist', id: c.id })
            toast('Te avisamos si se libera un lugar')
          }}
          className={cn('h-[38px] shrink-0 rounded-[14px] border-2 border-ink px-3 text-[13px] font-bold', waiting && 'bg-ink text-white')}
        >
          {waiting ? 'En espera ✓' : 'Lista de espera'}
        </motion.button>
      ) : (
        <motion.button type="button" whileTap={{ scale: 0.93 }} onClick={book} className="h-[38px] shrink-0 rounded-[14px] bg-blue px-4 text-[14px] font-bold text-white">
          Reservar
        </motion.button>
      )}
    </motion.div>
  )
}

const SPARKS: [number, number, string][] = [
  [-34, -22, '#FFE45C'],
  [30, -26, '#FFFFFF'],
  [44, 6, '#FFE45C'],
  [-42, 10, '#FFFFFF'],
  [-14, 28, '#FFE45C'],
  [18, 30, '#FFFFFF'],
]

/** Tilde que se dibuja solo. */
function DrawCheck({ size, delay = 0 }: { size: number; delay?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay, duration: 0.35, ease: 'easeOut' }} />
    </svg>
  )
}
