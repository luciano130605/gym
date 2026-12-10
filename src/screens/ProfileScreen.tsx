import { AnimatePresence, motion } from 'motion/react'
import { useState, type ReactNode } from 'react'
import { Segmented } from '../components/Controls'
import { Bell, Book, Chevron, Help, Install, Key, Logout, Moon, Pause, Share, Shield, User, Whatsapp } from '../components/Icons'
import { useToast } from '../components/Toast'
import { useInstall } from '../hooks/useInstall'
import { useTheme } from '../hooks/useTheme'
import { cn } from '../lib/cn'
import { MONTHS, fmtDate, fmtLongDate, isPaused, memberNo, money, planOf } from '../lib/gym'
import { GYM_WHATSAPP, whatsappLink } from '../lib/pay'
import { DEFAULT_NOTIF, formatPhone, medicalStatus } from '../lib/profile'
import type { Theme } from '../lib/theme'
import { useStore } from '../store/AppStore'
import { ProfileSheets, type SheetId } from './ProfileSheets'

export function ProfileScreen() {
  const { user, dispatch, now } = useStore()
  const toast = useToast()
  const [sheet, setSheet] = useState<SheetId | null>(null)
  const [theme, setTheme] = useTheme()
  if (!user) return null
  const plan = planOf(user.planId)
  const med = medicalStatus(user.medical, now)
  const paused = isPaused(user, now)
  const n = { ...DEFAULT_NOTIF, ...user.notif }
  const notifSub = [n.fee && 'cuota', n.classes && 'clases', n.news && 'novedades'].filter(Boolean).join(', ') || 'Todo apagado'
  const since = new Date(user.createdAt)
  const missing = [!user.phone && 'celular', !user.birth && 'nacimiento', !user.emergency && 'contacto de emergencia'].filter(Boolean) as string[]

  return (
    <div className="px-[18px] pt-1.5">
      <h1 className="display text-[50px]">Perfil</h1>

      {/* quién sos */}
      <motion.button type="button" whileTap={{ scale: 0.98 }} onClick={() => setSheet('data')} className="mt-3.5 flex w-full items-center gap-3.5 rounded-[26px] bg-white p-4 text-left">
        <span className="grid size-14 shrink-0 place-items-center rounded-full border-[3px] border-ink bg-sun text-[18px] font-bold">{user.name.slice(0, 2).toUpperCase()}</span>
        <span className="min-w-0 flex-1">
          <b className="display block text-[26px]">{user.name}</b>
          <span className="cap block truncate">{user.phone ? formatPhone(user.phone) : user.email}</span>
          <span className="cap block">
            Socio #{memberNo(user.id)} · desde {MONTHS[since.getMonth()]?.toLowerCase()} {since.getFullYear()}
          </span>
        </span>
        <span className="text-right">
          <span className="display block text-[26px] text-coral">{user.visits.length}</span>
          <span className="cap">visitas</span>
        </span>
      </motion.button>

      {/* avisos importantes */}
      <AnimatePresence initial={false}>
        {med.kind !== 'ok' && (
          <Alert key="med" tone={med.kind === 'expired' ? 'red' : 'amber'} icon={<Shield size={20} />} title={med.kind === 'none' ? 'Falta tu apto físico' : med.kind === 'expired' ? 'Se venció tu apto físico' : `Tu apto vence en ${med.days} días`} sub="Subilo en un minuto desde acá" onClick={() => setSheet('medical')} />
        )}
        {missing.length > 0 && <Alert key="data" tone="blue" icon={<User size={20} />} title="Completá tus datos" sub={`Falta: ${missing.join(', ')}`} onClick={() => setSheet('data')} />}
      </AnimatePresence>

      {/* plan */}
      <section className="relative mt-3 overflow-hidden rounded-[26px] bg-ink p-4 text-white">
        <span aria-hidden className="absolute -top-10 -right-10 size-[130px] rounded-full bg-blue" />
        <div className="relative flex items-start justify-between">
          <div>
            <span className="text-[12.5px] font-semibold opacity-60">Tu plan</span>
            <b className="display block text-[34px]">{plan.name}</b>
            <span className="text-[13px] opacity-75">{plan.desc}</span>
          </div>
          <span className={cn('mt-1 rounded-full px-2.5 py-1 text-[12px] font-bold', user.cancel ? 'bg-coral text-white' : paused ? 'bg-sun text-ink' : 'bg-mint text-ink')}>
            {user.cancel ? 'De baja' : paused ? 'Pausada' : 'Activa'}
          </span>
        </div>
        <div className="relative mt-3 flex items-end justify-between">
          <span className="text-[13px] opacity-80">
            {user.cancel ? `Entrás hasta el ${fmtDate(user.dueAt)}` : paused ? `Volvés el ${fmtDate(user.pause!.until)}` : `${money(plan.price)}/mes · vence ${fmtDate(user.dueAt)}`}
          </span>
          {!user.cancel && (
            <motion.button type="button" whileTap={{ scale: 0.94 }} onClick={() => setSheet('plan')} className="h-9 rounded-[12px] bg-white px-4 text-[14px] font-bold text-ink">
              Cambiar
            </motion.button>
          )}
        </div>
      </section>

      <InstallCard />

      <Group title="Tu cuenta">
        <Row icon={<User size={20} />} tone="bg-sky text-blue" title="Mis datos" sub={missing.length ? `Falta ${missing[0]}` : 'Celular, nacimiento y emergencia'} onClick={() => setSheet('data')} />
        <Row icon={<Shield size={20} />} tone="bg-[#DCF7E6] text-go" title="Apto físico" sub={med.kind === 'none' ? 'Sin cargar' : med.kind === 'expired' ? 'Vencido' : `Vale hasta el ${fmtLongDate(user.medical!.until)}`} badge={med.kind !== 'ok'} onClick={() => setSheet('medical')} />
        <Row icon={<Key size={20} />} tone="bg-bone" title="Contraseña" sub="Cambiala cuando quieras" onClick={() => setSheet('password')} />
      </Group>

      <Group title="Preferencias">
        <Row icon={<Bell size={20} />} tone="bg-[#FFF1D6] text-[#9A5B00]" title="Notificaciones" sub={notifSub.replace(/^./, (c) => c.toUpperCase())} onClick={() => setSheet('notif')} />
        <div className="border-line px-4 py-3.5 [&+&]:border-t">
          <div className="mb-2.5 flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-ink text-sun">
              <Moon size={20} />
            </span>
            <b className="flex-1 text-[15px]">Apariencia</b>
          </div>
          <Segmented<Theme>
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'light', label: 'Claro' },
              { value: 'dark', label: 'Oscuro' },
              { value: 'auto', label: 'Como el celu' },
            ]}
          />
        </div>
      </Group>

      <Group title="Ayuda">
        <Row icon={<Book size={20} />} tone="bg-sky text-blue" title="Reglamento" sub="Lo que hay que saber para entrenar" onClick={() => setSheet('rules')} />
        <Row icon={<Help size={20} />} tone="bg-sky text-blue" title="Preguntas frecuentes" sub="Pausas, pagos, invitados…" onClick={() => setSheet('faq')} />
        <a href={whatsappLink(`Hola! Soy ${user.name} (socio #${memberNo(user.id)}).`, GYM_WHATSAPP)} target="_blank" rel="noreferrer" className="flex w-full items-center gap-3 border-line px-4 py-3.5 text-left [&+&]:border-t">
          <span className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-[#25D366] text-white">
            <Whatsapp size={20} />
          </span>
          <span className="flex-1">
            <b className="block text-[15px]">Hablar con el gym</b>
            <span className="cap">Por WhatsApp, respondemos en el día</span>
          </span>
          <Chevron size={18} className="text-mute" />
        </a>
      </Group>

      <Group title="Membresía">
        {paused ? (
          <Row
            icon={<Pause size={20} />}
            tone="bg-sun text-ink"
            title="Volver antes"
            sub={`Pausada hasta el ${fmtDate(user.pause!.until)}`}
            onClick={() => {
              dispatch({ type: 'member/resume', now: Date.now() })
              toast('¡Bienvenido de vuelta! Te devolvimos los días que no usaste')
            }}
          />
        ) : (
          !user.cancel && <Row icon={<Pause size={20} />} tone="bg-bone" title="Pausar membresía" sub="De viaje o lesionado: no perdés lo que pagaste" onClick={() => setSheet('pause')} />
        )}
        {user.cancel ? (
          <Row
            icon={<span className="text-[18px]">↺</span>}
            tone="bg-[#DCF7E6] text-go"
            title="Reactivar membresía"
            sub={`Diste de baja el ${fmtDate(user.cancel.at)}`}
            onClick={() => {
              dispatch({ type: 'member/reactivate' })
              toast('¡Qué bueno que te quedás!')
            }}
          />
        ) : (
          <Row icon={<span className="text-[18px] font-bold">×</span>} tone="bg-[#FFE4DD] text-coral" title="Dar de baja" sub="Paso a paso, sin vueltas" onClick={() => setSheet('cancel')} />
        )}
      </Group>

      <button
        type="button"
        onClick={() => {
          dispatch({ type: 'auth/logout' })
          toast('Cerraste sesión')
        }}
        className="mt-4 flex h-[54px] w-full items-center justify-center gap-2 rounded-[18px] border-2 border-ink font-bold"
      >
        <Logout size={20} />
        Cerrar sesión
      </button>
      <button type="button" onClick={() => setSheet('delete')} className="mt-2 h-11 w-full text-[13.5px] font-semibold text-coral">
        Borrar mi cuenta
      </button>

      <ProfileSheets open={sheet} onClose={() => setSheet(null)} />
    </div>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <p className="cap mx-1 mt-5 mb-2">{title}</p>
      <div className="overflow-hidden rounded-[22px] bg-white">{children}</div>
    </>
  )
}

