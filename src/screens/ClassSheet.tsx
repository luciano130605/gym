import { motion } from 'motion/react'
import { CTA } from '../components/Controls'
import { Cal, Flame } from '../components/Icons'
import { Sheet } from '../components/Sheet'
import { useToast } from '../components/Toast'
import { addToCalendar } from '../lib/calendar'
import { cn } from '../lib/cn'
import { CLASS_INFO, COACHES, attendees, clock } from '../lib/gym'
import type { GymClass } from '../lib/types'
import { useStore } from '../store/AppStore'

/** Ficha de la clase: profe, qué se hace, intensidad, qué llevar y quiénes van. */
export function ClassSheet({ c, onClose }: { c: GymClass | null; onClose: () => void }) {
  const { user, dispatch } = useStore()
  const toast = useToast()
  const info = c ? CLASS_INFO[c.name] : undefined
  const coach = c ? COACHES[c.coach] : undefined
  const booked = !!(c && user?.bookings.includes(c.id))
  const taken = c ? c.taken + (booked ? 1 : 0) : 0
  const full = c ? c.taken >= c.capacity : false
  const who = c ? attendees(c.id, Math.min(6, c.taken)) : []

  return (
    <Sheet open={!!c} onClose={onClose} label={c ? `${c.name} con ${c.coach}` : 'Clase'}>
      {c && info && coach && (
        <div className="max-h-[78vh] overflow-y-auto [scrollbar-width:none]">
          <div className="flex items-start justify-between">
            <div>
              <span className="cap">
                {new Date(c.start).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric' })} · {c.minutes} min
              </span>
              <h2 className="display text-[44px]" style={{ color: info.color }}>
                {c.name}
              </h2>
            </div>
            <span className="display mt-4 text-[34px]">{clock(c.start)}</span>
          </div>

          {/* profe */}
          <div className="mt-3 flex items-center gap-3 rounded-[20px] bg-white p-3">
            <svg width="52" height="52" viewBox="0 0 52 52" aria-hidden className="shrink-0">
              <circle cx="26" cy="26" r="26" fill={coach.color} />
              <circle cx="26" cy="21" r="9" fill="#fff" opacity=".9" />
              <path d="M10 46a16 16 0 0 1 32 0" fill="#fff" opacity=".9" />
            </svg>
            <div className="flex-1">
              <b className="block text-[16px]">{coach.full}</b>
              <span className="cap">{coach.bio}</span>
            </div>
          </div>

          <p className="mt-3 text-[15px] leading-relaxed">{info.desc}</p>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-[18px] bg-white p-3">
              <span className="cap">Intensidad</span>
              <div className="mt-1 flex gap-0.5" aria-label={`Intensidad ${info.intensity} de 3`}>
                {[1, 2, 3].map((i) => (
                  <Flame key={i} size={22} className={i <= info.intensity ? 'text-coral' : 'text-line'} />
                ))}
              </div>
            </div>
            <div className="rounded-[18px] bg-white p-3">
              <span className="cap">Cupo</span>
              <div className="display mt-1 text-[24px]">
                {taken}/{c.capacity}
              </div>
            </div>
          </div>

          <p className="cap mt-4 mb-2 ml-1">Qué llevar</p>
          <div className="flex flex-wrap gap-2">
            {info.bring.map((b) => (
              <span key={b} className="rounded-full bg-white px-3 py-1.5 text-[13.5px] font-semibold">
                {b}
              </span>
            ))}
          </div>

          <p className="cap mt-4 mb-2 ml-1">Quiénes van</p>
          <div className="flex items-center">
            {booked && <span className="grid size-9 place-items-center rounded-full border-2 border-bone bg-sun text-[11px] font-bold">VOS</span>}
            {who.map((w, i) => (
              <span key={w} className={cn('grid size-9 place-items-center rounded-full border-2 border-bone text-[11px] font-bold', ['bg-sky text-blue', 'bg-[#FFE4DD] text-coral', 'bg-[#DCF7E6] text-go'][i % 3], (booked || i > 0) && '-ml-2.5')}>
                {w}
              </span>
            ))}
            <span className="cap ml-2">{taken > who.length + (booked ? 1 : 0) ? `y ${taken - who.length - (booked ? 1 : 0)} más` : ''}</span>
          </div>

          <div className="mt-4 flex gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => toast(addToCalendar(c) ? 'Abrí el archivo y se agrega con aviso 1 h antes' : 'No se pudo crear el evento')}
              className="flex h-[58px] shrink-0 items-center gap-2 rounded-[20px] border-2 border-ink px-4 font-bold"
            >
              <Cal size={20} />
              Calendario
            </motion.button>
            {booked ? (
              <CTA
                tone="ink"
                onClick={() => {
                  dispatch({ type: 'class/cancel', id: c.id })
                  toast('Reserva cancelada')
                }}
              >
                <span>Cancelar reserva</span>
              </CTA>
            ) : full ? (
              <CTA tone="ink" onClick={() => (dispatch({ type: 'class/waitlist', id: c.id }), toast('Te avisamos si se libera un lugar'))}>
                <span>Lista de espera</span>
              </CTA>
            ) : c.locked ? (
              <CTA tone="ink" disabled>
                <span>Se abre 48 h antes</span>
              </CTA>
            ) : (
              <CTA
                onClick={() => {
                  dispatch({ type: 'class/book', id: c.id, capacity: c.capacity, taken: c.taken })
                  toast(`¡Listo! ${c.name} a las ${clock(c.start)}`)
                }}
              >
                <span>Reservar</span>
                <span aria-hidden>→</span>
              </CTA>
            )}
          </div>
        </div>
      )}
    </Sheet>
  )
}