function Alert({ tone, icon, title, sub, onClick }: { tone: 'amber' | 'red' | 'blue'; icon: ReactNode; title: string; sub: string; onClick: () => void }) {
  const c = { amber: 'bg-[#FFF1D6] text-[#9A5B00]', red: 'bg-[#FFE4DD] text-coral', blue: 'bg-sky text-blue' }[tone]
  return (
    <motion.button layout type="button" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} whileTap={{ scale: 0.98 }} onClick={onClick} className="block w-full overflow-hidden text-left">
      <span className={cn('mt-2.5 flex items-center gap-3 rounded-[20px] px-4 py-3', c)}>
        {icon}
        <span className="flex-1">
          <b className="block text-[14.5px]">{title}</b>
          <span className="text-[12.5px] opacity-85">{sub}</span>
        </span>
        <Chevron size={18} />
      </span>
    </motion.button>
  )
}

/** "Tené Fierro en tu pantalla de inicio": botón nativo en Android/Chrome y pasos a mano en iPhone. */
function InstallCard() {
  const { installed, ready, ios, install } = useInstall()
  const toast = useToast()
  const [steps, setSteps] = useState(false)
  if (installed || (!ready && !ios)) return null
  return (
    <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative mt-3 overflow-hidden rounded-[26px] bg-ink p-4 text-white">
      <span aria-hidden className="absolute -right-8 -bottom-10 size-[120px] rounded-full bg-blue" />
      <div className="relative flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-[15px] bg-sun text-ink">
          <Install size={24} />
        </span>
        <span className="flex-1">
          <b className="block text-[16px]">Tené Fierro en tu inicio</b>
          <span className="text-[13px] opacity-75">Abre al toque, con tu pase listo y sin conexión.</span>
        </span>
      </div>
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={async () => {
          if (ios) return setSteps((v) => !v)
          if (await install()) toast('¡Listo! Fierro quedó en tu pantalla de inicio')
        }}
        className="relative mt-3 h-11 w-full rounded-[14px] bg-white text-[15px] font-bold text-ink"
      >
        {ios ? (steps ? 'Entendido' : 'Cómo instalarla') : 'Instalar la app'}
      </motion.button>
      <AnimatePresence initial={false}>
        {ios && steps && (
          <motion.ol initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="relative overflow-hidden text-[14px]">
            <li className="mt-3 flex items-center gap-2">
              <b className="grid size-6 place-items-center rounded-full bg-white/15 text-[12px]">1</b>
              Tocá <Share size={18} className="text-sky" /> Compartir en Safari
            </li>
            <li className="mt-2 flex items-center gap-2">
              <b className="grid size-6 place-items-center rounded-full bg-white/15 text-[12px]">2</b>
              Elegí “Agregar a pantalla de inicio”
            </li>
          </motion.ol>
        )}
      </AnimatePresence>
    </motion.section>
  )
}

function Row({ icon, tone, title, sub, onClick, badge }: { icon: ReactNode; tone: string; title: string; sub: string; onClick: () => void; badge?: boolean }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 border-line px-4 py-3.5 text-left [&+&]:border-t">
      <span aria-hidden className={cn('relative grid size-10 shrink-0 place-items-center rounded-[13px]', tone)}>
        {icon}
        {badge && <span className="absolute -top-1 -right-1 size-3 rounded-full border-2 border-white bg-coral" />}
      </span>
      <span className="min-w-0 flex-1">
        <b className="block text-[15px]">{title}</b>
        <span className="cap block truncate">{sub}</span>
      </span>
      <Chevron size={18} className="text-mute" />
    </button>
  )
}
